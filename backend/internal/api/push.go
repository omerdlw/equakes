package api

import (
	"encoding/json"
	"errors"
	"net/http"

	"equakes/internal/push"
	"equakes/internal/quake"
	"equakes/internal/store"
)

type subscribeBody struct {
	Endpoint string `json:"endpoint"`
	Keys     struct {
		P256dh string `json:"p256dh"`
		Auth   string `json:"auth"`
	} `json:"keys"`
	MinMagnitude float64  `json:"minMagnitude"`
	Latitude     *float64 `json:"latitude"`
	Longitude    *float64 `json:"longitude"`
	RadiusKm     float64  `json:"radiusKm"`
}

func decode(w http.ResponseWriter, r *http.Request, into any) error {
	return json.NewDecoder(http.MaxBytesReader(w, r.Body, 8<<10)).Decode(into)
}

func (s Server) pushKey(w http.ResponseWriter, r *http.Request) {
	key, err := s.Push.PublicKey(r.Context())
	if err != nil {
		s.fail(w, 500, err)
		return
	}
	send(w, 200, map[string]string{"key": key})
}

func (s Server) subscribe(w http.ResponseWriter, r *http.Request) {
	var b subscribeBody
	if err := decode(w, r, &b); err != nil || !push.Allowed(b.Endpoint) || b.Keys.P256dh == "" || b.Keys.Auth == "" ||
		b.MinMagnitude < 2 || b.MinMagnitude > 8 ||
		(b.Latitude == nil) != (b.Longitude == nil) ||
		b.Latitude != nil && (!quake.Valid(*b.Latitude, *b.Longitude) || b.RadiusKm <= 0 || b.RadiusKm > 2000) {
		s.fail(w, 400, errors.New("geçersiz abonelik"))
		return
	}
	err := s.Store.Subscribe(r.Context(), store.Subscription{
		Endpoint: b.Endpoint, P256dh: b.Keys.P256dh, Auth: b.Keys.Auth,
		MinMagnitude: b.MinMagnitude, Latitude: b.Latitude, Longitude: b.Longitude, RadiusKm: b.RadiusKm,
	})
	if errors.Is(err, store.ErrFull) {
		s.fail(w, 429, err)
		return
	}
	if err != nil {
		s.fail(w, 500, err)
		return
	}
	send(w, 200, map[string]bool{"ok": true})
}

func (s Server) unsubscribe(w http.ResponseWriter, r *http.Request) {
	var b subscribeBody
	if err := decode(w, r, &b); err != nil || b.Endpoint == "" {
		s.fail(w, 400, errors.New("geçersiz abonelik"))
		return
	}
	if err := s.Store.Unsubscribe(r.Context(), b.Endpoint); err != nil {
		s.fail(w, 500, err)
		return
	}
	send(w, 200, map[string]bool{"ok": true})
}
