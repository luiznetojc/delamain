# CLI Development Guide

Bem-vindo ao guia de desenvolvimento da CLI da **AI Development Platform**.

## Como criar novos Componentes
1. Acesse a pasta `src/components/`.
2. Componentes base devem usar estritamente `ink` (como `<Box>`, `<Text>`).
3. Para acessar o tema central, utilize `import { theme } from '../theme/index.js'`. Nunca injete cores mágicas ou hard-coded.
4. Exporte o componente em `src/components/index.ts`.

## Como criar novos Comandos e Telas
1. Crie a Screen correspondente em `src/screens/NovaScreen.tsx`.
2. Adicione a tela ao index em `src/screens/index.ts`.
3. No arquivo `src/index.tsx`, registre o novo comando no `commander` e faça o binding com `mountScreen`:

```typescript
program
  .command('novo')
  .description('Meu novo comando')
  .action(() => {
    mountScreen(NovaScreen);
  });
```

## Como consumir novos Eventos
1. Adicione a nova interface e nome do evento em `src/events/types.ts`.
2. Adicione a função para lidar com o evento no `src/stores/usePipelineStore.ts`.
3. Adicione o listener em `src/index.tsx`:
```typescript
eventBus.on('MeuNovoEvento', usePipelineStore.getState().meuMetodoDaStore);
```

## Testando
- Para rodar testes: `pnpm test`
- Para gerar uma mock session interativa, o arquivo `src/utils/mockEvents.ts` permite visualizar os componentes alterando de estado em tempo real sem integração direta com o Core.

A arquitetura foi projetada para ser robusta, não gerar flickering (piscar tela) e parecer uma autêntica UI profissional.
