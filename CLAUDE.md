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
- Termina toda tarefa com **`npm run checar`** passando, uma vez só. Ele já roda test, build,
  arte e `git diff --check` e grava o carimbo, então o hook do push não repete os ~70 s.
  Não rodar `npm test` + `npm run build` separados antes (o hook rodaria tudo de novo).
  No vai-e-vem da tarefa, use `npm run checar -- --rapido` (~10 s).
- Faz commit descritivo em português e push para o GitHub ao fim de cada tarefa, preservando
  alterações alheias à tarefa. Mensagem do commit sempre por arquivo (`git commit -F arquivo`):
  aspas e acentos quebram o `-m` no PowerShell.
- Não reescreve o histórico do Git (sem `push --force`, sem `rebase` em `main`).
- Não envia ao GitHub enquanto o time de bots está no meio de uma etapa: antes do push, roda
  `npm run area -- --lista` e segue a última linha (`PUSH POR FORA: liberado` ou `espere`).
  Sobra de bot parado há 20 min ou mais não bloqueia. Se for `espere`, deixa o commit local e avisa o usuário.
- Para o usuário testar uma mudança que ainda não foi ao GitHub: `Instalar-Rapido.cmd /auto /local`
  (instala o código desta pasta como está). Sem `/local`, o instalador só instala o GitHub e,
  com commit local, abre a versão antiga e avisa com `[AVISO] NAO instalei`.
