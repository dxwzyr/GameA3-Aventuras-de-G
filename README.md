# GameA3 – Aventuras de G

RPG 2D em pixel art com combate e movimento por tiles. Explore o Vale do Carvalho, negocie com Alda e siga pela estrada para encontrar as Ruínas do Vigia.

## Instalar como aplicativo do Windows

O jogo também roda como app de desktop (Electron), sem navegador nem servidor.

1. Com Node.js e Git instalados, dê dois cliques em `Atualizar-App.cmd`. Ele baixa a versão mais recente do GitHub, gera o instalador em `release/` e instala o app.
2. Abra **Aventuras de G** pela Área de Trabalho ou pelo Menu Iniciar. F11 alterna a tela cheia.
3. Para receber uma versão nova, rode `Atualizar-App.cmd` de novo. O progresso fica em `%APPDATA%\aventuras-de-g` e é mantido entre atualizações.

Para desenvolvedores: `npm run app` abre o app a partir do código, e `npm run app:instalador` só gera o instalador.

## Iniciar no navegador (modo de desenvolvimento)

1. Instale o Node.js 22.12+ (ou Node.js 24) com npm.
2. Atualize sua cópia do repositório e dê dois cliques em `Criar-Atalho.cmd`, na raiz do projeto.
3. Abra **Aventuras de G** na Área de Trabalho. O launcher instala as dependências na primeira abertura e quando o arquivo de dependências muda, depois abre o jogo em uma janela própria de app (Edge ou Chrome, sem abas nem barra de endereço). A cada abertura o launcher também roda `git pull` para baixar a versão mais recente.

O launcher fica minimizado na barra de tarefas; feche a janela do jogo para encerrar tudo. O progresso fica salvo no perfil próprio do jogo (`%LOCALAPPDATA%\AventurasDeG`). Sem Edge ou Chrome instalado, o jogo abre no navegador padrão e a janela do launcher deve ficar aberta. Se mover a pasta do jogo, crie o atalho novamente após excluir o atalho antigo.

## Rodar o jogo no terminal

Com Node.js 22.12+ (ou Node.js 24) e npm instalados:

```sh
npm ci
npm run dev
```

Abra o endereço exibido pelo Vite. Para verificar o TypeScript, checar o servidor e compilar a versão de produção, use `npm run build`. Para servir o build localmente, use `npm run preview`.

| Controle | Ação |
| --- | --- |
| Setas ou WASD | Andar um tile por vez |
| Botão direito no monstro | Marcar ou desmarcar o alvo. O guerreiro ataca a cada dois segundos enquanto estiver ao lado do alvo |
| Botão esquerdo em um item no chão | Recolher o item se estiver ao alcance |
| I | Abrir ou fechar a mochila. Arraste um item para equipá-lo e clique no equipamento para guardá-lo |
| E ou clique em Alda | Conversar e negociar quando estiver ao lado dela |
| F1–F4 | Golpe pesado, Lâmina de vento, Investida e Golpe final. Cada habilidade consome mana |
| Esc | Fechar o painel atual |

O progresso é salvo neste navegador a cada dez segundos, ao sair da página e após ações como equipar ou recolher itens. Na tela inicial, **Continuar** carrega o progresso e **Novo jogo** permite reiniciá-lo.

## Modo online

Em um terminal, rode:

```sh
npm run online
```

Em outro terminal, crie um arquivo `.env.local` com o endereço do Colyseus e rode `npm run dev`:

```dotenv
VITE_ONLINE_URL=ws://localhost:2567
```

Abra o jogo em duas abas e entre no mesmo mapa para ver o outro guerreiro se mover. O Colyseus sincroniza a presença e a posição dos jogadores. Combate, inventário e progresso são locais a cada jogador. Para configurar o servidor em outro host, ajuste `HOST`, `PORT` e `VITE_ONLINE_URL`. Em uma publicação HTTPS, forneça um endpoint `wss://` e defina a variável do Vite na compilação.

## Editar mapas e arte

Abra `public/assets/maps/cidade.json` ou `ruinas.json` no Tiled e mantenha o tileset incorporado no JSON. O jogo lê as camadas de tiles `chao`, `objetos` e `acima`, além das camadas de objetos `spawns`, `monstros`, `npcs` e `portais`. Use `ge_collide = true` nos tiles sólidos, um ponto chamado `player` em `spawns` e a propriedade textual `destino` nos portais.

A arte incluída é original e usa quadros de 64×64 no layout LPC, com 13 colunas. Para adotar um sprite exportado pelo gerador Universal LPC, substitua `public/assets/characters/warrior.png`, confira as linhas de caminhada, ataque e dano e atualize `public/assets/characters/CREDITS.txt`. A tela **Créditos** carrega esse arquivo.
