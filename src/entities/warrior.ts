import Phaser from 'phaser';
import { Direction } from 'grid-engine';

export const directions = [Direction.UP, Direction.LEFT, Direction.DOWN, Direction.RIGHT];
const columns = 13;

function row(direction: Direction): number {
  const index = directions.indexOf(direction);
  return index < 0 ? 2 : index;
}

export const idleFrame = (direction: Direction) => (8 + row(direction)) * columns;

export function registerAnimations(scene: Phaser.Scene): void {
  if (scene.anims.exists('walk-down')) return;
  for (const direction of directions) {
    for (const [action, startRow, frames, rate, repeat] of [
      ['walk', 8, 9, 14, -1],
      ['slash', 12, 6, 15, 0]
    ] as const) {
      const start = (startRow + row(direction)) * columns;
      scene.anims.create({
        key: `${action}-${direction}`,
        frames: scene.anims.generateFrameNumbers('warrior', { start, end: start + frames - 1 }),
        frameRate: rate,
        repeat
      });
    }
  }
  scene.anims.create({
    key: 'hurt',
    frames: scene.anims.generateFrameNumbers('warrior', { start: 20 * columns, end: 20 * columns + 5 }),
    frameRate: 17
  });
}
