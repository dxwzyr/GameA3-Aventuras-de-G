import type Phaser from 'phaser';

export function desenharPraca(scene: Phaser.Scene): void {
  const { caixa, luzes } = scene.cache.json.get('praca-ambiente');
  // A frente fica abaixo da camada vila (-80), onde estão os arcos.
  for (const [nome, depth] of [['chao', -89], ['frente', -81], ['copas', 1300]] as const) {
    scene.add.image(caixa.x, caixa.y, 'praca-' + nome).setOrigin(0).setDepth(depth);
  }
  for (const luz of luzes) {
    const ponto = scene.add.rectangle(caixa.x + luz.x, caixa.y + luz.y, 2, 1, luz.cor).setDepth(-81);
    scene.tweens.add({targets: ponto, alpha: 0.18, y: ponto.y - 2, duration: 900 + luz.x, yoyo: true, repeat: -1});
  }
  const nevoa = scene.add.graphics().setPosition(caixa.x + 395, caixa.y + 299).setDepth(-81);
  for (let i = 0; i < 20; i++) {
    nevoa.fillStyle(0x9588e2, 0.15).fillRect(i, Math.round(2 * Math.sin(i / 5)), 3, 1);
  }
  scene.tweens.add({targets: nevoa, x: nevoa.x + 9, alpha: 0.25, duration: 4100, yoyo: true, repeat: -1});
}
