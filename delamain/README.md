# Delamain — AI Development Platform

Monorepo TypeScript (`pnpm`) do **Delamain**, uma plataforma modular e agnóstica a provedores para orquestração de agentes de IA em engenharia de software (Clean Architecture + Ports & Adapters).

> Para a visão completa, arquitetura, mecanismos de remediação e tabela de benchmarks, consulte o [README principal na raiz do repositório](../README.md).

## Setup Rápido

```bash
# 1. Instalar dependências (Node >= 20, pnpm >= 9)
pnpm install

# 2. Compilar todos os pacotes
pnpm run build

# 3. Rodar testes automatizados (Vitest)
pnpm run test

# 4. Rodar benchmarks reproduzíveis
pnpm run bench

# 5. Diagnosticar ambiente via CLI
node packages/cli/dist/index.js doctor
```

## Estrutura do Monorepo

- `packages/core`: Domínio, `WorkflowEngine`, `PromptBuilder`, `MemoryEventBus` (zero acoplamento a LLMs).
- `packages/capability-resolver`: Resolução automática de Skills e MCPs via regras YAML, cache e validação.
- `packages/context`: `ContextManager`, `BudgetManager`, `ContextCompressor`, `FileSelectionEngine` e telemetria.
- `packages/planner`: Quebra de features em épicos, tasks, dependências, prioridades e roadmap.
- `packages/runner`: `TaskRunner` e `StateManager` (`backlog → running → done | failed → review`).
- `packages/providers/*`: Adaptadores intercambiáveis de provedores (`antigravity-provider`, `mock-provider`).
- `packages/agents/*`: Agentes especializados (`PlannerAgent`, `DeveloperAgent`, `BaseAgent`).
- `packages/plugins/*`: `Validator` (`lint + test + build`), `GitManager` e `SQLiteStorage`.
- `packages/cli` e `apps/cli`: CLI principal (`delamain`) e TUI interativa.
- `apps/dashboard`: Dashboard API (Fastify).

## Documentação

Consulte [docs/index.md](docs/index.md) e [docs/capability-resolver.md](docs/capability-resolver.md).

## Licença

MIT License — veja [LICENSE](LICENSE).
