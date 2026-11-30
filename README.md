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

Status: project set up (NestJS 12, layer folders, checks and CI), domain layer built (players, progress, levels, game variants) and application layer built (use cases, ports, logging and authorization aspects). Adapters and the database are next. Each TODO is filled in as the code lands.

## Architecture

TODO: how Clean Architecture is applied in this repository, with the layer diagram embedded (image in this README, editable source in `docs/`).

### Folder → layer

| Folder | Layer | May depend on |
|---|---|---|
| `src/domain/` | Domain (Entities) | nothing |
| `src/application/` | Application (Use Cases) | domain |
| `src/interface-adapters/` | Interface Adapters: HTTP controllers and the repository implementations (`persistence/`) | application, domain; `persistence/` also the generated Prisma client it adapts (its types and its error classes) |
| `src/infrastructure/` | Frameworks and Infrastructure: database connection, JWT, password hashing, composition root | everything inside |

The repositories sit with the interface adapters because they translate between the application's ports and the database (assignment §3.4, layer 3); the Prisma client they call, its schema and the connection stay in infrastructure. `npm run depcruise` fails the build when an import breaks this table.

### Domain model

Three main classes, each saved and loaded whole through `toSnapshot()` and `restore()`. They point to each other only by id. `Player` and `Progress` are plain Clean Architecture entities: this project does not apply Domain-Driven Design.

| Class | Identity | What it guards |
|---|---|---|
| `Player` | `PlayerId` | A valid email and username, an opaque password hash, a role |
| `Progress` | `PlayerId` + `GameId` | One best mark per stage; a best never gets worse, whatever order the marks arrive in |
| `LevelDefinition` | `GameId` + `LevelId` (text, as in the game client) | A title of 1 to 60 characters, a difficulty from 1 to 5, a revision from 1 up, and an id and order that never change |

Keeping a game's level orders without gaps (1, 2, 3…) and giving each change the next revision need all the levels of the game, so they belong to the use case that stores levels, not to one level.

What changes per game sits behind two Strategy interfaces, grouped per game in a `GameVariant`. Only a game with levels (Fit, Sort) is a `LevelBasedGameVariant`, which adds its `ILevelContentPolicy`; Lines and Merge have no policy at all, so no policy has to refuse a level. `GameCatalog` is the only place where a `gameId` picks behavior: `find(gameId)` gives any game, and `findLevelBased(gameId)` gives a game with its level policy or refuses one without levels with `GAME_HAS_NO_LEVELS` (422). Metrics are open: each game declares the metric names it uses in its `MetricSchema`, so a new metric only touches that game's file.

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
  class LevelDefinition { +create(gameId, draft, revision, now) +revise() +wasChangedAfter(revision) +toSnapshot() }
  class IProgressModel { <<interface>> +assertAdmits(stage, mark) +rankingFor(stage) +summarize(bests) }
  class ILevelContentPolicy { <<interface>> +parse(json) }
  class ILevelContent { <<interface>> +toJson() }
  class GameVariant
  class LevelBasedGameVariant
  class GameCatalog { +find(gameId) +findLevelBased(gameId) }

  Progress *-- "0..*" PersonalBest
  PersonalBest *-- Stage
  PersonalBest *-- Mark
  Progress ..> IProgressModel : absorb uses
  IProgressModel ..> Ranking
  IProgressModel ..> MetricSchema
  HighScoreProgressModel ..|> IProgressModel
  LevelStarsProgressModel ..|> IProgressModel
  CompletedLevelsProgressModel ..|> IProgressModel
  LevelDefinition o-- ILevelContent
  FitLevelContentPolicy ..|> ILevelContentPolicy
  PendingLevelContentPolicy ..|> ILevelContentPolicy
  GameVariant o-- IProgressModel
  LevelBasedGameVariant --|> GameVariant
  LevelBasedGameVariant o-- ILevelContentPolicy
  GameCatalog o-- "1..*" GameVariant
