# Delamain — AI Development Platform

TypeScript monorepo (`pnpm`) for **Delamain**, a modular and provider-agnostic AI agent orchestration platform for software engineering (Clean Architecture + Ports & Adapters).

> For the full overview, architecture, remediation mechanisms, and benchmark results, see the [root README](../README.md).

## Quick Setup

```bash
# 1. Install dependencies (Node >= 20, pnpm >= 9)
pnpm install

# 2. Build all workspace packages
pnpm run build

# 3. Run automated tests (Vitest)
pnpm run test

# 4. Run reproducible benchmarks
pnpm run bench

# 5. Diagnose local environment via CLI
node packages/cli/dist/index.js doctor
```

## Monorepo Structure

- `packages/core`: Domain models, `WorkflowEngine`, `PromptBuilder`, `MemoryEventBus` (zero LLM coupling).
- `packages/capability-resolver`: Automatic Skill and MCP resolution via YAML rules, caching, and pre-flight validation.
- `packages/context`: `ContextManager`, `BudgetManager`, `ContextCompressor`, `FileSelectionEngine`, and telemetry.
- `packages/planner`: Breaks features into epics, tasks, dependencies, priorities, and roadmaps.
- `packages/runner`: `TaskRunner` and disk-backed `StateManager` (`backlog → running → done | failed → review`).
- `packages/providers/*`: Swappable provider adapters (`antigravity-provider`, `mock-provider`).
- `packages/agents/*`: Specialized agents (`PlannerAgent`, `DeveloperAgent`, `BaseAgent`).
- `packages/plugins/*`: `Validator` (`lint + test + build`), `GitManager`, and `SQLiteStorage`.
- `packages/cli` & `apps/cli`: Main CLI (`delamain`) and interactive TUI.
- `apps/dashboard`: Dashboard API (Fastify).

## Documentation

See [docs/index.md](docs/index.md) and [docs/capability-resolver.md](docs/capability-resolver.md).

## License

MIT License — see [LICENSE](LICENSE).
