// Lints the repository's plain JavaScript (hooks, build and eval scripts). TypeScript sources are
// covered by `tsc --strict` (pnpm typecheck / build); there is no TypeScript ESLint parser here.
import js from "@eslint/js";

const nodeGlobals = Object.fromEntries(
  ["process", "console", "Buffer", "URL", "setTimeout", "clearTimeout", "setInterval", "clearInterval", "structuredClone", "fetch"].map(
    (name) => [name, "readonly"]
  )
);

export default [
  { ignores: ["**/node_modules/**", "**/dist/**", "**/release/**", "**/.ai-harness-state/**", ".agents/hooks/**"] },
  {
    files: ["**/*.{js,mjs,cjs}"],
    ...js.configs.recommended,
    languageOptions: { ecmaVersion: "latest", sourceType: "module", globals: nodeGlobals }
  },
  {
    // The hook runs on whatever `node` a runtime finds on PATH: keep it to ES2022 syntax.
    files: ["packages/harness/hooks/**/*.mjs"],
    languageOptions: { ecmaVersion: 2022 }
  }
];
