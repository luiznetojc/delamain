import { spawnSync } from "node:child_process";

/**
 * Repo-relative path globs for `mandatoryWhen.paths`: `*` and `?` stay inside one path segment,
 * `**` spans directories, and a trailing `/` means everything below that directory.
 */
export function pathGlobProblem(glob: string): string | null {
  if (glob.trim().length === 0) return "is empty";
  if (glob.startsWith("/") || /^[a-zA-Z]:/.test(glob)) return "must be relative to the repository root";
  if (glob.includes("\\")) return "must use '/' as the path separator";
  if (glob.split("/").some((segment) => segment === "..")) return "must not contain '..'";
  return null;
}

export function pathGlobToRegExp(glob: string): RegExp {
  const normalized = (glob.startsWith("./") ? glob.slice(2) : glob).replace(/\/$/, "/**");
  let out = "";
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i]!;
    if (ch === "*" && normalized[i + 1] === "*") {
      const followedBySlash = normalized[i + 2] === "/";
      out += followedBySlash ? "(?:.*/)?" : ".*";
      i += followedBySlash ? 2 : 1;
    } else if (ch === "*") {
      out += "[^/]*";
    } else if (ch === "?") {
      out += "[^/]";
    } else {
      out += ch.replace(/[.+^${}()|[\]\\]/g, "\\$&");
    }
  }
  return new RegExp(`^${out}$`);
}

/** The first changed path matched by any of the globs, or null. */
export function firstMatchingPath(globs: string[], changedPaths: string[]): string | null {
  const patterns = globs.map(pathGlobToRegExp);
  for (const changed of changedPaths) {
    const normalized = changed.replace(/\\/g, "/").replace(/^\.\//, "");
    if (patterns.some((re) => re.test(normalized))) return changed;
  }
  return null;
}

/**
 * Paths changed in the working tree relative to `base` (default HEAD), plus untracked files,
 * relative to `cwd`. Returns null when git cannot answer (not a repository, unknown ref).
 */
export function collectChangedPaths(cwd: string, base = "HEAD"): string[] | null {
  const git = (args: string[]) => spawnSync("git", args, { cwd, encoding: "utf8", timeout: 10000 });
  if (git(["rev-parse", "--is-inside-work-tree"]).status !== 0) return null;

  const hasBase = git(["rev-parse", "--verify", "--quiet", `${base}^{commit}`]).status === 0;
  if (!hasBase && base !== "HEAD") return null;
  // Without any commit yet, compare the index against the empty tree instead.
  const diff = hasBase
    ? git(["diff", "--name-only", "--relative", base])
    : git(["diff", "--name-only", "--relative", "--cached"]);
  const untracked = git(["ls-files", "--others", "--exclude-standard"]);
  if (diff.status !== 0 || untracked.status !== 0) return null;

  const lines = `${diff.stdout}\n${untracked.stdout}`
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  return [...new Set(lines)].sort();
}
