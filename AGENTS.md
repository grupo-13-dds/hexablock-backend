# HexaBlock Suite backend: instructions for coding agents

REST API for HexaBlock Suite: users with JWT, progress per `gameId`, leaderboard, editable levels, and Swagger docs. Built with NestJS (TypeScript) in Clean Architecture layers. The game client (Flutter) lives in a separate repository, `grupo-13-dds/hexablock-game`, with its own domain and its own `AGENTS.md`.

> Status: the design is built; the README's Architecture section and its diagrams describe it. A new design decision is still the team's to make: ask before making one.

## Repository map

One folder per Clean Architecture layer. Inside a layer, each feature has its own subfolder (`identity`, `progress`, `levels`, and `leaderboard` outside the domain), next to these:

- `src/domain/`: `shared/` (the ids and the domain error) and `variants/` (one folder per game).
- `src/application/`: `ports/`, `aspects/` (the decorators over `IUseCase`) and `shared/` (`IUseCase`, the actor and the application error).
- `src/interface-adapters/`: `http/` (guards, the error filter, request helpers) and `persistence/` (the repository implementations).
- `src/infrastructure/`: `persistence/` (the database connection and the Prisma client), `security/` (password hashing, JWT), `system/` (clock, ids, logger), `docs/` (Swagger) and `scripts/` (the scripts that make an account admin).

| Folder | Layer | Holds | May depend on |
|---|---|---|---|
| `src/domain/` | Domain | Entities, the values they are made of, domain rules, in plain TypeScript | nothing |
| `src/application/` | Application | Use cases and the ports they declare | domain |
| `src/interface-adapters/` | Interface adapters | HTTP controllers, DTOs, mappers, presenters, and the repository implementations over the Prisma client (`persistence/`) | application, domain; `persistence/` also the generated Prisma client |
| `src/infrastructure/` | Infrastructure | Database connection and generated Prisma client, JWT, password hashing, framework wiring, composition root (`app.module.ts`), entry point (`main.ts`) | everything inside |
| `test/unit/` | — | Unit tests, grouped by behavior: one file per use case or business rule (for example `sync-progress.spec.ts`), not one file per class. Adapter and infrastructure tests keep one file per class (see "Tests") | — |
| `test/e2e/` | — | End-to-end tests over HTTP (`*.e2e-spec.ts`) | — |
| `test/db/` | — | Tests of the Prisma repositories against a real PostgreSQL (`*.db-spec.ts`) | — |
| `prisma/` | — | Database schema and migrations; the client is generated into `src/infrastructure/persistence/generated/` (not in git) | — |

The project is ESM (NestJS 12 ships only ESM): relative imports end in `.js`, and tests run on Vitest, with the hand-written fakes of `test/fakes/` as test doubles (no `vi.fn()` or other mocking library; see "Tests").

## Commands

Node.js 26 (see `.nvmrc`), npm.

| Command | What it does |
|---|---|
| `npm ci` | Install the exact dependency versions from `package-lock.json`, then generate the Prisma client |
| `docker compose up -d` | Start the local PostgreSQL of `docker-compose.yml` |
| `npm run db:migrate` | Apply the migrations in `prisma/migrations/` to `DATABASE_URL` (read from `.env`) |
| `npm run db:generate` | Generate the Prisma client again after changing `prisma/schema.prisma` |
| `npm run db:seed-admin` | After `npm run build`: give ADMIN to the registered account in `ADMIN_EMAIL` |
| `npm run start:dev` | Run the API with reload on change (port `PORT`, default 3000) |
| `npm run format` / `npm run format:check` | Format code with Prettier / check it |
| `npm run lint` | ESLint, with the hard rules below turned into errors |
| `npm run typecheck` | TypeScript in strict mode, no output |
| `npm run depcruise` | dependency-cruiser: fails when an import points outward |
| `npm run test:unit` | Unit tests (Vitest); fails when no test is found |
| `npm run test:e2e` | End-to-end tests (Vitest + supertest) |
| `npm run test:db` | Database tests against `DATABASE_URL`, migrated; not part of `npm test` |
| `npm test` | Unit, then end-to-end |
| `npm run test:cov` | Unit tests with coverage of all `src/` (the generated client apart); fails below 80% in `src/domain` and `src/application` |
| `npm run build` | Compile to `dist/` |

