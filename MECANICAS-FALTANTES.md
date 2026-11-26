# Passo a passo: o que falta no jogo

> **Para o Codex:** execute **uma etapa por tarefa**, na ordem. Antes de começar, leia `AGENTS.md` e
> `PLANO-DE-DESENVOLVIMENTO.md` (seção 3, "Definição de pronto"). Ao terminar, troque `[ ]` por `[x]`
> na etapa e anote o hash do commit. Se uma etapa depender de arte que você não consegue fazer com
> qualidade, implemente a mecânica com o asset mais próximo que já existe e escreva o prompt do
> Nano Banana em `docs/arte/`.
>
> **Como o usuário pede cada etapa ao Codex** (copie e troque o número):
> ```
> Leia AGENTS.md, PLANO-DE-DESENVOLVIMENTO.md e MECANICAS-FALTANTES.md.
> Execute somente a etapa X.Y de MECANICAS-FALTANTES.md, seguindo os critérios de aceite dela e a
> "Definição de pronto" do plano. Mostre o diagnóstico antes de mudar código. No fim, marque a etapa
> como feita, faça commit e push, e me responda em português o que mudou, como testar e o que ficou pendente.
> ```

---

## Marco 1: Polimento do que já existe

### [ ] 1.1 Movimento fluido
Use o prompt completo **"1. Animação fluida de movimento"** de `docs/prompts/movimento-fluido-e-armas.md`.
- **Resumo:** sem pausa entre tiles, animação de passos pela distância (`src/systems/WalkAnimator.ts`),
  números em `src/config/movimento.ts`, câmera sem tremido, monstros sem pés deslizando e interpolação
  dos jogadores online.
- **Aceite:** o teste `npm run arte:movimento` falha antes e passa depois. O visual parado não muda
  (`arte:diff`).

### [ ] 1.2 Gráfico e ataque das armas
Use o prompt completo **"2. Gráfico das armas"** do mesmo arquivo. Faça depois da etapa 1.1.
- **Resumo:** arma em mão na escala 1:1 (sem `setDisplaySize` fracionário nem rotação livre), camada
  atrás ou na frente do corpo conforme o quadro, um único escudo, animação de ataque por família de
  arma, dano e projétil saindo no quadro de impacto, ícones 16×16 legíveis e Adaga do Sonho no corpo
  do herói.
- **Aceite:** `npm run arte:armas` gera as pranchas e falha com escala não inteira, cor fora da paleta,
  arma descolada da mão ou escudo duplicado.

---

## Marco 2: Núcleo de RPG

### [ ] 2.1 Consumíveis e barra de atalhos
**Hoje:** não existe nenhum item de uso. A vida só volta +1 por ciclo fora de combate ou ao morrer.
- Novo tipo de item `consumivel` em `src/config/items.ts`: Poção de vida pequena e grande, Poção de
  mana e Antídoto (cura o veneno, que deve passar a afetar o herói também). Itens empilháveis
  (quantidade por espaço da mochila).
- Alda vende os consumíveis. Os monstros podem derrubá-los.
- Barra de atalhos com 4 espaços para consumíveis nas teclas **1–4** (F1–F4 continuam sendo as
  habilidades). Arraste da mochila para o atalho.
- Recarga própria das poções (por exemplo, 1,5 s), separada da recarga de ataque.
- **Aceite:** usar uma poção cura, toca um som e um efeito, gasta uma unidade e salva. Funciona no
  catálogo do modo dev. Saves antigos carregam com a mochila intacta.

### [ ] 2.2 Mana, atributos e tela de status
**Hoje:** `maxMana = 24` fixa. O nível só aumenta a vida e o dano. A defesa vem só dos itens.
- Mana máxima cresce com o nível (por exemplo, `24 + (n-1)·4`). Regeneração definida em `src/config/`.
- Ao subir de nível, o herói ganha **3 pontos** para distribuir em Força (dano), Vitalidade (vida),
  Espírito (mana e regeneração) e Agilidade (recarga da esquiva e chance de crítico). Os pontos são
  salvos no progresso.
- Tela de status (tecla **C**) com os atributos, o dano e a defesa calculados e o XP até o próximo nível.
- Efeito visual e sonoro ao subir de nível.
- **Aceite:** a fórmula de dano e defesa fica num lugar só (`src/systems/stats.ts`). Os valores
  aparecem iguais no HUD, na tela de status e no combate.

