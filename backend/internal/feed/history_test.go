package feed

import (
	"context"
	"errors"
	"log/slog"
	"path/filepath"
	"testing"
	"time"

	"equakes/internal/quake"
	"equakes/internal/store"
)

type call struct {
	from, to time.Time
	min      float64
}

type past struct {
	calls []call
	fail  int // fail this call, counted from 1
}

func (p *past) History(_ context.Context, from, to time.Time, min float64) ([]quake.Earthquake, error) {
	if len(p.calls)+1 == p.fail {
		p.fail = 0
		return nil, errors.New("down")
	}
	p.calls = append(p.calls, call{from, to, min})
	return []quake.Earthquake{{ID: "emsc-" + from.String(), Source: quake.EMSC, OccurredAt: quake.At(from), Magnitude: 4}}, nil
}

func TestHistoryCoversBothSpansOnceAndResumes(t *testing.T) {
	db, err := store.Open(filepath.Join(t.TempDir(), "h.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	ctx := context.Background()
	now := time.Date(2026, 12, 24, 0, 0, 0, 0, time.UTC)
	plan := Plan{All: 90 * 24 * time.Hour, Since: time.Date(2024, 1, 1, 0, 0, 0, 0, time.UTC), MinMagnitude: 4}
	log := slog.New(slog.DiscardHandler)

	source := &past{fail: 3}
	if err := backfill(ctx, db, log, source, plan, now, 0); err == nil {
		t.Fatal("expected the failure")
	}
	if err := backfill(ctx, db, log, source, plan, now, 0); err != nil {
		t.Fatal(err)
	}
	recent := now.Add(-plan.All)
	edge := now
	for _, c := range source.calls {
		if !c.to.Equal(edge) {
			t.Fatalf("gap or overlap at %v: %+v", edge, c)
		}
		if c.from.Before(recent) != (c.min == 4) {
			t.Fatalf("wrong magnitude floor %+v", c)
		}
		edge = c.from
	}
	if !edge.Equal(plan.Since) {
		t.Fatalf("stopped at %v", edge)
	}
	done := len(source.calls)
	if err := backfill(ctx, db, log, source, plan, now, 0); err != nil || len(source.calls) != done {
		t.Fatal("fetched again")
	}
}
