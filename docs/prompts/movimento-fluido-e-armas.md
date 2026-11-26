# Prompts pendentes: movimento fluido e gráfico das armas

> Recuperados dos chats com o Claude (24–25/11/2026). Ainda **não foram executados** pelo Codex: não existem `src/systems/WalkAnimator.ts` nem `docs/arte/armas.md`.
> Ordem: primeiro o de movimento, depois o das armas (a camada da arma usa a fase de caminhada criada no primeiro).

## 1. Animação fluida de movimento

````
Você está no repositório "Aventuras de G" (Phaser 3.90 + TypeScript + Vite + grid-engine 2.48.2,
tiles 32×32, sprites LPC 64×64, pixelArt/roundPixels ligados). Siga o AGENTS.md à risca.

# OBJETIVO
Deixar o movimento de TODOS os personagens (herói, monstros, chefes, NPCs e jogadores online)
fluido, contínuo e responsivo, no nível de um RPG 2D top-down bem polido, sem perder o
movimento em grade tile a tile e sem borrar o pixel art. Ao segurar uma direção, o herói tem que
andar vários tiles sem nenhuma parada, tranco, quadro repetido ou "pulo" de animação entre um
tile e outro. Ao virar ou trocar de direção, a resposta tem que ser imediata e natural.

# PASSO 0: DIAGNÓSTICO (faça ANTES de mudar qualquer coisa e me mostre o resultado)
Leia `src/scenes/GameScene.ts` (principalmente: `walkSpeed`, `controlBuffer`, `movementDirection`,
`moveHero`, `updateHeroFrame`, `dodge`, `stand`, `animate`, `pose`, `showGuests`, `update`, os
assinantes `movementStarted/movementStopped/directionChanged` e `cameras.main.startFollow`),
`src/entities/warrior.ts` (`registerAnimations`, `idleFrame`, `framesPerDirection`) e `src/main.ts`.
Meça e anote os problemas reais. Suspeitas que você deve confirmar ou descartar com evidência:

1. **Pausa entre tiles:** `moveHero` só chama `gridEngine.move` quando `!isMoving(hero)`. Se
   isso acontece no `update` um quadro depois do `movementStopped`, o herói fica parado 1 quadro
   em cada tile e o andar sai "picado". Verifique se o grid-engine já encadeia o próximo tile
   sozinho quando `move()` é chamado durante o movimento, e qual é a ordem real entre o update
   do plugin e o `update` da cena.
2. **Ciclo de passos:** `updateHeroFrame` calcula o quadro a partir da distância percorrida
   (`gait`), com 6 quadros a cada 2 tiles e `if (travelled <= tileSize)`. Confira se o ciclo
   reinicia, volta para o quadro parado ou pula quadros na virada de tile, ao trocar de direção,
   depois de uma esquiva (velocidade 10) e quando o FPS oscila. Confira também se `stand()` é
   chamado por um único quadro entre dois tiles, o que faz o boneco "piscar" na pose parada.
3. **Monstros/NPCs:** eles usam `play('walk-*')` a 10 fps, que não acompanha a velocidade
   (`monster.stats.speed`, também alterada para 0.60× no lento). Os pés deslizam. Além disso,
   `movementStopped` → `stand` → `movementStarted` → `play` reinicia a animação a cada tile.
4. **Câmera:** o zoom de `fitWorld` (`Math.max(view, cover)`) pode ser fracionário. Junto com
   `roundPixels` e `startFollow(..., lerp 1)`, isso pode causar tremido ou subpixel. Meça.
5. **Jogadores online (`showGuests`):** tween fixo de 145 ms por atualização, com `stop()` e volta
   para a pose parada ao final de cada tween. Andando continuamente, o boneco remoto "para e
   anda". Não há interpolação nem buffer.
6. **Profundidade:** `updateHeroVisuals` arredonda a profundidade por `sprite.y`. Verifique se há
   piscar de camadas (herói atrás/na frente de objetos) no meio do passo.
7. **Equipamento (`HeroEquipment`)** e sombras/efeitos presos ao herói: confira se seguem o
   sprite no mesmo quadro ou se ficam um quadro atrasados.

