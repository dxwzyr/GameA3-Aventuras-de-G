import type Phaser from 'phaser';

export function desenharPraca(scene: Phaser.Scene): void {
  const { caixa } = scene.cache.json.get('praca-ambiente');
  // A frente fica abaixo da camada vila (-80), onde estão os arcos.
  for (const [nome, depth] of [['chao', -89], ['frente', -81], ['copas', 1300]] as const) {
    scene.add.image(caixa.x, caixa.y, 'praca-' + nome).setOrigin(0).setDepth(depth);
  }
}
