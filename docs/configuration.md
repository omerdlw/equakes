# Configuration

Both programs run without any settings on one machine. They read these environment variables.

## Backend

Durations are written the way Go does: `30s`, `720h`.

| Variable | Default | Meaning |
| --- | --- | --- |
| `EQUAKES_ADDR` | `127.0.0.1:8080` | Address to listen on |
| `EQUAKES_DB` | `data/equakes.db` | The SQLite file; its folder is created |
| `EQUAKES_POLL` | `30s` | Time between reads of the sources |
| `EQUAKES_BACKFILL` | `720h` | How far back the first read of the sources asks |
| `EQUAKES_HISTORY` | `8760h` | How far back every event is downloaded from EMSC |
| `EQUAKES_PUSH_CONTACT` | `https://example.com` | How a push service reaches you: your e-mail address or site |
| `KANDILLI_URL`, `AFAD_URL`, `EMSC_URL` | The public lists | Other addresses for the sources |

The keys for push notifications are made on first use and kept in the database. Keep the database when you move the service: with new keys, browsers have to subscribe again.

## Frontend

| Variable | Default | Meaning |
| --- | --- | --- |
| `BACKEND_URL` | `http://127.0.0.1:8080` | Address of the backend |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` | Public address of the site; read when it is built |

## In production

- Run `npm run build`, then `backend/data/api` and `npm start --prefix frontend`.
- Serve the frontend over HTTPS; browsers allow push notifications nowhere else but `localhost`.
- Keep the backend off the public network. Only the frontend needs to reach it.
