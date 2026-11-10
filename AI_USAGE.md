# AI Usage

**Repository:** hexablock-backend — HexaBlock Suite REST API (NestJS)
**Course:** Desarrollo de Software, UCAB, NRC 15671
**Last updated:** 2026-11-10

How the team used AI tools on this repository, as the assignment's section 7.2 requires. The team is responsible for all delivered code, whatever wrote it (§7.1). The game client keeps its own log in [hexablock-game/AI_USAGE.md](https://github.com/grupo-13-dds/hexablock-game/blob/main/AI_USAGE.md).

## Tools

| Tool | Version or model | Role in our workflow | Used by |
|---|---|---|---|
| Claude (Anthropic), claude.ai project with Claude Code | Sonnet 5.5 and Opus 5.5 | Comparing documentation formats and writing this repository's documentation skeleton, reviewed by the member | César Reyes |

## How we work with AI

| Role | Who | What it does |
|---|---|---|
| Orchestrator | The member who runs the session | Decides the design, writes the requests, reviews every result and approves every push and pull request |
| Writer | A Claude session | Writes code, tests and documentation from the member's request |
| Reviewer | A second Claude session or subagent without the writer's context, when the risk is high | Reviews the change against the assignment and the team's rules |

Rules:

1. Architecture, generics, patterns and principles are decided by the team; the AI proposes and implements (§7.3).
2. Every change reaches `main` through a pull request that a member reviews.
3. An agent's report is not evidence: the checks are run on disk, and their result goes in the entry's **Verification** field.
4. No credentials, keys or personal data in prompts or in this file.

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
- **Lessons or limitations:** PENDING (to be written by the member).

## Critical evaluation

### AI-assisted share of the code

No code in this repository yet. The share will be computed from git: lines added by commits with a `Co-Authored-By: Claude` trailer against all lines added under `src/` and `test/`.

### Incorrect or suboptimal results

| Entry | What the AI produced | How the team detected it | Correction |
|---|---|---|---|

### Team reflection

_To be written by the team before delivery: the effect of AI on productivity and code quality (§7.2)._
