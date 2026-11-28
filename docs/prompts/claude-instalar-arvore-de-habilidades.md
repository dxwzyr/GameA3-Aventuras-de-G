# Prompt para o Claude instalar a atualização no meu PC

Estou no Windows e quero aplicar a atualização da **Árvore de Habilidades** de **Aventuras de G** na cópia do jogo já instalada. O repositório é `kykgirahdolaq-sys/GameA3-Aventuras-de-G`, na branch `main`. Use o checkout local que já alimenta o launcher do jogo.

1. Abra o PowerShell na raiz do checkout. Confira a origem, a branch e o estado do Git. Preserve minhas alterações locais. Se houver alterações ou divergência que bloqueiem o fast-forward, me mostre o que bloqueou e aguarde minha decisão.
2. Busque a atualização. Confirme que o histórico de `origin/main` inclui o commit **Implementa a árvore de habilidades e evoluções**, ou o hash que eu informar.
3. Rode o instalador rápido existente. Ele deve atualizar a cópia instalada, gravar a versão e abrir o jogo.

```powershell
git remote get-url origin
git branch --show-current
git status --short
git fetch origin main
git log -1 --oneline origin/main
git log origin/main --oneline --max-count=1 --grep="Implementa a árvore de habilidades e evoluções"
git pull --ff-only origin main
.\Instalar-Rapido.cmd /auto
```

Execute cada comando após conferir que o anterior funcionou. Guarde o hash exibido em `[OK] versao` e confira se corresponde à versão local.

```powershell
git rev-parse --short=8 HEAD
Get-Content (Join-Path $env:LOCALAPPDATA 'Programs\aventuras-de-g\resources\app\.aventuras-versao')
```

4. Confira se o jogo abriu. Na tela inicial, use **Continuar** para conferir meu save existente. Abra a árvore com **K**, veja os cinco caminhos e feche com **Esc**. Confira que o personagem anda. Faça compras, use habilidades novas ou reinicie o progresso somente em um personagem de teste. Na partida de teste, verifique **1–4**, **U**, **H** e os atalhos de poções **F1–F5**.
5. Me informe o hash instalado, o que foi verificado e qualquer erro. Se o instalador indicar falha, use o caminho do log exibido no terminal para trazer a mensagem e a etapa exata. Se ele disser que abriu a versão anterior, compare o carimbo e informe o bloqueio antes de repetir.

As regras e os nomes das evoluções estão em `docs/planos/arvore-de-habilidades.md`.
