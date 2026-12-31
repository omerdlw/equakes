package source

import (
	"context"
	"fmt"
	"net/http"
	"regexp"
	"strconv"
	"strings"
	"time"

	"golang.org/x/text/encoding/charmap"

	"equakes/internal/quake"
)

const KandilliURL = "http://www.koeri.boun.edu.tr/scripts/lst0.asp"

var row = regexp.MustCompile(`^(\d{4}\.\d{2}\.\d{2} \d{2}:\d{2}:\d{2})\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\S+)\s+(\S+)\s+(\S+)\s+(.+?)\s+(İlksel|REVIZE\d*)(?:\s.*)?$`)

var istanbul = time.FixedZone("Europe/Istanbul", 3*60*60)

type KandilliSource struct {
	Client *http.Client
	URL    string
}

func (KandilliSource) ID() quake.Source { return quake.Kandilli }

func (k KandilliSource) Fetch(ctx context.Context, _ time.Time) ([]quake.Earthquake, error) {
	body, err := get(ctx, k.Client, k.URL, "Kandilli")
	if err != nil {
		return nil, err
	}
	text, err := charmap.Windows1254.NewDecoder().Bytes(body)
	if err != nil {
		return nil, fmt.Errorf("Kandilli yanıtı okunamadı")
	}
	records := ParseKandilli(string(text))
	if len(records) == 0 {
		return nil, fmt.Errorf("Kandilli: %w", errEmpty)
	}
	return records, nil
}

func ParseKandilli(html string) []quake.Earthquake {
	var records []quake.Earthquake
	for _, line := range strings.Split(html, "\n") {
		if record, ok := parseLine(strings.TrimSpace(line)); ok {
			records = append(records, record)
		}
	}
	return records
}

func parseLine(line string) (quake.Earthquake, bool) {
	m := row.FindStringSubmatch(line)
	if m == nil {
		return quake.Earthquake{}, false
	}
	at, err := time.ParseInLocation("2006.01.02 15:04:05", m[1], istanbul)
	if err != nil {
		return quake.Earthquake{}, false
	}
	// Columns are MD, ML, Mw; the preference is Mw, ML, MD.
	var magnitude float64
	var kind string
	for _, c := range []struct{ value, kind string }{{m[7], "MW"}, {m[6], "ML"}, {m[5], "MD"}} {
		if v, err := strconv.ParseFloat(c.value, 64); err == nil && v > 0 {
			magnitude, kind = v, c.kind
			break
		}
	}
	lat, _ := strconv.ParseFloat(m[2], 64)
	lon, _ := strconv.ParseFloat(m[3], 64)
	depth, _ := strconv.ParseFloat(m[4], 64)
	if kind == "" || !quake.Valid(lat, lon) {
		return quake.Earthquake{}, false
	}
	place, province := quake.Place(m[8])
	return quake.Earthquake{
		ID:     quake.ID(quake.Kandilli, at),
		Source: quake.Kandilli, OccurredAt: quake.At(at),
		Magnitude: magnitude, MagnitudeType: kind, DepthKm: &depth,
		Latitude: lat, Longitude: lon,
		Place: place, Province: quake.Optional(province),
		RawPlace: strings.TrimSpace(m[8]),
		Revised:  strings.HasPrefix(m[9], "REVIZE"),
	}, true
}
