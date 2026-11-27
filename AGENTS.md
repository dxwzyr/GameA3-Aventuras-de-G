# Regras do projeto

- Crie um RPG clássico 2D top-down em pixel art. O personagem principal é um guerreiro e se move em grade, tile a tile.
- Use Phaser 3, TypeScript e Vite. Use `grid-engine` para o movimento em grade, mapas JSON exportados pelo Tiled e `phaser3-rex-plugins` para a interface.
- Use tiles de 32×32 pixels e spritesheets LPC com frames de 64×64 pixels para os personagens.
- Preserve a nitidez do pixel art com `pixelArt: true`, `roundPixels: true` e antialias desativado.
- Organize o código em `src/`, com os diretórios `scenes/`, `entities/`, `systems/`, `ui/` e `config/`.
- Use apenas assets de `public/assets/`. Não use assets, nomes ou mapas do jogo Tibia.
- Finalize toda tarefa com `npm run build` passando sem erros.
- A cada atualização, faça um commit descritivo das alterações da tarefa, envie-o ao GitHub e confirme que o remoto recebeu o commit. Preserve alterações alheias à tarefa. Se o push falhar, informe o commit local e o motivo do bloqueio.
  - No time de bots do OpenBot, a "atualização" é a etapa inteira: cada bot só faz commit local e o envio ao GitHub é um só, no fim da etapa, com `npm run entregar` (pedido do usuário em 26/11/2026).
  - Os devs do time trabalham em paralelo, cada um na sua área (`npm run area -- <nome>`, worktree fora do OneDrive); `npm run revisar` e `npm run entregar` juntam as áreas no `main` local com merge (nunca rebase em `main`).
  - Quem trabalha fora do time de bots (Codex, outra sessão do Claude) não envia ao GitHub enquanto o time está no meio de uma etapa: antes do push, rode `npm run area -- --lista` e siga a última linha (`PUSH POR FORA: liberado` ou `espere`). Sobra de bot parado há 20 min ou mais não bloqueia. Envio por fora no meio da etapa gera conflito no `npm run entregar` e atrasa a entrega (aconteceu na 2.4c, 26/11/2026).
  - Antes de qualquer push, `npm run checar` tem que passar (o hook pre-push roda ele; onde não há hook, como o Codex na nuvem, rode à mão). Mudou `docs/arte/antes-depois/antes` ou `armas-antes`? Rode `npm run arte:diff -- --aceitar "motivo"` DEPOIS da última regeração, senão o push de todo mundo trava (aconteceu no 72d675d, 27/11/2026).
- Escreva os comentários do código e os textos do jogo em português.

## Reaproveitamento de ferramentas

- Antes de implementar um recurso, consulte os repositórios indicados pelo usuário que possam ajudar. Priorize reaproveitar ferramentas, técnicas e exemplos compatíveis com o jogo e teste o resultado com os assets do projeto.
- Para sprites e animações, consulte Universal LPC Spritesheet Character Generator e lpctools para folhas LPC, Aseprite, LibreSprite, Pixelorama e Piskel para edição, e Phaser Examples para integração no Phaser.
- Para áudio, consulte as ferramentas de síntese, MIDI, edição e conversão já fornecidas pelo usuário. Mantenha ferramentas de produção em ambiente separado sempre que possível. Ao incorporar código ou assets ao jogo, confira a licença e registre a origem e os créditos exigidos.

## Responsabilidades

- O Codex e o Claude podem desenvolver o jogo, incluindo implementação, correções, refatoração, testes e publicação das atualizações no GitHub, sempre seguindo as regras deste arquivo.
- Antes de desenvolver um pedido do usuário, o agente descreve em linguagem simples o que entendeu e como isso se encaixa no plano do projeto, e só começa depois da aprovação do usuário.
- O Claude também instala no PC do usuário a versão publicada no GitHub e escreve prompts (para o Codex e de arte, por exemplo para o Nano Banana). As regras do Claude estão em `CLAUDE.md`.
