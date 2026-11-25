# Velak, o Dragão do Sonho: prompts para o Nano Banana

Prompts para gerar, no Nano Banana (Gemini), todos os assets do chefe final **Velak**, no mesmo
estilo de pixel art de *Aventuras de G*.

- **Fase 1:** Velak em forma de dragão, gigantesco e terrível.
- **Fase 2:** o corpo do dragão morre e dele sai o **Espírito de Velak**, uma assombração com uma capa
  gigantesca que solta fumaça preta por baixo, empunhando a arma lendária **Adaga do Sonho**.

Os prompts estão em inglês porque o modelo entende melhor detalhes técnicos de pixel art assim.
As explicações estão em português.

---

## 0. Como usar (leia antes)

1. **Anexe sempre a referência de estilo.** Em todo prompt, anexe `public/assets/characters/warrior.png`
   e `public/assets/tiles/vale.png`. Diga ao modelo que é a referência de estilo (o bloco ESTILO já faz isso).
2. **Primeiro a ficha do personagem, depois as animações.** Gere a ficha conceitual (prompts 1 e 10),
   escolha a melhor e **anexe essa imagem** em todos os prompts seguintes do mesmo personagem.
   É isso que mantém o Velak igual em todas as imagens.
3. **Fundo magenta.** O Nano Banana não gera transparência de verdade. Todos os prompts pedem fundo
   magenta chapado (`#FF00FF`) para você remover depois (no Aseprite: *Select > Color Range*, ou varinha mágica sem suavização).
4. **Reduza para o tamanho real com vizinho mais próximo.** O modelo gera imagens grandes. Depois:
   - redimensione com **Nearest Neighbor** (nunca bilinear/bicúbico) até o tamanho do quadro indicado;
   - limpe os pixels soltos no Aseprite ou no LibreSprite;
   - reduza a paleta (*Sprite > Color Mode > Indexed*, de 24 a 32 cores) para ficar igual ao resto do jogo.
5. **Quadros do jogo:** tile = 32×32. Guerreiro = quadro de 64×64.
   - Velak dragão: quadro de **192×192** (6×6 tiles, três vezes o herói).
   - Espírito de Velak: quadro de **128×128** (4×4 tiles).
   - Adaga do Sonho (ícone): **32×32**.
6. **Não peça texto dentro da imagem.** Nomes, barra de vida e diálogos são escritos pelo jogo.
7. Se o modelo errar o número de quadros, peça na mesma conversa: *"Keep everything identical, but make it exactly 4 columns and 1 row, evenly spaced, same scale"*.
8. Salve os resultados finais em `public/assets/` (por exemplo `public/assets/bosses/velak/`).

---

## Blocos fixos (cole no início de cada prompt)

### ESTILO

```
STYLE: 2D top-down classic RPG pixel art, 3/4 overhead view (camera looking down at about 45 degrees),
matching the attached reference images exactly: chunky readable pixels, 1-pixel dark navy outline
(#1b2430) around every shape, flat cel shading with only 2-3 tones per color, no gradients, no
anti-aliasing, no blur, no dithering noise, no painterly texture, muted desaturated palette like the
reference, strong silhouette. Light comes from the top-left. Pure flat magenta background (#FF00FF)
with nothing else on it, no shadows on the background, no ground, no text, no watermark, no border, no UI.
```

### VELAK (fase 1, dragão)

```
CHARACTER: Velak, the Dream Dragon, final boss. A colossal, terrifying ancient dragon, about three times
taller than a human warrior. Long horned skull with four swept-back horns shaped like crescent moons,
glowing pale cyan eyes with no pupils, jagged teeth. Scales in deep indigo and midnight violet
(#2a2350, #3d2f6e, #5a4796), belly plates in dusty lavender. Huge tattered bat-like wings whose
membranes look like a starry night sky (dark blue with tiny pale star pixels) and are torn at the edges.
A ridge of crystal spikes along the spine glowing soft cyan (#7fe3ff). Long whip tail ending in a
crescent-shaped crystal blade. Wisps of violet dream mist drift off its body. Heavy, ancient, cruel.
```

### ESPÍRITO (fase 2)

```
CHARACTER: The Spirit of Velak, phase two of the final boss, the evil soul that escaped the dead dragon's
body. A tall floating wraith, no legs. A gigantic, oversized hooded cape that drags far behind and spreads
wide like broken wings; the cape is black-violet (#120d1f, #241a3d) with a ragged hem from which thick
black smoke constantly pours downward and spreads on the floor. Inside the hood only darkness and two
glowing pale cyan eyes (#7fe3ff), with faint dragon horns made of shadow sticking out of the hood.
Thin skeletal gray-violet hands. In its right hand it wields the Dream Dagger.
```

