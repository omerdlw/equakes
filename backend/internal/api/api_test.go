package api

import (
	"context"
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"equakes/internal/feed"
	"equakes/internal/push"
	"equakes/internal/quake"
	"equakes/internal/store"
)

type fake struct {
	id   quake.Source
	fail *bool
}

func (f fake) ID() quake.Source { return f.id }

func (f fake) Fetch(context.Context, time.Time) ([]quake.Earthquake, error) {
	if *f.fail {
		return nil, errors.New("kapalı")
	}
	at := time.Now().Add(-time.Hour).Truncate(time.Second)
	return []quake.Earthquake{{ID: quake.ID(f.id, at), Source: f.id, OccurredAt: quake.At(at),
		Magnitude: 4.2, MagnitudeType: "ML", Latitude: 38, Longitude: 28, Place: "Ege", RawPlace: "EGE"}}, nil
}

func TestEndpoints(t *testing.T) {
	db, err := store.Open(filepath.Join(t.TempDir(), "q.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	down, up := true, false
	log := slog.New(slog.DiscardHandler)
	service := feed.New(db, log, fake{quake.Kandilli, &up}, fake{quake.AFAD, &down})
	handler := Server{Store: db, Feed: service, Push: push.New(db, log), Log: log}.Handler()

	call := func(path string, status int) map[string]any {
		t.Helper()
		w := httptest.NewRecorder()
		handler.ServeHTTP(w, httptest.NewRequest(http.MethodGet, path, nil))
		if w.Code != status {
			t.Fatalf("%s: %d %s", path, w.Code, w.Body)
		}
		var body map[string]any
		if err := json.Unmarshal(w.Body.Bytes(), &body); err != nil {
			t.Fatal(err)
		}
		return body
	}

	body := call("/v1/feed", 200)
	sources := body["sources"].([]any)
	if len(body["earthquakes"].([]any)) != 1 || sources[0].(map[string]any)["state"] != "ok" || sources[1].(map[string]any)["state"] != "down" {
		t.Fatal(body)
	}
	id := body["earthquakes"].([]any)[0].(map[string]any)["id"].(string)
	call("/v1/earthquakes/"+id, 200)
	call("/v1/earthquakes/nope", 404)
	if call("/v1/earthquakes?minMag=4&near=38,28", 200)["total"].(float64) != 1 {
		t.Fatal("list")
	}
	call("/v1/stats?source=kandilli", 200)
	if key := call("/v1/push/key", 200)["key"].(string); len(key) < 40 {
		t.Fatal("key", key)
	}
	post := func(body string) int {
		w := httptest.NewRecorder()
		handler.ServeHTTP(w, httptest.NewRequest(http.MethodPost, "/v1/push/subscribe", strings.NewReader(body)))
		return w.Code
	}
	const keys = `"keys":{"p256dh":"a","auth":"b"},"minMagnitude":4`
	if post(`{"endpoint":"https://fcm.googleapis.com/x",`+keys+`}`) != 200 || post(`{"endpoint":"https://10.0.0.1/x",`+keys+`}`) != 400 {
		t.Fatal("subscribe")
	}
	for _, bad := range []string{"minMag=x", "source=usgs", "near=1", "from=yesterday", "limit=-1", "province=Atlantis"} {
		call("/v1/earthquakes?"+bad, 400)
	}
}
