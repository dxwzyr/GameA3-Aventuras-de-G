import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  appendFileSync, closeSync, existsSync, mkdirSync, mkdtempSync, openSync,
  readdirSync, readFileSync, renameSync, rmSync, writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { atualizarRepo } from './atualizar-repo.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const logDir = mkdtempSync(join(tmpdir(), 'aventuras-atualizacao-'));
const logPath = join(logDir, 'instalacao.log');
const log = openSync(logPath, 'a');
const execPath = process.execPath;
// --sem-abrir: atualiza a cópia instalada e não abre o jogo (usado pelo `npm run entregar` no fim da etapa).
const semAbrir = process.argv.includes('--sem-abrir');
// --local (Instalar-Rapido.cmd /local): instala o commit desta pasta mesmo que ainda não esteja no GitHub.
const usarPacote = process.argv.includes('--pacote');
const instalarLocal = process.argv.includes('--local');

function run(command, args, accepted = [0], env = process.env) {
  appendFileSync(log, `\n> ${[command, ...args].join(' ')}\n`);
  const result = spawnSync(command, args, {
    cwd: root, stdio: ['ignore', log, log], windowsHide: true, env
  });
  if (result.error || !accepted.includes(result.status)) {
    throw new Error(`Falha em ${command} (código ${result.status ?? 'indisponível'}).`, { cause: result.error });
  }
}

function gitValue(args, accepted = [0]) {
  appendFileSync(log, `\n> git ${args.join(' ')}\n`);
  const result = spawnSync('git', args, {
    cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', log], windowsHide: true
  });
  appendFileSync(log, result.stdout ?? '');
  if (result.error || !accepted.includes(result.status)) {
    throw new Error('O Git não pôde consultar a revisão.', { cause: result.error });
  }
  return result.status === 0 ? result.stdout.trim() : null;
}

function readStamp(path) {
  return existsSync(path) ? readFileSync(path, 'utf8').trim() : '';
}

function prepareDependencies() {
  const dir = join(root, 'node_modules');
  const stamp = join(dir, '.aventuras-launcher-lock');
  const lockHash = () => createHash('sha256').update(readFileSync(join(root, 'package-lock.json')))
    .update(process.version).digest('hex');
  const hash = lockHash();
  const npm = 'npm ci --prefer-offline --no-audit --no-fund';
  if (readStamp(stamp) !== hash || !existsSync(join(dir, 'vite', 'bin', 'vite.js')) ||
      !existsSync(join(dir, 'electron-builder', 'cli.js'))) {
    const npmLogs = join(logDir, 'npm');
    try {
      run(process.env.ComSpec || 'cmd.exe', ['/d', '/c', npm], [0],
        { ...process.env, npm_config_logs_dir: npmLogs });
    } catch (error) {
      if (existsSync(npmLogs)) {
        for (const name of readdirSync(npmLogs)) {
          if (name.endsWith('.log')) appendFileSync(log, readFileSync(join(npmLogs, name)));
        }
      }
      throw error;
    }
    if (lockHash() !== hash) {
      throw new Error('O npm alterou package-lock.json. Confira o diff antes de executar a atualização novamente.');
    }
    writeFileSync(stamp, hash);
  }
}

