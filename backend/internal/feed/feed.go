// Package feed polls the sources, fills the archive and tells listeners.
package feed

import (
	"context"
	"log/slog"
	"sync"
	"time"

	"equakes/internal/quake"
	"equakes/internal/source"
	"equakes/internal/store"
)

type State string

const (
	OK    State = "ok"
	Stale State = "stale"
	Down  State = "down"
)

type Status struct {
	Source    quake.Source `json:"source"`
	State     State        `json:"state"`
	FetchedAt *quake.Time  `json:"fetchedAt"`
	Error     *string      `json:"error"`
}

// Update is what a listener hears after a poll.
type Update struct {
	Added   []quake.Earthquake `json:"added"`
	Sources []Status           `json:"sources"`
}

type Service struct {
	store    *store.Store
	sources  []source.Source
	log      *slog.Logger
	freshFor time.Duration

	mu        sync.Mutex
	status    map[quake.Source]Status
	checked   map[quake.Source]time.Time
	listeners map[chan Update]struct{}

	polling sync.Mutex
}

func New(s *store.Store, log *slog.Logger, sources ...source.Source) *Service {
	f := &Service{store: s, sources: sources, log: log, freshFor: 15 * time.Second,
		status: map[quake.Source]Status{}, checked: map[quake.Source]time.Time{},
		listeners: map[chan Update]struct{}{}}
	for _, src := range sources {
		f.status[src.ID()] = Status{Source: src.ID(), State: Down}
	}
	return f
}

// Poll reads every source that has not been read very recently. Concurrent
// callers wait for one another instead of reading twice.
func (f *Service) Poll(ctx context.Context, window time.Duration) {
	f.polling.Lock()
	defer f.polling.Unlock()

	var wait sync.WaitGroup
	var mu sync.Mutex
	added := []quake.Earthquake{}
	changed := false
	for _, src := range f.sources {
		f.mu.Lock()
		fresh := time.Since(f.checked[src.ID()]) < f.freshFor
		f.mu.Unlock()
		if fresh {
			continue
		}
		wait.Go(func() {
			started := time.Now()
			records, err := src.Fetch(ctx, started.Add(-window))
			var new []quake.Earthquake
			if err == nil {
				new, err = f.store.Save(ctx, records)
			}
			f.mu.Lock()
			before := f.status[src.ID()]
			after := before
			if err == nil {
				at := quake.At(started)
				after = Status{Source: src.ID(), State: OK, FetchedAt: &at}
			} else {
				message := err.Error()
				after.Error = &message
				after.State = Down
				if before.FetchedAt != nil {
					after.State = Stale
				}
				f.log.Warn("source failed", "source", src.ID(), "error", message)
			}
			f.status[src.ID()] = after
			f.checked[src.ID()] = started
			f.mu.Unlock()

			mu.Lock()
			added = append(added, new...)
			changed = changed || before.State != after.State
			mu.Unlock()
		})
	}
	wait.Wait()
	if len(added) > 0 || changed {
		f.broadcast(Update{Added: added, Sources: f.Statuses()})
	}
}

func (f *Service) Statuses() []Status {
	f.mu.Lock()
	defer f.mu.Unlock()
	out := make([]Status, 0, len(f.sources))
	for _, src := range f.sources {
		out = append(out, f.status[src.ID()])
	}
	return out
}

// Run backfills once, then polls until ctx ends.
func (f *Service) Run(ctx context.Context, every, backfill time.Duration) {
	window := backfill
	ticker := time.NewTicker(every)
	defer ticker.Stop()
	for {
		f.Poll(ctx, window)
		// Stay on the long window until one AFAD backfill has worked.
		for _, status := range f.Statuses() {
			if status.Source == quake.AFAD && status.State == OK {
				window = 24 * time.Hour
			}
		}
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
		}
	}
}

// Listen returns updates until the returned stop is called.
func (f *Service) Listen() (<-chan Update, func()) {
	ch := make(chan Update, 8)
	f.mu.Lock()
	f.listeners[ch] = struct{}{}
	f.mu.Unlock()
	return ch, func() {
		f.mu.Lock()
		delete(f.listeners, ch)
		f.mu.Unlock()
	}
}

func (f *Service) broadcast(u Update) {
	f.mu.Lock()
	defer f.mu.Unlock()
	for ch := range f.listeners {
		select {
		case ch <- u:
		default: // a slow listener catches up on its next fetch
		}
	}
}
