// Reproducible benchmark suite for the Delamain harness (`dlm`).
// Run with: pnpm --filter @delamain/harness bench   (builds first)
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { performance } from "node:perf_hooks";
import {
  HandoffManager,
  HarnessCatalog,
  HarnessInstaller,
  TelemetryStore,
  WorkflowEngine
} from "../dist/index.js";

function stats(samples) {
  const sorted = [...samples].sort((a, b) => a - b);
  const pick = (q) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];
  const avg = samples.reduce((s, v) => s + v, 0) / samples.length;
  return { avg, p50: pick(0.5), p95: pick(0.95), opsPerSec: 1000 / avg };
}

function measure(n, fn) {
  const samples = [];
  for (let i = 0; i < n; i++) {
    const t0 = performance.now();
    fn(i);
    samples.push(performance.now() - t0);
  }
  return stats(samples);
}

const fmt = (ms) => (ms < 1 ? `${(ms * 1000).toFixed(2)}µs` : `${ms.toFixed(2)}ms`);
const num = (v) => Math.round(v).toLocaleString("en-US");
const line = (s) => `avg=${fmt(s.avg)} | p50=${fmt(s.p50)} | p95=${fmt(s.p95)} | ${num(s.opsPerSec)} ops/s`;

function tmpDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

const git = (cwd, ...args) => spawnSync("git", args, { cwd, stdio: "ignore" });