Use `npm run dev` e, se ajudar, os scripts existentes (`npm run arte:fps`, `arte:capturas`,
`arte:diff`) e o Playwright para gravar a posição e o quadro do sprite a cada quadro de jogo
enquanto uma tecla fica pressionada por ~3 segundos em cada direção. Entregue uma tabela curta
com cada problema, a evidência (números) e a causa.

# PASSO 1: MOVIMENTO CONTÍNUO DO HERÓI
- Movimento sem nenhum quadro parado entre tiles enquanto a tecla está segurada. Se o
  grid-engine permitir, enfileire o próximo passo antes de o tile atual terminar (por exemplo,
  usando `positionChangeStarted`/`positionChangeFinished` ou chamando `move` durante o
  movimento). Se não permitir, crie uma camada própria de "próximo passo pendente" que dispara
  no mesmo quadro em que o passo termina. Não troque o grid-engine e não abandone a grade.
- Troca de direção no meio do caminho: a nova direção entra no próximo tile, sem parada. Tecla
  curta (toque) e direção já virada para a parede: o herói vira sem andar, como hoje.
- Mantenha o buffer de entrada (`controlBuffer`) e a prioridade da última tecla pressionada
  (`heldMovement`). Diagonais não existem: com duas teclas, vale a mais recente.
- Velocidade de caminhada: mantenha `walkSpeed = 5` como padrão, mas centralize numa constante
  de configuração em `src/config/` (ex.: `movimento.ts`) junto com os demais números de
  ajuste deste prompt.
- Esquiva (`dodge`): mantenha a mecânica, mas sem tranco visual. Na volta para a velocidade de
  caminhada, a animação continua de onde estava, e o rastro (`trace`) continua.
- Voo (modo dev, `flying`) e transições de mapa/portal não podem quebrar.

# PASSO 2: ANIMAÇÃO DE PASSOS SINCRONIZADA COM O DESLOCAMENTO
- Um único sistema de animação de caminhada para todos os personagens que andam em grade
  (crie em `src/systems/`, por exemplo `WalkAnimator.ts`). Ele decide o quadro pela DISTÂNCIA
  percorrida (fase do ciclo), não pelo tempo, para os pés nunca deslizarem em nenhuma
  velocidade (andar, lento, esquiva, velocidade de cada monstro).
- A fase do ciclo é contínua entre tiles e só volta a zero quando o personagem realmente para
  (sem nova entrada até o fim do passo atual, com uma pequena tolerância em ms configurável
  para evitar a pose parada por 1 quadro).
- Ao trocar de direção andando, preserve a fase (o pé que estava à frente continua à frente na
  nova linha da spritesheet).
- Respeite `framesPerDirection` por skin (6 no cavaleiro, 4 nos outros) e as skins especiais
  (`dragao`, `velak-*`, `adaga-sonho`, `cavaleiro-sem-arma`), que hoje têm regras próprias
  em `stand`/`animate`.
- Defina e documente quantos tiles dura um ciclo completo para cada skin (hoje são 2 tiles para
  6 quadros no herói) e escolha o valor que fica melhor visualmente. Deixe isso configurável.
- Não pode haver conflito com `pose()`/`performing` (golpes, dano, preparo): a ação de combate
  tem prioridade e, ao terminar, a caminhada retoma na fase certa, sem reiniciar.
- Remova os pares `stand`/`play` por tile dos assinantes `movementStarted`/`movementStopped`
  dos monstros e passe a usar o sistema novo.

# PASSO 3: SENSAÇÃO DE PESO (sutil, pixel-perfect)
Acrescente APENAS se continuar nítido e sem subpixel:
- Bob vertical de 1 px no herói sincronizado com os passos (quadros de contato), aplicado no
  sprite e no equipamento juntos. Configurável e com opção de desligar.
- Sombra no chão (se já existir alguma) acompanhando o deslocamento sem o bob.
- Partículas de poeira bem discretas ao começar a andar e ao parar, com a paleta de
  `public/assets/paleta.*`. Só na cidade/terra, não em pedra, se fizer sentido com
  `WorldAtmosphere.footstep`.
