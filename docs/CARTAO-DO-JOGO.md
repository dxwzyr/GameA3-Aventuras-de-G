# Cartão do jogo (leitura padrão do time de bots)

Leia só isto no começo de cada conversa. Documentos grandes só na etapa que precisa deles (tabela no fim).
A seção "Estado" é curta de propósito: no fim da etapa o G-QA **substitui** a linha dela (até 3 linhas, com o que os devs mandaram), não acumula.
Devs não mexem neste cartão, no `MECANICAS-FALTANTES.md` nem no `docs/MAPA-DO-CODIGO.md` (o `entregar` marca a etapa e gera o mapa).
O histórico completo fica no `MECANICAS-FALTANTES.md` (caixas `[x]` com hash) e no `git log`.

## Regras que valem sempre
- Pasta principal: `C:\Users\KykSolana\OneDrive\Documentos\Game - A3 - Aventuras de G`. Devs programam na **sua área**
  (`npm run area -- back|front` → `%USERPROFILE%\GameA3-areas\<nome>`) e rodam tudo lá; G-QA e docs na pasta principal. GitHub: `kykgirahdolaq-sys/GameA3-Aventuras-de-G`, ramo `main`.
- Antes de abrir arquivos, leia `docs/MAPA-DO-CODIGO.md`. Busque com `rg -n` e leia trechos.
- RPG 2D de cima, pixel art, guerreiro em grade. Phaser 3.90 + TypeScript + Vite 7, `grid-engine`, mapas do Tiled, Electron 45, Colyseus 0.18.
- Proibido asset, nome ou mapa do Tibia. Asset de terceiros = licença em `public/assets/characters/CREDITS.txt`.
- `GameScene.ts` e `UIScene.ts` não crescem: código novo em `src/systems/`, `src/ui/`, `src/entities/`; números só em `src/config/`.
- Save: na 2.1 o usuário liberou quebrar o formato. Fora isso, campo novo = valor padrão + migração em `src/systems/progress.ts`.
- Teclas: habilidades **1–4**; poções **F1–F5**; **C** status; F8 = modo dev (toda novidade ganha atalho nele).
- Textos do jogo e comentários em português. Decisão de jogo (história, balanceamento grande, o que entra ou sai) é do usuário.
- Fim de tarefa: `npm run checar -- --rapido` + commit descritivo em português só dos seus arquivos, **sem push e sem `git pull`**.
- **Um envio ao GitHub por etapa:** o G-QA roda `npm run entregar -- --etapa X.Y` no fim (junta as áreas, teste completo uma vez,
  marca `[x]` com o hash, envia, confere e atualiza a cópia instalada no PC sem abrir o jogo). O GitHub nunca recebe etapa pela metade.
- **Pronto = o usuário vê funcionando onde ele olha** (jogo instalado / launcher). O roteiro de teste cobre o "como o usuário vai conferir" da ordem.
- Nunca: `push --force`, `--amend` em commit enviado, rebase em `main`, `--no-verify`, mexer no `CLAUDE.md`, apagar trabalho dos outros. Voltar atrás = `git revert`.
- Arte/animação: `arte:check`; folha nova → `npm run arte:atlas`; baseline só com `npm run arte:diff -- --aceitar "motivo"`.

## Testes (o mesmo código nunca é testado duas vezes: carimbos valem em todas as áreas)
- Devs: `npm run checar -- --rapido` (~10 s). Ver no jogo = **um** roteiro `scripts/roteiros/<etapa>-<area>.mjs` (modelo
  `scripts/roteiros/exemplo.mjs`, com commit) e `npm run testar -- <roteiro> [--tamanho 1920x1080]`. Antes do PRONTO:
  `npm run revisar` na área. Nada de `checar` completo, `smoke`, teste repetido, script avulso que abre o jogo, `npm run dev`
  à mão nem tela/mouse/teclado de verdade.
- G-QA: `npm run revisar` (junta as áreas e roda todos os roteiros da etapa) e, no fim, `npm run entregar -- --etapa X.Y`.
  Launcher/instalador: `npm run testar:launcher -- --instalado`.
- Instalar e abrir no PC: `Instalar-Rapido.cmd /auto`. Relate só o resumo ("test 80/80 ok") e, se falhar, só as linhas do erro.

## Onde fica cada coisa
| Pasta | O que tem |
|---|---|
| `src/scenes/` | `BootScene`, `GameScene` (~550 linhas: só conecta peças), `UIScene` (HUD, mochila, lojas, menus) |
| `src/systems/` | mecânicas e peças da cena (`Scene*`, `RunState`, combate, chefes, `ArenaRun`, `progress` = save, `online`), `wiring/` |
| `src/entities/` · `src/config/` · `src/ui/` | herói e monstros · números e catálogos (`versao.ts`, `death.ts`...) · painéis e barras |
| `public/assets/` | mapas, atlas, áudio, créditos |
| `server/` · `electron/` · `scripts/` | Colyseus · app de desktop e launcher · instalador, testes, `arte/*` |

## Estado (26/11/2026, v0.9.0)
- Etapa A.6: Vila de Adriel refinada (praça de pedra variada com caminho marcado, 3 portais com sinais de aberto, trancado e vencido, luzes, fumaça e placas, casas e bordas com colisão); minimapa e guia visual atualizados.
- Jogo de arenas: Vila de Adriel com praça de 12 portais (3 ativos), arenas instanciadas com chefe (Grakkar, Varkhaz, Velak). Marco A e Marco 1 fechados.
- Marco 2 em andamento: 2.1 (poções F1–F5, habilidades 1–4), 2.2 (status na tecla C), 2.4/2.4b (morte: −10% XP/ouro, Marca da Queda, tela com letreiro e música) feitas.
- Etapa 2.4c: Vila e luta do Varkhaz com música em loop sem emenda, rugido/morte do Varkhaz, Velak com música da fase 4 nas fases 2–4 e som de morte do dragão, dragão sem encolher.
- Música das arenas (30/11/2026): Cripta toca Floresta Esquecida e Pico das Cinzas toca a própria, em loop; param na sala do chefe e não voltam lá dentro com a vitória.
- Andar do herói: o jogo lê `public/assets/atlas`; depois de mexer em folha, `npm run arte:atlas` (o `andar:visual` reprova atlas velho).
- L.1/L.1b: launcher Electron (ATUALIZAR/JOGAR, versão em `src/config/versao.ts`); o exe instalado abre o launcher (`--jogo` abre o jogo direto).
- Time de bots: instruções novas em 26/11/2026 (noite); Orquestrador em Haiku em teste. Custos em `docs/custos-bots.md`.

## Documentos grandes: abrir só na etapa que precisa
| Documento | Quando |
|---|---|
| `MECANICAS-FALTANTES.md` | só a seção da etapa em curso (o G-Gerente copia o trecho na tarefa) |
| `PLANO-DE-DESENVOLVIMENTO.md` | planejar marco novo ou decisão de rumo (Arquiteto, G-Orquestrador) |
| `docs/prompts/*.md`, `docs/arte/*-prompts.md` | só em etapa de arte que pede prompt |
| `docs/arte/biblia-visual.md` | só em tarefa de arte (G-Front) |
| `docs/planos/*.md` | só a etapa que segue aquele plano |
