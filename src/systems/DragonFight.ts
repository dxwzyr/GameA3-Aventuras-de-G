import Phaser from 'phaser';
import type { CombatCue } from './CombatAudio';
import type { Monster } from '../entities/Monster';
import type { Tile } from './progress';

const key = (tile: Tile) => `${tile.x},${tile.y}`;
const gap = (a: Tile, b: Tile) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

interface DragonArena {
  scene: Phaser.Scene;
  dragon: Monster;
  playerTile: () => Tile;
  damage: (amount: number) => void;
  announce: (message: string) => void;
  sound: (cue: CombatCue) => void;
}

export class DragonFight {
  private nextAttack = 0;
  private impactAt = 0;
  private clearAt = 0;
  private tiles: Tile[] = [];
  private hitTiles = new Set<string>();
  private readonly effect: Phaser.GameObjects.Graphics;
  private turn = 0;
  private attackPhase = 1;
  phase = 1;
  active = false;

  constructor(private readonly arena: DragonArena) {
    this.effect = arena.scene.add.graphics().setDepth(15);
  }

  update(now: number): void {
    const { dragon, playerTile, damage, announce, sound } = this.arena;
    const tile = playerTile();
    if (!this.active) {
      if (gap(tile, dragon.spawn) > dragon.stats.sight) return;
      this.active = true;
      this.nextAttack = now + 800;
      announce('Varkhaz despertou. Saia dos tiles marcados!');
    }
    if (this.phase === 1 && dragon.vida <= dragon.stats.health / 2) {
      this.phase = 2;
      announce('Fase 2: Varkhaz entrou em fúria!');
    }
    if (this.impactAt && now >= this.impactAt) {
      this.impactAt = 0;
      this.paint(true);
      this.clearAt = now + 330;
      dragon.sprite.play('dragao-fire');
      sound('fogo-varkhaz');
      if (this.hitTiles.has(key(tile))) damage(this.attackPhase === 2 ? dragon.stats.damage + 5 : dragon.stats.damage);
      return;
    }
    if (this.clearAt && now >= this.clearAt) {
      this.clearAt = 0;
      this.effect.clear();
      if (dragon.vida > 0) dragon.sprite.play('dragao-idle');
    }
    if (this.impactAt || now < this.nextAttack) return;

    this.turn++;
    this.attackPhase = this.phase;
    const ring = this.phase === 2 && this.turn % 2 === 0;
    const center = ring ? dragon.spawn : tile;
    const radius = ring ? 3 : this.phase === 2 ? 2 : 1;
    this.tiles = [];
    this.hitTiles.clear();
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (Math.abs(dx) + Math.abs(dy) > radius) continue;
        const target = { x: center.x + dx, y: center.y + dy };
        this.tiles.push(target);
        this.hitTiles.add(key(target));
      }
    }
    this.impactAt = now + (this.phase === 2 ? 850 : 1150);
    this.nextAttack = now + (this.phase === 2 ? 2450 : 3200);
    announce(ring ? 'Onda de brasas: afaste-se do dragão!' : 'Sopro de fogo: saia da área marcada!');
    this.paint(false);
    sound('aviso-varkhaz');
  }

  clear(): void {
    this.effect.destroy();
    this.active = false;
  }

  private paint(impact: boolean): void {
    this.effect.clear();
    for (const tile of this.tiles) {
      const x = tile.x * 32;
      const y = tile.y * 32;
      this.effect.fillStyle(impact ? 0xffa238 : 0xb91f12, impact ? 0.8 : 0.42)
        .fillRect(x + 1, y + 1, 30, 30);
      this.effect.lineStyle(2, impact ? 0xffe3aa : 0xff874d, 1)
        .strokeRect(x + 1, y + 1, 30, 30);
      if (impact) {
        const ember = this.arena.scene.add.image(x + 16, y + 16, 'arte-impacto')
          .setDisplaySize(29, 20).setDepth(16).setBlendMode(Phaser.BlendModes.ADD);
        this.arena.scene.tweens.add({ targets: ember, alpha: 0, duration: 320, onComplete: () => ember.destroy() });
      }
    }
  }
}
