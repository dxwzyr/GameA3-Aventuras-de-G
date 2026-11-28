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
  const { caixa, cenas } = scene.cache.json.get('praca-ambiente') as {
    caixa: { x: number; y: number };
    cenas: { ordem: number; x: number; y: number; w: number; h: number; ax: number; ay: number }[];
  };
  for (const arco of cenas) {
    const portal = map.findObject('portais', objeto => objeto.name === `praca-${arco.ordem}`);
    if (portal?.x === undefined || portal.y === undefined) continue;
    const centro = (pixel: number) => Math.floor(pixel / tileSize) * tileSize + tileSize / 2;
    const recorteX = arco.x - caixa.x;
    const recorteY = arco.y - caixa.y;
    scene.add.image(centro(portal.x) - arco.ax - 48 - recorteX, centro(portal.y) - arco.ay - 144 - recorteY, 'praca-frente')
      .setOrigin(0).setDepth(2).setCrop(recorteX, recorteY, arco.w, arco.h);
  }
}

/** Mantém os atores e os cenários abaixo das placas e efeitos com profundidade fixa. */
export const profundidadeAdriel = (y: number): number => y / 8;

export function texturaNpcAdriel(id: string): string | undefined {
  return id !== 'boneco-treino' && folhas[id] ? id : undefined;
}

export function animarNpcAdriel(sprite: Phaser.GameObjects.Sprite, textura: string): void {
  const key = `${textura}-vila`;
  const { anims } = sprite.scene;
  if (!anims.exists(key)) {
    const count = folhas[textura][2];
    anims.create({ key, frames: anims.generateFrameNumbers(textura, { start: 0, end: count - 1 }), frameRate: 5, repeat: -1 });
  }
  sprite.play(key);
}

/** A grade ancora o sprite no fundo da célula. Recoloca esse ponto nos pés da referência. */
export function ancoraAdriel(id: string): { offsetX: number; offsetY: number } {
  const ponto = atoresDaVila[id];
  if (!ponto) return { offsetX: 0, offsetY: 1 };
  const [x, y] = ponto;
  return {
    offsetX: x % tileSize - tileSize / 2 + (id === 'mercador' ? 66 : 0),
    offsetY: y % tileSize - tileSize + (id === 'mercador' ? 40 : id === 'boneco-treino' ? 4 : 8)
  };
}