- Os sons de passo (`passo-terra`/`passo-pedra`) tocam nos quadros de contato do pé, não
  no fim de cada tile. Mantenha a alternância de pan esquerda/direita.

# PASSO 4: CÂMERA
- Seguimento sem tremido. Garanta zoom inteiro ou, se o enquadramento exigir zoom fracionário,
  arredonde o scroll da câmera de forma que o herói e o cenário se movam juntos, pixel a
  pixel, sem o herói "vibrar" contra o mapa. Teste nas resoluções de janela comuns
  (1280×720, 1366×768, 1920×1080, tela cheia).
- Opcional e configurável: um lerp muito leve na câmera, só se não causar tremido com
  `roundPixels`. Se causar, deixe desligado e explique o motivo.

# PASSO 5: MONSTROS, CHEFES E NPCS
- Todos passam pelo sistema novo de animação. Monstros com velocidades diferentes andam com
  passos proporcionais. O lento de 0.60× deixa os passos visivelmente mais lentos.
- Monstros que patrulham (`move` aleatório) ou perseguem (`moveTo`) não podem ter parada
  visual entre os tiles de um mesmo caminho.
- Não mexa na lógica de IA/combate (`nextAction`, `nextAttack`, alcance). Só na apresentação.

# PASSO 6: JOGADORES ONLINE
- Substitua o tween fixo de 145 ms por interpolação com buffer curto (ex.: renderizar ~100 ms
  no passado, entre os dois últimos estados recebidos), usando o mesmo sistema de animação por
  distância. Andando sem parar, o jogador remoto não pode "parar e andar".
- Se o salto for maior que 2 tiles (teleporte, troca de mapa, lag grande), posicione direto,
  sem atravessar o mapa deslizando.
- Não mude o protocolo do servidor (`server/`, `systems/online.ts`) a menos que seja
  indispensável. Se mudar, mantenha compatibilidade e explique.

# PASSO 7: DESEMPENHO E ROBUSTEZ
- Nada de alocação por quadro no caminho quente (sem criar objetos/arrays novos em `update`).
- Deve funcionar igual a 30, 60, 120 e 144 FPS, e com quedas momentâneas de quadro (simule
  com throttling). A animação depende da distância/tempo real, nunca do número de quadros.
- Ao perder o foco da janela (alt-tab) e voltar, o herói não continua andando sozinho nem
  trava.
- Rode `npm run arte:fps` antes e depois e informe a diferença.

# PASSO 8: TESTES E PROVA
1. Crie um teste automatizado com Playwright (pode ficar em `scripts/` como os outros
   scripts de arte, ex.: `scripts/arte/movimento.mjs`, com um script `arte:movimento` no
   package.json) que:
   - segura cada direção por 3 s e registra, a cada quadro: posição x/y do herói, quadro do
     sprite, `isMoving` e posição da câmera;
   - FALHA se houver qualquer quadro com deslocamento zero no meio de uma caminhada contínua,
     se o quadro da animação voltar para a pose parada sem o personagem ter parado, se o
     deslocamento por quadro variar mais do que o esperado pelo delta, ou se o herói se mover
     em relação à tela de forma diferente do mapa (tremido da câmera);
   - repete com troca de direção no meio, toque curto, esquiva e a 30 FPS simulados.
   Mostre a saída do teste antes (falhando) e depois (passando).
2. Rode `npm run arte:capturas` e `npm run arte:diff` e confira que o visual parado não mudou
   (só o movimento muda).
3. Teste manual no jogo: cidade, masmorra, combate com monstros, chefe Velak, dragão, portal,
   voo dev, online com duas abas. Anote o que viu.
4. Grave um GIF/vídeo curto (Playwright) do herói andando em círculo, antes e depois, e salve
   em `docs/arte/` para comparação.

