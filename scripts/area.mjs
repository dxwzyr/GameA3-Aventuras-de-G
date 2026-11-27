// Área de trabalho própria de um dev, para programar AO MESMO TEMPO que os outros sem atrapalhar ninguém.
// Uso (de qualquer pasta do jogo):
//   npm run area -- back                → cria ou prepara a área do G-Back e mostra a pasta onde trabalhar
//   npm run area -- front --puxar back  → traz para a área do Front o que o Back já tem em commit (ex.: o "contrato")
//   npm run area -- --lista             → situação de todas as áreas (commits ainda não juntados, mudança sem commit)
//   npm run area -- --github            → (G-Gerente, no começo da etapa) traz ao main local o que chegou ao GitHub por fora
// Detalhes em scripts/areas.mjs. Quem junta tudo é o G-QA, com `npm run revisar` (e o `npm run entregar` no fim).
import { atualizarDoGithub, listarAreas, prepararArea, PASTA_AREAS } from './areas.mjs';

const args = process.argv.slice(2);
if (args.includes('--github')) {
  try { console.log(atualizarDoGithub()); } catch (e) { console.error(`FALHOU: ${e.message}`); process.exit(1); }
  process.exit(0);
}
if (args.includes('--lista') || !args.length) {
  const areas = listarAreas();
  if (!areas.length) console.log(`nenhuma área ainda (pasta: ${PASTA_AREAS}). Crie com: npm run area -- <nome>`);
  for (const a of areas) {
    const estado = [a.novos ? `${a.novos} commit(s) a juntar` : 'nada a juntar', a.sujos && 'MUDANÇA SEM COMMIT', a.soltos && 'ARQUIVO NOVO FORA DO GIT', !a.existe && 'pasta apagada']
      .filter(Boolean).join(' · ');
    console.log(`${a.nome.padEnd(10)} ${estado}  (${a.pasta})`);
  }
  process.exit(0);
}
const iPuxar = args.indexOf('--puxar');
const nome = args.find((a, i) => !a.startsWith('--') && !(iPuxar >= 0 && i === iPuxar + 1));
try {
  console.log(prepararArea(nome, { puxar: iPuxar >= 0 ? args[iPuxar + 1] : undefined }));
} catch (e) {
  console.error(`FALHOU: ${e.message}`);
  process.exit(1);
}
