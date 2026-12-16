# Delamain

**Delamain** is a TypeScript toolkit for running AI coding agents as a disciplined engineering process instead of a pile of ad-hoc prompts. It is one pnpm monorepo with two complementary halves:

| | **Harness** — `dlm` | **Orchestrator** — `dlm-flow` |
| --- | --- | --- |
| npm | [`delamain`](https://www.npmjs.com/package/delamain) · source in [`packages/harness`](packages/harness) | [`delamain-flow`](https://www.npmjs.com/package/delamain-flow) · source in [`packages/cli`](packages/cli) + `core`, `planner`, `runner`, `context`, `capability-resolver`, … |
| Job | Installs and governs a versioned agent setup **inside each repository**: skills, rules, hooks, DAG workflows, cross-runtime handoffs, telemetry. | **Plans and executes** work: turns a feature description into epics/tasks, resolves the skills/MCPs each task needs, budgets context, and drives agents through a pipeline. |
| Runtimes | Claude Code, OpenAI Codex CLI, Google Antigravity (`agy`), Orca | Any provider behind the `AIProvider` port (Antigravity and a deterministic mock ship today) |
| State | `.agents/`, `CLAUDE.md`, `AGENTS.md`, `.ai-harness-state/` | `.ai-platform/` |

Use the harness alone to give every agent runtime the same rules, skills, and workflows in a repo; add the orchestrator when you want Delamain to plan and run the work itself.

> Both projects previously lived in separate repositories (`delamain` and `delamain-workflow`). They were merged here with full git history from both.

---

## Quick start

```bash
# In any repository: one command per agent runtime you use
npx delamain install claude-code      # CLAUDE.md, .claude/skills/, .claude/settings.json hooks
npx delamain install codex            # AGENTS.md, .agents/skills/, .codex/config.toml + hooks
npx delamain install agy              # AGENTS.md, .agents/skills/, .agents/rules/, .agents/hooks.json
npx delamain install all              # every runtime above

# Or install the CLIs globally
npm install -g delamain               # `dlm` (alias `delamain`): the harness
npm install -g delamain-flow          # `dlm-flow`: the orchestrator
```

`dlm install` is incremental. Running it again with another runtime adds that runtime to the existing setup and leaves your manifest settings, and any text outside the managed markers, untouched. `dlm install <runtime> --only` narrows the setup to the listed runtimes instead.

**Command names.** The `delamain` package's command is `dlm`; it is also installed as `delamain`, which is what `npx delamain …` runs. `npx -p delamain dlm …` is equivalent. The orchestrator package `delamain-flow` only provides `dlm-flow`. If `delamain --help` prints the orchestrator's help, an old `npm link` of the pre-merge orchestrator (whose command was `delamain`) is shadowing it: check with `npm ls -g --depth=0`, remove it with `npm rm -g delamain`, then reinstall.

## Contents

- [Quick start](#quick-start)
- [Requirements](#requirements)
- [Build from source](#build-from-source)
- [Using the harness (`dlm`)](#using-the-harness-dlm)
- [Using the orchestrator (`dlm-flow`)](#using-the-orchestrator-dlm-flow)
- [Delivery quality & token efficiency](#delivery-quality--token-efficiency)
- [Benchmarks](#benchmarks)
- [Repository layout](#repository-layout)
- [Architecture notes](#architecture-notes)
- [Documentation](#documentation)
- [Contributing & license](#contributing--license)

---

## Requirements

- **Node.js ≥ 22.5** for `delamain`, because the harness uses the built-in `node:sqlite` module. **Node.js ≥ 22.12** for `delamain-flow`. Tested on Node 22.17 and 26.14.
- **pnpm 9**, only for developing in this repo. It is pinned through the `packageManager` field; run `corepack enable`, or call it via `npx pnpm@9`.
- **git** on `PATH` (used for handoff verification and the per-task git plugin).
- Optional, per runtime: `claude`, `codex`, `agy`, `orca`. `dlm doctor` tells you which ones it found.

## Build from source

```bash
git clone git@github.com:luiznetojc/delamain.git
cd delamain
pnpm install
pnpm build          # builds every workspace package
pnpm test           # orchestrator suite (Vitest) + harness suite (node:test)
pnpm bench          # both benchmark suites, see below
```

| Script | What it runs |
| --- | --- |
| `pnpm build` | `tsc` in every workspace package |
| `pnpm typecheck` | strict typecheck of the harness, sources and tests |
| `pnpm test:orchestrator` | Vitest: `tests/` plus package-level tests (benchmarks excluded) |
| `pnpm test:harness` | builds `delamain`, then `node --test` over `packages/harness/tests` |
| `pnpm pack:npm` | builds everything and generates the `delamain-flow` npm package in `packages/cli/release/` |
| `node evals/quality/run.mjs` | delivery-quality & token-efficiency eval (needs `agy`), see below |
| `pnpm bench:orchestrator` | `benchmarks/delamain.bench.test.ts` |
| `pnpm bench:harness` | `packages/harness/benchmarks/harness.bench.mjs` |

Current status: **64 tests passing**: 22 Vitest tests in 8 files, plus 42 `node:test` tests. That includes end-to-end CLI tests that run against real temporary git repositories.

The examples below call the two CLIs as `dlm` and `dlm-flow`. During development, point those names at your build:

```bash
alias dlm="node $PWD/packages/harness/dist/cli/bin.js"
alias dlm-flow="node $PWD/packages/cli/dist/index.js"
alias dlm-tui="node $PWD/apps/cli/dist/index.js"
```

---

## Using the harness (`dlm`)

### 1. Install the harness into a repository

```bash
dlm install claude-code agy --cwd /path/to/repo     # per runtime (claude-code | codex | agy | all)
dlm init --profile typescript --cwd /path/to/repo   # or everything at once with an explicit profile: dotnet | node | typescript | minimal
dlm init --profile typescript --runtimes claude-code,codex --cwd /path/to/repo   # ...limited to some runtimes
dlm doctor --cwd /path/to/repo                      # runtime capabilities: declared / detected / verified
dlm validate --cwd /path/to/repo                    # manifest, lockfile, workflows, synced artifacts
```

`init` writes `.agents/harness.yaml` (the manifest you edit) and `.agents/harness.lock` (pinned skill and workflow digests). It then projects them into each runtime's native format:

- **Claude Code**: `.claude/skills/`, `.claude/settings.json` hooks, and a managed section in `CLAUDE.md`.
- **Codex**: `.agents/skills/`, `.codex/config.toml`, `.codex/hooks.json`, and a managed section in `AGENTS.md`.
- **Antigravity**: `AGENTS.md` (shared with Codex), `.agents/skills/`, `.agents/rules/`, and `.agents/hooks.json`.

Text you write outside the `<!-- dlm:managed:start/end -->` markers is never touched. Every `sync` and `upgrade` takes a backup first, and `dlm upgrade --rollback` restores it.

Keep it current with `dlm sync` (idempotent) and `dlm upgrade [--dry-run]`.

For Node/TypeScript repositories, `init` detects the package manager (`packageManager` field, then lockfile) and writes validators as `<pm> run lint|typecheck|build|test`; scripts your `package.json` does not define are added disabled. The working agreement in `CLAUDE.md`/`AGENTS.md` names the same commands. Details, monorepo advice and pnpm supply-chain settings: [docs/configuration.md](docs/configuration.md).

The hook installed for each runtime blocks destructive shell commands (recursive `rm` of `/`, `~` or `.`, force pushes and `reset --hard` on protected branches, `--no-verify`, permission bypass flags). See [docs/security.md](docs/security.md#2-runtime-hook-safety-floor), including which `node` runs it.

### 2. Workflows (declarative DAGs)

Five workflows ship by default: `feature`, `bugfix`, `refactor`, `security-review`, and `test-improvement`.

```bash
dlm workflow list
dlm workflow show feature --disable-stage architecture   # waves after an override
dlm workflow validate feature
dlm workflow run feature --experiment baseline           # executes stages, records a telemetry session
```

Example output of `workflow show` with `architecture` disabled. Dependencies are reconciled transitively, and independent stages run in parallel waves:

```text
Workflow: feature — Feature Development Workflow (v1.0.0)
Valid DAG: true
Enabled Stages (5):
  Wave 0 (SEQUENTIAL): planning[role=planner, deps=none]
  Wave 1 (SEQUENTIAL): implementation[role=implementer, deps=planning]
  Wave 2 (PARALLEL): code-review[role=reviewer, deps=implementation], security-review[role=security-auditor, deps=implementation]
  ...
```

Overrides such as `--disable-stage` and `--enable-stage` apply to a single run and never rewrite the versioned YAML. Stages marked `mandatoryGate: true` cannot be disabled, and a stage with `mandatoryWhen: { paths: [...] }` becomes such a gate whenever the change touches one of those paths (see [path-conditional gates](docs/configuration.md#3-path-conditional-mandatory-gates-mandatorywhen)). Stages name models by alias (`sonnet`, `opus`); pin exact IDs once in the manifest's `models` map ([models](docs/configuration.md#models)). To change a workflow permanently, use `dlm workflow create | enable | disable | add-stage | remove-stage`. Add `--orca-plan` to `workflow show` to compile the waves into an Orca orchestration plan.

### 3. Cross-runtime handoff (e.g. Claude Code → Codex)

```bash
# On the sending runtime
dlm handoff create \
  --from claude-code --to codex --workflow feature \
  --objective "Implement tiered discount rules" \
  --completed planning,architecture \
  --pending implementation,verification \
  --next "Implement the discount policy and run tests" \
  --run-validators

# On the receiving runtime
dlm handoff verify --run-validators      # exits 1 when the repo no longer matches the contract
dlm handoff consume latest --runtime codex
```

A handoff is written to `.ai-harness-state/handoffs/` as JSON (`latest.json`) plus Markdown (`HANDOFF-LATEST.md`). It records:

- the objective, plan, and completed and pending stages;
- the git branch and commit;
- SHA-256 digests of the files that were modified at creation time (the in-progress work);
- validator exit codes.

`verify` reports `HANDOFF_BRANCH_MISMATCH`, `HANDOFF_COMMIT_DRIFT`, `HANDOFF_FILE_HASH_DRIFT`, missing files, and failed validators.

### 4. Telemetry and experiment comparison

Every workflow run is stored in a local SQLite database (`.ai-harness-state/telemetry/telemetry.sqlite`, WAL mode, no setup required). The database:

- covers 22 canonical event types and deduplicates them by `eventId`;
- keeps skill *availability* separate from skill *invocation*;
- labels each token or cost figure with its source: `reported_exact`, `reported_estimated`, `heuristic_estimated`, or `unknown`.

```bash
dlm session list
dlm session show <session-id>
dlm analytics report --format markdown
dlm analytics report --experiment baseline,lean    # cohort comparison with explicit statistical caveats
```

---

## Using the orchestrator (`dlm-flow`)

```bash
cd /path/to/repo
dlm-flow init          # creates .ai-platform/ (backlog, running, done, failed, review, …) + config.yaml
dlm-flow doctor        # checks .ai-platform, config.yaml, provider CLI on PATH

# These three call the configured LLM provider (default: the `agy` CLI)
dlm-flow feature "Add CSV export to the invoices page"   # epics + tasks into .ai-platform/backlog
dlm-flow plan "CSV export"                               # architectural design doc
dlm-flow run                                             # executes backlog tasks with a live TUI

dlm-flow status | tasks | logs | watch | pause | resume
dlm-flow providers | agents | capabilities
```

The interactive Ink dashboard is available as `dlm-tui` (built from `apps/cli`).

### Configuration

Configuration is resolved in cascade, with local settings overriding global ones: `~/.delamain/config.yaml` first, then `<repo>/.ai-platform/config.yaml`.

```yaml
provider: antigravity   # or mock, or your own adapter
version: 1.0
```

Capability rules in `.ai-platform/capabilities/rules.yaml` choose the skills and MCPs for each task:

```yaml
rules:
  - name: Backend Node.js
    match:
      language: typescript
      tags: [backend]
    skills: [backend-node, clean-architecture]
    mcps: [filesystem, git]
```

Pipelines are plain YAML. See [`examples/workflow.yaml`](examples/workflow.yaml):

```yaml
workflow: [Planner, Developer, Reviewer, Tester, Documenter]
```

### Guardrails

| Layer | Mechanism |
| --- | --- |
| `WorkflowEngine` | A failing agent stops the pipeline and emits `WorkflowFailed`, so later stages never run on broken state. |
| `StateManager` | Disk-backed state machine (`backlog → running → done`). Failed tasks are quarantined in `failed/` and can move to `review/`, or be controlled with `pause`/`resume`. |
| `CapabilityValidator` | Pre-flight check of required skills, transitive dependencies, and MCPs. A failure emits `CapabilityValidationFailed` with remediation commands. |
| `Validator` gate | After each task, `TaskRunner` runs the project's own `lint`, `typecheck`, `test`, and `build` scripts (only the ones defined; npm, pnpm, or yarn is detected from the lockfile). If a script fails, the task goes to `failed/` and nothing is committed. The agent's changes stay in the working tree for review, and the output is written to `.ai-platform/logs/<TASK>.validation.log`. |
| `BudgetManager` | Per-role token budgets (Planner 15%, Architect 20%, Backend 35%, Reviewer 15%, Tester 15%) with a 10% emergency reserve. |

### End-to-end run with Antigravity (`agy`)

This is a real run, not a mock. The example project [`packages/harness/examples/ts-project`](packages/harness/examples/ts-project) was copied into a disposable git repo and driven by `agy` 1.5.25 through the default `AntigravityProvider`.

```bash
dlm-flow init
dlm-flow feature "Add optional percentage discount support to calculateInvoiceTotalCents in src/invoice.ts: \
  a discountBps parameter applied to the subtotal before tax, validated to 0..10000, with unit tests in test/invoice.test.ts"
dlm-flow plan "Pre-tax percentage discount (discountBps) for calculateInvoiceTotalCents"
dlm-flow run    # executed through the same TaskRunner, headless
```

| Step | Wall time | Outcome |
| --- | --- | --- |
| `feature`: 10-stage planning pipeline (analyze → epics → tasks → dependencies → priorities → acceptance criteria → schedule → roadmap → validate → save) | 143 s | 1 epic, 2 tasks with concrete acceptance criteria, `TASK-002 → TASK-001` dependency, correct affected files |
| `plan`: architectural design doc | 107 s | 311-line `.ai-platform/docs/plan.md` (API, order of operations, worked examples, compatibility matrix) |
| `run` TASK-001: implement `discountBps` | 98.7 s | `src/invoice.ts` +17/−4, tests added; task → `done/`, auto-commit |
| `run` TASK-002: discount test suite | 114.9 s | `test/invoice.test.ts` expanded; task → `done/`, auto-commit |
| **Total** | **~7.7 min** | |

Verification after the run, done outside Delamain:

| Check | Result |
| --- | --- |
| `npm test` in the target project | **10/10 passing** (the project started with 2 tests) |
| `npm run typecheck` | passing |
| Independent spot-checks (back-compat, 10% off + 10% tax = 2970, 100% off = 0, invalid inputs `-1`, `10001`, `NaN`, `Infinity` throw) | **8/8 passing** |
| Git history | one commit per task (`chore: finish task TASK-00N.md`) |

What this run showed:

- **No quality gate before commit (now fixed).** At the time of this run, the runner marked a task `done` and committed as soon as the provider exited with code 0. The code was correct, but only the manual checks above proved it. The runner now runs the project's own quality gate before every commit (see [Guardrails](#guardrails)). A follow-up task on the same project (`formatInvoiceTotal`, 98.4 s) went through the new gate with real `agy` (`npm run typecheck` ✓ → `npm run test` 16/16 ✓ → `npm run build` ✓) and was committed only after all three passed.
- **No rules, no capabilities.** With no `.ai-platform/capabilities/rules.yaml`, the Capability Resolver selected no skills and no MCPs (`Skills=[]`).
- **Model time dominates.** Each step costs about 100–145 s of `agy` time, compared with microseconds of Delamain overhead (see [Benchmarks](#benchmarks)).

### Adding a provider

`packages/core` has no LLM SDK dependency. To add a provider (Claude Code, Codex, Copilot, an HTTP API, a local model), implement the `AIProvider` port:

```ts
import { AIProvider, AgentContext, Task, TaskResult } from '@delamain/core';

export class MyCLIProvider implements AIProvider {
  name = 'MyCLIProvider';
  async execute(prompt: string): Promise<string> { /* call your CLI or API */ return '...'; }
  async newSession(projectId: string) { return `session-${projectId}`; }
  async closeSession() {}
  async uploadContext() {}
  async executeTask(task: Task, _ctx: AgentContext): Promise<TaskResult> {
    return { success: true, output: await this.execute(task.description) };
  }
  async getStatus() { return 'idle' as const; }
  async cancel() {}
}
```

See [`packages/providers/mock-provider`](packages/providers/mock-provider) for a complete, deterministic reference.

---

## Delivery quality & token efficiency

Speed of the orchestration code says little about whether agents *deliver*. This eval gives the **same coding tasks** to the same agent, with and without the harness, and scores what comes back.

**Setup** ([`evals/quality`](evals/quality)):

- **Agent:** Antigravity CLI (`agy` 1.5.25) in print mode, one fresh git repo per run.
- **Fixture:** the TypeScript project in [`packages/harness/examples/ts-project`](packages/harness/examples/ts-project).
- **Tasks:** 3 fully specified feature tasks: a pre-tax discount, locale-independent currency formatting, and exact installment splitting.
- **Repetitions:** 2 per task and arm, with arms interleaved so provider drift hits them equally.
- **Arms:**
  - `baseline`: the agent alone.
  - `harness-v1`: after `dlm install agy`, using the original instruction template.
  - `harness-lean`: after `dlm install agy`, using the current template.
- **Quality:** **hidden acceptance tests** (13 in total, validated against a reference solution) are copied in *after* the agent finishes. The project's own tests and typecheck must also pass, and every file the agent touched outside the task's scope is counted.
- **Efficiency:** read from `agy --output-format json` (tokens, thinking, cache reads, duration).

| Arm | Runs | Hidden acceptance tests | Project tests + typecheck | Tests written | Out-of-scope files | Context processed¹ | Output + thinking | Time to deliver (median) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| baseline | 6 | **100%** (6/6 runs) | 100% | 4.7 | 0 | 214k | 5.0k | 50 s |
| harness-v1 | 6 | **100%** | 100% | 5.5 | 0 | 453k (+111%) | 10.9k | 95 s (+90%) |
| **harness-lean** (current) | 6 | **100%** | 100% | 4.7 | 0 | **241k (+12%)** | **6.1k** | **52 s (+5%)** |

¹ Fresh input tokens plus prompt-cache reads, which is what the model actually reads. Raw `input+output` totals swing widely between identical runs depending on cache state (18k to 56k across baseline runs), so they are not used for comparison.

**What we learned**

- **The eval found a real cost problem, and fixing it was measurable.** The v1 instructions made the agent run `dlm handoff verify`, `dlm workflow show`, and `dlm validate` on *every* task. That doubled context and time without improving quality. The current template verifies a handoff only when one exists and names the project's validation commands directly. That cut **47% of context and 45% of time versus v1**, and the 100% acceptance rate held.
- **On small, fully specified tasks the agent already delivers perfectly on its own.** Every arm passed every hidden test, so here the harness costs about +12% context and +5% time and buys consistency: the same rules, skills, and validation commands in every runtime. These tasks cannot show a quality *gain*. Measuring that needs harder or underspecified tasks, which the eval is built to take (add a `tasks/<id>.json` plus a hidden test).
- **Time is dominated by the model.** Two runs, one per arm, stalled on the provider side; `agy` itself reported 27 and 90 minutes. That is why time is reported as a median.

Reproduce it with `pnpm build && node evals/quality/run.mjs --reps 2`, then summarize with `node evals/quality/summarize.mjs evals/quality/results/<file>.json`. Raw per-run results, including token breakdowns and changed files, are in [`evals/quality/results/`](evals/quality/results).

## Benchmarks

Micro-benchmarks of Delamain's own overhead, reproducible with `pnpm bench`. They measure orchestration, validation, persistence. LLM latency is excluded, and in real runs it dominates by several orders of magnitude.

**Environment:** Apple M1 Max · macOS 27.2 · Node.js v22.17.1 · Vitest 1.6.1 · 2026-12-09

### Orchestrator (`pnpm bench:orchestrator`)

| Scenario | Metric | Result |
| --- | --- | --- |
| `WorkflowEngine`: 5-agent YAML pipeline, 12 events/run, n=1,000 | orchestration latency | avg **0.065 ms** (p50 0.051, p95 0.111, p99 0.301), **~15,400 workflows/s** |
| `RuleEngine`: 50 YAML rules, n=5,000 | per evaluation | avg **0.95 µs** (p95 0.96 µs), **~1.06 M evals/s** |
| `CapabilityResolver`: cold repo+env scan (n=10) vs cache hit (n=5,000) | cold vs cached | **84.17 ms → 7.45 µs** (~11,300× faster on cache hit) |
| `ContextCompressor`: multi-handoff payload with repeated rules/ADRs | estimated tokens | **696 → 245** (−64.8%) |
| `FileSelectionEngine`: 500-file simulated monorepo | files in scope | **500 → 6** (−98.8%) |
| `ContextManager.assembleContext`, n=1,000 | assembly latency | avg **11.43 µs** (p95 11.87 µs) |
| `MemoryEventBus`: 5 subscribers, n=10,000 events | throughput | **~1.08 M events/s** (~5.39 M deliveries/s) |

### Harness (`pnpm bench:harness`)

| Scenario | Metric | Result |
| --- | --- | --- |
| `validateAndPlan`: built-in `feature` workflow (6 stages), n=5,000 | schema + DAG checks + wave planning | avg **36.5 µs** (p95 42.0 µs), ~27,400 plans/s |
| `validateAndPlan` + per-task override (disable `architecture`), n=5,000 | with transitive dependency reconciliation | avg **35.1 µs** (p95 39.1 µs) |
| `validateAndPlan`: synthetic 200-stage DAG (20 waves), n=500 | stress test | avg **1.13 ms** (p95 1.34 ms) |
| `dlm init` (typescript profile, empty repo), n=20 | manifest + lockfile + 3 runtime projections | avg **16.3 ms** (p50 14.8, p95 36.8) |
| `TelemetryStore` (SQLite WAL) | ingestion | **~16,400 events/s** (10,000 events in 610 ms) |
| `TelemetryStore`: same `eventId` emitted 1,000× | idempotency | **1 row stored**, ~54,900 checks/s |
| `TelemetryStore.getSessionEvents` (10,001 rows), n=50 | read | avg **13.8 ms** |
| `HandoffManager.createHandoff`: git repo, 50 tracked files, n=20 | git inspection + SHA-256 of 50 files | avg **41.9 ms** (p95 45.8 ms) |
| `HandoffManager.verifyHandoff`, n=20 | live repo check | avg **35.0 ms** (p95 38.0 ms); tamper correctly detected |

**How to read these numbers.** They are single-machine micro-benchmarks, not load tests. `CapabilityResolver` cold-scan time and handoff times depend on disk and `git` speed. The orchestrator's token counts come from a heuristic estimator, not a provider tokenizer. The harness suite also checks its own correctness and exits non-zero if any check fails: handoff consistency, tamper detection, deduplication, and DAG validity.

---

## Repository layout

```text
delamain/
├── packages/
│   ├── harness/               # `dlm`: manifest/lockfile, runtime adapters, DAG engine, handoffs, telemetry
│   │   ├── src/{core,adapters,workflow,persistence,telemetry,analytics,cli}/
│   │   ├── skills/ workflows/ profiles/ templates/ hooks/ scripts/ schemas/
│   │   ├── examples/{ts-project,dotnet-project}/   # real target projects used in e2e tests
│   │   ├── tests/             # node:test suites
│   │   └── benchmarks/
│   ├── core/                  # domain, WorkflowEngine, PromptBuilder, MemoryEventBus (no LLM coupling)
│   ├── planner/               # feature analyzer, epic/task/roadmap generators, scheduler
│   ├── runner/                # TaskRunner, disk-backed StateManager
│   ├── context/               # ContextManager, BudgetManager, ContextCompressor, FileSelectionEngine
│   ├── capability-resolver/   # project/env analyzers, RuleEngine, validator, cache
│   ├── config/                # ConfigResolver (local > global)
│   ├── cli/                   # `dlm-flow`
│   ├── agents/base-agent/     # BaseAgent, PlannerAgent, DeveloperAgent
│   ├── providers/             # antigravity-provider, mock-provider
│   ├── plugins/               # validator, git-manager, storage-sqlite
│   ├── dashboard/ shared/
├── apps/
│   ├── cli/                   # `dlm-tui`: Ink terminal dashboard
│   └── dashboard/             # Fastify dashboard API (experimental)
├── tests/                     # orchestrator Vitest suites
├── benchmarks/                # orchestrator benchmark suite
├── examples/workflow.yaml
├── docs/                      # architecture, CLI, configuration, security, telemetry, ADRs
│   └── orchestrator/          # orchestrator-specific docs
└── .agents/ .claude/ .codex/ AGENTS.md CLAUDE.md   # this repo dogfoods its own harness
```

## Architecture notes

- **Ports & adapters throughout.** The harness has one adapter per agent runtime (`src/adapters/`) and reports each capability at three levels: *declared*, *detected*, and *verified*. The orchestrator has one adapter per LLM provider behind `AIProvider`.
- **No competing scheduler.** When Orca is installed, the harness compiles workflow waves into Orca dispatch plans instead of scheduling agents itself ([ADR-002](docs/decisions/002-declarative-dag-and-orca-bridge.md)).
- **Minimal dependencies in the harness.** Its only runtime dependency is `yaml`. It uses Node's native SQLite ([ADR-001](docs/decisions/001-typescript-and-native-sqlite.md)).
- **Verifiable over trusted.** A handoff is a contract the receiving agent checks against the live repo, not a note it has to trust ([ADR-003](docs/decisions/003-verifiable-handoff-contract.md)).

## Documentation

- Harness: [architecture](docs/architecture.md) · [CLI reference](docs/cli.md) · [configuration](docs/configuration.md) · [runtime compatibility](docs/runtime-compatibility.md) · [telemetry](docs/telemetry.md) · [security](docs/security.md) · [roadmap](docs/roadmap.md) · [ADRs](docs/decisions/) · [prior art](docs/research/prior-art.md)
- Orchestrator: [overview](docs/orchestrator/index.md) · [capability resolver](docs/orchestrator/capability-resolver.md) · [TUI architecture](docs/orchestrator/cli/ARCHITECTURE.md) · [TUI development guide](docs/orchestrator/cli/DEVELOPMENT_GUIDE.md)

## Contributing & license

See [CONTRIBUTING.md](CONTRIBUTING.md) and [CHANGELOG.md](CHANGELOG.md). Before opening a PR, run `pnpm build && pnpm test`.

MIT. See [LICENSE](LICENSE).
