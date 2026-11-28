import type Phaser from 'phaser';
import { tileSize } from '../config/movimento';
import dados from '../config/vilaAdriel.json';

const atoresDaVila: Record<string, number[]> = dados.atores;
const folhas: Record<string, number[]> = dados.folhas;

export function carregarVilaAdriel(scene: Phaser.Scene): void {
  for (const nome of Object.keys(dados.pecas)) scene.load.image(`adriel-${nome}`, `pacotes/adriel/${nome}.png`);
  for (const [nome, [frameWidth, frameHeight]] of Object.entries(folhas)) {
    scene.load.spritesheet(nome, `pacotes/adriel/${nome}.png`, { frameWidth, frameHeight });
  }
}

export function desenharVilaAdriel(scene: Phaser.Scene, map: Phaser.Tilemaps.Tilemap): void {
  map.getLayer('chao')?.tilemapLayer.setAlpha(0.93);
  for (const [nome, [x, y, base]] of Object.entries(dados.pecas)) {
    scene.add.image(x, y, `adriel-${nome}`).setOrigin(0).setDepth(profundidadeAdriel(base));
  }
}

/** Mantém os atores e os cenários abaixo das placas e efeitos com profundidade fixa. */
export const profundidadeAdriel = (y: number): number => y / 8;

/** Folhas animadas da vila (NPCs e boneco de treino): o andar não deve trocar o quadro delas. */
export const folhaDaVila = (textura: string): boolean => textura in folhas;

export function texturaNpcAdriel(id: string): string | undefined {
  return id !== 'boneco-treino' && folhas[id] ? id : undefined;
}

export function animarNpcAdriel(sprite: Phaser.GameObjects.Sprite, textura: string): void {
  const key = `${textura}-vila`;
  const { anims } = sprite.scene;
  if (!anims.exists(key)) {
    anims.create({ key, frames: anims.generateFrameNumbers(textura, { start: 0, end: folhas[textura][2] - 1 }), frameRate: 6, repeat: -1 });
  }
  sprite.play(key);
}

/**
 * A grade ancora o sprite no fundo da célula. Recoloca esse ponto nos pés da referência.
 * As folhas da vila já vêm recortadas até os pés; o Bram usa a arte original do jogo, com 14 px de sobra embaixo.
 */
export function ancoraAdriel(id: string): { offsetX: number; offsetY: number } {
  const ponto = atoresDaVila[id];
  if (!ponto) return { offsetX: 0, offsetY: 1 };
  const [x, y] = ponto;
  return {
    offsetX: x % tileSize - tileSize / 2,
    offsetY: y % tileSize - tileSize + (id === 'ferreiro' ? 14 : 0)
  };
}
