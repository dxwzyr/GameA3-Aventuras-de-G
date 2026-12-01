# Prompt para o Claude instalar os efeitos PixelFX no Windows

Claude, aplique no meu PC a atualização dos efeitos de habilidades de **Aventuras de G**. Use o checkout local que já atualiza o jogo instalado. O repositório é `kykgirahdolaq-sys/GameA3-Aventuras-de-G`, branch `main`. O commit se chama **Integra animações PixelFX às habilidades**. Os atlas acompanham a atualização pelo GitHub.

1. Confirme que a origem e a branch do checkout estão corretas e que o Git permite avançar preservando alterações locais. Se houver conflito ou divergência, me mostre o bloqueio e aguarde.
2. Busque a `main`, confirme que ela contém o commit dos efeitos e atualize por fast-forward. Depois execute o instalador rápido na raiz do projeto.

```powershell
git remote get-url origin
git branch --show-current
git status --short
git fetch origin main
git log origin/main --oneline --max-count=1 --grep="Integra animações PixelFX às habilidades"
git pull --ff-only origin main
.\Instalar-Rapido.cmd /auto
```

3. Confirme se o jogo abriu e se o hash em `[OK] versao` bate com `git rev-parse --short=8 HEAD`. O carimbo completo fica em `%LOCALAPPDATA%\Programs\aventuras-de-g\resources\app\.aventuras-versao`.
4. Abra **Continuar** e confira o save e a caminhada do herói. Faça testes de combate em uma sessão de teste, como o Modo dev. Abra **K**, equipe uma habilidade e confirme o efeito pelo atalho **1–4**. Se houver uma ultimate e uma híbrida de ação disponíveis, teste também **R** e **H**.
5. Me diga o hash instalado, os efeitos que conseguiu testar e qualquer erro. Se falhar, envie a etapa e o caminho do log indicado pelo instalador. Preserve o meu save.

As animações já vêm no pacote. Basta usar o atualizador do jogo.
