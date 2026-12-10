#!/usr/bin/env node
// Aggregates eval result files into Markdown tables.
// Usage: node evals/quality/summarize.mjs <results.json>[:arm=label,...] [...more]
//   e.g. node evals/quality/summarize.mjs phase1.json phase2.json:harness=harness-lean
import fs from 'node:fs';

const rows = [];
for (const spec of process.argv.slice(2)) {
  const [file, renames = ''] = spec.split(':');
  const map = Object.fromEntries(renames.split(',').filter(Boolean).map((p) => p.split('=')));
  for (const r of JSON.parse(fs.readFileSync(file, 'utf8')).results) rows.push({ ...r, arm: map[r.arm] ?? r.arm });
}

const median = (xs) => { if (!xs.length) return NaN; const s = [...xs].sort((a, b) => a - b); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
const pct = (n, d) => (d ? `${Math.round((100 * n) / d)}%` : 'n/a');
const k = (v) => `${(v / 1000).toFixed(1)}k`;
const arms = [...new Set(rows.map((r) => r.arm))];
const tasks = [...new Set(rows.map((r) => r.task))];

function stats(rs) {
  const u = rs.filter((r) => r.usage);
  return {
    runs: rs.length,
    acceptance: pct(rs.filter((r) => r.acceptance).length, rs.length),
    hidden: pct(rs.reduce((a, r) => a + r.hiddenPassed, 0), rs.reduce((a, r) => a + r.hiddenTests, 0)),
    project: pct(rs.filter((r) => r.projectTestsPass && r.typecheckPass).length, rs.length),
    testsAdded: mean(rs.map((r) => r.testsAdded)).toFixed(1),
    outOfScope: rs.reduce((a, r) => a + r.outOfScopeFiles.length, 0),
    total: mean(u.map((r) => r.usage.total_tokens)),
    output: mean(u.map((r) => r.usage.output_tokens + (r.usage.thinking_tokens ?? 0))),
    context: mean(u.map((r) => r.contextTokens ?? (r.usage.input_tokens ?? 0) + (r.usage.cache_read_tokens ?? 0))),
    // Median: robust to provider stalls (a hung API call can add minutes to one run).
    seconds: median(rs.map((r) => r.wallSeconds)),
  };
}

const header = '| Arm | Runs | Acceptance (all hidden tests) | Hidden tests passed | Project tests + typecheck | Tests added | Out-of-scope files | Tokens (in+out) | Output+thinking | Context processed | Time to deliver (median) |';
const sep = '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |';
const line = (label, s) => `| ${label} | ${s.runs} | ${s.acceptance} | ${s.hidden} | ${s.project} | ${s.testsAdded} | ${s.outOfScope} | ${k(s.total)} | ${k(s.output)} | ${k(s.context)} | ${s.seconds.toFixed(0)} s |`;

console.log('### Overall\n');
console.log([header, sep, ...arms.map((a) => line(a, stats(rows.filter((r) => r.arm === a))))].join('\n'));

const base = stats(rows.filter((r) => r.arm === arms[0]));
if (arms.length > 1) {
  console.log(`\n### Relative to \`${arms[0]}\`\n`);
  console.log('| Arm | Tokens | Context | Time |\n| --- | ---: | ---: | ---: |');
  const rel = (a, b) => `${a >= b ? '+' : ''}${(((a - b) / b) * 100).toFixed(0)}%`;
  for (const a of arms.slice(1)) {
    const s = stats(rows.filter((r) => r.arm === a));
    console.log(`| ${a} | ${rel(s.total, base.total)} | ${rel(s.context, base.context)} | ${rel(s.seconds, base.seconds)} |`);
  }
}

console.log('\n### Per task\n');
console.log([header.replace('| Arm |', '| Task / arm |'), sep,
  ...tasks.flatMap((t) => arms.map((a) => [t, a, rows.filter((r) => r.task === t && r.arm === a)])
    .filter(([, , rs]) => rs.length).map(([t, a, rs]) => line(`${t} / ${a}`, stats(rs))))].join('\n'));
