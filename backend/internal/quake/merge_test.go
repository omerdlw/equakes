package quake

import (
	"testing"
	"time"
)

func rec(source Source, minute int, lat float64) Earthquake {
	at := time.Date(2026, 12, 1, 12, minute, 0, 0, time.UTC)
	return Earthquake{ID: ID(source, at), Source: source, OccurredAt: At(at), Latitude: lat, Longitude: 30}
}

func TestMergeFoldsSourcesByPreference(t *testing.T) {
	got := Merge([]Earthquake{rec(EMSC, 1, 40), rec(AFAD, 0, 40), rec(Kandilli, 1, 40.1)})
	if len(got) != 1 || got[0].Source != Kandilli || len(got[0].Also) != 2 || got[0].Also[0].Source != AFAD {
		t.Fatalf("got %+v", got)
	}
}

func TestMergeKeepsSeparateEvents(t *testing.T) {
	got := Merge([]Earthquake{rec(AFAD, 0, 40), rec(AFAD, 1, 40), rec(Kandilli, 1, 40), rec(Kandilli, 30, 40), rec(EMSC, 0, 45)})
	// AFAD 12:01 pairs with Kandilli 12:01; the earlier AFAD one stays alone.
	if len(got) != 4 {
		t.Fatalf("want 4 events, got %d", len(got))
	}
	for _, e := range got {
		if e.OccurredAt.Minute() == 1 && (len(e.Also) != 1 || e.Also[0].OccurredAt.Minute() != 1) {
			t.Fatalf("wrong pair %+v", e)
		}
	}
}

func TestMergeKeepsInputOrder(t *testing.T) {
	got := Merge([]Earthquake{rec(AFAD, 30, 40), rec(Kandilli, 10, 40), rec(AFAD, 0, 40)})
	if len(got) != 3 || got[0].OccurredAt.Minute() != 30 || got[2].OccurredAt.Minute() != 0 {
		t.Fatalf("order lost %+v", got)
	}
}
