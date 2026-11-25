import type Phaser from 'phaser';
import type { Direction } from 'grid-engine';
import { movimento, tileSize } from '../config/movimento';
import { framesPerDirection, idleFrame } from '../entities/warrior';

export class WalkAnimator {
  private traveled = 0;
  private idleFor = 0;
  private x: number;
  private y: number;

  constructor(private readonly sprite: Phaser.GameObjects.Sprite) {
    this.x = sprite.x;
    this.y = sprite.y;
  }

  reset(): void {
    this.x = this.sprite.x;
    this.y = this.sprite.y;
    this.traveled = 0;
    this.idleFor = 0;
  }

  /** Devolve o pé que fez contato neste quadro (0 significa sem contato). */
  update(delta: number, moving: boolean, direction: Direction, skin: string, posing: boolean): number {
    const sprite = this.sprite;
    const distance = Math.abs(sprite.x - this.x) + Math.abs(sprite.y - this.y);
    this.x = sprite.x;
    this.y = sprite.y;
    const cycle = tileSize * (skin.startsWith('cavaleiro') ? movimento.cycleTiles.cavaleiro : movimento.cycleTiles.outros);
    const before = this.traveled;
    if (moving || distance > 0) this.idleFor = 0;
    else this.idleFor += delta;
    // Saltos de posição não contam como passos.
    this.traveled = distance > tileSize * 2 || this.idleFor >= movimento.idleGrace ? 0 : (before + distance) % cycle;
    const contact = distance <= tileSize * 2 && Math.floor((before + distance) / (cycle / 2)) > Math.floor(before / (cycle / 2))
      ? this.traveled < cycle / 2 ? 1 : -1
      : 0;

    // Os chefes têm poses próprias. Os NPCs atuais têm apenas folhas de repouso.
    if (posing || skin === 'dragao' || skin.startsWith('velak-') || skin === 'guarda' || skin === 'ferreiro') return contact;

    const idle = idleFrame(direction, skin);
    const frame = idle + Math.floor(this.traveled * framesPerDirection(skin) / cycle);
    if (sprite.anims.isPlaying) sprite.stop();
    if (sprite.texture.key !== skin) sprite.setTexture(skin, frame).setOrigin(0);
    else if (Number(sprite.frame.name) !== frame) sprite.setFrame(frame);
    return contact;
  }
}
