import type Phaser from 'phaser';
import { Direction } from 'grid-engine';
import { enemies } from '../config/world';

export const directions = [Direction.DOWN, Direction.LEFT, Direction.RIGHT, Direction.UP];
const row = (direction: Direction) => Math.max(0, directions.indexOf(direction));
const framesPerDirection = (skin: string) => skin === 'cavaleiro' ? 6 : 4;

export function idleFrame(direction: Direction, skin = 'cavaleiro'): number {
  return skin === 'dragao' ? 0 : framesPerDirection(skin) * row(direction);
}

export function registerAnimations(scene: Phaser.Scene): void {
  if (scene.anims.exists('cavaleiro-walk-down')) return;

  for (const skin of ['cavaleiro', ...Object.keys(enemies).filter(id => id !== 'dragao')]) {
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

  scene.anims.create({
    key: 'efeito-golpe',
    frames: scene.anims.generateFrameNumbers('efeito-golpe', { start: 0, end: 3 }),
    frameRate: 20
  });
  for (const [key, skin, frames, rate, repeat] of [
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
