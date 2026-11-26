// Checagem do jogo, parando no primeiro erro. Sucesso: uma linha. Falha: só as linhas do erro (máx. 30) e exit 1.
//   npm run checar                → completo: test + build + git diff --check + arte + smoke (~3 min). Grava o carimbo.
//   npm run checar -- --rapido    → test + tsc + git diff --check (~15 s), para o vai-e-vem durante a tarefa.
//   npm run checar -- --ja-testado → exit 0 se o commit atual (HEAD) já passou no completo; não roda nada.
// Carimbo: .git/checar-ok guarda a "foto" (tree) dos arquivos que passaram no completo. O gancho pre-push e o G-QA
// usam o carimbo para não repetir os mesmos 3 minutos no mesmo código.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const rodar = (cmd, env) => {
  const r = spawnSync(cmd, { shell: true, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, env: env ? { ...process.env, ...env } : process.env });
  return { ok: r.status === 0, saida: `${r.stdout ?? ''}\n${r.stderr ?? ''}` };
};
const limpar = (t) => t.replace(/\x1b\[[0-9;]*m/g, '');
const falhar = (etapa, saida) => {
  const linhas = limpar(saida).split(/\r?\n/).map((l) => l.trimEnd()).filter((l) => l.trim());
  const erros = linhas.filter((l) => /error|fail|✗|×|FAIL|AssertionError|expected|trailing|whitespace|SMOKE/i.test(l));
  const mostrar = (erros.length ? erros : linhas.slice(-30)).slice(0, 30);
  console.error(`FALHOU em ${etapa}:\n${mostrar.join('\n')}`);
  process.exit(1);
};

const gitDir = rodar('git rev-parse --git-dir').saida.trim().split(/\r?\n/)[0];
const CARIMBO = join(gitDir, 'checar-ok');
const treeHead = () => rodar('git rev-parse HEAD^{tree}').saida.trim().split(/\r?\n/)[0];
/** tree dos arquivos como estão na pasta (inclui novos não ignorados), sem mexer no índice real */
function treeDaPasta() {
  const idx = join(gitDir, 'checar-index');
  const env = { GIT_INDEX_FILE: idx };
  rodar('git read-tree HEAD', env);
  rodar('git add -A', env);
  const t = rodar('git write-tree', env).saida.trim().split(/\r?\n/)[0];
  rmSync(idx, { force: true });
  return t;
}
const carimbado = () => existsSync(CARIMBO) ? readFileSync(CARIMBO, 'utf8').trim() : '';

if (process.argv.includes('--ja-testado')) {
  const ok = carimbado() === treeHead();
  console.log(ok ? 'ja testado: este commit passou no checar completo' : 'NAO testado: rode npm run checar');
  process.exit(ok ? 0 : 1);
}

const rapido = process.argv.includes('--rapido');
const arvoreAntes = rapido ? '' : treeDaPasta();

const t = rodar('npm test');
if (!t.ok) falhar('test', t.saida);
const m = limpar(t.saida).match(/Tests\s+(\d+) passed(?:\s+\|\s+\d+ \w+)*\s+\((\d+)\)/);
const testes = m ? `${m[1]}/${m[2]}` : 'ok';

if (rapido) {
  const ts = rodar('npx tsc --noEmit');
  if (!ts.ok) falhar('tsc', ts.saida);
  const d = rodar('git diff --check');
  if (!d.ok) falhar('git diff --check', d.saida);
  console.log(`ok (rapido) · test ${testes} · tsc ok · diff ok  — antes do push rode o completo: npm run checar`);
  process.exit(0);
}

const b = rodar('npm run build');
if (!b.ok) falhar('build', b.saida);

const d = rodar('git diff --check');
if (!d.ok) falhar('git diff --check', d.saida);

const a = rodar('npm run arte:alarme --silent');
if (!a.ok) falhar('arte:alarme (quadros ruins)', a.saida);

const bl = rodar('npm run arte:baseline --silent');
if (!bl.ok) falhar('baseline do arte:diff', bl.saida);

const av = rodar('npm run andar:visual --silent');
if (!av.ok) falhar('andar visual (quadros do herói)', av.saida);

const s = rodar('npm run smoke');
if (!s.ok || !/SMOKE OK/.test(s.saida)) falhar('smoke', s.saida);

// Só carimba se os arquivos não mudaram durante a checagem (outro bot mexendo ao mesmo tempo).
if (treeDaPasta() === arvoreAntes) writeFileSync(CARIMBO, arvoreAntes + '\n');
console.log(`ok · test ${testes} · build ok · alarme ok · baseline ok · smoke ok · carimbo gravado`);
