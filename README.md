# Delamain — Provider-Agnostic AI Engineering Orchestrator

**Delamain** é uma plataforma modular de orquestração de agentes de IA para engenharia de software, construída em TypeScript (monorepo `pnpm`) seguindo **Clean Architecture** e **Arquitetura Hexagonal (Ports & Adapters)**.

O objetivo do Delamain é desacoplar o **processo de engenharia** da **ferramenta de IA escolhida**. Independentemente de o time executar etapas com **Claude Code, GitHub Copilot, OpenAI Codex, Antigravity ou um modelo local**, o planejamento, a resolução de capacidades (Skills e MCPs), o orçamento de contexto, as remediações e os gates de validação funcionam exatamente da mesma forma.

---

## Por que o Delamain existe?

No ecossistema atual, times de desenvolvimento alternam constantemente entre múltiplos coding agents e LLMs. O problema é que cada ferramenta impõe seu próprio formato de regras, skills, MCPs, gerenciamento de contexto e fluxo de execução — gerando **vendor lock-in operacional** e resultados inconsistentes.

O Delamain resolve isso colocando uma camada determinística de engenharia acima dos provedores:

- **Agnóstico a provedores (`AIProvider` Port):** o `Core` não importa nenhum SDK de LLM. Trocar de provedor é trocar um adaptador via configuração (`config.yaml`).
- **Workflows declarativos em YAML + Event-Driven:** pipelines multi-agente (`Planner → Architect → Developer → Reviewer → Tester`) coordenados por `WorkflowEngine` e `MemoryEventBus`.
- **Capability Resolver automático:** analisa projeto + ambiente e decide, via motor de regras em YAML, quais **Skills** e **MCPs** carregar para cada tarefa — com cache determinístico e validação prévia.
- **Context Engine com controle de tokens:** alocação de budget por papel de agente (`BudgetManager`), deduplicação de contexto (`ContextCompressor`), filtragem de arquivos relevantes (`FileSelectionEngine`) e telemetria (`ContextTelemetry`).
- **Remediação e Guardrails embutidos:** isolamento de falhas, quarentena de tasks, diagnóstico de ambiente e validação automatizada antes de commit.

---

## Arquitetura do Monorepo

```text
delamain-workflow/
├── README.md
└── delamain/
    ├── apps/
    │   ├── cli/                        # Interface TUI interativa (React/Ink)
    │   └── dashboard/                  # Dashboard API (Fastify) + componentes
    ├── packages/
    │   ├── core/                       # Domínio puro, WorkflowEngine, PromptBuilder, EventBus
    │   ├── agents/base-agent/          # BaseAgent, PlannerAgent, DeveloperAgent
    │   ├── capability-resolver/        # Project/Env Analyzers, RuleEngine, Validator, Cache
    │   ├── context/                    # ContextManager, BudgetManager, ContextCompressor, Telemetry
    │   ├── config/                     # ConfigResolver (precedência local > global)
    │   ├── planner/                    # FeatureAnalyzer, Epic/Task/Roadmap Generators, Scheduler
    │   ├── runner/                     # TaskRunner e StateManager (backlog/running/done/failed/review)
    │   ├── providers/
    │   │   ├── antigravity-provider/   # Adaptador Antigravity CLI
    │   │   └── mock-provider/          # Adaptador determinístico para testes
    │   ├── plugins/
    │   │   ├── validator/              # Gate de lint + test + build
    │   │   ├── git-manager/            # Auto-commit rastreável por task
    │   │   └── storage-sqlite/         # Persistência SQLite
    │   ├── cli/                        # CLI principal (`delamain`)
    │   ├── dashboard/                  # Módulo de métricas/dashboard
    │   └── shared/                     # Utilitários compartilhados
    ├── examples/workflow.yaml          # Exemplo de pipeline declarativo
    ├── tests/                          # Suíte de testes unitários e integração (Vitest)
    ├── benchmarks/                     # Suíte de benchmarks reproduzíveis
    └── docs/                           # Documentação técnica detalhada
```

---

## Setup Completo

