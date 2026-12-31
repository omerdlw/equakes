// Package store keeps every earthquake seen, in SQLite.
package store

import (
	"context"
	"database/sql"
	"math"
	"strings"
	"time"

	_ "modernc.org/sqlite"

	"equakes/internal/quake"
)

const schema = `
CREATE TABLE IF NOT EXISTS earthquakes (
  id TEXT PRIMARY KEY, source TEXT NOT NULL, occurred_at INTEGER NOT NULL,
  magnitude REAL NOT NULL, magnitude_type TEXT NOT NULL, depth_km REAL,
  latitude REAL NOT NULL, longitude REAL NOT NULL,
  place TEXT NOT NULL, province TEXT, raw_place TEXT NOT NULL,
  revised INTEGER NOT NULL, search TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS earthquakes_time ON earthquakes (occurred_at DESC);
CREATE INDEX IF NOT EXISTS earthquakes_source_time ON earthquakes (source, occurred_at);
`

const columns = "id, source, occurred_at, magnitude, magnitude_type, depth_km, latitude, longitude, place, province, raw_place, revised"

type Store struct{ db *sql.DB }

func Open(path string) (*Store, error) {
	db, err := sql.Open("sqlite", path+"?_pragma=journal_mode(WAL)&_pragma=busy_timeout(5000)&_pragma=synchronous(NORMAL)")
	if err != nil {
		return nil, err
	}
	db.SetMaxOpenConns(1)
	if _, err := db.Exec(schema + pushSchema + metaSchema); err != nil {
		db.Close()
		return nil, err
	}
	return &Store{db}, nil
}

func (s *Store) Close() error { return s.db.Close() }

// Save writes records and returns the ones never seen before. A revision
// replaces the reading it revises, even when its time moved.
func (s *Store) Save(ctx context.Context, records []quake.Earthquake) ([]quake.Earthquake, error) {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback()

	// Ids listed in this batch are live readings and never replaced.
	listed := make(map[string]bool, len(records))
	for _, r := range records {
		listed[r.ID] = true
	}

	var added []quake.Earthquake
	for _, r := range records {
		var known bool
		if err := tx.QueryRowContext(ctx, "SELECT EXISTS(SELECT 1 FROM earthquakes WHERE id = ?)", r.ID).Scan(&known); err != nil {
			return nil, err
		}
		if !known && r.Revised {
			at := r.OccurredAt.UnixMilli()
			rows, err := tx.QueryContext(ctx, "SELECT "+columns+" FROM earthquakes WHERE source = ? AND occurred_at BETWEEN ? AND ?",
				r.Source, at-60_000, at+60_000)
			if err != nil {
				return nil, err
			}
			previous, err := scan(rows)
			if err != nil {
				return nil, err
			}
			for _, p := range previous {
				if !listed[p.ID] && quake.Revises(r, p) {
					if _, err := tx.ExecContext(ctx, "DELETE FROM earthquakes WHERE id = ?", p.ID); err != nil {
						return nil, err
					}
					known = true
				}
			}
		}
		province := ""
		if r.Province != nil {
			province = *r.Province
		}
		search := quake.Fold(strings.Join([]string{r.Place, province, r.RawPlace, string(r.Source)}, " "))
		if _, err := tx.ExecContext(ctx, "INSERT OR REPLACE INTO earthquakes ("+columns+", search) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)",
			r.ID, r.Source, r.OccurredAt.UnixMilli(), r.Magnitude, r.MagnitudeType, r.DepthKm,
			r.Latitude, r.Longitude, r.Place, r.Province, r.RawPlace, r.Revised, search); err != nil {
			return nil, err
		}
		if !known {
			added = append(added, r)
		}
	}
	return added, tx.Commit()
}

type Near struct{ Latitude, Longitude, RadiusKm float64 }

// Query narrows the archive. Zero values do not filter.
type Query struct {
	From, To       time.Time
	MinMag, MaxMag float64
	Source         quake.Source
	Province, Text string
	Near           *Near
	Sort           string // time, magnitude or depth
	Ascending      bool
	Limit, Offset  int
}

