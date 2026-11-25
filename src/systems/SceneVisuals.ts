import Phaser from 'phaser';
import { Direction } from 'grid-engine';
import { attackBodyFrame, localHeroSkin } from '../config/weaponArt';
import { movimento, tileSize } from '../config/movimento';
import { visual } from '../config/visual';
import type { Tile } from '../systems/progress';
import type { CombatCue } from './CombatAudio';

const hero = 'player';
const distance = (a: Tile, b: Tile) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const neighbors = ({ x, y }: Tile): Tile[] => [
  { x, y: y - 1 }, { x: x - 1, y }, { x, y: y + 1 }, { x: x + 1, y }
];

export interface SceneVisualsHost {
  scene: Phaser.Scene;
  sprites: Map<string, Phaser.GameObjects.Sprite>;
  gridEngine: {
    getFacingDirection(id: string): Direction;
    isMoving(id: string): boolean;
    getPosition(id: string): Tile;
  };
  walks: Map<string, {
    update(delta: number, moving: boolean, direction: Direction, skin: string, performing: boolean): any;
    reset(): void;
  }>;
  performing: Map<string, number>;
  heroMovement: { invulnerableUntil: number };
  playerCombat: { attack: any };
  player: Phaser.GameObjects.Sprite;
  progress: { mapa: string; equipamento: Record<string, string> };
  atmosphere: {
    footstep(scene: Phaser.Scene, tile: Tile): void;
    draw(time: number, worldView: any, sprites: Map<string, Phaser.GameObjects.Sprite>, quality: any): void;
  };
  cameras: { main: { worldView: any } };
  graphics: { quality: any };
  playTime: number;
  flying: boolean;
  transitioning: boolean;
  playing: boolean;
  walkingOnDirt: boolean;
  setWalkingOnDirt(value: boolean): void;
  heroEquipment: { update(player: Phaser.GameObjects.Sprite, equipamento: any, direction: Direction, attack: any): void };
  sceneAudio: { playCombat(cue: CombatCue, detune?: number, pan?: number): void };
  movimento: { footstepPan: number };
  guests: Map<string, { update(now: number, delta: number): void }>;
}

/** Animação de sprites, profundidade, passos, ataques e atmosfera do mundo. */
export class SceneVisuals {
  constructor(private readonly host: SceneVisualsHost) {}

  updateMovementVisuals(time: number, delta: number): void {
    const { host } = this;
    for (const [id, sprite] of host.sprites) {
      const depth = Math.round(sprite.y + sprite.height * (1 - sprite.originY));
      if (sprite.depth !== depth) sprite.setDepth(depth);
      const direction = host.gridEngine.getFacingDirection(id);
      const isHero = id === hero;
      const walk = host.walks.get(id);
      if (isHero && host.flying) walk?.reset();
      const moving = host.gridEngine.isMoving(id);
      const contact = walk?.update(delta, moving, direction,
        isHero ? localHeroSkin : sprite.texture.key, host.performing.has(id) || (isHero && Boolean(host.playerCombat.attack)));
      if (isHero) this.applyHeroAttackBody();
      if (!isHero || !host.playing || host.transitioning || host.flying) continue;
      const ground = host.progress.mapa === 'cidade';
      if (ground && host.walkingOnDirt !== moving) {
        host.walkingOnDirt = moving;
        host.atmosphere.footstep(host.scene, host.gridEngine.getPosition(hero));
      }
      if (contact && host.playTime >= host.heroMovement.invulnerableUntil) {
        host.sceneAudio.playCombat(ground ? 'passo-terra' : 'passo-pedra', contact < 0 ? -65 : 35, contact * host.movimento.footstepPan);
      }
    }
    const now = performance.now();
    for (const guest of host.guests.values()) guest.update(now, delta);
    host.heroEquipment.update(host.player, host.progress.equipamento, host.gridEngine.getFacingDirection(hero), host.playerCombat.attack);
    host.atmosphere.draw(time, host.cameras.main.worldView, host.sprites, host.graphics.quality);
  }

  private applyHeroAttackBody(): void {
    const { host } = this;
    const attack = host.playerCombat.attack;
    if (!attack) return;
    const frame = attackBodyFrame(attack.art, attack.direction, attack.phase);
    if (host.player.texture.key !== 'cavaleiro-ataques') host.player.setTexture('cavaleiro-ataques', frame).setOrigin(0);
    else if (Number(host.player.frame.name) !== frame) host.player.setFrame(frame);
  }
}