### 1. Pré-requisitos

- **Node.js** `>= 20.x` (testado em `v22.17.1`)
- **pnpm** `>= 9.x` (`corepack enable` ou `npm install -g pnpm`)
- **Git** instalado e configurado no `PATH`

### 2. Clonar e Instalar Dependências

```bash
git clone https://github.com/luiznetojc/delamain-workflow.git
cd delamain-workflow/delamain
pnpm install
```

### 3. Build do Monorepo

```bash
pnpm run build
```

Para compilar ou validar tipos de pacotes individuais:

```bash
npx tsc -p packages/core/tsconfig.json --noEmit
npx tsc -p packages/cli/tsconfig.json --noEmit
```

### 4. Configuração (Global e Local)

O `ConfigResolver` carrega configurações em cascata — a configuração **local** do repositório sobrescreve a configuração **global**:

1. **Global:** `~/.delamain/config.yaml`
2. **Local:** `<projeto>/.ai-platform/config.yaml`

Exemplo de `.ai-platform/config.yaml`:

```yaml
version: "1.0"
provider: antigravity # ou mock / adaptador customizado (claude-code, codex, copilot, etc.)
```

### 5. Configurar Regras de Capacidades (Skills & MCPs)

Defina regras em `.ai-platform/capabilities/rules.yaml` para que o **Capability Resolver** selecione automaticamente as Skills e MCPs adequados ao contexto do projeto e da tarefa:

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

### 6. Definir o Workflow Declarativo

Crie ou ajuste um arquivo `workflow.yaml` (veja `delamain/examples/workflow.yaml`):

```yaml
workflow:
  - Planner
  - Developer
  - Reviewer
  - Tester
  - Documenter
```

### 7. Verificar Ambiente e Executar a CLI

Após o build, você pode rodar o diagnóstico e os comandos da CLI:

```bash
# Diagnóstico do ambiente (.ai-platform, config.yaml, provider CLI)
node packages/cli/dist/index.js doctor

# Inicializar estrutura .ai-platform no projeto atual
node packages/cli/dist/index.js init

# Planejamento e execução de tarefas
node packages/cli/dist/index.js analyze
node packages/cli/dist/index.js feature
node packages/cli/dist/index.js plan
node packages/cli/dist/index.js run

# Operação, controle e observabilidade
node packages/cli/dist/index.js status
node packages/cli/dist/index.js tasks
node packages/cli/dist/index.js pause
node packages/cli/dist/index.js resume
node packages/cli/dist/index.js watch
node packages/cli/dist/index.js logs
node packages/cli/dist/index.js providers
node packages/cli/dist/index.js agents
node packages/cli/dist/index.js capabilities
```

> **Dica:** para disponibilizar o comando `delamain` globalmente no terminal durante o desenvolvimento, execute `pnpm link --global` dentro de `delamain/packages/cli`.

### 8. Executar o Dashboard API

```bash
cd apps/dashboard
pnpm run dev
```

---

## Mecanismos de Remediação e Guardrails

O Delamain trata falhas de agentes como cidadãos de primeira classe no fluxo:

| Camada | Mecanismo | Comportamento / Remediação |
| --- | --- | --- |
| **WorkflowEngine** | Failure Gate (`WorkflowFailed`) | Se qualquer agente retorna `success: false`, o pipeline interrompe imediatamente, emite `WorkflowFailed` com `step` e `error` e bloqueia etapas seguintes. |
| **StateManager** | Máquina de Estados em Disco | Transições determinísticas `backlog → running → done`. Em falha, a task vai para quarentena em `failed/` e pode ser movida para `review/` ou retomada com `pause` / `resume`. |
| **CapabilityValidator** | Pre-flight Check de Skills & MCPs | Valida skills, dependências transitivas e MCPs antes da execução; emite `CapabilityValidationFailed` com comandos de remediação (`platform skills add ...`, `platform mcps add ...`). |
| **Validator Plugin** | Quality Gate (`lint && test && build`) | Valida integridade do código antes que o `GitManager` execute auto-commit da task. |
| **BudgetManager** | Reserva de Emergência de Tokens | Divide o orçamento por papel (`Planner 15%`, `Architect 20%`, `Backend 35%`, `Reviewer 15%`, `Tester 15%`) mantendo **10% de reserva de emergência** para evitar estouro silencioso de janela. |
| **CLI Doctor** | Sanity Checks (`delamain doctor`) | Diagnostica presença de `.ai-platform`, `config.yaml` e binários de provedor no `PATH`. |