### [ ] 2.3 Reaparecimento de monstros e áreas de caça
**Hoje:** cada monstro existe uma vez só e não volta enquanto você está no mapa. A Vila e o Pico não
têm monstros comuns.
- Camada `monstros` do Tiled com objetos de **área de spawn** (retângulo + propriedades `tipo`,
  `quantidade`, `tempoRespawn`).
- O monstro morto reaparece depois do tempo definido, fora da visão do jogador e longe dele.
- Monstros presos à área (voltam se forem puxados para longe demais).
- **Aceite:** matar e esperar faz o monstro voltar. Trocar de mapa não duplica monstros. O FPS não cai
  (`arte:fps`).

### [ ] 2.4 Morte com penalidade leve
**Hoje:** ao cair, você acorda na vila com tudo.
- Perda de uma porcentagem do XP do nível atual (sem perder nível) e de 10% do ouro carregado.
- Tela curta de "Você caiu" com o botão **Voltar à vila**.
- Modo dev continua imortal. O chefe reinicia a luta como hoje.
- **Aceite:** os números ficam em `src/config/`. Fechar o jogo durante a tela de morte não duplica
  nem apaga a penalidade.

### [ ] 2.5 Loot por monstro e raridade
**Hoje:** 65% de chance de derrubar um item aleatório do estoque do mercador.
- Tabela de loot por inimigo em `src/config/loot.ts` (item, chance e quantidade), incluindo ouro
  variável, munição e consumíveis.
- Raridades (comum, incomum, raro, épico e lendário) com cor no nome, borda no espaço e brilho no
  chão. Use as bordas de raridade que já estão nos prompts do Nano Banana.
- Variação de atributos nos itens raros (por exemplo, +1 a +3 de ataque). Isso exige salvar instâncias
  de item, não só o `id`. **Faça a migração do save.**
- **Aceite:** cada inimigo tem um loot coerente com a região. O catálogo do modo dev permite gerar
  itens de cada raridade.

### [ ] 2.6 Diálogos de NPC
**Hoje:** Alda e Bram só abrem a loja, e o guarda não tem função.
- Sistema de diálogo em `src/systems/Dialogue.ts` com caixa de texto, retrato, opções de resposta e
  falas guardadas em `src/config/dialogos.ts`, em português.
- O guarda apresenta a história (a Cripta, Varkhaz e o sonho de Velak) e dá a primeira missão.
- Alda e Bram ganham falas antes da loja ("Negociar", "Conversar" e "Sair").
- **Aceite:** **E** ou um clique abrem o diálogo. Esc fecha. As falas mudam conforme o progresso
  (antes e depois de cada chefe).

### [ ] 2.7 Missões
- Sistema de missões (`src/systems/Quests.ts`): matar X, coletar Y, falar com Z e chegar a um lugar,
  com recompensas de XP, ouro e itens, guardadas no save.
- Diário de missões (tecla **J**) e marcador de objetivo no minimapa.
- Linha principal: guarda → limpar a Cripta → derrotar Varkhaz → entrar no Covil → derrotar Velak.
  Missões secundárias: caçar lobos para Alda, levar minério para Bram.
- **Aceite:** as missões avançam sozinhas pelos eventos de jogo, sem checagens espalhadas no
  `GameScene`. Saves antigos começam com as missões já cumpridas marcadas conforme
  `dragaoDerrotado/velakDerrotado`.

---

## Marco 3: Conteúdo e progressão

### [ ] 3.1 Povoar as regiões
- Distribuir grupos por região usando as áreas da etapa 2.3:
  - Vila (arredores): ratos;
  - Cripta: ratos, esqueletos e goblins;
  - caminho do Pico: lobos e orcs.
- Curva de dificuldade: o jogador chega a Varkhaz por volta do nível 6 e a Velak por volta do nível 10.
  Documente a curva em `docs/balanceamento.md`.

### [ ] 3.2 Troll, o mini-chefe
- O troll vira mini-chefe da Cripta: área própria, ataque em área com aviso no chão, barra de vida de
  chefe e recompensa garantida (por exemplo, um escudo raro).
- Reaparece só depois de um tempo longo ou uma vez por sessão.

### [ ] 3.3 Forja de Bram (melhoria de armas)
- A aba **Forja** na loja de Bram melhora a arma equipada de +1 até +5, gastando ouro e materiais
  (minério e escamas que os monstros derrubam).
- Chance de falha a partir de +3, sem destruir o item. O nível de melhoria aparece no nome e no tooltip.
- **Aceite:** o bônus entra na fórmula única de dano (etapa 2.2) e é salvo na instância do item (etapa 2.5).

