#!/usr/bin/env node
// Delivery-quality & efficiency eval: the same coding tasks given to an agent with and
// without the Delamain harness. Measures hidden-acceptance-test pass rate, project
// checks, scope discipline, tokens, context, turns, and time to deliver.
//
// Usage: node evals/quality/run.mjs [--reps 2] [--arms baseline,harness] [--tasks discount,format,split]
// Requires the Antigravity CLI (`agy`) on PATH and a built harness (pnpm build).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '../..');
const fixture = path.join(repoRoot, 'packages/harness/examples/ts-project');
const dlmBin = path.join(repoRoot, 'packages/harness/dist/cli/bin.js');

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const reps = Number(arg('reps', '2'));
const arms = arg('arms', 'baseline,harness').split(',');
const taskIds = arg('tasks', 'discount,format,split').split(',');
const outFile = arg('out', path.join(here, 'results', `run-${new Date().toISOString().replace(/[:.]/g, '-')}.json`));

// Real users install `dlm` globally; give the agent the same `dlm` on PATH.
const shimDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dlm-eval-bin-'));
fs.writeFileSync(path.join(shimDir, 'dlm'), `#!/bin/sh\nexec "${process.execPath}" --no-warnings "${dlmBin}" "$@"\n`, { mode: 0o755 });
const agentEnv = { ...process.env, PATH: `${shimDir}${path.delimiter}${process.env.PATH}` };

const run = (cmd, args, cwd, timeout = 15 * 60 * 1000, env = process.env) => {
  const t0 = Date.now();
  const r = spawnSync(cmd, args, { cwd, env, encoding: 'utf8', timeout, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 });
  return { code: r.status ?? -1, stdout: r.stdout ?? '', stderr: r.stderr ?? '', ms: Date.now() - t0 };
};
const git = (cwd, ...args) => run('git', ['-c', 'user.email=eval@delamain.dev', '-c', 'user.name=Delamain Eval', ...args], cwd);
const countTests = (file) => (fs.existsSync(file) ? (fs.readFileSync(file, 'utf8').match(/^\s*(it|test)\(/gm) ?? []).length : 0);
const tap = (out) => ({
  tests: Number(out.match(/^# tests (\d+)/m)?.[1] ?? 0),
  pass: Number(out.match(/^# pass (\d+)/m)?.[1] ?? 0),
});

function prepareWorkspace(arm, taskId, rep) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `dlm-eval-${taskId}-${arm}-${rep}-`));
  fs.cpSync(fixture, dir, { recursive: true });
  git(dir, 'init', '-q', '-b', 'main');
  git(dir, 'add', '-A');
  git(dir, 'commit', '-qm', 'fixture');
  if (arm === 'harness') {
    const r = run(process.execPath, ['--no-warnings', dlmBin, 'install', 'agy', '--cwd', dir], dir);
    if (r.code !== 0) throw new Error(`dlm install failed: ${r.stderr || r.stdout}`);
    git(dir, 'add', '-A');
    git(dir, 'commit', '-qm', 'dlm install agy');
  }
  return dir;
}

function evaluate(task, arm, rep) {
  const dir = prepareWorkspace(arm, task.id, rep);
  const baselineTests = countTests(path.join(dir, 'test/invoice.test.ts'));

  const agent = run('agy', ['--print', task.prompt, '--output-format', 'json', '--print-timeout', '900s'], dir, 16 * 60 * 1000, agentEnv);
  let report = {};
  try {
    report = JSON.parse(agent.stdout.trim().split('\n').filter((l) => l.startsWith('{')).pop() ?? '{}');
  } catch {
    report = {};
  }

  const changed = git(dir, 'status', '--porcelain', '--untracked-files=all').stdout
    .split('\n').filter(Boolean).map((l) => l.slice(3).trim())
    .filter((f) => !f.startsWith('.ai-harness-state/'));
  const outOfScope = changed.filter((f) => !task.expectedFiles.includes(f));

  const typecheck = run('npm', ['run', 'typecheck'], dir, 120_000);
  const projectTests = run('npm', ['test'], dir, 120_000);

  const hiddenRel = 'test/__hidden_acceptance__.test.ts';
  fs.copyFileSync(path.join(here, 'tasks', task.hiddenTest), path.join(dir, hiddenRel));
  const hidden = tap(run(process.execPath, ['--no-warnings', '--experimental-strip-types', '--test', '--test-reporter=tap', hiddenRel], dir, 120_000).stdout);

  return {
    task: task.id, arm, rep, workdir: dir,
    agentExit: agent.code, agentStatus: report.status ?? 'UNKNOWN',
    wallSeconds: agent.ms / 1000, agentSeconds: report.duration_seconds ?? null,
    turns: report.num_turns ?? null, usage: report.usage ?? null,
    // Context actually processed by the model: fresh input plus prompt-cache reads.
    contextTokens: report.usage ? (report.usage.input_tokens ?? 0) + (report.usage.cache_read_tokens ?? 0) : null,
    hiddenTests: hidden.tests, hiddenPassed: hidden.pass,
    acceptance: hidden.tests > 0 && hidden.pass === hidden.tests,
    typecheckPass: typecheck.code === 0, projectTestsPass: projectTests.code === 0,
    testsAdded: countTests(path.join(dir, 'test/invoice.test.ts')) - baselineTests,
    changedFiles: changed, outOfScopeFiles: outOfScope,
  };
}

const tasks = taskIds.map((id) => JSON.parse(fs.readFileSync(path.join(here, 'tasks', `${id}.json`), 'utf8')));
const meta = {
  startedAt: new Date().toISOString(), node: process.version, platform: `${process.platform}/${process.arch}`,
  agent: `agy ${run('agy', ['--version'], repoRoot).stdout.trim()}`, reps, arms, tasks: taskIds,
};
fs.mkdirSync(path.dirname(outFile), { recursive: true });
const results = [];
// Interleave arms per repetition so drift in the provider affects both arms equally.
for (let rep = 1; rep <= reps; rep++) {
  for (const task of tasks) {
    for (const arm of arms) {
      const r = evaluate(task, arm, rep);
      results.push(r);
      fs.writeFileSync(outFile, JSON.stringify({ meta, results }, null, 2));
      console.log(`[${results.length}/${reps * tasks.length * arms.length}] ${task.id}/${arm}#${rep}: ` +
        `acceptance ${r.hiddenPassed}/${r.hiddenTests}, tests ${r.projectTestsPass ? 'ok' : 'FAIL'}, ` +
        `typecheck ${r.typecheckPass ? 'ok' : 'FAIL'}, tokens ${r.usage?.total_tokens ?? '?'} (context ${r.contextTokens ?? '?'}), ` +
        `turns ${r.turns ?? '?'}, ${r.wallSeconds.toFixed(0)}s, out-of-scope ${r.outOfScopeFiles.length}`);
    }
  }
}
meta.finishedAt = new Date().toISOString();
fs.writeFileSync(outFile, JSON.stringify({ meta, results }, null, 2));
console.log(`results -> ${path.relative(repoRoot, outFile)}`);
