// Package api is the HTTP face of the archive.
package api

import (
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"math"
	"net/http"
	"slices"
	"strconv"
	"strings"
	"time"

	"equakes/internal/feed"
	"equakes/internal/push"
	"equakes/internal/quake"
	"equakes/internal/store"
)

const (
	day          = 24 * time.Hour
	defaultLimit = 100
	maxLimit     = 2000
	heartbeat    = 20 * time.Second
	pollWindow   = day
)

type Server struct {
	Store *store.Store
	Feed  *feed.Service
	Push  *push.Service
	Log   *slog.Logger
}

func (s Server) Handler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /healthz", s.health)
	mux.HandleFunc("GET /v1/feed", s.feed)
	mux.HandleFunc("GET /v1/earthquakes", s.list)
	mux.HandleFunc("GET /v1/earthquakes/{id}", s.one)
	mux.HandleFunc("GET /v1/stats", s.stats)
	mux.HandleFunc("GET /v1/stream", s.stream)
	mux.HandleFunc("GET /v1/push/key", s.pushKey)
	mux.HandleFunc("POST /v1/push/subscribe", s.subscribe)
	mux.HandleFunc("POST /v1/push/unsubscribe", s.unsubscribe)
	return mux
}

func send(w http.ResponseWriter, status int, body any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(body)
}

func (s Server) fail(w http.ResponseWriter, status int, err error) {
	message := err.Error()
	if status >= 500 {
		s.Log.Error("request failed", "error", err)
		message = "sunucu hatası"
	}
	send(w, status, map[string]string{"error": message})
}

func (s Server) health(w http.ResponseWriter, _ *http.Request) {
	send(w, 200, map[string]any{"ok": true, "sources": s.Feed.Statuses()})
}

type feedBody struct {
	Earthquakes []quake.Earthquake `json:"earthquakes"`
	Sources     []feed.Status      `json:"sources"`
	GeneratedAt quake.Time         `json:"generatedAt"`
}

// feed is the last 24 hours. It reads the sources first when they are old.
func (s Server) feed(w http.ResponseWriter, r *http.Request) {
	s.Feed.Poll(r.Context(), pollWindow)
	now := time.Now()
	records, _, err := s.Store.Find(r.Context(), store.Query{From: now.Add(-day)})
	if err != nil {
		s.fail(w, 500, err)
		return
	}
	send(w, 200, feedBody{records, s.Feed.Statuses(), quake.At(now)})
}

// ParseQuery reads the filters every list and stats request shares.
func ParseQuery(values map[string][]string) (store.Query, error) {
	get := func(key string) string {
		if v := values[key]; len(v) > 0 {
			return strings.TrimSpace(v[0])
		}
		return ""
	}
	q := store.Query{Text: get("q"), Sort: get("sort"), Ascending: get("order") == "asc", Limit: defaultLimit}

	for key, target := range map[string]*time.Time{"from": &q.From, "to": &q.To} {
		if raw := get(key); raw != "" {
			at, err := time.Parse(time.RFC3339, raw)
			if err != nil {
				if at, err = time.Parse(time.DateOnly, raw); err != nil {
					return q, fmt.Errorf("%s: RFC 3339 ya da YYYY-AA-GG olmalı", key)
				}
				if key == "to" {
					at = at.Add(day - time.Millisecond)
				}
			}
			*target = at
		}
	}
	for key, target := range map[string]*float64{"minMag": &q.MinMag, "maxMag": &q.MaxMag} {
		if raw := get(key); raw != "" {
			v, err := strconv.ParseFloat(raw, 64)
			if err != nil || math.IsNaN(v) || v < 0 || v > 10 {
				return q, fmt.Errorf("%s: 0 ile 10 arasında olmalı", key)
			}
			*target = v
		}
	}
	for key, target := range map[string]*int{"limit": &q.Limit, "offset": &q.Offset} {
		if raw := get(key); raw != "" {
			v, err := strconv.Atoi(raw)
			if err != nil || v < 0 {
				return q, fmt.Errorf("%s: sıfır ya da büyük bir tam sayı olmalı", key)
			}
			*target = v
		}
	}
	if q.Limit == 0 || q.Limit > maxLimit {
		q.Limit = maxLimit
	}
	switch source := quake.Source(get("source")); source {
	case "", quake.Kandilli, quake.AFAD, quake.EMSC:
		q.Source = source
	default:
		return q, errors.New("source: kandilli, afad ya da emsc olmalı")
	}
	if raw := get("province"); raw != "" {
		if q.Province = quake.ProvinceFrom(raw); q.Province == "" {
			return q, errors.New("province: bilinmeyen il")
		}
	}
	if raw := get("near"); raw != "" {
		lat, lon, found := strings.Cut(raw, ",")
		a, errA := strconv.ParseFloat(lat, 64)
		b, errB := strconv.ParseFloat(lon, 64)
		if !found || errA != nil || errB != nil || !quake.Valid(a, b) {
			return q, errors.New("near: enlem,boylam olmalı")
		}
		radius := 50.0
		if raw := get("radius"); raw != "" {
			v, err := strconv.ParseFloat(raw, 64)
			if err != nil || !(v > 0 && v <= 2000) {
				return q, errors.New("radius: 0 ile 2000 km arasında olmalı")
			}
			radius = v
		}
		q.Near = &store.Near{Latitude: a, Longitude: b, RadiusKm: radius}
	}
	return q, nil
}

