// Smoke automático: sobe o dev server, entra no modo dev, troca de mapa pelo painel F8
// e falha (exit 1) em qualquer erro de página ou console.error.
// Uso: npm run smoke   (porta: SMOKE_PORT, padrão 5199)
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';

const PORT = Number(process.env.SMOKE_PORT || 5199);
const URL = `http://localhost:${PORT}/`;
const shotDir = mkdtempSync(join(tmpdir(), 'smoke-aventuras-'));

async function esperarServidor(timeoutMs = 60000) {
  const inicio = Date.now();
  while (Date.now() - inicio < timeoutMs) {
    try {
      const r = await fetch(URL);
      if (r.ok) return;
    } catch { /* ainda subindo */ }
    await new Promise(r => setTimeout(r, 500));
  }
  throw new Error(`dev server não respondeu em ${timeoutMs} ms`);
}

async function abrirNavegador() {
  for (const channel of ['chromium', 'chrome', 'msedge']) {
    try {
      return await chromium.launch(channel === 'chromium' ? { headless: true } : { channel, headless: true });
    } catch { /* tenta o próximo */ }
  }
  throw new Error('nenhum navegador disponível (instale com: npx playwright install chromium)');
}

const erros = [];
const dev = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', String(PORT), '--strictPort'], {
  cwd: process.cwd(), stdio: ['ignore', 'pipe', 'pipe'],
});
let devSaida = '';
dev.stdout.on('data', d => { devSaida += d; });
dev.stderr.on('data', d => { devSaida += d; });

let browser;
try {
  await esperarServidor();
  browser = await abrirNavegador();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', e => erros.push(`pageerror: ${e.message}`));
  page.on('console', m => { if (m.type() === 'error') erros.push(`console.error: ${m.text()}`); });

  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForTimeout(2500);
  // Menu (canvas): botão "Modo dev" fica em (555, 505) no viewport 1280x720
  await page.mouse.click(555, 505);
  await page.waitForTimeout(3500);
  await page.screenshot({ path: join(shotDir, '01-modo-dev.png') });

  // F8 abre o painel; "Cripta" fica em (555, 330)
  await page.keyboard.press('F8');
  await page.waitForTimeout(800);
  await page.screenshot({ path: join(shotDir, '02-painel-f8.png') });
  await page.mouse.click(555, 330);
  await page.waitForTimeout(3000);
  await page.screenshot({ path: join(shotDir, '03-cripta.png') });
  // Arenas com a camada `arena` (entrada, passagem, sala do chefe): Pico, Covil e volta à Vila pelo F8.
  for (const [nome, x] of [['pico', 713], ['covil', 871], ['vila', 397]]) {
    await page.keyboard.press('F8');
    await page.waitForTimeout(800);
    await page.mouse.click(x, 330);
    await page.waitForTimeout(3000);
    await page.screenshot({ path: join(shotDir, `04-${nome}.png`) });
  }
  // Sala do chefe (F8): entrada do chefe enorme (BossEncounter) em Varkhaz e em Velak, sem erro.
  for (const [nome, x] of [['varkhaz', 713], ['velak', 871]]) {
    await page.keyboard.press('F8');
    await page.waitForTimeout(800);
    await page.mouse.click(x, 330);
    await page.waitForTimeout(3000);
    await page.keyboard.press('F8');
    await page.waitForTimeout(800);
    await page.mouse.click(423, 435);
    await page.waitForTimeout(900);
    await page.screenshot({ path: join(shotDir, `05-${nome}-entrada.png`) });
    await page.waitForTimeout(3200);
    await page.screenshot({ path: join(shotDir, `06-${nome}-luta.png`) });
  }
  // Fluxo completo da Cripta (Grakkar): sala do chefe → entrada → matar o chefe (gancho dev) → vitória → portal → Vila.
  await page.keyboard.press('F8');
  await page.waitForTimeout(800);
  await page.mouse.click(555, 330);
  await page.waitForTimeout(3000);
  await page.keyboard.press('F8');
  await page.waitForTimeout(800);
  await page.mouse.click(423, 435);
  await page.waitForTimeout(4500);
  const antes = await page.evaluate(() => window.__devArena?.estado());
  if (!antes || antes.fase !== 'luta' || !antes.chefeVivo) erros.push(`Cripta: esperava luta com chefe vivo, veio ${JSON.stringify(antes)}`);
  const sg = antes?.sprite;
  if (!sg || sg.textura !== 'troll-chefe' || !sg.visivel || sg.alpha < 0.9 || !sg.naTela) erros.push(`Cripta: Grakkar deveria aparecer com a textura troll-chefe, veio ${JSON.stringify(sg)}`);
  await page.screenshot({ path: join(shotDir, '07-cripta-grakkar.png') });
  await page.evaluate(() => window.__devArena?.matarChefe());
  await page.waitForTimeout(4500);
  const depois = await page.evaluate(() => window.__devArena?.estado());
  if (!depois || depois.fase !== 'vitoria' || depois.chefeVivo || !depois.vencidas.includes('cripta')) {
    erros.push(`Cripta: esperava vitória com a Cripta vencida, veio ${JSON.stringify(depois)}`);
  }
  await page.screenshot({ path: join(shotDir, '08-cripta-vitoria.png') });
  await page.evaluate(() => window.__devArena?.irAoPortal());
  await page.waitForTimeout(3500);
  await page.screenshot({ path: join(shotDir, '09-volta-vila.png') });
  await page.keyboard.press('F8');
  await page.waitForTimeout(400);
  await page.keyboard.press('F1');
  await page.waitForTimeout(400);
} catch (e) {
  erros.push(`falha no smoke: ${e.message}`);
} finally {
  if (browser) await browser.close();
  dev.kill();
}

console.log(`capturas: ${shotDir}`);
if (erros.length) {
  console.error(`SMOKE FALHOU (${erros.length} erro(s)):`);
  for (const e of erros) console.error(' - ' + e);
  if (devSaida.trim()) console.error('--- saída do dev server ---\n' + devSaida.slice(-1500));
  process.exit(1);
}
console.log('SMOKE OK: modo dev, painel F8, Cripta, Pico, Covil e Vila, sala do chefe de Varkhaz e Velak, fluxo completo da Cripta (Grakkar, vitória, volta à Vila) e F1 sem erro de página ou console.');
process.exit(0);
