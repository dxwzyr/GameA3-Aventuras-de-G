# Bíblia visual de Aventuras de G

A tela interna tem 480 × 270 pixels. Os tiles medem 32 × 32 e os personagens comuns usam quadros de 64 × 64. As folhas maiores dos chefes preservam seu tamanho e sua âncora. A câmera arredonda os pixels e a janela usa um fator inteiro de escala.

A [paleta mestra](../../public/assets/paleta.hex) tem 58 cores. As rampas de pele, metal, couro, madeira, pedra, grama, água e osso têm cinco tons. Lava, sonho e céu têm seis. Os formatos PNG e GPL ficam ao lado do HEX.

| Região | Ambiente | Acentos |
| --- | --- | --- |
| Vila de Adriel | Gótico: pedra e ardósia azulada, telhados azulados e grama escura | Âmbar da forja de Bram, janelas e lanternas acesas; verde, laranja e violeta dos três portais |
| Cripta do Vigia | Pedra fria e verde-azulado úmido | Âmbar das tochas e reflexos discretos |
| Pico das Cinzas | Carvão, vermelho e laranja | Brasas e margens acesas |
| Covil do Sonho | Azul e violeta | Cristais, névoa e brilho lilás |

- Coloque a luz acima e à esquerda. Desloque a cor da sombra para azul ou roxo e aqueça as áreas iluminadas.
- Use contornos seletivos. Reserve o tom escuro para o lado oposto à luz e evite preto puro. Desenhe volumes em três ou quatro tons com grupos de dois a quatro pixels.
- Preserve a linha dos pés e a posição das mãos nos quadros de animação. Use os tamanhos e a ordem de quadros de `src/config/texturas.json`.
- Faça quatro variações de chão por região e confira as junções das bordas. Preserve a silhueta das passagens e a legibilidade das áreas de perigo.
- Use alfa binário nos PNGs. Aplique padrões ordenados apenas em efeitos como luz e neblina. A saída usa PNG indexado e o atlas preserva dimensões, margens e quadros.
- Rode `npm run arte:check` para conferir cores, transparência, pixels isolados e deslocamentos grandes na linha dos pés. Revise direção de luz, agrupamento e silhuetas nas capturas.

## Vila de Adriel (A.6)

O chão, os adereços e os galhos da vila são gerados por `scripts/arte/vila-adriel.mjs` (reproduzível, sem asset de terceiros novo): `vila-chao.png` (pedra em 4 variações — gasta, normal, musgosa e rachada —, caminho marcado de lajes claras, borda de penhasco e mata), `vila-frente.png` (barris, caixotes, cercas, postes, cristais e basalto dos portais) e `vila-copas.png` (galhos que passam por cima do herói). Luzes, fumaça, chispas, bandeiras e placas ficam em `cidade-ambiente.json` e são animadas por `src/ui/VilaAmbiente.ts`. Cada portal se reconhece de longe: Cripta = pedra com musgo, runas e fios verdes; Pico = basalto com brasas; Covil = cristal e névoa violeta. Estados: aberta = anel pulsando; trancada = véu, cadeado e correntes; vencida = selo dourado.

## Praça dos Portais

A luz rasante vem da esquerda. As juntas escuras separam lajes de tamanhos diferentes, com um bisel claro no topo. A escada desemboca em três pisos que usam os motivos dos arcos: brasas no basalto, crescente na ardósia e musgo na pedra funerária. Na borda norte, duas fileiras de pinheiros perdem contraste com a distância.

Para reproduzir as camadas e a miniatura, execute `node scripts/arte/praca-portais.mjs` na raiz. Para estender o estilo, desenhe os caminhos da próxima área a partir das entradas reais, escolha os materiais pelos edifícios e confira o resultado com a câmera do jogo.