func (q Query) where() (string, []any) {
	clauses, args := []string{"1=1"}, []any{}
	add := func(clause string, values ...any) {
		clauses = append(clauses, clause)
		args = append(args, values...)
	}
	if !q.From.IsZero() {
		add("occurred_at >= ?", q.From.UnixMilli())
	}
	if !q.To.IsZero() {
		add("occurred_at <= ?", q.To.UnixMilli())
	}
	if q.MinMag > 0 {
		add("magnitude >= ?", q.MinMag)
	}
	if q.MaxMag > 0 {
		add("magnitude <= ?", q.MaxMag)
	}
	if q.Source != "" {
		add("source = ?", q.Source)
	}
	if q.Province != "" {
		add("province = ?", q.Province)
	}
	for _, term := range strings.Fields(quake.Fold(q.Text)) {
		add("instr(search, ?) > 0", term)
	}
	if n := q.Near; n != nil {
		// A box first; the exact circle is checked on the rows.
		dLat := n.RadiusKm / 111
		dLon := dLat / math.Max(0.1, math.Cos(n.Latitude*math.Pi/180))
		add("latitude BETWEEN ? AND ?", n.Latitude-dLat, n.Latitude+dLat)
		add("longitude BETWEEN ? AND ?", n.Longitude-dLon, n.Longitude+dLon)
	}
	return strings.Join(clauses, " AND "), args
}

var sorts = map[string]string{"time": "occurred_at", "magnitude": "magnitude", "depth": "COALESCE(depth_km, -1)"}

// Find returns one page and the number of matches.
func (s *Store) Find(ctx context.Context, q Query) ([]quake.Earthquake, int, error) {
	where, args := q.where()
	column, ok := sorts[q.Sort]
	if !ok {
		column = "occurred_at"
	}
	direction := "DESC"
	if q.Ascending {
		direction = "ASC"
	}
	statement := "SELECT " + columns + " FROM earthquakes WHERE " + where +
		" ORDER BY " + column + " " + direction + ", occurred_at DESC, source DESC"
	rows, err := s.db.QueryContext(ctx, statement, args...)
	if err != nil {
		return nil, 0, err
	}
	all, err := scan(rows)
	if err != nil {
		return nil, 0, err
	}
	if n := q.Near; n != nil {
		kept := all[:0]
		for _, r := range all {
			if quake.DistanceKm(n.Latitude, n.Longitude, r.Latitude, r.Longitude) <= n.RadiusKm {
				kept = append(kept, r)
			}
		}
		all = kept
	}
	if q.Source == "" {
		all = quake.Merge(all)
	}
	total := len(all)
	from := min(max(q.Offset, 0), total)
	to := total
	if q.Limit > 0 {
		to = min(from+q.Limit, total)
	}
	return all[from:to], total, nil
}

// Get returns one record; ok is false when there is none.
func (s *Store) Get(ctx context.Context, id string) (quake.Earthquake, bool, error) {
	rows, err := s.db.QueryContext(ctx, "SELECT "+columns+" FROM earthquakes WHERE id = ?", id)
	if err != nil {
		return quake.Earthquake{}, false, err
	}
	found, err := scan(rows)
	if err != nil || len(found) == 0 {
		return quake.Earthquake{}, false, err
	}
	return found[0], true, nil
}

func scan(rows *sql.Rows) ([]quake.Earthquake, error) {
	defer rows.Close()
	records := []quake.Earthquake{}
	for rows.Next() {
		var r quake.Earthquake
		var at int64
		if err := rows.Scan(&r.ID, &r.Source, &at, &r.Magnitude, &r.MagnitudeType, &r.DepthKm,
			&r.Latitude, &r.Longitude, &r.Place, &r.Province, &r.RawPlace, &r.Revised); err != nil {
			return nil, err
		}
		r.OccurredAt = quake.At(time.UnixMilli(at))
		records = append(records, r)
	}
	return records, rows.Err()
}
