import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import YAML from "yaml";
import {
  collectChangedPaths,
  DelamainCliApp,
  firstMatchingPath,
  HarnessCatalog,
  HarnessInstaller,
  resolveStageModel,
  WorkflowEngine,
  type WorkflowDefinition
} from "../dist/index.js";

const engine = new WorkflowEngine();
const catalog = new HarnessCatalog();

function featureWithGate(paths: string[], enabled = true): WorkflowDefinition {
  const wf = structuredClone(catalog.getWorkflow("feature").definition);
  const stage = wf.stages.find((s) => s.id === "security-review")!;
  stage.enabled = enabled;
  stage.mandatoryWhen = { paths };
  return wf;
}

describe("Path-conditional mandatory gates (mandatoryWhen)", () => {
  it("matches repo-relative globs: * within a segment, ** across directories, trailing / for a directory", () => {
    const globs = ["apps/api/src/auth/**", "apps/worker-open-finance/", "*.env"];
    assert.equal(firstMatchingPath(globs, ["apps/api/src/auth/jwt.guard.ts"]), "apps/api/src/auth/jwt.guard.ts");
    assert.equal(firstMatchingPath(globs, ["apps/worker-open-finance/src/a/b.ts"]), "apps/worker-open-finance/src/a/b.ts");
    assert.equal(firstMatchingPath(globs, ["prod.env"]), "prod.env");
    assert.equal(firstMatchingPath(globs, ["apps/api/src/users/user.ts", "config/prod.env", "apps/api/src/authx.ts"]), null);
    assert.equal(firstMatchingPath(["**/auth/**"], ["auth/x.ts"]), "auth/x.ts");
    assert.equal(firstMatchingPath(["src/?.ts"], ["src/a.ts", "src/ab.ts"]), "src/a.ts");
  });

  it("makes a matching stage a protected mandatory gate, enabling it if needed", () => {
    const touched = engine.validateAndPlan(featureWithGate(["apps/api/src/auth/**"], false), {
      changedPaths: ["README.md", "apps/api/src/auth/session.ts"]
    });
    assert.equal(touched.valid, true);
    const stage = touched.enabledStages.find((s) => s.id === "security-review");
    assert.equal(stage?.mandatoryGate, true);
    assert.ok(touched.issues.some((i) => i.code === "WORKFLOW_MANDATORY_WHEN_TRIGGERED" && i.severity === "info"));

    const disableAttempt = engine.validateAndPlan(featureWithGate(["apps/api/src/auth/**"]), {
      changedPaths: ["apps/api/src/auth/session.ts"],
      disableStages: ["security-review"]
    });
    assert.equal(disableAttempt.valid, false);
    assert.ok(disableAttempt.issues.some((i) => i.code === "WORKFLOW_MANDATORY_GATE_PROTECTED"));

    const untouched = engine.validateAndPlan(featureWithGate(["apps/api/src/auth/**"]), {
      changedPaths: ["apps/web/page.tsx"],
      disableStages: ["security-review"]
    });
    assert.equal(untouched.valid, true, "optional again when the sensitive paths are not touched");
    assert.ok(untouched.skippedStages.some((s) => s.id === "security-review"));

    const notEvaluated = engine.validateAndPlan(featureWithGate(["apps/api/src/auth/**"], false));
    assert.ok(notEvaluated.skippedStages.some((s) => s.id === "security-review"));
  });

  it("rejects invalid globs and flags redundant declarations in workflow validation", () => {
    for (const bad of ["/etc/**", "../outside/**", "apps\\api\\**", " "]) {
      const plan = engine.validateAndPlan(featureWithGate([bad]));
      assert.equal(plan.valid, false, bad);
      assert.ok(plan.issues.some((i) => i.code === "WORKFLOW_MANDATORY_WHEN_INVALID_PATH"), bad);
    }
    const emptyList = engine.validateAndPlan(featureWithGate([]));
    assert.ok(emptyList.issues.some((i) => i.code === "SCHEMA_MIN_ITEMS"));

    const redundant = structuredClone(catalog.getWorkflow("feature").definition);
    const verification = redundant.stages.find((s) => s.id === "verification")!;
    verification.mandatoryWhen = { paths: ["src/**"] };
    const plan = engine.validateAndPlan(redundant);
    assert.equal(plan.valid, true);
    assert.ok(plan.issues.some((i) => i.code === "WORKFLOW_MANDATORY_WHEN_REDUNDANT"));
  });

  it("CLI: workflow validate/show evaluate gates from --changed or from git changes", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dlm-gates-"));
    try {
      fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify({ name: "g", scripts: { test: "node -e 0" } }));
      spawnSync("git", ["init", "-b", "main"], { cwd: dir });
      spawnSync("git", ["-c", "user.email=t@t", "-c", "user.name=t", "commit", "--allow-empty", "-m", "init"], { cwd: dir });
      new HarnessInstaller().init({ workspaceRoot: dir, profile: "node", runtimes: ["claude-code"] });

      const wfPath = path.join(dir, ".agents/workflows/feature.yaml");
      const wf = YAML.parse(fs.readFileSync(wfPath, "utf8")) as WorkflowDefinition;
      wf.stages.find((s) => s.id === "security-review")!.mandatoryWhen = { paths: ["apps/api/src/auth/**"] };
      fs.writeFileSync(wfPath, YAML.stringify(wf));

      const cli = new DelamainCliApp();
      const explicit = cli.run(["workflow", "show", "feature", "--changed", "apps/api/src/auth/a.ts", "--cwd", dir]);
      assert.match(explicit.stdout, /security-review\[[^\]]*MANDATORY_GATE/);
      const blocked = cli.run(["workflow", "validate", "feature", "--changed", "apps/api/src/auth/a.ts", "--disable-stage", "security-review", "--cwd", dir]);
      assert.equal(blocked.exitCode, 1);

      // Without --changed, the working tree (incl. untracked files) is the change set.
      assert.doesNotMatch(cli.run(["workflow", "show", "feature", "--cwd", dir]).stdout, /security-review\[[^\]]*MANDATORY_GATE/);
      fs.mkdirSync(path.join(dir, "apps/api/src/auth"), { recursive: true });
      fs.writeFileSync(path.join(dir, "apps/api/src/auth/guard.ts"), "export {};\n");
      assert.ok(collectChangedPaths(dir)?.includes("apps/api/src/auth/guard.ts"));
      assert.match(cli.run(["workflow", "show", "feature", "--cwd", dir]).stdout, /security-review\[[^\]]*MANDATORY_GATE/);

      const unknownRef = cli.run(["workflow", "show", "feature", "--since", "no-such-ref", "--cwd", dir]);
      assert.match(unknownRef.stdout, /mandatoryWhen gates were not evaluated/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("Model selection without pinned model IDs", () => {
  it("ships workflows with runtime aliases instead of dated model IDs", () => {
    for (const wf of catalog.listWorkflows()) {
      for (const stage of wf.stages) {
        if (stage.preferredModel) {
          assert.match(stage.preferredModel, /^(opus|sonnet|haiku)$/, `${wf.id}/${stage.id}`);
        }
      }
    }
  });

  it("resolves preferredModel through the manifest models map, falling back to the role", () => {
    assert.equal(resolveStageModel({ role: "architect", preferredModel: "opus" }), "opus");
    assert.equal(resolveStageModel({ role: "architect", preferredModel: "opus" }, { opus: "claude-opus-5-5" }), "claude-opus-5-5");
    assert.equal(resolveStageModel({ role: "implementer" }, { implementer: "gpt-5.5-codex" }), "gpt-5.5-codex");
    assert.equal(resolveStageModel({ role: "implementer" }, {}), undefined);
    assert.equal(resolveStageModel({ role: "planner", preferredModel: "constructor" }, {}), "constructor");

    const plan = engine.validateAndPlan(catalog.getWorkflow("feature").definition, {
      models: { sonnet: "claude-sonnet-5-5", implementer: "gpt-5.5-codex" }
    });
    const byId = Object.fromEntries(plan.enabledStages.map((s) => [s.id, s.preferredModel]));
    assert.equal(byId.planning, "claude-sonnet-5-5");
    assert.equal(byId.architecture, "opus");
    assert.equal(byId.implementation, "gpt-5.5-codex");
    assert.equal(byId["security-review"], undefined, "runtime default");
  });

  it("accepts a models map in harness.yaml and rejects non-string entries", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dlm-models-"));
    try {
      fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify({ name: "m", scripts: { test: "node -e 0" } }));
      const installer = new HarnessInstaller();
      installer.init({ workspaceRoot: dir, profile: "node", runtimes: ["claude-code"] });
      const manifestPath = path.join(dir, ".agents/harness.yaml");
      const original = fs.readFileSync(manifestPath, "utf8");
      fs.writeFileSync(manifestPath, `${original}models:\n  opus: claude-opus-5-5\n`);
      assert.equal(installer.validate(dir).valid, true);
      const shown = new DelamainCliApp().run(["workflow", "show", "feature", "--json", "--cwd", dir]);
      const data = JSON.parse(shown.stdout) as { plan: { enabledStages: Array<{ id: string; preferredModel?: string }> } };
      assert.equal(data.plan.enabledStages.find((s) => s.id === "architecture")?.preferredModel, "claude-opus-5-5");

      fs.writeFileSync(manifestPath, `${original}models:\n  opus: 5\n`);
      assert.equal(installer.validate(dir).valid, false);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
