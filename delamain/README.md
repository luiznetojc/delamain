# AI Development Platform - Prompt Mestre

Uma plataforma completa para orquestrar agentes de IA no desenvolvimento de projetos de software de forma modular, com Clean Architecture.

## Características

- 🤖 Agnóstico a Modelos: Suporta Antigravity, Claude, OpenAI Codex, Gemini, etc.
- 🧩 Arquitetura de Plugins (Hexagonal/Ports and Adapters).
- 🔄 Motor de Workflow via YAML.
- 🧠 Memória Persistente e Gerenciamento Inteligente de Contexto.
- 🔌 Orientado a Eventos.

## Estrutura do Monorepo (pnpm)

- `packages/core`: Lógica de Domínio e Orquestração (Zero dependências de implementações concretas).
- `packages/providers/*`: Adaptadores para APIs de IAs.
- `packages/agents/*`: Agentes especializados (Planner, Developer, Reviewer, etc).
- `packages/plugins/*`: Funcionalidades como Validator, GitManager, Storage.
- `apps/cli`: Interface de linha de comando.
- `apps/dashboard`: Dashboard API (Fastify).

## Como Executar

1. Instale as dependências:
   ```bash
   pnpm install
   ```

2. Realize o build:
   ```bash
   pnpm run build
   ```

3. Inicie o dashboard ou use a CLI:
   ```bash
   cd apps/dashboard && pnpm run dev
   ```

## Documentação

Consulte a pasta `/docs` para visualizar manuais completos sobre como criar Providers, Agents, e rodar o Workflow.

## Licença

MIT License.
