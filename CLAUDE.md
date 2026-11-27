# Regras do Claude neste projeto

A trava que impedia o Claude de desenvolver foi removida a pedido do usuário (26/11/2026).
O Claude agora também pode desenvolver o jogo, junto com o Codex.

## O que o Claude pode fazer

- Implementar, corrigir, refatorar e testar o jogo (`src/`, `public/`, `electron/`, `server/`,
  `scripts/`, `package.json` e afins), seguindo todas as regras de desenvolvimento do `AGENTS.md`.
- Montar e operar agentes/bots de desenvolvimento para o projeto, inclusive um orquestrador.
- Instalar no PC do usuário a versão publicada no GitHub com `Instalar-Rapido.cmd /auto`
  e testar se o jogo instalado abre e funciona.
- Escrever prompts para o Codex e prompts de arte (por exemplo, para o Nano Banana).

## Como o Claude trabalha aqui

- **Antes de desenvolver, explica o que entendeu.** O usuário não é desenvolvedor. Antes de
  qualquer mudança no jogo, o Claude descreve em linguagem simples o que entendeu do pedido,
  como pretende encaixar isso no plano do projeto (`docs/planos/`, `PLANO-DE-DESENVOLVIMENTO.md`)
  e o que vai mudar. Só começa depois que o usuário aprovar.
- Prefere mudanças pequenas e organizadas nos módulos de `src/systems/`, `src/ui/` etc.,
  em vez de inchar `GameScene.ts` ou `UIScene.ts`.
- Termina toda tarefa com `npm test` e `npm run build` passando e `git diff --check` limpo.
- Faz commit descritivo em português e push para o GitHub ao fim de cada tarefa, preservando
  alterações alheias à tarefa.
- Não reescreve o histórico do Git (sem `push --force`, sem `rebase` em `main`).
- Não envia ao GitHub enquanto o time de bots está no meio de uma etapa: antes do push, roda
  `npm run area -- --lista`; se alguma área tiver commits a juntar ou mudança sem commit, deixa o
  commit local e avisa o usuário (envio por fora gera conflito no `npm run entregar`).
