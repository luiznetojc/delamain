# Delamain — Provider-Agnostic AI Engineering Orchestrator

**Delamain** is a modular AI agent orchestration platform for software engineering, built in TypeScript (`pnpm` monorepo) following **Clean Architecture** and **Hexagonal Architecture (Ports & Adapters)**.

Delamain decouples your **engineering workflow** from the **underlying AI tool**. Whether your team runs steps with **Claude Code, GitHub Copilot, OpenAI Codex, Antigravity, or a local model**, planning, capability resolution (Skills & MCPs), context budgeting, remediation gates, and validation work the exact same way.

---

## Why Delamain?

Modern engineering teams switch between coding agents and LLMs constantly. The bottleneck is no longer the model itself — it is **operational vendor lock-in**: every tool enforces its own rules format, skills, MCP setup, context handling, and execution flow.

Delamain adds a deterministic engineering orchestration layer above your AI providers:

- **Provider-Agnostic (`AIProvider` Port):** `packages/core` has zero dependencies on any LLM SDK. Swapping providers is a single configuration change (`config.yaml`).
- **Declarative YAML Workflows + Event-Driven Core:** Multi-agent pipelines (`Planner → Architect → Developer → Reviewer → Tester`) coordinated via `WorkflowEngine` and `MemoryEventBus`.
- **Automatic Capability Resolver:** Analyzes project structure and local environment to automatically select **Skills** and **MCPs** per task via YAML rules — with deterministic caching and pre-flight validation.
- **Token-Aware Context Engine:** Per-role token budgeting (`BudgetManager`), context deduplication (`ContextCompressor`), relevant file filtering (`FileSelectionEngine`), and execution telemetry (`ContextTelemetry`).
- **Built-in Remediation & Guardrails:** Failure gates, task quarantine, environment diagnostics, and automated build/lint/test validation before commits.

---

## Monorepo Architecture

```text
delamain-workflow/
├── README.md
└── delamain/
    ├── apps/
    │   ├── cli/                        # Interactive TUI (React/Ink)
    │   └── dashboard/                  # Dashboard API (Fastify) & UI components
    ├── packages/
    │   ├── core/                       # Pure domain, WorkflowEngine, PromptBuilder, EventBus
    │   ├── agents/base-agent/          # BaseAgent, PlannerAgent, DeveloperAgent
    │   ├── capability-resolver/        # Project/Env Analyzers, RuleEngine, Validator, Cache
    │   ├── context/                    # ContextManager, BudgetManager, ContextCompressor, Telemetry
    │   ├── config/                     # ConfigResolver (local > global precedence)
    │   ├── planner/                    # FeatureAnalyzer, Epic/Task/Roadmap Generators, Scheduler
    │   ├── runner/                     # TaskRunner & StateManager (backlog/running/done/failed/review)
    │   ├── providers/
    │   │   ├── antigravity-provider/   # Antigravity CLI adapter
    │   │   └── mock-provider/          # Deterministic mock adapter for testing
    │   ├── plugins/
    │   │   ├── validator/              # Quality gate (lint + test + build)
    │   │   ├── git-manager/            # Traceable per-task auto-commit
    │   │   └── storage-sqlite/         # SQLite persistence adapter
    │   ├── cli/                        # Main CLI (`delamain`)
    │   ├── dashboard/                  # Metrics/dashboard package
    │   └── shared/                     # Shared utilities
    ├── examples/workflow.yaml          # Sample declarative pipeline
    ├── tests/                          # Unit & integration test suite (Vitest)
    ├── benchmarks/                     # Reproducible benchmark suite
    └── docs/                           # Detailed technical documentation
```

---

## Setup Guide

### 1. Prerequisites

- **Node.js** `>= 20.x` (tested on `v22.17.1`)
- **pnpm** `>= 9.x` (`corepack enable` or `npm install -g pnpm`)
- **Git** installed and available in `PATH`

### 2. Clone & Install Dependencies

```bash
git clone https://github.com/luiznetojc/delamain-workflow.git
cd delamain-workflow/delamain
pnpm install
```

### 3. Build the Monorepo

```bash
pnpm run build
```

To typecheck individual packages:

```bash
npx tsc -p packages/core/tsconfig.json --noEmit
npx tsc -p packages/cli/tsconfig.json --noEmit
```

### 4. Configuration (Global & Local Precedence)

`ConfigResolver` loads configuration in cascade — **local** repository settings override **global** defaults:

1. **Global:** `~/.delamain/config.yaml`
2. **Local:** `<project>/.ai-platform/config.yaml`

Example `.ai-platform/config.yaml`:

```yaml
version: "1.0"
provider: antigravity # or mock / custom adapter (claude-code, codex, copilot, etc.)
```

### 5. Configure Capability Rules (Skills & MCPs)

Define rules in `.ai-platform/capabilities/rules.yaml` so the **Capability Resolver** automatically activates the right Skills and MCPs for each task:

```yaml
rules:
  - name: Backend Node.js
    match:
      language: typescript
      tags:
        - backend
    skills:
      - backend-node
      - clean-architecture
    mcps:
      - filesystem
      - git
```

### 6. Define a Declarative Workflow

Create or customize `workflow.yaml` (see `delamain/examples/workflow.yaml`):

```yaml
workflow:
  - Planner
  - Developer
  - Reviewer
  - Tester
  - Documenter
```

### 7. Verify Environment & Run the CLI

After building, run environment diagnostics and CLI commands:

