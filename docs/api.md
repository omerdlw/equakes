# Backend API

JSON over HTTP, meant for the frontend. There is no authentication, so the service listens on `127.0.0.1` unless told otherwise. Error messages are in Turkish, as `{ "error": "…" }`.

| Path | Returns |
| --- | --- |
| `GET /healthz` | `ok` and the state of each source |
| `GET /v1/feed` | The last 24 hours, the state of each source and `generatedAt` |
| `GET /v1/earthquakes` | The archive, filtered and paged: `earthquakes`, `total`, `limit`, `offset` |
| `GET /v1/earthquakes/{id}` | `earthquake` with the other sources' readings, and `nearby`: events within 50 km and a day |
| `GET /v1/stats` | Counts per day and tier, the ten busiest provinces and the strongest event |
| `GET /v1/stream` | Server-sent `update` events when something arrives or a source changes state |
| `GET /v1/push/key` | The public key browsers subscribe with |
| `POST /v1/push/subscribe` | Stores a subscription |
| `POST /v1/push/unsubscribe` | Deletes the subscription with this `endpoint` |

## Filters

For `/v1/earthquakes` and `/v1/stats`. Statistics cover the last 7 days unless `from` is given, and ignore sorting and paging.

| Parameter | Values |
| --- | --- |
| `from`, `to` | RFC 3339 or `YYYY-MM-DD`; a plain date in `to` includes the whole day |
| `minMag`, `maxMag` | 0 to 10 |
| `source` | `kandilli`, `afad` or `emsc` |
| `province` | A province of Türkiye |
| `q` | Words to find in the place, province or source |
| `near`, `radius` | `lat,lon` and kilometres, up to 2000; 50 by default |
| `sort`, `order` | `time` (default), `magnitude` or `depth`; `order=asc` reverses it |
| `limit`, `offset` | 100 by default, 2000 at most |

## Earthquake

| Field | Meaning |
| --- | --- |
| `id` | Source and time |
| `source` | `kandilli`, `afad` or `emsc` |
| `occurredAt` | UTC, ISO 8601 with milliseconds |
| `magnitude`, `magnitudeType` | Size and its scale |
| `depthKm` | Depth, or `null` |
| `latitude`, `longitude` | Degrees |
| `place`, `province` | The readable place, and the province or `null` |
| `rawPlace` | The place as the source wrote it |
| `revised` | Whether the source revised it |
| `also` | The other sources' readings of the same event, when there are any |

A source is `ok`, `stale` (failing, with older data) or `down` (never answered).

## Subscribing

```json
{
  "endpoint": "https://…",
  "keys": { "p256dh": "…", "auth": "…" },
  "minMagnitude": 4,
  "latitude": 41.01,
  "longitude": 28.98,
  "radiusKm": 200
}
```

`minMagnitude` is 2 to 8. The coordinates are optional, but go together with a `radiusKm` of up to 2000. An invalid subscription gets 400; the service stores up to 5000 and answers 429 beyond that.
