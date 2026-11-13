# HexaBlock Suite — Backend

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

TODO: the CI build badge and one badge per kind of test (unit, integration), once each exists.

## Contents

- [Description](#description)
- [Architecture](#architecture)
- [Design Patterns](#design-patterns)
- [SOLID Principles](#solid-principles)
- [AOP](#aop)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Running Tests](#running-tests)
- [API Endpoints](#api-endpoints)
- [Documentation](#documentation)
- [AI Usage Documentation](#ai-usage-documentation)
- [Contributing](#contributing)
- [Team](#team)
- [License](#license)

## Description

The REST API of HexaBlock Suite, a mobile app with hexagonal puzzle games built on one generic engine. The API handles player authentication (JWT), saved progress per game (`gameId`), the leaderboard and the editable levels, and documents itself with Swagger. It is built with NestJS (TypeScript).

The game client lives in its own repository: [grupo-13-dds/hexablock-game](https://github.com/grupo-13-dds/hexablock-game).

Status: project set up (NestJS 12, layer folders, checks and CI); no product code yet. Each TODO is filled in as the code lands.

## Architecture

TODO: how Clean Architecture is applied in this repository, with the layer diagram embedded (image in this README, editable source in `docs/`).

### Folder → layer

| Folder | Layer | May depend on |
|---|---|---|
| `src/domain/` | Domain (Entities) | nothing |
| `src/application/` | Application (Use Cases) | domain |
| `src/interface-adapters/` | Interface Adapters | application, domain |
| `src/infrastructure/` | Frameworks and Infrastructure (composition root) | everything inside |

`npm run depcruise` fails the build when an import breaks this table.

## Design Patterns

TODO: one row per pattern the code uses, with a link to the code and why it is there.

| Pattern | Category | Where | Why here |
|---|---|---|---|

## SOLID Principles

TODO: one real example from this repository per principle (class or module, and why).

| Principle | Example in this repository |
|---|---|

## AOP

TODO: the cross-cutting aspects (for example logging or error handling), how they are applied without an AOP library, and the SOLID reasoning behind them.

## Getting Started

### Prerequisites

- Node.js 26 (the version in `.nvmrc`) and npm.
- TODO: the database, once the infrastructure layer adds it.

### Install and run

```bash
git clone https://github.com/grupo-13-dds/hexablock-backend.git
cd hexablock-backend
npm ci
npm run start:dev
```

The API listens on `http://localhost:3000`; `GET /health` answers `{"status":"ok"}`.

## Environment Variables

Real values go in a local `.env` that is never committed; copy `.env.example` to start. This table lists names and purpose only.

| Variable | Purpose | Example |
|---|---|---|
| `PORT` | HTTP port the API listens on (default 3000) | `3000` |

## Running Tests

```bash
npm run test:unit   # unit tests, no network or database (test/unit/)
npm run test:e2e    # end-to-end tests over HTTP (test/e2e/)
npm test            # both
npm run test:cov    # unit tests with coverage
```

Tests run on [Vitest](https://vitest.dev). A suite that finds no tests fails, and coverage of `src/domain` and `src/application` must stay at 80% or more. TODO: integration tests against a real database, once it exists.

## API Endpoints

TODO: one row per endpoint, and the URL of the Swagger page.

| Method | Path | Auth | Purpose |
|---|---|---|---|

## Documentation

| Document | What it holds |
|---|---|
| [AI_USAGE.md](AI_USAGE.md) | How the team used AI tools, entry by entry, and the critical evaluation |

## AI Usage Documentation

No code in this repository yet. Every AI-assisted change is logged in [AI_USAGE.md](AI_USAGE.md), with the tool, the prompt, the result, what the team changed and how it was verified.

## Contributing

- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org), in English, for example `feat(auth): add JWT login endpoint`.
- Every change reaches `main` through a pull request; nobody pushes to `main` directly.
- Branch names start with the change's type: `feat/…`, `fix/…`, `docs/…`, `chore/…`, `ci/…`.

- CI runs on every pull request: commit messages (commitlint), format, lint, type check, layer rules (dependency-cruiser), unit tests with an 80% coverage threshold on domain and application, end-to-end tests and build. A local commit hook checks the message too.

TODO: the allowed commit scopes and who reviews pull requests.

## Team

UCAB · Desarrollo de Software · NRC 15671 · 2026

- César Reyes — [@cereandel](https://github.com/cereandel)
- César Sánchez — [@aerolinko](https://github.com/aerolinko)
- [@g-mendez](https://github.com/g-mendez)

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE).
