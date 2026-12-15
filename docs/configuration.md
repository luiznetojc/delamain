# Configuration & File Ownership Guide (`docs/configuration.md`)

## 1. `.agents/harness.yaml` (Manifest)

`.agents/harness.yaml` is the single versioned source of truth for a consumer repository's harness setup. It is validated against [`schemas/harness-manifest.schema.json`](../schemas/harness-manifest.schema.json).

### Example `.agents/harness.yaml`

```yaml
schemaVersion: "1.0"
project:
  id: order-pricing
  name: OrderPricing
  description: OrderPricing AI Development Harness (dotnet profile)
  primaryLanguage: csharp
profile: dotnet
harnessSource:
  version: 0.1.0
runtimes:
  - claude-code
  - codex
  - agy
coordinator:
  preferredRuntime: claude-code
  useOrcaWhenAvailable: true
  maxParallelAgents: 4
skills:
  - planning
  - architecture
  - dotnet-backend
  - tdd
  - code-review
  - security-review
  - handoff
workflows:
  default: feature
  enabled:
    - feature
    - bugfix
    - refactor
    - security-review
    - test-improvement
hooks:
  telemetry: true
  safetyGuards: true
validators:
  - id: dotnet-build
    name: .NET Solution Build
    kind: build
    command: dotnet
    args: ["build", "--nologo", "-v", "minimal"]
    timeoutMs: 120000
    required: true
    enabled: true
  - id: dotnet-test
    name: .NET xUnit Tests
    kind: unit-test
    command: dotnet
    args: ["test", "--no-build", "--nologo", "-v", "minimal"]
    timeoutMs: 180000
    required: true
    enabled: true
policies:
  allowDestructiveCommands: false
  allowBypassPermissions: false
  redactSecretsInLogs: true
  protectedBranches:
    - main
    - master
    - production
  forbiddenPaths:
    - .env
    - .env.production
    - appsettings.Production.json
```

### Validators and the package manager

The `typescript` and `node` profiles declare their validators by package script (`lint`, `typecheck`, `build`, `test`). `dlm init` turns each one into `<package manager> run <script>`, where the package manager is detected in this order:

1. the `packageManager` field in `package.json` (Corepack), e.g. `"pnpm@10.4.0"`;
2. a lockfile: `pnpm-lock.yaml`, `yarn.lock`, `bun.lock` / `bun.lockb`, `package-lock.json`;
3. npm, when neither exists.

A pnpm workspace therefore gets:

```yaml
validators:
  - { id: ts-lint,      kind: lint,      command: pnpm, args: [run, lint],      required: true, enabled: true }
  - { id: ts-typecheck, kind: typecheck, command: pnpm, args: [run, typecheck], required: true, enabled: true }
  - { id: ts-build,     kind: build,     command: pnpm, args: [run, build],     required: true, enabled: true }
  - { id: ts-unit-test, kind: unit-test, command: pnpm, args: [run, test],      required: true, enabled: true }
```

The managed working agreement in `CLAUDE.md` / `AGENTS.md` lists exactly these commands, so agents are told to run `pnpm run lint`, not `npm …`.

- No `--if-present`: a validator for a script that `package.json` does not define is written with `enabled: false` instead of passing silently. Add the script, then set `enabled: true`.
- `npm`, `npx`, `pnpm`, `yarn` and `bun` are all on the validator allowlist.
- The manifest is yours: `dlm sync` never rewrites validators. When they call a different package manager than the one detected, `dlm validate` reports a `VALIDATOR_PACKAGE_MANAGER_MISMATCH` warning (not an error, so existing manifests keep validating).

**Migrating a manifest created by dlm 1.0.0** (`npm run … --if-present`): edit `command`/`args` of each validator to `<pm> run <script>`, add a `ts-lint` validator like the one above, and run `dlm sync` to refresh the working agreement. Alternatively `dlm init --force` regenerates the manifest from the profile (a backup is taken first, but your other manifest edits are replaced).

### Monorepos: scope what the lint validator checks

In a monorepo the lint validator runs the root `lint` script. If that script includes a repo-wide `prettier --check .`, one agent's unformatted Markdown note fails every agent's validation, whatever they changed. Recommended pattern:

- keep generated and agent-scratch output out of format checks with `.prettierignore` (e.g. `.ai-harness-state/`, `HANDOFF-*.md`, `coverage/`, `dist/`);
- make the root `lint` a fan-out to per-package `lint` scripts (`turbo run lint`, `pnpm -r run lint`) where each package checks only its own sources (`eslint src && prettier --check src`);
- if you want a separate repo-wide format gate, add it as its own validator (e.g. `id: format`, `args: [run, format:check]`) with `required: false`, so a stray formatting issue is visible without blocking unrelated work.

### pnpm supply-chain settings