function replaceDist(appDir, executable) {
  const dist = join(appDir, 'dist');
  const backup = join(appDir, 'dist.anterior');
  if (!existsSync(dist) && existsSync(backup)) renameSync(backup, dist);
  const staging = mkdtempSync(join(appDir, 'dist.novo-'));
  try {
    run('robocopy.exe', [join(root, 'dist'), staging, '/E', '/R:1', '/W:1', '/MT:8'],
      [0, 1, 2, 3, 4, 5, 6, 7]);
    if (!existsSync(join(staging, 'index.html'))) throw new Error('A cópia do jogo não contém index.html.');
    closeGame(executable);
    rmSync(backup, { recursive: true, force: true });
    if (existsSync(dist)) renameSync(dist, backup);
    try {
      renameSync(staging, dist);
    } catch (error) {
      if (existsSync(backup)) renameSync(backup, dist);
      throw error;
    }
    rmSync(backup, { recursive: true, force: true });
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}

function closeGame(executable) {
  // Fecha a janela normalmente para o jogo gravar o progresso antes da troca.
  const command = [
    "$ErrorActionPreference = 'Stop';",
    "Get-Process -Name 'Aventuras de G' -ErrorAction SilentlyContinue |",
    'Where-Object { $_.Path -eq $env:AVENTURAS_EXE -and $_.MainWindowHandle -ne 0 } |',
    'ForEach-Object {',
    '  if (-not $_.CloseMainWindow() -or -not $_.WaitForExit(15000)) {',
    "    throw 'Feche Aventuras de G antes de atualizar.'",
    '  }',
    '};',
    // Sem o jogo aberto, o Get-Process vazio deixa $? falso e o PowerShell 5.1 sairia com código 1.
    'exit 0'
  ].join(' ');
  run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', command], [0],
    { ...process.env, AVENTURAS_EXE: executable });
}

function installDesktop() {
  const release = join(root, 'release');
  mkdirSync(release, { recursive: true });
  const output = mkdtempSync(join(release, 'atualizacao-'));
  const filename = 'Instalador-Aventuras-de-G.exe';
  try {
    run(execPath, [join(root, 'node_modules', 'electron-builder', 'cli.js'), '--win', 'nsis', '--publish', 'never',
      `-c.directories.output=${output}`, `-c.artifactName=${filename}`,
      '-c.compression=store', '-c.nsis.differentialPackage=false']);
    // O NSIS fecha a instância instalada e aguarda antes de substituir os arquivos.
    run(join(output, filename), ['/S']);
  } finally {
    rmSync(output, { recursive: true, force: true });
  }
}

async function launch(executable) {
  if (semAbrir) return;
  // Pelo explorer.exe o jogo abre "solto", como num clique no atalho: nenhum comando que chamou
  // o instalador (bots, Start-Process -Wait, PowerShell) fica preso esperando o jogo fechar.
  const viaExplorer = process.platform === 'win32';
  const child = spawn(viaExplorer ? 'explorer.exe' : executable, viaExplorer ? [executable] : [],
    { detached: true, stdio: 'ignore', windowsHide: true });
  await new Promise((resolve, reject) => {
    child.once('spawn', resolve);
    child.once('error', reject);
  });
  child.unref();
}

