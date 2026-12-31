# EQuakes backend

Polls Kandilli, AFAD and EMSC, keeps every event in SQLite and serves it.

```bash
go run ./cmd/api
go test ./...
```

The frontend is the only thing meant to call this service; there is no authentication.

| Document | Covers |
| --- | --- |
| [API](../docs/api.md) | Endpoints, filters and records |
| [Configuration](../docs/configuration.md) | Environment variables |
| [Architecture](../docs/architecture.md) | Polling, history, merging and notifications |

## Layout

```text
cmd/api          the process
internal/quake   the record and its rules: places, distance, revisions
internal/source  Kandilli, AFAD and EMSC readers
internal/push    browser notifications
internal/store   the SQLite archive
internal/feed    polling and listeners
internal/api     HTTP
```

AFAD answers nothing for older ranges and Kandilli lists only its last 500
events, so the past comes from EMSC: on the first run it is downloaded in the
background and resumes where it stopped.
