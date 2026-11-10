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

Status: not started. This README is a skeleton; each TODO is filled in as the code lands.

## Architecture

TODO: how Clean Architecture is applied in this repository, with the layer diagram embedded (image in this README, editable source in `docs/`).

### Folder → layer

TODO: one row per top-level folder under `src/`, with its layer and what it may import.

| Folder | Layer | May depend on |
|---|---|---|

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

TODO: the exact Node.js version, the package manager and the database.

### Install and run

TODO: the clone, install and run commands, each one run before it is written here.

## Environment Variables

TODO: one row per variable. Real values go in a local `.env` that is never committed; this table lists names and purpose only.

| Variable | Purpose | Example |
|---|---|---|

## Running Tests

TODO: the commands for unit tests (no database) and integration tests (endpoints against a real database).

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

TODO: the allowed commit scopes, the required CI checks, and who reviews pull requests.

## Team

UCAB · Desarrollo de Software · NRC 15671 · 2026

- César Reyes — [@cereandel](https://github.com/cereandel)
- César Sánchez — [@aerolinko](https://github.com/aerolinko)
- [@g-mendez](https://github.com/g-mendez)

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE).
