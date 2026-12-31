package feed

import (
	"context"
	"log/slog"
	"time"

	"equakes/internal/quake"
	"equakes/internal/store"
)

// Historian can read a past window.
type Historian interface {
	History(ctx context.Context, from, to time.Time, minMagnitude float64) ([]quake.Earthquake, error)
}

// Plan says how much of the past to keep: every event for the last All, and
// those of MinMagnitude and above back to Since.
type Plan struct {
	All          time.Duration
	Since        time.Time
	MinMagnitude float64
}

const (
	recentChunk = 30 * 24 * time.Hour
	olderChunk  = 365 * 24 * time.Hour
	// Between requests, so the public service is not hammered.
	pause = time.Second
	retry = time.Minute

	recentMark = "history-recent"
	olderMark  = "history-older"
)

// walk fills the archive backwards from `from` down to `until`, remembering
// how far it got.
func walk(ctx context.Context, db *store.Store, source Historian, mark string, from, until time.Time, chunk time.Duration, min float64, wait time.Duration) error {
	reached, err := db.Mark(ctx, mark)
	if err != nil {
		return err
	}
	if !reached.IsZero() {
		from = reached
	}
	for from.After(until) {
		start := from.Add(-chunk)
		if start.Before(until) {
			start = until
		}
		records, err := source.History(ctx, start, from, min)
		if err != nil {
			return err
		}
		if _, err := db.Save(ctx, records); err != nil {
			return err
		}
		if err := db.SetMark(ctx, mark, start); err != nil {
			return err
		}
		from = start
		select {
		case <-ctx.Done():
			return ctx.Err()
		case <-time.After(wait):
		}
	}
	return nil
}

func backfill(ctx context.Context, db *store.Store, log *slog.Logger, source Historian, plan Plan, now time.Time, wait time.Duration) error {
	recent := now.Add(-plan.All)
	if err := walk(ctx, db, source, recentMark, now, recent, recentChunk, 0, wait); err != nil {
		return err
	}
	// The older span ends where the first run's recent span did.
	if err := walk(ctx, db, source, olderMark, recent, plan.Since, olderChunk, plan.MinMagnitude, wait); err != nil {
		return err
	}
	log.Info("history complete", "since", plan.Since.Format(time.DateOnly))
	return nil
}

// Backfill runs the plan in the background, retrying until it is done.
func Backfill(ctx context.Context, db *store.Store, log *slog.Logger, source Historian, plan Plan) {
	for {
		err := backfill(ctx, db, log, source, plan, time.Now().UTC(), pause)
		if err == nil || ctx.Err() != nil {
			return
		}
		log.Warn("history interrupted", "error", err)
		select {
		case <-ctx.Done():
			return
		case <-time.After(retry):
		}
	}
}
