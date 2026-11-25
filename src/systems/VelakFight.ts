import Phaser from 'phaser';
import type { CombatCue } from './CombatAudio';
import type { Monster } from '../entities/Monster';
import type { Tile } from './progress';

const distance = (a: Tile, b: Tile) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const thresholds = [315, 210, 105, 0];
const key = ({ x, y }: Tile) => `${x},${y}`;

interface Arena {
  scene: Phaser.Scene;
  boss: Monster;
  playerTile: () => Tile;
  bossTile: () => Tile;
  walkable: (tile: Tile) => boolean;
  canTeleport: (tile: Tile) => boolean;
  teleport: (tile: Tile) => void;
  damage: (amount: number) => void;
  say: (message: string) => void;
  music: (phase: number) => void;
  sound: (cue: CombatCue) => void;
}

interface Attack {
  endsAt: number;
  tiles: Tile[];
  destination?: Tile;
  echo?: true;
}

export class VelakFight {
  phase = 1;
  active = false;
  private nextAttack = 0;
  private transitionUntil = 0;
  private turn = 0;
  private pending?: Attack;
  private clearAt = 0;
  private readonly warning: Phaser.GameObjects.Graphics;

  constructor(private readonly arena: Arena) {
    this.warning = arena.scene.add.graphics().setDepth(17);
    arena.boss.sprite.play('velak-corpo-idle');
  }

  limitDamage(amount: number): number {
    if (this.transitionUntil) return 0;
    const floor = thresholds[this.phase - 1];
    return Math.min(amount, Math.max(0, this.arena.boss.vida - floor));
  }

  onDamage(now: number): void {
    if (this.phase === 4 || this.arena.boss.vida > thresholds[this.phase - 1]) return;
    this.phase++;
    this.arena.music(this.phase);
    this.arena.sound('fase-velak');
    this.pending = undefined;
    this.clearAt = 0;
    this.warning.clear();
    this.turn = 0;
    this.transitionUntil = now + (this.phase === 2 ? 1150 : 950);
    this.arena.boss.sprite.clearTint().play(this.phase === 2 ? 'velak-transformacao' : 'velak-espirito-teleporte');
    this.arena.say(this.phase === 2
      ? 'O corpo caiu. O espírito de Velak empunha a adaga!'
      : this.phase === 3 ? 'Pesadelo! Os ataques de Velak agora deixam um eco.'
        : 'Abismo do Sonho! Velak libera a última chama espiritual.');
  }

  update(now: number): void {
    const arena = this.arena;
    if (!this.active) {
      if (distance(arena.playerTile(), arena.bossTile()) > arena.boss.stats.sight) return;
      this.active = true;
      arena.music(1);
      this.nextAttack = now + 900;
      arena.say('Velak despertou. Desvie das marcas espirituais.');
    }
    if (this.transitionUntil) {
      if (now < this.transitionUntil) return;
      this.transitionUntil = 0;
      this.nextAttack = now + 1100;
      this.idle();
    }

    if (this.pending && now >= this.pending.endsAt) {
      const attack = this.pending;
      this.pending = undefined;
      this.impact(attack, now);
      return;
    }
    if (this.clearAt && now >= this.clearAt) {
      this.clearAt = 0;
      this.warning.clear();
      if (!this.pending) this.idle();
    }
    if (this.pending || now < this.nextAttack) return;

    this.turn++;
    const player = arena.playerTile();
    if (this.phase === 1) {
      const wings = this.turn % 3 === 0;
      this.queue(now, wings ? 1300 : 1150, this.diamond(wings ? arena.bossTile() : player, wings ? 3 : 2));
      arena.say(wings ? 'Asas do Sonho: recue para fora do círculo.' : 'Sopro do Sonho: saia dos tiles marcados.');
      this.nextAttack = now + 3400;
      return;
    }

    const destination = this.teleportNear(player);
    if (destination) arena.boss.sprite.play('velak-espirito-teleporte');
    const center = destination ?? arena.bossTile();
    const tiles = this.turn % 2 === 0 ? this.diamond(center, this.phase >= 3 ? 3 : 2) : this.cross(player);
    this.queue(now, this.phase === 4 ? 920 : this.phase === 3 ? 1050 : 1150, tiles, destination, this.phase >= 3 ? true : undefined);
    arena.say(this.turn % 2 === 0 ? 'Adaga do Sonho: saia do corte circular.' : 'Sombras cruzadas: esquive na diagonal.');
    this.nextAttack = now + (this.phase === 4 ? 2850 : this.phase === 3 ? 3150 : 3200);
  }

