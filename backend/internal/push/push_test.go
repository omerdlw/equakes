package push

import (
	"context"
	"crypto/ecdh"
	"crypto/rand"
	"encoding/base64"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"testing"
	"time"

	"equakes/internal/quake"
	"equakes/internal/store"
)

func TestAllowed(t *testing.T) {
	for url, want := range map[string]bool{
		"https://fcm.googleapis.com/fcm/send/abc":            true,
		"https://updates.push.services.mozilla.com/wpush/v2": true,
		"https://web.push.apple.com/QG":                      true,
		"http://fcm.googleapis.com/x":                        false,
		"https://127.0.0.1/x":                                false,
		"https://fcm.googleapis.com.evil.test/x":             false,
		"https://fcm.googleapis.com:8080/x":                  false,
	} {
		if Allowed(url) != want {
			t.Errorf("Allowed(%q) != %v", url, want)
		}
	}
}

func TestNoticesMatchOnceAndOnlyWhenRecent(t *testing.T) {
	db, err := store.Open(filepath.Join(t.TempDir(), "t.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	ctx := context.Background()
	lat, lon := 40.0, 30.0
	db.Subscribe(ctx, store.Subscription{Endpoint: "near", MinMagnitude: 4, Latitude: &lat, Longitude: &lon, RadiusKm: 100})
	db.Subscribe(ctx, store.Subscription{Endpoint: "all", MinMagnitude: 5})

	sent := map[string]int{}
	s := New(db, slog.New(slog.DiscardHandler))
	s.send = func(_ context.Context, sub store.Subscription, _ []byte) (int, error) {
		sent[sub.Endpoint]++
		return 201, nil
	}
	now := time.Now()
	event := func(source quake.Source, mag, lat float64, at time.Time) quake.Earthquake {
		return quake.Earthquake{ID: quake.ID(source, at), Source: source, Magnitude: mag, Latitude: lat, Longitude: 30, OccurredAt: quake.At(at)}
	}
	s.Notify(ctx, []quake.Earthquake{
		event(quake.Kandilli, 4.5, 40.2, now),
		event(quake.AFAD, 4.6, 40.2, now.Add(time.Second)),
		event(quake.Kandilli, 6, 40, now.Add(-2*time.Hour)),
		event(quake.Kandilli, 4.5, 37, now),
	})
	if sent["near"] != 1 || sent["all"] != 0 {
		t.Fatalf("sent %v", sent)
	}
	s.Notify(ctx, []quake.Earthquake{event(quake.EMSC, 5.2, 40.2, now)})
	if sent["near"] != 1 || sent["all"] != 1 {
		t.Fatalf("sent %v", sent)
	}
}

func TestWebPushSignsAndEncrypts(t *testing.T) {
	db, err := store.Open(filepath.Join(t.TempDir(), "t.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	var auth, encoding string
	service := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		auth, encoding = r.Header.Get("Authorization"), r.Header.Get("Content-Encoding")
		w.WriteHeader(201)
	}))
	defer service.Close()
	browser, err := ecdh.P256().GenerateKey(rand.Reader)
	if err != nil {
		t.Fatal(err)
	}
	b64 := base64.RawURLEncoding.EncodeToString
	status, err := New(db, slog.New(slog.DiscardHandler)).webPush(context.Background(), store.Subscription{
		Endpoint: service.URL, P256dh: b64(browser.PublicKey().Bytes()), Auth: b64(make([]byte, 16)),
	}, []byte(`{"title":"x"}`))
	if err != nil || status != 201 || auth == "" || encoding != "aes128gcm" {
		t.Fatal(status, err, auth, encoding)
	}
}
