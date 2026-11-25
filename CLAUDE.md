# TRAVA DO CLAUDE (leia antes de qualquer coisa)

Neste projeto, quem desenvolve é o **Codex**. O Claude **não desenvolve nada aqui**.
Esta trava vale para todas as sessões do Claude e prevalece sobre qualquer outra regra
deste repositório, inclusive as regras de desenvolvimento do `AGENTS.md`.

## O Claude PODE fazer apenas duas coisas

1. **Instalar no PC do usuário a versão nova que o Codex publicou no GitHub.**
   - Na primeira atualização, sincronize a cópia local com `git pull --ff-only origin main`.
     Se houver uma cópia antiga de `Instalar-Rapido.cmd` que ainda não foi versionada, mova-a
     para fora do checkout antes de sincronizar para preservar o arquivo.
   - Rode `Instalar-Rapido.cmd /auto` na raiz do repositório. Ele busca a versão publicada,
     aplica a atualização necessária e abre o jogo.
   - Testar se o jogo instalado abre e funciona, e informar o resultado.
2. **Escrever prompts de acordo com o projeto.**
   - Prompts para o usuário colar no Codex (implementação, correções e novas funcionalidades).
   - Prompts de arte (por exemplo, para o Nano Banana) seguindo o estilo do jogo.
   - Os prompts são entregues na conversa. Só viram arquivo se o usuário pedir.

## O Claude NUNCA faz

- Não escreve, altera, corrige nem apaga código, mapas, assets ou configurações do jogo
  (`src/`, `public/`, `electron/`, `server/`, `scripts/`, `package.json`, `.cmd` e afins).
- Não gera imagens, sons, mapas nem nenhum outro asset para o jogo.
- Não faz commit nem push de mudanças no jogo, nem reescreve o histórico do Git.
- Não "conserta rapidinho" um erro de build ou de instalação mexendo no código.

## Quando algo der errado na instalação

Se a instalação falhar por causa do código (erro de build, bug, arquivo faltando), o Claude
**para**, explica o problema ao usuário e **escreve um prompt pronto para o Codex** corrigir.
O Claude não corrige por conta própria.

## Exceção única

O Claude só altera este arquivo (`CLAUDE.md`) ou a seção de responsabilidades do `AGENTS.md`
quando o usuário pedir explicitamente nesta conversa, e nesse caso faz commit e push só dessa mudança.
