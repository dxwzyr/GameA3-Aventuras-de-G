// Revisão do G-QA num comando só: o que mudou, testes sem repetir o que já passou e o roteiro no jogo (abre UMA vez).
// Uso: npm run revisar -- [.roteiros/<tarefa>.mjs] [--desde <hash>]
//   - base padrão = origin/main (tudo o que a etapa fez e ainda não foi entregue);
//   - testes: se o carimbo cobre o HEAD, não roda nada; senão `checar --rapido` (~20 s). O completo fica para o `entregar`;
//   - roteiro (opcional): `npm run testar` com a lista inteira do que conferir no jogo.
// O QA não escreve script próprio, não liga servidor e não usa mouse/teclado de verdade: tudo passa por aqui.
import { spawnSync } from 'node:child_process';

const sh = (cmd) => {
  const r = spawnSync(cmd, { shell: true, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return { ok: r.status === 0, saida: `${r.stdout ?? ''}${r.stderr ?? ''}`.trim() };
};
const args = process.argv.slice(2);
const iDesde = args.indexOf('--desde');
const base = iDesde >= 0 ? args[iDesde + 1] : 'origin/main';
const roteiro = args.find((a, i) => !a.startsWith('--') && (iDesde < 0 || i !== iDesde + 1));
const problemas = [];

console.log(`== commits (${base}..HEAD)`);
console.log(sh(`git log --oneline ${base}..HEAD`).saida || '(nenhum commit novo)');

console.log('== arquivos');
const numstat = sh(`git diff --numstat ${base} HEAD`).saida;
for (const l of numstat.split(/\r?\n/).filter(Boolean)) {
  const [mais, menos, arq] = l.split('\t');
  console.log(mais === '-' ? `(binário) ${arq}` : `+${mais} -${menos} ${arq}`);
}
const sujos = sh('git status --porcelain --untracked-files=no').saida;
if (sujos) problemas.push(`arquivos alterados sem commit: ${sujos.replace(/\s+/g, ' ')}`);

for (const arq of ['src/scenes/GameScene.ts', 'src/scenes/UIScene.ts']) {
  const linhas = (ref) => { const r = sh(`git show ${ref}:${arq}`); return r.ok ? r.saida.split('\n').length : 0; };
  const antes = linhas(base);
  const depois = linhas('HEAD');
  if (depois > antes) problemas.push(`${arq} cresceu ${antes} -> ${depois} linhas (regra: não cresce)`);
}

console.log('== testes');
if (sh('node scripts/checar.mjs --ja-testado').ok) console.log('já testado (carimbo do checar completo): não repeti');
else {
  const r = sh('node scripts/checar.mjs --rapido');
  console.log(r.saida.split(/\r?\n/).slice(-12).join('\n'));
  if (!r.ok) problemas.push('checar --rapido falhou');
}

if (roteiro) {
  console.log(`== roteiro no jogo (${roteiro})`);
  const r = sh(`node scripts/testar-jogo.mjs "${roteiro}"`);
  console.log(r.saida.split(/\r?\n/).filter((l) => /^[✓✗!]|capturas|TESTE/.test(l)).join('\n'));
  if (!r.ok) problemas.push('roteiro no jogo falhou');
}

console.log(problemas.length ? `REVISAO COM PROBLEMAS:\n- ${problemas.join('\n- ')}` : 'REVISAO OK (agora confira o critério de pronto da ordem)');
process.exit(problemas.length ? 1 : 0);
