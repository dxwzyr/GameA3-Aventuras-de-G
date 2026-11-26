// Teste por roteiro: abre o jogo UMA vez e roda TODOS os passos de um roteiro, depois fecha.
// Uso: npm run testar -- <roteiro.mjs> [--sem-dev]
// Roteiro = módulo que exporta uma função async que recebe `j`:
//   export default async (j) => {
//     await j.passo('vai à Cripta', () => j.irPara('ruinas', 555));
//     await j.passo('chefe vivo', async () => j.checar(await j.page.evaluate(() => window.__devArena.estado().chefeVivo)));
//     await j.foto('cripta');
//   };
// `j` tem: page, passo(nome, fn), checar(cond, msg), foto(nome), irPara(mapa, x), salaDoChefe(), clicar(x, y),
//          ate(fn, arg, ms), esperar(ms). Um passo que falha é anotado e os seguintes continuam.
// Roteiros descartáveis: .roteiros/ (ignorada pelo Git). Roteiros que valem guardar: scripts/roteiros/.
// Saída curta: uma linha por passo (✓/✗), erros de página/console, pasta das capturas. Exit 1 se algo falhou.
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { abrirJogo, ate, clicar, irPara, salaDoChefe } from './jogo-teste.mjs';

const arquivo = process.argv.slice(2).find((a) => !a.startsWith('--'));
if (!arquivo) {
  console.error('uso: npm run testar -- <roteiro.mjs> [--sem-dev]');
  process.exit(2);
}
const roteiro = (await import(pathToFileURL(resolve(arquivo)).href)).default;
if (typeof roteiro !== 'function') {
  console.error(`${arquivo} precisa de "export default async (j) => { ... }"`);
  process.exit(2);
}

const resultados = [];
let jogo;
try {
  jogo = await abrirJogo({ modoDev: !process.argv.includes('--sem-dev') });
  const { page } = jogo;
  const j = {
    page,
    clicar: (x, y) => clicar(page, x, y),
    ate: (fn, arg, ms) => ate(page, fn, arg, ms),
    irPara: (mapa, x) => irPara(page, mapa, x),
    salaDoChefe: () => salaDoChefe(page),
    esperar: (ms) => page.waitForTimeout(ms),
    foto: (nome) => jogo.foto(nome),
    checar(cond, msg = 'condição falsa') { if (!cond) throw new Error(msg); },
    async passo(nome, fn) {
      const t0 = Date.now();
      try { await fn(); resultados.push({ nome, ok: true, ms: Date.now() - t0 }); }
      catch (e) {
        resultados.push({ nome, ok: false, ms: Date.now() - t0, erro: e.message.split('\n')[0] });
        await jogo.foto(`falha-${resultados.length}`).catch(() => {});
      }
    },
  };
  await roteiro(j);
} catch (e) {
  resultados.push({ nome: 'abrir/rodar o roteiro', ok: false, erro: e.message.split('\n')[0] });
} finally {
  if (jogo) await jogo.fechar();
}

for (const r of resultados) console.log(`${r.ok ? '✓' : '✗'} ${r.nome}${r.ok ? '' : ` — ${r.erro}`}`);
const erros = jogo?.erros ?? [];
for (const e of erros.slice(0, 10)) console.log(`! ${e}`);
if (jogo) console.log(`capturas: ${jogo.shotDir}`);
const falhas = resultados.filter((r) => !r.ok).length;
console.log(falhas || erros.length ? `TESTE FALHOU: ${falhas} passo(s), ${erros.length} erro(s) de página` : `TESTE OK: ${resultados.length} passo(s)`);
process.exit(falhas || erros.length ? 1 : 0);
