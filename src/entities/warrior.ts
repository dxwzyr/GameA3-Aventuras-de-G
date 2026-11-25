import type Phaser from 'phaser';
import { Direction } from 'grid-engine';
import { enemies } from '../config/world';

export const directions = [Direction.DOWN, Direction.LEFT, Direction.RIGHT, Direction.UP];
const row = (direction: Direction) => Math.max(0, directions.indexOf(direction));
export const framesPerDirection = (skin: string) => skin.startsWith('cavaleiro') ? 6 : 4;

export function idleFrame(direction: Direction, skin = 'cavaleiro'): number {
  return skin === 'dragao' || skin.startsWith('velak-') ? 0 : framesPerDirection(skin) * row(direction);
}

export function registerAnimations(scene: Phaser.Scene): void {
  if (scene.anims.exists('cavaleiro-walk-down')) return;

  for (const skin of ['cavaleiro', 'cavaleiro-sem-arma', ...Object.keys(enemies).filter(id => id !== 'dragao' && id !== 'velak')]) {
    for (const direction of directions) {
      const start = idleFrame(direction, skin);
      const walk = scene.anims.generateFrameNumbers(skin, { start, end: start + framesPerDirection(skin) - 1 });
      scene.anims.create({ key: `${skin}-walk-${direction}`, frames: walk, frameRate: 10, repeat: -1 });
      scene.anims.create({
        key: `${skin}-slash-${direction}`,
        frames: scene.anims.generateFrameNumbers(skin, { frames: [start, start + 2, start + 3, start] }),
        frameRate: 12
      });
    }
  }

  for (const [index, direction] of directions.entries()) {
    scene.anims.create({
      key: `adaga-sonho-slash-${direction}`,
      frames: scene.anims.generateFrameNumbers('velak-adaga-ataque', { start: index * 3, end: index * 3 + 2 }),
      frameRate: 14
    });
  }
  scene.anims.create({
    key: 'efeito-golpe',
    frames: scene.anims.generateFrameNumbers('efeito-golpe', { start: 0, end: 3 }),
    frameRate: 20
  });
  for (const [key, skin, frames, rate, repeat] of [
    ['velak-corpo-idle', 'velak-corpo', [0, 4, 8, 4], 5, -1],
    ['velak-corpo-golpe', 'velak-corpo', [4, 5, 6, 7, 8], 9, 0],
    ['velak-transformacao', 'velak-despertar', [0, 1, 2, 3, 4, 5, 6], 7, 0],
    ['velak-espirito-idle', 'velak-espirito', [0, 4, 5, 4], 5, -1],
    ['velak-espirito-golpe', 'velak-espirito', [0, 1, 2, 3, 4], 10, 0],
    ['velak-espirito-teleporte', 'velak-espirito', [6, 7, 8, 9, 10, 0], 12, 0],
    ['velak-morte', 'velak-dissolver', [0, 1, 2, 3, 4], 8, 0],
    ['velak-adaga-brilho', 'velak-adaga-drop', [0, 1, 2, 3, 4, 5], 8, -1],
    ['dragao-idle', 'dragao', [0, 1, 2, 3], 5, -1],
    ['dragao-fire', 'dragao', [1, 7, 4, 4, 6], 7, 0],
    ['dragao-fall', 'dragao', [6, 7, 5], 5, 0],
    ['ferreiro-idle', 'ferreiro', [0, 1, 0, 2, 3, 0], 5, -1],
    ['guarda-idle', 'guarda', [0, 1, 2, 3], 3, -1]
  ] as const) {
    scene.anims.create({
      key,
      frames: scene.anims.generateFrameNumbers(skin, { frames: [...frames] }),
      frameRate: rate,
      repeat
    });
  }
}