### ADAGA DO SONHO

```
WEAPON: The Dream Dagger, a legendary and unique weapon. A long curved dagger whose blade is shaped like a
thin crescent moon, made of translucent iridescent crystal that shifts from pale cyan to lavender to soft
pink, with tiny star sparkles inside the blade. The guard is silver shaped like two small folded dragon
wings; the grip is wrapped in deep indigo leather; the pommel is a small glowing violet orb with a closed
eye carved on it. It emits a soft dreamy glow. It must look rare, ancient and magical, not generic.
```

---

## FASE 1: Velak, o Dragão do Sonho

### 1. Ficha conceitual do dragão (gere primeiro)

```
[ESTILO] [VELAK]
Create a character reference sheet of Velak in pixel art: 4 views side by side in one row, evenly spaced,
same scale: facing down (toward the camera), facing left, facing right, facing up (back view). Full body,
wings half-open, standing on four legs. Each view fits inside an equal square cell.
```

### 2. Parado (idle), virado para baixo

```
[ESTILO] [VELAK] Use the attached Velak reference sheet as the exact character design.
Pixel art sprite sheet: 1 row, 4 columns, equal square cells, Velak facing down toward the camera,
idle breathing animation loop: chest rises and falls, wings slowly flex, tail sways, violet mist drifts,
eyes pulse with cyan light. Same size and position in every frame, only small changes between frames.
```

### 3. Andando (4 direções)

```
[ESTILO] [VELAK] Use the attached Velak reference sheet as the exact character design.
Pixel art walk cycle sprite sheet: 4 rows x 4 columns, equal square cells.
Row 1 facing up, row 2 facing left, row 3 facing down, row 4 facing right.
Heavy, slow stomping steps, wings folded on its back, tail swinging. Same scale in every frame.
```

### 4. Ataque de garra e mordida

```
[ESTILO] [VELAK] Use the attached Velak reference sheet as the exact character design.
Pixel art attack sprite sheet: 2 rows x 5 columns, equal square cells, Velak facing down.
Row 1: claw swipe (wind-up raising the right claw, swing, impact with three glowing cyan slash trails,
recover, back to idle). Row 2: lunging bite (head pulls back, jaws open, snaps forward, jaws closed, recover).
```

### 5. Sopro do Sonho (baforada)

```
[ESTILO] [VELAK] Use the attached Velak reference sheet as the exact character design.
Pixel art attack sprite sheet: 1 row x 6 columns, equal square cells, Velak facing down.
Dream breath attack: rears its head back, throat and spine crystals glow brighter, opens jaws wide,
releases a cone of swirling violet and cyan dream-fire downward, keeps breathing, closes jaws.
Do not draw the full fire cone on the dragon frames, only the start of the flame at the mouth.
```

### 6. Rugido e golpe de asas

```
[ESTILO] [VELAK] Use the attached Velak reference sheet as the exact character design.
Pixel art sprite sheet: 2 rows x 4 columns, equal square cells, Velak facing down.
Row 1: terrifying roar (lowers head, rises up on hind legs, roars with jaws wide open and visible
sound rings in pale violet, lands back).
Row 2: wing gust (wings fully spread, beats them down hard creating curved white-violet wind lines, folds).
```

### 7. Dano e morte do corpo

```
[ESTILO] [VELAK] Use the attached Velak reference sheet as the exact character design.
Pixel art sprite sheet: 2 rows, equal square cells, Velak facing down.
Row 1 (3 frames): getting hit, flashes white, recoils, recovers.
Row 2 (6 frames): death of the dragon body: staggers, crystals on the spine crack and go dark, collapses
to the ground, wings fall limp, the body turns gray and petrified, cracks of cyan light open on the chest.
```

### 8. Efeitos da fase 1 (projéteis e áreas)

```
[ESTILO] Color palette: violet (#5a4796), indigo (#2a2350), cyan glow (#7fe3ff), pale lavender, white highlights.
Pixel art effects sprite sheet for a dragon boss fight, top-down view, each row an animation with equal
square cells:
Row 1 (4 frames): dream fireball projectile, a swirling sphere of violet and cyan fire with a short trail.
Row 2 (4 frames): fireball explosion on the ground, star-shaped sparks.
Row 3 (6 frames): dream breath fire cone, looping, aimed downward.
Row 4 (4 frames): warning circle on the floor, a glowing violet ring with crescent moon runes that fills up.
Row 5 (5 frames): falling star meteor from the sky hitting the ground.
```

### 9. Retrato do Velak (caixa de diálogo)

```
[ESTILO] [VELAK] Use the attached Velak reference sheet as the exact character design.
Pixel art dialogue portrait of Velak, front view, head and neck only, square composition, menacing
expression with jaws slightly open and glowing cyan eyes, violet mist around. Dark navy outline.
Square, centered, plain magenta background.
```

