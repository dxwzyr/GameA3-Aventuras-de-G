// Abre o jogo UMA vez para testes automáticos (usado por smoke-jogo.mjs e testar-jogo.mjs).
// Se já houver um servidor do jogo respondendo na porta, reaproveita (não sobe outro nem derruba no fim).
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';

export const PORT = Number(process.env.SMOKE_PORT || 5199);
export const URL = process.env.SMOKE_URL || `http://localhost:${PORT}/`;

async function responde() {
  try { return (await fetch(URL)).ok; } catch { return false; }
}

async function esperarServidor(timeoutMs = 60000) {
  const inicio = Date.now();
  while (Date.now() - inicio < timeoutMs) {
    if (await responde()) return;
    await new Promise((r) => setTimeout(r, 300));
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

// Coordenadas legadas (zoom 2x em 1280x720, com faixa); o canvas agora estica a 100% da janela, 1280x720 = 2,667x.
export const clicar = (page, x, y) => page.mouse.click(Math.round((x - 160) / 2 * 8 / 3), Math.round((y - 90) / 2 * 8 / 3));
export const ate = (page, fn, arg, ms = 20000) => page.waitForFunction(fn, arg, { timeout: ms });

/** troca de mapa pelo painel F8 (x = coluna do botão no painel) */
export async function irPara(page, mapa, x) {
  await page.keyboard.press('F8');
  await page.waitForTimeout(400);
  await clicar(page, x, 330);
  await ate(page, (m) => window.__devMapa === m, mapa);
  await page.waitForTimeout(700);
}

export async function salaDoChefe(page) {
  await page.keyboard.press('F8');
  await page.waitForTimeout(400);
  await clicar(page, 423, 435);
}

/**
 * Sobe (ou reaproveita) o servidor, abre o navegador, carrega o jogo e entra no modo dev.
 * Devolve { page, erros, shotDir, foto(nome), fechar(), devSaida() }.
 */
export async function abrirJogo({ modoDev = true, prefixo = 'teste-aventuras-', erros = [] } = {}) {
  const shotDir = mkdtempSync(join(tmpdir(), prefixo));
  let dev = null;
  let saida = '';
  if (!(await responde())) {
    dev = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', String(PORT), '--strictPort'], {
      cwd: process.cwd(), stdio: ['ignore', 'pipe', 'pipe'],
    });
    dev.stdout.on('data', (d) => { saida += d; });
    dev.stderr.on('data', (d) => { saida += d; });
  }
  let browser = null;
  const fechar = async () => {
    if (browser) await browser.close().catch(() => {});
    if (dev) dev.kill();
  };
  try {
    await esperarServidor();
    browser = await abrirNavegador();
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('pageerror', (e) => erros.push(`pageerror: ${e.message}${process.env.SMOKE_STACK ? ' ' + e.stack : ''}`));
    page.on('console', (m) => { if (m.type() === 'error') erros.push(`console.error: ${m.text()}`); });
    await page.goto(URL, { waitUntil: 'load' });
    await ate(page, () => window.__jogoPronto === true, undefined, 30000);
    if (modoDev) {
      await page.waitForTimeout(800);
      // Menu (canvas): botão "Modo dev" fica em (555, 505) no viewport 1280x720
      await clicar(page, 555, 505);
      await ate(page, () => window.__devMapa !== undefined, undefined, 30000);
      await page.waitForTimeout(1500);
    }
    const foto = (nome) => page.screenshot({ path: join(shotDir, `${nome}.png`) });
    return { page, erros, shotDir, foto, fechar, devSaida: () => saida };
  } catch (e) {
    await fechar();
    e.devSaida = saida;
    throw e;
  }
}
