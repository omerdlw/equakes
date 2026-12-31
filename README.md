# EQuakes

Earthquakes in and around Türkiye, gathered from Kandilli Observatory, AFAD and EMSC into one live map and archive. The interface is in Turkish.

[![CI](https://github.com/omerdlw/equakes/actions/workflows/ci.yml/badge.svg)](https://github.com/omerdlw/equakes/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

[Documentation](#documentation) · [Changelog](CHANGELOG.md)

## Features

- Live map, table and grid views
- A searchable archive and statistics
- A page for each province
- Browser push notifications by magnitude and radius
- One record per earthquake, with every source's reading beside it

## Installation

Requirements: Node 24+ and Go 1.27+.

```bash
npm install --prefix frontend
```

## Usage

```bash
npm run dev
```

The interface runs at <http://localhost:3000>, the API at <http://127.0.0.1:8080>. Push notifications need HTTPS anywhere but `localhost`, and a running backend.

| Script | What it does |
| --- | --- |
| `npm run dev` | Starts both sides |
| `npm test` | Go and Vitest tests |
| `npm run build` | Production build |
| `npm run verify` | Every check, as CI runs them |

## Documentation

| Document | Covers |
| --- | --- |
| [Architecture](docs/architecture.md) | How the data is gathered, merged and shown |
| [API](docs/api.md) | Endpoints, filters and records |
| [Configuration](docs/configuration.md) | Environment variables and production |

### Layout

```text
├── frontend/   Next.js 16, React 19, Tailwind CSS 4
└── backend/    Go service: polls the sources, stores in SQLite, serves the API and a live stream
```

## Development

```bash
npm run verify
```

[CONTRIBUTING.md](CONTRIBUTING.md) covers the workflow and releases.

## Data and disclaimer

The data belongs to the institutions that publish it: Boğaziçi University
Kandilli Observatory and Earthquake Research Institute, AFAD and EMSC. EQuakes is
an independent project. It is not an official source or an early warning system.

## Ecosystem

These projects are developed together and share their tools and release process.

| Project | Role |
| --- | --- |
| [`@omerdlw/core`](https://github.com/omerdlw/core) | Microkernel and declarative UI modules for React apps |
| [`@omerdlw/ui-sdk`](https://github.com/omerdlw/ui-sdk) | React components with an open look and motion |
| [`@omerdlw/glass`](https://github.com/omerdlw/glass) | Liquid glass refraction for the DOM |
| [`@omerdlw/motion`](https://github.com/omerdlw/motion) | Animation library for the web |
| [Guffin](https://github.com/omerdlw/guffin) | Film and series diary, built on the packages |
| [EQuakes](https://github.com/omerdlw/equakes) | Live earthquake map and archive, built on the packages |

## License

[MIT](LICENSE) © Ömer Deliavcı. The licence covers the source code, not the earthquake data.