const cleanup = [];
try {
  const catalog = new HarnessCatalog();
  const engine = new WorkflowEngine();
  const feature = catalog.getWorkflow("feature").definition;

  // Warm-up (JIT + schema caches)
  for (let i = 0; i < 200; i++) engine.validateAndPlan(feature);

  // 1. Built-in workflow: schema validation + DAG checks + wave planning
  const wf = measure(5000, () => engine.validateAndPlan(feature));

  // 2. Same with a per-task override (disable a stage → transitive dependency reconciliation)
  const optionalStage = feature.stages.find((s) => !s.mandatoryGate && s.dependsOn.length > 0);
  const wfOverride = measure(5000, () =>
    engine.validateAndPlan(feature, { disableStages: optionalStage ? [optionalStage.id] : [] })
  );

  // 3. Synthetic 200-stage layered DAG (stress test for cycle detection + wave planning)
  const layers = 20;
  const width = 10;
  const stages = [];
  for (let l = 0; l < layers; l++) {
    for (let w = 0; w < width; w++) {
      stages.push({
        ...feature.stages[0],
        id: `s-${l}-${w}`,
        name: `Stage ${l}.${w}`,
        dependsOn: l === 0 ? [] : [`s-${l - 1}-${w}`, `s-${l - 1}-${(w + 1) % width}`],
        mandatoryGate: false
      });
    }
  }
  const bigWorkflow = { ...feature, id: "synthetic-200", stages };
  const bigPlan = engine.validateAndPlan(bigWorkflow);
  const wfBig = measure(500, () => engine.validateAndPlan(bigWorkflow));

  // 4. Harness install: `dlm init` into an empty repository (manifest + lockfile + runtime artifacts)
  const installer = new HarnessInstaller();
  const initStats = measure(20, () => {
    const dir = tmpDir("dlm-bench-init-");
    cleanup.push(dir);
    installer.init({ workspaceRoot: dir, profile: "typescript", projectName: "bench" });
  });

  // 5. SQLite telemetry: event ingestion throughput and idempotent dedup
  const telemetryDir = tmpDir("dlm-bench-telemetry-");
  cleanup.push(telemetryDir);
  const store = new TelemetryStore(telemetryDir);
  const session = store.startSession({ projectId: "bench", runtime: "claude-code", workflowId: "feature" });
  const events = 10_000;
  const t0 = performance.now();
  for (let i = 0; i < events; i++) {
    store.emit({
      eventType: "skill.invoked",
      projectId: "bench",
      sessionId: session.sessionId,
      runtime: "claude-code",
      payload: { skillName: "tdd", i }
    });
  }
  const ingestMs = performance.now() - t0;
  let duplicatesInserted = 0;
  const dedupStart = performance.now();
  for (let i = 0; i < 1000; i++) {
    const r = store.emit({
      eventId: "fixed-event-id",
      eventType: "skill.invoked",
      projectId: "bench",
      sessionId: session.sessionId,
      runtime: "claude-code"
    });
    if (r.inserted) duplicatesInserted++;
  }
  const dedupMs = performance.now() - dedupStart;
  const readStats = measure(50, () => store.getSessionEvents(session.sessionId));
  store.close();

  // 6. Cross-runtime handoff: create + verify against a live git repo with 50 tracked files
  const repo = tmpDir("dlm-bench-handoff-");
  cleanup.push(repo);
  git(repo, "init", "-b", "main");
  git(repo, "config", "user.email", "bench@delamain.dev");
  git(repo, "config", "user.name", "Delamain Bench");
  const relevantFiles = [];
  for (let i = 0; i < 50; i++) {
    const rel = `src/module${i}.ts`;
    fs.mkdirSync(path.join(repo, "src"), { recursive: true });
    fs.writeFileSync(path.join(repo, rel), `export const v${i} = ${i};\n`.repeat(200));
    relevantFiles.push({ path: rel, role: "module" });
  }
  git(repo, "add", ".");
  git(repo, "commit", "-m", "bench");
  const handoffs = new HandoffManager(repo);
  let lastId = "latest";
  const createStats = measure(20, () => {
    lastId = handoffs.createHandoff({
      sourceRuntime: "claude-code",
      targetRuntime: "codex",
      objective: "Benchmark handoff",
      workflowId: "feature",
      completedStages: ["planning"],
      pendingStages: ["implementation"],
      relevantFiles,
      nextActions: ["continue"]
    }).artifact.handoffId;
  });
  let consistent = true;
  const verifyStats = measure(20, () => {
    consistent = handoffs.verifyHandoff(lastId).consistent && consistent;
  });
  fs.appendFileSync(path.join(repo, "src/module0.ts"), "// tampered\n");
  const tamperDetected = !handoffs.verifyHandoff(lastId).consistent;

  const out = [
    "",
    "============ DELAMAIN HARNESS BENCHMARK RESULTS ============",
    `Node: ${process.version} | Platform: ${process.platform} (${process.arch})`,
    "------------------------------------------------------------",
    `1. WorkflowEngine.validateAndPlan — built-in 'feature' (${feature.stages.length} stages, n=5,000):`,
    `   ${line(wf)}`,
    `2. validateAndPlan + stage override (disable '${optionalStage?.id ?? "none"}', n=5,000):`,
    `   ${line(wfOverride)}`,
    `3. validateAndPlan — synthetic 200-stage DAG (${bigPlan.waves?.length ?? "?"} waves, n=500):`,
    `   ${line(wfBig)}`,
    "4. dlm init (typescript profile, empty repo, n=20):",
    `   ${line(initStats)}`,
    `5. TelemetryStore (SQLite WAL): ${num(events)} events ingested in ${ingestMs.toFixed(1)}ms — ${num((events / ingestMs) * 1000)} events/s`,
    `   idempotent re-emit (same eventId x1,000): ${duplicatesInserted} row stored (${num((1000 / dedupMs) * 1000)} checks/s)`,
    `   getSessionEvents (${num(events + 1)} rows, n=50): ${line(readStats)}`,
    "6. HandoffManager — git repo, 50 relevant files (n=20 each):",
    `   create: ${line(createStats)}`,
    `   verify: ${line(verifyStats)} | consistent=${consistent} | tamper detected=${tamperDetected}`,
    "============================================================",
    ""
  ];
  console.log(out.join("\n"));

  if (!consistent || !tamperDetected || duplicatesInserted !== 1 || !bigPlan.valid || !engine.validateAndPlan(feature).valid) {
    console.error("Benchmark sanity checks failed.");
    process.exitCode = 1;
  }
} finally {
  for (const dir of cleanup) fs.rmSync(dir, { recursive: true, force: true });
}
