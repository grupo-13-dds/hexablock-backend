# AI Usage

**Repository:** hexablock-backend — HexaBlock Suite REST API (NestJS)
**Course:** Desarrollo de Software, UCAB, NRC 15671
**Last updated:** 2026-12-11

How the team used AI tools on this repository, as the assignment's section 7.2 requires. The team is responsible for all delivered code, whatever wrote it (§7.1). The game client keeps its own log in [hexablock-game/AI_USAGE.md](https://github.com/grupo-13-dds/hexablock-game/blob/main/AI_USAGE.md).

## At a glance

As of 2026-12-11:

| | |
|---|---|
| Log | 56 entries, from 2026-11-10 to 2026-12-11: 49 by César Reyes, 7 by César Sánchez. Grouped by phase in the [index](#index-of-the-log-by-phase) |
| Main tool | Claude Code on Opus 5.5, with the `verifier` subagent on Haiku 5.5 and the `extensibility-reviewer` on Sonnet 5.5; five tools in all, in [Tools](#tools) |
| AI-assisted share | 100 % of the lines under `src/` and `test/`: 123 of the 124 commits on `develop` carry Claude's trailer (all but the initial commit), adding 14,121 lines; [how it is measured](#ai-assisted-share-of-the-code) |
| AI mistakes logged | 8: seven claims not checked against the code or the result, and one wrong assumption about the deploy. See [mistakes by kind](#incorrect-or-suboptimal-results) |
| Prompts that worked best | Six, with what each produced: [Prompts that worked best](#prompts-that-worked-best) |
| Team reflection | [Written by the team](#team-reflection) on 2026-12-11: faster once the design came from us, and quality held by checks run on disk and reviews |

## Tools

| Tool | Version or model | Role in our workflow | Used by |
|---|---|---|---|
| Claude (Anthropic), claude.ai project | Sonnet 5.5 and Opus 5.5 | Comparing documentation formats and drafting this repository's documentation skeleton (entry 1), reviewed by the member | César Reyes |
| Claude Code (Anthropic), main session | Opus 5.5 | Writing the code, tests and documentation of every layer from the member's requests, in plan mode for large tasks; running the checks; opening draft pull requests for review (most entries from 3 on) | César Reyes; César Sánchez (entries 49 and 51) |
| Claude Code subagent `verifier` ([`.claude/agents/verifier.md`](.claude/agents/verifier.md)) | Haiku 5.5, high effort | Running format, lint, types, layer rules, tests and build, and reporting the real output before a task is called done (entry 20) | César Reyes |
| Claude Code subagent `extensibility-reviewer` ([`.claude/agents/extensibility-reviewer.md`](.claude/agents/extensibility-reviewer.md)) | Sonnet 5.5, high effort | Reviewing a change against the layer rules and the per-game variability before a pull request | César Reyes |
| Claude Code subagents for delegated work and the `llm-council` skill | Opus 5.5 | Carrying out a stacked pull request end to end in its own context, and a council of independent reviewers that judged which design patterns the backend should claim (entry 31) | César Reyes |

## How we work with AI

| Role | Who | What it does |
|---|---|---|
| Orchestrator | The member who runs the session | Decides the design, writes the requests, reviews every result and approves every push and pull request |
| Writer | A Claude session | Writes code, tests and documentation from the member's request |
| Reviewer | A second Claude session or subagent without the writer's context, when the risk is high | Reviews the change against the assignment and the team's rules |

Rules:

1. Architecture, generics, patterns and principles are decided by the team; the AI proposes and implements (§7.3).
2. Each feature is built on its own branch, pushed to GitHub and merged into `develop`, where the team tests the work together. `main` only receives pull requests from `develop`, and a member reviews each one before it is merged.
3. An agent's report is not evidence: the checks are run on disk, and their result goes in the entry's **Verification** field.
4. No credentials, keys or personal data in prompts or in this file.
5. Each task is sized first. A small task (the `git diff` explains it) is done directly with its test. A large task starts in Claude Code's plan mode: the AI reads the code and proposes a short plan, and the member approves it before any edit. The commit messages and the description of the pull request to `main` record what was planned and done, so it is the evidence of each task, and the entries below record what the AI produced. Until 2026-11-20 the team planned large tasks with ODD task documents kept locally (see entry 2).

## Prompts that worked best

§7.3 asks the team to document the prompts that produced the best results. These six are quoted from the log, with what each one produced; most are paraphrases, as their entries record them. Claude chose them from the log, and the team confirmed the choice.

| Kind of prompt | Prompt (entry) | What it produced |
|---|---|---|
| Say what to drop and where | "no va DDD [...] quiero que vuelvas a diseñar eso del backend, nada más el de la capa de dominio" (English: "no DDD [...] I want you to redesign the backend, only the domain layer") (5) | The domain kept every class and lost the Domain-Driven Design vocabulary, as the teacher had recommended |
| Ask to measure and to ask before each choice | (paraphrase) "Start phase 4: measure, propose the branches, and ask before each dependency and each name." (21) | The persistence layer, with every tool chosen by the member: Prisma over Kysely, Docker Compose over testcontainers |
| State the contract and leave the details | (paraphrase) "One error filter: domain, application, Nest/HTTP and unknown errors (500) all answer `{ code, message }`; the core never learns Nest's shape; unknown errors never leak internals. You choose the codes." (27) | `ErrorResponseFilter`: one error shape for every error, and nothing from the request or the server echoed back |
| Point to the source of truth | (paraphrase) "Implement Fit's level content policy with the format the game already reads [...] Read the game repo only. Validate the structure and the invariants the spec states, invent nothing" (29) | `FitLevelContentPolicy`, which refuses exactly what the game's level reader refuses |
| Plan a pilot and wait for approval | (paraphrase) "Plan the test architecture of the whole backend [...] with SyncProgress as the pilot; wait for my approval." (34) | `ProgressTestApi` and three Object Mothers, the pattern every later test file followed (35 to 40, 48) |
| Ask to see the test fail first | (paraphrase) "Write the e2e test with a forged `X-Forwarded-For` and no client IP header, see it fail, then remove both `trust proxy` lines." (47) | A test that failed before the fix (200 instead of 429) and passes after it |

## Index of the log by phase

| Phase | Dates | Entries | What happened |
|---|---|---|---|
| Documentation and workflow | 11-10 to 11-12 | 1 to 2 | The documentation skeleton and the ODD method |
| Setup and domain | 11-12 to 11-21 | 3 to 9 | NestJS, the layer folders, CI and `develop`; the domain layer without DDD terms; ids shared with the game client |
| Application layer and HTTP | 11-21 to 11-22 | 10 to 20 | Use cases, ports and aspects; register, log-in, progress, leaderboard and levels over HTTP; a layer review |
| Persistence and infrastructure | 11-22 | 21 to 25 | PostgreSQL through Prisma, JWT and hashing, the composition root, Swagger, the first admin |
| Errors, level formats and the README | 11-26 to 11-30 | 26 to 32 | One error shape, Fit's level format checked as the client reads it, the diagrams and design sections, the review of #15 |
| Test architecture | 12-01 to 12-03 | 33 to 41 | Testing APIs and Object Mothers for every behavior, one test app for the end-to-end tests, review fixes |
| Deploy and rate limit | 12-03 to 12-10 | 42 to 47 | Vercel, then Render with Neon; the log-in rate limit per client and two fixes to it |
| Tests and delivery docs | 12-10 to 12-11 | 48 to 56 | Behavior tests with one `when` each and a lint rule; this file's summary sections and the README's stack and tree; the team reflection; the reviews of #32, #34 and #35 |

## Usage log

Entries are numbered in order and never renumbered. Corrections are added as dated notes under the entry.

### 1. Documentation skeleton for the backend repository (2026-11-10, César Reyes)

- **Task:** The repository had an empty README and no `AI_USAGE.md`. Compare the README and AI-usage reports of two other groups' public repositories, which the professor had praised, and adapt their form (not their content) to HexaBlock.
- **Branch / PR:** `docs/readme-ai-usage-skeleton`
- **Tool:** Claude, claude.ai project with Claude Code (Sonnet 5.5, then Opus 5.5).
- **Prompt:** "Te estoy pasando los links a repositorios que el profesor le gustó el README y el reporte del uso de la IA, para poder imitarlo y modificar las reglas y esas cosas sobre lo que estamos haciendo en el proyecto." (English: "I'm sending you links to repositories whose README and AI-usage report the professor liked, so we can imitate them and adjust our rules to what we are doing in the project.")
- **Result:** A comparison table (theirs / ours / what to change), then this README skeleton following the sections of §6.1 plus a folder → layer table, environment variables, endpoints, documentation and team sections, and this file with a header, a methodology section and a Verification field per entry.
- **Verification:** Documentation only; no code or tests to run. The section list was checked against §6.1 of the assignment.
- **Team changes:** The member decided where each change goes: the backend gets the skeleton directly, and the game repository gets a pull request proposing the same format. The member asked not to copy the other groups' skills or harness, only how they report AI use.
- **Lessons or limitations:** The AI's proposals have to be checked against the real code and the assignment before they are accepted.

### 2. ODD method documented in the AI usage rules (2026-11-12, César Reyes)

- **Task:** Explain in this file how the team plans work with ODD, which is used locally and so is not visible in the repository.
- **Branch / PR:** `docs/odd-in-ai-usage` (its pull request)
- **Tool:** Claude (claude.ai project thread with Claude Code), Sonnet 5.5.
- **Prompt:** (paraphrase) "ODD is how we decide whether a task is small or large and, if large, write a task document first. We keep those documents local for now, but the professor should be able to see the method somewhere, in the AI usage declaration."
- **Result:** One new rule (rule 5) under "How we work with AI" that describes the small/large split, the task document with Specs, Tasks and Log, and that the documents stay local in `odd/` (now ignored by git).
- **Verification:** Documentation only; no code changed, so no tests were run. Added `odd/` to a new `.gitignore` so the local task documents are not committed.
- **Team changes:** On 2026-11-20 the member dropped ODD. Large tasks are now planned in Claude Code's plan mode and recorded in the pull request description, which keeps the plan visible in the repository instead of in local notes. Rule 5 was rewritten to match.
- **Lessons or limitations:** A second review by a session without the writer's context finds mistakes the writer misses.

### 3. Project setup: NestJS 12, layer folders, checks and CI (2026-11-12, César Reyes)

- **Task:** Phase 0. Turn the empty repository into a NestJS project that compiles in strict mode, with one folder per Clean Architecture layer and the hard rules of `AGENTS.md` enforced by automatic checks, before any domain code exists.
- **Branch / PR:** `chore/project-setup`, PR #4
- **Tool:** Claude Code (Opus 5.5).
- **Prompt:** "empecemos la fase 0, el setup del proyecto" (English: "let's start phase 0, the project setup").
- **Result:** NestJS 12.5 (ESM) with TypeScript 6.0.3; `src/domain`, `src/application`, `src/interface-adapters`, `src/infrastructure`; `GET /health` with one unit and one end-to-end test (Vitest + supertest); ESLint rules for no `any`, no `unknown`, no type assertions, typed returns, and no `new Date()`, `Date.now()` or `Math.random()` in domain and application; dependency-cruiser rules for the dependency rule; Prettier; commitlint with a husky hook; an 80% unit-test coverage threshold on `src/domain` and `src/application`; a GitHub Actions workflow running all of them; `AGENTS.md` (repository map and commands) and README (getting started, environment variables, tests) filled in. The AI found that NestJS 12 ships only ESM and that its official starter uses Vitest, so the member chose Vitest over the Jest first approved; TypeScript stays on 6.0 because `typescript-eslint` does not accept 7.
- **Verification:** Run locally: `format:check`, `lint`, `typecheck`, `depcruise`, `test:unit` (1 passed), `test:e2e` (1 passed) and `build` all green; the built app answered `{"status":"ok"}` on `/health`. Manual checks of the harness, not committed: a `@nestjs/common` import in `src/domain` failed `depcruise` and `lint`; `any` and `new Date()` in `src/domain` failed `lint`; the commit message `arreglos` was rejected by commitlint; a unit run that found no tests exited with code 1; an untested function in `src/domain` failed the coverage threshold. CI passed on PR #4 (all steps green).
- **Team changes:** The member chose Vitest instead of Jest, because NestJS 12 ships only ESM. PostgreSQL stays out of CI until the database is implemented. The member set the coverage threshold at 80%.
- **Lessons or limitations:** The AI's first plan was out of date: it proposed Jest and the latest TypeScript, and both had to be checked against the current versions before installing.

### 4. Domain layer: players, progress, levels and game variants (2026-11-12, César Reyes)

- **Task:** Phase 1. Build the backend's domain model in plain TypeScript, from the design the member worked out in a previous session: three main entities, the values they are made of and their rules, and the per-game strategies, with no dependency outside `src/domain`.
- **Branch / PR:** `feat/domain-layer` (stacked on `chore/project-setup`, PR #4)
- **Tool:** Claude Code (Opus 5.5).
- **Prompt:** "empecemos la fase 1, el dominio" (English: "let's start phase 1, the domain"). The member first approved a local ODD task document with the scope, the metrics per game and four open questions.
- **Result:** `src/domain/` with `shared` (`DomainError`, `GameId`, `PlayerId`, `LevelNumber`), `identity` (`Email`, `Username`, `Role`, `Player`), `progress` (`Mark`, `MetricSchema`, `Ranking`, `Stage`, `PersonalBest`, `IProgressModel` with `HighScoreProgressModel` and `LevelStarsProgressModel`, `Progress`), `levels` (`LevelDefinition`, `LevelCatalog`, `ILevelContentPolicy` with `NoLevelsPolicy` and a temporary `PendingLevelContentPolicy`) and `variants` (`GameVariant`, `GameCatalog`, Hexa Lines, Hexa Merge and Hexa Fit). Fit's metrics follow the game client (stars and time per level; no moves, since the client does not send them). The README got the domain model, its class diagram and the patterns table. ESLint now bans only `new Date()` with no arguments, so the domain can copy a date it was given.
- **Verification:** `format:check`, `lint`, `typecheck`, `depcruise` (38 modules, no violations), `test:cov` (81 tests passed, 98.9% line coverage of the domain), `test:e2e` and `build` all green. A search for `'hexa-` in `src/` only finds the three files under `src/domain/variants/`.
- **Team changes:** The member answered the four open questions of the task document. Hexa Sort stays out of the game catalog until the game client defines its progress model. Hexa Fit's overall result for the global leaderboard is its total stars, then the number of levels won. Until the level content format is agreed with the game client, Fit accepts content as sent, through the temporary `PendingLevelContentPolicy`. Within a Fit level, equal stars are broken by the shorter time. These answers hold for now; the team can change them when it reviews the pull request.
- **Lessons or limitations:** Not every AI suggestion has to be applied, because the design comes from the team; the member turned one down. Automatic rules can be too strict and need adjusting: the `new Date()` rule had to allow copying a date the domain was given. The AI did not coordinate with the other repository (the backend uses `hexa-lines`, the client `lines`), so the data shared by the backend, the client and the game engine has to be agreed by the team.

### 5. Domain layer described without Domain-Driven Design terms (2026-11-16, César Reyes)

- **Task:** The teacher said Domain-Driven Design is meant for large, distributed systems, so the project does not apply it. Review the domain layer and remove what was only there because of DDD.
- **Branch / PR:** `feat/domain-layer`
- **Tool:** Claude Code.
- **Prompt:** "no va DDD [...] quiero que vuelvas a diseñar eso del backend, nada más el de la capa de dominio" (English: "no DDD [...] I want you to redesign the backend, only the domain layer").
- **Result:** No class changed: `Player`, `Progress` and `LevelCatalog` are Clean Architecture entities with their rules inside, which does not depend on DDD. The comments and the README no longer call them aggregates or aggregate roots, and the class diagram dropped those stereotypes. Value objects stay, because the assignment asks for them.
- **Verification:** `format:check`, `lint`, `typecheck`, `depcruise` and `test:unit` green after the change.
- **Team changes:** The change came from the teacher, who recommended not using Domain-Driven Design for this project because it is not a large system spread across several services. The member asked for it to be dropped from the domain layer.
- **Lessons or limitations:** The AI checked the game client's open work (game PR #11): the client uses the game ids `lines`, `merge` and `fit` and text level ids, while this domain uses `hexa-lines`, `hexa-merge`, `hexa-fit` and level numbers. The team still has to agree on one data contract; nothing was changed for it here.
- **Correction (2026-11-20):** The result above says value objects stay because the assignment asks for them. That was wrong: the assignment never mentions value objects. The member asked to drop every Domain-Driven Design term, so the code comments no longer say "value object" or "domain service", and the class diagram no longer marks classes as value objects. No class or behavior changed.

### 6. Game and level ids aligned with the game client, and Hexa Sort registered (2026-11-21, César Reyes)

- **Task:** Make the backend name games and levels the way the game client already does, without changing the game repository, and register the fourth game.
- **Branch / PR:** `refactor/game-and-level-ids`
- **Tool:** Claude Code (Opus 5.5).
- **Prompt:** (paraphrase) "Follow the order of my decisions: first the ids and Sort registered, with their tests."
- **Result:** The game ids are now the client's: `lines`, `merge`, `fit` and `sort`, and the variant folders lost their `hexa-` prefix (`variants/fit/` and similar). `LevelNumber` became `LevelOrder` (a whole number from 1 that sorts levels), and a new `LevelId` holds the level id as text, like the client's `LevelId`. A level stage, a personal best and a level are now identified by `LevelId`; the catalog keeps ids unique and orders without gaps. Hexa Sort is registered with a new `CompletedLevelsProgressModel` (the assignment gives Sort "levels" progress with no stars): each level is reported as `{ completed: 1 }`, and the overall mark counts the completed levels. Its level content uses `PendingLevelContentPolicy`. A test pins the four ids to the client's.
- **Verification:** `format:check`, `lint`, `typecheck`, `depcruise` (41 modules, no violations), `test:cov` (97 tests passed, 99% line coverage), `test:e2e` and `build` all green.
- **Team changes:** The member chose the client's ids over the backend's, because neutral names still fit if a game ever uses another board shape. The member chose a text level id plus a numeric order, so the client's `LevelId` fits without changing the game, and chose "completed levels only" for Sort, with no per-level tie-break until the game defines Sort. The member approved every new name.
- **Lessons or limitations:** The backend and the game client are different architectures on different machines, but they should still use the same names for the same things (game ids, level ids), so both sides read the same way; the AI had picked its own ids without checking the client. When a rule is missing, as with Hexa Sort (the assignment only says "levels" and the game does not define it yet), it is better to build the smallest case and ask than to invent stars or a tie-break. Names that come out of another change (`LevelOrderGapError`, error codes) also need review: the AI created them without asking and only reported them afterwards.

### 7. `develop` branch and CI on `develop` (2026-11-21, César Reyes)

- **Task:** Add a `develop` branch so the team can join and test several features together without waiting for a review of each one, while `main` still only changes through reviewed pull requests.
- **Branch / PR:** `chore/develop-branch`, merged into `develop`
- **Tool:** Claude Code (Opus 5.5).
- **Prompt:** (paraphrase) "Every new feature is merged into `develop`; `main` gets a pull request, so it stays protected; and the tests run on `develop` and on `main`."
- **Result:** A `develop` branch made from `main`. The CI workflow now also runs on every push to `develop`. Rule 2 above and a new "Branches" section in `AGENTS.md` describe the flow: a branch per feature, pushed and merged into `develop`; `main` only through reviewed pull requests from `develop`.
- **Verification:** The AI checked GitHub's API: branch protection and rulesets answer "Upgrade to GitHub Pro or make this repository public" (HTTP 403), so `main` cannot be protected by GitHub on this plan; the flow is kept as a team rule. `format:check` passed locally; the workflow change is checked by the CI run of the push to `develop`.
- **Team changes:** The member chose this flow and asked to write it into `AGENTS.md`. Real branch protection would need a public repository or a paid plan; that is still a team decision.
- **Lessons or limitations:** Check what the tool allows before taking a rule for granted: the plan was to protect `main` on GitHub, but the Free plan does not allow it on a private repository. The AI can go further than asked: it wrote "no direct commits to `develop` or `main`" when the member only wanted to protect `main`, so every rule the AI writes has to be read. A new branch flow also needs its CI: checks did not run on `develop` until it was added to `ci.yml`.

### 8. Open metrics and optional time in Hexa Fit (2026-11-21, César Reyes)

- **Task:** Let each game declare its own metrics, so a new metric does not touch shared code, and accept Hexa Fit level marks without time, because the game client does not keep the time of a level yet.
- **Branch / PR:** `refactor/open-metrics`, merged into `develop`
- **Tool:** Claude Code (Opus 5.5).
- **Prompt:** (paraphrase) "Continue with block 2: open metrics and `elapsedMs` optional in Fit."
- **Result:** The closed `Metric` list became `MetricName`, a validated camelCase name. `Mark`, `MetricSchema` and `Ranking` work with any declared name, and the progress models name the metrics they need (`stars`, `levels`) in their own files. A `MetricSchema` rule can be `optional`; a schema needs at least one required metric. In a ranking, when only one of two marks has a criterion's metric, that mark ranks first; when neither has it, the criterion is skipped. Fit's `elapsedMs` is optional. The assignment does not ask to store the time: it uses it to compute stars (§1.2), and §5.1 asks to keep completed levels, stars and scores.
- **Verification:** `format:check`, `lint`, `typecheck`, `depcruise` (41 modules, no violations), `test:cov` (116 tests passed, 99% line coverage), `test:e2e` and `build` all green.
- **Team changes:** The member decided that, with equal stars in a Fit level, a mark with time beats a mark without time. The member approved the names `MetricName` and `optional`.
- **Lessons or limitations:** Making the design more open has a cost: with open metric names, a typo is no longer caught by the compiler, only by the tests. The second review found two rules the AI added without asking (metric names in camelCase of at most 32 characters, and at least one required metric); the member then approved both. The edge cases of a rule should be thought through before approving it: with the tie-break chosen, a mark without time never replaces a mark with time and the same stars.

### 9. Levels without a catalog class, and no Memento label (2026-11-21, César Reyes)

- **Task:** Drop `LevelCatalog`, so a level is stored on its own, and stop calling the snapshots "Memento".
- **Branch / PR:** `refactor/remove-level-catalog`, merged into `develop`
- **Tool:** Claude Code (Opus 5.5).
- **Prompt:** (paraphrase) "Block 3: remove `LevelCatalog` and the word Memento from the comments."
- **Result:** `LevelCatalog`, its gap error and its tests are gone. `LevelDefinition` stands alone: it now carries its `GameId`, rebuilds itself with `restore(snapshot, policy)`, and still keeps its title, difficulty, revision, id and order rules. The two rules that need every level of a game (orders 1, 2, 3… without gaps, and the next revision) leave the domain: no code enforces them until the level use case of the application layer does, by asking its repository port for the next revision. `toSnapshot()` and `restore()` stay, but the comments and the README no longer call them Memento, and the patterns table no longer lists it.
- **Verification:** `format:check`, `lint`, `typecheck`, `depcruise` (40 modules, no violations), `test:cov` (115 tests passed, 99.7% line coverage), `test:e2e` and `build` all green.
- **Team changes:** The member chose a standalone level plus a repository over a catalog class, kept the rule that a level cannot change its order, and asked to delete the gap error until the use case needs one.
- **Lessons or limitations:** Removing a class does not remove its rules: orders without gaps and the next revision had to move somewhere, and until the application layer took them no code enforced them, so the gap was written down in the README and here. After deleting a class, every reference to it has to be searched: the reviewer found a comment that still named the level catalog. Code left without a caller (`isNextAfter`, `wasChangedAfter`) is a decision for the member, not for the AI: it was kept because the next phase uses it.

### 10. Application layer: use cases, ports and two aspects (2026-11-21, César Reyes)

- **Task:** Phase 2. Build the application layer from the design the member worked out in a design session: the use cases the assignment asks for (§5.2), the ports they need, and the aspects of §3.5, tested with in-memory fakes, with no HTTP and no database.
- **Branch / PR:** `feat/application-layer`, merged into `develop`
- **Tool:** Claude Code (Opus 5.5).
- **Prompt:** (paraphrase) "Approve the names, save the note and start." The member first proposed the use cases and ports in the design session; the AI compared them with the assignment and the class notes.
- **Result:** Seven generic use cases (`RegisterPlayer`, `Login`, `SyncProgress`, `GetProgress`, `GetLeaderboard`, `ListLevels`, `UpsertLevel`), each an `IUseCase<TInput, TOutput>` that finds the game through `GameCatalog`. Nine ports (`IPlayerRepository`, `IProgressRepository`, `ILevelRepository` with `nextRevision`, `ILeaderboardReader`, `IPasswordHasher`, `ITokenService`, `IClock`, `IIdGenerator`, `ILogger`). Two aspects with the Decorator pattern: `LoggingUseCaseDecorator` and `AuthorizationUseCaseDecorator<TInput extends IActorRequest, TOutput>`, plus `Actor` and the application errors. `UpsertLevel` now enforces orders without gaps and the next revision. Fakes in `test/fakes`, including a test game that is none of the real ones. README: use cases, ports, the Decorator pattern and the AOP section.
- **Verification:** `format:check`, `lint`, `typecheck`, `depcruise` (66 modules, no violations), `test:cov` (154 tests passed, 99.5% line coverage of domain and application), `test:e2e` and `build` all green. No file in `src/application` imports `@nestjs` or reads the clock.
- **Team changes:** The member decided: syncing and saving progress are one use case; a finished level's best result is what is kept, not a match left halfway (to discuss with the team); two aspects (logging and authorization) and no cache, because there is no measured performance problem; authorization is decided in the application layer and the interface adapters only build the `Actor`; passwords of 8 characters or more; on a leaderboard tie, whoever achieved the mark first goes first; unpublished levels are listed so the client hides them; no use case to list games for now; expected refusals are logged as warnings, not errors; login checks a decoy hash when the email is unknown, so its timing does not reveal which emails exist; an admin can also do what a player does; limits on the leaderboard size and on the marks per sync are left to the interface adapters. The member approved every name.
- **Lessons or limitations:** Reading the assignment before listing use cases matters: the first proposal missed register, login, the leaderboard and updating levels, which §5.2 asks for. The AI again added names and small rules without asking (`WeakPasswordError`, `InvalidInputError`, a minimum leaderboard limit, a changed leaderboard port), and reported them afterwards, so they still need review. The second review found real defects that the tests did not show: a failing logger could turn a successful use case into an error, and an unknown email made login answer faster than a wrong password. Some rules cannot be kept by the use case alone (two admins or two registrations at once), so the ports now state what their implementations must guarantee.

### 11. Pull request size guideline (2026-11-21, César Reyes)

- **Task:** Keep the `develop → main` pull request small enough to review: define how a change is measured, how big a branch and the pending total for `main` should be, and how an agent estimates the size of a task before starting it.
- **Branch / PR:** `docs/pr-size-rule`
- **Tool:** Claude Code (Opus 5.5).
- **Prompt:** (paraphrase) "Recommend a defined pull request size, how we measure it and how our agents predict it, so the pull requests from `develop` to `main` do not get too big."
- **Result:** A "Pull request size" section in `AGENTS.md`: size counts changed lines in production code and config, leaving out tests, the lockfile, generated files and Markdown; a branch is S ≤ 100, M ≤ 250, L ≤ 400; the pending total for `main` should stay under about 1000; every plan carries a size estimate, and the agent recommends the `develop → main` pull request when the estimate would push the total past it. One line in "Branches" points to it. The 100–400 figures come from industry studies of code review, not from the course.
- **Verification:** `format:check` green (it does not cover Markdown). The measuring command on `main...develop` reports 1334 changed lines of code and 1507 of tests, so the guideline already recommends the `develop → main` pull request.
- **Team changes:** The member found 400 lines too small for the pending total for `main`, since that pull request gathers several branches, and chose about 1000 there while keeping 400 per branch. The member chose to leave tests out of the count, to keep the rule only in `AGENTS.md` (no script and no CI check), and to make it a recommendation, not a hard limit, because the team wants to evaluate it and it may change over the life of the repository. The member also chose to apply it after phase 2 and approved the branch name.
- **Lessons or limitations:** One number does not fit both levels: a limit that suits a single branch is too tight for the pull request to `main`. Measuring the real history before choosing the numbers helped: two small refactors already added 425 lines, and after phase 2 the pending total was 1334, so the guideline recommended a pull request to `main` on the day it was written. The 100–400 figures come from industry studies, not from the course, so the team still has to check them against its own pull requests. Without a script or a CI check, the rule only works if the agent and the member remember to measure.
- **Note (2026-11-21, branch `docs/pr-size-steps`):** The member pointed out that nobody should have to remember to measure. The section now lists three steps the agent does at the start of every task without being asked (run the size commands, estimate, propose the branches, splitting past ~400 and opening the `develop → main` pull request first past ~1000), and the agent measures again when the task is done. This still covers only work done by an agent; a `pre-push` hook was proposed for work done without one and is not decided.

### 12. Integration branch while a pull request to `main` is open (2026-11-21, César Reyes)

- **Task:** Keep working on phase 3 while PR #6 (`develop → main`) waits for review, without adding commits to that pull request.
- **Branch / PR:** `docs/integration-branch`, merged into `feat/interface-adapters`
- **Tool:** Claude Code (Opus 5.5).
- **Prompt:** (paraphrase) "We won't wait for the pull request: we work in a main branch for this phase, with sub-branches merged into it, and merge it into `develop` once the pull request is accepted."
- **Result:** One bullet in the "Branches" section of `AGENTS.md`: while a `develop → main` pull request is open, new work may go to an integration branch from `develop`; short branches start from it and merge back into it, and it merges into `develop` once that pull request is accepted. The AI pointed out why: PR #6's head is `develop`, so any merge into `develop` would grow the pull request under review.
- **Verification:** Documentation only; no code changed. `git diff` shows one added line in `AGENTS.md`.
- **Team changes:** The member chose to keep working instead of waiting for the review, in one integration branch for the phase with short branches merged into it, and asked for an English, meaningful name; the member chose `feat/interface-adapters` over `feat/phase-3`, the short wording of the rule, and the branch name `docs/integration-branch`. The member will tell the team, since the flow is a team rule.
- **Lessons or limitations:** The branch rule written in entry 7 only covered one case, a branch per feature merged into `develop`, and did not foresee a pull request under review whose head is `develop`. The integration branch has a cost: the team cannot test this work together on `develop` until the pull request is accepted, and changes asked in that review have to be merged from `develop` into the integration branch.

### 13. HTTP errors and the request actor (2026-11-21, César Reyes)

- **Task:** Phase 3, first part. Turn the errors of the domain and the application into HTTP responses, and build the `Actor` of each request from its token, before any real controller exists.
- **Branch / PR:** `feat/http-errors-and-actor`, merged into `feat/interface-adapters`
- **Tool:** Claude Code (Opus 5.5).
- **Prompt:** (paraphrase) "Go on with the first branch: the actor from the token and the error kind mapping."
- **Result:** `src/interface-adapters/http/` with `ERROR_STATUS` (validation 400, unauthenticated 401, forbidden 403, not-found 404, conflict 409, unsupported 422), `ErrorResponseFilter` (answers `{ code, message }`), `ActorGuard` (no header: anonymous; a header that is not `Bearer <token>` or a token that does not verify: 401) and the `@RequestActor()` parameter decorator. The filter is registered in `app.module.ts`; the guard waits for phase 4, when `ITokenService` and `IClock` have real implementations.
- **Verification:** `format:check`, `lint`, `typecheck`, `depcruise` (70 modules, no violations), `test:cov` (171 tests passed), `test:e2e` (5 passed, 4 of them over HTTP with a test-only controller) and `build` all green. Size: estimated ~100 lines of code, real 106; tests 301.
- **Team changes:** The member chose the status table (`unsupported` answers 422, so it is told apart from `validation`), the error body `{ code, message }`, a guard plus a parameter decorator over a class that each controller calls, a 401 for an `Authorization` header that is not `Bearer <token>`, the `/api/v1/games/:gameId/...` routes, the caps of phase 3 (leaderboard `limit` 20 by default and 100 at most, 100 marks per sync) and the folder `http/`, and approved every name. The member accepted three things the AI added without asking: the decorator fails with 500 when the guard did not run, a test-only `ProbeController`, and that this layer is tested but outside the coverage threshold.
- **Lessons or limitations:** The token port did not say which error `verify` throws, so the adapter turns any of its errors into 401; that would also hide a bug in the real token service. The coverage threshold only measures `src/domain` and `src/application`, so the interface adapters depend on their own tests being written. A part that needs real implementations, like the guard, can be written and tested with fakes before phase 4 wires it.

### 14. Register and login over HTTP (2026-11-21, César Reyes)

- **Task:** Phase 3, second part. Expose `RegisterPlayer` and `Login` as REST endpoints, checking the shape of the JSON body before the use case runs.
- **Branch / PR:** `feat/auth-endpoints`, merged into `feat/interface-adapters`
- **Tool:** Claude Code (Opus 5.5).
- **Prompt:** (paraphrase) "Go on with the identity branch."
- **Result:** `AuthController` with `POST /api/v1/auth/register` (201) and `POST /api/v1/auth/login` (200), both answering the session view. `API_V1` holds the route prefix. `objectBody()` and `textField()` in `http/json-body.ts` check only the shape of a body and throw `InvalidInputError` (400); the values are still checked by the domain and the use cases. `toRegisterPlayerInput()` and `toLoginInput()` turn a body into a use case input. The use cases reach the controller through the injection tokens `REGISTER_PLAYER` and `LOGIN`; the controller is not registered in `app.module.ts` until phase 4 provides the real ports. No new dependency: the member chose hand-written checks over class-validator.
- **Verification:** `format:check`, `lint`, `typecheck`, `depcruise` (75 modules, no violations), `test:cov` (189 tests passed), `test:e2e` (12 passed; the auth tests run the real use cases over in-memory ports) and `build` all green. Size: estimated ~140 lines of code, real 88; tests 307.
- **Team changes:** The member chose hand-written shape checks over class-validator, so no dependency was added; `/api/v1/auth/register` and `/api/v1/auth/login` over REST resources such as `/players` and `/sessions`; and the prefix as a constant in each controller over a global prefix, so the end-to-end tests hit the real routes. The member approved every name and accepted three the AI picked without asking (`isJsonArray`, the private fields `registerPlayer` and `logIn`, and the test constant `ANA`).
- **Lessons or limitations:** The estimate was too high (~140 lines, real 88), because the domain and the use cases already check the values and the adapter only checks the shape. Hand-written checks need care with types: `Array.isArray` does not narrow readonly arrays away, so a small type guard was needed. Without class-validator, Swagger in phase 4 will need the request shapes described on their own.

### 15. Progress over HTTP (2026-11-21, César Reyes)

- **Task:** Phase 3, third part. Expose `GetProgress` and `SyncProgress` as REST endpoints, with the cap on marks per sync.
- **Branch / PR:** `feat/progress-endpoints`, merged into `feat/interface-adapters`
- **Tool:** Claude Code (Opus 5.5).
- **Prompt:** (paraphrase) "Go on with the progress branch."
- **Result:** `ProgressController` with `GET /api/v1/games/:gameId/progress` and `POST /api/v1/games/:gameId/progress/sync`, both 200 (a sync merges into the saved progress and creates nothing). `toSyncProgressInput()` reads `{ marks: [{ levelId?, metrics }] }`, refuses more than `MAX_MARKS_PER_SYNC` (100) marks, and its messages say where a problem is (`"marks[1].metrics.score" must be a number`). `json-body.ts` gained `arrayField()`, `nullableTextField()` and `numberField()`, and every helper takes an optional label for its message. Tokens `GET_PROGRESS` and `SYNC_PROGRESS`; the controller is not registered until phase 4.
- **Verification:** `format:check`, `lint`, `typecheck`, `depcruise` (78 modules, no violations), `test:cov` (213 tests passed), `test:e2e` (18 passed; the progress tests run the real use cases and games inside the authorization aspect over in-memory ports) and `build` all green. Size: estimated ~125 lines of code, real 136; tests 374.
- **Team changes:** The member chose the routes `/progress` and `/progress/sync` over `/progress/me`, a missing `levelId` meaning the whole game (`null`) so Lines and Merge can leave it out, and an empty sync answering 200 with the saved progress, since the use case already allows it and refusing it would be a new rule. The member approved every name and accepted the additions the AI made without asking (the `label` parameter on the approved body helpers, the private fields `getProgress` and `syncProgress`, and the test names `TOKEN`, `ACTOR` and `sync`).
- **Lessons or limitations:** The shape checks and the value checks are split on purpose: the adapter says whether `score` is a number, the domain says whether it is a whole number from 0, so a mark like `1.5` still answers 400 but with the domain's code (`INVALID_MARK`). The authorization aspect, not the controller, answers 401 without a session, so the end-to-end test had to wrap the use cases in it to prove that. A helper that was approved one branch earlier had to change in the next one, which a design up front for the whole layer could have avoided.

### 16. Leaderboard over HTTP (2026-11-21, César Reyes)

- **Task:** Phase 3, fourth part. Expose `GetLeaderboard`, overall and per level, with the default and the cap of `limit`.
- **Branch / PR:** `feat/leaderboard-endpoints`, merged into `feat/interface-adapters`
- **Tool:** Claude Code (Opus 5.5).
- **Prompt:** (paraphrase) "Go on with the leaderboard."
- **Result:** `LeaderboardController` with `GET /api/v1/games/:gameId/leaderboard` and `GET /api/v1/games/:gameId/levels/:levelId/leaderboard`, both public. `toGetLeaderboardInput()` reads `?limit=`: missing means `DEFAULT_LEADERBOARD_LIMIT` (20), more than `MAX_LEADERBOARD_LIMIT` (100) or anything but whole digits answers 400; zero is left to the use case, which already refuses it. Token `GET_LEADERBOARD`; the controller is not registered until phase 4.
- **Verification:** `format:check`, `lint`, `typecheck`, `depcruise` (81 modules, no violations), `test:cov` (224 tests passed), `test:e2e` (26 passed; the leaderboard tests run the real use case and games over 30 fake Lines players) and `build` all green. The checks ran in one command instead of the `verifier` agent, to spend less of the plan. Size: estimated ~75 lines of code, real 72; tests 195.
- **Team changes:** The member chose one route for the overall leaderboard and one per level over a single route with `?levelId=`, and approved every name; the AI picked `WHOLE_NUMBER`, `toLimit`, the private field `getLeaderboard` and the test helper `linesBest` without asking.
- **Lessons or limitations:** A query value can arrive as a list (`?limit=5&limit=6`), so the adapter types it as text or a list and refuses the list. Lint caught that the end-to-end test read the untyped response body; the assertions now go through `toHaveProperty`. A game without levels answers 422 on the per-level route, which is the `unsupported` code chosen in entry 13.

### 17. Levels over HTTP (2026-11-21, César Reyes)

- **Task:** Phase 3, fifth part. Expose `ListLevels` and `UpsertLevel` as REST endpoints.
- **Branch / PR:** `feat/levels-endpoints`, merged into `feat/interface-adapters`
- **Tool:** Claude Code (Opus 5.5).
- **Prompt:** (paraphrase) "Go on with levels."
- **Result:** `LevelsController` with `GET /api/v1/games/:gameId/levels?sinceRevision=` (public; missing means 0, every level) and `PUT /api/v1/games/:gameId/levels/:levelId` (admins, decided by the authorization aspect; 200 whether the level was created or changed). `toUpsertLevelInput()` reads `{ order, title, difficulty, published, content }`, takes the level id from the URL and ignores one in the body. The query check moved to `http/query.ts` as `wholeNumberQuery()`, now shared with the leaderboard, and `json-body.ts` gained `booleanField()`. Tokens `LIST_LEVELS` and `UPSERT_LEVEL`; the controller is not registered until phase 4.
- **Verification:** `format:check`, `lint`, `typecheck`, `depcruise` (85 modules, no violations), `test:cov` (243 tests passed), `test:e2e` (32 passed; an admin, a player and an anonymous caller over the real use cases and games) and `build` all green. Size: estimated ~110 lines of code, real 131; tests 296.
- **Team changes:** The member chose `PUT` with the level id in the URL over `POST` with the id in the body, because sending the same level twice leaves it the same, and a missing `sinceRevision` meaning 0. The member approved every name and accepted what the AI decided without asking: a `levelId` in the body is ignored, the leaderboard parameter became `rawLimit`, and the private fields and test names.
- **Lessons or limitations:** The estimate was low (~110, real 131) because moving the query check out of the leaderboard also changed that file. Sharing a helper as soon as a second caller needs it kept one rule for "a whole number in the URL" instead of two copies. Hexa Fit and Hexa Sort still accept any level content (`PendingLevelContentPolicy`), so the endpoint only checks that `content` is an object until the content format is agreed with the game client.

### 18. API examples checked by a test (2026-11-21, César Reyes)

- **Task:** Phase 3, last part. Write the API contract as JSON examples the game team can read, and make a test fail when the API stops answering what they say.
- **Branch / PR:** `docs/api-examples`, merged into `feat/interface-adapters`
- **Tool:** Claude Code (Opus 5.5).
- **Prompt:** (paraphrase) "Go on with the JSON examples of the contract."
- **Result:** `docs/api-examples/` with 14 files, each `{ title, request, response }`: the 8 endpoints on their happy path and one error per kind (400, 401, 403, 404, 409, 422), all answering `{ code, message }`. `test/e2e/api-examples.e2e-spec.ts` wires every controller to the real use cases and games over in-memory ports, runs the examples in file order on the same app, and compares the exact status and body; it also fails when the folder holds a file it does not import. `tsconfig.json` got `resolveJsonModule`, so the test imports each file with its exact type.
- **Verification:** `format:check`, `lint`, `typecheck`, `depcruise` (85 modules, no violations), `test:cov` (243 tests passed), `test:e2e` (47 passed, 15 of them from the examples) and `build` all green; `dist/` does not include `docs/`. The AI changed one example's status from 404 to 400 and the test failed on that file, then restored it. Size: estimated ~300 lines, real 234 (233 of JSON and 1 of `tsconfig.json`); test 232.
- **Team changes:** The member chose `docs/api-examples/` over `test/contract/`, so the game team finds the examples with the documentation even though they count toward the pull request size; happy paths plus one error per kind over happy paths only; and importing the files with one line of `tsconfig.json` over reading them as `unknown`, so rule 5 holds in tests too. The member approved every name and accepted what the AI wrote without asking: the titles, the empty Fit level content, and the names inside the test.
- **Lessons or limitations:** `JSON.parse` returns `any`, so reading a JSON file from disk clashes with rule 5; importing it lets TypeScript infer its type, at the cost of one import per file. The tokens and ids come from fakes and the leaderboard rows are seeded, because the in-memory leaderboard does not read synced progress; each title says so, and phase 4 has to keep the examples true with the real JWT and database. A test that passes on the first run proves little until it is seen failing.

### 19. Phase 3 layer review before the pull request (2026-11-21, César Reyes)

- **Task:** Check the whole of phase 3 against the architecture rules before it goes to `develop`, and publish its branches.
- **Branch / PR:** `docs/ai-usage-phase-3-review`, merged into `feat/interface-adapters`
- **Tool:** Claude Code (Opus 5.5), with the `extensibility-reviewer` agent.
- **Prompt:** (paraphrase) "Run the layer review, push the branches and update my handoff note."
- **Result:** The reviewer read `git diff develop...feat/interface-adapters` and found nothing blocking: the adapters import only the application, the domain and Nest; no code branches on `gameId`; controllers reach use cases only through `IUseCase` and injection tokens; no `any`, `unknown` or casts; time comes through `IClock`; a new game needs no change in the adapters. Its two minor notes were already known or not a problem: the controllers, `ActorGuard` and the tokens are not wired in `app.module.ts` yet (phase 4), and `ERROR_STATUS` covers the domain kinds because `ApplicationErrorKind` includes them. The integration branch and its seven short branches were pushed to GitHub.
- **Verification:** The reviewer did not run the checks; they had run green before every merge into the integration branch (last run: 243 unit and 47 end-to-end tests). CI does not run on these branches, only on `develop`, `main` and pull requests. Size of the integration branch against `develop`: 733 lines of code and 1703 of tests.
- **Team changes:** The member asked for the review, the push and the handoff note together at the end of the phase, and kept the merge into `develop` waiting for PR #6.
- **Lessons or limitations:** A read-only reviewer that does not run the checks can raise doubts that a typecheck would settle, so its report has to be read together with the last real check run. Branches pushed outside `develop` and `main` get no CI, so the local checks are the only proof until the pull request.

### 20. Subagent models and effort (2026-11-22, César Reyes)

- **Task:** Run Claude Code's `/doctor` health check and act on its finding that both subagents used the same model.
- **Branch / PR:** `chore/subagent-models`, merged into `feat/interface-adapters`
- **Tool:** Claude Code (Opus 5.5).
- **Prompt:** (paraphrase) "Keep the extensibility-reviewer on the latest Sonnet at high effort; move the other one to the latest Haiku at high effort."
- **Result:** `.claude/agents/extensibility-reviewer.md` keeps `model: sonnet` and gets `effort: high`; `.claude/agents/verifier.md` changes from `model: sonnet` to `model: haiku` and gets `effort: high`. The aliases always point to the newest model of each family (today Sonnet 5.5 and Haiku 5.5).
- **Verification:** `git diff .claude/agents` shows the three frontmatter lines. Neither agent has been run with the new settings yet.
- **Team changes:** The member kept the reviewer on Sonnet because it reasons about the layer rules, and accepted Haiku for the verifier because it only runs the checks and reports. The member turned down the rest of the `/doctor` cleanup: the duplicate skill backup and the unused connectors were left as they are.
- **Lessons or limitations:** The verifier reports command output, so a cheaper model fits it; the reviewer judges design, so it stays on the stronger model. A first run on Haiku ran the seven checks, and its numbers matched the logs on disk: 85 modules with no violations, 243 unit and 47 end-to-end tests passed, 98.95% statement coverage. It took about 52 seconds and 18k tokens.

### 21. PostgreSQL persistence with Prisma (2026-11-22, César Reyes)

- **Task:** Store players, progress and levels in PostgreSQL behind the four persistence ports.
- **Branch / PR:** `feat/postgres-persistence`, merged into `feat/infrastructure` (integration branch of phase 4, from `feat/interface-adapters`)
- **Tool:** Claude Code (Opus 5.5).
- **Prompt:** (paraphrase) "Start phase 4: measure, propose the branches, and ask before each dependency and each name."
- **Result:** Prisma 7.10.1 with the `pg` driver adapter; schema and first migration for `players`, `personal_bests` and `levels`, with the unique keys the ports ask for (email, username, `(gameId, levelId)`, `(gameId, order)`, `(gameId, revision)`). Metrics and level content are JSONB, because each game declares its own. Repositories in `src/infrastructure/persistence/`; JSON read back is checked into the domain types without casts. A second registration that loses the race gets `EMAIL_ALREADY_REGISTERED` or `USERNAME_TAKEN`. `docker-compose.yml`, `npm run db:migrate`, `npm run test:db` and a PostgreSQL service in CI.
- **Verification:** Format, lint, typecheck, depcruise, unit tests (coverage 99%), e2e tests and build passed locally. The `test:db` suite did **not** run: the machine has no Docker or PostgreSQL, and CI does not run on these branches. Size: 434 lines of code (estimate ~390), 444 of tests.
- **Team changes:** The member chose Prisma over Kysely, Docker Compose over testcontainers or a local install, and the layout of `AGENTS.md` (repositories in `src/infrastructure/`) over the design draft that put them with the interface adapters. The member approved the two Prisma install scripts that npm blocked.
- **Lessons or limitations:** Prisma 7 needs a separate driver adapter and no longer reads `.env` by itself, so the scripts load it with `node --env-file-if-exists`. The generated client has internal import cycles, so dependency-cruiser checks imports into it but does not follow them. `npm audit` reports 3 high alerts in `effect`, which comes with the Prisma CLI and does not handle user data. Two syncs of the same player at once could lose an improvement (the last save won); entry 25 fixes it.
- **Note (2026-11-26):** The repositories moved to `src/interface-adapters/persistence/`; see entry 26.

### 22. JWT, password hashing, clock, ids and logger (2026-11-22, César Reyes)

- **Task:** Real implementations of `ITokenService`, `IPasswordHasher`, `IClock`, `IIdGenerator` and `ILogger`.
- **Branch / PR:** `feat/jwt-and-hashing`, merged into `feat/infrastructure`
- **Tool:** Claude Code (Opus 5.5).
- **Prompt:** (paraphrase) "Do everything that needs no design decision from me; ask about the rest."
- **Result:** `JwtTokenService` signs HS256 tokens with the player id and role, valid 7 days, using the time the caller gives; `verify` throws a plain `Error` that `ActorGuard` turns into 401, and the secret must have at least 32 characters. `BcryptPasswordHasher` uses bcryptjs at cost 12. `SystemClock`, `UuidIdGenerator` (Node's `crypto`) and `JsonLineLogger` (one JSON line per entry) need no library.
- **Verification:** 23 unit tests for these adapters (expired token, other secret, missing role or id, anonymous actor); every check passed locally. Size: 139 lines of code (estimate ~110), 214 of tests.
- **Team changes:** The member set the session length to 7 days (no refresh token) and picked bcryptjs over native bcrypt and scrypt. The member first picked `jose`, then switched to `@nestjs/jwt` once it was clear that `jose` is async only and would change the `ITokenService` port.
- **Lessons or limitations:** A library choice can force a port change; it has to be checked before installing, not after. bcrypt reads only the first 72 bytes of a password.

### 23. Composition root (2026-11-22, César Reyes)

- **Task:** Wire the four controllers to the real adapters and start the API from the environment.
- **Branch / PR:** `feat/app-wiring`, merged into `feat/infrastructure`
- **Tool:** Claude Code (Opus 5.5).
- **Prompt:** (paraphrase) as in entry 22.
- **Result:** `AppModule.register(config)` builds each adapter once, wraps every use case in the logging aspect, and also in the authorization aspect when it needs a session (`PLAYER` for progress, `ADMIN` for saving a level), and registers `ActorGuard` as `APP_GUARD` with `useFactory`. `main.ts` loads `.env` when it exists and stops at start when `DATABASE_URL` or `JWT_SECRET` is missing.
- **Verification:** A new e2e suite starts the real module without a database (401, 403, 404 and 400 answers), and `test/db/app.db-spec.ts` replays the success examples of `docs/api-examples/` over PostgreSQL, JWT and bcrypt (not run yet, as in entry 21). A manual start of the built API answered `/health` and a 401 without a token. Size: 174 lines of code (estimate ~130), 297 of tests.
- **Team changes:** The member accepted the config as a parameter of the module, so tests start the real wiring without environment variables. No endpoint creates an admin; the member chose a seed script, still to build.
- **Lessons or limitations:** Prisma connects on the first query, so the wiring can be tested without a database as long as the request is refused before a repository runs. An unexpected error, such as a database that does not answer, still gets Nest's default 500 body instead of `{ code, message }`.
- **Note (2026-11-26):** Every error answers `{ code, message }` now; see entry 27.

### 24. Swagger page from a hand-written OpenAPI document (2026-11-22, César Reyes)

- **Task:** Publish the API description, although the request bodies have no DTO classes.
- **Branch / PR:** `feat/swagger-docs`, merged into `feat/infrastructure`
- **Tool:** Claude Code (Opus 5.5).
- **Prompt:** (paraphrase) "Use the option you recommend; DTOs stay as a future improvement."
- **Result:** `@nestjs/swagger` 12.1.2 serves `src/infrastructure/docs/openapi.document.ts` at `/api/docs` (JSON at `/api/docs-json`). Limits come from the constants of the adapters, so they cannot drift. The README lists every endpoint. The install script of `@scarf/scarf` (install analytics) is denied.
- **Verification:** An e2e test compares the documented paths with the routes Swagger scans from the controllers, and loads both pages; every check passed locally. Size: 297 lines of code (estimate ~120), 72 of tests.
- **Team changes:** The member chose the hand-written document over decorators on the controllers, so phase 3 stays untouched, and left request and response DTOs as a future improvement that would only change the interface adapters and this file.
- **Lessons or limitations:** The estimate missed by more than double: a full description of the bodies is long. A hand-written document can fall behind the bodies; the test catches missing or renamed routes but not a changed field.

### 25. Level conflicts, syncs at the same time, and the first admin (2026-11-22, César Reyes)

- **Task:** Close the three open points of phase 4: a level saved twice at once answered 500, two syncs of one player at once could lose an improvement, and no admin could be created.
- **Branch / PR:** `fix/level-conflict`, `feat/progress-versioning` and `feat/seed-admin`, merged into `feat/infrastructure`
- **Tool:** Claude Code (Opus 5.5).
- **Prompt:** (paraphrase) "The level case needs an error code; for two syncs at once, maybe idempotency helps; the admin comes from a seed script; DTOs stay for later."
- **Result:** `LevelConflictError` (`LEVEL_CONFLICT`, 409) when the database rejects a level for its order or revision. `Progress` now carries the version it was read with, and a second migration adds the `progresses` table (filled from the bests already stored). The repository saves only when the version is unchanged, otherwise it throws `ConcurrentUpdateError`. A new aspect, `RetryOnConflictUseCaseDecorator`, runs the sync again up to 3 times; the `IProgressRepository` port documents the rule. `npm run db:seed-admin` gives ADMIN to the registered account in `ADMIN_EMAIL`. Swagger lists the two new 409 answers.
- **Verification:** Every local check passed (281 unit and 55 e2e tests). The new database tests (two saves with the same version, two first saves) did not run yet, as in entry 21. Running the built seed script without variables printed its message and exited with code 1. Size: 27, 139 and 44 lines of code (estimates ~20, ~110, ~40); 7, 128 and 54 of tests.
- **Team changes:** The member chose one error code for both level conflicts, a version with retry over accepting the loss or locking rows, and promoting an existing account over creating one from a password in the environment. The member raised idempotency for the sync problem.
- **Lessons or limitations:** Idempotency (sending the same thing twice changes nothing) is not what lost the mark: that was a lost update, two different saves where the second overwrites the first. Idempotency is what makes the retry safe. The fix changed a port and the domain (`Progress` carries a version), which is why it waited for the member's choice.

### 26. Repository implementations moved to the interface adapters (2026-11-26, César Reyes)

- **Task:** Put the Prisma repositories and the leaderboard reader in layer 3, where the assignment's §3.4 lists repository implementations, instead of in `src/infrastructure/` (the choice of entry 21).
- **Branch / PR:** `refactor/repositories-in-interface-adapters` (draft pull request)
- **Tool:** Claude Code (Opus 5.5).
- **Prompt:** (paraphrase) "Move the repository implementations to interface-adapters; the Prisma client, schema, JWT and bcrypt stay in infrastructure; update the layer rules, the tests and every doc that says where repositories live. You choose the names; open draft pull requests, never merge."
- **Result:** `prisma-player.repository.ts`, `prisma-progress.repository.ts`, `prisma-level.repository.ts`, `prisma-leaderboard.reader.ts` and their two helpers (`prisma-errors.ts`, `stored-json.ts`) moved with `git mv` to `src/interface-adapters/persistence/`; no code changed beyond the import paths. `database-connection.ts`, `prisma-client.ts` and the generated client stay in `src/infrastructure/persistence/`. dependency-cruiser: interface adapters still may not import infrastructure, except the generated Prisma client, and a new rule, `only-persistence-adapters-know-the-prisma-client`, keeps that exception to `src/interface-adapters/persistence/`. The unit test of `stored-json.ts` moved with it; the `test/db/` suites only changed their imports. `AGENTS.md` and the README's folder table say where each part lives.
- **Verification:** `format:check`, `lint`, `typecheck`, `depcruise` (111 modules, no violations), `test:cov` (281 tests, 99.18% statements), `test:e2e` (55 tests) and `build` passed locally. Two throwaway imports, one from `http/` into the generated client and one from `persistence/` into `prisma-client.ts`, each failed depcruise with the expected rule, and were deleted. The built seed script still starts (it prints its message without variables). `test:db` and the migrations did **not** run: no Docker on this machine, so only CI runs them. Size: 42 lines of code, 16 of tests.
- **Review fixes (2026-11-27):** an AI code review (Claude Code `/code-review medium`) found that, once the repositories left `src/infrastructure/`, nothing stopped a controller from importing one directly. A new dependency-cruiser rule, `controllers-do-not-know-persistence` (name chosen by the member), forbids it; a throwaway import from `http/` into a repository failed with that rule and was deleted. The config comment and the README row now say the persistence adapters use the Prisma client's types and its error classes (`prisma-errors.ts` checks `instanceof`), and `AGENTS.md` names `persistence/` as the one decided subfolder.
- **Team changes:** The member chose the name of the rule `controllers-do-not-know-persistence`; the other names were left to the AI.
- **Lessons or limitations:** Moving files is not only changing imports: the layer rules are written by folder, so they have to move too. When the repositories left `src/infrastructure/`, nothing stopped a controller from importing one until a new rule was added.

### 27. One error response shape (2026-11-26, César Reyes)

- **Task:** Make every error answer `{ code, message }`. `ErrorResponseFilter` caught only domain and application errors, so malformed JSON, an unknown route and unexpected failures left with Nest's default body.
- **Branch / PR:** `fix/one-error-response-shape` (draft pull request, stacked on `refactor/repositories-in-interface-adapters`)
- **Tool:** Claude Code (Opus 5.5).
- **Prompt:** (paraphrase) "One error filter: domain, application, Nest/HTTP and unknown errors (500) all answer `{ code, message }`; the core never learns Nest's shape; unknown errors never leak internals. You choose the codes."
- **Result:** `ErrorResponseFilter` now catches everything. Domain and application errors keep their mapping. Nest's 4xx exceptions keep their status and get a fixed code and message of this API (`MALFORMED_REQUEST` 400, `ROUTE_NOT_FOUND` 404, `PAYLOAD_TOO_LARGE` 413, `UNSUPPORTED_MEDIA_TYPE` 415, `REQUEST_REJECTED` for any other 4xx), so nothing from the request is echoed. Anything else, Nest's 5xx included, answers 500 `INTERNAL_ERROR` with a generic message, and the filter logs it through `ILogger` as `http.unexpected-error` with the error's name only. The filter now takes the logger in its constructor, so the composition root and the e2e modules pass one. The OpenAPI document lists 500 on every operation and names the new codes; one example, `15-error-route-not-found.json`, joins `docs/api-examples/`; the README has a table of error sources.
- **Verification:** `format:check`, `lint`, `typecheck`, `depcruise` (111 modules, no violations), `test:cov` (292 tests, 99.18% statements), `test:e2e` (59 tests) and `build` passed locally. 11 new unit cases for the filter; 3 new e2e tests on the real `AppModule` (malformed JSON, unknown route, and a 500 when the unreachable test database is queried, checking the connection string is not in the body) failed against the old filter and pass with the new one. The built API, started with throwaway values and no database, answered the three cases as documented. `test:db` did **not** run (no Docker on this machine); CI runs it. Size: 108 lines of code (8 of them the new example), 184 of tests.
- **Review fixes (2026-11-27):** an AI code review (Claude Code `/code-review medium`) found that the catch-all filter lost the stack Nest used to log, could itself throw on a thrown `null`, wrote to a response whose headers were already sent, and logged before replying. The member chose to log the name and the stack on the server (the client still gets only `INTERNAL_ERROR`). The filter now types what it catches as any thrown value, answers first and logs after (a failing logger is ignored), and only ends a response already being sent. The 400 message no longer blames the JSON body (a bad path encoding also lands there), the OpenAPI document lists 413 and 415 on the four operations with a body, and the e2e tests and comments say which test reaches the unreachable database. Known and kept: an unexpected error inside a use case is logged twice, by the logging decorator and by the filter. Unit 297 and e2e 59 pass.
- **Team changes:** The member chose to log the name and the stack on the server while the client only gets `INTERNAL_ERROR`, and to keep the double log of an unexpected error.
- **Lessons or limitations:** The code that handles every error has to survive any error. The first filter failed on a thrown `null` and lost the stack, so the strange cases have to be tested as well as the normal ones.

### 28. Only games with levels have a level content policy (2026-11-26, César Reyes)

- **Task:** Remove the two Liskov warning signs around level content: `NoLevelsPolicy`, a strategy whose `parse()` threw "this game has no levels", and `supportsLevels()`, which use cases asked before using the policy.
- **Branch / PR:** `refactor/level-games-own-their-levels` (draft pull request, stacked on `fix/one-error-response-shape`)
- **Tool:** Claude Code (Opus 5.5).
- **Prompt:** (paraphrase) "Only level-based games (Fit, Sort) own a level content policy; games without levels have none. Level use cases get the policy through a typed lookup on the catalog that answers 'this game has no levels' as a typed error, keeping the 422. No nullable returns, no type checks, no throwing Null Object; a new game is still one file plus one line. You choose the names."
- **Result:** `NoLevelsPolicy` and `supportsLevels()` are gone; `ILevelContentPolicy` only has `parse()`. `GameVariant` lost its policy, and a new subclass, `LevelBasedGameVariant`, adds it; Fit and Sort are built with it. `GameCatalog` now takes `GameVariantLists` (`withoutLevels`, `withLevels`), so it knows which games have levels without asking them, and gained `findLevelBased(gameId)`, which answers `UnknownGameError` (404) for an unknown id and `GameHasNoLevelsError` (422, moved next to it) for a game without levels. `ListLevelsUseCase`, `UpsertLevelUseCase` and the per-level leaderboard use it. `registered-variants.ts` keeps one line per game, in the list that fits. The per-level leaderboard of a game without levels now answers `GAME_HAS_NO_LEVELS` instead of `STAGE_NOT_SUPPORTED`; the status stays 422. README: domain text, class diagram, use-case text and the Strategy row.
- **Verification:** `format:check`, `lint`, `typecheck`, `depcruise` (111 modules, no violations), `test:cov` (295 tests, 99.19% statements), `test:e2e` (60 tests) and `build` passed locally. New unit cases for `findLevelBased` (found, no levels, unknown) and for a game registered in both lists; a new e2e test (PUT a Merge level answers 422 `GAME_HAS_NO_LEVELS`) and the leaderboard e2e test now checks the code. `test:db` did **not** run (no Docker on this machine); CI runs it. Size: 79 lines of code, 123 of tests.
- **Review fixes (2026-11-27):** an AI code review (Claude Code `/code-review medium`) found that the same case, a level on a game without levels, answered `GAME_HAS_NO_LEVELS` on the leaderboard but `STAGE_NOT_SUPPORTED` on a sync, and that an unknown game with an invalid level id answered a validation error instead of 404. The member chose `GAME_HAS_NO_LEVELS` for both: `SyncProgressUseCase` now asks the catalog for a game with levels when a mark has a level, as the leaderboard does, and both use cases look the game up before reading the level id. Two new unit tests; unit 302 and e2e 60 pass. A level-based game put in `withoutLevels` by mistake compiled, and its levels would answer `GAME_HAS_NO_LEVELS`; at the member's request `GameCatalog` now refuses it with `InvalidGameVariantError` when it is built (one new unit test). Kept by the member's choice: an unexpected error inside a use case is still logged twice (logging decorator and filter).
- **Team changes:** The member chose `GAME_HAS_NO_LEVELS` for both the leaderboard and the sync, asked for the check that refuses a game with levels in `withoutLevels`, and kept the double log.
- **Lessons or limitations:** A subtype removed the strategy that only threw, but it does not stop every mistake: a `LevelBasedGameVariant` is also a `GameVariant`, so the compiler accepts it in the list without levels. What the types cannot refuse is checked when the catalog is built.

### 29. Hexa Fit level content checked in the client's format (2026-11-26, César Reyes)

- **Task:** Replace Fit's temporary `PendingLevelContentPolicy`, which accepted any JSON, with a policy that checks the level format already agreed with the game client.
- **Branch / PR:** `feat/validate-fit-level-content` (draft pull request, stacked on `refactor/level-games-own-their-levels`)
- **Tool:** Claude Code (Opus 5.5).
- **Prompt:** (paraphrase) "Implement Fit's level content policy with the format the game already reads: its `fit.json`, its JSON level catalog and Fit mapper, and its spec `fit.md`. Read the game repo only. Validate the structure and the invariants the spec states, invent nothing; invalid content goes through the existing validation error. Sort stays pending. You choose the names."
- **Result:** `FitLevelContentPolicy` (in `src/domain/variants/fit/`) refuses with `InvalidLevelError` (400 `INVALID_LEVEL`) exactly what the game's `FitLevelJsonMapper` refuses: `figure` and each piece must be non-empty lists of distinct `[q, r]` whole-number cells, `pieces` a non-empty list, the pieces must cover as many cells as the figure and `minimumMoves` must be at least the pieces (FIT-02), `brackets` needs four whole numbers with `secondMoveLimit` not below `minimumMoves` and the time limits 0 or more, the second not below the first (FIT-01, FIT-13). Whether the pieces really tile the figure is not checked, as FIT-02 leaves it to the designer. It keeps the content as a typed value and serves it back in the same format; fields outside the format are not kept. Fit now uses it; Sort keeps `PendingLevelContentPolicy`, with a comment saying why (the client has no Sort levels, so no format). The test fixture is level `fit-01` of the client's `fit.json`; the API examples `05` and `06` use it, the OpenAPI document describes Fit's content, and the README says what is checked.
- **Verification:** `format:check`, `lint`, `typecheck`, `depcruise` (112 modules, no violations), `test:cov` (317 tests, 99.27% statements; the new policy 100%), `test:e2e` (61 tests, the API examples included) and `build` passed locally. 21 unit cases for the policy (the real level, extra fields, a copy on read, the lowest allowed limits, and 17 invalid samples), one use-case test (invalid content saves nothing) and one e2e test (PUT with invalid Fit content answers 400 `{ code, message }` and saves nothing). `test:db` did **not** run (no Docker on this machine); CI runs it, and its level test reads the updated example `05`. Only `fit-01` is in the tests; a throwaway script run once against the built policy accepted all 15 levels of the client's `fit.json` and served each back unchanged. Size: 238 lines of code (83 of them the two JSON examples), 263 of tests.
- **Review fixes (2026-11-27):** an AI code review (Claude Code `/code-review medium`) found two risks. Whole numbers were checked with `Number.isInteger`, which accepts `1e20`; the game client reads it as a decimal and drops the level, and values above 2^53 are rounded here. The check is now `Number.isSafeInteger`, with two new test cases. Also, a Fit level saved before this policy with other content (such as `{}`) now makes reading the levels fail. No server is deployed, so the member chose to document it in the README instead of a migration or a lenient read.
- **Team changes:** The member chose to document the old `{}` levels in the README instead of a migration or a lenient read, since no server is deployed.
- **Lessons or limitations:** Two programs can read the same JSON differently (`1e20` as a whole number). Also, a step written in the README has to be tried first: the recovery we documented here did not work, and the teammate's review found it (entry 32).

### 30. Save and restore of Hexa Merge and Hexa Fit progress over HTTP (2026-11-26, César Reyes)

- **Task:** Prove over HTTP that Merge (a high score) and Fit (stars per level, optional time) progress is saved by a sync and restored by a read, as the existing Lines tests do.
- **Branch / PR:** `test/save-and-restore-merge-and-fit` (draft pull request, stacked on `feat/validate-fit-level-content`)
- **Tool:** Claude Code (Opus 5.5).
- **Prompt:** (paraphrase) "Mirror the Lines progress e2e test for Merge (score) and Fit (stars plus optional `elapsedMs`, per level). Follow the test conventions. Add tests that prove a pattern claim only where they are missing and cheap."
- **Result:** `test/e2e/progress.e2e-spec.ts` gains two small helpers (`syncMarks`, `readProgress`) and nine cases over the real use cases, the real games and the in-memory repository. Merge: the highest of several scores is restored, a repeated sync reports no improvement (the client re-sends everything on app open), a mark with a level answers 422 `GAME_HAS_NO_LEVELS` (after entry 28's review fixes; `STAGE_NOT_SUPPORTED` before), and Merge and Lines progress stay apart. Fit: each level's best and the computed overall (stars summed, levels won) are restored, equal stars with less time win, a worse mark is ignored, a level with more stars reports the level and the overall as improved, a repeat reports nothing, a mark without a level answers 422, and 4 stars answers 400 `INVALID_MARK` and saves nothing. `test/db/app.db-spec.ts` gains the same Merge and Fit save and restore over PostgreSQL. One unit case proves the composition root's nesting order: logging outside retry, so a sync that loses one race is logged once, as a success.
- **Verification:** `format:check`, `lint`, `typecheck`, `depcruise` (112 modules, no violations), `test:cov` (318 tests, 99.27% statements), `test:e2e` (70 tests) and `build` passed locally. `test:db` did **not** run (no Docker on this machine); CI runs it. No production code changed. Size: 0 lines of code, 255 of tests.
- **Review fixes (2026-11-27):** an AI code review (Claude Code `/code-review medium`) found that the second Merge sync was never checked: its score is lower, so the read was the same whether it saved or failed. The PostgreSQL test and the e2e test now assert its 200 (and `improved: []` over PostgreSQL), and the e2e clock moves a minute between the two syncs, so `achievedAt` shows the best keeps its first time. The retry test's comment now says it builds its own chain and does not check `app.module.ts`. Unit 327 and e2e 70 pass; `test:db` did not run here (no Docker).
- **Team changes:** None recorded beyond the review fixes.
- **Lessons or limitations:** A green test does not prove much if it would also pass when the feature is broken. The second Merge sync sent a lower score and nobody checked its answer, so it passed whether the progress was saved or not.

### 31. Diagrams, Design Patterns, SOLID and extensibility in the README (2026-11-27, César Reyes)

- **Task:** Draw the class and layer diagrams, write the README's Design Patterns, SOLID and Generic Engine sections, justify the NestJS decorators in the interface adapters, fix stale claims, and bring this file's tools table and AI-assisted share up to date.
- **Branch / PR:** `docs/diagrams-patterns-and-solid` (draft pull request, stacked on `test/save-and-restore-merge-and-fit`)
- **Tool:** Claude Code (Opus 5.5), as a delegated subagent; the pattern list follows the verdict of an `llm-council` run (Opus 5.5 reviewers) recorded in the member's local review notes.
- **Prompt:** (paraphrase) "Class and layer diagrams in `/docs` as Mermaid sources plus PNGs, with the course's three colours and the ports in green. README: a Design Patterns table per the council's verdict (Strategy, Decorator, Adapter with its roles, Repository as architectural; `GameCatalog` as a design decision; a 'considered and not used' list), one real example per SOLID principle including the LSP fix, a Generic Engine section with 'one file plus one line' and 'best mark wins', a paragraph on Nest decorators, and fix every stale claim. Do not copy course material."
- **Result:** `docs/diagrams/` holds `class-diagram.mmd`, `layers-diagram.mmd`, their PNGs (rendered with Mermaid CLI 12.0.0 through the local Edge browser) and `mermaid-config.json`. The README gains a CI badge, the layer diagram and the collapsed class diagram, the Nest paragraph, the patterns table with the test that proves each row, three Decorator answers (how authorization knows the caller, which conflict the retry recognizes, why the nesting order), the `GameCatalog` decision, eight patterns considered and not used, a SOLID table, and a Generic Engine and Extensibility section. Stale claims fixed: the status line, "Two aspects" (now three, with the retry aspect's row), "No code in this repository yet" and the TODOs of the badges, Architecture, patterns and SOLID. One doc-comment line names the Adapter role in each of the six adapter classes, so every pattern in the README has its role in the code. No behaviour changed.
- **Verification:** `format:check`, `lint`, `typecheck`, `depcruise`, `test:cov`, `test:e2e` and `build` passed locally (numbers in the pull request). Every relative link in the README points to an existing file, and every in-page anchor to a heading. Both PNGs were opened and checked by eye. `grep -rl "@nestjs" src/domain src/application` finds no file. While checking the Nest paragraph, the claim "swapping Nest touches only the interface adapters and `main`" turned out too narrow: the composition root, the Swagger setup, `JwtTokenService` (`@nestjs/jwt`) and `DatabaseConnection` (a Nest shutdown hook) also import Nest, so the README says so.
- **Review fixes (2026-11-27):** an AI code review (Claude Code `/code-review medium`) found that the README's "best mark wins" example said `["fit-01", null]` where the API answers `["fit-01"]` (the overall does not change with equal stars); that the Decorator row claimed a test of the full nesting order; that the reason given for Authorization being innermost was wrong (the retry repeats only a `ConcurrentUpdateError`, whatever the order); that the class diagram left out real dependencies (`GameCatalog` of four use cases, `IClock` of four classes, Login's hasher and token service), which contradicted the README's ISP row; that the fifth-game snippet missed its import; and that both diagram titles said 2026-11-26. All fixed; both PNGs re-rendered with Mermaid CLI 12.0.0 through the local Edge browser, at the same size as before (class diagram 10 816 px wide, layers 4 378 px).
- **Correction (2026-11-30):** the claim above that both PNGs "were opened and checked by eye" does not hold for the class diagram: everything below its middle was blank, as the teammate's review of #15 found. See entry 32.
- **Team changes:** After the teammate's review of #15, the member asked for its findings to be fixed on a separate branch and chose to split the class diagram by layer (entry 32).
- **Lessons or limitations:** An AI saying "checked by eye" is not proof: half of the class diagram was blank and we merged it like that. We have to open each image ourselves, and one diagram with every class is too big to read.

### 32. Review findings of pull request #15 (2026-11-30, César Reyes)

- **Task:** Fix what the teammate's review of #15 found, after it was merged: a cut class diagram, wrong or missing links in the README diagrams, a recovery step that fails, and unfinished entries in this file.
- **Branch / PR:** `docs/review-fixes-pr-15`
- **Tool:** Claude Code (Opus 5.5).
- **Prompt:** "Sí, el nombre de la rama vas a poner esa […] Y sí, el diagrama divídelo por capa. Sí, prepara todas esas entradas, las que quedaron pendientes, prepara con todas las cosas que hemos hablado." (Translation: "Yes, use that branch name […] And yes, split the diagram by layer. Yes, prepare all those entries, the ones left pending, with everything we have talked about.")
- **Result:** `class-diagram.mmd` became four diagrams, one per layer, with the same 58 classes and 80 relations plus the two that were missing (`CompletedLevelsProgressModel ..> MetricSchema`, `LoggingUseCaseDecorator --> IClock`). `mermaid-config.json` forces the dashed lines, because Mermaid 12 drew some of those that cross another line as solid, and keeps the layer diagram at full width. README: the domain and use case diagrams, the recovery of an old Fit level, the sentence on `GameCatalog` and the render command. The layer diagram shows `IClock`. The pending fields of entries 26 to 31 and the reading of the share were drafted from what the entries and the reviews record. Later the same day, at the member's request ("completa las lecciones del ai usage como yo respondería"; translation: "complete the AI usage lessons as I would answer"), the AI rewrote the lessons of entries 26 to 32 and the reading of the share in the member's voice, and the README got the rule on who reviews. The TODO on commit scopes was replaced by the member's decision. No code changed.
- **Verification:** The findings were checked against the code before editing. A script counted the classes and relations before and after the split. The five PNGs were opened and checked whole. `format:check`, `lint`, `typecheck`, `depcruise` (112 modules, no violations), `test:cov` (328 tests, 99.27% statements), `test:e2e` (70 tests) and `build` passed locally, and every `docs/` link in the README points to an existing file. `test:db` did **not** run locally.
- **Team changes:** The member chose to bring `develop` up to date with `main` and start the branch from it, as `AGENTS.md` asks (#10 to #15 had gone straight to `main`), the branch name, and one diagram per layer over a smaller render of the single one. The member decided that the two Césars review each other's pull requests and that commit scopes stay free.
- **Lessons or limitations:** The AI's script checked itself: it left out four classes and its own count did not show it, because it only counted what it had read. A check has to be compared with the original file, and what the AI reports as complete still has to be looked at.

### 33. Test architecture and business-rule layers in the agent rules (2026-12-01, César Reyes)

- **Task:** Bring the course's test architecture (clean test, Testing API, Object Mother) and the split between enterprise and application business rules into the rules that the coding agents follow.
- **Branch / PR:** `docs/testing-architecture-rules`
- **Tool:** Claude (claude.ai project thread with Claude Code), Opus 5.5.
- **Prompt:** (paraphrase) "Read the testing and business-rules classes I attached, tell me how you will store them, and recommend what to change in our agent rules so testing follows what we saw in class." The member approved the proposal ("me parece bien lo que propones"; translation: "I agree with what you propose").
- **Result:** `AGENTS.md`: unit tests grouped by behavior instead of mirroring `src/`, hard rule 7 (each business rule in its layer) and a "Tests" section (three levels, behavior over implementation, clean `it` first, happy path plus edge and error cases, hand-written fakes, `test/support/`, coverage as a floor). `verifier`: WARN when a test skips the Testing API or the Mother. `extensibility-reviewer`: a check for business rules in the wrong layer. No code or test changed.
- **Verification:** Documentation only; no code changed, so no tests were run. `format:check` does not cover Markdown.
- **Team changes:** None: both changes, the test architecture and grouping unit tests by behavior, came from the AI's proposal, and the member accepted them.
- **Lessons or limitations:** Turning the classes into agent rules helped the member understand the Testing API's "superpowers" (Martin, ch. 28). Tests are grouped by behavior so they do not couple to how the code does things; otherwise they do not resist refactoring, and a change in one class would mean changing ten tests instead of one.

### 34. Testing API pilot for syncing and reading progress (2026-12-01, César Reyes)

- **Task:** Move the progress use-case tests to the three-level test architecture (clean test, Testing API, Object Mother), as the pilot of the backend test-architecture plan.
- **Branch / PR:** `test/progress-testing-api`
- **Tool:** Claude Code, Opus 5.5.
- **Prompt:** (paraphrase) "Plan the test architecture of the whole backend following the 'Tests' section of AGENTS.md and the testing classes, with SyncProgress as the pilot; wait for my approval." The member approved the plan and every recommendation ("Apruebo el plan y todas las recomendaciones"; translation: "I approve the plan and all the recommendations").
- **Result:** A `ProgressTestApi` and three Object Mothers in `test/support/`; the progress tests split into `sync-progress.spec.ts` and `get-progress.spec.ts`, where every error case checks that nothing was saved. No production code changed.
- **Verification:** All local checks passed (verifier subagent); `test:db` not run, since no database test changed.
- **Team changes:** The member decided that value objects are not tested on their own, only through the aggregate, domain service or use case that uses them (applies to a later branch).
- **Lessons or limitations:** The Testing API's "superpower" (Martin, ch. 28): the test checks the fake directly instead of calling GetProgress, so a bug in GetProgress cannot break the sync tests.

### 35. Testing API for editing and listing levels (2026-12-01, César Reyes)

- **Task:** Branch 2 of the test-architecture plan: the level use-case tests over a Testing API.
- **Branch / PR:** `test/levels-testing-api`, stacked on `test/progress-testing-api`
- **Tool:** Claude Code, Opus 5.5.
- **Prompt:** (paraphrase) "Run the rest of the approved plan today, one small stacked branch per step."
- **Result:** `LevelsTestApi` and `LevelMother` (which takes over `test/fixtures/fit-levels.ts`); the level tests split into `upsert-level.spec.ts` and `list-levels.spec.ts`, every upsert error checks that nothing was saved, and a new happy path creates the first level. No production code changed.
- **Verification:** typecheck, lint, unit (331) and e2e (70) tests passed locally.
- **Team changes:** None; the member approved the plan beforehand, and this branch follows it.
- **Lessons or limitations:** Checking that nothing was saved on every refused upsert tests the use case's promise, not only its answer.

### 36. Testing API for registering and logging in (2026-12-01, César Reyes)

- **Task:** Branch 3 of the test-architecture plan: the identity use-case tests over a Testing API.
- **Branch / PR:** `test/identity-testing-api`, stacked on `test/levels-testing-api`
- **Tool:** Claude Code, Opus 5.5.
- **Prompt:** (paraphrase) "Run the rest of the approved plan today, one small stacked branch per step."
- **Result:** `IdentityTestApi` and `PlayerMother` (also used by the `promote-to-admin` tests); the identity tests split into `register-player.spec.ts` and `login.spec.ts`. Every registration error checks that nothing was saved, and the email and username rules are now checked through registration (the plan's option A for value objects). No production code changed.
- **Verification:** typecheck, lint, unit (333) and e2e (70) tests passed locally.
- **Team changes:** None; follows the approved plan, including option A: the email and username rules are checked through registration.
- **Lessons or limitations:** Testing value-object rules through registration keeps the tests on behavior, but each rule's boundary cases must be carried over by hand; the review of #23 found some that were lost (entry 41).

### 37. Testing API for the leaderboard (2026-12-01, César Reyes)

- **Task:** Branch 4 of the test-architecture plan: the leaderboard use-case tests over a Testing API.
- **Branch / PR:** `test/leaderboard-testing-api`, stacked on `test/identity-testing-api`
- **Tool:** Claude Code, Opus 5.5.
- **Prompt:** (paraphrase) "Run the rest of the approved plan today, one small stacked branch per step."
- **Result:** `LeaderboardTestApi`; `get-leaderboard.use-case.spec.ts` becomes `test/unit/leaderboard/get-leaderboard.spec.ts` with the same cases written in the game's words. No production code changed.
- **Verification:** typecheck, lint and unit tests (333) passed locally.
- **Team changes:** None; follows the approved plan.
- **Lessons or limitations:** Writing the cases in the game's words (players, bests, rankings) makes the leaderboard rules readable without opening the use case.

### 38. Aspect tests grouped by aspect over a Testing API (2026-12-01, César Reyes)

- **Task:** Branch 5 of the test-architecture plan: the aspect tests, one file per aspect, over a Testing API.
- **Branch / PR:** `test/aspects-by-behavior`, stacked on `test/leaderboard-testing-api`
- **Tool:** Claude Code, Opus 5.5.
- **Prompt:** (paraphrase) "Run the rest of the approved plan today, one small stacked branch per step."
- **Result:** `AspectsTestApi`, which stacks the decorators named in the test (`whenItRunsThrough('logging', 'requires-admin')`); the two stubs merged into `test/fakes/fake-use-case.ts`; `authorization.spec.ts`, `logging.spec.ts` and `retry-on-conflict.spec.ts` under `test/unit/aspects/`, with the same 12 cases. No production code changed.
- **Verification:** typecheck, lint and unit tests (333) passed locally.
- **Team changes:** None; follows the approved plan.
- **Lessons or limitations:** One Testing API that stacks the decorators named in the test checks each aspect alone and combined; the review of #22 found one check (the error reaching the caller) that the move dropped, restored in entry 41.

### 39. Domain tests grouped by rule, without value-object tests (2026-12-01, César Reyes)

- **Task:** Branch 6 of the test-architecture plan: test the aggregates and per-game policies directly, and the value objects only through what uses them (the member's rule, option A of the change page).
- **Branch / PR:** `test/domain-by-rule`, stacked on `test/aspects-by-behavior`
- **Tool:** Claude Code, Opus 5.5.
- **Prompt:** (paraphrase) "Run the rest of the approved plan today, one small stacked branch per step."
- **Result:** 21 domain files become 5 (`keep-the-best`, `progress-per-game`, `valid-level`, `fit-level-format`, `find-a-game`). Each value-object rule that only its own file checked moved to a use-case or game-definition case first (malformed game id, level id, order, metric name, empty mark). Unit tests go from 333 to 276. No production code changed.
- **Verification:** typecheck, lint, `test:cov` (276 tests, 98.01% statements) and e2e (70) passed locally. Left uncovered on purpose: unused `equals` methods and programming guards (`Mark.get`, empty password hash, `PlayerId` format).
- **Team changes:** The member decided that value objects are tested only through what uses them (option A of the change page).
- **Lessons or limitations:** Coverage stayed high after deleting the value-object specs but could not show that boundary cases were gone, since each rule is one regex line; the review of #23 asked for them back (entry 41).

### 40. One test app for the end-to-end tests (2026-12-01, César Reyes)

- **Task:** Branch 7 of the test-architecture plan: wire the HTTP API for e2e tests in one place, keep only the HTTP contract there, and check that refused requests save nothing.
- **Branch / PR:** `test/e2e-harness`, stacked on `test/domain-by-rule`
- **Tool:** Claude Code, Opus 5.5.
- **Prompt:** (paraphrase) "Run the rest of the approved plan today, one small stacked branch per step; you decide from now on."
- **Result:** `test/support/test-app.ts` wires every controller once; `FakeTokenService.verify` now works, replacing four hand-written token services. Four progress e2e tests that repeated unit-tested rules were removed; refused requests in auth, levels and progress e2e, and the conflicts in the player and level database tests, now check that nothing was saved. `AGENTS.md` no longer mentions `vi.fn()`. No production code changed.
- **Verification:** typecheck, lint, unit (276) and e2e (66) tests passed locally. `test:db` could not run locally (no Docker); CI runs it on the pull request.
- **Team changes:** None; the member left this last branch's decisions to Claude ("you decide from now on").
- **Lessons or limitations:** One test app wiring every controller keeps each e2e test on the HTTP contract; a working `FakeTokenService.verify` replaced four hand-written token services.

### 41. The fixes asked for in the reviews of #22 to #24 (2026-12-03, César Reyes)

- **Task:** Answer the teammate's reviews of the test-architecture stack (#22 to #24, then #25 as a whole) before `develop` goes to `main`.
- **Branch / PR:** `test/review-fixes-pr-22-to-24`
- **Tool:** Claude Code, Opus 5.5.
- **Prompt:** (paraphrase) "Do the small changes the reviews asked for, and fill the entries that were left pending."
- **Result:** Boundary cases back for the username (2, 3, 20 and 21 characters), the email (no dot in the domain, spaces around it) and the game id (hyphens, 32 and 33 characters), through the use cases; the logging test checks again that a plain error reaches the caller; `$case` names in snake case; one `Failure` helper in `test/support/` for the five Testing APIs; `AGENTS.md` says a Mother may build the one invalid part a test checks; entries 35 to 40 filled in. After the review of #25: Fit keeps a timed best when the same stars arrive without time, registration keeps the request time as the account's date, and `Failure.attempt` forgets an earlier error. The guards left out on purpose in entry 39 stay without a test. No production code changed.
- **Verification:** format, lint, typecheck, depcruise, `test:cov` (287 tests, 98.01% statements) and e2e (66) passed locally.
- **Team changes:** The member chose to keep the Mother building invalid games and change the `AGENTS.md` line instead, to move the failure handling into one helper in this branch, and the branch name.
- **Lessons or limitations:** Coverage only shows that the line ran, not the limits.

### 42. Public deploy on Vercel and Neon (2026-12-03, César Reyes)

- **Task:** Put the API online with HTTPS so the game APK can use it from any phone, and limit abuse of the public sign-up and log-in.
- **Branch / PR:** `chore/cloud-deploy`
- **Tool:** Claude Code, Opus 5.5.
- **Prompt:** (paraphrase) "Does deploying the backend fit the assignment, and should we protect the API, for example with a signature only the app carries? Use Vercel."
- **Result:** `vercel.json` (migrations in the production build only, deploys only from `main`), `src/main.ts` forwarding to the infrastructure entry point because Vercel finds NestJS by that file name, a Deployment section in the README and one line in the `AGENTS.md` map. Protection is a Vercel Firewall rate limit on `/api/v1/auth/`; an app signature was discussed and left out, because anyone with the APK can read it.
- **Verification:** format, lint, typecheck, depcruise, build, `test:cov` (276) and e2e (66) passed locally; the built API started through `dist/main.js` and answered `/health` and `/api/docs`. Not yet checked on Vercel itself.
- **Team changes:** The member chose Vercel, as the teammate recommended, instead of the AI's suggestion (Render), and left out the app signature.
- **Lessons or limitations:** A signature inside the app is not protection: any student with bad intentions who has the APK could break the API anyway, and it would stop us from using Swagger or Postman. Only `main` deploys because a branch on the shared database could lose data.

### 43. Deploy moved to Render, rate limit in the code (2026-12-03, César Reyes)

- **Task:** Vercel's free plan refused the private organization repository; move the deploy to Render and keep the sign-up and log-in limit.
- **Branch / PR:** `chore/render-deploy`
- **Tool:** Claude Code, Opus 5.5.
- **Prompt:** (paraphrase) "Vercel needs Pro for an organization repository or a public repo. Is the GitHub Actions and Vercel CLI workaround worth it, or do we move to Render?"
- **Result:** `vercel.json` and `src/main.ts` removed; `Dockerfile`, `.dockerignore` and `render.yaml` added (Node 26, migrate at start, deploy from `main` after CI). The limit moved from Vercel's firewall to `@nestjs/throttler` on the auth controller (10 calls a minute per IP and endpoint), with `trust proxy` set to one hop, a `TOO_MANY_REQUESTS` error body, the 429 in the OpenAPI document and two e2e tests. The AI first tested 11 calls across register and log-in; the run showed the limit counts each endpoint apart, and the test was fixed.
- **Verification:** format, lint, typecheck, depcruise, build, `test:cov` (288) and e2e (68) passed locally; the Docker image ran against the local PostgreSQL, migrated, answered `/health` and `/api/docs`, and the 11th log-in answered 429. Not yet checked on Render itself.
- **Team changes:** The member chose Render over the GitHub Actions workaround and kept the repository private.
- **Lessons or limitations:** Here the rate limit can count in memory because Render runs a server, not serverless like Vercel, which turns on and off.

### 44. Rate limit counted per client behind Render's proxies (2026-12-03, César Reyes)

- **Task:** On the deployed API, 30 log-ins from one computer mixed 401 and 429: the limit counted a proxy's IP, not the client's.
- **Branch / PR:** `fix/rate-limit-client-ip`
- **Tool:** Claude Code, Opus 5.5.
- **Prompt:** (paraphrase) "The API is deployed at its Render URL; run the smoke tests." Then: "I approve counting by `CF-Connecting-IP`."
- **Result:** `ClientIpThrottlerGuard` counts by the `CF-Connecting-IP` header Cloudflare writes, and by the connection's IP without it; the test app trusts one proxy hop as production does; two e2e tests; README updated. The AI's `trust proxy = 1` (entry 43) assumed one proxy and passed every local test; only the deployed API showed the mix.
- **Verification:** format, lint, typecheck, depcruise, `test:cov` (288) and e2e (70) passed locally; the two new tests fail with the previous guard. Not yet checked on Render.
- **Team changes:** The member approved counting by `CF-Connecting-IP` and, for this deploy fix only, merged it into `main` without the teammate's review.
- **Lessons or limitations:** The local tests have no proxies, so they did not see it.

### 45. The public API's address written down (2026-12-07, César Reyes)

- **Task:** The game on the phone did not load the leaderboard: its build had no API address, so it called `localhost`.
- **Branch / PR:** `docs/public-api-url`
- **Tool:** Claude Code, Opus 5.5.
- **Prompt:** (paraphrase) "Update the app on my phone so it reads the backend, and write down somewhere what it connects to."
- **Result:** The Deployment section names the real address, `hexablock-api-pro5.onrender.com`, and points to the game's README for the build command. The AI first gave `hexablock-api.onrender.com`, guessed from `render.yaml`. That service belongs to someone else, and the AI only noticed because its login asked for a username.
- **Verification:** `/health` on the real address answered `{"status":"ok"}`; log-in errors had this API's format.
- **Team changes:** The member noticed the first APK was not the latest version and asked for `main`; asked not to push anything yet; chose to write the URL in the backend and the build command in the game's README.
- **Lessons or limitations:** The app on the phone did not reach the backend because the server's address was never in the build. The first attempt with `hexablock-api.onrender.com` was wrong because it was another project's server, not ours.

### 46. The review notes on the rate limit: an empty client IP header (2026-12-07, César Reyes)

- **Task:** The teammate's review of #26, written in #27, left two non-blocking notes on `ClientIpThrottlerGuard`: an empty `CF-Connecting-IP` opened a count of its own, and the header is safe to trust only behind Cloudflare.
- **Branch / PR:** `fix/empty-client-ip-header`
- **Tool:** Claude Code, Opus 5.5.
- **Prompt:** "haz esos fixes que menciona César anteriormente de los PRs" (make the fixes César mentioned in the PRs), then the member approved the plan.
- **Result:** An empty or blank header counts the connection's IP, as no header does; one e2e test, `should_count_the_connection_when_the_client_ip_header_is_empty`, failed before the fix. The second note became a line in the README and in the guard's comment, with no code, as the reviewer suggested.
- **Verification:** format, lint, typecheck, depcruise, `test:cov` (288) and e2e (71) passed locally.
- **Team changes:** The member asked for the fixes from the teammate's review and approved the plan and the branch name.
- **Lessons or limitations:** An empty header counts as if it had not come, so the connection's IP is used; trusting that header is only safe behind Cloudflare.

### 47. A forged `X-Forwarded-For` escaped the rate limit (2026-12-10, César Reyes)

- **Task:** The review of #28 found `trust proxy` left over: without `CF-Connecting-IP`, a client could choose the IP the limit counts.
- **Branch / PR:** `fix/forged-forwarded-for`
- **Tool:** Claude Code, Sonnet 5.5.
- **Prompt:** (paraphrase) "Write the e2e test with a forged `X-Forwarded-For` and no client IP header, see it fail, then remove both `trust proxy` lines."
- **Result:** `trust proxy` removed from `main.ts` and the test app; one e2e test, `should_keep_the_limit_when_x_forwarded_for_is_forged_without_the_client_ip_header`, failed before the fix (200 instead of 429); README and the guard's comment updated.
- **Verification:** format, lint, typecheck, depcruise, `test:cov` and e2e passed locally.
- **Team changes:** The member approved the plan: stop trusting `X-Forwarded-For`.
- **Lessons or limitations:** With `X-Forwarded-For` trusted, a client could send a different made-up IP on each try, so the rate limit let them through and never blocked the requests.

### 48. Behavior tests aligned with the three-level test architecture (2026-12-10, César Reyes)

- **Task:** Five domain test files and `actor.spec.ts` built objects and called `expect` inside the `it`; AGENTS.md allowed it, and the verifier only warned.
- **Branch / PR:** `test/clean-domain-tests`
- **Tool:** Claude Code, Opus 5.5.
- **Prompt:** (paraphrase) "Align the unit tests with Carlos's three-level test architecture, compare them with the class solution and ask what is unclear."
- **Result:** Four new Testing APIs (`KeepTheBestTestApi`, `GameCatalogTestApi`, `LevelTestApi`, `LevelFormatTestApi`) and `ProgressModelMother`. Every behavior test has one `when`, and its `given`s only note the scene. ESLint refuses `expect` and `new` in those tests. Coverage reports all of `src/`, with the 80% floor only on domain and application; no change in `src/`.
- **Verification:** format, lint, typecheck, depcruise, `test:cov` (295) and e2e passed locally; the lint rule failed on a test written to break it.
- **Team changes:** The member brought the class solution to compare against and decided, from it: one `when` per test, `given`s that only note the scene, errors created by the Testing API, and keeping the message check in the Fit level format.
- **Lessons or limitations:** The `given`s only hold the details, and the `when` takes them all and builds the scene at once. This keeps the tests scalable, and the order of the `given`s no longer matters.

### 49. Delivery docs: a summary of this file and the README's stack and tree (2026-12-11, César Sánchez)

- **Task:** Before the 2026-12-14 delivery, give this file the structure the game repository's log gained from the teacher's example repositories, and update the README.
- **Branch / PR:** `docs/delivery-docs-cesar-sanchez`
- **Tool:** Claude Code, `claude-opus-5-5`.
- **Prompt:** "Both in the backend and game repo [...] Make a proposal first." The member chose the backend part from the proposal: the summary sections here, and the README's stack and tree.
- **Result:**
  - **This file:** an at-a-glance summary, the six prompts that worked best (§7.3), an index of the log by phase and the 6 mistakes counted by kind; the AI-assisted share measured again on `develop`.
  - **README:** the Description gains the tech stack and a project tree, and its status line says Hexa Sort is out of scope since 2026-12-08 instead of waiting for a format; the AI section gives the share with its date. The Design Patterns section already opened with a summary table, so it did not change.
- **Verification:** The share was counted from git with the method in [AI-assisted share](#ai-assisted-share-of-the-code). Each prompt was copied from its entry; each package and version in the stack from `package.json`; Sort's status from `registered-variants.ts` and `PendingLevelContentPolicy`; each folder in the tree from `git ls-tree`.
- **Team changes:** The member held this work while the teammate changed the tests (entry 48), then asked to resume it once that pull request was merged.
- **Lessons or limitations:** A summary with counts goes stale with every new entry, so it carries its date and is measured again before each delivery.

### 50. The team reflection (2026-12-11, César Reyes)

- **Task:** Write the team reflection (§7.2), still a placeholder before the 2026-12-14 delivery.
- **Branch / PR:** `docs/team-reflection-cesar-reyes`
- **Tool:** Claude Code, Opus 5.5.
- **Prompt:** (paraphrase) "A short reflection adapted from the game's, with the backend's own numbers."
- **Result:** Four short paragraphs (productivity, quality, learning, our take) that link to the game's reflection and take their examples from this log.
- **Verification:** Every figure checked against the mistakes table and the at-a-glance summary; every entry cited read again.
- **Team changes:** The member chose a short reflection adapted from the game's, with this log's own examples, approved the text, and confirmed the drafted prompt choice and kinds of mistakes.
- **Lessons or limitations:** The process was the same in both repositories; only the numbers change, so the backend's reflection links to the game's and adds its own figures.

### 51. The review of pull request 32: Hexa Sort no longer waits for a format (2026-12-11, César Sánchez)

- **Task:** César Reyes's review of #32: two places still said Hexa Sort's level format would come, though the README's status line now says Sort is out of scope.
- **Branch / PR:** `docs/delivery-docs-cesar-sanchez`, pull request 32
- **Tool:** Claude Code, `claude-opus-5-5`.
- **Prompt:** "Yes, do all the fixes and drop the drafts"
- **Result:** The README's levels paragraph and the comment on `SORT` (`sort.variant.ts`) say Sort's content is accepted as sent because Sort is out of scope since 2026-12-08, not because a format is still to be agreed. Two more places said the same and changed with them: the README's Strategy row no longer calls `PendingLevelContentPolicy` a temporary placeholder, and that class's comment no longer says to replace it. No code changed.
- **Verification:** format check, lint and the unit tests passed locally; a search finds no "agreed format", "until a Sort format" or "TEMPORARY" left about Sort.
- **Team changes:** None; the changes are the reviewer's request, and Claude added the two places the review did not name.
- **Lessons or limitations:** A decision changes every sentence written under the old plan; searching for the old plan's words finds the ones a review misses.

### 52. The drafted lessons of entries 49 and 51 confirmed (2026-12-11, César Sánchez)

- **Task:** César Reyes asked on pull request 32 to confirm the lessons of entries 49 and 51, which Claude had drafted, and to drop their "(draft)" marks before the delivery.
- **Branch / PR:** `docs/confirm-ai-marks-cesar-sanchez`
- **Tool:** Claude Code, `claude-opus-5-5`.
- **Prompt:** "Check for comments on both prs"; then, in Claude's questions, the member confirmed the three drafted lessons (these two and one in the game's log) and approved the branch name.
- **Result:** The lessons of entries 49 and 51 keep their wording and no longer carry "(draft)"; the summary counts this entry.
- **Verification:** Documentation only. A search finds no "(draft)" left in an earlier entry.
- **Team changes:** None; the member confirmed the lessons as written.
- **Lessons or limitations:** A lesson Claude drafts is closed fastest when it is put to the member as a yes-or-no question beside its text.

### 53. A docs sweep: `AGENTS.md` describes the built layout, the README links the regrouped tests, and the README meets §6.1's badges and extensibility link (2026-12-11, César Sánchez)

- **Task:** A sweep of both repositories' docs for leftovers found that `AGENTS.md` still said the backend design was being decided and marked the subfolders of each layer as TBD.
- **Branch / PR:** `docs/stale-doc-sweep-cesar-sanchez`
- **Tool:** Claude Code, `claude-opus-5-5`.
- **Prompt:** "Update checklist and check for similar issues on docs. Are there any still?", then, asked whether to fill the TBD in or leave it to César Reyes, "Yes, and do it yourself. Then apk still has to wait"; after a second sweep ("Do another sweep to check, both repos"), "Yeah" to fixing the README's links; after a check against the assignment's §6.1, "Do add the fixes to the backend".
- **Result:** The status note says the design is built, points to the README's Architecture section, and keeps the rule that a new design decision is the team's. The TBD on the layer subfolders is replaced by the subfolders `src/` holds: one per feature, plus `shared/` and `variants/` in the domain, `ports/`, `aspects/` and `shared/` in the application, `http/` and `persistence/` in the interface adapters, and `persistence/`, `security/`, `system/`, `docs/` and `scripts/` in the infrastructure. The second sweep found eight README links to unit test files that no longer exist, since the tests were regrouped into one file per behavior; they now point to `progress-per-game.spec.ts`, `sync-progress.spec.ts` (twice), `fit-level-format.spec.ts`, `logging.spec.ts`, `authorization.spec.ts`, `retry-on-conflict.spec.ts` and `keep-the-best.spec.ts`, each checked to hold the case the README says it proves. A check of both READMEs against the assignment's §6.1 found two gaps here: no badges for the kinds of tests (§6.1 asks for test types next to CI and the license), and no link to `docs/EXTENSIBILITY.md` from the Generic Engine section. The README now has unit, e2e and database test badges, each linking its folder, and the section links the game repository's `docs/EXTENSIBILITY.md`, the guide to adding a game, saying the backend's part of the steps follows.
- **Verification:** Documentation only. Each subfolder and what the file says it holds was checked against `git ls-tree` of `src/`; a search finds no TBD left in `AGENTS.md`. A script that resolves every relative link and anchor in the Markdown files finds none broken after the change.
- **Team changes:** The member chose to have Claude fill the TBD in rather than leave it to César Reyes.
- **Lessons or limitations:** A file that tells agents to wait for a decision keeps saying so after the decision is made, until someone rereads it.

### 54. An audit of both repositories: the README brought up to date on the deploy, the game's default address, CI and the leaderboard's sort (2026-12-11, César Sánchez)

- **Task:** Check the docs of both repositories for issues and inconsistencies, audit the code for SOLID and Clean Architecture against the recorded decisions, and fix the docs worth fixing.
- **Branch / PR:** `docs/stale-doc-sweep-cesar-sanchez`, merged into `develop` for pull request 34
- **Tool:** Claude Code, `claude-opus-5-5`.
- **Prompt:** "Check for issues and inconsistencies in docs on both repos. Then make a full code audit for SOLID and Clean architecture. Please take into account recorded decisions and trade-offs for the audit. And analyze if all important and relevant trade-offs are recorded clearly", then "Yes, do, then the code fix branch. […] and do update the PR on the backend for the docs".
- **Result:** The audit found no layer violation and no `any`, `unknown` or cast in the backend. The README no longer says no server is deployed; says that a release build of the game calls the deployed API by default and a debug build `localhost`; describes CI as it runs (on pull requests and on pushes to `develop` and `main`, with the migrations and the database tests) and the `develop`-to-`main` flow; and records why `GetLeaderboardUseCase` sorts in memory and what it costs.
- **Verification:** The CI and branch claims were read against `.github/workflows/ci.yml`, the game's default address against its `main.dart`, the leaderboard's against `GetLeaderboardUseCase`. The unit tests (30 files, 295 tests) and end-to-end tests (9 files, 72 tests) passed locally after `npm run db:generate`.
- **Team changes:** None to this repository's wording; César Reyes is told of the changes on the pull request.
- **Lessons or limitations:** A sentence true before the deploy ("no server is deployed yet") outlives it unless the deploy's own change rereads the README.

### 55. The review of pull request 34: the log's counts and the domain diagram brought up to date (2026-12-11, César Sánchez)

- **Task:** Apply César Reyes's notes on pull request 34 and check whether every diagram of both repositories is still true to the code.
- **Branch / PR:** `docs/review-notes-cesar-sanchez`, merged into `develop`
- **Tool:** Claude Code, `claude-opus-5-5`.
- **Prompt:** "Check PRs for comments and requests, both game and backend", then "What are the things to fix? Enumerate them", then "Apply the fixes and check each diagram and if it remains true".
- **Result:** In the mistakes by kind, the "Claims not checked" row credits Claude with 4 and the summary and the Quality paragraph count them again; entry 54's lesson loses its "(draft)" mark; the AI-assisted share is measured again at `42e4b79`: 123 of 124 commits and 14,121 lines, here and in the README. Of the five diagrams and the README's two, only the domain class diagram was out of date: `PendingLevelContentPolicy` was still labeled a temporary placeholder, and is now `<<Null Object · Sort, out of scope>>`, as the README's Strategy row describes it.
- **Verification:** Documentation only. A script compared every class, member and type parameter the diagrams draw with the declarations under `src/`; its two flags were its own parsing mistakes, read by hand. The use cases' constructors were read against the application diagram's arrows. The share was measured with the method this file describes, which gives back the old figure (14,116 lines) at the old commit `1cdc307`. The domain diagram's PNG was rendered again and opened whole.
- **Team changes:** None to the wording; the member chose the branch name.
- **Lessons or limitations:** A wording fix has to search the diagrams too: entry 51 changed the README and the code comment about Sort's policy, and the diagram kept the old label.

### 56. The drafted lesson of entry 55 confirmed (2026-12-11, César Sánchez)

- **Task:** César Reyes noted on pull request 35 that entry 55's lesson was still marked "(draft)".
- **Branch / PR:** `docs/review-notes-cesar-sanchez`, merged into `develop`
- **Tool:** Claude Code, `claude-opus-5-5`.
- **Prompt:** "Check now, and also he told me: Pendiente de aerolinko: "Lessons" sigue en (draft) en las entradas nuevas de AI_USAGE.md (55 en el backend, 256 en el juego). Se lo dejé en los comentarios." (Spanish: "Pending for aerolinko: 'Lessons' is still (draft) in the new AI_USAGE.md entries (55 in the backend, 256 in the game). I left it in the comments."), then, after reading both entries in full, "Yes, confirm there are no more "draft" anything".
- **Result:** Entry 55's lesson keeps its wording and no longer carries "(draft)"; the summary counts this entry.
- **Verification:** Documentation only. A search of this file, the README and `docs/` finds no "(draft)" or "to confirm" mark left; the remaining mentions describe earlier changes.
- **Team changes:** None; the member confirmed the lesson as written.
- **Lessons or limitations:** A drafted lesson is confirmed in one step when the whole entry is shown in the reply, since tool output does not reach the member's screen.

### 57. The layers diagram nested, named as in the code and brought up to date (2026-12-13, César Reyes)

- **Task:** Check the layers diagram against the code with the criteria used on the game's pull request 92, and fix what fails.
- **Branch / PR:** `docs/backend-layers-diagram-cesar-reyes`
- **Tool:** Claude Code, `claude-opus-5-5`.
- **Prompt:** "ahora el backend, revisa. ya cumple con lo que se pide con respecto a lo que vimos ahorita?" (Spanish: "Now the backend, review it. Does it meet what's asked, after what we just saw?"), then "haz el plan del backend no hace falta lo visual" ("make the backend plan, no need for the visual"), then "apruebo el plan" ("I approve the plan").
- **Result:** `layers-diagram.mmd` nests the four layers from the outside in with a legend, names the use cases and aspects in full, adds `ClientIpThrottlerGuard`, `HealthController` and `DatabaseConnection`, which came after 2026-11-30, and draws the repositories' and the error filter's imports of the domain and the repositories' allowed import of the generated `PrismaClient`. `mermaid-config.json` wraps flowchart labels at 520 px instead of 200; the class diagrams ignore it. The README's caption follows.
- **Verification:** Every class name in the source matches a declaration under `src/`; the PNG, rendered with Mermaid CLI 12.0.0, was opened whole; `class-diagram-domain.mmd` renders byte for byte the same with the old and the new config.
- **Team changes:** PENDIENTE
- **Lessons or limitations:** PENDIENTE

## Critical evaluation

### AI-assisted share of the code

Computed from git on 2026-12-11, at the tip of `develop` (commit `42e4b79`), without merge commits and without the generated Prisma client:

| Measure | AI-assisted | Total | Share |
|---|---|---|---|
| Commits with a `Co-Authored-By: Claude` trailer | 123 | 124 | 99% |
| Lines added under `src/` and `test/` by those commits | 14 121 | 14 121 | 100% |

The commit without the trailer is the repository's initial commit. The first measure, on 2026-11-27 at commit `1389952`, gave 64 of 65 commits and 10 255 of 10 255 lines.

To repeat it: `git rev-list --no-merges HEAD | wc -l` for the total, and `git log --no-merges --format=%B` searched for the trailer. "AI-assisted" means the AI wrote the first version; a member asked for it, reviewed it and approved each pull request, and the entries' **Team changes** fields record what the team changed. The figure says that the AI typed almost everything first. It does not say who decided: we chose the design and corrected the AI (the **Team changes** fields record it), but those corrections were also typed by the AI, so they count as AI lines. It also does not measure how much of the code we understand.

### Incorrect or suboptimal results

The table below holds 8 rows, each a result the AI got wrong or could have done better. Claude sorted them into two kinds, and the team confirmed them; who caught each is read from the row's own wording.

| Kind | Rows | Examples (entry) | Caught by |
|---|---|---|---|
| Claims not checked against the code or the result | 7 | A README step that fails (29); a class diagram blank below its middle, logged as checked (31); the API's address guessed from the service name (45) | Claude 5, the teammate's review 2 |
| A wrong assumption about the deploy | 1 | `trust proxy = 1`, assuming one proxy in front of Render (43) | A smoke test on the deployed API |

| Entry | What the AI produced | How the team detected it | Correction |
|---|---|---|---|
| 22 | A choice of JWT libraries whose description of `jose` was cut off and contradicted itself, hiding that `jose` is async only | The AI noticed it after the member chose `jose`, and said so | Asked again with the real trade-off; the member chose `@nestjs/jwt` and the port stayed as it was |
| 29 | A README step ("save it again with valid content") that fails, because the upsert reads every stored level first | The teammate's review of #15 | The step was removed (entry 32) |
| 31 | A class diagram blank below its middle, logged as "checked by eye" | The teammate's review of #15 | Split into one diagram per layer, each opened and checked whole (entry 32) |
| 32 | A split of the class diagram without its four generic classes, reported to the member as complete | The AI, opening the images before the commit | The script was fixed and its count compared with the source |
| 43 | `trust proxy = 1` for the rate limit, assuming one proxy in front of Render; it counted a proxy's IP | The smoke test on the deployed API: 30 log-ins mixed 401 and 429 | Counted by Cloudflare's `CF-Connecting-IP` header (entry 44) |
| 45 | The API's address guessed from the service name, `hexablock-api.onrender.com`, which is another project's | The AI, when that service's login asked for a username instead of an email | The real address, with its `-pro5` suffix, checked and written in the README |
| 54 | README claims left stale after the deploy: "no server is deployed yet", a game that calls `localhost` unless its build names the API, and a CI line without the push runs, the migrations or the database tests | Claude's audit of both repositories at César Sánchez's request | Rewritten against `ci.yml` and the game's `main.dart` (entry 54) |
| 51 | The Sort wording fixed in the README and the code comment, but the domain class diagram still labeling `PendingLevelContentPolicy` a temporary placeholder | Claude, checking every diagram at César Sánchez's request (entry 55) | Relabeled as the Null Object for Sort, out of scope (entry 55) |

### Team reflection

The game's log has the [full reflection](https://github.com/grupo-13-dds/hexablock-game/blob/main/AI_USAGE.md#team-reflection), written by the same team. This one keeps its view and adds what the backend showed.

**Productivity.** AI made us faster once the design came from us. The first domain came with Domain-Driven Design vocabulary we had not asked for, and had to be redesigned (entry 5). After that, the layers, the per-game variability and the test architecture were our decisions, and the AI planned each large task in plan mode and built it from the plan we approved. The slow parts were still the decisions themselves: the persistence tools (entry 21), the test architecture (entries 34 and 48) and the deploy (entries 42 to 44).

**Quality.** Seven of the 8 mistakes in this log are claims not checked against the code or the result: Claude caught five and the teammate's review the other two. The eighth, a wrong assumption about Render's proxies, only showed up in a smoke test on the deployed API, and the review of its fix found one more hole (entry 47). What held the quality was rule 3: a check counts only once it has run on disk, plus the review of every pull request.

**Learning.** Because the team answers for every line (§7.1), AI mostly taught us by making us defend each choice, and its explanations taught us something only when we challenged them. The tests show it here: we rewrote them against the class solution (entry 48) until we could explain each `given` and `when`.

**Our take.** AI works very well when it follows a design and rules of your own. Used for quick results, it hides mistakes and bad design under fancy names. We would keep designing before prompting and refusing claims nobody checked.