# REGRAS
- Não troque Phaser nem grid-engine e não mude o tamanho de tiles e sprites.
- Não altere a jogabilidade (velocidade base, alcance, cooldowns), só a fluidez e a
  apresentação, exceto se você provar que um número atual causa o problema. Nesse caso,
  explique e me pergunte.
- Comentários de código e textos em português.
- Mudanças pequenas e legíveis: não reescreva o `GameScene.ts` inteiro. Extraia o que for de
  movimento/animação para `src/systems/` e `src/config/`.
- `npm run build` tem que passar sem erros.
- Commit descritivo, push para `origin main` e confirmação de que o remoto recebeu
  (regra do AGENTS.md). Preserve alterações alheias à tarefa.

# ENTREGA (responda em português)
1. Tabela do diagnóstico (problema → evidência → causa → correção).
2. O que mudou, arquivo por arquivo.
3. Números antes/depois: quadros parados por caminhada, FPS e variação do deslocamento por quadro.
4. Resultado do teste `arte:movimento`, do `arte:diff` e do build.
5. Hash do commit e confirmação do push.
6. Ajustes que ficaram configuráveis e o valor que você escolheu para cada um.
````

## 2. Gráfico das armas

````
Você está no repositório "Aventuras de G" (Phaser 3.90 + TypeScript + Vite + grid-engine,
tiles 32×32, sprites LPC 64×64, pixelArt/roundPixels ligados). Siga o AGENTS.md à risca e a
bíblia visual em `docs/arte/biblia-visual.md`.

# OBJETIVO
Refazer a parte gráfica das ARMAS do herói para que cada arma pareça desenhada junto com o
cavaleiro: mesmo estilo, mesma paleta, mesma escala de pixel, presa à mão em todos os quadros e
com animação de ataque própria. Hoje as armas parecem ícones colados por cima do personagem.

# PASSO 0: DIAGNÓSTICO (confirme cada item com evidência antes de mudar algo)
Leia `src/entities/HeroEquipment.ts`, `src/entities/warrior.ts`, `src/config/items.ts`,
`src/config/ranged.ts`, `src/config/texturas.json`, `src/scenes/BootScene.ts` e as partes de
`src/scenes/GameScene.ts` que cuidam de ataque, `pose`, `animate`, `stand`, disparo de projétil
(~linhas 860–920) e itens no chão (~1066). Abra e amplie (nearest-neighbor, 6–8×)
`public/assets/pacotes/armas.png`, `pacotes/cavaleiro.png`, `pacotes/cavaleiro-sem-arma.png`,
`pacotes/projeteis.png`, `pacotes/municao.png` e `velak/adaga-ataque.png`. Problemas que já
identifiquei e que você deve confirmar:

1. A arma na mão (`HeroEquipment.weapon`) é o ÍCONE de inventário de 16×16 (`items`) esticado
   com `setDisplaySize` para 29–35 px (escala NÃO inteira = pixels de tamanhos diferentes) e
   girado com `setRotation` (serrilha o pixel art). Isso viola a regra de nitidez do projeto.
2. Os ícones de lança, alabarda, Lança de Varkhaz e azagaias são riscos diagonais de 1 px,
   quase invisíveis no jogo e sem relação de estilo com o cavaleiro (sombreado escuro, contorno
   escuro, metal azulado e capa vinho).
3. `cavaleiro-sem-arma.png` ainda tem restos de lâmina na mão em alguns quadros (frente e lado).
4. O escudo já está desenhado nas folhas do cavaleiro, e `HeroEquipment` desenha OUTRO escudo
   de 18 px por cima quando há escudo equipado. Verifique se aparecem dois escudos e se o herói
   tem escudo mesmo sem nenhum equipado.
5. `handPositions` tem 24 posições fixas (4 direções × 6 quadros) e a arma só ganha flip e
   rotação. Não há ordem de camada por direção: de costas, a arma deveria ficar ATRÁS do corpo,
   e de lado, a mão do fundo também.
6. Não existe animação de ataque por arma: `slash-*` reaproveita os quadros de caminhada
   `[start, start+2, start+3, start]` para tudo. Lança, alabarda, arco, besta e azagaia só balançam.
