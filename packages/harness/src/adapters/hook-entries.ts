/** Hook events Delamain registers in Claude Code (.claude/settings.json) and Codex (.codex/hooks.json). */
export const DLM_HOOK_EVENTS = ["SessionStart", "PreToolUse", "PostToolUse", "Stop"] as const;

/**
 * Tool hooks only fire for shell commands: the safety floor only inspects commands, analytics only
 * count shell calls, and each hook run costs a Node startup (~50-60 ms) on every matching tool call.
 */
export const DLM_TOOL_HOOK_MATCHER = "Bash";

type HookGroup = { matcher?: string; hooks?: Array<{ command?: unknown }> } & Record<string, unknown>;

const isDlmOnlyGroup = (entry: unknown): entry is HookGroup => {
  if (entry === null || typeof entry !== "object") return false;
  const hooks = (entry as HookGroup).hooks;
  return (
    Array.isArray(hooks) &&
    hooks.length > 0 &&
    hooks.every((h) => typeof h?.command === "string" && h.command.includes("dlm-hook.mjs"))
  );
};

/**
 * Adds Delamain's hook groups to a runtime's `hooks` section, leaving other hooks untouched.
 * Migrates a Delamain-only tool-hook group written without a matcher (dlm <= 1.0.0 PostToolUse).
 */
export function mergeDlmHookEntries(
  hooksSection: Record<string, unknown[]>,
  runtime: "claude-code" | "codex"
): Record<string, unknown[]> {
  for (const evt of DLM_HOOK_EVENTS) {
    const command = `node .agents/hooks/dlm-hook.mjs ${evt} ${runtime}`;
    const toolEvent = evt === "PreToolUse" || evt === "PostToolUse";
    const list = Array.isArray(hooksSection[evt]) ? [...hooksSection[evt]!] : [];
    const existing = list.findIndex((entry) => JSON.stringify(entry).includes("dlm-hook.mjs"));
    if (existing === -1) {
      const hooks = [{ type: "command", command, timeout: 5 }];
      list.push(toolEvent ? { matcher: DLM_TOOL_HOOK_MATCHER, hooks } : { hooks });
    } else {
      const entry = list[existing];
      if (toolEvent && isDlmOnlyGroup(entry) && entry.matcher === undefined) {
        list[existing] = { matcher: DLM_TOOL_HOOK_MATCHER, ...entry };
      }
    }
    hooksSection[evt] = list;
  }
  return hooksSection;
}