  defeat(): void {
    this.pending = undefined;
    this.active = false;
    this.warning.destroy();
    this.arena.boss.sprite.clearTint().play('velak-morte');
  }

  private impact(attack: Attack, now: number): void {
    const arena = this.arena;
    if (attack.destination && arena.canTeleport(attack.destination)) {
      arena.teleport(attack.destination);
      arena.sound('teleporte-velak');
    }
    arena.boss.sprite.play(this.phase === 1 ? 'velak-corpo-golpe' : 'velak-espirito-golpe');
    this.paint(attack.tiles, true);
    arena.sound('impacto-velak');
    this.clearAt = now + 330;
    const current = arena.playerTile();
    if (attack.tiles.some(tile => distance(tile, current) === 0)) {
      arena.damage(arena.boss.stats.damage + (this.phase - 1) * 4);
    }
    if (attack.echo) {
      this.queue(now, 890, this.diamond(current, 2));
      this.clearAt = 0;
      arena.say('Eco do pesadelo: continue em movimento.');
    }
  }

  private queue(now: number, delay: number, tiles: Tile[], destination?: Tile, echo?: true): void {
    const unique = new Map(tiles.filter(tile => this.arena.walkable(tile)).map(tile => [key(tile), tile]));
    const available = [...unique.values()];
    this.pending = { endsAt: now + delay, tiles: available, destination, echo };
    this.paint(available, false);
    this.arena.sound('aviso-velak');
  }

  private idle(): void {
    this.arena.boss.sprite.play(this.phase === 1 ? 'velak-corpo-idle' : 'velak-espirito-idle');
  }

  private diamond(center: Tile, radius: number): Tile[] {
    const result: Tile[] = [];
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (Math.abs(dx) + Math.abs(dy) <= radius) result.push({ x: center.x + dx, y: center.y + dy });
      }
    }
    return result;
  }

  private cross(center: Tile): Tile[] {
    const result: Tile[] = [center];
    for (let offset = 1; offset <= 4; offset++) {
      result.push({ x: center.x + offset, y: center.y }, { x: center.x - offset, y: center.y },
        { x: center.x, y: center.y + offset }, { x: center.x, y: center.y - offset });
    }
    return result;
  }

  private teleportNear(player: Tile): Tile | undefined {
    const candidates = this.diamond(player, 3).filter(tile =>
      distance(tile, player) >= 2 && this.arena.canTeleport(tile));
    if (!candidates.length) return undefined;
    return candidates[(this.turn * 7) % candidates.length];
  }

  private paint(tiles: Tile[], impact: boolean): void {
    this.warning.clear();
    for (const [index, tile] of tiles.entries()) {
      const x = tile.x * 32;
      const y = tile.y * 32;
      const fill = this.phase === 4 ? 0xed65fd : this.phase === 3 ? 0xab51e7 : 0x53cce7;
      this.warning.fillStyle(fill, impact ? 0.65 : 0.17).fillRect(x + 1, y + 1, 30, 30);
      this.warning.lineStyle(1, impact ? 0xf1ffff : 0xbbf1ff, impact ? 0.95 : 0.73).strokeRect(x + 1, y + 1, 30, 30);
      this.warning.lineBetween(x + 13, y + 16, x + 19, y + 16).lineBetween(x + 16, y + 13, x + 16, y + 19);
      if (!impact || index % 3 !== 0) continue;
      const scene = this.arena.scene;
      const spark = scene.add.sprite(x + 16, y + 13, 'velak-chamas', this.phase === 1 ? 3 : index % 3)
        .setScale(0.7).setDepth(1516).setBlendMode(Phaser.BlendModes.ADD);
      scene.tweens.add({ targets: spark, y: spark.y - 12, alpha: 0, duration: 350, onComplete: () => spark.destroy() });
    }
  }
}
