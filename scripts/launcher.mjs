import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
process.chdir(root);

try {
  const [major, minor] = process.versions.node.split('.').map(Number);
  if ((major !== 22 || minor < 12) && major < 24) {
    throw new Error('Instale o Node.js 22.12+ ou 24+.');
  }

  const stamp = 'node_modules/.aventuras-launcher-lock';
  const lock = createHash('sha256')
    .update(readFileSync('package-lock.json'))
    .update(process.version)
    .digest('hex');
  if (!existsSync('node_modules/vite/package.json') || !existsSync(stamp) || readFileSync(stamp, 'utf8') !== lock) {
    console.log('Preparando as dependências do jogo...');
    const result = process.platform === 'win32'
      ? spawnSync(process.env.ComSpec || 'cmd.exe', ['/d', '/c', 'npm ci'], { stdio: 'inherit' })
      : spawnSync('npm', ['ci'], { stdio: 'inherit' });
    if (result.error || result.status !== 0) {
      throw new Error('O npm não conseguiu instalar as dependências. Confira a saída acima.', { cause: result.error });
    }
    writeFileSync(stamp, lock);
  }

  const { createServer } = await import('vite');
  const server = await createServer({
    root,
    server: { host: '127.0.0.1', port: 4177, strictPort: true, open: true }
  });
  try {
    await server.listen();
    console.log('Aventuras de G: http://127.0.0.1:4177/');
    console.log('Mantenha esta janela aberta enquanto joga.');
  } catch (error) {
    await server.close();
    throw error;
  }
} catch (error) {
  console.error(`Falha ao iniciar Aventuras de G: ${error.message}`);
  process.exitCode = 1;
}
