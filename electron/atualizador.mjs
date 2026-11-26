// Roda dentro de um utilityProcess (nunca no processo principal: a janela não pode travar).
// Entrada: env AVENTURAS_ROOT. Mensagens para o main (process.parentPort):
//   { tipo: 'fase', fase: 'atualizando' }  e  { tipo: 'fim', resultado }  (resultado = retorno de atualizarRepo + reiniciar/erroBuild)
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.env.AVENTURAS_ROOT;
const porta = process.parentPort;
const enviar = (msg) => porta.postMessage(msg);

function git(args) {
  const r = spawnSync('git', args, { cwd: root, encoding: 'utf8', windowsHide: true });
  return r.status === 0 ? (r.stdout ?? '').trim() : '';
}

try {
  const { atualizarRepo } = await import(pathToFileURL(join(root, 'scripts', 'atualizar-repo.mjs')).href);
  const antes = git(['rev-parse', 'HEAD']);
  const resultado = atualizarRepo(root, { aoFase: (fase) => enviar({ tipo: 'fase', fase }) });

  if (resultado.estado === 'atualizado') {
    const depois = git(['rev-parse', 'HEAD']);
    const mudou = antes && depois ? git(['diff', '--name-only', antes, depois]).split(/\r?\n/).filter(Boolean) : [];
    if (mudou.some((a) => a === 'package-lock.json' || a.startsWith('electron/'))) {
      // Dependências ou o próprio launcher mudaram: o abrir-launcher refaz tudo e reabre.
      resultado.reiniciar = true;
    } else {
      try {
        const { build } = await import('vite');
        await build({ root, logLevel: 'silent' });
        if (depois) writeFileSync(join(root, 'dist', '.build-hash'), depois);
      } catch {
        resultado.erroBuild = true;
      }
    }
  }
  enviar({ tipo: 'fim', resultado });
} catch (erro) {
  enviar({ tipo: 'fim', resultado: { estado: 'erro', mensagem: String(erro?.message ?? erro) } });
}
