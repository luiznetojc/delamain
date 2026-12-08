# CLI Architecture

A Command Line Interface (CLI) da **AI Development Platform** foi projetada para atuar como um dashboard em tempo real (um "sistema operacional" de terminal para agentes). Ela é construída sobre **Node.js, React e Ink**.

## Estrutura de Pastas

* `src/cli/` ou `src/index.tsx`: Entrypoint do binário. Instancia o `commander` para parsear argumentos e realizar o `render()` do `ink` para as telas específicas.
* `src/components/`: Componentes visuais atômicos (`Header`, `Spinner`, `ProgressBar`, `Badge`).
* `src/widgets/`: Agregadores lógicos de componentes (`AgentTable`, `QueuePanel`, `MetricsCards`).
* `src/screens/`: Visões mapeadas aos comandos (ex: `DashboardScreen` para `platform watch`, `LogsScreen` para `platform logs`).
* `src/events/`: Barramento global (`EventBus.ts`) usando `node:events` que desacopla a UI do `@prompt-mestre/core`. O Core emite os eventos e a UI escuta passivamente.
* `src/stores/`: Gerenciamento de estado global com **zustand** (`usePipelineStore.ts`). Ele assina o `EventBus` e mutaciona o estado que é reativamente refletido na UI pelo React.
* `src/theme/`: Definições de espaçamento, caracteres customizados (ex: barras e spinners) e cores, para fácil criação de outros temas.

## Fluxo de Eventos

1. O *Core* despacha um evento, ex: `eventBus.emit('TaskStarted', { ... })`.
2. O listener amarrado em `src/index.tsx` invoca o método do *Store*: `usePipelineStore.getState().startTask({ ... })`.
3. O *Zustand Store* recebe a payload, aplica mutação imutável ao estado e aciona o re-render.
4. O `Ink` calcula as diferenças no React Virtual DOM e redesenha apenas os nós do terminal modificados, garantindo 0 flickering.
