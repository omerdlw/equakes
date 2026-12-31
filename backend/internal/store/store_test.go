package store

import (
	"context"
	"path/filepath"
	"testing"
	"time"

	"equakes/internal/quake"
)

func record(id string, at time.Time, mag float64, revised bool) quake.Earthquake {
	place, province := quake.Place("CANSA-SELENDI (MANISA)")
	return quake.Earthquake{ID: id, Source: quake.Kandilli, OccurredAt: quake.At(at), Magnitude: mag,
		MagnitudeType: "ML", Latitude: 38.8, Longitude: 28.7, Place: place,
		Province: quake.Optional(province), RawPlace: place, Revised: revised}
}

func TestSaveAndFind(t *testing.T) {
	ctx := context.Background()
	s, err := Open(filepath.Join(t.TempDir(), "q.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer s.Close()
	at := time.Date(2026, 11, 24, 10, 0, 0, 0, time.UTC)

	added, err := s.Save(ctx, []quake.Earthquake{record("a", at, 2, false), record("b", at.Add(-time.Hour), 4, false)})
	if err != nil || len(added) != 2 {
		t.Fatal(added, err)
	}
	added, err = s.Save(ctx, []quake.Earthquake{record("a2", at.Add(time.Second), 2.3, true)})
	if err != nil || len(added) != 0 {
		t.Fatal("a revision is not new", added, err)
	}
	all, total, _ := s.Find(ctx, Query{})
	if total != 2 || all[0].ID != "a2" {
		t.Fatal(all)
	}
	_, total, _ = s.Find(ctx, Query{MinMag: 3, Text: "manisa", Province: "Manisa",
		Near: &Near{38.8, 28.7, 10}})
	if total != 1 {
		t.Fatal("filters", total)
	}
	_, total, _ = s.Find(ctx, Query{Near: &Near{41, 29, 10}})
	if total != 0 {
		t.Fatal("radius", total)
	}
	page, total, _ := s.Find(ctx, Query{Limit: 1, Offset: 1})
	if total != 2 || len(page) != 1 || page[0].ID != "b" {
		t.Fatal("paging", page)
	}
}
