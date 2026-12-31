#!/bin/sh
# Starts the Go backend and the Next frontend together; Ctrl+C stops both.
cd "$(dirname "$0")/.." || exit 1
(cd backend && go build -o data/api ./cmd/api) || exit 1
(cd backend && exec ./data/api) &
api=$!
trap 'kill "$api" 2>/dev/null' EXIT INT TERM
npm run dev --prefix frontend
