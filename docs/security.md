# Security & Reliability Architecture (`docs/security.md`)

Delamain enforces defense-in-depth across manifest parsing, file synchronization, runtime hook execution, and telemetry persistence.

## 1. Threat Mitigations

| Threat / Risk | Mitigation Implemented in Delamain |
| :--- | :--- |
| **Arbitrary Command Execution from Untrusted Manifests** | `validateSafeCommand()` (`src/core/security.ts`) restricts validator executables to a strict allowlist (`npm`, `npx`, `pnpm`, `yarn`, `bun`, `node`, `dotnet`, `git`, `tsc`, `vitest`, `jest`, `eslint`, `prettier`), executes via `spawnSync(cmd, args)` without shell interpolation, and rejects shell metacharacters (`;`, `&`, `\|`, `` ` ``, `$`, `<`, `>`). |
| **Destructive Operations** | `policies.allowDestructiveCommands` defaults to `false`. Destructive flags (`rm -rf`, `reset --hard`, `clean -fd`) are blocked in validator manifests. Agent shell commands go through the runtime `PreToolUse` hook (`hooks/shared/dlm-hook.mjs`), see [section 2](#2-runtime-hook-safety-floor). |
| **Sandbox & Approval Bypass** | `policies.allowBypassPermissions` is locked to `false` in the manifest schema. `validateSafeCommand`, `dlm-hook.mjs`, and `dlm doctor` / `dlm validate` actively reject and flag `bypassPermissions`, `--dangerously-skip-permissions`, and `--dangerously-bypass-approvals-and-sandbox`. |
| **Path Traversal** | `resolveSafeWorkspacePath(workspaceRoot, relativeTarget)` rejects null bytes, absolute paths, and any `..` traversal that resolves outside `workspaceRoot`. |
| **Secret Leakage in Logs / Telemetry / Handoffs** | `redactSecrets()` and `redactObjectSecrets()` strip Anthropic (`sk-ant-*`), OpenAI (`sk-*`), GitHub (`ghp_*`), Google (`AIza*`), Bearer tokens, PostgreSQL connection strings, and sensitive keys (`password`, `secret`, `token`, `apiKey`, `privateKey`) before writing to SQLite or handoff files. |
| **Silent Overwrite of Developer Files** | `mergeManagedMarkdown()` updates only content inside `<!-- dlm:managed:start --> ... <!-- dlm:managed:end -->` markers in `AGENTS.md` and `CLAUDE.md`. User edits outside markers are preserved. |
| **Failed Upgrades** | `BackupManager` snapshots all managed files into `.ai-harness-state/backups/<backupId>/` prior to `dlm upgrade` and automatically rolls back on failure (`dlm upgrade --rollback`). |
| **Dependency Supply Chain** | Runtime dependencies are minimized and pinned (`yaml: 2.9.1`, `0 vulnerabilities` verified by `npm audit`), using Node's built-in `node:sqlite` and `node:crypto`. |

## 2. Runtime hook safety floor

`.agents/hooks/dlm-hook.mjs` runs on every shell command an agent issues (Claude Code `Bash`, Codex `Bash`, Antigravity `run_command`). It parses the command like a shell would (quotes, `&&`/`;`/`|` chains, `sudo`/`env` prefixes, `bash -c '…'`, heredoc bodies skipped) and blocks:

| Rule | Blocked examples | Not blocked |
| :--- | :--- | :--- |
| Recursive `rm` of the filesystem root, the home directory or the whole working directory | `rm -rf /`, `sudo rm -rf /*`, `rm -fr ~`, `rm -rf "$HOME"`, `rm -r -f .`, `rm -rf *`, `rm -rf ..` | `rm -rf dist`, `rm -rf ./dist node_modules/.cache`, `rm -rf packages/*/dist`, `echo "rm -rf /"` |
| Force or delete pushes to a protected branch | `git push -f`, `--force`, `--force-with-lease`, `+main` refspecs, `--delete main`, `:main`, `--all --force` | force pushes to feature branches; normal pushes to `main` |
| `git reset --hard` while a protected branch is checked out | `git reset --hard origin/main` on `main` | the same on a feature branch; `reset --soft` |
| Skipping git hooks | `git commit --no-verify`, `git commit -n`, `git push --no-verify`, `git -c core.hooksPath=… commit` | `git commit -m "mention --no-verify"` |
| Disabling the runtime's permission checks | `--dangerously-skip-permissions`, `--dangerously-bypass-approvals-and-sandbox`, `--permission-mode bypassPermissions` | `grep bypassPermissions src` |

Protected branches are `policies.protectedBranches` from the manifest, projected by `dlm sync` into `.agents/hooks/dlm-policy.json` (the hook has no YAML parser); without that file the hook protects `main` and `master`. When a push without a refspec or a reset needs the current branch, the hook asks git; if git cannot tell, it blocks.

This is a floor against accidents, not a sandbox: commands it cannot see through (`find / -delete`, a script file) are out of its reach. It errs on the safe side where it can see: `rm -rf *` is refused even after a `cd` into a build directory, so name the directory instead. Use the runtime's own permission settings for real confinement.

### Hook cost

Each hook run is a Node process start, about 50-60 ms on a laptop, almost all of it Node's own startup. `PreToolUse` and `PostToolUse` are therefore registered for shell commands only (matcher `Bash`, `run_command` for Antigravity), not for every file read or edit. Repositories set up with dlm 1.0.0 had `PostToolUse` without a matcher; `dlm sync` adds the matcher to that Delamain entry and leaves other hooks alone.

### Which `node` runs the hook

The runtimes start hooks as `node .agents/hooks/dlm-hook.mjs …` without a login shell, so `node` is whatever comes first on the runtime's `PATH`, not necessarily the version in `.nvmrc`. With nvm's lazy loading, for example, a hook can pick up Homebrew's Node instead of the project's Node 22. The hook is written for that: ES2022 syntax, Node 18 APIs and no dependencies (ESLint enforces the syntax level). Make sure *some* `node` 18 or newer is on the `PATH` the runtime inherits (a system or Homebrew Node, or start the runtime from a shell where nvm is loaded). If no `node` is found, the runtime reports a hook error and the safety floor does not run.