When the detected package manager is pnpm, `dlm init` prints a reminder of pnpm's supply-chain protections. They are suggestions; Delamain does not write `pnpm-workspace.yaml`. They were added across pnpm 10 releases, so check that your pnpm version knows each one:

```yaml
# pnpm-workspace.yaml
minimumReleaseAge: 1440        # minutes: only resolve versions published at least a day ago
trustPolicy: no-downgrade      # refuse versions whose publish trust level dropped (e.g. lost provenance)
blockExoticSubdeps: true       # transitive deps may not come from git URLs or tarballs
```

With `minimumReleaseAge`, a peer dependency that pnpm installs automatically can fail to resolve when its newest version is inside the window (for example `vite`, pulled in by `vitest`). Pin that dependency explicitly in `package.json` to a version older than the window, or list it in `minimumReleaseAgeExclude`.

### Models

Workflows do not pin dated model IDs. The shipped workflows use runtime aliases (`preferredModel: sonnet`, `opus`) that the runtime resolves to its current model, and leave `preferredModel` unset where the runtime's own default is the right choice (the Codex stages).

To choose models for the whole project in one place, add a `models` map to `.agents/harness.yaml`. Keys are names a stage's `preferredModel` uses, or stage roles for stages without a `preferredModel`; values are what the runtime receives:

```yaml
models:
  opus: claude-opus-5-5          # every stage asking for "opus"
  sonnet: claude-sonnet-5-5
  implementer: gpt-5.5-codex     # stages with role "implementer" and no preferredModel
```

Names that are not in the map pass through unchanged. `dlm workflow show` / `run` and the Orca dispatch plan use the resolved model.

Workflow files are copied into `.agents/workflows/` once and are then yours, so repositories initialized with dlm 1.0.0 still contain `claude-sonnet-4-6`, `claude-opus-4-6` and `gpt-5-codex`. Replace them with the aliases above (or delete `.agents/workflows/feature.yaml` and run `dlm sync` to get the new copy).

### Runtimes

`dlm init` activates every runtime of the profile unless you pass `--runtimes claude-code,codex`. `dlm install <runtime>` on a repository without a harness installs only that runtime; on an existing harness it adds the runtime. `dlm install <runtime> --only` makes the listed runtimes the only active ones: the others are removed from `runtimes`, and their files (`.codex/`, `.agents/hooks.json`, …) are no longer tracked in the lockfile but are left on disk for you to delete.

## 2. File Ownership Modes (`harness.lock`)

To guarantee that `dlm init` and `dlm sync` never destroy developer customizations, every managed file in `.agents/harness.lock` has an explicit `ownership` mode:

| Ownership Mode | Files | Behavior on `dlm sync` / `dlm upgrade` |
| :--- | :--- | :--- |
| `generated` | `.agents/skills/*/SKILL.md`, `.claude/skills/*/SKILL.md`, `.agents/rules/*.md`, `.agents/hooks/dlm-hook.mjs`, `.agents/hooks/dlm-policy.json` (protected branches for the hook, from `policies.protectedBranches`) | Managed by Delamain; verified by SHA-256 checksum in `harness.lock`. |
| `merged-markers` | `AGENTS.md`, `CLAUDE.md` | Delamain only updates the block enclosed between `<!-- dlm:managed:start -->` and `<!-- dlm:managed:end -->`. All developer content before or after the markers is preserved verbatim. |
| `user-preserved` | `.agents/harness.yaml`, edited `.agents/workflows/*.yaml`, existing `.claude/settings.json`, existing `.codex/config.toml` | Existing user settings are preserved; Delamain only merges missing hook entries or skips overwriting. |

## 3. Path-conditional mandatory gates (`mandatoryWhen`)

A stage can be optional in general but mandatory when a change touches sensitive code. Add `mandatoryWhen.paths` to the stage in `.agents/workflows/<id>.yaml`:

```yaml
  - id: security-review
    role: security-auditor
    enabled: true
    mandatoryGate: false
    mandatoryWhen:
      paths:
        - "apps/api/src/auth/**"
        - "apps/worker-open-finance/"
    dependsOn: [implementation]
```

- Globs are relative to the repository root. `*` and `?` match within one path segment, `**` spans directories, and a trailing `/` means everything below that directory.
- When a changed path matches, the stage becomes an enabled mandatory gate for that task: it is switched on even if `enabled: false`, and `--disable-stage` on it fails with `WORKFLOW_MANDATORY_GATE_PROTECTED`.
- The change set comes from `--changed <a,b>`, or from git: working tree (including untracked files) against `--since <ref>`, default `HEAD`. Use `--since origin/main` to include the branch's commits. When git cannot answer, the command says the gates were not evaluated.
- `dlm workflow validate` and `dlm validate` reject absolute paths, `..`, backslashes and empty globs (`WORKFLOW_MANDATORY_WHEN_INVALID_PATH`), and warn when the stage is already `mandatoryGate: true`.
