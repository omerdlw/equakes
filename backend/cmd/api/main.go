// Command api serves EQuakes' earthquake data.
package main

import (
	"cmp"
	"context"
	"errors"
	"log/slog"
	"net"
	"net/http"
	"os"
	"os/signal"
	"path/filepath"
	"syscall"
	"time"

	"equakes/internal/api"
	"equakes/internal/feed"
	"equakes/internal/push"
	"equakes/internal/source"
	"equakes/internal/store"
)

func env(key, fallback string) string { return cmp.Or(os.Getenv(key), fallback) }

func duration(key string, fallback time.Duration) time.Duration {
	if d, err := time.ParseDuration(os.Getenv(key)); err == nil && d > 0 {
		return d
	}
	return fallback
}

func main() {
	log := slog.New(slog.NewTextHandler(os.Stderr, nil))
	if err := run(log); err != nil {
		log.Error("stopped", "error", err)
		os.Exit(1)
	}
}

func run(log *slog.Logger) error {
	path := env("EQUAKES_DB", "data/equakes.db")
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		return err
	}
	db, err := store.Open(path)
	if err != nil {
		return err
	}
	defer db.Close()

	client := &http.Client{}
	emsc := source.EMSCSource{Client: client, URL: env("EMSC_URL", source.EMSCURL)}
	service := feed.New(db, log,
		source.KandilliSource{Client: client, URL: env("KANDILLI_URL", source.KandilliURL)},
		source.AFADSource{Client: client, URL: env("AFAD_URL", source.AFADURL)},
		emsc,
	)

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	notices := push.New(db, log)
	updates, stopUpdates := service.Listen()
	defer stopUpdates()
	go func() {
		for {
			select {
			case <-ctx.Done():
				return
			case update := <-updates:
				notices.Notify(ctx, update.Added)
			}
		}
	}()
	go feed.Backfill(ctx, db, log, emsc, feed.Plan{
		All:          duration("EQUAKES_HISTORY", 365*24*time.Hour),
		Since:        time.Date(2000, 1, 1, 0, 0, 0, 0, time.UTC),
		MinMagnitude: 4,
	})
	go service.Run(ctx, duration("EQUAKES_POLL", 30*time.Second), duration("EQUAKES_BACKFILL", 30*24*time.Hour))

	server := &http.Server{
		Addr:              env("EQUAKES_ADDR", "127.0.0.1:8080"),
		Handler:           api.Server{Store: db, Feed: service, Push: notices, Log: log}.Handler(),
		ReadHeaderTimeout: 5 * time.Second,
		BaseContext:       func(net.Listener) context.Context { return ctx },
	}
	go func() {
		<-ctx.Done()
		grace, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		server.Shutdown(grace)
	}()
	log.Info("listening", "addr", server.Addr, "db", path)
	if err := server.ListenAndServe(); !errors.Is(err, http.ErrServerClosed) {
		return err
	}
	return nil
}
