# HexaBlock Suite backend: instructions for coding agents

REST API for HexaBlock Suite: users with JWT, progress per `gameId`, leaderboard, editable levels, and Swagger docs. Built with NestJS (TypeScript) in Clean Architecture layers. The game client (Flutter) lives in a separate repository, `grupo-13-dds/hexablock-game`, with its own domain and its own `AGENTS.md`.

> Status: the backend design is still being decided by the team. Sections marked **TBD** wait for those decisions. Do not fill them in on your own: ask.

## Repository map

**TBD** (decided with the design). Whatever the folders end up being, they follow the four Clean Architecture layers:

| Layer | Holds | May depend on |
|---|---|---|
| Domain | Entities, value objects, domain rules, in plain TypeScript | nothing |
| Application | Use cases and the ports they declare | domain |
| Interface adapters | HTTP controllers, DTOs, mappers, presenters | application, domain |
| Infrastructure | Database, JWT, framework wiring, composition root | everything inside |

## Commands

**TBD** (added by the project-setup task: install, format, lint, test, build).

## Hard rules

1. Dependencies point inward. The domain and the application layers import nothing from NestJS, the ORM, HTTP, JWT or any other library: no `@nestjs/*` imports and no decorators from a framework there.
2. Every use case implements `IUseCase<TInput, TOutput>`.
3. No switching on the game (`gameId`) outside the composition root. What changes per game goes behind an interface.
4. Time, randomness and ids reach the domain only through ports, never through `new Date()`, `Math.random()` or a UUID library.
5. Types on every parameter and return value. No `any`, no `unknown`, no downcasting.
6. Never invent a business rule. When the assignment or the design is unclear, ask.

## Conventions

- Code, comments, README and commits in English. Commits follow Conventional Commits.
- Interfaces take an `I` prefix; type parameters are `T` plus their role (`TInput`, `TOutput`).
- Tests are named `should_[expected]_when_[condition]` and written in Arrange–Act–Assert.
- Log AI use in `AI_USAGE.md` in the same commit as the change it describes.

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