### [ ] 3.4 Habilidades que evoluem
- As habilidades F1–F4 são liberadas por nível (hoje todas existem desde o início) e ganham ícones na
  barra.
- Ao chegar a certos níveis, o jogador escolhe 1 entre 2 melhorias (por exemplo, a Investida atordoa
  ou atravessa).

### [ ] 3.5 Nova região e novo dragão (repita para cada um)
Ordem sugerida, tirada dos chats: **Glacial → Peçonhento → Tempestade → Rochoso → Sombrio →
Dourado (secreto)**.

Cada dragão é uma tarefa própria. Cada um inclui:
- um mapa no Tiled com os portais ligados ao mundo existente e a entrada no mapa geral;
- uma trilha musical e uma atmosfera próprias;
- 2 ou 3 monstros comuns da região;
- uma luta de chefe com fases, que reaproveita a arquitetura de `DragonFight.ts` e `VelakFight.ts`
  (extraia uma base comum);
- uma arma lendária de recompensa.

Os prompts de arte dos dragões estão em `docs/prompts/nano-banana-assets.md`.

### [ ] 3.6 Pós-jogo
- Depois de Velak: **Novo Jogo+** (inimigos mais fortes e loot melhor, mantendo o nível e os itens) ou
  arena de desafio com ondas de monstros e um placar local.

---

## Marco 4: Interface e qualidade de vida

### [ ] 4.1 Barra de chefe em camadas
- Moldura, fundo, preenchimento e "dano atrasado" (desce 0,5 s depois do golpe), marcadores de fase e
  medalhão com o retrato do chefe. Variação de cor por dragão.
- A arte está no prompt mestre (`ui/boss_bar/`). Até ela chegar, use o kit 9-slice atual.

### [ ] 4.2 Tooltips e comparação
- O tooltip do item mostra a diferença em relação ao equipado (+3 ataque em verde, −1 defesa em
  vermelho), a raridade, o preço de venda e o nível de melhoria.

### [ ] 4.3 Tutorial inicial
- Primeiros minutos guiados pelo guarda: andar, atacar, esquivar, abrir a mochila e comprar.
- Pode ser pulado e não aparece de novo depois de concluído.

### [ ] 4.4 Opções de controle e acessibilidade
- Remapear teclas, ajustar o volume da música e dos efeitos separadamente, escolher o tamanho do texto
  do registro e uma opção para reduzir os flashes.
- Tudo salvo em `settings.ts`.

### [ ] 4.5 Saves
- Três espaços de save no menu inicial, com nível, região e tempo de jogo.
- Exportar e importar o save em arquivo (Electron), mais um backup automático do último save válido.

---

## Marco 5: Online (só depois dos Marcos 2 e 3)

### [ ] 5.1 Servidor autoritativo
- Monstros, dano, drops e reaparecimento passam a ser decididos no servidor Colyseus. O cliente só
  envia a intenção (mover, atacar).
- Consulte o Reldens (Phaser + Colyseus) como referência.

### [ ] 5.2 Aparência dos outros jogadores
- Arma e equipamento reais dos jogadores remotos (hoje é sempre o cavaleiro com espada). Pendência já
  registrada no prompt das armas.

### [ ] 5.3 Social
- Chat, grupo com XP compartilhado e troca de itens com confirmação dos dois lados.

### [ ] 5.4 Contas e persistência
- Login simples e progresso salvo no servidor para o modo online. O single player continua local.

---

## Marco 6: Lançamento

### [ ] 6.1 Balanceamento e testes
- Teste automatizado com Playwright do loop principal: novo jogo → loja → Cripta → Varkhaz → Velak,
  usando atalhos do modo dev.
- Revisão de todos os números em `src/config/`.

### [ ] 6.2 Créditos e versão
- Tela de créditos completa (LPC, pacotes, ferramentas de áudio), número de versão visível no menu e
  notas de atualização.
- Instalador final (`npm run app:instalador`) testado pelo Claude com `Instalar-Rapido.cmd /auto`.

---

## Arte que falta pedir no Nano Banana (paralelo aos marcos)

O usuário gera esta arte e o Codex integra:
- tilesets por região e folhas de 56 quadros por personagem (`docs/arte/atualizacao-grafica-prompts.md`);
- ícones de poções e consumíveis, bordas de raridade e barra de atalhos (etapas 2.1 e 2.5);
- retratos dos NPCs para a caixa de diálogo (etapa 2.6);
- moldura e camadas da barra de chefe (etapa 4.1);
- cada dragão novo com a sua região (etapa 3.5, prompts em `docs/prompts/nano-banana-assets.md`).
