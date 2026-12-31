// Package source reads the two public earthquake lists.
package source

import (
	"context"
	"errors"
	"fmt"
	"io"
	"net/http"
	"time"

	"equakes/internal/quake"
)

// Source fetches the records a provider lists since a moment.
type Source interface {
	ID() quake.Source
	Fetch(ctx context.Context, since time.Time) ([]quake.Earthquake, error)
}

const (
	timeout  = 8 * time.Second
	maxBytes = 32 << 20
)

func get(ctx context.Context, client *http.Client, url, name string) ([]byte, error) {
	ctx, cancel := context.WithTimeout(ctx, timeout)
	defer cancel()
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
	if err != nil {
		return nil, err
	}
	res, err := client.Do(req)
	if err != nil {
		return nil, fmt.Errorf("%s verisine ulaşılamıyor", name)
	}
	defer res.Body.Close()
	if res.StatusCode < 200 || res.StatusCode > 299 {
		return nil, fmt.Errorf("%s yanıt vermedi (%d)", name, res.StatusCode)
	}
	body, err := io.ReadAll(io.LimitReader(res.Body, maxBytes))
	if err != nil {
		return nil, fmt.Errorf("%s yanıtı yarıda kesildi", name)
	}
	return body, nil
}

var errEmpty = errors.New("liste boş döndü")
