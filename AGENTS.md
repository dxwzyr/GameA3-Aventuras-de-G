# Regras do projeto

- Crie um RPG clássico 2D top-down em pixel art. O personagem principal é um guerreiro e se move em grade, tile a tile.
- Use Phaser 3, TypeScript e Vite. Use `grid-engine` para o movimento em grade, mapas JSON exportados pelo Tiled e `phaser3-rex-plugins` para a interface.
- Use tiles de 32×32 pixels e spritesheets LPC com frames de 64×64 pixels para os personagens.
- Preserve a nitidez do pixel art com `pixelArt: true`, `roundPixels: true` e antialias desativado.
- Organize o código em `src/`, com os diretórios `scenes/`, `entities/`, `systems/`, `ui/` e `config/`.
- Use apenas assets de `public/assets/`. Não use assets, nomes ou mapas do jogo Tibia.
- Finalize toda tarefa com `npm run build` passando sem erros.
- A cada atualização, faça um commit descritivo das alterações da tarefa, envie-o ao GitHub e confirme que o remoto recebeu o commit. Preserve alterações alheias à tarefa. Se o push falhar, informe o commit local e o motivo do bloqueio.
- Escreva os comentários do código e os textos do jogo em português.

## Responsabilidades

- O Codex é responsável pelo desenvolvimento do jogo, incluindo implementação, correções, testes e publicação das atualizações no GitHub.
- O Claude é responsável apenas por instalar no PC do usuário a versão publicada pelo Codex no GitHub e por escrever prompts para o usuário (prompts para o Codex e prompts de arte, por exemplo para o Nano Banana). Qualquer problema que exija alterar o código deve ser encaminhado ao Codex. As regras do Claude estão em `CLAUDE.md`.
