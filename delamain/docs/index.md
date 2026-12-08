# Documentação Oficial - AI Development Platform (Prompt Mestre)

Bem-vindo à documentação oficial da plataforma de orquestração de IAs.

## Visão Geral da Plataforma

O Prompt Mestre é um orquestrador agnóstico de provedor e focado em engenharia de software automatizada.
Através de um arquivo `workflow.yaml`, você define a ordem dos agentes (Planner, Developer, Tester, etc.) e o sistema cuida do resto, gerenciando contexto, memória e interações com repositórios e ferramentas locais (git, linters).

## Arquitetura (Clean Architecture & Hexagonal)

A plataforma obedece rigorosamente a Clean Architecture:
1. **Core (`packages/core`)**: Contém os modelos (Task, Project) e interfaces (AIProvider, Agent, Storage). Nenhuma lógica específica de GPT, Claude ou Git existe aqui.
2. **Plugins (`packages/plugins`, `packages/providers`)**: Implementam as interfaces do Core. O `mock-provider` implementa `AIProvider`. O `storage-sqlite` implementa `Storage`.
3. **Application (`apps/cli`, `apps/dashboard`)**: Interfaces de uso pelo humano.

## Estrutura de Pastas
- `apps/`: Projetos executáveis (CLI, API).
- `packages/core/`: Domínio e UseCases.
- `packages/providers/`: Integrações com OpenAI, Antigravity, etc.
- `packages/agents/`: Implementações de perfis de IA.
- `packages/workflows/`: (Futuro) Definições e pacotes de fluxos.
- `packages/plugins/`: Utilitários externos acopláveis.
- `projects/`: Onde ficam os projetos gerados pela plataforma.
- `docs/`: Documentação geral.

## Como funciona o Core
O Core é um maestro. Ele expõe a `WorkflowEngine` que, dado um YAML, dispara o `AgentManager`. Ele usa o `EventBus` para transitar mensagens (`TaskStarted`, `AgentFinished`) sem acoplar classes diretamente.

## Como criar um novo Provider
1. Crie uma pasta `packages/providers/meu-provedor`.
2. Implemente a interface `AIProvider` importada de `@prompt-mestre/core`.
3. Registre o provedor no arquivo de configuração principal (via injeção de dependência na CLI ou Dashboard).

## Como funciona o Context e Prompt Builder
- **Context Builder**: Lê os arquivos relevantes (como `decisions.md` e `architecture.md`) através do `MemoryManager` e estrutura os artefatos limitando tokens (estratégia futura de vector db ou sumarização).
- **Prompt Builder**: Une as Regras do Sistema, as informações do Contexto e o Objetivo do Agente em uma string coesa que será enviada ao provedor.

## Fluxo Completo de Execução
1. Usuário roda `platform run` na CLI.
2. CLI lê o `workflow.yaml` e chama a `WorkflowEngine`.
3. A Engine emite `WorkflowStarted` e carrega o primeiro agente (ex: `Planner`).
4. `Planner` recebe o contexto (via `ContextBuilder`), gera um plano e emite `AgentFinished`.
5. A Engine repassa o output para o próximo agente (`Developer`).
6. O `Developer` escreve código e emite `AgentFinished`.
7. O `EventBus` avisa os plugins. O `Validator` tenta fazer o build.
8. Se der erro, o `Debugger` agent pode ser chamado.
9. Se sucesso, o `GitManager` commita as alterações.

## Guia para Contribuir
Faça um fork do repositório, crie uma branch, garanta que `pnpm run build` e `pnpm run test` passam e abra um Pull Request. Respeite as regras de injeção de dependência e Open/Closed principle. Nunca altere o Core para suportar uma "feature específica" de um modelo LLM!
