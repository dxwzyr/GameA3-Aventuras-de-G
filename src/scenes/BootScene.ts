import Phaser from 'phaser';
import { enemies, mapIds } from '../config/world';

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  preload(): void {
    this.load.setPath(`${import.meta.env.BASE_URL}assets/`);
    this.load.image('vale', 'tiles/vale.png');
    this.load.spritesheet('efeito-golpe', 'pacotes/golpe.png', { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet('municao', 'pacotes/municao.png', { frameWidth: 24, frameHeight: 24 });
    this.load.spritesheet('projeteis', 'pacotes/projeteis.png', { frameWidth: 48, frameHeight: 24 });
    this.load.spritesheet('items', 'pacotes/armas.png', { frameWidth: 16, frameHeight: 16 });
    for (const skin of ['cavaleiro', 'ferreiro', 'guarda', ...Object.keys(enemies)]) {
      this.load.spritesheet(skin, `pacotes/${skin}.png`, skin === 'dragao'
        ? { frameWidth: 160, frameHeight: 112 }
        : { frameWidth: 64, frameHeight: 64 });
    }
    for (const map of mapIds) {
      this.load.tilemapTiledJSON(map, `maps/${map}.json`);
      this.load.image(`fundo-${map}`, `pacotes/${map}.jpg`);
      this.load.image(`mini-${map}`, `pacotes/${map}-mini.png`);
    }
    for (const key of ['menu', 'bussola', 'barra-boss', 'lava', 'impacto', 'registro', 'loja', 'equipamento',
      'mochila', 'status', 'atalhos', 'mana', 'vida', 'icone-dragao']) {
      this.load.image(`arte-${key}`, `pacotes/${key}.png`);
    }
    this.load.bitmapFont('pixel', 'ui/pixel.png', 'ui/pixel.xml');
    for (const size of [8, 9]) this.load.bitmapFont(`pixel-${size}`, `ui/pixel-${size}.png`, `ui/pixel-${size}.xml`);
    this.load.text('credits', 'characters/CREDITS.txt');
    for (const key of ['golpe', 'item', 'vale']) this.load.audio(key, `audio/${key}.wav`);
  }

  create(): void {
    this.scene.start('Game');
  }
}