CI (`.github/workflows/ci.yml`) runs format check, lint, typecheck, depcruise, unit tests with coverage, e2e tests, migrations plus database tests on a PostgreSQL service, and build on every pull request and on every push to `develop` and `main`; commitlint runs on pull requests. A commit hook (husky) runs commitlint locally.

## Hard rules

1. Dependencies point inward. The domain and the application layers import nothing from NestJS, the ORM, HTTP, JWT or any other library: no `@nestjs/*` imports and no decorators from a framework there.
2. Every use case implements `IUseCase<TInput, TOutput>`.
3. No switching on the game (`gameId`) outside the composition root. What changes per game goes behind an interface.
4. Time, randomness and ids reach the domain only through ports, never through `new Date()`, `Math.random()` or a UUID library.
5. Types on every parameter and return value. No `any`, no `unknown`, no downcasting.
6. Never invent a business rule. When the assignment or the design is unclear, ask.
7. Put each business rule in its layer. A rule that would hold even without software (how progress compares, what a valid level is) lives in the domain. A rule about how this system automates it (the steps of a request, who may call it, what is saved or sent afterwards) lives in a use case or an aspect. Interface adapters and infrastructure hold no business rules: they only convert data and wire technology.

## Conventions

- Code, comments, README and commits in English. Commits follow Conventional Commits.
- Interfaces take an `I` prefix; type parameters are `T` plus their role (`TInput`, `TOutput`).
- Log AI use in `AI_USAGE.md` in the same commit as the change it describes.

## Tests

Tests follow a three-level test architecture. Each level changes for one reason only.

```text
test (it)       says WHAT happens, in the words of the game: given…, when…, then…
   │            builds only its Testing API: no `new` of a use case or domain object,
   │            no domain factory (`Progress.start`), no fake and no `expect` inside the `it`
   ▼
Testing API     <Feature>TestApi: given…/when…/then… methods that return `this`;
   │            builds the subject under test with the fakes and checks the results
   ▼
Object Mother   <Thing>Mother: builds valid domain objects (`PlayerMother.registered()`)
```

- Test the behavior, not the implementation. A refactor that keeps the behavior must not break a test; a new constructor dependency changes only the Testing API, and a new constructor parameter of a domain object changes only its Mother.
- A good test protects against regressions, resists refactoring, gives fast feedback and is cheap to maintain. When one test cannot have all four, say which one it gives up.
- Write the clean `it` first (its name and its given/when/then lines), then the Testing API it needs, then the production code.
- For each use case: one happy path, then its edge and error cases. Each error case checks that nothing was saved or sent.
- Test doubles are the hand-written fakes in `test/fakes/`. Do not add a mocking library without asking.
- The three levels hold for domain rules too: a domain rule gets its own Testing API (`KeepTheBestTestApi`), with the real domain objects and no fakes. Inside the `it`, `new` is only for the Testing API: values are primitives or come from a Mother, and the Testing API creates even the errors a scene needs (`givenTheUseCaseFailsWith('conflict')`). Each `it` has one `when...`; its `given...` calls only note the scene, so their order does not matter, and the `when...` builds it. `npm run lint` refuses `expect` and any other `new` in the behavior folders of `test/unit/`.
- Group tests by behavior, not by class: a file per use case or business rule. One test file per production class couples the tests to the structure of the code (structural coupling).
- Exception: `test/unit/interface-adapters/` and `test/unit/infrastructure/` keep one file per class. Each adapter is one translation (HTTP, JSON, JWT, the clock), so its class is its behavior. These tests give up some resistance to refactoring; the end-to-end tests cover the whole flow. The lint rule above does not apply to them.
- Testing APIs and Mothers live in `test/support/`. Unit and end-to-end tests may share them.
- A Mother builds valid domain objects by default. A test may override the one part it wants invalid, to check the rule that refuses it (`GameCatalogMother.withTestPuzzle({ metrics: [] })`).
- `thenItFailsWith` checks the type of the error, not its message, so rewording a message breaks no test. Trade-off: when one rule has many reasons under one error type (the Fit level format), the test also checks the message, to be sure each case fails for its own reason; it gives up some resistance to refactoring.
- Names are `should_[expected]_when_[condition]`. Inside a test, Arrange–Act–Assert is the same as given–when–then.
- The 80% coverage threshold is a floor, not a goal. Do not write a test only to raise coverage, and do not aim for 100%.
- Existing tests that build the use case in a `setUp()` function move to a Testing API when a task touches them. No mass rewrite.

