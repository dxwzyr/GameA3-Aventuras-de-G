import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  preload(): void {
    this.load.setPath(`${import.meta.env.BASE_URL}assets/`);
    this.load.spritesheet('warrior', 'characters/warrior.png', { frameWidth: 64, frameHeight: 64 });
    this.load.image('vale', 'tiles/vale.png');
    this.load.spritesheet('items', 'ui/items.png', { frameWidth: 16, frameHeight: 16 });
    this.load.tilemapTiledJSON('cidade', 'maps/cidade.json');
    this.load.tilemapTiledJSON('ruinas', 'maps/ruinas.json');
    this.load.bitmapFont('pixel', 'ui/pixel.png', 'ui/pixel.xml');
    for (const size of [8, 9]) this.load.bitmapFont(`pixel-${size}`, `ui/pixel-${size}.png`, `ui/pixel-${size}.xml`);
    this.load.text('credits', 'characters/CREDITS.txt');
    for (const key of ['golpe', 'item', 'vale']) this.load.audio(key, `audio/${key}.wav`);
  }

  create(): void {
    this.scene.start('Game');
  }
}
