# Prompt para o Codex: atualizar e instalar Aventuras de G no PC

> Use este prompt no **Codex local** (Codex CLI no terminal ou extensão do Codex no VS Code),
> aberto NESTA pasta: `C:\Users\KykSolana\OneDrive\Documentos\Game - A3 - Aventuras de G`.
> O Codex na nuvem (chatgpt.com/codex) roda num servidor remoto e não acessa o seu PC.

---

## Parte 1: prompt para usar uma vez (deixa o launcher atualizando sozinho)

```
Você está no repositório local do jogo "Aventuras de G" (Windows). Faça o seguinte, nesta ordem,
executando os comandos de verdade nesta máquina (não apenas descreva):

1. Sincronize esta pasta com o GitHub: `git fetch origin` e `git pull --ff-only origin main`.
   Se houver alterações locais não commitadas, não as descarte: me avise e pare.

2. Altere `Jogar.cmd` para que, ANTES de chamar `node scripts\launcher.mjs`, ele:
   - verifique se o `git` existe (`where git.exe`); se existir, rode
     `git -C "%~dp0." pull --ff-only origin main`;
   - se o pull falhar (sem internet, conflito etc.), mostre um aviso em português e
     continue abrindo o jogo com a versão que já está no PC (não aborte).

3. Em `scripts/launcher.mjs`, deixe o `npm ci` mais resistente:
   - passe `--fetch-retries=5 --fetch-retry-mintimeout=5000` para o npm;
   - se falhar, tente mais uma vez antes de desistir (a pasta está no OneDrive,
     que às vezes trava arquivos com EPERM e a rede às vezes dá ECONNRESET).

4. Rode `npm run build` e confirme que passa sem erros.

5. Rode `Criar-Atalho.cmd` para (re)criar o atalho "Aventuras de G" na Área de Trabalho.

6. Teste o launcher: execute `node scripts/launcher.mjs`, espere aparecer
   "Aventuras de G: http://127.0.0.1:4177/", confirme com uma requisição HTTP que a página
   responde 200 e depois encerre o processo.

7. Faça commit descritivo das mudanças em `Jogar.cmd` e `scripts/launcher.mjs`, dê push para
   `origin main` e confirme que o remoto recebeu o commit (regra do AGENTS.md).

8. No final, me diga em português: o que mudou, se o build passou, se o atalho foi criado e
   se o jogo abriu. Se algum passo falhar, mostre o erro real, não diga que deu certo.
```

---

## Parte 2: regra permanente para colar no AGENTS.md

Cole isto no fim do `AGENTS.md` para o Codex fazer sempre, em toda tarefa:

```
- Ao terminar uma tarefa rodando localmente no PC do usuário (Codex CLI/IDE), deixe o jogo pronto
  para jogar nesta máquina: sincronize a pasta com `git pull --ff-only`, garanta que
  `node_modules` está instalado (`npm ci` se `package-lock.json` mudou), confirme que o atalho
  "Aventuras de G" existe na Área de Trabalho (senão rode `Criar-Atalho.cmd`) e teste que
  `node scripts/launcher.mjs` sobe em http://127.0.0.1:4177/. Relate o resultado real.
- Se estiver rodando na nuvem (sem acesso ao PC), diga explicitamente ao usuário que ele precisa
  abrir o atalho "Aventuras de G" (que atualiza sozinho via git pull) ou rodar `git pull` na pasta.
```