```

| Game (`gameId`) | Progress model | Stages and metrics | "Better" means |
|---|---|---|---|
| Hexa Lines (`lines`), Hexa Merge (`merge`) | `HighScoreProgressModel` | overall: `score` | more score |
| Hexa Fit (`fit`) | `LevelStarsProgressModel` | per level: `stars` (1–3), `elapsedMs` (optional); overall (computed): `stars` summed, `levels` won | level: more stars, then a mark with time over one without, then less time; overall: more stars, then more levels |
| Hexa Sort (`sort`) | `CompletedLevelsProgressModel` | per level: `completed` (always 1); overall (computed): `levels` completed | level: the first completion stays; overall: more levels |

The `gameId` and level ids are the same as the game client's. Fit's level content is checked by `FitLevelContentPolicy` in the format the game client reads (`{ figure, pieces, brackets }`, game repository Q-4): it refuses what the client's level reader refuses, including the game's rules FIT-01, FIT-02 and FIT-13 on cells and limits, and answers 400 `INVALID_LEVEL`. A Fit level saved before this check with other content, such as `{}`, now fails when the levels are read: delete it from a local database or save it again with valid content (no server is deployed yet, so no real data is affected). Sort's content is still accepted as sent (`PendingLevelContentPolicy`), because the game client has no Sort levels and so no agreed format yet.

### Use cases

Seven use cases, every one an `IUseCase<TInput, TOutput>` and none per game: each finds the game with `GameCatalog.find(gameId)`, or with `GameCatalog.findLevelBased(gameId)` when it works on levels, and uses that game's strategies. They take plain inputs, turn them into domain values (`GameId.of`, `Mark.of`…), talk to the outside only through ports, and return plain views.

| Use case | What it does | Who may call it |
|---|---|---|
| `RegisterPlayerUseCase` | Creates an account (password of 8 characters or more) and opens a session | Anyone |
| `LoginUseCase` | Checks the password and issues a session token | Anyone |
| `SyncProgressUseCase` | Merges the client's marks with the saved progress (the best mark wins in every stage) and returns the merged progress | A player with a session |
| `GetProgressUseCase` | The caller's progress in one game | A player with a session |
| `GetLeaderboardUseCase` | The top of a game, overall or in one level: the game's ranking, then who achieved it first | Anyone |
| `ListLevelsUseCase` | The levels changed after a revision, unpublished ones included so the client hides them | Anyone |
| `UpsertLevelUseCase` | Creates or changes a level with the game's next revision; a new level takes the next order, without gaps | Admins |

```mermaid
classDiagram
  direction LR
  class IUseCase~TInput, TOutput~ { <<interface>> +execute(input) Promise~TOutput~ }
  class SyncProgressUseCase
  class LoggingUseCaseDecorator~TInput, TOutput~ { <<aspect>> }
  class AuthorizationUseCaseDecorator~TInput, TOutput~ { <<aspect>> }
  class IActorRequest { <<interface>> +actor: Actor }
  class IProgressRepository { <<interface>> +find(playerId, gameId) +save(progress) }
  class IClock { <<interface>> +now() }
  class ILogger { <<interface>> }
  class GameCatalog { +find(gameId) }

  SyncProgressUseCase ..|> IUseCase
  LoggingUseCaseDecorator ..|> IUseCase
  AuthorizationUseCaseDecorator ..|> IUseCase
  LoggingUseCaseDecorator o-- "1" IUseCase : inner
  AuthorizationUseCaseDecorator o-- "1" IUseCase : inner
  AuthorizationUseCaseDecorator ..> IActorRequest : TInput extends
  LoggingUseCaseDecorator o-- ILogger
  SyncProgressUseCase o-- IProgressRepository
  SyncProgressUseCase o-- GameCatalog
  SyncProgressUseCase o-- IClock
  note for IUseCase "bind [TInput = SyncProgressInput, TOutput = ProgressView] in SyncProgressUseCase"
```

Ports, all in [`src/application/ports`](src/application/ports): `IPlayerRepository`, `IProgressRepository`, `ILevelRepository`, `ILeaderboardReader`, `IPasswordHasher`, `ITokenService`, `IClock`, `IIdGenerator`, `ILogger`. The repository and reader implementations are in [`src/interface-adapters/persistence`](src/interface-adapters/persistence); JWT, password hashing, the clock, ids and the logger are in `src/infrastructure/`.

## Design Patterns

| Pattern | Category | Where | Why here |
|---|---|---|---|
| Strategy | Behavioral | [`IProgressModel`](src/domain/progress/i-progress-model.ts) (`HighScoreProgressModel`, `LevelStarsProgressModel`, `CompletedLevelsProgressModel`), [`ILevelContentPolicy`](src/domain/levels/i-level-content-policy.ts) (`FitLevelContentPolicy`, `PendingLevelContentPolicy`) | Games keep progress and read levels differently; `Progress` holds `IProgressModel` and `LevelDefinition.restore()` receives `ILevelContentPolicy`, so a new game brings its own strategy without changing them (OCP). Only games with levels own an `ILevelContentPolicy`, so every policy can do what the interface promises and none throws "not supported" (LSP) |
| Decorator | Structural | [`LoggingUseCaseDecorator`](src/application/aspects/logging.use-case-decorator.ts), [`AuthorizationUseCaseDecorator`](src/application/aspects/authorization.use-case-decorator.ts) | Each aspect implements `IUseCase` and wraps another one, so logging and access checks are added around any use case without changing it (OCP, SRP) |

TODO: the patterns of the outer layers as they land.

## SOLID Principles

TODO: one real example from this repository per principle (class or module, and why).

| Principle | Example in this repository |
|---|---|

## AOP

Two aspects, built with the Decorator pattern on the use cases and no AOP library:

| Aspect | Class | Applies to | What it does |
|---|---|---|---|
| Logging and duration | `LoggingUseCaseDecorator` | Every use case | Logs the use case's name, its result and its duration from `IClock`: `info` on success, `warn` with the error `code` on an expected refusal, `error` on anything unexpected. Never the input, so no password or token reaches the logs |
| Security and authorization | `AuthorizationUseCaseDecorator` | Sync and get progress (a session), upsert level (the `ADMIN` role) | Without a session throws `NotAuthenticatedError`, without the role `ForbiddenError`, and the use case never runs |

The interface adapters only read the token and build the `Actor` (who makes the request); deciding who may do what is the authorization aspect's job. Its constraint `TInput extends IActorRequest` makes the compiler refuse it on a use case whose input has no actor, such as login. Logging goes outside authorization, so refused requests are logged too. Since the use cases are generic, each aspect covers the four games at once.

## Getting Started

### Prerequisites

- Node.js 26 (the version in `.nvmrc`) and npm.
- PostgreSQL 17. The simplest way is Docker: `docker-compose.yml` starts one with local-only credentials.

### Install and run

```bash
git clone https://github.com/grupo-13-dds/hexablock-backend.git
cd hexablock-backend
npm ci                 # also generates the Prisma client
cp .env.example .env   # local values
docker compose up -d   # local PostgreSQL
npm run db:migrate     # create the tables
npm run start:dev
```

The API listens on `http://localhost:3000`; `GET /health` answers `{"status":"ok"}`.

