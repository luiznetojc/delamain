# CHANGELOG

## [Unreleased] - 2026-12-09

### Changed
- Merged `delamain-workflow` (the orchestrator) into this repository, keeping the git history of both projects. The repo is now a single pnpm workspace.
- The harness moved to `packages/harness` and was renamed `@delamain/harness`. Its CLI is `dlm`; the `delamain` bin alias was removed.
- The orchestrator CLI is now `@delamain/orchestrator-cli` with the bin `dlm-flow`. The Ink TUI bin is now `dlm-tui` (previously `platform`).
- Orchestrator CLI messages and LLM prompts translated to English.

### Added
- Harness benchmark suite (`packages/harness/benchmarks/harness.bench.mjs`). Root scripts `pnpm test` and `pnpm bench` now run both halves of the repo.
- Regression test for `dlm-flow init` config generation.
- README section with a real end-to-end run against Antigravity (`agy`): planning, design doc, task execution, and independent verification.

### Fixed
- Orchestrator build failure on a fresh clone: three packages imported the old `@prompt-mestre/core` name.
- `dlm-flow init` wrote literal `\n` sequences into `config.yaml`, which corrupted the `provider` value.
- Harness `test` script failed on Node < 22.18 because `.ts` tests were loaded without `--experimental-strip-types`.
- Benchmark output used the machine's locale for number formatting; it is now always `en-US`.
- `dlm-flow run` committed every task without validating it. `TaskRunner` now runs the project's `lint`/`typecheck`/`test`/`build` scripts before marking a task done; on failure the task is quarantined in `failed/`, nothing is committed, and the log goes to `.ai-platform/logs/`.
- `Validator` always ran `pnpm run lint && pnpm run test && pnpm run build`, which failed on any npm or yarn project and on any project without a `lint` script. It now detects the package manager and runs only the scripts that exist.
- `GitManager` built shell command strings from task names and commit messages (command injection risk). It now calls `git` with an argument array.
- Harness docs: corrected handoff flags (`--completed`, `--pending`, `--next`), stage IDs, and artifact paths.

## [1.0.0] - 2026-07-28

### Added
- Monorepo structure using pnpm workspaces.
- `packages/core` containing Domain models and Abstract Interfaces for Clean Architecture.
- EventBus (MemoryEventBus) and Logger abstractions.
- ProjectManager, MemoryManager, ContextBuilder, and PromptBuilder.
- Initial Workflow Engine implementation that interprets YAML.
- Mock Provider in `packages/providers/mock-provider`.
- Base Agent, Planner Agent, and Developer Agent in `packages/agents/base-agent`.
- SQLite Storage adapter plugin.
- GitManager and Validator plugins for external interactions.
- CLI App (`apps/cli`) using Commander.
- Dashboard API (`apps/dashboard`) using Fastify and Zod.
- Full documentation in `/docs`.
