package source

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
	"time"

	"equakes/internal/quake"
)

const EMSCURL = "https://www.seismicportal.eu/fdsnws/event/1/query"

// EMSCSource reads the European-Mediterranean centre's list, cut to the box
// around Türkiye.
type EMSCSource struct {
	Client *http.Client
	URL    string
}

func (EMSCSource) ID() quake.Source { return quake.EMSC }

// The most one request returns.
const emscLimit = 20000

func (e EMSCSource) query(ctx context.Context, extra string) ([]quake.Earthquake, error) {
	url := fmt.Sprintf("%s?format=json&limit=%d&minlat=34&maxlat=44&minlon=24&maxlon=47&%s", e.URL, emscLimit, extra)
	body, err := get(ctx, e.Client, url, "EMSC")
	if err != nil {
		return nil, err
	}
	// Nothing to report is an empty 204.
	if len(body) == 0 {
		return nil, nil
	}
	records, err := ParseEMSC(body)
	if err != nil {
		return nil, fmt.Errorf("EMSC beklenmeyen bir yanıt döndürdü")
	}
	return records, nil
}

// History reads a past window. It is the only source that keeps one.
func (e EMSCSource) History(ctx context.Context, from, to time.Time, minMagnitude float64) ([]quake.Earthquake, error) {
	extra := fmt.Sprintf("start=%s&end=%s", from.UTC().Format(naive), to.UTC().Format(naive))
	if minMagnitude > 0 {
		extra += fmt.Sprintf("&minmag=%g", minMagnitude)
	}
	return e.query(ctx, extra)
}

func (e EMSCSource) Fetch(ctx context.Context, since time.Time) ([]quake.Earthquake, error) {
	records, err := e.query(ctx, "start="+since.UTC().Format(naive))
	if err != nil {
		return nil, err
	}
	if len(records) == 0 {
		return nil, fmt.Errorf("EMSC: %w", errEmpty)
	}
	return records, nil
}

func ParseEMSC(body []byte) ([]quake.Earthquake, error) {
	var list struct {
		Features []struct {
			Properties struct {
				Unid   string   `json:"unid"`
				Time   string   `json:"time"`
				Region string   `json:"flynn_region"`
				Lat    *float64 `json:"lat"`
				Lon    *float64 `json:"lon"`
				Depth  *float64 `json:"depth"`
				Mag    *float64 `json:"mag"`
				Type   string   `json:"magtype"`
				Event  string   `json:"evtype"`
			} `json:"properties"`
		} `json:"features"`
	}
	if err := json.Unmarshal(body, &list); err != nil {
		return nil, err
	}
	records := []quake.Earthquake{}
	for _, feature := range list.Features {
		p := feature.Properties
		at, err := time.Parse(time.RFC3339Nano, p.Time)
		// Event types ending in "e" are earthquakes; the rest are blasts.
		if err != nil || p.Unid == "" || p.Mag == nil || p.Lat == nil || p.Lon == nil ||
			!quake.Valid(*p.Lat, *p.Lon) || (p.Event != "" && !strings.HasSuffix(p.Event, "e")) {
			continue
		}
		place, province := quake.Locate(p.Region, *p.Lat, *p.Lon)
		kind := strings.ToUpper(p.Type)
		if kind == "" {
			kind = "ML"
		}
		records = append(records, quake.Earthquake{
			// The centre keeps its id when it revises a reading.
			ID: string(quake.EMSC) + "-" + p.Unid, Source: quake.EMSC, OccurredAt: quake.At(at),
			Magnitude: *p.Mag, MagnitudeType: kind, DepthKm: p.Depth,
			Latitude: *p.Lat, Longitude: *p.Lon,
			Place: place, Province: quake.Optional(province), RawPlace: p.Region,
		})
	}
	return records, nil
}
