# Custo do time de bots (linha de base para comparar)

Estimativa do próprio OpenBot (`agent_usage_records.estimated_cost_usd`, lida de uma cópia do banco).
Para medir de novo: `node custo.mjs --desde <data ISO>` na pasta do time
(`C:\Users\KykSolana\OneDrive\Documentos\OpenBot-Equipes\Aventuras-de-G`). Acrescente a medição nova no fim deste arquivo.

## Linha de base: 26/11/2026, antes das otimizações de custo

### Tudo desde a criação do time (25/11 13:10 até 26/11 ~10:40 UTC)

| Bot | Custo | Turnos | Custo/turno | Tokens lidos | Tokens escritos | Por modelo |
|---|---|---|---|---|---|---|
| Arquiteto | US$ 4.26 | 17 | US$ 0.25 | 79258k | 334k | gpt-6-luna US$ 0.87; claude-opus-5-5 US$ 3.39 |
| G-Back | US$ 1.87 | 9 | US$ 0.21 | 10157k | 44k | gpt-6-luna US$ 0.03; claude-sonnet-5-5 US$ 1.84 |
| G-Orquestrador | US$ 0.86 | 14 | US$ 0.06 | 1199k | 9k | claude-opus-5-5 US$ 0.85; claude-haiku-5-5 US$ 0.01 |
| G-Gerente | US$ 0.82 | 105 | US$ 0.01 | 28160k | 85k | gpt-6-luna US$ 0.32; claude-sonnet-5-5 US$ 0.49; claude-haiku-5-5 US$ 0.01 |
| G-Front | US$ 0.65 | 9 | US$ 0.07 | 3408k | 30k | gpt-6-luna US$ 0.04; claude-sonnet-5-5 US$ 0.61 |
| G-QA | US$ 0.04 | 16 | US$ 0.00 | 5284k | 25k | gpt-6-luna US$ 0.03; claude-haiku-5-5 US$ 0.01 |
| **Total** | **US$ 8.50** | | | | | |

### Só a fase com o time todo em Claude (desde 26/11 09:50 UTC): a base certa para comparar

| Bot | Custo | Turnos | Custo/turno | Tokens lidos | Tokens escritos | Por modelo |
|---|---|---|---|---|---|---|
| Arquiteto | US$ 3.39 | 2 | US$ 1.69 | 8028k | 24k | claude-opus-5-5 US$ 3.39 |
| G-Back | US$ 1.84 | 3 | US$ 0.61 | 8653k | 37k | claude-sonnet-5-5 US$ 1.84 |
| G-Orquestrador | US$ 0.86 | 14 | US$ 0.06 | 1199k | 9k | claude-opus-5-5 US$ 0.85; claude-haiku-5-5 US$ 0.01 |
| G-Front | US$ 0.61 | 1 | US$ 0.61 | 1432k | 21k | claude-sonnet-5-5 US$ 0.61 |
| G-Gerente | US$ 0.50 | 18 | US$ 0.03 | 1476k | 17k | claude-sonnet-5-5 US$ 0.49; claude-haiku-5-5 US$ 0.01 |
| G-QA | US$ 0.01 | 3 | US$ 0.00 | 1704k | 3k | claude-haiku-5-5 US$ 0.01 |
| **Total** | **US$ 7.21** | | | | | |

Leitura: o custo vem de contexto grande relido a cada passo (milhões de tokens lidos por turno no Arquiteto e no G-Back),
não do que eles escrevem. "Turno" = uma tarefa recebida; cada turno tem vários passos dentro.

### Modelos em 26/11/2026
Arquiteto = Opus 5.5 (esforço alto) · G-Orquestrador = Opus 5.5 (médio) · G-Gerente = Sonnet 5.5 (médio) ·
G-Front = Sonnet 5.5 (médio) · G-Back = Sonnet 5.5 (médio) · G-QA = Haiku 5.5 (baixo).

### O que mudou depois desta medição (26/11/2026)
Arquiteto só planeja e faz a revisão final (não programa); revisão do meio da etapa com o G-QA; conversa nova por etapa
(`new-chat` com o bot parado); cartão do jogo (`docs/CARTAO-DO-JOGO.md`) como leitura padrão; documentos grandes só na etapa
que precisa; ordens completas do G-Gerente (trecho da etapa, arquivos, critério de pronto); menos mensagens; resultados
curtos (`npm run smoke` nas tarefas pequenas); correções pequenas da mesma área num lote.

## Depois do pacote de economia

### O que mudou
- `npm run checar` roda test, build, `git diff --check` e smoke em uma linha de resultado.
- `docs/MAPA-DO-CODIGO.md` gerado por `npm run mapa`: os bots leem o mapa antes de abrir arquivos.
- Gancho `pre-push` (`.githooks/pre-push`) roda `npm run checar` no push. Clone novo: `npm run hooks`.
- Atualizador do launcher avisa em português.
- `rg` (ripgrep) instalado para buscas.
- Esforço do Arquiteto = médio.
- Conversa nova de todos os bots a cada passo.
- Marco = uma tarefa por passo.

### Meta
- Marco A custou ~US$ 14 (G-Back ~US$ 5,20; Arquiteto ~US$ 4,10).
- O próximo marco deve custar menos; comparar por bot.

### Como medir
Na pasta do time `C:\Users\KykSolana\OneDrive\Documentos\OpenBot-Equipes\Aventuras-de-G`, rode:

