import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import {
  checkValidatorPackageManager,
  detectPackageManager,
  HarnessInstaller,
  readManifest,
  validateSafeCommand
} from "../dist/index.js";

function repo(files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dlm-pm-"));
  for (const [rel, content] of Object.entries(files)) fs.writeFileSync(path.join(dir, rel), content);
  return dir;
}

const pkg = (extra: object = {}) =>
  JSON.stringify({ name: "fixture", scripts: { lint: "eslint .", typecheck: "tsc", build: "tsc", test: "vitest" }, ...extra });

describe("Package manager detection and generated validators", () => {
  it("prefers the packageManager field, then lockfiles, then npm", () => {
    const cases: Array<[Record<string, string>, string, string]> = [
      [{ "package.json": pkg({ packageManager: "pnpm@10.4.0" }), "package-lock.json": "{}" }, "pnpm", "packageManager-field"],
      [{ "package.json": pkg(), "pnpm-lock.yaml": "" }, "pnpm", "lockfile"],
      [{ "package.json": pkg(), "yarn.lock": "" }, "yarn", "lockfile"],
      [{ "package.json": pkg(), "bun.lock": "" }, "bun", "lockfile"],
      [{ "package.json": pkg(), "package-lock.json": "{}" }, "npm", "lockfile"],
      [{ "package.json": pkg() }, "npm", "default"]
    ];
    for (const [files, id, source] of cases) {
      const dir = repo(files);
      try {
        const pm = detectPackageManager(dir);
        assert.equal(pm.id, id, JSON.stringify(Object.keys(files)));
        assert.equal(pm.source, source);
      } finally {
        fs.rmSync(dir, { recursive: true, force: true });
      }
    }
  });

  it("init generates `<pm> run <script>` validators, lint included, and the working agreement follows", () => {
    const dir = repo({ "package.json": pkg({ packageManager: "pnpm@10.4.0" }), "pnpm-lock.yaml": "" });
    try {
      const res = new HarnessInstaller().init({ workspaceRoot: dir, profile: "typescript", runtimes: ["claude-code"] });
      assert.equal(res.packageManager, "pnpm");
      const validators = readManifest(dir).validators ?? [];
      assert.deepEqual(
        validators.map((v) => [v.id, v.command, ...(v.args ?? []), v.enabled, v.required]),
        [
          ["ts-lint", "pnpm", "run", "lint", true, true],
          ["ts-typecheck", "pnpm", "run", "typecheck", true, true],
          ["ts-build", "pnpm", "run", "build", true, true],
          ["ts-unit-test", "pnpm", "run", "test", true, true]
        ]
      );
      const claudeMd = fs.readFileSync(path.join(dir, "CLAUDE.md"), "utf8");
      assert.match(claudeMd, /`pnpm run lint`, `pnpm run typecheck`, `pnpm run build`, `pnpm run test`/);
      assert.doesNotMatch(claudeMd, /`npm /, "no npm leftovers");
      const report = new HarnessInstaller().validate(dir);
      assert.equal(report.valid, true, JSON.stringify(report.issues));
      assert.ok(!report.issues.some((i) => i.code === "VALIDATOR_PACKAGE_MANAGER_MISMATCH"));
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("writes validators for undefined scripts disabled instead of passing silently", () => {
    const dir = repo({ "package.json": JSON.stringify({ name: "x", scripts: { test: "node --test" } }), "yarn.lock": "" });
    try {
      new HarnessInstaller().init({ workspaceRoot: dir, profile: "node", runtimes: ["codex"] });
      const byId = Object.fromEntries((readManifest(dir).validators ?? []).map((v) => [v.id, v]));
      assert.equal(byId["ts-unit-test"]?.enabled, true);
      assert.deepEqual([byId["ts-unit-test"]?.command, ...(byId["ts-unit-test"]?.args ?? [])], ["yarn", "run", "test"]);
      assert.equal(byId["ts-lint"]?.enabled, false);
      assert.equal(byId["ts-build"]?.enabled, false);
      assert.ok(!(readManifest(dir).validators ?? []).some((v) => v.args?.includes("--if-present")));
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("allows pnpm, yarn and bun validators and warns (without rewriting) on a manager mismatch", () => {
    for (const pm of ["pnpm", "yarn", "bun"]) {
      assert.equal(validateSafeCommand(pm, ["run", "lint"]).safe, true, pm);
    }
    const manifest = {
      validators: [
        { id: "ts-lint", name: "Lint", kind: "lint" as const, command: "npm", args: ["run", "lint"] },
        { id: "old", name: "Old", kind: "build" as const, command: "npm", args: ["run", "x"], enabled: false },
        { id: "dotnet", name: "Build", kind: "build" as const, command: "dotnet", args: ["build"] }
      ]
    } as Parameters<typeof checkValidatorPackageManager>[0];
    const issues = checkValidatorPackageManager(manifest, { id: "pnpm", source: "lockfile" });
    assert.deepEqual(issues.map((i) => [i.code, i.severity, i.path]), [
      ["VALIDATOR_PACKAGE_MANAGER_MISMATCH", "warning", "$.validators[ts-lint]"]
    ]);
    assert.deepEqual(checkValidatorPackageManager(manifest, { id: "pnpm", source: "default" }), []);
  });

  it("keeps existing hand-edited manifests (e.g. `npm run <script>` without --if-present) valid", () => {
    const dir = repo({ "package.json": pkg(), "pnpm-lock.yaml": "" });
    try {
      const installer = new HarnessInstaller();
      installer.init({ workspaceRoot: dir, profile: "typescript", runtimes: ["claude-code"] });
      const manifestPath = path.join(dir, ".agents/harness.yaml");
      const edited = fs
        .readFileSync(manifestPath, "utf8")
        .replaceAll("command: pnpm", "command: npm");
      fs.writeFileSync(manifestPath, edited);
      installer.sync({ workspaceRoot: dir });
      assert.equal(readManifest(dir).validators?.[0]?.command, "npm", "sync never rewrites validators");
      const report = installer.validate(dir);
      assert.equal(report.valid, true);
      assert.equal(report.issues.filter((i) => i.code === "VALIDATOR_PACKAGE_MANAGER_MISMATCH").length, 4);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