## Branches

```text
<type>/<topic> ──push, then merge──▶ develop ──pull request + review──▶ main
```

- Each feature or fix gets its own branch from `develop`, named `<type>/<topic>` with a Conventional Commits type (for example `refactor/game-and-level-ids`).
- The branch is pushed to GitHub, then merged into `develop` with a merge commit. The team tests the work together on `develop`.
- While a `develop → main` pull request is open, new work may go to an integration branch (`<type>/<topic>` from `develop`). Short branches start from it and merge back into it; it merges into `develop` once that pull request is accepted.
- `main` only receives pull requests from `develop`, and a member reviews each one. GitHub does not enforce this on a private repository with the Free plan, so it is a team rule.
- Only `main` is protected: never commit or merge straight to `main`; every change reaches it through a reviewed pull request. `develop` has no such rule.
- Before the pending total for `main` grows past the guideline in "Pull request size", suggest opening the `develop → main` pull request.

## Pull request size

These sizes are guidelines, not hard limits. The team reviews the numbers as the project grows.

Size is the number of changed lines (added plus deleted) in production code and config. It leaves out `test/` (reported apart, so nobody writes fewer tests to fit), `package-lock.json`, generated files and `*.md`.

| Scope | S | M | L | Suggest |
|---|---|---|---|---|
| Branch into `develop` | ≤ 100 | ≤ 250 | ≤ 400 | above ~400, split the branch |
| Pending total for `main` (`main...develop`) | — | — | ≤ 1000 | above ~1000, open the `develop → main` pull request first |

Size commands:

```bash
git diff --shortstat main...develop -- . ':!test' ':!package-lock.json' ':!*.md'   # code
git diff --shortstat main...develop -- test                                        # tests, apart
```

At the start of every task, before proposing the plan, the agent does these steps without being asked:

1. Runs the size commands and reports the pending total for `main`.
2. Adds a size estimate (example below).
3. Proposes the branches: one branch if the estimate fits; past ~400, a split into branches merged one after the other; if the pending total plus the estimate goes past ~1000, the `develop → main` pull request first, and the next branch after it is accepted.


```text
Size estimate
| Layer         | Files | ~Lines |
| domain        | 2     | 60     |
| application   | 1     | 40     |
| tests (apart) | 3     | 120    |
Code total: ~100 → S
Pending for main: 425 + 100 = 525 (guideline ~1000)
```

When the task is done, the agent runs the size commands again and writes one line with the estimate against the real size, so the team can calibrate. Initial setup, dependency changes and mass renames may go past the guideline; say so in the pull request description.

## Subagents (Claude Code)

The subagents live in `.claude/agents/`. Any other agent can read those files and follow the same steps.

| Agent | Use it |
|---|---|
| `verifier` | before saying a task is done: runs the commands and reports the real result |
| `extensibility-reviewer` | before a pull request: checks the layer rules and per-game variability |

## Ask before

- adding a dependency
- changing a use case or port interface
- pushing
- naming anything: a class, file, folder, branch or type parameter