```bash
# Run sanity checks (.ai-platform, config.yaml, provider CLI)
node packages/cli/dist/index.js doctor

# Initialize .ai-platform workspace structure in the current project
node packages/cli/dist/index.js init

# Planning & execution lifecycle
node packages/cli/dist/index.js analyze
node packages/cli/dist/index.js feature
node packages/cli/dist/index.js plan
node packages/cli/dist/index.js run

# Operations, control & observability
node packages/cli/dist/index.js status
node packages/cli/dist/index.js tasks
node packages/cli/dist/index.js pause
node packages/cli/dist/index.js resume
node packages/cli/dist/index.js watch
node packages/cli/dist/index.js logs
node packages/cli/dist/index.js providers
node packages/cli/dist/index.js agents
node packages/cli/dist/index.js capabilities
```

> **Tip:** To expose `delamain` globally during local development, run `pnpm link --global` inside `delamain/packages/cli`.

### 8. Start the Dashboard API

```bash
cd apps/dashboard
pnpm run dev
```

---

## Remediation & Guardrails

Delamain treats agent failures as first-class states in the engineering pipeline:

| Layer | Mechanism | Remediation Behavior |
| --- | --- | --- |
| **WorkflowEngine** | Failure Gate (`WorkflowFailed`) | If any agent returns `success: false`, execution halts immediately, emits `WorkflowFailed` with `step` and `error`, and prevents downstream stages from running on broken state. |
| **StateManager** | Disk-Backed State Machine | Deterministic transitions: `backlog → running → done`. Failed tasks are quarantined in `failed/` and can be routed to `review/` or controlled via `pause` / `resume`. |
| **CapabilityValidator** | Pre-flight Skills & MCP Check | Validates required skills, transitive dependencies, and MCPs before execution; emits `CapabilityValidationFailed` with actionable CLI remediation commands (`platform skills add ...`, `platform mcps add ...`). |
| **Validator Plugin** | Quality Gate (`lint && test && build`) | Verifies codebase health before `GitManager` performs traceable task auto-commits. |
| **BudgetManager** | Per-Role Token Reserve | Allocates context budgets by role (`Planner 15%`, `Architect 20%`, `Backend 35%`, `Reviewer 15%`, `Tester 15%`) with a **10% emergency reserve** to prevent silent context overflow. |
| **CLI Doctor** | Sanity Checks (`delamain doctor`) | Diagnoses `.ai-platform`, `config.yaml`, and provider binaries in `PATH`. |

---

## Adding a New Provider (Claude Code, Codex, Copilot, etc.)

Because the Core strictly follows Ports & Adapters, adding any coding agent or LLM requires implementing the `AIProvider` interface from `packages/core` — without touching a single line of the workflow engine:

```ts
import { AIProvider, AgentContext, Task, TaskResult } from '@prompt-mestre/core';

export class CustomCLIProvider implements AIProvider {
  name = 'CustomProvider';

  async execute(prompt: string): Promise<string> {
    // Invoke Claude Code CLI, Codex CLI, Copilot CLI, HTTP API, or a local model
    return '...';
  }

  async newSession(projectId: string) { return `session-${projectId}`; }
  async closeSession() {}
  async uploadContext() {}
  async executeTask(task: Task, context: AgentContext): Promise<TaskResult> {
    const output = await this.execute(task.description);
    return { success: true, output };
  }
  async getStatus() { return 'idle' as const; }
  async cancel() {}
}
```

---

## Tests & Reproducible Benchmarks

### Running Locally

Inside `delamain/`:

```bash
# Run full unit & integration test suite
pnpm run test

# Run reproducible performance & efficiency benchmarks
pnpm run bench
```

### Measured Results

> **Environment:** Node.js `v22.17.1` | macOS `darwin (arm64)` | Vitest `1.6.1`
> **Test Suite:** `7/7` suites passing (`15/15` green tests covering provider-agnostic workflow execution, failure gates, capability validation, context compression, and task state quarantine).

| Module / Scenario | Metric | Result |
| --- | --- | --- |
| **WorkflowEngine** (5-agent YAML pipeline, 12 events/run, `n=1,000`) | Pure orchestration latency (excl. LLM network) | `avg 0.071 ms` (`p50 0.053 ms`, `p95 0.123 ms`) — **~14,065 workflows/s** |
| **RuleEngine** (50 YAML rules evaluation, `n=5,000`) | Latency per evaluation | `avg 0.89 µs` (`p95 0.92 µs`) — **~1.12M evals/s** |
| **CapabilityResolver** (Cold repo+env scan `n=10` vs `CapabilityCache` `n=5,000`) | Cold vs Cache Hit | `83.48 ms` → `7.64 µs` (**~10,929× faster** on cache hit) |
| **ContextCompressor** (multi-handoff payload with repeated rules/ADRs) | Estimated token reduction | `696 → 245 tokens` (**-64.8% tokens**) |
| **FileSelectionEngine** (500-file simulated monorepo) | Scanned file surface reduction | `500 → 6 files` (**-98.8% files**) |
| **ContextManager** (`assembleContext` end-to-end, `n=1,000`) | Assembly latency | `avg 11.75 µs` (`p95 12.50 µs`) |
| **MemoryEventBus** (5 concurrent subscribers, `n=10,000` events) | Event throughput | `9.71 ms` total — **~1.03M events/s** (**~5.15M deliveries/s**) |

---

## Documentation

- [Overview & Architecture](delamain/docs/index.md)
- [Capability Resolver](delamain/docs/capability-resolver.md)
- [CLI Architecture](delamain/docs/cli/ARCHITECTURE.md)
- [CLI Development Guide](delamain/docs/cli/DEVELOPMENT_GUIDE.md)
- [Contributing](delamain/CONTRIBUTING.md)

## License

MIT — see [LICENSE](delamain/LICENSE).