func (s Server) list(w http.ResponseWriter, r *http.Request) {
	q, err := ParseQuery(r.URL.Query())
	if err != nil {
		s.fail(w, 400, err)
		return
	}
	records, total, err := s.Store.Find(r.Context(), q)
	if err != nil {
		s.fail(w, 500, err)
		return
	}
	send(w, 200, map[string]any{"earthquakes": records, "total": total, "limit": q.Limit, "offset": q.Offset})
}

type nearby struct {
	quake.Earthquake
	Km float64 `json:"km"`
}

// one returns a record, the other sources' readings of it and what shook nearby.
func (s Server) one(w http.ResponseWriter, r *http.Request) {
	record, found, err := s.Store.Get(r.Context(), r.PathValue("id"))
	if err != nil {
		s.fail(w, 500, err)
		return
	}
	if !found {
		s.fail(w, 404, errors.New("deprem bulunamadı"))
		return
	}
	const radius = 50
	around, _, err := s.Store.Find(r.Context(), store.Query{
		From: record.OccurredAt.Add(-day), To: record.OccurredAt.Add(day),
		Near: &store.Near{Latitude: record.Latitude, Longitude: record.Longitude, RadiusKm: radius},
	})
	if err != nil {
		s.fail(w, 500, err)
		return
	}
	close := []nearby{}
	for _, event := range around {
		readings := append([]quake.Earthquake{event}, event.Also...)
		if i := slices.IndexFunc(readings, func(q quake.Earthquake) bool { return q.ID == record.ID }); i >= 0 {
			record.Also = slices.Delete(readings, i, i+1)
			for j := range record.Also {
				record.Also[j].Also = nil
			}
			continue
		}
		close = append(close, nearby{event, quake.DistanceKm(record.Latitude, record.Longitude, event.Latitude, event.Longitude)})
	}
	send(w, 200, map[string]any{"earthquake": record, "nearby": close})
}

type bucket struct {
	Day   string  `json:"day"`
	Count int     `json:"count"`
	Max   float64 `json:"max"`
}

type count struct {
	Province string  `json:"province"`
	Count    int     `json:"count"`
	Max      float64 `json:"max"`
}

var istanbul = time.FixedZone("Europe/Istanbul", 3*60*60)

// stats summarises the matching events; the window is seven days unless from says.
func (s Server) stats(w http.ResponseWriter, r *http.Request) {
	q, err := ParseQuery(r.URL.Query())
	if err != nil {
		s.fail(w, 400, err)
		return
	}
	if q.From.IsZero() {
		q.From = time.Now().Add(-7 * day)
	}
	q.Limit, q.Offset, q.Sort, q.Ascending = 0, 0, "time", true
	records, total, err := s.Store.Find(r.Context(), q)
	if err != nil {
		s.fail(w, 500, err)
		return
	}
	days := []bucket{}
	tiers := map[string]int{"minor": 0, "light": 0, "moderate": 0, "strong": 0}
	provinces := map[string]*count{}
	var strongest *quake.Earthquake
	for _, e := range records {
		key := e.OccurredAt.In(istanbul).Format(time.DateOnly)
		if len(days) == 0 || days[len(days)-1].Day != key {
			days = append(days, bucket{Day: key})
		}
		last := &days[len(days)-1]
		last.Count++
		last.Max = max(last.Max, e.Magnitude)
		tiers[Tier(e.Magnitude)]++
		if e.Province != nil {
			c := provinces[*e.Province]
			if c == nil {
				c = &count{Province: *e.Province}
				provinces[*e.Province] = c
			}
			c.Count++
			c.Max = max(c.Max, e.Magnitude)
		}
		if strongest == nil || e.Magnitude > strongest.Magnitude {
			strongest = &e
		}
	}
	oldest, err := s.Store.Oldest(r.Context())
	if err != nil {
		s.fail(w, 500, err)
		return
	}
	var since *quake.Time
	if !oldest.IsZero() {
		at := quake.At(oldest)
		since = &at
	}
	send(w, 200, map[string]any{
		"since": since, "source": q.Source, "from": quake.At(q.From), "total": total,
		"days": days, "tiers": tiers, "provinces": Top(provinces, 10), "strongest": strongest,
	})
}

func (s Server) stream(w http.ResponseWriter, r *http.Request) {
	flusher, ok := w.(http.Flusher)
	if !ok {
		s.fail(w, 500, errors.New("streaming unsupported"))
		return
	}
	updates, stop := s.Feed.Listen()
	defer stop()
	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-store, no-transform")
	w.Header().Set("X-Accel-Buffering", "no")
	fmt.Fprint(w, "retry: 5000\n\n")
	flusher.Flush()
	beat := time.NewTicker(heartbeat)
	defer beat.Stop()
	for {
		select {
		case <-r.Context().Done():
			return
		case <-beat.C:
			fmt.Fprint(w, ": beat\n\n")
		case update := <-updates:
			data, err := json.Marshal(update)
			if err != nil {
				continue
			}
			fmt.Fprintf(w, "event: update\ndata: %s\n\n", data)
		}
		flusher.Flush()
	}
}
