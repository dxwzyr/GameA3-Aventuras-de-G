import type Phaser from 'phaser';
import type { Tile } from '../systems/progress';

export class Monster {
  readonly maxVida = 32;
  readonly dano = 6;
  readonly velocidade = 2.2;
  readonly visao = 5;
  vida = this.maxVida;
  nextAction = 0;
  nextAttack = 0;

  constructor(
    readonly id: string,
    readonly sprite: Phaser.GameObjects.Sprite,
    readonly spawn: Tile
  ) {}
}
