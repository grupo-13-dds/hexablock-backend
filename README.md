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

Status: project set up (NestJS 12, layer folders, checks and CI) and domain layer built (players, progress, levels, game variants). Use cases, adapters and the database are next. Each TODO is filled in as the code lands.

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

### Domain model

Three main entities, each saved and loaded whole. They point to each other only by id. They are plain Clean Architecture entities: this project does not apply Domain-Driven Design.

| Entity | Identity | What it guards |
|---|---|---|
| `Player` | `PlayerId` | A valid email and username, an opaque password hash, a role |
| `Progress` | `PlayerId` + `GameId` | One best mark per stage; a best never gets worse, whatever order the marks arrive in |
| `LevelCatalog` | `GameId` | Unique level ids (text, as in the game client); level orders 1, 2, 3… with no gaps; every change gets the next revision |

What changes per game sits behind two Strategy interfaces, grouped per game in a `GameVariant`. `GameCatalog` is the only place where a `gameId` picks behavior. Metrics are open: each game declares the metric names it uses in its `MetricSchema`, so a new metric only touches that game's file.

```mermaid
classDiagram
  direction LR
  class Player { <<entity>> +register() +grantAdmin() +isAdmin() +toSnapshot() }
  class Progress { <<entity>> +absorb(marks, model, now) +bestAt(stage) +toSnapshot() }
  class PersonalBest { +isBeatenBy(mark, ranking) }
  class Stage { +overall() +level(levelId) }
  class Mark { +get(metric) }
  class Ranking { +isBetter(a, b) }
  class MetricSchema { +assertConforms(mark) }
  class LevelCatalog { <<entity>> +upsert(draft, now) +changesSince(revision) }
  class LevelDefinition { +revise() +wasChangedAfter(revision) }
  class IProgressModel { <<interface>> +assertAdmits(stage, mark) +rankingFor(stage) +summarize(bests) }
  class ILevelContentPolicy { <<interface>> +supportsLevels() +parse(json) }
  class ILevelContent { <<interface>> +toJson() }
  class GameVariant
  class GameCatalog { +find(gameId) }

  Progress *-- "0..*" PersonalBest
  PersonalBest *-- Stage
  PersonalBest *-- Mark
  Progress ..> IProgressModel : absorb uses
  IProgressModel ..> Ranking
  IProgressModel ..> MetricSchema
  HighScoreProgressModel ..|> IProgressModel
  LevelStarsProgressModel ..|> IProgressModel
  CompletedLevelsProgressModel ..|> IProgressModel
  LevelCatalog *-- "0..*" LevelDefinition
  LevelDefinition o-- ILevelContent
  NoLevelsPolicy ..|> ILevelContentPolicy
  PendingLevelContentPolicy ..|> ILevelContentPolicy
  GameVariant o-- IProgressModel
  GameVariant o-- ILevelContentPolicy
  GameCatalog o-- "1..*" GameVariant
```

| Game (`gameId`) | Progress model | Stages and metrics | "Better" means |
|---|---|---|---|
| Hexa Lines (`lines`), Hexa Merge (`merge`) | `HighScoreProgressModel` | overall: `score` | more score |
| Hexa Fit (`fit`) | `LevelStarsProgressModel` | per level: `stars` (1–3), `elapsedMs` (optional); overall (computed): `stars` summed, `levels` won | level: more stars, then a mark with time over one without, then less time; overall: more stars, then more levels |
| Hexa Sort (`sort`) | `CompletedLevelsProgressModel` | per level: `completed` (always 1); overall (computed): `levels` completed | level: the first completion stays; overall: more levels |

The `gameId` and level ids are the same as the game client's. Fit's and Sort's level content is accepted as sent for now (`PendingLevelContentPolicy`), until its format is agreed with the game client.

## Design Patterns

| Pattern | Category | Where | Why here |
|---|---|---|---|
| Strategy | Behavioral | [`IProgressModel`](src/domain/progress/i-progress-model.ts) (`HighScoreProgressModel`, `LevelStarsProgressModel`, `CompletedLevelsProgressModel`), [`ILevelContentPolicy`](src/domain/levels/i-level-content-policy.ts) (`NoLevelsPolicy`, `PendingLevelContentPolicy`) | Games keep progress and read levels differently; `Progress` and `LevelCatalog` hold the interface, so a new game brings its own strategy without changing them (OCP) |
| Memento | Behavioral | `toSnapshot()` / `restore()` on [`Player`](src/domain/identity/player.ts), [`Progress`](src/domain/progress/progress.ts), [`LevelCatalog`](src/domain/levels/level-catalog.ts) | Persistence reads a flat copy of an entity instead of getters, so the entity keeps its state private |

TODO: the patterns of the outer layers as they land.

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
