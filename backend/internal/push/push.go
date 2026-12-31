// Package push tells subscribed browsers about new earthquakes.
package push

import (
	"cmp"
	"context"
	"encoding/json"
	"fmt"
	"log/slog"
	"net/http"
	"net/url"
	"os"
	"strings"
	"sync"
	"time"

	webpush "github.com/SherClockHolmes/webpush-go"

	"equakes/internal/quake"
	"equakes/internal/store"
)

// An event older than this is history, not news.
const recent = 30 * time.Minute

// The services browsers hand out push addresses for. Anything else is refused,
// so a subscription cannot make this server call an arbitrary host.
var hosts = []string{"fcm.googleapis.com", ".push.services.mozilla.com", ".push.apple.com", ".notify.windows.com"}

func Allowed(endpoint string) bool {
	u, err := url.Parse(endpoint)
	if err != nil || u.Scheme != "https" || u.Port() != "" || len(endpoint) > 2000 {
		return false
	}
	for _, host := range hosts {
		if u.Hostname() == host || strings.HasPrefix(host, ".") && strings.HasSuffix(u.Hostname(), host) {
			return true
		}
	}
	return false
}

type Service struct {
	// contact is how a push service reaches whoever runs this server.
	contact string
	store   *store.Store
	log     *slog.Logger
	send    func(context.Context, store.Subscription, []byte) (int, error)

	mu   sync.Mutex
	told map[string][]quake.Earthquake // endpoint -> events already sent
}

func New(s *store.Store, log *slog.Logger) *Service {
	service := &Service{contact: cmp.Or(os.Getenv("EQUAKES_PUSH_CONTACT"), "https://example.com"), store: s, log: log, told: map[string][]quake.Earthquake{}}
	service.send = service.webPush
	return service
}

func (s *Service) keys(ctx context.Context) (private, public string, err error) {
	return s.store.PushKeys(ctx, webpush.GenerateVAPIDKeys)
}

// PublicKey is what a browser needs to subscribe.
func (s *Service) PublicKey(ctx context.Context) (string, error) {
	_, public, err := s.keys(ctx)
	return public, err
}

func (s *Service) webPush(ctx context.Context, sub store.Subscription, payload []byte) (int, error) {
	private, public, err := s.keys(ctx)
	if err != nil {
		return 0, err
	}
	ctx, cancel := context.WithTimeout(ctx, 10*time.Second)
	defer cancel()
	res, err := webpush.SendNotificationWithContext(ctx, payload,
		&webpush.Subscription{Endpoint: sub.Endpoint, Keys: webpush.Keys{P256dh: sub.P256dh, Auth: sub.Auth}},
		&webpush.Options{Subscriber: s.contact, VAPIDPrivateKey: private, VAPIDPublicKey: public, TTL: 600, Urgency: webpush.UrgencyHigh})
	if err != nil {
		return 0, err
	}
	res.Body.Close()
	return res.StatusCode, nil
}

func wants(sub store.Subscription, e quake.Earthquake) bool {
	if e.Magnitude < sub.MinMagnitude {
		return false
	}
	return sub.Latitude == nil || sub.Longitude == nil ||
		quake.DistanceKm(*sub.Latitude, *sub.Longitude, e.Latitude, e.Longitude) <= sub.RadiusKm
}

// claim records that endpoint is told about e, unless it already was.
func (s *Service) claim(endpoint string, e quake.Earthquake) bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	kept := s.told[endpoint][:0]
	known := false
	for _, old := range s.told[endpoint] {
		if time.Since(old.OccurredAt.Time) > 2*recent {
			continue
		}
		kept = append(kept, old)
		known = known || old.ID == e.ID || quake.SameEvent(old, e)
	}
	if !known {
		kept = append(kept, e)
	}
	s.told[endpoint] = kept
	return !known
}

// Notify sends each subscription the recent events it asked for, once each.
func (s *Service) Notify(ctx context.Context, added []quake.Earthquake) {
	fresh := []quake.Earthquake{}
	for _, e := range added {
		if time.Since(e.OccurredAt.Time) <= recent {
			fresh = append(fresh, e)
		}
	}
	if len(fresh) == 0 {
		return
	}
	subs, err := s.store.Subscriptions(ctx)
	if err != nil {
		s.log.Error("push: subscriptions", "error", err)
		return
	}
	var wait sync.WaitGroup
	slots := make(chan struct{}, 16)
	for _, sub := range subs {
		for _, e := range fresh {
			if !wants(sub, e) || !s.claim(sub.Endpoint, e) {
				continue
			}
			payload, _ := json.Marshal(map[string]string{
				"title": fmt.Sprintf("M %.1f · %s", e.Magnitude, e.Place),
				"body":  e.OccurredAt.In(time.FixedZone("TRT", 3*3600)).Format("15:04"),
				"tag":   e.ID,
			})
			slots <- struct{}{}
			wait.Go(func() {
				defer func() { <-slots }()
				status, err := s.send(ctx, sub, payload)
				switch {
				case status == http.StatusNotFound || status == http.StatusGone:
					s.store.Unsubscribe(ctx, sub.Endpoint)
				case err != nil || status >= 300:
					s.log.Warn("push failed", "status", status, "error", err)
				}
			})
		}
	}
	wait.Wait()
}
