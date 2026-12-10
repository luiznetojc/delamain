#!/usr/bin/env node
// node:sqlite (used for telemetry) prints an ExperimentalWarning on Node 22. That is
// noise for CLI users, so drop only that warning; every other warning is still shown.
const emitWarning = process.emitWarning.bind(process);
process.emitWarning = ((warning: string | Error, ...rest: unknown[]) => {
  const message = typeof warning === "string" ? warning : warning.message;
  if (message.includes("SQLite is an experimental feature")) return;
  return (emitWarning as (...args: unknown[]) => void)(warning, ...rest);
}) as typeof process.emitWarning;

// Imported after the filter is installed, because node:sqlite warns at load time.
const { DelamainCliApp } = await import("./app.js");

const app = new DelamainCliApp();
const res = app.run(process.argv.slice(2), process.cwd());

if (res.stdout) {
  process.stdout.write(res.stdout + (res.stdout.endsWith("\n") ? "" : "\n"));
}
if (res.stderr) {
  process.stderr.write(res.stderr + (res.stderr.endsWith("\n") ? "" : "\n"));
}
process.exit(res.exitCode);
