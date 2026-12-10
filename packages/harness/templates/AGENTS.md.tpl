<!-- dlm:managed:start -->
# Delamain harness ({{PROJECT_NAME}})

Profile `{{PROFILE}}` · default workflow `{{DEFAULT_WORKFLOW}}` · rules in `.agents/rules/` · skills in `.agents/skills/<name>/SKILL.md` ({{SKILLS_LIST}}). Open a skill only when the task calls for it.

## Working agreement

1. **Resuming work?** Only if `.ai-harness-state/handoffs/latest.json` exists, run `dlm handoff verify` before you start. Skip this for a new task.
2. **Stay in scope.** Change only what the task needs.
3. **Prove it works.** Before you finish, run {{VALIDATION_COMMANDS}} and fix any failure. Report the commands you ran and their results.
4. **Security floor.** Never use `--dangerously-*` flags or `bypassPermissions`. Never read, print, or commit `.env` secrets.
<!-- dlm:managed:end -->
