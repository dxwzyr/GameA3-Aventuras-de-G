// Entrega da ETAPA INTEIRA ao GitHub, uma vez só, no fim (depois da revisão do G-QA).
// Os devs só fazem commit local (todos trabalham na mesma pasta); quem envia é este comando.
// Uso: npm run entregar
//   1. recusa se há arquivo do Git alterado sem commit;
//   2. roda o `checar` completo só se o carimbo não cobre o HEAD (mudança só em .md depois do carimbo não conta);
//   3. se o GitHub andou, puxa (rebase dos commits locais ainda não enviados) e testa de novo se o código mudou;
//   4. envia e confere que o remoto recebeu. Saída curta: ENTREGUE ou FALHOU.
import { spawnSync } from 'node:child_process';

const sh = (cmd, herdar = false) => {
  const r = spawnSync(cmd, { shell: true, encoding: 'utf8', stdio: herdar ? 'inherit' : 'pipe', maxBuffer: 64 * 1024 * 1024 });
  return { ok: r.status === 0, saida: `${r.stdout ?? ''}${r.stderr ?? ''}`.trim() };
};
const falhar = (msg) => { console.error(`FALHOU: ${msg}`); process.exit(1); };
const jaTestado = () => sh('node scripts/checar.mjs --ja-testado').ok;
const checar = () => {
  console.log('rodando o checar completo (uma vez, ~2 min)...');
  if (!sh('node scripts/checar.mjs', true).ok) falhar('checar completo não passou (veja acima); corrija, faça commit e rode de novo');
};

const sujos = sh('git status --porcelain --untracked-files=no').saida;
if (sujos) falhar(`há arquivos alterados sem commit:\n${sujos}\nFaça o commit (ou devolva ao dono) antes de entregar.`);
const esquecidos = sh('git ls-files --others --exclude-standard -- src public scripts server electron index.html').saida;
if (esquecidos) falhar(`arquivo novo de código fora do commit (o jogo enviado ficaria sem ele):\n${esquecidos}\nFaça o commit ou apague antes de entregar.`);

if (!sh('git fetch -q origin main').ok) falhar('sem acesso ao GitHub (git fetch). Os commits continuam no PC.');
const pendentes = () => sh('git log --oneline origin/main..HEAD').saida;
if (!pendentes()) { console.log('nada a entregar: o GitHub já tem tudo (HEAD = origin/main)'); process.exit(0); }

if (!jaTestado()) checar();

if (Number(sh('git rev-list --count HEAD..origin/main').saida) > 0) {
  console.log('o GitHub tem commits novos: juntando com os locais...');
  if (!sh('git pull -q --rebase origin main').ok) {
    sh('git rebase --abort');
    falhar('conflito ao juntar com o GitHub; nada foi enviado. Peça ao G-Gerente para resolver.');
  }
  if (!jaTestado()) checar();
}

const lista = pendentes();
const envio = sh('git push -q origin HEAD:main');
if (!envio.ok) falhar(`push recusado:\n${envio.saida.split(/\r?\n/).slice(-8).join('\n')}`);
sh('git fetch -q origin main');
const head = sh('git rev-parse --short HEAD').saida;
if (sh('git rev-parse --short origin/main').saida !== head) falhar('o push terminou, mas origin/main não é o HEAD; confira com git log origin/main -1');
const n = lista.split(/\r?\n/).filter(Boolean).length;
console.log(`ENTREGUE: ${n} commit(s) no GitHub, último ${head}\n${lista}`);

// O usuário confere no jogo INSTALADO: atualiza a cópia do PC agora, sem abrir o jogo.
// Falha aqui não desfaz a entrega (o GitHub já tem tudo): só avisa.
if (process.argv.includes('--sem-instalar')) process.exit(0);
console.log('atualizando a cópia instalada no PC (sem abrir o jogo)...');
const inst = sh('node scripts/instalar-rapido.mjs --sem-abrir');
const ultima = inst.saida.split(/\r?\n/).filter(Boolean);
if (inst.ok) console.log(`INSTALADO: ${ultima.at(-1) ?? 'ok'}`);
else console.log(`AVISO: cópia instalada NÃO atualizada (rode Instalar-Rapido.cmd /auto):\n${ultima.filter((l) => l.includes('[ERRO]')).join('\n') || ultima.slice(-3).join('\n')}`);
