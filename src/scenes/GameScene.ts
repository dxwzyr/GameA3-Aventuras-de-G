import Phaser from 'phaser';
import GridEngine, { Direction, NumberOfDirections, directionFromPos } from 'grid-engine';
import { OnlineSession, type OnlinePlayer } from '../systems/online';
import { HeroEquipment } from '../entities/HeroEquipment';
import { attackBodyFrame, localHeroSkin, visualWeapon, weaponArt, type WeaponArtId } from '../config/weaponArt';
import { Monster } from '../entities/Monster';
import { directions, idleFrame, registerAnimations } from '../entities/warrior';
import { getItem, items, stock, swordLoot, type Item, type Slot, type Shop } from '../config/items';
import { showItemIcon, tickItemIcons } from '../systems/SwordAura';
import { maxMana, maxVida, newProgress, requiredXp, storeProgress, type Progress, type Tile } from '../systems/progress';

import { isEnemy, isMap, maps, type MapId } from '../config/world';
import { ammoIds, ammoLimit, ammunition, isAmmo, type AmmoId } from '../config/ranged';
import { readGraphics, readSoundMuted, saveSoundMuted } from '../systems/settings';
import { clearShot } from '../systems/lineOfSight';
import { VelakFight } from '../systems/VelakFight';
import { VelakMusic } from '../systems/VelakMusic';
import { CombatAudio, type CombatCue } from '../systems/CombatAudio';
import { DragonFight } from '../systems/DragonFight';
import { VarkhazMusic } from '../systems/VarkhazMusic';
import { WorldAtmosphere } from '../systems/WorldAtmosphere';
import { TileAnimation } from '../systems/TileAnimation';
import { visual } from '../config/visual';
import { movimento, tileSize } from '../config/movimento';
import { WalkAnimator } from '../systems/WalkAnimator';
import { GuestMotion } from '../systems/GuestMotion';
import type { GameEventBus } from '../systems/GameEventBus';

const hero = 'player';
const distance = (a: Tile, b: Tile) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const faceTile = (from: Tile, to: Tile) => Math.abs(to.x - from.x) >= Math.abs(to.y - from.y)
  ? to.x >= from.x ? Direction.RIGHT : Direction.LEFT
  : to.y >= from.y ? Direction.DOWN : Direction.UP;
const neighbors = ({ x, y }: Tile) => [{ x, y: y - 1 }, { x: x - 1, y }, { x, y: y + 1 }, { x: x + 1, y }];
const movementKeys = {
  UP: Direction.UP, W: Direction.UP, LEFT: Direction.LEFT, A: Direction.LEFT,
  DOWN: Direction.DOWN, S: Direction.DOWN, RIGHT: Direction.RIGHT, D: Direction.RIGHT
};
const movementEntries = Object.entries(movementKeys);
const { walkSpeed, controlBuffer } = movimento;
const attackInterval = 500;
const slashAngles: Partial<Record<Direction, number>> = { down: 90, up: -90, right: 0, left: 180 };
interface HeroAttack {
  direction: Direction;
  weapon?: WeaponArtId;
  art: WeaponArtId;
  start: number;
  phase: number;
  impact?: (art: WeaponArtId) => void;
}

interface Destination {
  tile: Tile;
  destination: MapId;
  arrival?: Tile;
}

interface RunOptions {
  progress?: Progress;
  messages?: string[];
  muted?: boolean;
  dev?: boolean;
}

interface AttackInput {
  expires: number;
  aim?: Tile;
  clicked?: Monster;
}

interface Drop {
  id: string;
  tile: Tile;
  marker: Phaser.GameObjects.Container;
}

export class GameScene extends Phaser.Scene {
  declare gridEngine: GridEngine;
  progress!: Progress;
  location = '';
  playing = false;
  muted = false;
  onlineStatus = '';
  private online?: OnlineSession;
  private guests = new Map<string, GuestMotion>();
  private walks = new Map<string, WalkAnimator>();
  messages: string[] = [];
  private sprites = new Map<string, Phaser.GameObjects.Sprite>();
  private monsters = new Map<string, Monster>();
  private drops = new Set<Drop>();
  private performing = new Map<string, number>();
  private heroEquipment!: HeroEquipment;
  private player!: Phaser.GameObjects.Sprite;
  private marker!: Phaser.GameObjects.Graphics;
  private target?: Monster;
  private merchants = new Map<Shop, Tile>();
  private portals: Destination[] = [];
  private board!: Phaser.Tilemaps.Tilemap;
  private dragon?: Monster;
  private dragonFight?: DragonFight;
  private varkhazMusic?: VarkhazMusic;
  private velak?: Monster;
  private velakFight?: VelakFight;
  private velakMusic?: VelakMusic;
  devMode = false;
  flying = false;
  private nextFlight = 0;
  private heldMovement: string[] = [];
  private pendingMove?: { direction: Direction; expires: number };
  private pendingDodge = 0;
  private pendingAttack?: AttackInput;
  private nextDodge = 0;
  private dashing = false;
  private evadeUntil = 0;
  private stepEndsAtPortal = false;
  private walkingOnDirt = false;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private nextAttack = 0;
  private heroAttack?: HeroAttack;
  private music?: Phaser.Sound.BaseSound;
  private tileAnimation!: TileAnimation;
  readonly graphics = readGraphics();
  private lastBossPhase = 0;
  private combatAudio!: CombatAudio;
  private atmosphere!: WorldAtmosphere;
  private transitioning = false;
  private playTime = 0;

  constructor() { super('Game'); }

