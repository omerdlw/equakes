// Package quake holds the earthquake record and the pure rules about it.
package quake

import (
	"math"
	"time"
)

type Source string

const (
	Kandilli Source = "kandilli"
	AFAD     Source = "afad"
	EMSC     Source = "emsc"
)

// Sources is the preference order when two report at the same instant.
var Sources = []Source{Kandilli, AFAD, EMSC}

type Earthquake struct {
	ID            string   `json:"id"`
	Source        Source   `json:"source"`
	OccurredAt    Time     `json:"occurredAt"`
	Magnitude     float64  `json:"magnitude"`
	MagnitudeType string   `json:"magnitudeType"`
	DepthKm       *float64 `json:"depthKm"`
	Latitude      float64  `json:"latitude"`
	Longitude     float64  `json:"longitude"`
	Place         string   `json:"place"`
	Province      *string  `json:"province"`
	RawPlace      string   `json:"rawPlace"`
	Revised       bool     `json:"revised"`
	// Also holds the other sources' readings of the same event.
	Also []Earthquake `json:"also,omitempty"`
}

// Time marshals like JavaScript's toISOString.
type Time struct{ time.Time }

const isoMillis = "2006-01-02T15:04:05.000Z"

func At(t time.Time) Time { return Time{t.UTC()} }

func (t Time) ISO() string { return t.UTC().Format(isoMillis) }

func (t Time) MarshalJSON() ([]byte, error) { return []byte(`"` + t.ISO() + `"`), nil }

func (t *Time) UnmarshalJSON(b []byte) error {
	parsed, err := time.Parse(`"`+time.RFC3339Nano+`"`, string(b))
	t.Time = parsed.UTC()
	return err
}

func ID(source Source, at time.Time) string { return string(source) + "-" + At(at).ISO() }

// Valid reports whether the coordinates are on the globe.
func Valid(lat, lon float64) bool { return math.Abs(lat) <= 90 && math.Abs(lon) <= 180 }

const earthRadiusKm = 6371

func DistanceKm(aLat, aLon, bLat, bLon float64) float64 {
	const radian = math.Pi / 180
	dLat, dLon := (bLat-aLat)*radian, (bLon-aLon)*radian
	h := math.Pow(math.Sin(dLat/2), 2) +
		math.Cos(aLat*radian)*math.Cos(bLat*radian)*math.Pow(math.Sin(dLon/2), 2)
	return 2 * earthRadiusKm * math.Asin(math.Min(1, math.Sqrt(h)))
}

const (
	sameEventGap = 3 * time.Minute
	sameEventKm  = 50
)

// SameEvent reports whether two sources are describing one earthquake.
func SameEvent(a, b Earthquake) bool {
	return a.Source != b.Source &&
		a.OccurredAt.Sub(b.OccurredAt.Time).Abs() <= sameEventGap &&
		DistanceKm(a.Latitude, a.Longitude, b.Latitude, b.Longitude) <= sameEventKm
}

const (
	revisionGap = time.Minute
	revisionDeg = 0.1
)

// Revises reports whether next is a newer reading of prev from the same source.
func Revises(next, prev Earthquake) bool {
	return next.Source == prev.Source &&
		next.OccurredAt.Sub(prev.OccurredAt.Time).Abs() <= revisionGap &&
		math.Abs(next.Latitude-prev.Latitude) <= revisionDeg &&
		math.Abs(next.Longitude-prev.Longitude) <= revisionDeg
}
