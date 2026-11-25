import Phaser from 'phaser';

const phaseNames = ['Dragão do Sonho', 'Espírito', 'Pesadelo', 'Abismo do Sonho'];

export class VelakHud {
  private readonly layer: Phaser.GameObjects.Container;
  private readonly sparks: Phaser.GameObjects.Graphics;
  private readonly life: Phaser.GameObjects.Graphics;
  private readonly portrait: Phaser.GameObjects.Sprite;
  private readonly info: Phaser.GameObjects.BitmapText;

  constructor(scene: Phaser.Scene) {
    const x = 260;
    const y = 16;
    const ember = scene.add.graphics();
    this.sparks = scene.add.graphics();
    const title = scene.add.text(x, y + 5, 'V E L A K', {
      fontFamily: 'Georgia, serif',
      fontSize: '24px',
      fontStyle: 'bold',
      color: '#e5ffff',
      stroke: '#30204d',
      strokeThickness: 3,
      shadow: { color: '#70eaff', fill: true, blur: 7, offsetY: -2 }
    }).setOrigin(0.5);
    ember.fillStyle(0x130d28, 0.94)
      .fillPoints([{ x: 164, y: 40 }, { x: 173, y: 35 }, { x: 347, y: 35 }, { x: 356, y: 40 },
        { x: 347, y: 57 }, { x: 173, y: 57 }], true);
    ember.lineStyle(1, 0xaad7f8)
      .strokePoints([{ x: 164, y: 40 }, { x: 173, y: 35 }, { x: 347, y: 35 }, { x: 356, y: 40 },
        { x: 347, y: 57 }, { x: 173, y: 57 }], true);
    ember.fillStyle(0x49376b).fillRect(180, 40, 160, 12);
    this.life = scene.add.graphics();
    this.portrait = scene.add.sprite(173, 45, 'velak-rosto').setDisplaySize(27, 27);
    this.info = scene.add.bitmapText(x, 59, 'pixel-8', '', 8).setOrigin(0.5, 0).setTint(0xe8dbff);
    this.layer = scene.add.container(240 - x * 0.67, 3, [this.sparks, title, ember, this.life, this.portrait, this.info])
      .setScale(0.67).setVisible(false);
  }

  update(time: number, status?: { life: number; total: number; phase: number }): void {
    this.layer.setVisible(Boolean(status));
    if (!status) return;
    const { life, total, phase } = status;
    const color = phase === 4 ? 0xf391ff : phase === 3 ? 0xa68bff : 0x79f2ff;
    this.portrait.setFrame(phase === 1 ? 0 : 1);
    this.info.setText(`FASE ${phase} · ${phaseNames[phase - 1]} · ${life}/${total}`);
    const fill = 160 * Phaser.Math.Clamp(life / total, 0, 1);
    this.life.clear().fillGradientStyle(0xcaffff, color, 0x4542a0, 0x7333ac, 1)
      .fillRect(180, 40, fill, 12);
    this.life.lineStyle(1, 0xd4c5ff, 0.7);
    for (const x of [220, 260, 300]) this.life.lineBetween(x, 39, x, 53);

    this.sparks.clear();
    for (let i = 0; i < 20; i++) {
      const age = ((time / (850 + i * 9) + i * 0.31) % 1);
      const x = 205 + i * 5.8 + Math.sin(i + age * 8) * 5;
      const y = 24 - age * 23;
      const alpha = (1 - age) * 0.8;
      const width = 2 + (i % 4) * 1.25;
      this.sparks.fillStyle(color, alpha * 0.45).fillCircle(x, y, width + 2);
      this.sparks.fillStyle(color, alpha).fillTriangle(x - width, y + 4, x + width, y + 2, x + Math.sin(age * 8) * 4, y - 7);
      this.sparks.fillStyle(0xeaffff, alpha * 0.85).fillCircle(x, y, 1.5);
    }
  }
}
