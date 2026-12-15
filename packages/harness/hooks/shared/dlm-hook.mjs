#!/usr/bin/env node
/**
 * Portable runtime hook adapter invoked by Claude Code (.claude/settings.json),
 * Codex (.codex/hooks.json), or Antigravity (.agents/hooks.json).
 * Reads JSON payload from stdin, enforces safety floors on PreToolUse,
 * records observable telemetry breadcrumbs into .ai-harness-state/telemetry/hook-events.jsonl,
 * and outputs a valid runtime hook JSON response.
 *
 * Runs on whatever `node` the runtime finds on PATH (often not the project's .nvmrc version), so
 * it sticks to ES2022 syntax and Node 18 APIs, and has no dependencies.
 */
import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DEFAULT_PROTECTED_BRANCHES = ["main", "master"];
const SHELLS = new Set(["sh", "bash", "zsh", "dash", "ksh"]);
const WRAPPERS = new Set(["sudo", "command", "builtin", "exec", "nohup", "time", "env", "doas"]);
// rm targets that wipe the filesystem, the home directory, or the whole working directory.
const DANGEROUS_RM_TARGETS = new Set([
  "/", "/*", "~", "~/*", "$HOME", "${HOME}", "$HOME/*", "${HOME}/*",
  ".", "./*", "*", ".*", "./.*", "..", "../*"
]);

/**
 * Splits a shell command into simple commands (on ; & | && || newlines, parentheses and backticks)
 * of unquoted words. Quote-aware, so `git commit -m "no --no-verify here"` is one argument, and
 * heredoc bodies are skipped: they are data written somewhere, not commands.
 */
