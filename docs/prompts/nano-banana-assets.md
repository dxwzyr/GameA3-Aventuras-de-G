# Prompts de arte para o Nano Banana (personagens, monstros, itens, interface e dragões)

> Recuperados dos chats com o Claude (24/11/2026). Parte destes assets já entrou no jogo pelos pacotes do usuário. Use como base para os assets que ainda faltam (ver `MECANICAS-FALTANTES.md`). Os prompts do Velak estão em `docs/arte/velak-prompts.md` e os de substituição gráfica em `docs/arte/atualizacao-grafica-prompts.md`.

Abaixo estão o roteiro e um prompt por entidade. Os prompts estão em inglês porque o Nano Banana segue instruções de pixel art e de grade com mais precisão nessa língua.

## Como usar (leia antes)

1. **Comece por um personagem só.** Gere o guerreiro primeiro e, quando gostar do resultado, envie essa imagem junto com os próximos pedidos e escreva *"match the exact art style of the attached image"*. É isso que mantém todos os personagens com a mesma cara.
2. **Fundo magenta.** O Nano Banana não gera fundo transparente de verdade. Por isso todos os prompts pedem fundo magenta liso (`#FF00FF`), que você apaga depois com a varinha mágica do [Piskel](https://www.piskelapp.com), do Aseprite ou do Photopea.
3. **A grade da IA não sai perfeita.** Depois de gerar, abra a imagem no editor, alinhe os quadros e reduza para o tamanho final (64×64 por quadro; o dragão, 128×128) usando o modo "nearest neighbor". Assim os pixels continuam nítidos.
4. **Ordem padrão das linhas na folha de sprites:** 1ª de frente (para baixo), 2ª para a esquerda, 3ª para a direita, 4ª de costas (para cima). Avise o Codex sobre essa ordem quando for animar.

## Bloco de estilo (já incluído em todos os prompts)

> 16-bit dark medieval fantasy pixel art, top-down 3/4 RPG view, crisp pixels, no anti-aliasing, limited palette (32 colors), 1-pixel dark outline, soft light from top-left, epic and gritty tone, solid flat magenta #FF00FF background, no text, no shadows on background.

## 1. Guerreiro (o jogador)

```text
Sprite sheet of an epic medieval knight warrior for a top-down RPG game. 16-bit dark medieval fantasy pixel art, top-down 3/4 RPG view, crisp pixels, no anti-aliasing, limited palette (32 colors), 1-pixel dark outline, soft light from top-left, epic and gritty tone.
Character: battle-worn knight in steel plate armor with a dark crimson cape, open-face helmet with a small plume, longsword in right hand, round wooden shield with an iron rim on left arm, determined face.
Layout: grid of 4 rows x 4 columns, each cell the same size, character centered and the same scale in every cell, feet aligned at the same baseline.
Row 1: walking facing down (towards camera). Row 2: walking facing left. Row 3: walking facing right. Row 4: walking facing up (back view).
Columns: 4-frame walk cycle (standing, left foot forward, standing, right foot forward).
Solid flat magenta #FF00FF background, no text, no labels, no grid lines.
```

## 2. Guarda da cidade (NPC)

```text
Match the exact art style of the attached image.
Sprite sheet of a medieval city guard NPC for a top-down RPG. 16-bit dark medieval fantasy pixel art, top-down 3/4 RPG view, crisp pixels, no anti-aliasing, limited palette, 1-pixel dark outline, soft light from top-left.
Character: chainmail armor under a blue tabard with a gold emblem, kettle helmet, tall halberd held upright.
Layout: 4 rows x 4 columns, same cell size, character centered, feet on the same baseline.
Rows: facing down, facing left, facing right, facing up. Columns: 4-frame walk cycle.
Solid flat magenta #FF00FF background, no text, no grid lines.
```

## 3. Ferreiro / mercador (NPC)

```text
Match the exact art style of the attached image.
Sprite sheet of a medieval blacksmith merchant NPC for a top-down RPG. 16-bit dark medieval fantasy pixel art, top-down 3/4 view, crisp pixels, 1-pixel dark outline, limited palette.
Character: burly bearded man, leather apron, rolled sleeves, heavy hammer in hand, soot on face.
Layout: 1 row x 4 columns, facing down only: idle breathing animation, 4 frames (subtle up and down movement, hammer tapping).
Solid flat magenta #FF00FF background, no text, no grid lines.
```

## 4. Ratazana gigante (monstro fraco)

```text
Match the exact art style of the attached image.
Sprite sheet of a giant plague rat monster for a top-down RPG. 16-bit dark medieval fantasy pixel art, top-down 3/4 view, crisp pixels, no anti-aliasing, 1-pixel dark outline, limited palette.
Creature: oversized sewer rat, mangy grey-brown fur, red glowing eyes, long pink tail, yellow teeth, small size (about half the height of a human).
Layout: 4 rows x 4 columns, same cell size, creature centered on the same baseline.
Rows: moving down, left, right, up. Columns: 4-frame scurrying cycle.
Solid flat magenta #FF00FF background, no text, no grid lines.
```

## 5. Lobo sombrio

```text
Match the exact art style of the attached image.
Sprite sheet of a shadow wolf monster for a top-down RPG. 16-bit dark medieval fantasy pixel art, top-down 3/4 view, crisp pixels, 1-pixel dark outline, limited palette.
Creature: large black-and-grey wolf with ragged fur, glowing pale blue eyes, wisps of dark smoke trailing from its back, snarling.
Layout: 4 rows x 4 columns, same cell size, centered, same baseline.
Rows: running down, left, right, up. Columns: 4-frame run cycle.
Solid flat magenta #FF00FF background, no text, no grid lines.
```

## 6. Goblin saqueador

```text
Match the exact art style of the attached image.
Sprite sheet of a goblin raider monster for a top-down RPG. 16-bit dark medieval fantasy pixel art, top-down 3/4 view, crisp pixels, 1-pixel dark outline, limited palette.
Creature: short olive-green goblin, pointy ears, ragged leather scraps, rusty curved dagger, small wooden buckler, mischievous grin, about two-thirds human height.
Layout: 4 rows x 4 columns, same cell size, centered, same baseline.
Rows: walking down, left, right, up. Columns: 4-frame walk cycle.
Solid flat magenta #FF00FF background, no text, no grid lines.
```

## 7. Esqueleto guerreiro

```text
Match the exact art style of the attached image.
Sprite sheet of an undead skeleton warrior for a top-down RPG. 16-bit dark medieval fantasy pixel art, top-down 3/4 view, crisp pixels, 1-pixel dark outline, limited palette.
Creature: yellowed bones, cracked dented iron helmet, broken chest plate, notched rusty sword, tattered red cloth on the waist, faint green glow in eye sockets.
Layout: 4 rows x 4 columns, same cell size, centered, same baseline.
Rows: walking down, left, right, up. Columns: 4-frame stiff walk cycle.
Solid flat magenta #FF00FF background, no text, no grid lines.
```

## 8. Orc berserker

```text
Match the exact art style of the attached image.
Sprite sheet of an orc berserker monster for a top-down RPG. 16-bit dark medieval fantasy pixel art, top-down 3/4 view, crisp pixels, 1-pixel dark outline, limited palette.
Creature: muscular grey-green orc, larger than a human, tusks, war paint, fur shoulder pads, spiked leather armor, huge double-bladed battle axe.
Layout: 4 rows x 4 columns, same cell size, centered, same baseline.
Rows: walking down, left, right, up. Columns: 4-frame heavy walk cycle.
Solid flat magenta #FF00FF background, no text, no grid lines.
```

## 9. Troll das cavernas (mini-chefe)

```text
Match the exact art style of the attached image.
Sprite sheet of a cave troll mini-boss for a top-down RPG. 16-bit dark medieval fantasy pixel art, top-down 3/4 view, crisp pixels, 1-pixel dark outline, limited palette.
Creature: huge hunched troll, twice human height, mossy blue-grey stone-like skin, long arms, crude wooden club with iron spikes, chains on wrists.
Layout: 4 rows x 4 columns, same cell size (larger cells than normal characters), centered, same baseline.
Rows: walking down, left, right, up. Columns: 4-frame heavy stomping walk cycle.
Solid flat magenta #FF00FF background, no text, no grid lines.
```

## 10. Dragão ancestral (chefe final)

```text
Match the exact art style of the attached image.
Sprite sheet of an ancient red dragon final boss for a top-down RPG. 16-bit dark medieval fantasy pixel art, top-down 3/4 view, crisp pixels, no anti-aliasing, 1-pixel dark outline, limited palette, very epic and menacing.
Creature: massive dragon, four times human height, deep crimson scales with black armored plates on the back, glowing orange cracks between scales like lava, large tattered wings half open, curved black horns, golden eyes, smoke from nostrils, spiked tail.
Layout: 4 rows x 4 columns, same large cell size, dragon centered on the same baseline.
Rows: facing down, left, right, up. Columns: 4-frame idle/walk cycle with wings slightly flapping.
Solid flat magenta #FF00FF background, no text, no grid lines.
```

### Ataques do dragão (prompt extra só para o chefe)

```text
Match the exact art style and design of the attached dragon.
Sprite sheet of the same red dragon boss performing attacks, top-down 3/4 view, same pixel art style.
Layout: 3 rows x 4 columns, same cell size, facing down only.
Row 1: fire breath attack (rearing head, mouth opening, flame burst, recovery).
Row 2: wing slam attack (wings raised, wings slamming down with dust impact).
Row 3: roar (head raised, mouth wide open, shockwave lines).
Solid flat magenta #FF00FF background, no text, no grid lines.
```

## Prompt de ataque e morte (vale para qualquer personagem)

Anexe a folha de sprites do personagem e troque `[ENTIDADE]` pelo nome dele (por exemplo, "knight warrior" ou "skeleton warrior"):

```text
Match the exact art style and design of the attached [ENTIDADE].
Sprite sheet of the same [ENTIDADE] in combat, top-down 3/4 view, identical pixel art style, palette and proportions.
Layout: 6 rows x 4 columns, same cell size as the attached image, centered, same baseline.
Row 1: melee attack facing down. Row 2: attack facing left. Row 3: attack facing right. Row 4: attack facing up.
Row 5: taking damage (flinch with white flash), facing down.
Row 6: death animation facing down (falling, collapsing, lying on the ground, fading).
Solid flat magenta #FF00FF background, no text, no grid lines.
```

## Dica final

Quando mandar os sprites para o Codex, diga o tamanho de cada quadro e a ordem das linhas. Por exemplo: "guerreiro: 4×4 quadros de 64 px; linhas: baixo, esquerda, direita, cima". Na Etapa 3 do roteiro anterior, essa folha substitui o `warrior.png` do LPC, que tinha outra organização de linhas.

#####
Juntei tudo num único prompt para o modo agente do Nano Banana: os personagens de antes, os itens novos, a interface com a barra de vida do chefe e mais seis dragões chefes. Ele pede ao agente uma pasta para cada entidade, já nos mesmos caminhos do projeto (`public/assets/...`), para você só copiar para dentro do jogo.

## Prompt mestre (copie inteiro)

```text
You are an art production agent for a 2D top-down pixel art RPG called "Aventuras de G". Generate ALL assets listed below, one image per file, and organize them in folders exactly as specified (one folder per entity). If you cannot create real folders, prefix each file name with its full folder path using "__" instead of "/" (example: monstros__goblin__walk.png).

=== GLOBAL STYLE (apply to EVERY image) ===
16-bit dark medieval fantasy pixel art, epic and gritty tone, crisp pixels, no anti-aliasing, no blur, limited palette (max 32 colors per image), 1-pixel dark outline, soft light from top-left.
Characters and creatures: top-down 3/4 RPG view.
Background: solid flat magenta #FF00FF on every image (it will be removed later). Never use magenta inside the art itself.
No text, no letters, no numbers, no watermarks, no labels, no grid lines in any image.
Sprite sheets: every cell the same size, subject centered, same scale in all cells, feet on the same baseline, generous empty space between cells.

=== WORKFLOW ===
1. Generate the warrior walk sheet FIRST. It is the style anchor: every later image must match its art style, palette, outline and proportions.
2. Then generate everything else in the order of the list, always using the warrior as the style reference.
3. Keep each entity visually consistent across its own files (same design in walk, attack and portrait).
4. At the end, give me a checklist of every file generated with its folder path, and tell me which ones failed or need a redo.

=== STANDARD SHEET TYPES ===
[WALK] 4 rows x 4 columns. Row 1 facing down, row 2 facing left, row 3 facing right, row 4 facing up (back view). Columns: 4-frame walk cycle.
[COMBAT] 6 rows x 4 columns. Rows 1-4: melee attack facing down, left, right, up. Row 5: hurt flinch with white flash, facing down. Row 6: death animation facing down (collapse, lying on ground, fading).
[IDLE] 1 row x 4 columns, facing down, subtle breathing idle.
[PORTRAIT] single square bust portrait of the creature's head, facing slightly left, dramatic lighting, used inside the boss health bar.

==================================================
FOLDER: public/assets/characters/
==================================================
guerreiro/ (player)
 - walk.png [WALK], combat.png [COMBAT]
 - Design: battle-worn knight, steel plate armor, dark crimson cape, open-face helmet with small plume, longsword in right hand, round wooden shield with iron rim on left arm, determined face.

guarda/ (NPC)
 - walk.png [WALK]
 - Design: chainmail under blue tabard with gold emblem, kettle helmet, tall halberd held upright.

ferreiro/ (NPC merchant)
 - idle.png [IDLE]
 - Design: burly bearded man, leather apron, rolled sleeves, heavy hammer, soot on face.

==================================================
FOLDER: public/assets/monsters/
==================================================
For each monster generate walk.png [WALK] and combat.png [COMBAT].

ratazana/ - giant plague rat, mangy grey-brown fur, red glowing eyes, long pink tail, half human height.
lobo_sombrio/ - large black-grey wolf, ragged fur, pale blue glowing eyes, dark smoke wisps trailing from its back.
goblin/ - short olive-green goblin, pointy ears, leather scraps, rusty curved dagger, small wooden buckler, two-thirds human height.
esqueleto/ - undead skeleton warrior, yellowed bones, dented iron helmet, broken chest plate, notched rusty sword, faint green eye glow.
orc/ - muscular grey-green orc berserker, larger than a human, tusks, war paint, fur shoulder pads, huge double-bladed axe.
troll/ (mini-boss) - huge hunched cave troll, twice human height, mossy blue-grey stony skin, spiked wooden club, chains on wrists. Use larger cells.

==================================================
FOLDER: public/assets/bosses/
==================================================
Dragon bosses. Each dragon is about four times human height, use large cells.
For EACH dragon generate:
 - walk.png [WALK] with wings slightly flapping
 - attacks.png: 3 rows x 4 columns facing down. Row 1: breath attack of its element (rear head, open mouth, burst, recovery). Row 2: wing slam with impact. Row 3: roar with shockwave lines.
 - death.png: 1 row x 6 columns facing down, dragon collapsing and its elemental glow fading.
 - portrait.png [PORTRAIT]
 - icon.png: small emblem of the dragon's head silhouette in its element colors (for the boss bar emblem and the map).
All dragons must clearly look like the same family (same body structure and pixel style) but distinct in color, horns, wings and element effects.

dragao_rubro/ - FINAL BOSS. Ancient red dragon, deep crimson scales, black armored back plates, glowing lava cracks between scales, tattered half-open wings, curved black horns, golden eyes, smoke from nostrils, spiked tail. Breath: fire.
dragao_glacial/ - frost dragon, pale blue and white scales, icicle spikes along the spine, frosted translucent wing membranes, icy breath mist. Breath: freezing blizzard with ice shards.
dragao_peconhento/ - swamp poison dragon, dark green and purple scales, toxic dripping fangs, bony frills, moss and vines on its body. Breath: green acid cloud.
dragao_tempestade/ - storm dragon, steel grey and electric blue scales, glowing lightning veins, jagged horns like lightning bolts. Breath: chain lightning.
dragao_rochoso/ - earth dragon, brown and stone grey rocky plates, crystal growths on its back, heavy short wings, massive jaw. Breath: boulder and dust blast.
dragao_sombrio/ - shadow dragon, black and deep violet scales, smoky wings dissolving into darkness, glowing magenta-free violet eyes (avoid pure magenta), floating dark runes around it. Breath: void beam.
dragao_dourado/ - celestial golden dragon (secret boss), gold and ivory scales, radiant halo-like horns, feathered wing edges, white glowing eyes. Breath: holy light beam.

==================================================
FOLDER: public/assets/items/
==================================================
Inventory icons. Each sheet is a grid of item icons, one item per cell, item centered and drawn diagonally (bottom-left to top-right) for weapons, readable at 32x32 pixels. Order each sheet from weakest to strongest (left to right, top to bottom). Rarity is shown by materials and glow: common (wood/rusty iron), uncommon (iron), rare (steel with blue gems), epic (enchanted, purple glow), legendary (gold and runes, orange glow).

espadas/ swords.png - 4 rows x 3 columns (12 swords): rusty short sword, wooden training sword, iron sword, bronze gladius, steel longsword, broadsword, curved scimitar, two-handed greatsword, flamberge with wavy blade, runed knight sword with blue glow, purple enchanted shadow blade, legendary golden dragon-slayer sword with orange glow.

escudos/ shields.png - 3 rows x 3 columns (9 shields): wooden buckler, round wooden shield with iron rim, iron kite shield, steel heater shield with blue crest, tower shield, spiked shield, guard shield with gold emblem, enchanted purple runic shield, legendary dragon-scale shield with red scales and gold rim.

lancas/ spears.png - 3 rows x 3 columns (9 spears and polearms): wooden spear, iron spear, hunting spear with feathers, steel pike, halberd, trident, glaive, frost lance with ice crystal tip (epic), legendary dragon-bone lance with orange glow.

arcos/ bows.png - 3 rows x 3 columns (9 bows): simple short bow, hunting bow, longbow, recurve bow, iron-tipped composite bow, elven bow with leaf carvings, crossbow, heavy crossbow, legendary dragon-wing bow with orange glow.

flechas/ ammo.png - 2 rows x 3 columns: wooden arrow, iron arrow, fire arrow, ice arrow, poison arrow, crossbow bolt.

no_mundo/ projectiles.png - 1 row x 6 columns, small top-down projectiles flying to the right: wooden arrow, fire arrow, ice arrow, poison arrow, crossbow bolt, thrown spear.

==================================================
FOLDER: public/assets/ui/
==================================================
Interface pieces in the same dark medieval pixel style: dark aged wood, iron rivets, worn gold trim, leather and parchment. NO TEXT anywhere (the game draws text in code). Every piece is a separate file on magenta background.

hud/
 - hud_frame.png: top-left player panel frame with a round slot for the character portrait on the left and two empty horizontal bar slots on the right (life and mana).
 - bar_life_fill.png: horizontal red fill strip with subtle shine, 1 row, tileable horizontally.
 - bar_mana_fill.png: horizontal blue fill strip, tileable.
 - bar_xp_frame.png and bar_xp_fill.png: thin long experience bar frame and green-gold fill.
 - bar_empty.png: dark empty bar background, tileable.
 - hotbar.png: bottom hotbar frame with 4 square skill slots and small empty plates above each slot for key labels.
 - skill_icons.png: 2 rows x 4 columns of warrior skill icons: heavy slash, shield bash, whirlwind spin, war cry, charge, block, healing potion use, berserk rage.

inventario/
 - inventory_panel.png: backpack window frame with a 4 columns x 5 rows grid of empty item slots, header strip without text, close button "X" drawn as an icon.
 - slot_normal.png, slot_hover.png (gold highlight), slot_selected.png (bright gold border).
 - rarity_borders.png: 1 row x 5 columns of slot borders in grey, green, blue, purple, orange.

equipamento/
 - equipment_panel.png: paperdoll window with a faint warrior silhouette and empty slots placed around it: helmet, amulet, armor, weapon, shield, legs, boots, ring.
 - slot_silhouettes.png: 1 row x 8 columns of faded placeholder icons for helmet, amulet, armor, weapon, shield, legs, boots, ring.

mensagens/
 - chat_box.png: semi-dark parchment-and-wood message log frame for the bottom of the screen, wide, with scroll arrows.

minimapa/
 - minimap_frame.png: ornate round minimap frame with iron and gold, compass rose detail on top.

botoes/
 - buttons.png: 3 rows x 3 columns: wide button normal, hover, pressed; small square button normal, hover, pressed; close icon, plus icon, minus icon.
 - cursors.png: 1 row x 4 columns: sword cursor, gauntlet grab cursor, target crosshair cursor, magnifying-glass look cursor.

combate/
 - target_marker.png: 1 row x 4 columns animated red square target marker that goes under a monster's feet.
 - hit_effects.png: 2 rows x 4 columns: sword slash arc animation (4 frames), blood/impact spark animation (4 frames).
 - loot_glow.png: 1 row x 4 columns of a pulsing golden glow for items on the ground.

menu/
 - title_frame.png: large ornate frame for the main menu with a crossed sword-and-shield crest at the top and an empty banner area for the game title.
 - dialog_box.png: NPC dialogue window with a portrait slot on the left and parchment text area.
 - shop_panel.png: merchant shop window with two item grids side by side (buy and sell) and empty price plates.

==================================================
FOLDER: public/assets/ui/boss_bar/
==================================================
Custom boss health bar, shown at the top center of the screen during dragon fights. Build it in separate layers so the code can animate the fill:
 - boss_bar_frame.png: very wide ornate frame (about 10:1 ratio). Black iron and worn gold, dragon claws gripping both ends, a large circular medallion on the left end with an empty center for the boss portrait, small spikes along the top, a decorative empty plate under the bar for the boss name.
 - boss_bar_bg.png: dark empty inner bar, tileable horizontally.
 - boss_bar_fill.png: deep red fill with glowing lava highlights, tileable horizontally.
 - boss_bar_damage.png: pale yellow-orange "delayed damage" fill, tileable (shows recently lost health).
 - boss_bar_shield.png: translucent blue-white overlay fill for when the boss has a shield, tileable.
 - boss_bar_phase_marks.png: 1 row x 3 columns of small gem markers placed on the bar to show boss phases (unlit, glowing, shattered).
 - boss_bar_variants.png: 2 rows x 4 columns of medallion color variants matching each dragon: red fire, icy blue, toxic green, electric blue, stone brown, violet shadow, radiant gold, plus one neutral iron version.
 - boss_warning.png: 1 row x 4 columns animated ornate red warning frame that flashes around the screen edges when the boss prepares a big attack.

=== FINAL REMINDERS ===
- One image per file, magenta #FF00FF background, no text.
- Keep the warrior's style in every single file.
- Finish with the full checklist of generated files by folder.
```

## Dicas para rodar no modo agente

1. **Se o agente travar ou parar no meio**, divida o prompt em três envios. Em cada um, cole o bloco do início até `STANDARD SHEET TYPES` e acrescente só uma parte da lista:
   - personagens e monstros;
   - chefes (os dragões);
   - itens e interface.
2. **Refaça o que sair fora do padrão** com: *"Redo [pasta/arquivo] matching the warrior style, same layout."*
3. **Antes de entregar ao Codex**: apague o fundo magenta, alinhe a grade e reduza com "nearest neighbor". Tamanhos finais:
   - personagens e monstros: 64 px por quadro;
   - troll: 96 px;
   - dragões: 128 a 192 px;
   - ícones de itens: 32 px.
4. **Como pedir a barra do chefe ao Codex**: *"Monte a barra do chefe em camadas: frame por cima, bg embaixo, fill e damage escalando na horizontal, com a damage descendo com atraso de 0,5 s depois de cada golpe."*
5. **Repare nos sprites do guerreiro**: o `AGENTS.md` do projeto ainda manda usar sprites no formato LPC (quadros de 64×64). As folhas do Nano Banana têm outra ordem de linhas e outra quantidade de quadros. Quando for usar essas folhas, peça ao Codex para atualizar essa regra do `AGENTS.md` e informe o layout novo.
