// Roda dentro de um utilityProcess (nunca no processo principal: a janela não pode travar).
// Entrada: env AVENTURAS_ROOT. Mensagens para o main (process.parentPort):
//   { tipo: 'fase', fase: 'atualizando' }  e  { tipo: 'fim', resultado }  (resultado = retorno de atualizarRepo + reiniciar/erroBuild)
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.env.AVENTURAS_ROOT;
const porta = process.parentPort;
const enviar = (msg) => porta.postMessage(msg);

function git(args, cwd = root) {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8', windowsHide: true });
  return r.status === 0 ? (r.stdout ?? '').trim() : '';
}

// Cópia instalada (resourcespp, sem Git): a atualização acontece no repositório indicado em `.aventuras-repo`
// (gravado pelo instalar-rapido) e o instalar-rapido reinstala a cópia; depois ele reabre o launcher.
async function atualizarInstalado() {
  const arquivo = join(root, '.aventuras-repo');
  const repo = existsSync(arquivo) ? readFileSync(arquivo, 'utf8').trim() : '';
  if (!repo || !existsSync(join(repo, 'scripts', 'instalar-rapido.mjs'))) return { estado: 'semgit' };
  const { atualizarRepo } = await import(pathToFileURL(join(root, 'scripts', 'atualizar-repo.mjs')).href);
  const resultado = atualizarRepo(repo, { aoFase: (fase) => enviar({ tipo: 'fase', fase }) });
  const head = git(['rev-parse', 'HEAD'], repo);
  const versaoInstalada = existsSync(join(root, '.aventuras-versao')) ? readFileSync(join(root, '.aventuras-versao'), 'utf8').trim() : '';
  const pendente = resultado.estado === 'atualizado' || (resultado.estado === 'atual' && head && versaoInstalada !== head);
  if (pendente) {
    enviar({ tipo: 'fase', fase: 'atualizando' });
    spawn('node', [join(repo, 'scripts', 'instalar-rapido.mjs')], { cwd: repo, detached: true, stdio: 'ignore', windowsHide: true }).unref();
    return { ...resultado, estado: 'atualizado', reiniciar: true };
  }
  return resultado;
}

try {
  if (process.env.AVENTURAS_INSTALADO) {
    enviar({ tipo: 'fim', resultado: await atualizarInstalado() });
    process.exit(0);
  }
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