---

## TRANSIÇÃO: o espírito sai do corpo

### 10. Ficha conceitual do Espírito de Velak (gere antes das animações da fase 2)

```
[ESTILO] [ESPÍRITO] [ADAGA DO SONHO]
Create a character reference sheet of the Spirit of Velak in pixel art: 4 views side by side in one row,
evenly spaced, same scale: facing down, facing left, facing right, facing up (back view).
Floating above the ground, the giant cape spread wide, black smoke pouring from the hem, the Dream Dagger
in its right hand.
```

### 11. Cena de transição (corpo morto → espírito)

```
[ESTILO] [VELAK] [ESPÍRITO] Use both attached reference sheets as the exact designs.
Pixel art sprite sheet: 1 row x 8 columns, equal square cells (large cells, the dragon fills them).
The dead petrified dragon body lies on the ground; cracks of cyan light spread over its chest; black
smoke starts leaking out; the chest bursts open with a ring of black smoke; a dark hooded silhouette rises
out of the corpse; the gigantic cape unfurls; the Dream Dagger appears in its hand with a flash of
iridescent light; the dragon body crumbles into dust while the spirit floats above it, eyes glowing.
```

---

## FASE 2: Espírito de Velak

### 12. Flutuando (idle), 4 direções

```
[ESTILO] [ESPÍRITO] [ADAGA DO SONHO] Use the attached Spirit of Velak reference sheet as the exact design.
Pixel art sprite sheet: 4 rows x 4 columns, equal square cells.
Row 1 facing up, row 2 facing left, row 3 facing down, row 4 facing right.
Floating idle loop: bobs up and down slowly, the cape waves, black smoke keeps pouring from the hem and
spreading on the floor, the dagger glows softly. Same scale in every frame.
```

### 13. Golpes com a Adaga do Sonho

```
[ESTILO] [ESPÍRITO] [ADAGA DO SONHO] Use the attached Spirit of Velak reference sheet as the exact design.
Pixel art attack sprite sheet: 2 rows x 6 columns, equal square cells, facing down.
Row 1: dagger slash: raises the Dream Dagger, the cape flares, fast diagonal slash leaving a crescent-moon
shaped iridescent trail (cyan to lavender to pink), recover.
Row 2: dagger thrust: pulls back, lunges forward with a straight stab and a burst of star sparkles, recover.
```

### 14. Teletransporte em fumaça

```
[ESTILO] [ESPÍRITO] Use the attached Spirit of Velak reference sheet as the exact design.
Pixel art sprite sheet: 2 rows x 5 columns, equal square cells, facing down.
Row 1 (vanish): the spirit wraps itself in its cape, collapses into a column of black smoke, the smoke
spreads and fades, only two cyan eye sparks remain, then nothing.
Row 2 (appear): the reverse, black smoke gathers from the floor and the spirit reforms with the cape opening.
```

### 15. Arremesso da Adaga e invocação de sombras

```
[ESTILO] [ESPÍRITO] [ADAGA DO SONHO] Use the attached Spirit of Velak reference sheet as the exact design.
Pixel art sprite sheet: 2 rows x 5 columns, equal square cells, facing down.
Row 1: throws the Dream Dagger (wind-up, throw, empty hand, the dagger flies back, catches it).
Row 2: summons shadows: raises both hands, the cape spreads wide, black smoke on the floor forms pools,
small shadow dragon heads rise out of the smoke.
```

### 16. Dano e morte final

```
[ESTILO] [ESPÍRITO] [ADAGA DO SONHO] Use the attached Spirit of Velak reference sheet as the exact design.
Pixel art sprite sheet: 2 rows, equal square cells, facing down.
Row 1 (3 frames): hit, flashes white, the smoke scatters, recovers.
Row 2 (8 frames): final death: the spirit screams, cracks of cyan light split the hood, the cape tears
apart into black smoke ribbons, the body dissolves upward into fading violet particles, the smoke clears,
and the Dream Dagger falls alone and stays stuck upright in the floor, glowing.
```

### 17. Efeitos da fase 2

```
[ESTILO] Color palette: black-violet smoke (#120d1f, #241a3d), cyan (#7fe3ff), iridescent lavender and pink.
Pixel art effects sprite sheet, top-down view, each row an animation with equal square cells:
Row 1 (4 frames): spinning thrown Dream Dagger projectile with a crescent trail.
Row 2 (5 frames): crescent-moon slash wave projectile traveling forward.
Row 3 (6 frames): black smoke pool on the floor, looping and bubbling (damaging area).
Row 4 (5 frames): small shadow dragon head minion rising from smoke and biting.
Row 5 (4 frames): nightmare eye opening on the floor and firing a beam upward.
```

