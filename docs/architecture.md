# Architecture

EQuakes is two programs in one repository. The backend gathers and keeps the data; the frontend draws it and is the only client of the backend.

```mermaid
flowchart LR
  SRC["Kandilli · AFAD · EMSC"] --> GO["backend (Go)<br/>collect · SQLite · API · stream"]
  GO --> NEXT["frontend (Next.js)<br/>server render · /api proxies"]
  NEXT --> UI["browser"]
  GO --> PUSH["push services"] --> UI
```

## Backend

```text
backend/
├── cmd/api            the process: settings, start and shutdown
└── internal/
    ├── quake          the record and its rules: places, distance, revisions, merging
    ├── source         readers for Kandilli, AFAD and EMSC
    ├── feed           polling, backfill and listeners
    ├── store          the SQLite archive
    ├── push           browser notifications
    └── api            HTTP
```

**Polling.** Every source is read on a timer, 30 seconds by default. A source is not read again within 15 seconds, however many requests ask for it. When one fails, the others go on and its state becomes `stale`, or `down` if it has never answered.

**History.** On the first run the past is downloaded from EMSC in the background: every event of the last year, and events of magnitude 4 and above back to 2000. How far it got is stored, so a restart resumes there.

**One earthquake, several readings.** Every source's reading is stored as it came. Queries without a `source` filter fold readings that describe the same event into one record. Kandilli leads, then AFAD, then EMSC; the other readings are in `also`. A revised reading replaces the one it revises.

**Notifications.** A new event is sent to the subscriptions whose magnitude and radius it meets, once per event, and only within 30 minutes of the earthquake. Push addresses are accepted only for the push services of browsers. A subscription that the push service reports as gone is deleted.

## Frontend

```text
frontend/src/
├── app        routes, providers and the /api proxies
├── features   the earthquake screens and their rules
├── design     the design system
├── motion     movement
├── shared     project settings, the proxy and origin checks
└── lib        requests and routing
```

Lower layers never import higher ones. Pages are rendered on the server with data read from the backend. The browser calls only `/api/*` on its own origin; those routes refuse requests from other sites and pass the rest to the backend.

The open page listens to `/api/stream` and reads the feed again when something arrives. While it is visible it also reads the feed every 60 seconds, in case the stream is cut.

The interface uses [`@omerdlw/core`](https://github.com/omerdlw/core), [`@omerdlw/ui-sdk`](https://github.com/omerdlw/ui-sdk) and [`@omerdlw/motion`](https://github.com/omerdlw/motion).
