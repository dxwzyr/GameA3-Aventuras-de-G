# Regras do projeto

- Crie um RPG clássico 2D top-down em pixel art. O personagem principal é um guerreiro e se move em grade, tile a tile.
- Use Phaser 3, TypeScript e Vite. Use `grid-engine` para o movimento em grade, mapas JSON exportados pelo Tiled e `phaser3-rex-plugins` para a interface.
- Use tiles de 32×32 pixels e spritesheets LPC com frames de 64×64 pixels para os personagens.
- Preserve a nitidez do pixel art com `pixelArt: true`, `roundPixels: true` e antialias desativado.
- Organize o código em `src/`, com os diretórios `scenes/`, `entities/`, `systems/`, `ui/` e `config/`.
- Use apenas assets de `public/assets/`. Não use assets, nomes ou mapas do jogo Tibia.
- Finalize toda tarefa com `npm run build` passando sem erros.
- Escreva os comentários do código e os textos do jogo em português.
