import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { DelamainCliApp, HarnessInstaller, readLockfile, readManifest } from "../dist/index.js";

function tmpRepo(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dlm-install-"));
  fs.writeFileSync(
    path.join(dir, "package.json"),
    JSON.stringify({ name: "fixture", scripts: { build: "tsc", test: "node --test" } })
  );
  return dir;
}

const exists = (dir: string, rel: string) => fs.existsSync(path.join(dir, rel));

describe("Per-runtime installer (dlm install)", () => {
  it("installs only the requested runtime into a fresh repository", () => {
    const dir = tmpRepo();
    try {
      const res = new HarnessInstaller().install({ workspaceRoot: dir, runtimes: ["claude-code"] });
      assert.equal(res.initialized, true);
      assert.deepEqual(res.runtimes, ["claude-code"]);
      assert.ok(exists(dir, ".claude/settings.json"));
      assert.ok(exists(dir, "CLAUDE.md"));
      assert.ok(!exists(dir, ".codex"));
      assert.ok(!exists(dir, "AGENTS.md"));
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("adds runtimes to an existing harness without touching user content", () => {
    const dir = tmpRepo();
    try {
      const installer = new HarnessInstaller();
      installer.install({ workspaceRoot: dir, runtimes: ["claude-code"] });
      fs.writeFileSync(path.join(dir, "AGENTS.md"), "# Team notes\n");

      const res = installer.install({ workspaceRoot: dir, runtimes: ["agy"] });
      assert.equal(res.initialized, false);
      assert.deepEqual(res.addedRuntimes, ["agy"]);
      assert.deepEqual(readManifest(dir).runtimes, ["claude-code", "agy"]);

      // agy reads AGENTS.md, so it must get the managed section even without Codex.
      const agentsMd = fs.readFileSync(path.join(dir, "AGENTS.md"), "utf8");
      assert.ok(agentsMd.startsWith("# Team notes"));
      assert.equal(agentsMd.match(/dlm:managed:start/g)?.length, 1);
      assert.ok(exists(dir, ".agents/hooks.json"));

      // Re-installing is a no-op, and Codex shares the same AGENTS.md section.
      assert.deepEqual(installer.install({ workspaceRoot: dir, runtimes: ["agy"] }).addedRuntimes, []);
      installer.install({ workspaceRoot: dir, runtimes: ["codex"] });
      const after = fs.readFileSync(path.join(dir, "AGENTS.md"), "utf8");
      assert.equal(after.match(/dlm:managed:start/g)?.length, 1);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("expands 'all' and rejects unknown runtimes", () => {
    const dir = tmpRepo();
    try {
      const installer = new HarnessInstaller();
      assert.throws(() => installer.install({ workspaceRoot: dir, runtimes: ["foo" as never] }), /Unknown runtime/);
      assert.ok(!exists(dir, ".agents/harness.yaml"));
      const res = installer.install({ workspaceRoot: dir, runtimes: ["all"] });
      assert.deepEqual([...res.runtimes].sort(), ["agy", "claude-code", "codex"]);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("writes self-contained, lean instructions with the project's validation commands", () => {
    const dir = tmpRepo();
    try {
      new HarnessInstaller().install({ workspaceRoot: dir, runtimes: ["claude-code"] });
      const claudeMd = fs.readFileSync(path.join(dir, "CLAUDE.md"), "utf8");
      // A Claude-only install has no AGENTS.md, so CLAUDE.md must not depend on it.
      assert.ok(!exists(dir, "AGENTS.md"));
      assert.ok(!claudeMd.includes("AGENTS.md"));
      assert.ok(!claudeMd.includes("{{"), "all template variables are rendered");
      const manifest = readManifest(dir);
      const validators = (manifest.validators ?? []).filter((x) => x.enabled !== false);
      assert.ok(validators.length > 0);
      for (const v of validators) {
        assert.ok(claudeMd.includes([v.command, ...(v.args ?? [])].join(" ")), `mentions ${v.id}`);
      }
      // Handoff verification is conditional, not a per-task ritual.
      assert.match(claudeMd, /Only if `\.ai-harness-state\/handoffs\/latest\.json` exists/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
  it("--only narrows the active runtimes and stops tracking the dropped runtimes' files", () => {
    const dir = tmpRepo();
    try {
      const installer = new HarnessInstaller();
      installer.init({ workspaceRoot: dir });
      assert.deepEqual([...readManifest(dir).runtimes].sort(), ["agy", "claude-code", "codex"]);

      const res = installer.install({ workspaceRoot: dir, runtimes: ["claude-code"], only: true });
      assert.deepEqual(res.runtimes, ["claude-code"]);
      assert.deepEqual(readManifest(dir).runtimes, ["claude-code"]);
      const tracked = Object.values(readLockfile(dir)!.managedFiles);
      assert.ok(tracked.every((f) => !f.runtime || f.runtime === "claude-code"), "codex/agy files untracked");
      assert.ok(exists(dir, ".codex/hooks.json"), "files on disk are left alone");
      assert.equal(installer.validate(dir).valid, true);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("CLI: init --runtimes and install <runtime> on a fresh repo activate only what was asked", () => {
    const cli = new DelamainCliApp();
    const [a, b, c] = [tmpRepo(), tmpRepo(), tmpRepo()];
    try {
      const init = cli.run(["init", "--profile", "typescript", "--runtimes", "claude-code,codex", "--cwd", a]);
      assert.equal(init.exitCode, 0, init.stdout);
      assert.deepEqual(readManifest(a).runtimes, ["claude-code", "codex"]);
      assert.ok(!exists(a, ".agents/hooks.json"), "agy not projected");

      const bad = cli.run(["init", "--runtimes", "claude-code,cursor", "--cwd", c]);
      assert.equal(bad.exitCode, 1);
      assert.match(bad.stderr + bad.stdout, /Unknown runtime\(s\): cursor/);

      const install = cli.run(["install", "--only", "codex", "--cwd", b]);
      assert.equal(install.exitCode, 0, install.stdout + install.stderr);
      assert.deepEqual(readManifest(b).runtimes, ["codex"]);
      assert.ok(!exists(b, "CLAUDE.md"));
    } finally {
      for (const d of [a, b, c]) fs.rmSync(d, { recursive: true, force: true });
    }
  });
});
