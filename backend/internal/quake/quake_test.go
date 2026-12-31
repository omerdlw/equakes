package quake

import (
	"testing"
	"time"
)

func TestPlace(t *testing.T) {
	for raw, want := range map[string][2]string{
		"CANSA-SELENDI (MANISA)": {"Cansa-Selendi (Manisa)", "Manisa"},
		"ASAGIERHACI-(IGDIR)":    {"Asagierhaci (Iğdır)", "Iğdır"},
		"Ilgın (Konya)":          {"Ilgın (Konya)", "Konya"},
		"EGE DENIZI":             {"Ege Denizi", ""},
	} {
		place, province := Place(raw)
		if place != want[0] || province != want[1] {
			t.Errorf("Place(%q) = %q, %q; want %q", raw, place, province, want)
		}
	}
}

func TestSameEventAndRevision(t *testing.T) {
	at := time.Date(2026, 11, 24, 10, 0, 0, 0, time.UTC)
	a := Earthquake{Source: Kandilli, OccurredAt: At(at), Latitude: 38, Longitude: 28}
	b := Earthquake{Source: AFAD, OccurredAt: At(at.Add(2 * time.Minute)), Latitude: 38.1, Longitude: 28.1}
	if !SameEvent(a, b) {
		t.Error("expected one event")
	}
	b.OccurredAt = At(at.Add(4 * time.Minute))
	if SameEvent(a, b) {
		t.Error("too far apart in time")
	}
	c := a
	c.OccurredAt = At(at.Add(time.Second))
	if !Revises(c, a) || Revises(b, a) {
		t.Error("revision rule")
	}
}
