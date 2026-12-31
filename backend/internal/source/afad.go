package source

import (
	"context"
	"encoding/json"
	"fmt"
	"math"
	"net/http"
	"strconv"
	"strings"
	"time"

	"equakes/internal/quake"
)

const AFADURL = "https://servisnet.afad.gov.tr/apigateway/deprem/apiv2/event/filter"

const naive = "2006-01-02T15:04:05"

type AFADSource struct {
	Client *http.Client
	URL    string
}

func (AFADSource) ID() quake.Source { return quake.AFAD }

// AFAD answers at most 1000 events, newest first, so long ranges are cut.
const afadStep = 48 * time.Hour

func (a AFADSource) Fetch(ctx context.Context, since time.Time) ([]quake.Earthquake, error) {
	records := []quake.Earthquake{}
	now := time.Now()
	// A window shorter than a second is a 400, so the loop stops a minute short.
	for from := since; now.Sub(from) > time.Minute; from = from.Add(afadStep) {
		to := from.Add(afadStep)
		if to.After(now) {
			to = now
		}
		url := fmt.Sprintf("%s?start=%s&end=%s&format=json", a.URL,
			from.UTC().Format(naive), to.UTC().Format(naive))
		body, err := get(ctx, a.Client, url, "AFAD")
		if err != nil {
			return nil, err
		}
		part, err := ParseAFAD(body)
		if err != nil {
			return nil, fmt.Errorf("AFAD beklenmeyen bir yanıt döndürdü")
		}
		records = append(records, part...)
	}
	if len(records) == 0 {
		return nil, fmt.Errorf("AFAD: %w", errEmpty)
	}
	return records, nil
}

func text(v any) string {
	s, _ := v.(string)
	return strings.TrimSpace(s)
}

func number(v any) (float64, bool) {
	if n, ok := v.(float64); ok {
		return n, true
	}
	n, err := strconv.ParseFloat(text(v), 64)
	return n, err == nil && !math.IsNaN(n) && !math.IsInf(n, 0)
}

func ParseAFAD(body []byte) ([]quake.Earthquake, error) {
	var events []map[string]any
	if err := json.Unmarshal(body, &events); err != nil {
		return nil, err
	}
	records := []quake.Earthquake{}
	for _, e := range events {
		at, err := time.Parse(naive, text(e["date"]))
		magnitude, okMag := number(e["magnitude"])
		lat, okLat := number(e["latitude"])
		lon, okLon := number(e["longitude"])
		if err != nil || !okMag || !okLat || !okLon || !quake.Valid(lat, lon) {
			continue
		}
		raw := text(e["location"])
		if raw == "" {
			var parts []string
			for _, p := range []string{text(e["district"]), text(e["province"])} {
				if p != "" {
					parts = append(parts, p)
				}
			}
			raw = strings.Join(parts, ", ")
		}
		if raw == "" {
			raw = "Konum bilgisi yok"
		}
		place, province := quake.Place(raw)
		if named := quake.ProvinceFrom(text(e["province"])); named != "" {
			province = named
		}
		kind := text(e["type"])
		if kind == "" {
			kind = "ML"
		}
		record := quake.Earthquake{
			ID:     quake.ID(quake.AFAD, at),
			Source: quake.AFAD, OccurredAt: quake.At(at),
			Magnitude: magnitude, MagnitudeType: kind,
			Latitude: lat, Longitude: lon,
			Place: place, Province: quake.Optional(province),
			RawPlace: raw, Revised: e["isEventUpdate"] == true,
		}
		if depth, ok := number(e["depth"]); ok {
			record.DepthKm = &depth
		}
		records = append(records, record)
	}
	return records, nil
}
