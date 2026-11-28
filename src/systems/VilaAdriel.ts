import type Phaser from 'phaser';
import { tileSize } from '../config/movimento';
import dados from '../config/vilaAdriel.json';

const atoresDaVila: Record<string, number[]> = dados.atores;
const arteNpc = (nome: string): string => nome === 'ferreiro' ? 'bram' : nome;
const folhas: Record<string, number[]> = dados.folhas;

export function carregarVilaAdriel(scene: Phaser.Scene): void {
  for (const nome of Object.keys(dados.pecas)) scene.load.image(`adriel-${nome}`, `pacotes/adriel/${nome}.png`);
  for (const [nome, [frameWidth, frameHeight]] of Object.entries(folhas)) {
    const textura = arteNpc(nome);
    scene.load.spritesheet(textura, `pacotes/adriel/${textura}.png`, { frameWidth, frameHeight });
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

export function texturaNpcAdriel(id: string): string | undefined {
  return id !== 'boneco-treino' && folhas[id] ? arteNpc(id) : undefined;
}

export function animarNpcAdriel(sprite: Phaser.GameObjects.Sprite, textura: string): void {
  const key = `${textura}-vila`;
  const { anims } = sprite.scene;
  if (!anims.exists(key)) {
    const indices = textura === 'bram' ? [0, 1, 0, 2, 3, 0]
      : Array.from({ length: folhas[textura][2] }, (_, i) => i);
    anims.create({ key, frames: anims.generateFrameNumbers(textura, { frames: indices }), frameRate: 5, repeat: -1 });
  }
  sprite.play(key);
}

/** A grade ancora o sprite no fundo da célula. Recoloca esse ponto nos pés da referência. */
export function ancoraAdriel(id: string): { offsetX: number; offsetY: number } {
  const ponto = atoresDaVila[id];
  if (!ponto) return { offsetX: 0, offsetY: 1 };
  const [x, y] = ponto;
  return {
    offsetX: x % tileSize - tileSize / 2 + (id === 'mercador' ? 24 : 0),
    offsetY: y % tileSize - tileSize + (id === 'mercador' ? 15 : id === 'boneco-treino' ? 1 : 3)
  };
}