export function splitShellCommands(command) {
  const segments = [];
  const heredocs = [];
  let words = [];
  let word = "";
  let inWord = false;
  let quote = null;
  const endWord = () => {
    if (inWord) words.push(word);
    word = "";
    inWord = false;
  };
  const endSegment = () => {
    endWord();
    if (words.length > 0) segments.push(words);
    words = [];
  };
  for (let i = 0; i < command.length; i++) {
    const ch = command[i];
    if (quote === "'") {
      if (ch === "'") quote = null;
      else word += ch;
    } else if (quote === '"') {
      if (ch === '"') quote = null;
      else if (ch === "\\" && i + 1 < command.length && '"\\$`'.includes(command[i + 1])) word += command[++i];
      else word += ch;
    } else if (ch === "'" || ch === '"') {
      quote = ch;
      inWord = true;
    } else if (ch === "\\" && i + 1 < command.length) {
      if (command[i + 1] !== "\n") {
        word += command[i + 1];
        inWord = true;
      }
      i++;
    } else if (ch === "<" && command[i + 1] === "<" && command[i + 2] !== "<") {
      endWord();
      const m = /^<<(-?)[ \t]*(['"]?)([A-Za-z0-9_.-]+)\2/.exec(command.slice(i));
      if (m) {
        heredocs.push({ delimiter: m[3], stripTabs: m[1] === "-" });
        i += m[0].length - 1;
      } else i++;
    } else if (ch === "\n" && heredocs.length > 0) {
      endSegment();
      let lineStart = i + 1;
      while (heredocs.length > 0 && lineStart <= command.length) {
        let lineEnd = command.indexOf("\n", lineStart);
        if (lineEnd === -1) lineEnd = command.length;
        const { delimiter, stripTabs } = heredocs[0];
        const line = command.slice(lineStart, lineEnd);
        if ((stripTabs ? line.replace(/^\t+/, "") : line) === delimiter) heredocs.shift();
        lineStart = lineEnd + 1;
      }
      i = lineStart - 2; // the loop's i++ lands on the first character after the last body line
    } else if (ch === "\n" || ";&|()`".includes(ch)) {
      endSegment();
    } else if (/\s/.test(ch)) {
      endWord();
    } else {
      word += ch;
      inWord = true;
    }
  }
  endSegment();
  return segments;
}

/** Drops env assignments and wrappers (sudo, env, nohup, ...) so `sudo rm -rf /` is seen as rm. */
function unwrap(words) {
  let i = 0;
  while (i < words.length) {
    const w = words[i];
    if (/^[A-Za-z_][A-Za-z0-9_]*=/.test(w)) i++;
    else if (WRAPPERS.has(path.basename(w))) {
      i++;
      while (i < words.length && words[i].startsWith("-")) {
        // sudo/doas options that take a value: -u user, -g group, -C fd, -p prompt
        i += /^-[ugCp]$/.test(words[i]) ? 2 : 1;
      }
    } else break;
  }
  return words.slice(i);
}

function rmViolation(args) {
  let recursive = false;
  let endOfOptions = false;
  const targets = [];
  for (const a of args) {
    if (!endOfOptions && a === "--") endOfOptions = true;
    else if (!endOfOptions && a.startsWith("--")) recursive = recursive || a === "--recursive";
    else if (!endOfOptions && a.startsWith("-") && a.length > 1) recursive = recursive || /[rR]/.test(a);
    else targets.push(a);
  }
  if (!recursive) return null;
  for (const t of targets) {
    const normalized = /^\/+$/.test(t) ? "/" : t.replace(/\/+$/, "");
    if (DANGEROUS_RM_TARGETS.has(normalized)) {
      return `recursive rm of '${t}' (filesystem root, home directory or the whole working directory); name the directory to delete instead`;
    }
  }
  return null;
}

/** git global options before the subcommand; returns the subcommand index and any -C directory. */
function parseGitGlobals(args) {
  let dir = null;
  let i = 0;
  const configs = [];
  while (i < args.length && args[i].startsWith("-")) {
    const a = args[i];
    if (a === "-C" || a === "-c") {
      if (a === "-C") dir = args[i + 1] ?? null;
      else configs.push(args[i + 1] ?? "");
      i += 2;
    } else {
      if (a.startsWith("-c") && a.length > 2) configs.push(a.slice(2));
      i++;
    }
  }
  return { sub: args[i], rest: args.slice(i + 1), dir, configs };
}

function commitSkipsHooks(rest) {
  for (const a of rest) {
    if (a === "--") return false;
    if (/^-[A-Za-z]+$/.test(a)) {
      for (const ch of a.slice(1)) {
        if (ch === "n") return true;
        if ("mFCct".includes(ch)) break; // the rest of the cluster is that option's value
      }
    }
  }
  return false;
}

/** Destinations are branch names, or "HEAD" for the checked-out branch (resolved lazily by the caller). */
function pushTargets(rest) {
  let force = false;
  let deleting = false;
  let everything = false;
  const positionals = [];
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a === "--force" || a.startsWith("--force-with-lease")) force = true;
    else if (a === "--delete") deleting = true;
    else if (a === "--all" || a === "--mirror" || a === "--branches") everything = true;
    else if (a === "-o" || a === "--push-option" || a === "--repo" || a === "--receive-pack" || a === "--exec") i++;
    else if (/^-[A-Za-z]+$/.test(a)) {
      if (a.includes("f")) force = true;
      if (a.includes("d")) deleting = true;
    } else if (!a.startsWith("-")) positionals.push(a);
  }
  const refspecs = positionals.slice(1);
  const destinations = [];
  for (const spec of refspecs) {
    if (spec.startsWith("+")) force = true;
    const bare = spec.replace(/^\+/, "");
    const colon = bare.lastIndexOf(":");
    if (colon === 0) deleting = true;
    const dst = colon === -1 ? bare : bare.slice(colon + 1);
    destinations.push(dst.replace(/^refs\/heads\//, ""));
  }
  if (refspecs.length === 0 && !everything) destinations.push("HEAD");
  return { rewrites: force || deleting, destinations, everything };
}

function gitViolation(args, ctx) {
  const { sub, rest, dir, configs } = parseGitGlobals(args);
  const branchOf = () => ctx.currentBranch(dir);
  if (configs.some((c) => /^core\.hookspath=/i.test(c))) return "overriding core.hooksPath bypasses the project's git hooks";
  if (rest.includes("--no-verify") || (sub === "commit" && commitSkipsHooks(rest))) {
    return `'git ${sub} --no-verify' bypasses the project's git hooks`;
  }
  const isProtected = (branch) => branch === null || ctx.protectedBranches.includes(branch);
  if (sub === "push") {
    const { rewrites, destinations, everything } = pushTargets(rest);
    if (!rewrites) return null;
    if (everything) return "force/delete push of all branches would rewrite protected branches";
    const hit = destinations.map((d) => (d === "HEAD" ? branchOf() : d)).find(isProtected);
    if (hit !== undefined) {
      return hit === null
        ? "force/delete push from a branch that could not be determined"
        : `force/delete push to protected branch '${hit}'`;
    }
  }
  if (sub === "reset" && rest.includes("--hard")) {
    const branch = branchOf();
    if (isProtected(branch)) {
      return branch === null
        ? "'git reset --hard' on a branch that could not be determined"
        : `'git reset --hard' on protected branch '${branch}'`;
    }
  }
  return null;
}

/**
 * Returns why `command` breaks the safety floor, or null. `ctx.protectedBranches` comes from the
 * manifest policies; `ctx.currentBranch(dir)` returns the checked-out branch or null if unknown.
 */
export function findSafetyViolation(command, ctx, depth = 0) {
  if (typeof command !== "string" || command.length === 0 || depth > 3) return null;
  for (const segment of splitShellCommands(command)) {
    for (let i = 0; i < segment.length; i++) {
      const w = segment[i];
      const bypassMode =
        w === "--permission-mode=bypassPermissions" || (w === "--permission-mode" && segment[i + 1] === "bypassPermissions");
      if (/^--dangerously-(skip-permissions|bypass-approvals-and-sandbox)$/.test(w) || bypassMode) {
        return `'${bypassMode ? "--permission-mode bypassPermissions" : w}' disables the runtime's permission checks`;
      }
    }
    const words = unwrap(segment);
    const cmd = words.length > 0 ? path.basename(words[0]) : "";
    const args = words.slice(1);
    let reason = null;
    if (cmd === "rm") reason = rmViolation(args);
    else if (cmd === "git") reason = gitViolation(args, ctx);
    else if (SHELLS.has(cmd) && args.includes("-c")) reason = findSafetyViolation(args[args.indexOf("-c") + 1], ctx, depth + 1);
    else if (cmd === "eval") reason = findSafetyViolation(args.join(" "), ctx, depth + 1);
    if (reason) return reason;
  }
  return null;
}

function readProtectedBranches() {
  try {
    const policyPath = path.join(path.dirname(fileURLToPath(import.meta.url)), "dlm-policy.json");
    const branches = JSON.parse(fs.readFileSync(policyPath, "utf8")).protectedBranches;
    if (Array.isArray(branches) && branches.every((b) => typeof b === "string")) return branches;
  } catch {
    // No generated policy (older install): fall back to the defaults.
  }
  return DEFAULT_PROTECTED_BRANCHES;
}

/** Checked-out branch (also before the first commit), "HEAD" when detached, null when git cannot tell. */
function currentGitBranch(dir) {
  const res = spawnSync("git", ["symbolic-ref", "--short", "-q", "HEAD"], {
    cwd: dir ? path.resolve(process.cwd(), dir) : process.cwd(),
    encoding: "utf8",
    timeout: 2000
  });
  if (res.status === 0 && res.stdout.trim()) return res.stdout.trim();
  return res.status === 1 ? "HEAD" : null;
}

function recordHookBreadcrumb(payload, eventType, runtime, extra) {
  try {
    const stateDir = path.join(process.cwd(), ".ai-harness-state", "telemetry");
    fs.mkdirSync(stateDir, { recursive: true });
    const entry = {
      eventId: crypto.randomUUID(),
      eventType,
      timestamp: new Date().toISOString(),
      runtime,
      sessionId: payload?.session_id || payload?.conversationId || "hook-session",
      ...extra
    };
    fs.appendFileSync(path.join(stateDir, "hook-events.jsonl"), JSON.stringify(entry) + "\n", "utf8");
  } catch {
    // Non-fatal in hook execution
  }
}

function main() {
  const eventName = process.argv[2] || "Unknown";
  const runtimeArg = process.argv[3] || "unknown";

  let payload = {};
  try {
    const rawStdin = fs.readFileSync(0, "utf8");
    payload = rawStdin.trim() ? JSON.parse(rawStdin) : {};
  } catch {
    payload = {};
  }
  const toolName = payload?.tool_name || payload?.toolCall?.name || "";

  if (eventName === "PreToolUse") {
    const command = payload?.tool_input?.command || payload?.toolCall?.args?.CommandLine || payload?.command || "";
    const branchCache = new Map();
    const violation = findSafetyViolation(command, {
      protectedBranches: readProtectedBranches(),
      currentBranch: (dir) => {
        if (!branchCache.has(dir)) branchCache.set(dir, currentGitBranch(dir));
        return branchCache.get(dir);
      }
    });
    if (violation) {
      const reason = `Blocked by Delamain safety floor: ${violation}.`;
      if (runtimeArg === "agy") {
        process.stdout.write(JSON.stringify({ decision: "deny", reason }) + "\n");
        process.exit(0);
      }
      process.stderr.write(reason + "\n");
      process.exit(2);
    }
    recordHookBreadcrumb(payload, "tool.called", runtimeArg, { toolName });
    process.stdout.write(runtimeArg === "agy" ? JSON.stringify({ decision: "allow" }) + "\n" : "{}\n");
    process.exit(0);
  }

  if (eventName === "PostToolUse") {
    const hasError = Boolean(payload?.error || payload?.tool_response?.is_error);
    recordHookBreadcrumb(payload, hasError ? "tool.failed" : "tool.completed", runtimeArg, { toolName });
  } else if (eventName === "SessionStart") {
    recordHookBreadcrumb(payload, "session.started", runtimeArg, {});
  } else if (eventName === "Stop" || eventName === "SessionEnd") {
    recordHookBreadcrumb(payload, "session.completed", runtimeArg, {});
  }
  process.stdout.write("{}\n");
  process.exit(0);
}

// Imported (by tests) the module only exports; run as a hook it always executes main().
let invokedDirectly = true;
try {
  invokedDirectly = fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));
} catch {
  // Cannot tell: behave as a hook so the safety floor is never silently skipped.
}
if (invokedDirectly) main();
