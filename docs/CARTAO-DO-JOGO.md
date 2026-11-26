# Cartão do jogo (leitura padrão do time de bots)

Leia só isto no começo de cada conversa. Os documentos grandes ficam para a etapa que precisa deles (tabela no fim).
Quem atualiza a seção "Estado" é o G-Gerente, ao fechar cada etapa (commit junto com a etapa).

## Regras que valem sempre
- Antes de abrir arquivos, leia `docs/MAPA-DO-CODIGO.md` (regere com `npm run mapa`); para teste use `npm run checar`.
- Pasta: `C:\Users\KykSolana\OneDrive\Documentos\Game - A3 - Aventuras de G` (todo comando roda nela). GitHub: `kykgirahdolaq-sys/GameA3-Aventuras-de-G`, ramo `main`.
- RPG 2D de cima, pixel art, guerreiro em grade. Phaser 3.90 + TypeScript + Vite 7, `grid-engine`, mapas do Tiled, Electron 45, Colyseus 0.18.
- Proibido asset, nome ou mapa do Tibia. Asset de terceiros = licença em `public/assets/characters/CREDITS.txt`.
- `GameScene.ts` e `UIScene.ts` não crescem: código novo em `src/systems/`, `src/ui/`, `src/entities/`; números só em `src/config/`.
- Save antigo: na 2.1 o usuário liberou quebrar o formato (ele apaga o save antigo). Fora isso, campo novo = valor padrão + migração em `src/systems/progress.ts`.
- Teclas: habilidades **1–4**; poções **F1–F5** (barra de 5 atalhos); F8 = modo dev.
- Novidade ganha atalho no modo dev (F8). Textos do jogo e comentários em português.
- Fim de tarefa: `npm run checar -- --rapido` passando e commit descritivo em português só dos seus arquivos, **sem push e sem `git pull`** (todos os bots usam esta mesma pasta).
- **Um envio ao GitHub por etapa:** no fim da etapa inteira, depois da revisão, o G-QA roda `npm run entregar` (teste completo uma vez, junta com o GitHub, envia e confere). O GitHub nunca recebe etapa pela metade.
- Nunca: `push --force`, `--amend` em commit enviado, rebase em `main`, mexer no `CLAUDE.md`, apagar trabalho dos outros. Voltar atrás = `git revert`.
- Mexeu em arte/animação: rode `arte:folha` e o alarme (`arte:alarme`); nunca regere baseline sem `--aceitar` e motivo (`npm run arte:diff -- --aceitar "motivo"`, registra em `docs/arte/baseline-log.md`).
- Decisão de jogo (história, balanceamento grande, o que entra ou sai) é do usuário.

## Testes rápidos
- Devs: `npm run checar -- --rapido` (test + tsc, ~20 s). O completo (`npm run checar`, ~2 min com smoke) roda **uma vez por etapa**,
  dentro do `npm run entregar`. Já testado? `npm run checar -- --ja-testado` (commit só de `.md` depois do carimbo conta como testado).
- Ver no jogo = abrir **uma vez**: lista inteira num roteiro (`.roteiros/<tarefa>.mjs`, modelo `scripts/roteiros/exemplo.mjs`) e
  `npm run testar -- .roteiros/<tarefa>.mjs` (✓/✗ por passo + capturas). Nada de script avulso que abre o jogo, `npm run dev` à mão
  nem mouse/teclado de verdade.
- G-QA: `npm run revisar -- .roteiros/<tarefa>.mjs` (commits e arquivos da etapa, alerta de GameScene/UIScene, testes sem repetir,
  roteiro com o jogo aberto uma vez) e, no fim, `npm run entregar`.
- Arte: `npm run arte:check` (obrigatório se mexeu em arte), `arte:diff`, `arte:capturas`. Instalar no PC: `Instalar-Rapido.cmd /auto`.
- Relate só o resumo ("test 80/80 ok, build ok, smoke ok") e, se falhar, só as linhas do erro.

