import type Phaser from 'phaser';

export interface Clareira {
  nome: string; ordem: number; x: number; y: number; w: number; h: number;
}
export function desenharPraca(scene: Phaser.Scene): void {
  const { caixa, cenas } = scene.cache.json.get('praca-ambiente');
  for (const [nome, depth] of [['chao', -89], ['frente', -70], ['copas', 1300]] as const) {
    scene.add.image(caixa.x, caixa.y, 'praca-' + nome).setOrigin(0).setDepth(depth);
  }
  for (const c of cenas as Clareira[]) {
    const brilho = scene.add.image(c.x, c.y, 'aura-' + c.nome).setOrigin(0).setDepth(-78).setBlendMode('ADD').setAlpha(0);
    scene.tweens.add({ targets: brilho, alpha: .32, y: c.y - 1, duration: 850 + 170 * c.ordem, yoyo: true, repeat: -1 });
  }
}