### First admin

No endpoint creates an admin. Register the account through the API, set its email in `ADMIN_EMAIL`, then:

```bash
npm run build
npm run db:seed-admin   # gives ADMIN to the account in ADMIN_EMAIL; log in again to get an admin token
```

## Environment Variables

Real values go in a local `.env` that is never committed; copy `.env.example` to start. This table lists names and purpose only.

| Variable | Purpose | Example |
|---|---|---|
| `PORT` | HTTP port the API listens on (default 3000) | `3000` |
| `DATABASE_URL` | PostgreSQL connection used by the API, migrations and `npm run test:db` (required) | `postgresql://user:password@localhost:5432/hexablock` |
| `JWT_SECRET` | Signs the session tokens (HS256); at least 32 random characters (required) | see `.env.example` |
| `ADMIN_EMAIL` | Account that `npm run db:seed-admin` makes an admin (only for that command) | `ana@example.com` |

The API reads `.env` by itself when the file exists and stops at start when a required variable is missing. Sessions last 7 days.

## Running Tests

```bash
npm run test:unit   # unit tests, no network or database (test/unit/)
npm run test:e2e    # end-to-end tests over HTTP (test/e2e/)
npm test            # both
npm run test:cov    # unit tests with coverage
npm run test:db     # Prisma repositories against PostgreSQL (test/db/); needs DATABASE_URL, migrated
```

Tests run on [Vitest](https://vitest.dev). A suite that finds no tests fails, and coverage of `src/domain` and `src/application` must stay at 80% or more. The database tests empty the tables they use, so point `DATABASE_URL` at a local database, never a shared one.

## API Endpoints

The Swagger page is at `http://localhost:3000/api/docs` (the raw OpenAPI document at `/api/docs-json`). Request and response examples are in [docs/api-examples](docs/api-examples/).

Every error answers the same body, `{ "code": "...", "message": "..." }`: `code` is stable, so the client branches on it; `message` is for people. One filter, `ErrorResponseFilter` in the interface adapters, builds every error response; the domain and the application only throw their own errors and know nothing about HTTP or Nest.

| Where the error comes from | Status | `code` |
|---|---|---|
| A rule of the domain or the application | From the error's kind: 400, 401, 403, 404, 409 or 422 | The error's own, such as `INVALID_EMAIL` or `UNKNOWN_GAME` |
| A body that is not valid JSON | 400 | `MALFORMED_REQUEST` |
| A method and path no endpoint answers | 404 | `ROUTE_NOT_FOUND` |
| A body over the size limit, or in a format the API does not read | 413, 415 | `PAYLOAD_TOO_LARGE`, `UNSUPPORTED_MEDIA_TYPE` |
| Any other refusal raised by Nest | Its own 4xx | `REQUEST_REJECTED` |
| Anything unexpected, such as a database that does not answer | 500 | `INTERNAL_ERROR`, with a generic message; no stack trace or detail reaches the client; the server log keeps the error's name and its stack |

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/health` | — | Whether the service is up |
| POST | `/api/v1/auth/register` | — | Create an account and open its first session |
| POST | `/api/v1/auth/login` | — | Open a session (7 days) |
| GET | `/api/v1/games/:gameId/progress` | Player | The caller's progress in one game |
| POST | `/api/v1/games/:gameId/progress/sync` | Player | Send marks; only the ones that beat a best are kept |
| GET | `/api/v1/games/:gameId/leaderboard` | — | Top players of one game (`?limit=`, 20 by default, at most 100) |
| GET | `/api/v1/games/:gameId/levels/:levelId/leaderboard` | — | Top players of one level |
| GET | `/api/v1/games/:gameId/levels` | — | Levels changed after `?sinceRevision=` (0 by default) |
| PUT | `/api/v1/games/:gameId/levels/:levelId` | Admin | Create or change a level |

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