## Onde fica cada coisa
| Pasta | O que tem |
|---|---|
| `src/scenes/` | `BootScene`, `GameScene` (549 linhas: só conecta peças), `UIScene` (HUD, mochila, lojas, menus) |
| `src/systems/` | mecânicas e peças da cena (`Scene*`, `RunState`, `PlayerCombat`, `EnemyCombat`, chefes, `progress` = save, `online`), `wiring/` |
| `src/entities/` · `src/config/` · `src/ui/` | herói e monstros · números e catálogos · molduras e barras |
| `public/assets/` | mapas, atlas, áudio, créditos |
| `server/` · `electron/` · `scripts/` | Colyseus · app de desktop · launcher, instalador, smoke, `arte/*` |

## Estado (atualizado em 26/11/2026, v0.9.0, commit `2b554f9`)
- Feito: 4 regiões, combate com esquiva/alvo/habilidades 1–4, armas à distância, Varkhaz e Velak, 13 itens, 2 lojas, save, arte 0–7, modo dev, online básico, instalador.
- Refatoração do `GameScene` concluída (1.550 → 549 linhas, meta < 600). Smoke automático pronto.
- Marco A aprovado pelo usuário em 26/11/2026, decisões definitivas: item único por chefe, Grakkar chefe da arena 1, morte sem penalidade.
- 1.1 (movimento fluido) fechada (`a7ba2d9`; `arte:movimento` e `arte:diff` passam, baseline regerado). 
- 1.1 passo 3 (andar do herói): espada com camada fixa por direção ao andar (esquerda/cima atrás, baixo/direita frente) e mão de cima sem pulo de x; `smoke-andar-heroi` cobre camada e pulo.
- 1.1 2ª rodada (andar do herói): causa = o jogo lê `public/assets/atlas`, que estava velho (nunca recebeu o ciclo novo); agora `npm run andar:visual` (no checar e no smoke) lê a folha de `arte/pacotes` e reprova atlas velho. Corpo, capa e espada iguais nos 6 quadros (mão fixa, tronco ±1 px, só pernas mudam). **Depois de mexer em folha, rode `npm run arte:atlas`.**
- 1.2 (armas) fechada: arma em mão 1:1 com camadas, escudo único, ataque por família, Adaga do Sonho no corpo do herói; `arte:armas` ajustado ao GameScene refatorado e ao Velak 4×4; baseline do `arte:diff` regerado (Marco A). **Marco 1 fechado; próximo = Marco 2, aguardando aprovação do usuário.**
- **Visão nova: jogo de arenas.** Vila de Adriel com praça de 12 portais (3 ativos), cada um leva a uma arena instanciada com chefe. **O Marco A (Arenas) vem antes do Marco 2.**
- Marco A: passo A.0 (visão, plano e molde) feito. Plano técnico em `docs/planos/marco-a-arenas.md`; arenas 4–12 em `docs/planos/molde-arena-chefe.md`.
- A.1 Front feito: praça de 12 portais (`praca-1..12`) no mapa da cidade, bordas sem trilhas, `PortalPlaza` e `WorldMapPanel` prontos (falta o Back ligar `PortalPlaza.set` e `plazaItems()` no GameScene).
- A.2 Front feito: camada Tiled `arena` (`entrada`, `passagem`, `sala-chefe`, `chefe`, `saida`) em ruinas, cume e sonho; `ArenaExitPortal.show(scene,x,y)` pronto; `dragao`/`velak` seguem na camada `monstros` até o Back ligar o chefe.
- A.1 Back feito (config, arenaProgress, ArenaGate, save migrado, sem troca pelas bordas, praça ligada ao PortalPlaza).
- A.3 Front feito: `BossBar` (barra genérica, substitui a do Varkhaz e o `VelakHud`), `BossCinematics` (entrada/saída), F8 com Arena 1-3, Sala do chefe e Destravar todas (callback opcional `destravarTodas` aguarda o Back); `UIScene` ainda alimenta a barra pelo status antigo via `statusGeralDe`.
- A.2 Back feito (`ArenaRun`, `arenaLayout`, `arenaWiring`: passagem, chefe, recompensa, portal de volta, morte; falta o botão F8 "sala do chefe" chamando `GameScene.devSalaDoChefe`).
- A.3 Back feito (`BossEncounter` com fases, entrada invulnerável e saída única; `bossFootprint`; Varkhaz e Velak 2× em área 4×4, troll 3× em 3×3; BossCinematics ligado; F8 "Destravar todas"; a barra lê o status do `BossEncounter`).
- A.4 Back feito (Grakkar jogável na Cripta com alabarda na 1ª vitória; chefe vem só do objeto `chefe`; *Pendente migra para a mochila ou cai na vila; F8: `matarChefe` via `GameScene.devMatarChefe`; smoke cobre o fluxo da Cripta).
- A.4 Front feito: 3 arenas ampliadas (`npm run arte:arenas`, fundo provisório gerado por código), sprite provisório do Grakkar (`troll-chefe`, `npm run arte:troll`; a config ainda usa a textura `troll`), F8 "Matar chefe".
- A.5 Back feito (Grakkar com a textura `troll-chefe`, fixtures reais de save antigo, teste do molde das arenas, teste de Destravar todas, smoke confere o Grakkar na tela). Marco A fechado.
- 2.1 feita (Back `303246d` + Front `e9437c1`): consumíveis, barra de 5 atalhos (F1–F5, arrastar da mochila, recarga 1,5 s, veneno), som e efeito ao usar, 4 ícones novos (`npm run arte:pocoes`). **Teclas das habilidades agora são 1–4; poções F1–F5.**
- 2.2 feita (Back `0d670c8` + Front 88796d1): tela de status na tecla **C** (`StatusPanel`, lista simples, [+] nos 4 atributos, dica "C: pontos livres N" no HUD), efeito/som/texto ao subir de nível (`EfeitoNivel`), F8 "Subir nível". Teclas: 1–4 habilidades, F1–F5 poções, C status. HUD e tela leem só `stats.resumo`.
- 2.4 feita: morte perde 10% do XP e 10% do ouro e dá a Marca da Queda (sem efeito por enquanto); painel "VOCÊ MORREU" (`DeathBanner`) segura a volta à vila até o botão "Voltar à vila" (evento `morte-confirmada`, fallback 60 s); ícone da Marca ao lado da barra de vida (`DebuffIcons`); F8: "Ver tela morte" e "Marca da Queda". Dev: imortal, sem penalidade. 2.4b: letreiro em imagem (`letreiro-morte.png`), tela escurece aos poucos com zoom/brilho/brasas, música `morte.mp3` 1x por morte (respeita Mudo); tempos em `telaMorte` (`config/death.ts`), lógica em `ui/ControleMorte`.
- Pacote de economia feito (checar, mapa, gancho pre-push, atualizador PT-BR). Medir próximo marco em `docs/custos-bots.md`.
- L.1 feita (Back 489e990 + Front 0f9d222): launcher Electron (`Jogar.cmd`, `/antigo` = caminho antigo), ATUALIZAR/JOGAR, versão única em `src/config/versao.ts` lida do package.json, plano em docs/planos/l1-launcher.md
  - L.1b (98e793b): o exe instalado abre o launcher por padrão (`--jogo` abre o jogo direto; `npm run app` segue abrindo o jogo). Instalar-Rapido reinstala se a cópia não tem o launcher e grava `.aventuras-repo`; o ATUALIZAR da cópia instalada usa esse repositório e chama o instalar-rapido.
  - Teste do caminho instalado: `npm run testar:launcher -- --instalado` (lê o .lnk do Menu Iniciar).

## Documentos grandes: abrir só na etapa que precisa
| Documento | Quando |
|---|---|
| `MECANICAS-FALTANTES.md` | só a seção da etapa em curso (o G-Gerente já copia o trecho na tarefa) |
| `PLANO-DE-DESENVOLVIMENTO.md` | planejar marco novo ou decisão de rumo (Arquiteto, G-Orquestrador) |
| `docs/prompts/nano-banana-assets.md`, `docs/arte/velak-prompts.md`, `docs/prompts/movimento-fluido-e-armas.md` | só em etapa de arte que pede prompt ou cita o arquivo |
| `docs/arte/biblia-visual.md` | só em tarefa de arte (G-Front) |
| `docs/planos/*.md` | só a etapa que segue aquele plano (Marco A: `marco-a-arenas.md`) |