7. A Adaga do Sonho troca a textura para `velak-adaga-ataque`, que é OUTRO personagem (elmo
   diferente, sem pluma vermelha, capa escura). O herói "troca de corpo" durante o golpe.
8. Projéteis: as flechas estão boas, mas o dardo (quadro 5) é fino demais e o virote (quadro 4)
   pouco se diferencia da flecha comum.
Tire capturas ampliadas do herói com cada arma nas 4 direções (parado, andando, atacando) e
salve em `docs/arte/antes-depois/armas-antes/`.

# PASSO 1: DIREÇÃO DE ARTE DAS ARMAS
Antes de produzir arte, escreva em `docs/arte/armas.md` uma ficha curta de cada arma
(espada, lança, alabarda, Lança de Varkhaz, arco, besta, azagaias, Adaga do Sonho): silhueta,
comprimento em pixels na escala do sprite 64×64, materiais, cores tiradas de
`public/assets/paleta.hex`, contorno, de onde vem a luz (a mesma do cavaleiro) e o que
diferencia cada uma à primeira vista. A progressão de poder tem que ficar visível:
ferro simples → vigia → cripta → Varkhaz (brasa e metal escuro) → Adaga do Sonho (ciano onírico,
`cor: 0xa6f5ff`).

# PASSO 2: ARMA NA MÃO COM ARTE PRÓPRIA (não o ícone)
- Para cada arma, crie arte "em mão" em escala 1:1 com o cavaleiro (sem `setDisplaySize`
  fracionário e sem rotação livre). Caminho preferido: camadas de arma no padrão LPC
  (ver Universal LPC Spritesheet Character Generator e lpctools, conforme o AGENTS.md),
  com folhas alinhadas quadro a quadro com `cavaleiro-sem-arma`: 4 direções × quadros de
  caminhada + quadros de ataque. Alternativa aceitável: sprites de arma em poucos ângulos
  fixos pré-desenhados (ex.: 8 ângulos) escolhidos por quadro, nunca girados em tempo real.
- Se usar assets LPC ou de terceiros, confira a licença e registre origem e créditos em
  `public/assets/characters/CREDITS.txt`. Não use nada do Tibia.
- Paleta: remapeie tudo para `paleta.hex` (há `npm run arte:paleta`). Contorno e sombreado no
  mesmo padrão do cavaleiro.
- Camadas por direção: arma atrás do corpo quando estiver de costas (e na mão do fundo de
  lado), na frente quando estiver de frente. Defina isso por quadro, não por direção fixa.
- Limpe os restos de lâmina de `cavaleiro-sem-arma.png`. Decida e aplique UMA regra para o
  escudo: ou ele sai das folhas base e vira camada (aparece só se equipado), ou o ícone por cima
  é removido. Não pode haver dois escudos nem escudo fantasma.
- A espada continua funcionando como hoje (pode virar camada também, se ficar mais coerente).
- Registre as novas folhas em `texturas.json` e no atlas (`npm run arte:atlas`). Mantenha
  `BootScene` funcionando.

# PASSO 3: ANIMAÇÕES DE ATAQUE POR TIPO DE ARMA
Crie a animação de ataque de cada família, nas 4 direções, sincronizada com corpo e arma:
- Espada/adaga: corte em arco (antecipação → golpe → recuperação).
- Lança e Lança de Varkhaz: estocada reta à frente, com avanço visível da ponta.
- Alabarda: golpe largo e pesado, com antecipação mais longa.
- Arco: puxar a corda → soltar. A flecha sai da mão no quadro de soltura.
- Besta: mirar → disparo com recuo → recarga curta.
- Azagaias: arremesso por cima do ombro. O dardo sai da mão no quadro certo.
- Adaga do Sonho: use o corpo DO HERÓI com a adaga como camada, e não a folha
  `velak-adaga-ataque` com outro personagem. Mantenha o rastro ciano e o brilho.
Requisitos:
- O dano, o som (`playCombat`) e o projétil saem no quadro de impacto/soltura da animação,
  não no início do ataque. Não mude cooldowns, dano nem alcance.
