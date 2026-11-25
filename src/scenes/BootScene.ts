import Phaser from 'phaser';
import { combatVolumes } from '../systems/CombatAudio';
import { velakTracks } from '../systems/VelakMusic';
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
    for (const key of ['corpo', 'espirito', 'despertar', 'dissolver']) {
      this.load.spritesheet(`velak-${key}`, `velak/${key}.png`, { frameWidth: 160, frameHeight: 128 });
    }
    for (const key of ['rosto', 'adaga-ataque']) {
      this.load.spritesheet(`velak-${key}`, `velak/${key}.png`, { frameWidth: 64, frameHeight: 64 });
    }
    for (const key of ['chamas', 'adaga-drop']) {
      this.load.spritesheet(`velak-${key}`, `velak/${key}.png`, { frameWidth: 48, frameHeight: 48 });
    }
    this.load.spritesheet('cavaleiro-sem-arma', 'pacotes/cavaleiro-sem-arma.png', { frameWidth: 64, frameHeight: 64 });
    for (const skin of ['cavaleiro', 'ferreiro', 'guarda', ...Object.keys(enemies).filter(id => id !== 'velak')]) {
      this.load.spritesheet(skin, `pacotes/${skin}.png`, skin === 'dragao'
        ? { frameWidth: 160, frameHeight: 112 }
        : { frameWidth: 64, frameHeight: 64 });
    }
    for (const map of mapIds) {
      this.load.tilemapTiledJSON(map, `maps/${map}.json`);
      this.load.audio(`tema-${map}`, `audio/tema-${map}.ogg`);
      this.load.image(`fundo-${map}`, map === 'sonho' ? 'velak/arena.jpg' : `pacotes/${map}.jpg`);
      this.load.image(`mini-${map}`, map === 'sonho' ? 'velak/minimapa.png' : `pacotes/${map}-mini.png`);
    }
    for (const key of ['menu', 'bussola', 'barra-boss', 'lava', 'impacto', 'registro', 'loja', 'equipamento',
      'mochila', 'status', 'atalhos', 'mana', 'vida', 'icone-dragao']) {
      this.load.image(`arte-${key}`, `pacotes/${key}.png`);
    }
    this.load.bitmapFont('pixel', 'ui/pixel.png', 'ui/pixel.xml');
    for (const size of [8, 9]) this.load.bitmapFont(`pixel-${size}`, `ui/pixel-${size}.png`, `ui/pixel-${size}.xml`);
    for (const track of velakTracks) this.load.audio(`velak-musica-${track}`, `velak/${track}.ogg`);
    this.load.text('credits', 'characters/CREDITS.txt');
    this.load.audio('item', 'audio/item.wav');
    for (const cue of Object.keys(combatVolumes)) this.load.audio(`combate-${cue}`, `audio/combate/${cue}.wav`);
  }

  create(): void {
    this.scene.start('Game');
  }
}