async function update(installDir) {
  console.log('[1/4] GitHub');
  let atualizacao = usarPacote
    ? { estado: 'atual', mensagem: 'Instalando a versão verificada do pacote.' }
    : atualizarRepo(root);
  // --local: commit desta pasta ainda fora do GitHub (ou main divergente) = instala o código daqui como está.
  if (instalarLocal && atualizacao.estado === 'adiado' && atualizacao.hash) {
    atualizacao = { estado: 'atual', mensagem: `Instalando a versão local ${atualizacao.hash} (ainda não está no GitHub).` };
  }
  console.log(atualizacao.mensagem);
  appendFileSync(log, `
${atualizacao.estado}: ${atualizacao.mensagem}
`);
  const head = gitValue(['rev-parse', 'HEAD']);
  const executable = join(installDir, 'Aventuras de G.exe');
  // Sem atualizar (sujo, offline, divergente): abre a versão já instalada em vez de falhar.
  if (atualizacao.estado !== 'atualizado' && atualizacao.estado !== 'atual' && existsSync(executable)) {
    if (semAbrir) throw new Error(`cópia instalada não atualizada: ${atualizacao.mensagem}`);
    await launch(executable);
    console.log(`[AVISO] NAO instalei a versao nova (${atualizacao.estado}); abri a versao que ja estava instalada.` +
      (atualizacao.estado === 'adiado' ? ' Para instalar o codigo desta pasta: Instalar-Rapido.cmd /auto /local' : ''));
    return;
  }
  if (atualizacao.estado !== 'atualizado' && atualizacao.estado !== 'atual') {
    throw new Error(`${atualizacao.mensagem} E ainda não há versão instalada para abrir.`);
  }

  const appDir = join(installDir, 'resources', 'app');
  const stamp = join(appDir, '.aventuras-versao');
  const installed = readStamp(stamp);
  // Cópia sem o launcher (instalação antiga) precisa de instalação completa.
  const temLauncher = existsSync(join(appDir, 'electron', 'launcher', 'index.html')) &&
    existsSync(join(appDir, 'electron', 'preload-launcher.cjs')) && existsSync(join(appDir, 'electron', 'atualizador.mjs')) &&
    existsSync(join(appDir, 'scripts', 'launcher-estado.mjs')) && existsSync(join(appDir, 'scripts', 'atualizar-repo.mjs'));
  const desktopExists = temLauncher && existsSync(executable) && existsSync(join(appDir, 'electron', 'main.cjs')) &&
    !existsSync(join(installDir, 'resources', 'app.asar'));
  const webExists = existsSync(join(appDir, 'dist', 'index.html'));
  if (desktopExists && webExists && installed === head) {
    writeFileSync(join(appDir, '.aventuras-repo'), resolve(root));
    await launch(executable);
    console.log(`[OK] versao ${head.slice(0, 8)}`);
    return;
  }

  const knownBase = /^[0-9a-f]{40}$/.test(installed) &&
    gitValue(['rev-parse', '--verify', '--quiet', `${installed}^{commit}`], [0, 1]);
  const rebuild = !desktopExists || !knownBase ||
    Boolean(gitValue(['diff', '--name-only', installed, 'HEAD', '--',
      'package.json', 'package-lock.json', 'electron/', 'scripts/launcher-estado.mjs', 'scripts/atualizar-repo.mjs']));

  console.log('[2/4] Dependencias');
  prepareDependencies();

  console.log('[3/4] Vite');
  run(execPath, [join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'build',
    '--config', 'scripts/vite-rapido.config.mjs']);

  if (rebuild) {
    console.log('[4/4] Instalador');
    installDesktop();
  } else {
    console.log('[4/4] Copiando jogo');
    replaceDist(appDir, executable);
  }

  if (!existsSync(executable) || !existsSync(join(appDir, 'electron', 'main.cjs')) ||
      !existsSync(join(appDir, 'dist', 'index.html')) || existsSync(join(installDir, 'resources', 'app.asar'))) {
    throw new Error(`A instalação não está completa em ${installDir}.`);
  }
  // O atualizador da cópia instalada (sem Git) atualiza por este repositório.
  writeFileSync(join(appDir, '.aventuras-repo'), resolve(root));
  const newStamp = `${stamp}.novo`;
  writeFileSync(newStamp, head);
  renameSync(newStamp, stamp);
  await launch(executable);
  console.log(`[OK] versao ${head.slice(0, 8)}`);
}

let failed = false;
try {
  const [major, minor] = process.versions.node.split('.').map(Number);
  if ((major !== 22 || minor < 12) && major < 24) throw new Error('Instale o Node.js 22.12+ ou 24+.');
  if (!process.env.LOCALAPPDATA) throw new Error('Execute o atualizador no Windows.');
  const programs = join(process.env.LOCALAPPDATA, 'Programs');
  mkdirSync(programs, { recursive: true });
  const lockPath = join(programs, '.aventuras-atualizando');
  let lock;
  try {
    lock = openSync(lockPath, 'wx');
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    throw new Error(`Outra atualização está em andamento. Se foi interrompida, remova ${lockPath} após fechar o atualizador.`);
  }
  try {
    await update(join(programs, 'aventuras-de-g'));
  } finally {
    closeSync(lock);
    rmSync(lockPath);
  }
} catch (error) {
  failed = true;
  appendFileSync(log, `\n${error.stack}\n`);
  console.error(`[ERRO] ${error.message}\n${readFileSync(logPath, 'utf8')}\nLog: ${logPath}`);
  process.exitCode = 1;
} finally {
  closeSync(log);
  if (!failed) rmSync(logDir, { recursive: true, force: true });
}
