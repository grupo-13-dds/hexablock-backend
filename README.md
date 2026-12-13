# HexaBlock Suite — Backend

[![CI](https://github.com/grupo-13-dds/hexablock-backend/actions/workflows/ci.yml/badge.svg)](https://github.com/grupo-13-dds/hexablock-backend/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Tests: unit](https://img.shields.io/badge/tests-unit-informational.svg)](test/unit)
[![Tests: e2e](https://img.shields.io/badge/tests-e2e-informational.svg)](test/e2e)
[![Tests: database](https://img.shields.io/badge/tests-database-informational.svg)](test/db)

The CI badge covers every check: format, lint, types, layer rules, unit tests with coverage, end-to-end tests, database tests on PostgreSQL and build.

## Contents

- [Description](#description)
- [Architecture](#architecture)
- [Design Patterns](#design-patterns)
- [SOLID Principles](#solid-principles)
- [AOP](#aop)
- [Generic Engine and Extensibility](#generic-engine-and-extensibility)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Deployment](#deployment)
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

Status: the four layers are built and wired. Every endpoint below works over PostgreSQL (Prisma), with JWT sessions, bcrypt password hashes, one error shape, three aspects and Swagger docs. Hexa Fit level content is checked in the client's format. Hexa Sort is out of scope since 2026-12-08, as agreed with the teacher: the game client builds three games. Sort stays registered here, and its level content is kept as sent, unchecked (`PendingLevelContentPolicy`).

### Tech stack and project structure

TypeScript 6 on Node.js 26, with NestJS 12. PostgreSQL through Prisma 7 and its `pg` driver adapter; JWT sessions with `@nestjs/jwt`, password hashes with bcryptjs, the log-in rate limit with `@nestjs/throttler`, and the Swagger page with `@nestjs/swagger`. Tests run on Vitest, with supertest for HTTP; ESLint, Prettier, dependency-cruiser and commitlint (through a husky hook) check the code and the commits. A local database runs in Docker Compose; the public API runs on Render, with its database on Neon.

```text
hexablock-backend/
├── src/
│   ├── domain/              entities, values and rules; one folder per game in variants/
│   ├── application/         use cases, the ports they declare, and the aspects
│   ├── interface-adapters/  HTTP controllers and the Prisma repositories
│   └── infrastructure/      database, JWT, hashing, Swagger, composition root
├── test/
│   ├── unit/                behavior tests; adapter tests one file per class
│   ├── e2e/                 end-to-end tests over HTTP
│   ├── db/                  repository tests against a real PostgreSQL
│   ├── support/             Testing APIs and Object Mothers
│   └── fakes/               hand-written test doubles
├── prisma/                  schema and migrations
├── docs/                    API examples and diagrams
├── .claude/agents/          the verifier and extensibility-reviewer subagents
└── Dockerfile, docker-compose.yml, render.yaml
```

## Architecture

The code follows Clean Architecture: four folders, one per layer, and every import points inward, toward the domain. The domain and the application are plain TypeScript; NestJS, Prisma, JWT and bcrypt only appear in the two outer layers. The application declares what it needs from the outside as ports (interfaces), and the outer layers implement them; the arrows of "implements" point inward too, which is how the dependency rule holds while the database sits outside.

![Clean Architecture layers of the backend](docs/diagrams/layers-diagram.png)

The layers are nested from the outside in, with the legend in the image: domain yellow, application purple, ports green (the abstract coupling between the use cases and their adapters), interface adapters light blue, frameworks and drivers blue. Each box names classes as in the code, and each arrow is an import. The one arrow that points outward, from the repositories to the generated `PrismaClient`, is the exception `.dependency-cruiser.cjs` allows and checks. Source: [`docs/diagrams/layers-diagram.mmd`](docs/diagrams/layers-diagram.mmd).

<details>
<summary>Class diagrams, one per layer (with pattern roles)</summary>

A class from another layer appears without its members; its own layer's diagram has them.

**Domain** ([source](docs/diagrams/class-diagram-domain.mmd), [PNG](docs/diagrams/class-diagram-domain.png))

![Class diagram: domain](docs/diagrams/class-diagram-domain.png)

**Application and ports** ([source](docs/diagrams/class-diagram-application.mmd), [PNG](docs/diagrams/class-diagram-application.png))

![Class diagram: application and ports](docs/diagrams/class-diagram-application.png)

**Interface adapters** ([source](docs/diagrams/class-diagram-interface-adapters.mmd), [PNG](docs/diagrams/class-diagram-interface-adapters.png))

![Class diagram: interface adapters](docs/diagrams/class-diagram-interface-adapters.png)

**Infrastructure** ([source](docs/diagrams/class-diagram-infrastructure.mmd), [PNG](docs/diagrams/class-diagram-infrastructure.png))

![Class diagram: infrastructure](docs/diagrams/class-diagram-infrastructure.png)

</details>

### Folder → layer

| Folder | Layer | May depend on |
|---|---|---|
| `src/domain/` | Domain (Entities) | nothing |
| `src/application/` | Application (Use Cases) | domain |
| `src/interface-adapters/` | Interface Adapters: HTTP controllers and the repository implementations (`persistence/`) | application, domain; `persistence/` also the generated Prisma client it adapts (its types and its error classes) |
| `src/infrastructure/` | Frameworks and Infrastructure: database connection, JWT, password hashing, composition root | everything inside |

The repositories sit with the interface adapters because they translate between the application's ports and the database (assignment §3.4, layer 3); the Prisma client they call, its schema and the connection stay in infrastructure. `npm run depcruise` fails the build when an import breaks this table.

### NestJS decorators in the interface adapters

The controllers carry NestJS decorators (`@Controller`, `@Get`, `@Inject`, `@Body`…). That is deliberate and stays in layer 3: a controller is thin routing. It reads the path, the body and the request's `Actor`, turns them into a plain input and calls `IUseCase.execute()`; it holds no rule and checks no permission. The patterns and aspects live one layer in: the three GoF decorators of the [AOP](#aop) section are in `src/application/aspects/` and import nothing from Nest (`grep -rl "@nestjs" src/domain src/application` finds no file, and `npm run depcruise` fails the build if one appears). Swapping NestJS for another HTTP framework would rewrite the controllers, the guard, the error filter and the request decorator in `src/interface-adapters/`, plus the composition root (`app.module.ts`), `main.ts` and the Swagger setup in `src/infrastructure/`; `JwtTokenService` uses `@nestjs/jwt` as its library and `DatabaseConnection` uses Nest's shutdown hook, so those two would change their library, not their port. No use case, port, aspect or domain class would change.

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
  HighScoreProgressModel ..|> IProgressModel
  LevelStarsProgressModel ..|> IProgressModel
  CompletedLevelsProgressModel ..|> IProgressModel
  HighScoreProgressModel o-- MetricSchema
  LevelStarsProgressModel o-- MetricSchema
  CompletedLevelsProgressModel ..> MetricSchema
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

The `gameId` and level ids are the same as the game client's. Fit's level content is checked by `FitLevelContentPolicy` in the format the game client reads (`{ figure, pieces, brackets }`, game repository Q-4): it refuses what the client's level reader refuses, including the game's rules FIT-01, FIT-02 and FIT-13 on cells and limits, and answers 400 `INVALID_LEVEL`. A Fit level saved before this check with other content, such as `{}`, now fails when the levels are read: delete or fix its row directly in the database. Sort's content is accepted as sent (`PendingLevelContentPolicy`): Hexa Sort is out of scope since 2026-12-08, so the game client has no Sort levels and there is no format to check.

### Use cases

Seven use cases, every one an `IUseCase<TInput, TOutput>` and none per game: each finds the game with `GameCatalog.find(gameId)`, or with `GameCatalog.findLevelBased(gameId)` when it works on levels, and uses that game's strategies. They take plain inputs, turn them into domain values (`GameId.of`, `Mark.of`…), talk to the outside only through ports, and return plain views.

| Use case | What it does | Who may call it |
|---|---|---|
| `RegisterPlayerUseCase` | Creates an account (password of 8 characters or more) and opens a session | Anyone |
| `LoginUseCase` | Checks the password and issues a session token | Anyone |
| `SyncProgressUseCase` | Merges the client's marks with the saved progress (the best mark wins in every stage) and returns the merged progress | A player with a session |
| `GetProgressUseCase` | The caller's progress in one game | A player with a session |
| `GetLeaderboardUseCase` | The top of a game, overall or in one level: the game's ranking, then who achieved it first. It reads every saved best of that game or level and sorts them in memory, so each game's ranking stays one rule in the domain, which a database `ORDER BY` could not follow for every progress model; the cost is reading all rows, small at this course's size | Anyone |
| `ListLevelsUseCase` | The levels changed after a revision, unpublished ones included so the client hides them | Anyone |
| `UpsertLevelUseCase` | Creates or changes a level with the game's next revision; a new level takes the next order, without gaps | Admins |

```mermaid
classDiagram
  direction LR
  class IUseCase~TInput, TOutput~ { <<interface>> +execute(input) Promise~TOutput~ }
  class SyncProgressUseCase
  class LoggingUseCaseDecorator~TInput, TOutput~ { <<aspect>> }
  class AuthorizationUseCaseDecorator~TInput, TOutput~ { <<aspect>> }
  class RetryOnConflictUseCaseDecorator~TInput, TOutput~ { <<aspect>> }
  class IActorRequest { <<interface>> +actor: Actor }
  class IProgressRepository { <<interface>> +find(playerId, gameId) +save(progress) }
  class IClock { <<interface>> +now() }
  class ILogger { <<interface>> }
  class GameCatalog { +find(gameId) +findLevelBased(gameId) }

  SyncProgressUseCase ..|> IUseCase
  LoggingUseCaseDecorator ..|> IUseCase
  AuthorizationUseCaseDecorator ..|> IUseCase
  RetryOnConflictUseCaseDecorator ..|> IUseCase
  LoggingUseCaseDecorator o-- "1" IUseCase : inner
  AuthorizationUseCaseDecorator o-- "1" IUseCase : inner
  RetryOnConflictUseCaseDecorator o-- "1" IUseCase : inner
  AuthorizationUseCaseDecorator ..> IActorRequest : TInput extends
  LoggingUseCaseDecorator o-- ILogger
  LoggingUseCaseDecorator o-- IClock
  SyncProgressUseCase o-- IProgressRepository
  SyncProgressUseCase o-- GameCatalog
  SyncProgressUseCase o-- IClock
  note for IUseCase "bind [TInput = SyncProgressInput, TOutput = ProgressView] in SyncProgressUseCase"
```

Ports, all in [`src/application/ports`](src/application/ports): `IPlayerRepository`, `IProgressRepository`, `ILevelRepository`, `ILeaderboardReader`, `IPasswordHasher`, `ITokenService`, `IClock`, `IIdGenerator`, `ILogger`. The repository and reader implementations are in [`src/interface-adapters/persistence`](src/interface-adapters/persistence); JWT, password hashing, the clock, ids and the logger are in `src/infrastructure/`.

## Design Patterns

The backend's patterns are behavioural and structural. Creational patterns are not claimed here: the Abstract Factory the assignment requires for the engine's variability lives in the game client, where the engine is (see the [game client's Design Patterns section](https://github.com/grupo-13-dds/hexablock-game#design-patterns)). Both repositories use the same vocabulary.

| Pattern | Category | Where | Problem it solves | Test that proves it |
|---|---|---|---|---|
| Strategy | Behavioral | [`IProgressModel`](src/domain/progress/i-progress-model.ts): [`HighScoreProgressModel`](src/domain/progress/high-score-progress-model.ts), [`LevelStarsProgressModel`](src/domain/progress/level-stars-progress-model.ts), [`CompletedLevelsProgressModel`](src/domain/progress/completed-levels-progress-model.ts) | The four games keep progress differently (a high score, stars per level, completed levels). `Progress.absorb()` receives the game's model and never asks which game it is, so a new way of keeping progress is a new class, not an `if` | [`progress-per-game.spec.ts`](test/unit/progress/progress-per-game.spec.ts); [`sync-progress.spec.ts`](test/unit/progress/sync-progress.spec.ts) syncs a made-up test game through the real use case |
| Strategy | Behavioral | [`ILevelContentPolicy`](src/domain/levels/i-level-content-policy.ts): [`FitLevelContentPolicy`](src/domain/variants/fit/fit-level-content-policy.ts) | Each game with levels checks its own level format. `FitLevelContentPolicy` is the one real strategy today. [`PendingLevelContentPolicy`](src/domain/levels/pending-level-content-policy.ts), used by Sort, accepts any JSON object, because Sort is out of scope and has no level format; it behaves like a Null Object, it is not a second real strategy | [`fit-level-format.spec.ts`](test/unit/levels/fit-level-format.spec.ts) (Fit's format and the pending one) |
| Decorator | Structural | [`LoggingUseCaseDecorator`](src/application/aspects/logging.use-case-decorator.ts), [`AuthorizationUseCaseDecorator`](src/application/aspects/authorization.use-case-decorator.ts), [`RetryOnConflictUseCaseDecorator`](src/application/aspects/retry-on-conflict.use-case-decorator.ts) over [`IUseCase<TInput, TOutput>`](src/application/shared/i-use-case.ts) | Logging, access checks and retries are needed around many use cases. Each aspect implements `IUseCase` and wraps another one, so it is added in the composition root without touching any use case (see [AOP](#aop)) | [`logging.spec.ts`](test/unit/aspects/logging.spec.ts), [`authorization.spec.ts`](test/unit/aspects/authorization.spec.ts), [`retry-on-conflict.spec.ts`](test/unit/aspects/retry-on-conflict.spec.ts) (including that logging outside the retry logs one success) |
| Adapter | Structural | Target = a port; adaptee = a library. [`BcryptPasswordHasher`](src/infrastructure/security/bcrypt-password-hasher.ts) adapts `bcryptjs` to `IPasswordHasher`; [`JwtTokenService`](src/infrastructure/security/jwt-token-service.ts) adapts `@nestjs/jwt` to `ITokenService`; the four classes in [`src/interface-adapters/persistence`](src/interface-adapters/persistence) adapt the generated `PrismaClient` to `IPlayerRepository`, `IProgressRepository`, `ILevelRepository` and `ILeaderboardReader` | The use cases speak in domain terms (`Progress`, `PlayerId`); the libraries speak in rows, salts and claims. Each adapter translates one way of talking into the other, so a library can be replaced behind its port | [`security-adapters.spec.ts`](test/unit/infrastructure/security/security-adapters.spec.ts); the [`test/db/`](test/db/) suites run the Prisma adapters against PostgreSQL |
| Repository *(architectural, Fowler / DDD; not GoF)* | — | The ports [`IPlayerRepository`](src/application/ports/i-player-repository.ts), [`IProgressRepository`](src/application/ports/i-progress-repository.ts), [`ILevelRepository`](src/application/ports/i-level-repository.ts) | The use cases load and save whole domain objects without knowing there is a database | [`in-memory-repositories.ts`](test/fakes/in-memory-repositories.ts) stands in for PostgreSQL in every use-case and end-to-end test, and the same use cases pass with both |

### Decorator: three questions the design answers

- **How does authorization know the caller?** The HTTP layer does not decide anything: [`ActorGuard`](src/interface-adapters/http/actor.guard.ts) verifies the token (or marks the request anonymous) and the controller puts that `Actor` in the use case's input. `AuthorizationUseCaseDecorator` requires `TInput extends IActorRequest`, so it reads `input.actor`, and the compiler refuses it on an input without an actor, such as login's.
- **Which conflict does the retry recognize?** Only `ConcurrentUpdateError`, which [`PrismaProgressRepository`](src/interface-adapters/persistence/prisma-progress.repository.ts) throws when another sync of the same player saved first (the saved progress carries a version). Any other error passes through on the first attempt. Retrying is safe because a sync is idempotent: see [Generic Engine and Extensibility](#generic-engine-and-extensibility).
- **Why this nesting order?** In [`app.module.ts`](src/infrastructure/app.module.ts) a sync is `Logging(Retry(Authorization(SyncProgressUseCase)))`. Logging is outermost, so a refused request is logged too and a race that the retry recovers is logged once, as one request. Authorization is innermost, so its check runs again on every retry attempt. The order does not decide whether a request without a session is retried: the retry repeats only a `ConcurrentUpdateError` and lets any other error through on the first attempt.

### `GameCatalog`: a design decision, not a pattern

[`GameCatalog`](src/domain/variants/game-catalog.ts) is the only place where a `gameId` picks behaviour. The strategies are chosen at run time from the request's `gameId`, so they cannot be injected at composition time; the catalog itself is what gets injected into the use cases. It keeps games with levels in their own typed list, so `findLevelBased(gameId)` returns a `LevelBasedGameVariant` without any type check at lookup. Each `variants/<game>/<game>.variant.ts` builds its strategies inline into one constant `GameVariant`, which keeps a game's family together; that is not a factory, and the README does not call it one.

### Patterns considered and not used

| Pattern | Why not |
|---|---|
| Builder | Levels arrive as JSON and are validated by the game's content policy; there is no step-by-step construction to hide |
| Observer / event bus | Nothing reacts to a saved mark yet: the leaderboard is read from the saved bests |
| Command | Each request is one use case call; there is no undo, queue or history of requests to keep |
| Singleton | NestJS's dependency injection already builds each provider once; a hand-made Singleton would hide a global |
| Facade | The controllers already talk to one use case each; there is no tangled subsystem to put a front on |
| State | No server-side object changes behaviour with its state; the game client owns the game state |
| CQRS | One model serves reads and writes at this size; the leaderboard has its own read port (`ILeaderboardReader`) and that is enough |
| Memento | `toSnapshot()` / `restore()` exist for persistence only; nothing stores them to undo, so the label stays off |

## SOLID Principles

| Principle | Example in this repository | Why it holds |
|---|---|---|
| Single Responsibility | [`SyncProgressUseCase`](src/application/progress/sync-progress.use-case.ts) only orchestrates: it finds the game, loads the progress, asks `Progress.absorb()` and saves. The rule "a best never gets worse" lives in [`Progress`](src/domain/progress/progress.ts), logging in `LoggingUseCaseDecorator`, the HTTP error shape in [`ErrorResponseFilter`](src/interface-adapters/http/error-response.filter.ts) | Each class has one reason to change: a new ranking rule touches the domain, a new log format touches the aspect, a new error body touches the filter |
| Open/Closed | A fifth game is one file plus one entry in `registered-variants.ts` (see [Generic Engine and Extensibility](#generic-engine-and-extensibility)); a new cross-cutting concern is a new decorator wired in `app.module.ts` | No use case, controller or repository changes to add either |
| Liskov Substitution | [`LevelBasedGameVariant`](src/domain/variants/level-based-game-variant.ts) stands wherever a `GameVariant` is expected, and every `ILevelContentPolicy` can really parse a level. This replaced a `NoLevelsPolicy` whose `parse()` threw "this game has no levels" and a `supportsLevels()` question callers had to ask first: a subtype that refuses the contract was the LSP smell. Now a game without levels simply has no policy, and `GameCatalog.findLevelBased()` answers `GAME_HAS_NO_LEVELS` (422) | No caller asks a strategy whether it works before using it |
| Interface Segregation | The ports are small and split by need: [`ILeaderboardReader`](src/application/ports/i-leaderboard-reader.ts) is a read-only query apart from [`IProgressRepository`](src/application/ports/i-progress-repository.ts); `IClock` and `IIdGenerator` are separate. [`GetLeaderboardUseCase`](src/application/leaderboard/get-leaderboard.use-case.ts) receives only the reader and the catalog | A use case depends on no method it does not call, and a fake for a test implements only what that test needs |
| Dependency Inversion | Every use case depends on ports declared in `src/application/ports`, never on Prisma, bcrypt or JWT. [`app.module.ts`](src/infrastructure/app.module.ts) injects the real adapters; the tests inject [`in-memory-repositories.ts`](test/fakes/in-memory-repositories.ts) and [`fake-services.ts`](test/fakes/fake-services.ts) | The high-level policy owns the interfaces and the details implement them; `npm run depcruise` enforces the direction |

## AOP

Three aspects, built with the Decorator pattern on the use cases and no AOP library:

| Aspect | Class | Applies to | What it does |
|---|---|---|---|
| Logging and duration | `LoggingUseCaseDecorator` | Every use case | Logs the use case's name, its result and its duration from `IClock`: `info` on success, `warn` with the error `code` on an expected refusal, `error` on anything unexpected. Never the input, so no password or token reaches the logs |
| Security and authorization | `AuthorizationUseCaseDecorator` | Sync and get progress (a session), upsert level (the `ADMIN` role) | Without a session throws `NotAuthenticatedError`, without the role `ForbiddenError`, and the use case never runs |
| Concurrency | `RetryOnConflictUseCaseDecorator` | Sync progress | When another sync of the same player saved first (`ConcurrentUpdateError`), runs the sync again on the newer data, up to 3 attempts in total. Safe only because a sync is idempotent |

The interface adapters only read the token and build the `Actor` (who makes the request); deciding who may do what is the authorization aspect's job. Its constraint `TInput extends IActorRequest` makes the compiler refuse it on a use case whose input has no actor, such as login. Logging goes outside the other two, so refused requests are logged too and a recovered race is logged once; the [Design Patterns](#design-patterns) section explains the order. Since the use cases are generic, each aspect covers the four games at once.

## Generic Engine and Extensibility

The game engine itself lives in the client, and so does the guide to adding a game, [`docs/EXTENSIBILITY.md`](https://github.com/grupo-13-dds/hexablock-game/blob/main/docs/EXTENSIBILITY.md); the backend's part of those steps is below. The backend's generic core is smaller: one generic contract for every action and one description per game.

- **`IUseCase<TInput, TOutput>`** ([`i-use-case.ts`](src/application/shared/i-use-case.ts)): every use case implements it with its own input and output, for example `SyncProgressUseCase implements IUseCase<SyncProgressInput, ProgressView>`. The aspects are generic over the same two parameters, so one aspect wraps any use case. `AuthorizationUseCaseDecorator` adds the bound `TInput extends IActorRequest`: it may only wrap a use case whose input carries an `Actor`.
- **`GameVariant`** ([`game-variant.ts`](src/domain/variants/game-variant.ts)): a game's id, name and `IProgressModel`. **`LevelBasedGameVariant`** ([`level-based-game-variant.ts`](src/domain/variants/level-based-game-variant.ts)) adds its `ILevelContentPolicy`. The seven use cases are the same for every game: none has a branch per game.

### A fifth game = one file + one entry

A hypothetical game with a high score would need a new file, `src/domain/variants/<game>/<game>.variant.ts`, and one more entry (with its import) in [`registered-variants.ts`](src/domain/variants/registered-variants.ts). The variant file, without its imports of `GameVariant`, `GameId`, `HighScoreProgressModel`, `MetricSchema`, `Ranking` and `desc`:

```ts
export const EXAMPLE = new GameVariant(GameId.of('example'), 'Example game',
  new HighScoreProgressModel(MetricSchema.of([{ metric: 'score', min: 0 }]), Ranking.by(desc('score'))));
// registered-variants.ts: import { EXAMPLE } from './example/example.variant.js';
//                         withoutLevels: [LINES, MERGE, EXAMPLE],
```

A game with levels uses `LevelBasedGameVariant` with its own `ILevelContentPolicy` and goes in `withLevels`. A game that keeps progress in a new way adds one `IProgressModel` class. No use case, controller, repository or table changes: progress is stored per `gameId` with open metric names. [`sync-progress.spec.ts`](test/unit/progress/sync-progress.spec.ts) proves it with a made-up test game.

### Best mark wins, idempotent sync

The client keeps playing offline and sends its marks when it can; on every app open it sends everything again. The server keeps, in each stage, the best mark under the game's ranking, so the result does not depend on how often or in which order the marks arrive.

| Saved best of `fit-01` | Client sends | New best | `improved` |
|---|---|---|---|
| 2 stars, 40 000 ms | 2 stars, 30 000 ms and 1 star, 5 000 ms | 2 stars, 30 000 ms (equal stars, less time) | `["fit-01"]` (the overall, 2 stars in 1 level, does not change) |
| 2 stars, 30 000 ms | the same marks again | unchanged | `[]` |

Because a repeated sync changes nothing, the client may retry freely and the server may retry a sync that lost a race. Proved by [`keep-the-best.spec.ts`](test/unit/progress/keep-the-best.spec.ts) (marks in any order end with the same best) and the Merge and Fit cases of [`progress.e2e-spec.ts`](test/e2e/progress.e2e-spec.ts).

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

## Deployment

The public API runs at **<https://hexablock-api-pro5.onrender.com>** on [Render](https://render.com/docs/web-services) (free web service, Docker) with its PostgreSQL on [Neon](https://neon.com). Service names on Render are shared by all its users and `hexablock-api` already belonged to someone else, so Render added the `-pro5` suffix: `https://hexablock-api.onrender.com` is not this API. Deploying is part of the outermost layer: no code in the inner layers knows about either. Vercel was tried first; its free plan does not deploy private repositories of a GitHub organization.

```text
push to main ──CI passes──▶ Render builds the Dockerfile ──▶ container: migrate, then start (Node 26) ──▶ Neon
```

| Piece | Where | What it does |
|---|---|---|
| `Dockerfile`, `.dockerignore` | repository | Node 26 image: install, generate the Prisma client, build; at start, `npm run db:migrate`, then the API |
| `render.yaml` | repository | Render Blueprint: one free web service from `main`, deployed after CI passes, health check on `/health` |
| `DATABASE_URL`, `JWT_SECRET` | Render service environment | Same meaning as in [Environment Variables](#environment-variables); never in git. Use Neon's direct connection string (not the pooled one): migrations need it |
| Rate limit on `/api/v1/auth/` | code (`@nestjs/throttler`, `AUTH_RATE_LIMIT`, `ClientIpThrottlerGuard`) | Answers `429 TOO_MANY_REQUESTS` after 10 calls a minute from one IP to register, and apart to log in, so a script cannot guess passwords or create accounts in bulk |

Migrations run when the container starts, before the API listens: a failed migration stops the start, and Render keeps the previous version running. `prisma migrate deploy` only applies what is pending, so running it on every start is safe.

The rate limit counts in memory, which is right while one instance runs (the free plan runs one). Requests reach the API through Cloudflare and Render's load balancer, so the connection's IP is a proxy's, shared by many clients. The limit counts the `CF-Connecting-IP` header instead: Cloudflare writes the client's IP there and replaces any value the client sent, so it cannot be forged (`X-Forwarded-For` can). Without that header, or with it empty, as in local runs, it counts the connection's IP; Express's `trust proxy` stays off, so a client cannot choose that IP with `X-Forwarded-For`. The header is trusted only because Cloudflare is in front: on a host without Cloudflare a client could write it, so moving the API means counting another header or the connection. With more instances, the count would need a shared store.

The free service sleeps after 15 minutes without requests, and the next request waits about a minute while it wakes: open <https://hexablock-api-pro5.onrender.com/health> a few minutes before a demo.

A release or profile build of the game calls this address by default; a debug build calls `http://localhost:3000`, a backend on the same computer. A build given `--dart-define=HEXA_API_BASE_URL=<url>` calls that address instead (see the game repository's README, under Getting Started).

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
| [docs/diagrams/](docs/diagrams/) | The layer and class diagrams: Mermaid sources (`.mmd`), their PNG images and the shared `mermaid-config.json` |
| [docs/api-examples/](docs/api-examples/) | One request and response per endpoint, replayed by the end-to-end tests |

The PNGs are rendered with the Mermaid CLI: `npx -y @mermaid-js/mermaid-cli@12.0.0 -i docs/diagrams/<name>.mmd -o docs/diagrams/<name>.png -c docs/diagrams/mermaid-config.json -b white -s 2` (`-s 4` for the class diagrams). Open every rendered PNG and check it whole. Commit each `.mmd` with its `.png`.

## AI Usage Documentation

The team used Claude Code (Anthropic) to write most of this repository's code, tests and documentation, with a member orchestrating every session and reviewing every pull request. Every AI-assisted change is logged in [AI_USAGE.md](AI_USAGE.md), with the tool, the prompt, the result, what the team changed and how it was verified; it also holds the AI-assisted share computed from git and the critical evaluation. As of 2026-12-11, 123 of the 124 commits on `develop` carry Claude's trailer (all but the repository's initial commit), and they added all 14,121 lines under `src/` and `test/`.

## Contributing

- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org), in English, for example `feat(auth): add JWT login endpoint`.
- Branches merge into `develop`, and `develop` reaches `main` through a pull request; nobody pushes to `main` directly.
- Branch names start with the change's type: `feat/…`, `fix/…`, `docs/…`, `chore/…`, `ci/…`.

- CI runs on every pull request and every push to `develop` or `main`: commit messages (commitlint, on pull requests), format, lint, type check, layer rules (dependency-cruiser), unit tests with an 80% coverage threshold on domain and application, end-to-end tests, the database migrations, the database tests of the Prisma repositories, and build. A local commit hook checks the message too.

- César Reyes and César Sánchez review each other's pull requests.
- Commit scopes are free: there is no fixed list.

## Team

UCAB · Desarrollo de Software · NRC 15671 · 2026

- César Reyes — [@cereandel](https://github.com/cereandel)
- César Sánchez — [@aerolinko](https://github.com/aerolinko)
- [@g-mendez](https://github.com/g-mendez)

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE).