### 18. Retrato do Espírito (caixa de diálogo)

```
[ESTILO] [ESPÍRITO] [ADAGA DO SONHO] Use the attached Spirit of Velak reference sheet as the exact design.
Pixel art dialogue portrait of the Spirit of Velak, front view, head and shoulders, the dark hood with two
glowing cyan eyes and shadow horns, the Dream Dagger held up near the face, black smoke around.
Square, centered, plain magenta background.
```

---

## ADAGA DO SONHO (item lendário)

### 19. Ícone do item

```
[ESTILO] [ADAGA DO SONHO]
Pixel art inventory icon of the Dream Dagger, diagonal pose (pommel bottom-left, tip top-right), filling
a square canvas, designed to be readable at 32x32 pixels: very simple shapes, few colors, strong dark
outline, one sparkle highlight on the blade. Plain magenta background.
```

### 20. Item no chão (drop brilhando, animado)

```
[ESTILO] [ADAGA DO SONHO]
Pixel art sprite sheet: 1 row x 6 columns, equal square cells. The Dream Dagger stuck upright in the
ground, top-down 3/4 view, with a pulsing iridescent glow, small star sparkles orbiting it and a soft
light circle on the floor. Looping animation.
```

### 21. Arte de destaque (tela de recompensa)

```
[ESTILO] [ADAGA DO SONHO]
Large pixel art showcase illustration of the Dream Dagger floating vertically in the center, blade up,
surrounded by a ring of crescent moons and stars, rays of pale cyan and lavender light behind it.
Still pixel art with hard pixel edges, limited palette. Plain magenta background.
```

### 22. Guerreiro empunhando a adaga (sprite extra do herói)

```
[ESTILO] [ADAGA DO SONHO] The first attached image is the hero warrior sprite sheet; keep the warrior
exactly the same size, proportions and colors.
Pixel art sprite sheet: 4 rows x 6 columns, equal 64x64-style square cells. Row 1 facing up, row 2 facing
left, row 3 facing down, row 4 facing right. The warrior attacks with the Dream Dagger instead of his
sword, leaving a small crescent iridescent slash trail.
```

---

## ARENA: o Covil do Sonho

### 23. Tileset da arena

```
[ESTILO] Color palette: deep indigo, violet, moonlight silver, cyan glow.
Pixel art top-down RPG tileset on a strict grid of equal square tiles (designed for 32x32 pixels),
8 columns x 6 rows, no gaps between tiles. The lair of a dream dragon floating among the stars:
cracked dark indigo stone floor (4 variations), floor with glowing crescent moon runes, edges of
floating islands falling into a starry void, the starry void tile, broken pillars of silver marble,
violet crystal clusters, dragon bones, old giant claw marks, scattered dream mist on the floor,
a large summoning circle split into tiles. Seamless tiles that connect to each other.
```

### 24. Fundo de céu estrelado (camada de parallax)

```
[ESTILO] Pixel art seamless tileable background of a dreamy night void: deep indigo to black, scattered
small pixel stars in white, pale cyan and lavender, two faint violet nebula clouds, a distant crescent moon.
No ground, no characters. Hard pixel edges.
```

---

## INTERFACE

### 25. Moldura da barra de vida do chefe (sem texto)

```
[ESTILO] Pixel art boss health bar frame for a fantasy RPG, wide and thin horizontal bar, dark navy
metal frame with silver crescent moon ornaments on both ends and a small dragon skull in the left end.
Empty interior. Also draw separately below: the filled bar segment in violet with a cyan highlight line,
and a second filled segment in black-violet smoke for phase two. No text. Plain magenta background.
```

### 26. Tela de apresentação do chefe (splash)

```
[ESTILO] [VELAK] Use the attached Velak reference sheet as the exact design.
Wide 16:9 pixel art splash illustration: Velak the Dream Dragon towering over a tiny warrior on a floating
stone island in a starry void, wings fully spread blocking the moon, cyan eyes glowing, violet dream mist.
Dramatic low angle. Leave empty dark space at the bottom for the game to write the boss name. No text.
```

---

## Ordem sugerida

1. Prompt 1 → escolha a melhor ficha do dragão.
2. Prompts 2 a 9 com a ficha anexada.
3. Prompt 10 → escolha a melhor ficha do espírito.
4. Prompts 11 a 18 com a ficha anexada.
5. Prompts 19 a 22 (adaga), 23 e 24 (arena), 25 e 26 (interface).
6. Reduza com *Nearest Neighbor*, remova o magenta, ajuste a paleta e salve em `public/assets/bosses/velak/`.
