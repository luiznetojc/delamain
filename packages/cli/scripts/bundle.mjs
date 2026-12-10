// Builds the publishable `delamain-flow` package into packages/cli/release/.
// Workspace packages (@delamain/*) are bundled in; third-party dependencies stay
// external and are declared in the generated package.json with the ranges the
// workspace already uses.
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const cliDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = path.resolve(cliDir, '../..');
const outDir = path.join(cliDir, 'release');

// Collect every third-party dependency range declared across the workspace.
const ranges = {};
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name === 'package.json') {
      const pkg = JSON.parse(fs.readFileSync(full, 'utf8'));
      for (const [name, range] of Object.entries(pkg.dependencies ?? {})) {
        if (!String(range).startsWith('workspace:') && !ranges[name]) ranges[name] = range;
      }
    }
  }
};
walk(path.join(repoRoot, 'packages'));

const used = new Set();
const externalizeThirdParty = {
  name: 'externalize-third-party',
  setup(b) {
    b.onResolve({ filter: /^[^./]/ }, (args) => {
      if (args.path.startsWith('@delamain/') || args.path.startsWith('node:')) return undefined;
      const name = args.path.startsWith('@') ? args.path.split('/').slice(0, 2).join('/') : args.path.split('/')[0];
      if (!ranges[name]) return undefined; // node builtins resolve normally
      used.add(name);
      return { path: args.path, external: true };
    });
  },
};

fs.rmSync(outDir, { recursive: true, force: true });
await build({
  entryPoints: [path.join(cliDir, 'src/index.ts')],
  outfile: path.join(outDir, 'dist/dlm-flow.cjs'),
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node22',
  sourcemap: true,
  plugins: [externalizeThirdParty],
  logLevel: 'warning',
});

const harnessPkg = JSON.parse(fs.readFileSync(path.join(repoRoot, 'packages/harness/package.json'), 'utf8'));
const pkg = {
  name: 'delamain-flow',
  version: harnessPkg.version,
  description: 'Delamain orchestrator (dlm-flow): plan features into tasks, resolve skills/MCPs, budget context, and run AI agents through a quality-gated pipeline.',
  bin: { 'dlm-flow': './dist/dlm-flow.cjs' },
  files: ['dist'],
  engines: { node: '>=22.12.0' },
  dependencies: Object.fromEntries([...used].sort().map((n) => [n, ranges[n]])),
  keywords: harnessPkg.keywords,
  author: harnessPkg.author,
  homepage: harnessPkg.homepage,
  repository: { ...harnessPkg.repository, directory: 'packages/cli' },
  bugs: harnessPkg.bugs,
  license: 'MIT',
};
fs.writeFileSync(path.join(outDir, 'package.json'), JSON.stringify(pkg, null, 2) + '\n');
fs.copyFileSync(path.join(repoRoot, 'LICENSE'), path.join(outDir, 'LICENSE'));
fs.copyFileSync(path.join(cliDir, 'README.md'), path.join(outDir, 'README.md'));
console.log(`delamain-flow@${pkg.version} -> ${path.relative(repoRoot, outDir)} (deps: ${Object.keys(pkg.dependencies).join(', ')})`);
