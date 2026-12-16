import fs from "node:fs";
import path from "node:path";

export type PackageManagerId = "npm" | "pnpm" | "yarn" | "bun";

export const PACKAGE_MANAGERS: readonly PackageManagerId[] = ["npm", "pnpm", "yarn", "bun"];

export interface DetectedPackageManager {
  id: PackageManagerId;
  /** What decided it: the package.json `packageManager` field, a lockfile, or the npm fallback. */
  source: "packageManager-field" | "lockfile" | "default";
  /** Scripts declared in the root package.json (empty when there is none). */
  scripts: Set<string>;
}

const LOCKFILES: ReadonlyArray<[string, PackageManagerId]> = [
  ["pnpm-lock.yaml", "pnpm"],
  ["yarn.lock", "yarn"],
  ["bun.lock", "bun"],
  ["bun.lockb", "bun"],
  ["package-lock.json", "npm"],
  ["npm-shrinkwrap.json", "npm"]
];

/**
 * Detects the workspace's package manager. The `packageManager` field (Corepack) wins over
 * lockfiles because it is an explicit declaration; npm is the fallback.
 */
export function detectPackageManager(workspaceRoot: string): DetectedPackageManager {
  let pkg: { packageManager?: unknown; scripts?: Record<string, unknown> } = {};
  const pkgPath = path.join(workspaceRoot, "package.json");
  if (fs.existsSync(pkgPath)) {
    try {
      pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8")) as typeof pkg;
    } catch {
      pkg = {};
    }
  }
  const scripts = new Set(Object.keys(pkg.scripts ?? {}));

  if (typeof pkg.packageManager === "string") {
    const name = pkg.packageManager.split("@")[0] as PackageManagerId;
    if (PACKAGE_MANAGERS.includes(name)) return { id: name, source: "packageManager-field", scripts };
  }
  for (const [file, id] of LOCKFILES) {
    if (fs.existsSync(path.join(workspaceRoot, file))) return { id, source: "lockfile", scripts };
  }
  return { id: "npm", source: "default", scripts };
}

/** `<pm> run <script>`: the one invocation form npm, pnpm, yarn (classic and berry) and bun share. */
export function packageScriptCommand(pm: PackageManagerId, script: string): { command: string; args: string[] } {
  return { command: pm, args: ["run", script] };
}
