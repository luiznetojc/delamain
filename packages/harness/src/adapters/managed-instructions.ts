import fs from "node:fs";
import type { HarnessCatalog } from "../core/catalog.js";
import { computeSha256, mergeManagedMarkdown, resolveSafeWorkspacePath } from "../core/security.js";
import type { HarnessManifest, ManagedFileEntry, RuntimeId } from "../core/types.js";

/** Shell form of the manifest's enabled validators, e.g. "npm run build --if-present", "npm test". */
export function validationCommands(manifest: HarnessManifest): string {
  const commands = (manifest.validators ?? [])
    .filter((v) => v.enabled !== false)
    .map((v) => [v.command, ...(v.args ?? [])].join(" "));
  return commands.length > 0 ? commands.map((c) => `\`${c}\``).join(", ") : "the project's own build and test commands";
}

export function renderInstructionTemplate(template: string, manifest: HarnessManifest): string {
  return template
    .replaceAll("{{PROJECT_NAME}}", manifest.project.name)
    .replaceAll("{{PROFILE}}", manifest.profile)
    .replaceAll("{{DEFAULT_WORKFLOW}}", manifest.workflows.default)
    .replaceAll("{{SKILLS_LIST}}", manifest.skills.join(", "))
    .replaceAll("{{VALIDATION_COMMANDS}}", validationCommands(manifest));
}

/**
 * Projects the managed section of an instructions file (AGENTS.md, CLAUDE.md).
 * Idempotent; content outside the managed markers is always preserved.
 */
export function syncManagedInstructions(
  workspaceRoot: string,
  relPath: "AGENTS.md" | "CLAUDE.md",
  manifest: HarnessManifest,
  catalog: HarnessCatalog,
  runtime: RuntimeId
): ManagedFileEntry {
  const abs = resolveSafeWorkspacePath(workspaceRoot, relPath);
  const existing = fs.existsSync(abs) ? fs.readFileSync(abs, "utf8") : null;
  const rendered = renderInstructionTemplate(catalog.getTemplate(`${relPath}.tpl`), manifest);
  const merged = mergeManagedMarkdown(existing, rendered);
  fs.writeFileSync(abs, merged.content, "utf8");
  return { path: relPath, ownership: merged.ownership, runtime, sha256: computeSha256(merged.content) };
}

/** AGENTS.md is read by both Codex and Antigravity. */
export function syncAgentsMd(
  workspaceRoot: string,
  manifest: HarnessManifest,
  catalog: HarnessCatalog,
  runtime: RuntimeId
): ManagedFileEntry {
  return syncManagedInstructions(workspaceRoot, "AGENTS.md", manifest, catalog, runtime);
}
