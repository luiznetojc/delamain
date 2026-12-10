<!-- dlm:managed:start -->
# Delamain harness (delamain)

Profile `typescript` · default workflow `feature` · rules in `.agents/rules/` · skills in `.agents/skills/<name>/SKILL.md` (planning, architecture, typescript-backend, tdd, code-review, security-review, handoff). Open a skill only when the task calls for it.

## Working agreement

1. **Resuming work?** Only if `.ai-harness-state/handoffs/latest.json` exists, run `dlm handoff verify` before you start. Skip this for a new task.
2. **Stay in scope.** Change only what the task needs.
3. **Prove it works.** Before you finish, run `npm run typecheck --if-present`, `npm run build --if-present`, `npm test --if-present` and fix any failure. Report the commands you ran and their results.
4. **Security floor.** Never use `--dangerously-*` flags or `bypassPermissions`. Never read, print, or commit `.env` secrets.
<!-- dlm:managed:end -->
