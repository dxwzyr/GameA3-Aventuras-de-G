import type Phaser from 'phaser';
import type { MapId } from '../config/world';
import type { Tile } from './progress';

const climates = {
  cidade: { color: 0xf4cf78, glow: 0xb5d36d, count: 105, drift: 5, rise: -4, alpha: 0.52 },
  ruinas: { color: 0xa9c7b5, glow: 0x649d9a, count: 145, drift: -6, rise: 3, alpha: 0.40 },
  cume: { color: 0xffb366, glow: 0xe04f2c, count: 200, drift: 21, rise: -15, alpha: 0.65 },
  sonho: { color: 0xd6c7ff, glow: 0x7a9df7, count: 170, drift: -9, rise: -8, alpha: 0.62 }
} satisfies Record<MapId, {
  color: number;
  glow: number;
  count: number;
  drift: number;
  rise: number;
  alpha: number;
}>;

function wrap(value: number, size: number): number {
  return ((value % size) + size) % size;
}

export class WorldAtmosphere {
  private readonly shadows: Phaser.GameObjects.Graphics;
  private readonly motes: Phaser.GameObjects.Graphics;
  private readonly climate;
  private readonly seeds;

  constructor(
    scene: Phaser.Scene,
    map: MapId,
    private readonly width: number,
    private readonly height: number
  ) {
    this.shadows = scene.add.graphics().setDepth(-1);
    this.motes = scene.add.graphics().setDepth(1451);
    this.climate = climates[map];
    this.seeds = Array.from({ length: this.climate.count }, (_, index) => ({
      x: (index * 0.61803398875 % 1) * width,
      y: (index * 0.75487766625 % 1) * height,
      phase: index * 2.399963,
      size: index % 4 === 0 ? 2 : 1
    }));
  }

  footstep(scene: Phaser.Scene, tile: Tile): void {
    for (const side of [-1, 1]) {
      const x = tile.x * 32 + 16 + side * 4;
      const y = tile.y * 32 + 25;
      const dust = scene.add.rectangle(x, y, 3, 2, this.climate.color, 0.38).setDepth(-1);
      scene.tweens.add({
        targets: dust, x: x + side * 7, y: y - 5, alpha: 0,
        duration: 240, ease: 'Quad.Out',
        onComplete: () => dust.destroy()
      });
    }
  }

  draw(time: number, view: Phaser.Geom.Rectangle, actors: Iterable<Phaser.GameObjects.Sprite>): void {
    this.shadows.clear();
    for (const sprite of actors) {
      if (!sprite.visible || sprite.alpha === 0) continue;
      const x = Math.round(sprite.x + sprite.width * (0.5 - sprite.originX));
      const y = Math.round(sprite.y + sprite.height * (1 - sprite.originY) - 17);
      if (x < view.left - 80 || x > view.right + 80 || y < view.top - 55 || y > view.bottom + 55) continue;

      const radius = sprite.width > 80 ? 23 : 10;
      this.shadows.fillStyle(0x10141b, 0.21 * sprite.alpha).fillEllipse(x, y, radius * 2 + 8, 12, 12);
      this.shadows.fillStyle(0x0c0d13, 0.40 * sprite.alpha).fillEllipse(x, y, radius * 2, 7, 12);
    }

    this.motes.clear();
    const t = time / 1000;
    const { color, glow, drift, rise, alpha } = this.climate;
    for (const seed of this.seeds) {
      const wave = Math.sin(t * 1.25 + seed.phase);
      const x = Math.round(wrap(seed.x + t * drift + wave * 8, this.width));
      const y = Math.round(wrap(seed.y + t * rise + Math.cos(t * 1.5 + seed.phase) * 6, this.height));
      if (x < view.left - 4 || x > view.right + 4 || y < view.top - 4 || y > view.bottom + 4) continue;

      const brightness = alpha * (0.6 + 0.35 * wave);
      if (seed.size === 2) this.motes.fillStyle(glow, brightness * 0.35).fillRect(x - 1, y - 1, 4, 4);
      this.motes.fillStyle(color, brightness).fillRect(x, y, seed.size, seed.size);
    }
  }
}
