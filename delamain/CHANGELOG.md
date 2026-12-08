# CHANGELOG

## [1.0.0] - 2026-07-28

### Added
- Monorepo structure using pnpm workspaces.
- `packages/core` containing Domain models and Abstract Interfaces for Clean Architecture.
- EventBus (MemoryEventBus) and Logger abstractions.
- ProjectManager, MemoryManager, ContextBuilder, and PromptBuilder.
- Initial Workflow Engine implementation that interprets YAML.
- Mock Provider in `packages/providers/mock-provider`.
- Base Agent, Planner Agent, and Developer Agent in `packages/agents/base-agent`.
- SQLite Storage adapter plugin.
- GitManager and Validator plugins for external interactions.
- CLI App (`apps/cli`) using Commander.
- Dashboard API (`apps/dashboard`) using Fastify and Zod.
- Full documentation in `/docs`.
