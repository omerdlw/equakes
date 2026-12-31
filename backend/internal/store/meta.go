package store

import (
	"context"
	"database/sql"
	"errors"
	"time"
)

const metaSchema = `CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value INTEGER NOT NULL);`

// Mark reads a remembered moment; zero when there is none.
func (s *Store) Mark(ctx context.Context, key string) (time.Time, error) {
	var at int64
	err := s.db.QueryRowContext(ctx, "SELECT value FROM meta WHERE key = ?", key).Scan(&at)
	if errors.Is(err, sql.ErrNoRows) {
		return time.Time{}, nil
	}
	return time.UnixMilli(at).UTC(), err
}

func (s *Store) SetMark(ctx context.Context, key string, at time.Time) error {
	_, err := s.db.ExecContext(ctx, "INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)", key, at.UnixMilli())
	return err
}

// Oldest is when the archive begins; zero when it is empty.
func (s *Store) Oldest(ctx context.Context) (time.Time, error) {
	var at sql.NullInt64
	err := s.db.QueryRowContext(ctx, "SELECT MIN(occurred_at) FROM earthquakes").Scan(&at)
	if !at.Valid {
		return time.Time{}, err
	}
	return time.UnixMilli(at.Int64).UTC(), err
}