  create(data: RunOptions = {}): void {
    this.playing = Boolean(data.progress);
    this.progress = data.progress ?? newProgress();
    this.messages = data.messages ?? [];
    this.muted = data.muted ?? readSoundMuted();
    this.playTime = 0;
    this.lastBossPhase = 0;
    this.combatAudio = new CombatAudio(this);
    this.transitioning = false;
    this.sprites.clear();
    this.guests.clear();
    this.onlineStatus = '';
    this.monsters.clear();
    this.drops.clear();
    this.performing.clear();
    this.target = undefined;
    this.merchants.clear();
    this.portals = [];
    this.dragon = undefined;
    this.dragonFight = undefined;
    this.varkhazMusic = undefined;
    this.velak = undefined;
    this.velakFight = undefined;
    this.velakMusic = undefined;
    this.devMode = data.dev === true;
    this.flying = false;
    this.nextFlight = 0;
    this.heldMovement = [];
    this.pendingMove = undefined;
    this.pendingDodge = 0;
    this.pendingAttack = undefined;
    this.nextDodge = 0;
    this.dashing = false;
    this.evadeUntil = 0;
    this.walks.clear();
    this.stepEndsAtPortal = false;
    this.walkingOnDirt = false;
    this.nextAttack = 0;
    this.heroAttack = undefined;
    this.location = maps[this.progress.mapa];

    registerAnimations(this);
    const map = this.make.tilemap({ key: this.progress.mapa });
    this.board = map;
    this.add.image(0, 0, `fundo-${this.progress.mapa}`).setOrigin(0).setDepth(-100);
    const vale = map.addTilesetImage('vale')!;
    const cenarios = map.addTilesetImage('cenarios')!;
    // O Grid Engine bloqueia posições sem tile. A base invisível cobre as lacunas da decoração.
    map.createBlankLayer('base-logica', vale)!.fill(vale.firstgid).setVisible(false);
    const chao = map.createLayer('chao', [vale, cenarios])!.setDepth(-90);
    map.createLayer('objetos', vale)!.setVisible(false);
    const acima = map.createLayer('acima', cenarios)!.setDepth(1300);
    this.tileAnimation = new TileAnimation(cenarios, [chao, acima]);
    const aspecto = visual[this.progress.mapa];
    document.documentElement.style.setProperty('--cor-borda', aspecto.border);
    this.atmosphere = new WorldAtmosphere(this, aspecto, map.widthInPixels, map.heightInPixels, acima, cenarios);

    const spawn = this.objectTile(map.findObject('spawns', obj => obj.name === hero)!);
    const saved = this.progress.posicao;
    const occupied = (layer: string, position: Tile) => map.getObjectLayer(layer)?.objects
      .some(object => distance(position, this.objectTile(object)) === 0);
    const canResume = saved && saved.x >= 0 && saved.y >= 0 && saved.x < map.width && saved.y < map.height
      && !map.getTileAt(saved.x, saved.y, false, 'objetos')?.properties.ge_collide
      && !occupied('npcs', saved) && !occupied('monstros', saved) && !occupied('portais', saved);

    this.player = this.actor(hero, localHeroSkin);
    this.heroEquipment = new HeroEquipment(this);
    this.gridEngine.create(map, {
      numberOfDirections: NumberOfDirections.FOUR,
      characters: [{ id: hero, sprite: this.player, startPosition: canResume ? saved : spawn, speed: walkSpeed, offsetY: 1 }]
    });
    this.gridEngine.turnTowards(hero, Direction.DOWN);

    for (const object of map.getObjectLayer('monstros')?.objects ?? []) {
      const species = object.name;
      if (!isEnemy(species)) continue;
      const tile = this.objectTile(object);
      if (species === 'dragao' && this.progress.dragaoDerrotado) {
        if (this.progress.brasaPendente) this.drop(items.brasa, tile);
        if (this.progress.fogoPendente) this.drop(items['espada-fogo-dourado'], { x: tile.x + 1, y: tile.y });
        continue;
      }
      if (species === 'velak' && this.progress.velakDerrotado) {
        if (this.progress.sonhoPendente) this.drop(items['adaga-sonho'], tile);
        continue;
      }
      const id = `monstro-${object.id}`;
      const boss = species === 'dragao' || species === 'velak';
      const sprite = this.actor(id, species === 'velak' ? 'velak-corpo' : species);
      const monster = new Monster(id, species, sprite, tile);
      this.monsters.set(id, monster);
      this.gridEngine.addCharacter({ id, sprite, startPosition: tile, speed: monster.stats.speed, offsetY: boss ? 12 : 1 });
      this.gridEngine.turnTowards(id, Direction.DOWN);
      if (species === 'dragao') {
        sprite.play('dragao-idle');
        this.dragon = monster;
        this.varkhazMusic = new VarkhazMusic(this, this.muted);
        this.dragonFight = new DragonFight({
          scene: this,
          dragon: monster,
          playerTile: () => this.position,
          damage: amount => this.hurtPlayer(amount),
          announce: message => this.say(message),
          sound: cue => this.playCombat(cue),
          bossTile: () => this.gridEngine.getPosition(id),
          moving: () => this.gridEngine.isMoving(id),
          approach: (target, speed) => this.approachTile(id, target, speed),
          halt: () => this.gridEngine.stopMovement(id),
          awaken: () => {
            this.music?.destroy();
            this.music = undefined;
            this.varkhazMusic?.start();
          }
        });
      }
      if (species === 'velak') {
        this.velak = monster;
        this.velakMusic = new VelakMusic(this, this.muted);
        this.velakFight = new VelakFight({
          scene: this,
          boss: monster,
          playerTile: () => this.position,
          bossTile: () => this.gridEngine.getPosition(id),
          walkable: tile => this.isWalkable(tile),
          canTeleport: tile => this.isWalkable(tile) && distance(tile, this.position) > 0 && this.isLandingTile(tile),
          teleport: tile => this.gridEngine.setPosition(id, tile),
          damage: amount => this.hurtPlayer(amount),
          say: message => this.say(message),
          sound: cue => this.playCombat(cue),
          music: phase => {
            this.music?.destroy();
            this.music = undefined;
            this.velakMusic?.setPhase(phase);
          }
        });
      }
      sprite.setInteractive(boss
        ? new Phaser.Geom.Rectangle(10, 4, 140, sprite.height - 16)
        : new Phaser.Geom.Rectangle(9, 4, 46, 48), Phaser.Geom.Rectangle.Contains);
    }

    for (const object of map.getObjectLayer('npcs')?.objects ?? []) {
      const tile = this.objectTile(object);
      const id = object.name;
      const shop = id === 'ferreiro' || id === 'mercador' ? id : undefined;
      if (shop) this.merchants.set(shop, tile);
      const name = id === 'ferreiro' ? 'BRAM - ARMAS' : id === 'mercador' ? 'ALDA - ITENS' : 'GUARDA';
      const sprite = this.actor(id, id === 'ferreiro' ? 'ferreiro' : 'guarda');
      this.gridEngine.addCharacter({ id, sprite, startPosition: tile, offsetY: 1 });
      sprite.play(id === 'ferreiro' ? 'ferreiro-idle' : 'guarda-idle');
      this.placeSign(tile, name, -39);
      sprite.setInteractive({ useHandCursor: true }).on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        if (this.playing && pointer.leftButtonDown()) {
          if (shop) this.interact(shop);
          else if (distance(this.position, tile) === 1) this.say('Guarda: a estrada ao norte leva à cripta.');
        }
      });
    }

    for (const stairs of map.getObjectLayer('portais')?.objects ?? []) {
      const properties = new Map<string, unknown>(
        (stairs.properties ?? []).map((prop: { name: string; value: unknown }) => [prop.name, prop.value]));
      const destination = properties.get('destino');
      if (!isMap(destination)) continue;
      const tile = this.objectTile(stairs);
      const x = properties.get('chegadaX');
      const y = properties.get('chegadaY');
      const arrival = typeof x === 'number' && typeof y === 'number' ? { x, y } : undefined;
      this.portals.push({ tile, destination, arrival });
      const start = properties.get('trilhaInicio');
      if (typeof start === 'number') this.markTrail(tile, start, stairs.name);
      else {
        const ring = this.add.ellipse(tile.x * tileSize + 16, tile.y * tileSize + 16, 27, 13, 0xe29d42, 0.32)
          .setStrokeStyle(1, 0xf0cd89).setDepth(12);
        this.tweens.add({
          targets: ring, scaleX: 1.16, scaleY: 1.16, alpha: 0.55,
          duration: 900, ease: 'Sine.InOut', yoyo: true, repeat: -1
        });
        this.placeSign(tile, stairs.name.toUpperCase(), 17);
      }
    }

    this.marker = this.add.graphics().setDepth(1510).setVisible(false);
    for (const x of [-15, 15]) for (const y of [-15, 15]) {
      this.marker.fillStyle(0x321928).fillRect(x - 2, y - 2, 5, 5);
      this.marker.fillStyle(0xffad57)
        .fillRect(Math.min(x, x - Math.sign(x) * 6), y - 1, 7, 2)
        .fillRect(x - 1, Math.min(y, y - Math.sign(y) * 6), 2, 7);
    }
    this.cameras.main.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
    this.cameras.main.startFollow(this.player, true, 1, 1, -32, -32);
    const fitWorld = ({ width, height }: Phaser.Structs.Size) => {
      const view = Math.min(width / 540, height / 304);
      const cover = Math.max(width / map.widthInPixels, height / map.heightInPixels);
      this.cameras.main.setZoom(Math.max(1, Math.floor(view), Math.ceil(cover)));
    };
    fitWorld(this.scale.gameSize);
    this.scale.on(Phaser.Scale.Events.RESIZE, fitWorld);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off(Phaser.Scale.Events.RESIZE, fitWorld));

    for (const [id, sprite] of this.sprites) this.walks.set(id, new WalkAnimator(sprite));
    const step = this.gridEngine.positionChangeStarted().subscribe(({ charId, enterTile }) => {
      if (charId !== hero) return;
      if (this.pendingMove?.direction === this.gridEngine.getFacingDirection(hero)) this.pendingMove = undefined;
      this.stepEndsAtPortal = this.portals.some(({ tile, destination }) =>
        tile.x === enterTile.x && tile.y === enterTile.y &&
        (destination !== 'sonho' || this.progress.dragaoDerrotado || this.devMode));
    });

    const finished = this.gridEngine.positionChangeFinished().subscribe(({ charId }) => {
      if (charId === hero && this.dashing) this.finishDodge();
    });

    this.keys = this.input.keyboard!.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D,E,F1,F2,F3,F4,T,SPACE,SHIFT', true) as typeof this.keys;
    const acceptsHotkey = () => this.playing && !this.transitioning && !this.uiBlocksMovement();
    for (const [key, direction] of movementEntries) {
      this.keys[key].on('down', () => {
        if (!acceptsHotkey()) return;
        this.heldMovement = this.heldMovement.filter(held => held !== key);
        this.heldMovement.push(key);
        this.pendingMove = { direction, expires: this.playTime + controlBuffer };
      });
      this.keys[key].on('up', () => { this.heldMovement = this.heldMovement.filter(held => held !== key); });
    }
    this.keys.SPACE.on('down', () => {
      if (acceptsHotkey()) this.queueAttack();
    });
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer, hits: Phaser.GameObjects.GameObject[]) => {
      if (pointer.button !== 0 || !acceptsHotkey()) return;
      const clicked = [...this.monsters.values()].find(monster => monster.sprite === hits[0]);
      // O clique em um mercador ou item no chão mantém a interação original.
      if (hits.length && !clicked) return;
      const point = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      this.queueAttack({ x: Math.floor(point.x / tileSize), y: Math.floor(point.y / tileSize) }, clicked);
    });
    this.keys.SHIFT.on('down', () => {
      if (acceptsHotkey()) this.pendingDodge = this.playTime + controlBuffer;
    });
    this.keys.T.on('down', () => { if (acceptsHotkey()) this.cycleAmmo(); });
    this.keys.E.on('down', () => { if (acceptsHotkey()) this.interact(); });
    for (let index = 0; index < 4; index++) {
      this.keys[`F${index + 1}`].on('down', () => { if (acceptsHotkey()) this.useAbility(index); });
    }
    this.time.addEvent({ delay: 10000, loop: true, callback: this.save, callbackScope: this });
    this.time.addEvent({ delay: 2200, loop: true, callback: this.recover, callbackScope: this });
    const save = () => this.save();
    const visibility = () => { if (document.hidden) this.save(); };
    const hide = () => {
      this.combatAudio.stop();
      Object.values(this.keys).forEach(key => key.reset());
      this.heldMovement = [];
      this.pendingMove = undefined;
      this.pendingAttack = undefined;
      this.pendingDodge = 0;
    };
    this.events.on(Phaser.Scenes.Events.PRE_UPDATE, this.continueHeroStep, this);
    this.events.on(Phaser.Scenes.Events.POST_UPDATE, this.updateMovementVisuals, this);
    window.addEventListener('pagehide', save);
    window.addEventListener('beforeunload', save);
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('blur', hide);
    this.events.on(Phaser.Scenes.Events.PAUSE, hide);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.PRE_UPDATE, this.continueHeroStep, this);
      this.events.off(Phaser.Scenes.Events.POST_UPDATE, this.updateMovementVisuals, this);
      step.unsubscribe();
      finished.unsubscribe();
      window.removeEventListener('pagehide', save);
      window.removeEventListener('beforeunload', save);
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('blur', hide);
      this.events.off(Phaser.Scenes.Events.PAUSE, hide);
      this.music?.destroy();
      this.music = undefined;
      this.velakMusic?.stop();
      this.varkhazMusic?.stop();
      this.combatAudio.stop();
      this.online?.close();
      this.online = undefined;
    });

    this.scene.launch('UI', { world: this });
    if (this.playing) {
      this.cameras.main.fadeIn(240, 12, 13, 19);
      this.startMusic();
      const endpoint = import.meta.env.VITE_ONLINE_URL;
      if (endpoint && !this.devMode) {
        this.online = new OnlineSession(players => this.showGuests(players), status => { this.onlineStatus = status; });
        void this.online.connect(endpoint, this.progress.mapa);
      }
    }
  }

  start(progress: Progress, dev = false): void {
    this.changeScene(progress, [dev ? 'Sessão de teste isolada. F8 abre o painel.' : 'Encontre a loja e a forja na vila. Siga ao norte para a cripta.'], dev);
  }

  startDev(): void {
    const progress = newProgress();
    progress.ouro = 9999;
    this.start(progress, true);
  }

  returnToMenu(): void {
    if (!this.playing || this.transitioning) return;
    this.save();
    this.changeScene(undefined, [], false);
  }

  devTravel(destination: MapId): void {
    if (!this.devMode || this.transitioning) return;
    if (destination === 'cume') {
      this.progress.dragaoDerrotado = false;
      this.progress.brasaPendente = false;
    }
    if (destination === 'sonho') {
      this.progress.velakDerrotado = false;
      this.progress.sonhoPendente = false;
    }
    this.restoreHero();
    const entrance = destination === 'sonho' ? { x: 21, y: 15 } : destination === 'cume' ? { x: 22, y: 15 } : null;
    this.travel(destination, entrance);
  }

  devItem(id: string, equipNow: boolean): string {
    if (!this.playing || !this.devMode || this.transitioning) return '';
    const item = getItem(id);
    if (!item) return '';
    const bag = this.progress.mochila;
    if (equipNow) {
      const previous = this.progress.equipamento[item.tipo];
      if (previous !== id) {
        const owned = bag.indexOf(id);
        const slot = owned >= 0 ? owned : bag.indexOf(null);
        if (slot >= 0) bag[slot] = previous ?? null;
        this.progress.equipamento[item.tipo] = id;
      }
      if (item.disparo) {
        const compatible = ammoIds.filter(ammo => ammunition[ammo].family === item.disparo?.family);
        for (const ammo of compatible) this.progress.municao[ammo] = Math.max(this.progress.municao[ammo] ?? 0, 30);
        this.progress.municaoAtiva = this.selectedAmmo;
      }
      this.playSound('item');
      return item.disparo ? 'Equipado. Munições compatíveis carregadas.' : 'Equipado.';
    }
    const slot = bag.indexOf(null);
    if (slot < 0) return 'A mochila está cheia.';
    bag[slot] = id;
    this.playSound('item');
    return 'Adicionado à mochila.';
  }

  devAmmo(id: string): string {
    if (!this.playing || !this.devMode || this.transitioning || !isAmmo(id)) return '';
    const current = this.progress.municao[id] ?? 0;
    const added = Math.min(30, ammoLimit - current);
    this.progress.municao[id] = current + added;
    if (this.rangedWeapon?.family === ammunition[id].family) {
      this.progress.municaoAtiva = id;
    }
    if (added === 0) return 'A munição já está no limite.';
    this.playSound('item');
    return `+${added} munições no estoque de teste.`;
  }

  restoreHero(): void {
    if (!this.devMode) return;
    this.progress.vida = maxVida(this.progress.nivel);
    this.progress.mana = maxMana;
  }

  toggleFlight(): boolean {
    if (!this.devMode || this.transitioning) return false;
    if (this.flying && !this.isLandingTile(this.position)) {
      const landing = this.findLandingTile(this.position);
      if (!landing) return true;
      this.gridEngine.setPosition(hero, landing);
    }
    this.flying = !this.flying;
    if (!this.flying && this.progress.mapa === 'cidade') this.atmosphere.footstep(this, this.position);
    this.walkingOnDirt = false;
    this.walks.get(hero)?.reset();
    this.selectTarget();
    this.gridEngine.stopMovement(hero);
    if (this.dashing) this.finishDodge();
    this.player.setTint(this.flying ? 0xc3f6ff : 0xffffff);
    this.gridEngine.setOffsetY(hero, this.flying ? -17 : 1);
    return this.flying;
  }

  private findLandingTile(position: Tile): Tile | undefined {
    let nearest: Tile | undefined;
    let bestDistance = Infinity;
    for (let y = 0; y < this.board.height; y++) {
      for (let x = 0; x < this.board.width; x++) {
        const tile = { x, y };
        const gap = distance(position, tile);
        if (gap >= bestDistance || !this.isLandingTile(tile)) continue;
        nearest = tile;
        bestDistance = gap;
      }
    }
    return nearest;
  }

  private isWalkable(tile: Tile): boolean {
    return tile.x >= 0 && tile.x < this.board.width && tile.y >= 0 && tile.y < this.board.height
      && !this.gridEngine.isTileBlocked(tile);
  }

  private isLandingTile(tile: Tile): boolean {
    return this.isWalkable(tile) && this.gridEngine.getCharactersAt(tile).every(id => id === hero)
      && !this.portals.some(portal => distance(tile, portal.tile) === 0);
  }

  private movementDirection(): Direction | undefined {
    if (this.pendingMove && this.pendingMove.expires >= this.playTime) return this.pendingMove.direction;
    const key = this.heldMovement.at(-1);
    return key && this.keys[key].isDown ? movementKeys[key as keyof typeof movementKeys] : undefined;
  }

  private continueHeroStep(): void {
    if (!this.playing || this.transitioning || this.flying || this.stepEndsAtPortal ||
        !this.gridEngine.isMoving(hero) || this.uiBlocksMovement()) return;
    const now = this.playTime;
    const attack = this.pendingAttack;
    if (this.pendingDodge > now ||
        (attack && attack.expires >= now && now >= this.nextAttack)) return;
    const direction = this.movementDirection();
    // O Grid Engine usa este impulso na divisa e aplica o delta restante ao próximo tile.
    if (direction) this.gridEngine.move(hero, direction);
  }

  private updateMovementVisuals(time: number, delta: number): void {
    for (const [id, sprite] of this.sprites) {
      const depth = Math.round(sprite.y + sprite.height * (1 - sprite.originY));
      if (sprite.depth !== depth) sprite.setDepth(depth);
      const direction = this.gridEngine.getFacingDirection(id);
      const isHero = id === hero;
      const walk = this.walks.get(id);
      if (isHero && this.flying) walk?.reset();
      const moving = this.gridEngine.isMoving(id);
      const contact = walk?.update(delta, moving, direction,
        isHero ? localHeroSkin : sprite.texture.key, this.performing.has(id) || (isHero && Boolean(this.heroAttack)));
      if (isHero) this.applyHeroAttackBody();
      if (!isHero || !this.playing || this.transitioning || this.flying) continue;
      const ground = this.progress.mapa === 'cidade';
      if (ground && this.walkingOnDirt !== moving) {
        this.walkingOnDirt = moving;
        this.atmosphere.footstep(this, this.position);
      }
      if (contact && this.playTime >= this.evadeUntil) {
        this.playCombat(ground ? 'passo-terra' : 'passo-pedra', contact < 0 ? -65 : 35, contact * movimento.footstepPan);
      }
    }
    const now = performance.now();
    for (const guest of this.guests.values()) guest.update(now, delta);
    this.heroEquipment.update(this.player, this.progress.equipamento, this.gridEngine.getFacingDirection(hero), this.heroAttack);
    this.atmosphere.draw(time, this.cameras.main.worldView, this.sprites, this.graphics.quality);
  }

  private applyHeroAttackBody(): void {
    const attack = this.heroAttack;
    if (!attack) return;
    const frame = attackBodyFrame(attack.art, attack.direction, attack.phase);
    if (this.player.texture.key !== 'cavaleiro-ataques') this.player.setTexture('cavaleiro-ataques', frame).setOrigin(0);
    else if (Number(this.player.frame.name) !== frame) this.player.setFrame(frame);
  }

  private dodge(direction: Direction): boolean {
    if (this.flying || this.playTime < this.nextDodge) return false;
    const target = this.stepInDirection(direction);
    if (!target || !this.isWalkable(target) || this.gridEngine.isBlocked(target)) return false;
    this.nextDodge = this.playTime + 650;
    this.evadeUntil = this.playTime + movimento.dodgeInvulnerability;
    this.dashing = true;
    this.gridEngine.setSpeed(hero, movimento.dodgeSpeed);
    this.gridEngine.move(hero, direction);
    this.playCombat('esquiva');
    const trace = this.add.sprite(this.player.x, this.player.y, this.player.texture.key, this.player.frame.name)
      .setOrigin(0).setDepth(this.player.depth - 1).setTint(0xbedfff).setAlpha(0.55);
    this.tweens.add({ targets: trace, alpha: 0, duration: 180, onComplete: () => trace.destroy() });
    return true;
  }

  private finishDodge(): void {
    // Só o primeiro tile usa a velocidade de esquiva, inclusive se o movimento continuar.
    this.dashing = false;
    this.gridEngine.setSpeed(hero, walkSpeed);
  }

  private stepInDirection(direction: Direction): Tile | undefined {
    return neighbors(this.position)[[Direction.UP, Direction.LEFT, Direction.DOWN, Direction.RIGHT].indexOf(direction)];
  }

  private moveHero(direction: Direction, now: number): void {
    if (this.gridEngine.isMoving(hero)) return;
    if (!this.flying) {
      this.gridEngine.move(hero, direction);
      return;
    }
    if (now < this.nextFlight) return;
    const tile = this.stepInDirection(direction);
    if (!tile || tile.x < 0 || tile.y < 0 || tile.x >= this.board.width || tile.y >= this.board.height) return;
    this.nextFlight = now + 64;
    this.gridEngine.setPosition(hero, tile);
    this.gridEngine.turnTowards(hero, direction);
  }

  get position(): Tile { return this.gridEngine.getPosition(hero); }

  get minimap(): { width: number; height: number; markers: { tile: Tile; color: number }[] } {
    return {
      width: this.board.width,
      height: this.board.height,
      markers: [
        ...this.portals.map(({ tile }) => ({ tile, color: 0xf7bc58 })),
        ...[...this.merchants.values()].map(tile => ({ tile, color: 0x9be497 })),
        ...[...this.monsters.values()].map(monster => ({
          tile: this.gridEngine.getPosition(monster.id), color: this.isBoss(monster) ? 0xff833d : 0xf05e54
        })),
        { tile: this.position, color: 0xfaf8e0 }
      ]
    };
  }

  private isBoss(monster?: Monster): boolean {
    return monster?.species === 'dragao' || monster?.species === 'velak';
  }

  get bossStatus(): { id: 'velak' | 'dragao'; life: number; total: number; phase: number } | undefined {
    if (this.velak && this.velakFight?.active) {
      // A barra de Velak é por fase: zera, enche de novo na troca e só a fase 4 vale a morte.
      return { id: 'velak', life: this.velakFight.displayLife, total: this.velakFight.phaseTotal, phase: this.velakFight.phase };
    }
    if (this.dragon && this.dragonFight?.active) {
      return { id: 'dragao', life: this.dragon.vida, total: this.dragon.stats.health, phase: this.dragonFight.phase };
    }
    return undefined;
  }

  save(): void {
    if (this.playing && !this.transitioning && !this.devMode) {
      this.progress.posicao = this.position;
      storeProgress(this.progress);
    }
  }

  private travel(destination: MapId, entrance: Tile | null = null): void {
    const discovered = !this.progress.descobertos.includes(destination);
    if (discovered) this.progress.descobertos.push(destination);
    this.progress.mapa = destination;
    this.progress.posicao = entrance;
    if (!this.devMode) storeProgress(this.progress);
    this.changeScene(this.progress, [discovered ? `Região descoberta: ${maps[destination]}. Veja em M.` : maps[destination]]);
  }

  private changeScene(progress: Progress | undefined, messages: string[], dev = this.devMode): void {
    if (this.transitioning) return;
    this.transitioning = true;
    this.scene.stop('UI');
    this.scene.restart({ progress, messages, muted: this.muted, dev });
  }

  private startMusic(): void {
    if (!this.muted && !this.music && !this.velakFight?.active && !this.varkhazMusic?.active) {
      this.music = this.sound.add(`tema-${this.progress.mapa}`, { loop: true, volume: 0.24 });
      this.music.play();
    }
  }

  toggleAudio(): void {
    this.muted = !this.muted;
    saveSoundMuted(this.muted);
    this.velakMusic?.setMuted(this.muted);
    this.varkhazMusic?.setMuted(this.muted);
    if (this.muted) {
      this.combatAudio.stop();
      this.music?.destroy();
      this.music = undefined;
    } else if (this.playing) this.startMusic();
  }

  private playCombat(cue: CombatCue, detune = 0, pan = 0): void {
    if (this.playing && !this.transitioning && !this.muted) this.combatAudio.play(cue, detune, pan);
  }

  private playSound(key: string): void {
    if (!this.muted) this.sound.play(key, { volume: 0.35 });
  }

  private markTrail(edge: Tile, start: number, label: string): void {
    const direction = Math.sign(edge.y - start);
    const path = this.add.graphics().setDepth(-2);
    const center = edge.x * tileSize + 16;
    const stone = this.progress.mapa === 'sonho' ? 0x3c436b : 0x51483f;
    for (let y = start; y !== edge.y + direction; y += direction) {
      const mid = y * tileSize + 16;
      if (y !== start && this.progress.mapa !== 'cidade') {
        path.fillStyle(0x1b1722, 0.86).fillRect(center - 16, mid - 16, 32, 32);
        path.fillStyle(stone, 0.93).fillRect(center - 13, mid - 16, 26, 31);
        path.lineStyle(1, 0xb4a18b, 0.30).lineBetween(center - 13, mid + 7, center + 13, mid + 7);
      }
      if (y === start || y === edge.y || y % 2 === 0) {
        path.lineStyle(2, 0xffd890, 0.95)
          .lineBetween(center - 5, mid - 3 * direction, center, mid + 3 * direction)
          .lineBetween(center, mid + 3 * direction, center + 5, mid - 3 * direction);
      }
    }
    this.placeSign({ x: edge.x, y: start }, label.toUpperCase(), direction < 0 ? 29 : -2);
  }

  private placeSign(tile: Tile, name: string, offset: number): void {
    const x = tile.x * tileSize + 16;
    const y = tile.y * tileSize + offset;
    this.add.rectangle(x, y, name.length * 5 + 8, 13, 0x211713, 0.91)
      .setStrokeStyle(1, 0x9b6b41).setDepth(1510);
    this.add.bitmapText(x, y - 1, 'pixel-8', name, 8).setOrigin(0.5).setTint(0xffe1a5).setDepth(1511);
  }

  private actor(id: string, skin = 'cavaleiro'): Phaser.GameObjects.Sprite {
    const sprite = this.add.sprite(0, 0, skin, idleFrame(Direction.DOWN, skin));
    this.sprites.set(id, sprite);
    return sprite;
  }

  private objectTile(object: Phaser.Types.Tilemaps.TiledObject): Tile {
    return { x: Math.floor((object.x ?? 0) / tileSize), y: Math.floor((object.y ?? 0) / tileSize) };
  }

  private animate(id: string, action: string): void {
    const sprite = this.sprites.get(id);
    if (!sprite) return;
    const skin = sprite.texture.key;
    const key = `${skin}-${action}`;
    if (this.anims.exists(key)) sprite.play(key, true);
  }

  private pose(id: string, key: string, duration: number): void {
    const until = this.playTime + duration;
    const sprite = this.sprites.get(id);
    this.performing.set(id, until);
    if (key === 'hurt') {
      sprite?.setTintFill(0xffa586);
    } else if (key !== 'preparo') {
      sprite?.clearTint();
      this.animate(id, key);
    }
    this.time.delayedCall(duration, () => {
      if (this.performing.get(id) !== until) return;
      this.performing.delete(id);
      if (key === 'hurt') sprite?.clearTint();
    });
  }

  private hurtPlayer(amount: number): void {
    if (this.devMode || this.flying || this.transitioning || this.playTime < this.evadeUntil) return;
    const damage = Math.max(1, amount - this.defense);
    this.progress.vida = Math.max(0, this.progress.vida - damage);
    this.float(this.player, `-${damage}`, 0xfd9497);
    this.hitSparks(this.player, 0xff9d83);
    this.playCombat('dano-heroi');
    if (!this.heroAttack && !this.performing.has(hero)) this.pose(hero, 'hurt', 210);
    if (this.progress.vida > 0) return;
    this.progress.vida = maxVida(this.progress.nivel);
    this.progress.mana = maxMana;
    this.progress.mapa = 'cidade';
    this.progress.posicao = null;
    if (!this.devMode) storeProgress(this.progress);
    this.changeScene(this.progress, ['Você acordou na Vila do Carvalho.']);
  }

  say(text: string): void {
    this.messages = [...this.messages.slice(-2), text];
  }

  private recover(): void {
    if (!this.playing || this.transitioning) return;
    this.progress.mana = Math.min(maxMana, this.progress.mana + 1);
    if (!this.target) this.progress.vida = Math.min(maxVida(this.progress.nivel), this.progress.vida + 1);
  }

  targetAtPointer(pointer: Phaser.Input.Pointer): void {
    if (!this.playing || this.flying || this.transitioning || this.uiBlocksMovement()) return;
    const camera = this.cameras.main;
    const monsters = [...this.monsters.values()];
    const hits: Phaser.GameObjects.Sprite[] = [];
    const { worldX, worldY } = pointer;
    // Mantém os resultados de seleção do mundo separados do teste de clique do HUD.
    this.input.manager.hitTest(pointer, monsters.map(monster => monster.sprite), camera, hits);
    pointer.worldX = worldX;
    pointer.worldY = worldY;
    const top = hits.sort((a, b) => camera.renderList.indexOf(b) - camera.renderList.indexOf(a))[0];
    const monster = monsters.find(entry => entry.sprite === top);
    if (!monster) return;
    this.selectTarget(this.target === monster ? undefined : monster);
    if (this.target) this.say(`Alvo: ${monster.stats.name}.`);
  }

  private selectTarget(monster?: Monster): void {
    this.target = monster;
    this.marker.setVisible(Boolean(monster));
  }

  private float(sprite: Phaser.GameObjects.Sprite, text: string, color: number): void {
    const x = Math.round(sprite.x + sprite.width / 2);
    const y = Math.round(sprite.y + 5);
    const labels = [[0, 1], [-1, 0], [1, 0], [0, -1], [0, 0]].map(([dx, dy], index) =>
      this.add.bitmapText(x + dx, y + dy, 'pixel', text, 12)
        .setOrigin(0.5).setTint(index === 4 ? color : 0x151b2b).setDepth(1600));
    this.tweens.add({ targets: labels, y: '-=24', alpha: 0, duration: 880,
      onComplete: () => labels.forEach(label => label.destroy()) });
  }

  get damage(): number {
    return 8 + (this.progress.nivel - 1) * 3 + Object.values(this.progress.equipamento)
      .reduce((total, id) => total + (getItem(id)?.ataque ?? 0), 0);
  }

  get defense(): number {
    return Object.values(this.progress.equipamento).reduce((total, id) => total + (getItem(id)?.defesa ?? 0), 0);
  }

  get rangedWeapon() {
    const id = this.progress.equipamento.arma;
    return id ? getItem(id)?.disparo : undefined;
  }

  get selectedAmmo(): AmmoId | null {
    const weapon = this.rangedWeapon;
    if (!weapon) return null;
    const selected = this.progress.municaoAtiva;
    if (selected && ammunition[selected].family === weapon.family) return selected;
    const compatible = ammoIds.filter(id => ammunition[id].family === weapon.family);
    return compatible.find(id => (this.progress.municao[id] ?? 0) > 0) ?? compatible[0] ?? null;
  }

  selectAmmo(id: AmmoId): void {
    if (!this.playing || this.transitioning || this.rangedWeapon?.family !== ammunition[id].family) return;
    this.progress.municaoAtiva = id;
    this.say(`Munição: ${ammunition[id].name}.`);
    this.save();
  }

  cycleAmmo(): void {
    const family = this.rangedWeapon?.family;
    if (!family) return;
    const available = ammoIds.filter(id => ammunition[id].family === family && (this.progress.municao[id] ?? 0) > 0);
    if (!available.length) {
      this.say('Compre munição compatível com a arma.');
      return;
    }
    const selected = this.selectedAmmo;
    const next = selected ? available.indexOf(selected) + 1 : 0;
    this.selectAmmo(available[next % available.length]);
  }

  buyAmmo(id: AmmoId): void {
    if (!this.playing || this.transitioning || !this.canTrade('ferreiro')) return;
    const ammo = ammunition[id];
    const count = this.progress.municao[id] ?? 0;
    if (count + ammo.pack > ammoLimit || this.progress.ouro < ammo.price) {
      this.say(count + ammo.pack > ammoLimit ? 'Limite de munição atingido.' : 'Você precisa de mais moedas.');
      return;
    }
    this.progress.ouro -= ammo.price;
    this.progress.municao[id] = count + ammo.pack;
    this.say(`Você comprou ${ammo.pack}x ${ammo.name}.`);
    this.playSound('item');
    this.save();
  }

  private shotProblem(monster: Monster, id: AmmoId): string | null {
    if (!(this.progress.municao[id] ?? 0)) return 'Sem munição. Use T para trocar.';
    if (!clearShot(this.position, this.gridEngine.getPosition(monster.id),
      tile => this.gridEngine.isTileBlocked(tile))) return 'A linha de tiro está bloqueada.';
    return null;
  }

  private beginHeroAttack(direction: Direction, impact: (art: WeaponArtId) => void): void {
    const weapon = visualWeapon(this.progress.equipamento.arma ?? undefined);
    this.gridEngine.turnTowards(hero, direction);
    this.player.clearTint();
    this.heroAttack = { direction, weapon, art: weapon ?? 'espada', start: this.playTime, phase: 0, impact };
  }

  private updateHeroAttack(): void {
    const attack = this.heroAttack;
    if (!attack) return;
    const elapsed = this.playTime - attack.start;
    const times = weaponArt[attack.art].tempos;
    if (elapsed >= times[2] && attack.impact) {
      const impact = attack.impact;
      attack.impact = undefined;
      attack.phase = 2;
      if (!this.transitioning && !this.flying && this.playTime >= this.evadeUntil) impact(attack.art);
      return;
    }
    if (elapsed >= times[4]) {
      this.heroAttack = undefined;
      return;
    }
    attack.phase = elapsed >= times[3] ? 3 : elapsed >= times[2] ? 2 : elapsed >= times[1] ? 1 : 0;
  }

  private shoot(targetTile: Tile, amount: number, id: AmmoId, monster?: Monster): void {
    const start = this.position;
    const facing = faceTile(start, targetTile);
    this.beginHeroAttack(facing, art => {
      const origin = this.heroEquipment.hand(this.player, art, facing, 8);
      this.releaseShot(start, targetTile, origin, amount, id, monster);
    });
  }

  private releaseShot(start: Tile, targetTile: Tile, origin: Tile, amount: number, id: AmmoId, monster?: Monster): void {
    const ammo = ammunition[id];
    if (!(this.progress.municao[id] ?? 0)) return;
    this.playCombat(ammo.family === 'flecha' ? 'arco' : ammo.family === 'virote' ? 'besta' : 'arremesso');
    this.progress.municao[id] = (this.progress.municao[id] ?? 0) - 1;
    this.save();

    const { x, y } = origin;
    const endX = monster ? monster.sprite.x + monster.sprite.width / 2 : targetTile.x * tileSize + 16;
    const endY = monster
      ? monster.sprite.y + monster.sprite.height - (this.isBoss(monster) ? 37 : 28)
      : targetTile.y * tileSize + 4;
    let trailAt = -Infinity;
    const angle = Math.atan2(endY - y, endX - x);
    const octant = (Math.round(angle / (Math.PI / 4)) + 8) % 8;
    const projectile = this.add.sprite(x, y, 'projeteis-voo', ammo.frame * 8 + octant).setDepth(1520);
    this.tweens.add({
      targets: projectile,
      x: endX,
      y: endY,
      duration: 75 + distance(start, targetTile) * 23,
      onUpdate: () => {
        if (this.time.now - trailAt < 28) return;
        trailAt = this.time.now;
        const trail = this.add.rectangle(Math.round(projectile.x), Math.round(projectile.y), 3, 2, 0xffe28a, 0.65)
          .setDepth(1519);
        this.tweens.add({ targets: trail, alpha: 0, duration: 130, onComplete: () => trail.destroy() });
      },
      onComplete: () => {
        projectile.destroy();
        if (this.transitioning || !monster || !this.monsters.has(monster.id)) return;
        if (distance(targetTile, this.gridEngine.getPosition(monster.id)) !== 0) {
          this.say('O alvo desviou do projétil.');
          return;
        }
        const impact = id === 'fogo' ? 'impacto-fogo' : id === 'gelo' ? 'impacto-gelo' :
          id === 'veneno' ? 'impacto-veneno' : 'impacto-flecha';
        this.damageMonster(monster, amount + ammo.bonus, impact);
        if (!this.monsters.has(monster.id)) return;
        if (id === 'veneno') {
          this.time.delayedCall(650, () => {
            if (!this.transitioning && this.monsters.has(monster.id)) this.damageMonster(monster, 6, 'impacto-veneno');
          });
        }
        if (id === 'gelo' && !this.isBoss(monster)) this.slowMonster(monster);
      }
    });
  }

  private slowMonster(monster: Monster): void {
    const until = this.playTime + 1800;
    monster.slowedUntil = until;
    this.gridEngine.setSpeed(monster.id, monster.stats.speed * 0.60);
    this.time.delayedCall(1800, () => {
      if (!this.transitioning && this.monsters.has(monster.id) && monster.slowedUntil === until) {
        this.gridEngine.setSpeed(monster.id, monster.stats.speed);
      }
    });
  }

  private strike(direction: Direction, amount: number, reach: number, monster?: Monster): void {
    const weapon = this.progress.equipamento.arma;
    this.beginHeroAttack(direction, () => {
      this.playCombat(weapon === 'adaga-sonho' ? 'adaga' :
        weapon === 'lanca' || weapon === 'brasa' || weapon === 'alabarda' ? 'estocada' : 'corte');
      const targetTile = monster && this.monsters.has(monster.id) ? this.gridEngine.getPosition(monster.id) : undefined;
      const hit = targetTile && distance(this.position, targetTile) <= reach &&
        clearShot(this.position, targetTile, tile => !this.isWalkable(tile));
      const tileCenter = hit ? targetTile : this.freeShotTile(undefined, direction, reach) ?? this.position;
      const angle = slashAngles[direction] ?? 0;
      const slash = this.add.sprite(tileCenter.x * tileSize + 16, tileCenter.y * tileSize + 4, 'efeito-golpe')
        .setScale(0.8).setAngle(angle).setDepth(1510);
      slash.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => slash.destroy());
      slash.play('efeito-golpe');
      if (weapon === 'adaga-sonho') {
        // Violeta das chamas espirituais da adaga.
        slash.setTint(0xb7a2ff);
        this.hitSparks(slash, 0xd8c7ff);
      }
      if (hit && monster) this.damageMonster(monster, amount);
    });
  }

  private hitSparks(sprite: Phaser.GameObjects.Sprite, color: number): void {
    const x = sprite.x + sprite.width / 2;
    const y = sprite.y + sprite.height - (sprite.width > 80 ? 38 : 27);
    const angleOffset = Phaser.Math.FloatBetween(0, Math.PI);
    for (let index = 0; index < 7; index++) {
      const angle = angleOffset + index * Math.PI * 2 / 7;
      const distance = Phaser.Math.Between(9, 21);
      const size = index % 3 === 0 ? 3 : 2;
      const spark = this.add.rectangle(Math.round(x), Math.round(y), size, size, color)
        .setDepth(1530);
      this.tweens.add({
        targets: spark,
        x: Math.round(x + distance * Math.cos(angle)),
        y: Math.round(y + distance * Math.sin(angle) * 0.75),
        alpha: 0,
        duration: Phaser.Math.Between(150, 260),
        ease: 'Cubic.Out',
        onComplete: () => spark.destroy()
      });
    }
  }

  private damageMonster(monster: Monster, amount: number, cue: CombatCue = 'impacto-fisico'): void {
    const finalFight = monster === this.velak ? this.velakFight : undefined;
    amount = finalFight?.limitDamage(amount) ?? amount;
    if (amount <= 0) return;
    monster.vida -= amount;
    this.playCombat(cue);
    this.float(monster.sprite, `-${amount}`, 0xffdc94);
    this.hitSparks(monster.sprite, 0xffd88e);
    if (amount >= 12) {
      if (this.graphics.shake) this.cameras.main.shake(90, visual[this.progress.mapa].shake);
      const animation = monster.sprite.anims.currentAnim;
      if (monster.sprite.anims.isPlaying) {
        monster.sprite.anims.pause();
        this.time.delayedCall(48, () => {
          if (monster.sprite.active && monster.sprite.anims.currentAnim === animation) monster.sprite.anims.resume();
        });
      }
    }
    this.say(`Você causou ${amount} de dano.`);
    this.pose(monster.id, 'hurt', 210);
    finalFight?.onDamage(this.playTime);
    if (monster.vida > 0) return;
    this.playCombat(this.isBoss(monster) ? 'derrota-chefe' : 'queda-inimigo');

    const tile = this.gridEngine.getPosition(monster.id);
    this.gridEngine.removeCharacter(monster.id);
    this.sprites.delete(monster.id);
    this.walks.delete(monster.id);
    this.performing.delete(monster.id);
    this.monsters.delete(monster.id);
    monster.sprite.clearTint().disableInteractive();
    const dragon = monster === this.dragon;
    if (dragon) {
      this.dragonFight?.clear();
      this.dragonFight = undefined;
      this.dragon = undefined;
      this.progress.dragaoDerrotado = true;
      monster.sprite.play('dragao-fall');
      this.varkhazMusic?.stop(0.7);
      this.varkhazMusic = undefined;
      this.time.delayedCall(700, () => this.startMusic());
    }
    if (finalFight) {
      finalFight.defeat();
      this.velakMusic?.stop(0.7);
      this.time.delayedCall(700, () => this.startMusic());
      this.velakFight = undefined;
      this.velak = undefined;
      this.progress.velakDerrotado = true;
      this.progress.sonhoPendente = true;
    }
    this.hitSparks(monster.sprite, 0xcbbaa4);
    this.tweens.add({ targets: monster.sprite, alpha: 0, delay: this.isBoss(monster) ? 630 : 0, duration: 350,
      onComplete: () => monster.sprite.destroy() });
    if (this.target === monster) this.selectTarget();
    this.progress.xp += monster.stats.xp;
    this.progress.ouro += monster.stats.gold;
    this.say(`Você ganhou ${monster.stats.xp} de XP e ${monster.stats.gold} moedas.`);
    while (this.progress.xp >= requiredXp(this.progress.nivel)) {
      this.progress.xp -= requiredXp(this.progress.nivel);
      this.progress.nivel++;
      this.progress.vida = maxVida(this.progress.nivel);
      this.say(`Você chegou ao nível ${this.progress.nivel}!`);
    }
    if (finalFight) {
      this.drop(items['adaga-sonho'], tile);
      this.say('Velak caiu! Recolha a Adaga do Sonho.');
    } else if (dragon) {
      const free = this.progress.mochila.indexOf(null);
      this.progress.brasaPendente = free < 0;
      if (free >= 0) {
        this.progress.mochila[free] = 'brasa';
        this.say('Lança de Varkhaz recebida.');
      } else {
        this.drop(items.brasa, tile);
        this.say('Mochila cheia. A lança fica guardada no pico até ser recolhida.');
      }
      // A Espada do Fogo Dourado fica cravada ao lado do dragão até ser recolhida.
      this.progress.fogoPendente = true;
      this.drop(items['espada-fogo-dourado'], { x: tile.x + 1, y: tile.y });
      this.say('Uma lâmina em chamas douradas surgiu ao lado de Varkhaz.');
      this.say('Varkhaz caiu! O caminho para o Covil do Sonho está aberto.');
    } else if (Math.random() < 0.06) {
      this.drop(this.rareSword(), tile);
    } else if (Math.random() < 0.65) {
      this.drop(Phaser.Utils.Array.GetRandom(stock('mercador')), tile);
    }
    this.save();
  }

  /** Sorteia uma espada rara pelos pesos de swordLoot. */
  private rareSword(): Item {
    let roll = Math.random() * swordLoot.reduce((sum, [, weight]) => sum + weight, 0);
    for (const [id, weight] of swordLoot) {
      roll -= weight;
      if (roll < 0) return items[id];
    }
    return items[swordLoot[0][0]];
  }

  private drop(item: Item, tile: Tile): void {
    const x = tile.x * tileSize + 16;
    const y = tile.y * tileSize + 17;
    const box = this.add.rectangle(0, 0, 20, 20, 0x211f21).setStrokeStyle(1, item.cor);
    const symbol = showItemIcon(this.add.image(0, -1, 'items', item.icone), item);
    const relic = item.id === 'adaga-sonho'
      ? this.add.sprite(0, -4, 'velak-adaga-drop').play('velak-adaga-brilho')
      : undefined;
    const marker = this.add.container(x, y, relic ? [box, relic, symbol.setPosition(0, -19)] : [box, symbol])
      .setSize(relic ? 42 : 20, relic ? 48 : 20).setDepth(1450);
    if (item.tipo === 'arma') {
      const glow = this.add.rectangle(0, 0, 22, 22).setStrokeStyle(1, item.cor).setAlpha(0.25);
      marker.addAt(glow, 0);
      const pulse = this.tweens.add({ targets: glow, alpha: 0.65, duration: 630, yoyo: true, repeat: -1 });
      glow.once(Phaser.GameObjects.Events.DESTROY, () => pulse.stop());
    }
    const drop = { id: item.id, tile, marker };
    this.drops.add(drop);
    marker.setInteractive({ useHandCursor: true }).on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.leftButtonDown()) this.pickup(drop);
    });
  }

  private pickup(drop: Drop): void {
    if (!this.playing || this.flying || !this.drops.has(drop)) return;
    if (distance(this.gridEngine.getPosition(hero), drop.tile) > 1) {
      this.say('Aproxime-se para recolher o item.');
      return;
    }
    const index = this.progress.mochila.indexOf(null);
    if (index === -1) {
      this.say('A mochila está cheia.');
      return;
    }
    this.progress.mochila[index] = drop.id;
    if (drop.id === 'brasa') this.progress.brasaPendente = false;
    if (drop.id === 'espada-fogo-dourado') this.progress.fogoPendente = false;
    if (drop.id === 'adaga-sonho') this.progress.sonhoPendente = false;
    drop.marker.destroy();
    this.drops.delete(drop);
    this.say(`Você recolheu ${getItem(drop.id)!.nome}.`);
    this.playSound('item');
    this.save();
  }

  equip(index: number, slot: Slot): boolean {
    const id = this.progress.mochila[index];
    if (!id || getItem(id)?.tipo !== slot) {
      this.say('Escolha o espaço que corresponde ao item.');
      return false;
    }
    this.progress.mochila[index] = this.progress.equipamento[slot] ?? null;
    this.progress.equipamento[slot] = id;
    this.playSound('item');
    this.save();
    return true;
  }

  unequip(slot: Slot): void {
    const id = this.progress.equipamento[slot];
    if (!id) return;
    const index = this.progress.mochila.indexOf(null);
    if (index < 0) {
      this.say('A mochila está cheia.');
      return;
    }
    this.progress.mochila[index] = id;
    delete this.progress.equipamento[slot];
    this.save();
  }

  buy(id: string, shop: Shop): void {
    const item = stock(shop).find(entry => entry.id === id);
    if (!item || !this.canTrade(shop)) return;
    const index = this.progress.mochila.indexOf(null);
    if (index < 0 || this.progress.ouro < item.preco) {
      this.say(index < 0 ? 'A mochila está cheia.' : 'Você precisa de mais moedas.');
      return;
    }
    this.progress.ouro -= item.preco;
    this.progress.mochila[index] = id;
    this.say(`Você comprou ${item.nome}.`);
    this.playSound('item');
    this.save();
  }

  sell(index: number, shop: Shop): void {
    const id = this.progress.mochila[index];
    const item = id && getItem(id);
    if (!item || !this.canTrade(shop)) return;
    if (item.id === 'adaga-sonho' || item.id === 'brasa') {
      this.say(`${item.nome} é uma relíquia única.`);
      return;
    }
    this.progress.ouro += Math.floor(item.preco / 2);
    this.progress.mochila[index] = null;
    this.say(`Você vendeu ${item.nome}.`);
    this.save();
  }

  canTrade(shop: Shop): boolean {
    const tile = this.merchants.get(shop);
    return Boolean(!this.flying && tile && distance(this.position, tile) === 1);
  }

  private interact(preferred?: Shop): void {
    if (!this.playing || this.transitioning) return;
    const shop = preferred ?? [...this.merchants.keys()].find(option => this.canTrade(option));
    if (shop && this.canTrade(shop)) {
      (this.game.registry.get('gameEventBus') as GameEventBus).emit('trade:request', { shop });
    }
    else this.say('Fique ao lado de Alda ou de Bram para negociar.');
  }

  useAbility(index: number): void {
    if (!this.playing || this.transitioning || this.uiBlocksMovement()) return;
    const skill = [
      { name: 'Golpe pesado', cost: 5, range: 1, power: 2 },
      { name: 'Lâmina de vento', cost: 8, range: 3, power: 1.5 },
      { name: 'Investida', cost: 10, range: 2, power: 2.5 },
      { name: 'Golpe final', cost: 14, range: 1, power: 3 }
    ][index];
    const weapon = this.rangedWeapon;
    const now = this.playTime;
    if (!skill || this.flying || now < this.evadeUntil || now < this.nextAttack || (weapon && this.gridEngine.isMoving(hero))) return;
    const target = this.target;
    const range = weapon?.range ?? (skill.range + (this.isBoss(target) ? 1 : 0));
    if (!target || distance(this.position, this.gridEngine.getPosition(target.id)) > range) {
      this.say('Marque um alvo dentro do alcance.');
      return;
    }
    if (!weapon && !clearShot(this.position, this.gridEngine.getPosition(target.id), cell => !this.isWalkable(cell))) {
      this.say('O caminho até o alvo está bloqueado.');
      return;
    }
    if (this.progress.mana < skill.cost) {
      this.say('Mana insuficiente.');
      return;
    }
    const ammo = this.selectedAmmo;
    if (ammo) {
      const problem = this.shotProblem(target, ammo);
      if (problem) {
        this.say(problem);
        return;
      }
    }
    this.progress.mana -= skill.cost;
    this.say(weapon ? `Disparo especial F${index + 1}.` : skill.name);
    this.startAttackCooldown();
    const damage = Math.floor(this.damage * skill.power);
    const targetTile = this.gridEngine.getPosition(target.id);
    if (ammo) this.shoot(targetTile, damage, ammo, target);
    else this.strike(faceTile(this.position, targetTile), damage, range, target);
  }

  /** Leva um personagem até o alvo ou, se o alvo estiver ocupado, ao vizinho livre mais próximo. */
  private approachTile(id: string, target: Tile, speed: number): void {
    const current = this.gridEngine.getPosition(id);
    const limit = { maxPathLength: 24 };
    const route = (tile: Tile) => this.gridEngine.findShortestPath(
      { position: current, charLayer: undefined }, { position: tile, charLayer: undefined }, limit);
    const options = (this.gridEngine.isBlocked(target) ? neighbors(target) : [target])
      .filter(tile => distance(tile, current) === 0 || !this.gridEngine.isBlocked(tile))
      .map(tile => ({ tile, path: route(tile) }))
      .filter(option => option.path.path.length > 0)
      .sort((a, b) => a.path.steps - b.path.steps);
    const best = options[0];
    if (!best || distance(best.tile, current) === 0) return;
    this.gridEngine.setSpeed(id, speed);
    this.gridEngine.moveTo(id, best.tile, limit);
  }

  private think(monster: Monster, position: Tile, now: number): void {
    const current = this.gridEngine.getPosition(monster.id);
    const gap = distance(position, current);
    if (gap === 1 && now >= monster.nextAttack && !this.gridEngine.isMoving(monster.id)) {
      monster.nextAttack = now + 2300;
      const direction = directionFromPos(current, position);
      this.gridEngine.turnTowards(monster.id, direction);
      const warning = this.add.rectangle(position.x * tileSize + 16, position.y * tileSize + 16, 27, 27, 0xb74c38, 0.28)
        .setStrokeStyle(1, 0xffa471).setDepth(15);
      this.playCombat('aviso-inimigo');
      this.pose(monster.id, 'preparo', 285);
      this.time.delayedCall(285, () => {
        warning.destroy();
        if (this.transitioning || !this.monsters.has(monster.id)) return;
        this.pose(monster.id, `slash-${direction}`, 360);
        this.playCombat('ataque-inimigo');
        if (distance(this.position, position) === 0) this.hurtPlayer(monster.stats.damage);
      });
      return;
    }
    if (gap === 1 || now < monster.nextAction || this.gridEngine.isMoving(monster.id)) return;
    if (gap <= monster.stats.sight) {
      const candidates = neighbors(position)
        .filter(tile => !this.gridEngine.isBlocked(tile))
        .map(tile => {
          const path = this.gridEngine.findShortestPath(
            { position: current, charLayer: undefined },
            { position: tile, charLayer: undefined },
            { maxPathLength: monster.stats.sight + 4 }
          );
          return { tile, path };
        })
        .filter(result => result.path.path.length > 0)
        .sort((a, b) => a.path.steps - b.path.steps);
      if (candidates.length) this.gridEngine.moveTo(monster.id, candidates[0].tile, { maxPathLength: monster.stats.sight + 4 });
      monster.nextAction = now + 500;
    } else {
      if (distance(current, monster.spawn) > 4) this.gridEngine.moveTo(monster.id, monster.spawn);
      else this.gridEngine.move(monster.id, Phaser.Utils.Array.GetRandom(directions));
      monster.nextAction = now + Phaser.Math.Between(1300, 2600);
    }
  }

  private showGuests(players: OnlinePlayer[]): void {
    const present = new Set<string>();
    const now = performance.now();
    for (const player of players) {
      present.add(player.id);
      const x = player.x * tileSize + 16;
      const y = player.y * tileSize + 1;
      const existing = this.guests.get(player.id);
      if (existing) existing.receive(x, y, player.direcao, now);
      else {
        const sprite = this.add.sprite(x, y, 'cavaleiro', idleFrame(player.direcao))
          .setTint(0x9ed9e5).setAlpha(0.83).setDepth(1400);
        this.guests.set(player.id, new GuestMotion(sprite, x, y, player.direcao, now));
      }
    }
    for (const [id, guest] of this.guests) {
      if (present.has(id)) continue;
      guest.sprite.destroy();
      this.guests.delete(id);
    }
  }

  private uiBlocksMovement(): boolean {
    return (this.scene.get('UI') as Phaser.Scene & { blocksMovement: boolean }).blocksMovement;
  }

  get attackCooldown(): { remaining: number; progress: number } {
    const remaining = Math.max(0, this.nextAttack - this.playTime);
    return { remaining, progress: remaining > 0 ? 1 - remaining / attackInterval : 1 };
  }

  private startAttackCooldown(): void {
    this.nextAttack = this.playTime + attackInterval;
    this.pendingAttack = undefined;
  }

  private queueAttack(aim?: Tile, clicked?: Monster): void {
    if (this.flying || this.playTime < this.nextAttack) return;
    this.pendingAttack = { expires: this.playTime + controlBuffer, aim, clicked };
  }

  private basicAttack(input: AttackInput): void {
    const from = this.position;
    const weapon = this.rangedWeapon;
    const facing = input.aim && distance(from, input.aim) > 0
      ? faceTile(from, input.aim)
      : this.gridEngine.getFacingDirection(hero);
    const monster = this.manualTarget(input, facing, weapon?.range);
    const targetTile = monster ? this.gridEngine.getPosition(monster.id) : undefined;
    if (!weapon) {
      this.startAttackCooldown();
      this.strike(targetTile ? faceTile(from, targetTile) : facing, this.damage, this.isBoss(monster) ? 2 : 1, monster);
      return;
    }

    const ammo = this.selectedAmmo;
    if (!ammo || !(this.progress.municao[ammo] ?? 0)) {
      this.say('Sem munição. Use T para trocar.');
      return;
    }
    const destination = targetTile ?? this.freeShotTile(input.aim, facing, weapon.range);
    if (!destination) {
      this.say('A linha de tiro está bloqueada.');
      return;
    }
    this.startAttackCooldown();
    this.shoot(destination, this.damage, ammo, monster);
  }

  private freeShotTile(aim: Tile | undefined, facing: Direction, range: number): Tile | undefined {
    const from = this.position;
    const step = this.stepInDirection(facing);
    if (!step) return undefined;
    const point = aim && distance(from, aim) > 0 ? aim :
      { x: from.x + (step.x - from.x) * range, y: from.y + (step.y - from.y) * range };
    const total = distance(from, point);
    for (let length = Math.min(total, range); length > 0; length--) {
      const end = {
        x: Math.round(from.x + (point.x - from.x) * length / total),
        y: Math.round(from.y + (point.y - from.y) * length / total)
      };
      if (distance(from, end) > range || distance(from, end) === 0) continue;
      if (clearShot(from, end, tile => !this.isWalkable(tile))) return end;
    }
    return undefined;
  }

  private manualTarget(input: AttackInput, facing: Direction, range?: number): Monster | undefined {
    const from = this.position;
    const reachable = (monster: Monster) => {
      if (!this.monsters.has(monster.id)) return false;
      const tile = this.gridEngine.getPosition(monster.id);
      return distance(from, tile) <= (range ?? (this.isBoss(monster) ? 2 : 1)) &&
        clearShot(from, tile, cell => !this.isWalkable(cell));
    };
    if (input.clicked) return reachable(input.clicked) ? input.clicked : undefined;
    const directionMatches = (monster: Monster) => !input.aim ||
      faceTile(from, this.gridEngine.getPosition(monster.id)) === facing;
    if (this.target && directionMatches(this.target) && reachable(this.target)) return this.target;
    return [...this.monsters.values()].filter(monster => directionMatches(monster) && reachable(monster))
      .sort((a, b) => {
        const score = (monster: Monster) => {
          const tile = this.gridEngine.getPosition(monster.id);
          return distance(from, tile) + (faceTile(from, tile) === facing ? 0 : 1);
        };
        return score(a) - score(b);
      })[0];
  }

  private updateControls(now: number): void {
    if (this.gridEngine.isMoving(hero) || now < this.evadeUntil) return;
    const direction = this.movementDirection();
    if (this.pendingDodge > now) {
      this.pendingDodge = 0;
      if (this.dodge(direction ?? this.gridEngine.getFacingDirection(hero))) {
        this.pendingMove = undefined;
        return;
      }
    }
    const attack = this.pendingAttack;
    this.pendingAttack = undefined;
    if (!this.flying && attack && attack.expires >= now && now >= this.nextAttack) {
      this.basicAttack(attack);
      return;
    }
    if (direction) {
      this.pendingMove = undefined;
      this.moveHero(direction, now);
    }
  }

  private updateBossVisuals(): void {
    const encounter = this.bossStatus;
    if (!encounter) return;
    const phase = encounter.phase;
    if (this.lastBossPhase === phase) return;
    const initial = this.lastBossPhase === 0;
    this.lastBossPhase = phase;
    const dream = encounter.id === 'velak';
    if (initial) {
      const veil = this.add.rectangle(0, 0, 480, 270, 0x15132c, 0.52)
        .setOrigin(0).setScrollFactor(0).setDepth(1580);
      const title = this.add.bitmapText(240, 121, 'pixel', dream ? 'VELAK' : 'VARKHAZ', 22)
        .setOrigin(0.5).setScrollFactor(0).setTint(dream ? 0xd8c7ff : 0xffe28a).setDepth(1581);
      this.tweens.add({ targets: [veil, title], alpha: 0, delay: 320, duration: 360,
        onComplete: () => { veil.destroy(); title.destroy(); } });
    } else if (dream && this.velak) {
      this.cameras.main.flash(200, 114, 91, 172);
      this.hitSparks(this.velak.sprite, 0xd8c7ff);
    }
  }

  update(time: number, delta: number): void {
    this.tileAnimation.update(delta);
    tickItemIcons(time);
    if (!this.playing || this.transitioning) return;
    this.playTime += delta;
    this.updateHeroAttack();
    const now = this.playTime;
    const position = this.gridEngine.getPosition(hero);
    this.online?.send(position, this.gridEngine.getFacingDirection(hero));
    const portal = !this.flying && !this.gridEngine.isMoving(hero) && this.portals.find(entry => distance(position, entry.tile) === 0);
    if (portal) {
      if (portal.destination !== 'sonho' || this.progress.dragaoDerrotado || this.devMode) {
        this.travel(portal.destination, portal.arrival ?? null);
        return;
      }
      const message = 'Derrote Varkhaz para abrir o Covil do Sonho.';
      if (this.messages.at(-1) !== message) this.say(message);
    }

    if (!this.uiBlocksMovement()) this.updateControls(now);
    if (this.flying) return;
    this.dragonFight?.update(now);
    this.velakFight?.update(now);
    if (this.transitioning) return;
    this.updateBossVisuals();

    if (this.target) {
      this.marker.setAlpha(0.78 + Math.sin(time * 0.012) * 0.20).setPosition(this.target.sprite.x + this.target.sprite.width / 2, this.target.sprite.y + this.target.sprite.height - 16);
    }
    for (const monster of this.monsters.values()) {
      if (!this.isBoss(monster) && !this.performing.has(monster.id)) this.think(monster, position, now);
      if (this.transitioning) break;
    }
  }
}
