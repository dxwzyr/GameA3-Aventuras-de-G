// Percorre as oito direções com o teclado e compara corpo, mão e lâmina no jogo.
import { readFileSync } from 'node:fs';
import { conferirAndar } from './andar-visual.mjs';

const { maos, punhos } = JSON.parse(readFileSync(new URL('../src/config/gareth-mao.json', import.meta.url), 'utf8'));
const direcoes = [
  ['sul', 'ArrowDown'], ['sudoeste', 'ArrowDown', 'ArrowLeft'],
  ['oeste', 'ArrowLeft'], ['noroeste', 'ArrowUp', 'ArrowLeft'],
  ['norte', 'ArrowUp'], ['nordeste', 'ArrowUp', 'ArrowRight'],
  ['leste', 'ArrowRight'], ['sudeste', 'ArrowDown', 'ArrowRight']
];
const quadrosPorDirecao = 9;

export async function testarAndarHeroi(page, erros) {
  conferirAndar(erros); // Preserva a verificação do atlas e das folhas legadas.
  for (const [linha, [nome, ...teclas]] of direcoes.entries()) {
    await page.evaluate(() => {
      window.__devVila.teleportar(28, 10);
      window.__devJogo.heroi.gravar(true);
    });
    try {
      for (const tecla of teclas) await page.keyboard.down(tecla);
      await page.waitForFunction(linha => new Set(window.__devJogo.heroi.quadros()
        .filter(q => q.andando && Math.floor(q.quadro / 9) === linha && q.quadro % 9)
        .map(q => q.quadro)).size === 8, linha, { timeout: 5500 });
    } catch {
      erros.push(`andar ${nome}: o jogo não exibiu os oito quadros da corrida`);
    } finally {
      await Promise.all(teclas.map(tecla => page.keyboard.up(tecla)));
    }
    await page.waitForFunction(() => {
      const { andando, quadro } = window.__devJogo.heroi.estado();
      return !andando && quadro % 9 === 0;
    });
    const { passo, parado } = await page.evaluate(linha => {
      const { heroi } = window.__devJogo;
      heroi.gravar(false);
      return {
        passo: heroi.quadros().filter(q => q.andando && Math.floor(q.quadro / 9) === linha && q.quadro % 9),
        parado: heroi.estado()
      };
    }, linha);
    const validos = passo.every(q => {
      const i = q.quadro % quadrosPorDirecao;
      const espada = q.maos.find(m => m.textura === 'mao-espada-gareth');
      const [x, y] = maos[linha][i];
      const [px, py] = punhos[linha];
      return q.textura === 'cavaleiro-gareth' && !q.flipX && espada?.quadro === linha &&
        espada.camada === (linha >= 3 && linha <= 5 ? 'atras' : 'frente') &&
        espada.x === x - px && espada.y === y - py;
    });
    if (!passo.length || !validos) erros.push(`andar ${nome}: desalinhamento do corpo ou da espada`);
    if (parado.quadro !== linha * quadrosPorDirecao) erros.push(`andar ${nome}: não manteve a direção na pose parada`);
    console.log(`andar ${nome}: ${new Set(passo.map(q => q.quadro)).size}/8 quadros`);
  }
  await page.evaluate(() => window.__devVila.teleportar(12, 20));
  await page.keyboard.press('Space');
  const estadoGolpe = await page.waitForFunction(() => {
    const jogo = window.__phaserGame.scene.getScene('Game');
    const pose = window.__devJogo.heroi.estado();
    return jogo.playerCombat.attack && pose.quadro % 9 === 0 && pose.textura === 'cavaleiro-gareth' &&
      pose.maos.some(m => m.textura === 'mao-espada-gareth');
  });
  await estadoGolpe.dispose();
  await page.waitForFunction(() => !window.__phaserGame.scene.getScene('Game').playerCombat.attack);
}
