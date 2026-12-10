# Capability Resolver

The **Capability Resolver** module is responsible for automatically deciding which **Skills** and **MCPs** should be utilized during the execution of each Task by an Agent.

The objective is to eliminate manual decisions about capabilities, offloading this logic to a rules engine and environment analyzers.

## Architecture

The Capability Resolver follows a decoupled pipeline architecture:

1. **Project Analyzer**: Scans the target project (e.g., `package.json`, `tsconfig.json`) to determine languages and frameworks.
2. **Environment Analyzer**: Detects OS, Node.js version, and available system tools (Docker, Git).
3. **Rule Engine**: Evaluates YAML-based rules against the Task and contexts.
4. **Skill & MCP Resolvers**: Select the specific capabilities based on rules.
5. **Capability Validator**: Ensures the selected capabilities are registered, installed, and compatible.
6. **Capability Cache**: Caches the resulting `CapabilityPlan` to optimize repeated tasks.

## Adding Rules

Rules are defined in YAML format and stored in `.ai-platform/capabilities/rules.yaml`.

Example:

```yaml
rules:
  - name: Backend Node.js
    match:
      language: typescript
      tags:
        - backend
    skills:
      - backend-node
      - clean-architecture
    mcps:
      - filesystem
      - git
```

## Adding New Skills or MCPs

Skills and MCPs are registered via the `CapabilityRegistry`. You can interact with it via the CLI or programmatically.

```bash
platform skills add my-new-skill
platform mcps add figma-mcp
```

## Extensibility

The module is designed for extension. You can provide custom `ProjectAnalyzers` or `EnvironmentAnalyzers` by extending the base classes and registering them with the `CapabilityResolver` instance.

## Observability

The `CapabilityEventEmitter` emits lifecycle events such as `CapabilityResolved`, `SkillSelected`, and `CapabilityValidationFailed`. The dashboard consumes these events to display real-time metrics.
