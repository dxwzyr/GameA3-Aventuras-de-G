import Phaser from 'phaser';
import { directionFromPos, type Direction } from 'grid-engine';
import type { Monster } from '../entities/Monster';
import type { Tile } from './progress';
import type { CombatCue } from './CombatAudio';

export interface EnemyPath {
  path: unknown[];
  steps: number;
}

export interface EnemyCombatHost {
  playerTile(): Tile;
  tileOf(monster: Monster): Tile;
  isMoving(monster: Monster): boolean;
  isBlocked(tile: Tile): boolean;
  findPath(from: Tile, to: Tile, maxPathLength: number): EnemyPath;
  moveTo(monster: Monster, tile: Tile, maxPathLength: number): void;
  move(monster: Monster, direction: Direction): void;
  turnTowards(monster: Monster, direction: Direction): void;
  pose(monster: Monster, name: string, duration: number): void;
  hurtPlayer(damage: number): void;
  playCombat(cue: CombatCue): void;
  hasMonster(monster: Monster): boolean;
  transitioning(): boolean;
  warning(tile: Tile): { destroy(): void };
  schedule(delay: number, callback: () => void): { remove(): void };
  randomDirection(): Direction;
  randomWanderDelay(): number;
}

const neighbors = ({ x, y }: Tile): Tile[] => [
  { x, y: y - 1 }, { x: x - 1, y }, { x, y: y + 1 }, { x: x + 1, y }
];
const distance = (a: Tile, b: Tile) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

interface PendingAttack {
  timer: { remove(): void };
  warning: { destroy(): void };
}

/** Decide perseguição, caminhada e ataques dos inimigos comuns. */
export class EnemyCombat {
  private readonly pending = new Set<PendingAttack>();
  private generation = 0;
  private active = true;

  constructor(private readonly host: EnemyCombatHost) {}

  update(monsters: Iterable<Monster>, playerTile: Tile, now: number): void {
    if (!this.active || this.host.transitioning()) return;
    for (const monster of monsters) {
      this.think(monster, playerTile, now);
      if (this.host.transitioning()) break;
    }
  }

  clear(): void {
    this.active = false;
    this.generation++;
    for (const attack of this.pending) {
      attack.timer.remove();
      attack.warning.destroy();
    }
    this.pending.clear();
  }

  private think(monster: Monster, playerTile: Tile, now: number): void {
    const current = this.host.tileOf(monster);
    const gap = distance(playerTile, current);
    if (gap === 1 && now >= monster.nextAttack && !this.host.isMoving(monster)) {
      this.attack(monster, current, playerTile, now);
      return;
    }
    if (gap === 1 || now < monster.nextAction || this.host.isMoving(monster)) return;
    if (gap <= monster.stats.sight) {
      const maxPathLength = monster.stats.sight + 4;
      const candidates = neighbors(playerTile)
        .filter(tile => !this.host.isBlocked(tile))
        .map(tile => ({ tile, path: this.host.findPath(current, tile, maxPathLength) }))
        .filter(result => result.path.path.length > 0)
        .sort((a, b) => a.path.steps - b.path.steps);
      if (candidates.length) this.host.moveTo(monster, candidates[0].tile, maxPathLength);
      monster.nextAction = now + 500;
    } else {
      if (distance(current, monster.spawn) > 4) this.host.moveTo(monster, monster.spawn, 24);
      else this.host.move(monster, this.host.randomDirection());
      monster.nextAction = now + this.host.randomWanderDelay();
    }
  }

  private attack(monster: Monster, current: Tile, playerTile: Tile, now: number): void {
    monster.nextAttack = now + 2300;
    const direction = directionFromPos(current, playerTile);
    this.host.turnTowards(monster, direction);
    const warning = this.host.warning(playerTile);
    this.host.playCombat('aviso-inimigo');
    this.host.pose(monster, 'preparo', 285);
    const generation = this.generation;
    let pending!: PendingAttack;
    const timer = this.host.schedule(285, () => {
      this.pending.delete(pending);
      warning.destroy();
      if (!this.active || generation !== this.generation || this.host.transitioning() || !this.host.hasMonster(monster)) return;
      this.host.pose(monster, `slash-${direction}`, 360);
      this.host.playCombat('ataque-inimigo');
      if (distance(this.host.playerTile(), playerTile) === 0) this.host.hurtPlayer(monster.stats.damage);
    });
    pending = { timer, warning };
    this.pending.add(pending);
  }
}
