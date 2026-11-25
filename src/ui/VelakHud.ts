import Phaser from 'phaser';
import { pixelFrame } from './PixelFrame';

const phaseNames = ['Dragão do Sonho', 'Espírito', 'Pesadelo', 'Abismo do Sonho'];

export class VelakHud {
  private readonly layer: Phaser.GameObjects.Container;
  private readonly life: Phaser.GameObjects.Graphics;
  private readonly portrait: Phaser.GameObjects.Sprite;
  private readonly info: Phaser.GameObjects.BitmapText;
  private readonly sparks: Phaser.GameObjects.Rectangle[];
  private previous = '';

  constructor(scene: Phaser.Scene) {
    const frame = pixelFrame(scene, 0, 0, 202, 41);
    const title = scene.add.bitmapText(116, 4, 'pixel', 'VELAK', 13).setOrigin(0.5, 0).setTint(0xd8c7ff);
    this.info = scene.add.bitmapText(116, 17, 'pixel-8', '', 8).setOrigin(0.5, 0).setTint(0xd8c7ff);
    this.portrait = scene.add.sprite(20, 21, 'velak-rosto').setDisplaySize(28, 28);
    this.life = scene.add.graphics();
    this.sparks = Array.from({ length: 10 }, (_, i) => scene.add.rectangle(0, 0, i % 3 === 0 ? 2 : 1, 2, 0xd8c7ff));
    this.layer = scene.add.container(139, 4, [frame, title, this.life, this.portrait, this.info, ...this.sparks])
      .setVisible(false);
  }

  update(time: number, status?: { life: number; total: number; phase: number }): void {
    this.layer.setVisible(Boolean(status));
    if (!status) return;
    const { life, total, phase } = status;
    const color = phase === 4 ? 0xda8a6c : phase === 3 ? 0x9588e2 : 0x91d5c1;
    const text = `FASE ${phase} · ${phaseNames[phase - 1]} · ${life}/${total}`;
    if (text !== this.previous) {
      this.previous = text;
      this.portrait.setFrame(phase === 1 ? 0 : 1);
      this.info.setText(text);
      const fill = Math.round(151 * Phaser.Math.Clamp(life / total, 0, 1));
      this.life.clear().fillStyle(0x292552).fillRect(41, 29, 151, 7);
      this.life.fillStyle(color).fillRect(41, 29, fill, 5);
      this.life.fillStyle(0xdce6e9).fillRect(41, 29, fill, 1);
    }
    for (const [i, spark] of this.sparks.entries()) {
      const age = (time / (750 + i * 17) + i * 0.31) % 1;
      spark.setPosition(48 + i * 15 + Math.round(Math.sin(i + age * 8) * 3), 30 - Math.round(age * 8))
        .setAlpha((1 - age) * 0.7).setFillStyle(color);
    }
  }
}
