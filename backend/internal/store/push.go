package store

import (
	"context"
	"database/sql"
	"errors"
)

const pushSchema = `
CREATE TABLE IF NOT EXISTS push_keys (id INTEGER PRIMARY KEY CHECK (id = 1), private TEXT NOT NULL, public TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS push_subscriptions (
  endpoint TEXT PRIMARY KEY, p256dh TEXT NOT NULL, auth TEXT NOT NULL,
  min_magnitude REAL NOT NULL, latitude REAL, longitude REAL, radius_km REAL NOT NULL
);
`

// Subscription is one browser asking to be told about some earthquakes. Without
// a position it hears about all of them above the magnitude.
type Subscription struct {
	Endpoint     string
	P256dh, Auth string
	MinMagnitude float64
	Latitude     *float64
	Longitude    *float64
	RadiusKm     float64
}

// PushKeys returns the server's signing keys, making them on first use.
func (s *Store) PushKeys(ctx context.Context, make func() (string, string, error)) (private, public string, err error) {
	read := func() error {
		return s.db.QueryRowContext(ctx, "SELECT private, public FROM push_keys WHERE id = 1").Scan(&private, &public)
	}
	if err = read(); !errors.Is(err, sql.ErrNoRows) {
		return private, public, err
	}
	if private, public, err = make(); err != nil {
		return "", "", err
	}
	if _, err = s.db.ExecContext(ctx, "INSERT OR IGNORE INTO push_keys (id, private, public) VALUES (1, ?, ?)", private, public); err != nil {
		return "", "", err
	}
	err = read()
	return private, public, err
}

const maxSubscriptions = 5000

var ErrFull = errors.New("abonelik sınırı dolu")

func (s *Store) Subscribe(ctx context.Context, sub Subscription) error {
	var others int
	if err := s.db.QueryRowContext(ctx, "SELECT COUNT(*) FROM push_subscriptions WHERE endpoint <> ?", sub.Endpoint).Scan(&others); err != nil {
		return err
	}
	if others >= maxSubscriptions {
		return ErrFull
	}
	_, err := s.db.ExecContext(ctx, "INSERT OR REPLACE INTO push_subscriptions VALUES (?,?,?,?,?,?,?)",
		sub.Endpoint, sub.P256dh, sub.Auth, sub.MinMagnitude, sub.Latitude, sub.Longitude, sub.RadiusKm)
	return err
}

func (s *Store) Unsubscribe(ctx context.Context, endpoint string) error {
	_, err := s.db.ExecContext(ctx, "DELETE FROM push_subscriptions WHERE endpoint = ?", endpoint)
	return err
}

func (s *Store) Subscriptions(ctx context.Context) ([]Subscription, error) {
	rows, err := s.db.QueryContext(ctx, "SELECT endpoint, p256dh, auth, min_magnitude, latitude, longitude, radius_km FROM push_subscriptions")
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	list := []Subscription{}
	for rows.Next() {
		var sub Subscription
		if err := rows.Scan(&sub.Endpoint, &sub.P256dh, &sub.Auth, &sub.MinMagnitude, &sub.Latitude, &sub.Longitude, &sub.RadiusKm); err != nil {
			return nil, err
		}
		list = append(list, sub)
	}
	return list, rows.Err()
}
