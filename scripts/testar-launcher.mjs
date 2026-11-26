// Teste do launcher gráfico (Playwright + Electron), uma abertura por simulação (AVENTURAS_SIMULAR=atual|offline).
// Uso: npm run testar:launcher     Saída: ✓/✗ por passo; capturas em .capturas/launcher/. Exit 1 se algo falhou.
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { _electron as electron } from 'playwright';

const root = fileURLToPath(new URL('../', import.meta.url));
const versao = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;
const pasta = join(root, '.capturas', 'launcher');
mkdirSync(pasta, { recursive: true });

const resultados = [];
async function passo(nome, fn) {
  try { await fn(); resultados.push({ nome, ok: true }); }
  catch (e) { resultados.push({ nome, ok: false, erro: String(e.message).split('\n')[0] }); }
}
const igual = (a, b, msg) => { if (a !== b) throw new Error(`${msg}: esperado "${b}", veio "${a}"`); };

async function abrir(simular) {
  const env = { ...process.env, AVENTURAS_SIMULAR: simular };
  delete env.ELECTRON_RUN_AS_NODE;
  const app = await electron.launch({
    executablePath: createRequire(import.meta.url)('electron'),
    args: ['.', '--launcher'],
    cwd: root,
    env
  });
  const page = await app.firstWindow();
  await page.waitForLoadState('domcontentloaded');
  return { app, page };
}

const texto = (page, id) => page.locator(id).innerText();

// 1) Simulação "atual"
{
  let l;
  try {
    l = await abrir('atual');
    const { app, page } = l;
    await passo('atual: mostra "Seu jogo está atualizado"', async () => {
      await page.waitForFunction(() => document.querySelector('#mensagem')?.textContent.includes('Seu jogo está atualizado'), null, { timeout: 15000 });
      await page.screenshot({ path: join(pasta, 'atual.png') });
    });
    await passo('versão do launcher = v + package.json', async () => igual((await texto(page, '#versao')).trim(), `v${versao}`, '#versao'));
    await passo('botões ligados depois de verificar', async () => {
      igual(await page.locator('#btn-atualizar').isDisabled(), false, 'ATUALIZAR desligado');
      igual(await page.locator('#btn-jogar').isDisabled(), false, 'JOGAR desligado');
    });
    await passo('JOGAR abre a janela do jogo e desliga ATUALIZAR', async () => {
      const nova = app.waitForEvent('window', { timeout: 20000 });
      await page.locator('#btn-jogar').click();
      const jogo = await nova;
      await jogo.waitForLoadState('domcontentloaded');
      igual(new URL(jogo.url()).host, 'jogo', 'origem do jogo');
      await page.waitForFunction(() => document.querySelector('#btn-atualizar')?.disabled === true, null, { timeout: 10000 });
      await page.screenshot({ path: join(pasta, 'jogo-aberto.png') });
      await jogo.close();
    });
    await passo('fechar o jogo liga ATUALIZAR de novo', async () => {
      await page.waitForFunction(() => document.querySelector('#btn-atualizar')?.disabled === false, null, { timeout: 10000 });
    });
  } catch (e) {
    resultados.push({ nome: 'simulação atual', ok: false, erro: String(e.message).split('\n')[0] });
  } finally {
    await l?.app.close().catch(() => {});
  }
}

// 2) Simulação "offline"
{
  let l;
  try {
    l = await abrir('offline');
    const { page } = l;
    await passo('offline: mensagem amigável', async () => {
      await page.waitForFunction(() => /Sem internet/.test(document.querySelector('#mensagem')?.textContent ?? ''), null, { timeout: 15000 });
      await page.screenshot({ path: join(pasta, 'offline.png') });
    });
    await passo('offline: botões ligados', async () => {
      igual(await page.locator('#btn-atualizar').isDisabled(), false, 'ATUALIZAR desligado');
      igual(await page.locator('#btn-jogar').isDisabled(), false, 'JOGAR desligado');
    });
  } catch (e) {
    resultados.push({ nome: 'simulação offline', ok: false, erro: String(e.message).split('\n')[0] });
  } finally {
    await l?.app.close().catch(() => {});
  }
}

for (const r of resultados) console.log(`${r.ok ? '✓' : '✗'} ${r.nome}${r.ok ? '' : ` — ${r.erro}`}`);
console.log(`capturas: ${pasta}`);
process.exit(resultados.every((r) => r.ok) ? 0 : 1);
