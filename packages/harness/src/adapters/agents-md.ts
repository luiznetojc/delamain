import fs from "node:fs";
import type { HarnessCatalog } from "../core/catalog.js";
import { computeSha256, mergeManagedMarkdown, resolveSafeWorkspacePath } from "../core/security.js";
import type { HarnessManifest, ManagedFileEntry, RuntimeId } from "../core/types.js";

/**
 * Projects the managed section of AGENTS.md. Shared by every runtime that reads
 * AGENTS.md (Codex and Antigravity); idempotent, and content outside the managed
 * markers is always preserved.
 */
export function syncAgentsMd(
  workspaceRoot: string,
  manifest: HarnessManifest,
  catalog: HarnessCatalog,
  runtime: RuntimeId
): ManagedFileEntry {
  const rel = "AGENTS.md";
  const abs = resolveSafeWorkspacePath(workspaceRoot, rel);
  const existing = fs.existsSync(abs) ? fs.readFileSync(abs, "utf8") : null;
  const template = catalog
    .getTemplate("AGENTS.md.tpl")
    .replaceAll("{{PROJECT_NAME}}", manifest.project.name)
    .replaceAll("{{PROFILE}}", manifest.profile)
    .replaceAll("{{DEFAULT_WORKFLOW}}", manifest.workflows.default)
    .replaceAll("{{SKILLS_LIST}}", manifest.skills.join(", "));

  const merged = mergeManagedMarkdown(existing, template);
  fs.writeFileSync(abs, merged.content, "utf8");
  return { path: rel, ownership: merged.ownership, runtime, sha256: computeSha256(merged.content) };
}