- A duração total de cada ataque respeita o `nextAttack` atual. Se a arte precisar de mais
  tempo, me pergunte antes de alterar o balanceamento.
- A animação de ataque precisa conviver com o sistema de caminhada/`pose`/`performing`: ao
  terminar, volta para parado ou para a caminhada sem salto de quadro.
- Efeitos de golpe (`efeito-golpe`, faíscas) alinhados ao alcance real de cada arma (a lança
  alcança mais longe que a espada, por exemplo).

# PASSO 4: ÍCONES, ITENS NO CHÃO E PROJÉTEIS
- Redesenhe os ícones 16×16 de `pacotes/armas.png` das armas para combinarem com a arte em mão:
  silhuetas legíveis em 16 px (sem riscos de 1 px), contorno, a mesma paleta e a mesma
  progressão de raridade. Mantenha os índices `icone` do catálogo ou atualize `items.ts` junto.
- Item de arma no chão (GameScene ~1066): legível e com destaque sutil (brilho/contorno) que
  combine com o mapa.
- Projéteis: deixe o dardo mais grosso e legível, diferencie o virote (mais curto, ponta de aço
  quadrada, sem penas longas) e confira o alinhamento do sprite com a direção do tiro e a saída
  da mão do herói.
- Ícones de munição (`municao.png`) coerentes com os projéteis.

# PASSO 5: JOGADORES ONLINE E OUTROS USOS
- Jogadores online (`showGuests`) hoje usam sempre `cavaleiro` com espada. Se o servidor já
  enviar a arma, mostre a arma certa. Se não enviar, apenas registre isso como pendência no
  relatório, sem mudar o protocolo.
- UI (inventário, loja do ferreiro, catálogo dev, arrastar item): todos usam os ícones novos sem
  `setDisplaySize` fracionário. Use 16 px ou múltiplos inteiros.

# PASSO 6: VALIDAÇÃO
1. Escreva um script Playwright (ex.: `scripts/arte/armas.mjs`, script `arte:armas` no
   package.json) que equipa cada arma pelo catálogo dev e captura o herói nas 4 direções
   (parado, 2 quadros de caminhada, cada quadro do ataque), montando uma prancha por arma em
   `docs/arte/antes-depois/armas-depois/`.
2. O script FALHA se: alguma camada de arma usar escala não inteira ou rotação diferente de 0;
   algum pixel da arma ficar fora da paleta; a arma se descolar da mão (registre o ponto da mão
   por quadro); aparecer escudo duplicado.
3. Rode `npm run arte:check`, `arte:capturas`, `arte:diff` e `arte:fps` antes e depois.
4. Teste manual: equipar e desequipar cada arma, atacar nas 4 direções andando e parado,
   atirar com cada munição, Adaga do Sonho contra o Velak, loja do ferreiro e inventário.
5. `npm run build` sem erros.

# REGRAS
- Não mude dano, alcance, cooldown, preço nem as regras de munição.
- Não troque Phaser/grid-engine nem o tamanho dos tiles e sprites.
- Comentários e textos em português. Mudanças organizadas: a lógica de camadas de arma fica em
  `src/entities/HeroEquipment.ts` (ou em um sistema novo em `src/systems/`), e os números de
  ajuste ficam em `src/config/`.
- Se você também estiver trabalhando na tarefa de movimento fluido, a camada de arma tem que
  usar a mesma fase de caminhada que o corpo (o mesmo quadro, no mesmo update).
- Commit descritivo, push para `origin main` e confirmação do remoto (AGENTS.md). Preserve
  alterações alheias à tarefa.

# ENTREGA (em português)
1. Diagnóstico confirmado (item → evidência → correção).
2. As fichas de arte de cada arma e a origem/licença de cada asset novo.
3. Pranchas antes/depois de cada arma (caminhos dos arquivos).
4. Resultados de `arte:armas`, `arte:check`, `arte:diff`, `arte:fps` e do build.
5. Hash do commit e confirmação do push.
6. Pendências (ex.: arma dos jogadores online, se depender do servidor).
````
