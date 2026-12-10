# delamain-flow (`dlm-flow`)

The orchestrator of [Delamain](https://github.com/luiznetojc/delamain). It turns a feature description into epics and tasks, resolves the skills and MCPs each task needs, budgets context per role, and runs an AI agent through a quality-gated pipeline. Every task must pass the project's own `lint` / `typecheck` / `test` / `build` scripts before it is committed.

```bash
npm install -g delamain-flow     # Node.js >= 22.12
cd your-repo
dlm-flow init
dlm-flow doctor
dlm-flow feature "Add CSV export to the invoices page"   # epics + tasks into .ai-platform/backlog
dlm-flow run                                             # executes the backlog with a live dashboard
```

`feature`, `plan`, and `run` call the configured provider. Today that is the Antigravity CLI (`agy`), which must be installed and on `PATH`.

Pair it with [`delamain`](https://www.npmjs.com/package/delamain) (`dlm`) to install shared skills, rules, and workflows for Claude Code, Codex, and Antigravity in the same repository.

Full documentation, benchmarks, and an end-to-end example: https://github.com/luiznetojc/delamain

MIT © Luiz Neto, https://luizneto.dev
