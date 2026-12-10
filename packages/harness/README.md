# @delamain/harness (`dlm`)

The portable AI development harness of [Delamain](../../README.md). It installs a versioned agent setup into any repository and keeps **Claude Code**, **OpenAI Codex CLI**, **Google Antigravity (`agy`)**, and **Orca** aligned on the same pieces:

- skills
- rules and hooks
- declarative DAG workflows
- verifiable cross-runtime handoffs
- local SQLite telemetry

Requires Node.js ≥ 22.5 (uses `node:sqlite`). The only runtime dependency is `yaml`.

```bash
# from the monorepo root
pnpm install
pnpm --filter @delamain/harness test     # build + node:test suites
pnpm --filter @delamain/harness bench    # reproducible benchmarks

node packages/harness/dist/cli/bin.js init --profile typescript --cwd /path/to/repo
node packages/harness/dist/cli/bin.js doctor --cwd /path/to/repo
node packages/harness/dist/cli/bin.js workflow show feature --disable-stage architecture
node packages/harness/dist/cli/bin.js handoff create --from claude-code --to codex \
  --objective "Implement tiered discount rules" --completed planning --pending implementation \
  --next "Implement and test" --run-validators
node packages/harness/dist/cli/bin.js handoff verify --run-validators
```

Full usage, benchmark results, and architecture: see the [root README](../../README.md) and [`docs/`](../../docs).

| Directory | Contents |
| --- | --- |
| `src/core` | manifest/lockfile, JSON-schema validator, security boundaries, transactional installer |
| `src/adapters` | `claude-code`, `codex`, `agy`, `orca` adapters (declared / detected / verified capabilities) |
| `src/workflow` | DAG validation, wave planning, per-task overrides, stage state machine |
| `src/persistence` | handoff contract (create / verify / consume) and progress state |
| `src/telemetry`, `src/analytics` | SQLite event store, static quality analyzers, experiment comparison |
| `skills/`, `workflows/`, `profiles/`, `templates/`, `hooks/`, `scripts/`, `schemas/` | the catalog that `dlm init` / `dlm sync` installs |
| `examples/` | real TypeScript and .NET target projects used by the end-to-end tests |