```
node custo.mjs --desde <data ISO>
```

Preencha a tabela no fim do marco:

| Bot | Custo | Turnos | Obs |
|---|---|---|---|
| | | | |

## Pacote de velocidade (26/11/2026, noite)

Diagnóstico das etapas 2.2, 2.4 e 2.4b (17h–19h30): o G-QA gastou 52 min contra 58 min dos devs; na 2.4b o jogo abriu ~10 vezes
(o QA escrevia scripts próprios, ligava servidores à mão e repetia o teste completo); cada etapa ia 3 vezes ao GitHub (Back, Front
e um commit só para o hash), e o carimbo do `checar` nunca funcionava no Windows (`HEAD^{tree}` perdia o `^`), então todo push
refazia ~2 min de teste.

O que mudou:
- `npm run entregar`: um envio ao GitHub por etapa, pelo G-QA, no fim (teste completo uma vez). Devs só fazem commit local.
- `npm run revisar`: revisão do QA num comando (diff, alerta de GameScene/UIScene, testes sem repetir, roteiro com o jogo aberto uma vez).
- Carimbo corrigido; commit só de `.md` depois do carimbo não refaz o teste.
- Revisão do QA uma vez por etapa (Back e Front juntos); smoke só na entrega.

Medir: tempo de parede da próxima etapa (do PRONTO do Orquestrador ao ENTREGUE) e `node custo.mjs --desde <data>`.

## Diagnóstico e pacote "pronto = o usuário vê" (26/11/2026, ~20h30)

Medido no banco: dia 26 inteiro = US$ 46. Depois do pacote de velocidade, L.1 = US$ 2,28 em 13 min e L.1b = US$ 0,99 em 15 min.
Sobras: retrabalho (L.1 → L.1b, andar 3x, tela 3x), Arquiteto em etapa média (40% da L.1), Orquestrador em Opus repassando avisos
(US$ 9,52, 119 de 124 turnos com menos de 1 min; metade acordado por "Status: partial" do Gerente), instruções contraditórias.

O que mudou:
- Orquestrador em **Haiku** (teste) com formulário fixo; campo obrigatório "como o usuário vai conferir". Teste de 26/11: entendeu
  o pedido, achou a dependência da etapa 2.5, recusou inchar o GameScene, não mandou nada sem "sim"; US$ 0,001–0,005 por resposta
  (no Sonnet eram ~US$ 0,03). Voltar para Sonnet se um retrabalho vier de pedido mal entendido.
- Gerente confere a ordem (`ORDEM INCOMPLETA`) e não manda aviso de andamento (`AGUARDANDO`; o Orquestrador responde só `ok`).
- Arquiteto só em marco novo e bug que voltou 2x.
- `npm run entregar` atualiza a cópia instalada no PC sem abrir o jogo (`instalar-rapido --sem-abrir`); `--sem-instalar` pula.
- Instruções dos 6 bots reescritas sem os "pacotes" empilhados; cartão enxuto (Estado em até 3 linhas por etapa).

Medir na próxima etapa: tempo do "sim" ao PRONTO, custo (`node custo.mjs --desde <data>`) e se houve retrabalho.

## Pacote "trabalho em paralelo" (26/11/2026, ~21h)

Diagnóstico do tempo (banco do OpenBot, 26/11 10h–19h30, 540 min de bot): smoke ~78 min (G-Back rodando 3–5 vezes seguidas para
ver se falhava de novo; uma vez travou 17 min sem limite), checar completo + push/pull ~60 min, QA preso 30 min tentando conferir
na tela real, 12 min de `sleep`, retrabalho por hash anotado errado, e tudo em fila (Front esperando o Back; o QA reabrindo o jogo
para o mesmo roteiro que o dev já tinha rodado).

O que mudou:
- **Áreas paralelas:** `npm run area -- back|front` = cópia própria de cada dev (worktree em `%USERPROFILE%\GameA3-areas`, fora do
  OneDrive, `node_modules` por atalho, porta e cache do Vite próprios). Back e Front ao mesmo tempo, com arquivos separados e um
  CONTRATO; `npm run revisar`/`entregar` juntam com merge. Conflito = nada muda, o dono da área resolve. O QA escreve o roteiro em paralelo.
- **Smoke:** limite de 180 s (fecha tudo e sai) e 2ª tentativa automática no `checar` (instabilidade anotada em `.git/smoke-instavel.log`).
- **Checar em paralelo:** completo ~100 s → **66 s** (smoke ao mesmo tempo que test/build/arte); rápido ~15 s → ~10 s, e **1 s** se o código já passou.
- **Carimbos compartilhados** (rápido, completo e roteiros) entre todas as áreas: o QA não repete o que o dev testou no mesmo código
  (2ª revisão no teste: 4 s).
- **Roteiros com commit** em `scripts/roteiros/<etapa>-<area>.mjs`; o `revisar` acha e roda todos de uma vez, com o jogo aberto uma vez.
- `npm run testar -- ... --tamanho 1920x1080`: conferência de tamanho de tela por captura (nunca na tela real).
- `npm run entregar -- --etapa X.Y` marca `[x]` com o hash e regera o mapa do código sozinho (ninguém escreve hash à mão).

Meta: etapa nos dois lados de ~35–45 min para ~15–20 min. Medir na próxima etapa: tempo do "sim" ao PRONTO e `node custo.mjs --desde <data>`.