---

## Como Adicionar um Novo Provider (Claude Code, Codex, Copilot, etc.)

Como o Core segue Ports & Adapters, basta implementar a interface `AIProvider` de `packages/core` sem modificar uma única linha do motor de workflow:

```ts
import { AIProvider, AgentContext, Task, TaskResult } from '@prompt-mestre/core';

export class CustomCLIProvider implements AIProvider {
  name = 'CustomProvider';

  async execute(prompt: string): Promise<string> {
    // Invoca Claude Code CLI, Codex CLI, Copilot CLI, API HTTP ou modelo local
    return '...';
  }

  async newSession(projectId: string) { return `session-${projectId}`; }
  async closeSession() {}
  async uploadContext() {}
  async executeTask(task: Task, context: AgentContext): Promise<TaskResult> {
    const output = await this.execute(task.description);
    return { success: true, output };
  }
  async getStatus() { return 'idle' as const; }
  async cancel() {}
}
```

---

## Testes e Benchmarks

### Como Reproduzir

Dentro de `delamain/`:

```bash
# Executar toda a suíte de testes unitários e integração
pnpm run test

# Executar a suíte de benchmarks reproduzíveis
pnpm run bench
```

### Resultados Medidos

> **Ambiente de medição:** Node.js `v22.17.1` | macOS `darwin (arm64)` | Vitest `1.6.1`
> **Qualidade:** `7/7` suítes passando (`15/15` testes verdes, incluindo testes de agnostismo de provedor, failure gate, capability validator, compressão de contexto e quarentena de estado).

| Módulo / Cenário | Métrica Medida | Resultado |
| --- | --- | --- |
| **WorkflowEngine** (pipeline YAML 5 agentes, 12 eventos/run, `n=1.000`) | Latência de orquestração (sem rede LLM) | `avg 0.070 ms` (`p50 0.054 ms`, `p95 0.119 ms`) — **~14.287 workflows/s** |
| **RuleEngine** (avaliação de 50 regras YAML, `n=5.000`) | Latência por avaliação | `avg 0.95 µs` (`p95 0.96 µs`) — **~1,05M evals/s** |
| **CapabilityResolver** (Cold repo+env scan `n=10` vs `CapabilityCache` `n=5.000`) | Cold vs Cache Hit | `93.14 ms` → `7.69 µs` (**~12.116× mais rápido** em cache hit) |
| **ContextCompressor** (contexto multi-handoff com regras/ADRs repetidos) | Redução de tokens estimados | `696 → 245 tokens` (**-64,8% de tokens**) |
| **FileSelectionEngine** (repositório simulado com 500 arquivos) | Redução de superfície de arquivos | `500 → 6 arquivos` (**-98,8% de arquivos**) |
| **ContextManager** (`assembleContext` end-to-end, `n=1.000`) | Latência de montagem | `avg 11.25 µs` (`p95 12.21 µs`) |
| **MemoryEventBus** (5 subscribers simultâneos, `n=10.000` eventos) | Throughput de eventos | `9.94 ms` total — **~1,00M eventos/s** (**~5,03M entregas/s**) |

---

## Documentação Adicional

- [Visão Geral e Arquitetura](delamain/docs/index.md)
- [Capability Resolver](delamain/docs/capability-resolver.md)
- [Arquitetura da CLI](delamain/docs/cli/ARCHITECTURE.md)
- [Guia de Desenvolvimento da CLI](delamain/docs/cli/DEVELOPMENT_GUIDE.md)
- [Como Contribuir](delamain/CONTRIBUTING.md)

## Licença

MIT — veja [LICENSE](delamain/LICENSE).
