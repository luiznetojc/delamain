import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { pathToFileURL } from "node:url";
import { HARNESS_ROOT, HarnessInstaller } from "../dist/index.js";

type SafetyContext = { protectedBranches: string[]; currentBranch: (dir: string | null) => string | null };
const hookPath = path.join(HARNESS_ROOT, "hooks/shared/dlm-hook.mjs");
const hookModule: string = pathToFileURL(hookPath).href;
const { findSafetyViolation } = (await import(hookModule)) as {
  findSafetyViolation: (command: string, ctx: SafetyContext) => string | null;
};

const onBranch = (branch: string | null): SafetyContext => ({
  protectedBranches: ["main", "master", "production"],
  currentBranch: () => branch
});

describe("Hook safety floor (PreToolUse)", () => {
  it("blocks destructive variants", () => {
    const blocked: Array<[string, string | null]> = [
      ["rm -rf /", "feature"],
      ["sudo rm -rf /*", "feature"],
      ["rm -fr ~", "feature"],
      ["rm -Rf ~/", "feature"],
      ['rm -rf "$HOME"', "feature"],
      ["rm -rf ${HOME}/*", "feature"],
      ["rm -r -f .", "feature"],
      ["rm --recursive --force ./", "feature"],
      ["rm -rf *", "feature"],
      ["rm -rf -- ..", "feature"],
      ["echo hi && rm -rf .", "feature"],
      ["bash -c 'rm -rf ~'", "feature"],
      ["cat <<EOF > x\nbody\nEOF\nrm -rf ~", "feature"],
      ["git push --force origin main", "feature"],
      ["git push -f origin master", "feature"],
      ["git push -uf origin production", "feature"],
      ["git push --force-with-lease origin main", "feature"],
      ["git push --force-with-lease=main:abc123 origin main", "feature"],
      ["git push origin +main", "feature"],
      ["git push origin +HEAD:refs/heads/main", "feature"],
      ["git push -f", "main"],
      ["git push --force origin HEAD", "main"],
      ["git push origin --delete main", "feature"],
      ["git push origin :master", "feature"],
      ["git push --all --force origin", "feature"],
      ["git push -f", null],
      ["git reset --hard origin/main", "main"],
      ["git -C . reset --hard HEAD~1", "production"],
      ["git commit --no-verify -m wip", "feature"],
      ["git commit -nm wip", "feature"],
      ["git commit -anm wip", "feature"],
      ["git push --no-verify origin feature", "feature"],
      ["git -c core.hooksPath=/dev/null commit -m x", "feature"],
      ["claude --dangerously-skip-permissions", "feature"],
      ["codex exec --dangerously-bypass-approvals-and-sandbox", "feature"],
      ["claude --permission-mode bypassPermissions", "feature"]
    ];
    for (const [command, branch] of blocked) {
      assert.ok(findSafetyViolation(command, onBranch(branch)), `should block: ${command} (on ${branch})`);
    }
  });

  it("allows ordinary commands, including near-misses", () => {
    const allowed: Array<[string, string | null]> = [
      ["rm -rf dist", "main"],
      ["rm -rf ./dist node_modules/.cache", "main"],
      ["rm -rf packages/*/dist", "main"],
      ["rm -f *.log", "main"],
      ["rm -rf /tmp/build-cache", "main"],
      ['echo "rm -rf /"', "main"],
      ["git push origin feature", "feature"],
      ["git push --force origin feature/login", "main"],
      ["git push -f", "feature/login"],
      ["git push --force-with-lease", "fix/x"],
      ["git push origin main", "main"],
      ["git push -u origin HEAD", "main"],
      ["git reset --hard HEAD~1", "feature"],
      ["git reset --soft HEAD~1", "main"],
      ['git commit -m "do not use --no-verify"', "main"],
      ["git commit -m 'no -n here' -a", "main"],
      ["git log -n 5", "main"],
      ["grep -rn bypassPermissions src", "main"],
      ["pnpm run lint && pnpm test 2>&1 | tail -5", "main"],
      ["cat <<'EOF' > notes.md\ngit push --force origin main\nrm -rf /\nEOF\ngit status", "main"],
      ["cat <<-END > a.txt\n\tgit commit --no-verify\n\tEND", "main"],
      ['git commit -F - <<"MSG"\nfix: never pass --no-verify\nMSG', "main"]
    ];
    for (const [command, branch] of allowed) {
      assert.equal(findSafetyViolation(command, onBranch(branch)), null, `should allow: ${command} (on ${branch})`);
    }
  });

  it("only asks git for the branch when the decision depends on it", () => {
    let calls = 0;
    const ctx: SafetyContext = {
      protectedBranches: ["main"],
      currentBranch: () => {
        calls++;
        return "main";
      }
    };
    findSafetyViolation("git push origin feature && git status && rm -rf dist", ctx);
    assert.equal(calls, 0);
    findSafetyViolation("git push -f", ctx);
    assert.equal(calls, 1);
  });

  it("runs as a hook: protected branches come from the manifest policy, agy gets a deny decision", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dlm-hook-"));
    try {
      fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify({ name: "h", scripts: { test: "node -e 0" } }));
      spawnSync("git", ["init", "-b", "release"], { cwd: dir });
      const installer = new HarnessInstaller();
      installer.init({ workspaceRoot: dir, profile: "node", runtimes: ["claude-code"] });
      const manifestPath = path.join(dir, ".agents/harness.yaml");
      fs.writeFileSync(manifestPath, fs.readFileSync(manifestPath, "utf8").replace("- production", "- release"));
      installer.sync({ workspaceRoot: dir });
      const policy = JSON.parse(fs.readFileSync(path.join(dir, ".agents/hooks/dlm-policy.json"), "utf8"));
      assert.deepEqual(policy.protectedBranches, ["main", "master", "release"]);

      const run = (runtime: string, command: string) =>
        spawnSync(process.execPath, [".agents/hooks/dlm-hook.mjs", "PreToolUse", runtime], {
          cwd: dir,
          input: JSON.stringify({ tool_name: "Bash", tool_input: { command } }),
          encoding: "utf8"
        });

      const blocked = run("claude-code", "git push -f");
      assert.equal(blocked.status, 2, blocked.stderr);
      assert.match(blocked.stderr, /protected branch 'release'/);

      const allowed = run("claude-code", "git push origin release");
      assert.equal(allowed.status, 0);
      assert.equal(allowed.stdout.trim(), "{}");

      const agy = run("agy", "rm -rf ~");
      assert.equal(agy.status, 0);
      assert.equal(JSON.parse(agy.stdout).decision, "deny");
      assert.equal(installer.validate(dir).valid, true);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("falls back to main/master when the generated policy file is absent (older installs)", () => {
    const res = spawnSync(process.execPath, [hookPath, "PreToolUse", "codex"], {
      input: JSON.stringify({ tool_input: { command: "git push --force origin master" } }),
      encoding: "utf8",
      cwd: os.tmpdir()
    });
    assert.equal(res.status, 2);
  });
});

describe("Runtime hook registration", () => {
  it("registers tool hooks only for shell commands and migrates the old unmatched PostToolUse entry", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dlm-hookreg-"));
    try {
      fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify({ name: "r" }));
      const settingsPath = path.join(dir, ".claude/settings.json");
      fs.mkdirSync(path.dirname(settingsPath), { recursive: true });
      const userHook = { matcher: "Edit", hooks: [{ type: "command", command: "prettier --write" }] };
      fs.writeFileSync(
        settingsPath,
        JSON.stringify({
          hooks: {
            PostToolUse: [
              userHook,
              { hooks: [{ type: "command", command: "node .agents/hooks/dlm-hook.mjs PostToolUse claude-code", timeout: 5 }] }
            ]
          }
        })
      );
      new HarnessInstaller().install({ workspaceRoot: dir, runtimes: ["claude-code", "codex"] });

      const claude = JSON.parse(fs.readFileSync(settingsPath, "utf8")).hooks;
      assert.deepEqual(claude.PostToolUse[0], userHook, "user hooks untouched");
      assert.equal(claude.PostToolUse.length, 2, "no duplicate dlm entry");
      assert.equal(claude.PostToolUse[1].matcher, "Bash");
      assert.equal(claude.PreToolUse[0].matcher, "Bash");
      const codex = JSON.parse(fs.readFileSync(path.join(dir, ".codex/hooks.json"), "utf8")).hooks;
      assert.equal(codex.PostToolUse[0].matcher, "Bash");
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
