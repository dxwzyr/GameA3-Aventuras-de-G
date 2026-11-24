import Phaser from 'phaser';
import GridEngine, { Direction, NumberOfDirections, directionFromPos } from 'grid-engine';
import { OnlineSession, type OnlinePlayer } from '../systems/online';
import { Monster } from '../entities/Monster';
import { directions, idleFrame, registerAnimations } from '../entities/warrior';
import { getItem, items, type Item, type Slot } from '../config/items';
import { maxMana, maxVida, newProgress, requiredXp, storeProgress, type MapId, type Progress, type Tile } from '../systems/progress';

const hero = 'player';
const tileSize = 32;
const distance = (a: Tile, b: Tile) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const neighbors = ({ x, y }: Tile) => [{ x, y: y - 1 }, { x: x - 1, y }, { x, y: y + 1 }, { x: x + 1, y }];
const movementKeys = {
  UP: Direction.UP, W: Direction.UP, LEFT: Direction.LEFT, A: Direction.LEFT,
  DOWN: Direction.DOWN, S: Direction.DOWN, RIGHT: Direction.RIGHT, D: Direction.RIGHT
};
const movementEntries = Object.entries(movementKeys);
const mapName: Record<MapId, string> = { cidade: 'Vale do Carvalho', ruinas: 'Ruínas do Vigia' };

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
  private guests = new Map<string, Phaser.GameObjects.Sprite>();
  messages: string[] = [];
  private sprites = new Map<string, Phaser.GameObjects.Sprite>();
  private monsters = new Map<string, Monster>();
  private drops = new Set<Drop>();
  private performing = new Map<string, number>();
  private player!: Phaser.GameObjects.Sprite;
  private marker!: Phaser.GameObjects.Rectangle;
  private target?: Monster;
  private npc?: Tile;
  private portal?: { tile: Tile; destination: MapId };
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private nextAttack = 0;
  private nextSkill = 0;
  private music?: Phaser.Sound.BaseSound;
  private transitioning = false;

  constructor() { super('Game'); }

  create(data: { progress?: Progress; messages?: string[]; muted?: boolean } = {}): void {
    this.playing = Boolean(data.progress);
    this.progress = data.progress ?? newProgress();
    this.messages = data.messages ?? [];
    this.muted = data.muted ?? false;
    this.transitioning = false;
    this.sprites.clear();
    this.guests.clear();
    this.onlineStatus = '';
    this.monsters.clear();
    this.drops.clear();
    this.performing.clear();
    this.target = undefined;
    this.npc = undefined;
    this.portal = undefined;
    this.nextAttack = 0;
    this.nextSkill = 0;
    this.location = mapName[this.progress.mapa];

    registerAnimations(this);
    const map = this.make.tilemap({ key: this.progress.mapa });
    const tiles = map.addTilesetImage('vale')!;
    map.createLayer('chao', tiles);
    map.createLayer('objetos', tiles);
    map.createLayer('acima', tiles)!.setDepth(1500);

    const spawn = this.objectTile(map.findObject('spawns', obj => obj.name === hero)!);
    const saved = this.progress.posicao;
    const occupied = (layer: string, position: Tile) => map.getObjectLayer(layer)?.objects
      .some(object => distance(position, this.objectTile(object)) === 0);
    const canResume = saved && saved.x >= 0 && saved.y >= 0 && saved.x < map.width && saved.y < map.height
      && !map.getTileAt(saved.x, saved.y, false, 'objetos')?.properties.ge_collide
      && !occupied('npcs', saved) && !occupied('monstros', saved) && !occupied('portais', saved);

    this.player = this.actor(hero);
    this.gridEngine.create(map, {
      numberOfDirections: NumberOfDirections.FOUR,
      characters: [{ id: hero, sprite: this.player, startPosition: canResume ? saved : spawn, speed: 5, offsetY: 1 }]
    });
    this.gridEngine.turnTowards(hero, Direction.DOWN);

    for (const object of map.getObjectLayer('monstros')?.objects ?? []) {
      const id = `monstro-${object.id}`;
      const tile = this.objectTile(object);
      const sprite = this.actor(id).setTint(0xe87c76);
      const monster = new Monster(id, sprite, tile);
      this.monsters.set(id, monster);
      this.gridEngine.addCharacter({ id, sprite, startPosition: tile, speed: monster.velocidade, offsetY: 1 });
      this.gridEngine.turnTowards(id, Direction.DOWN);
      sprite.setInteractive(new Phaser.Geom.Rectangle(13, 6, 43, 47), Phaser.Geom.Rectangle.Contains);
      sprite.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        if (this.playing && pointer.rightButtonDown()) {
          this.selectTarget(this.target === monster ? undefined : monster);
        }
      });
    }

    const merchant = map.getObjectLayer('npcs')?.objects[0];
    if (merchant) {
      this.npc = this.objectTile(merchant);
      const sprite = this.actor('alda').setTint(0xf6d785);
      this.gridEngine.addCharacter({ id: 'alda', sprite, startPosition: this.npc, offsetY: 1 });
      this.add.bitmapText(this.npc.x * tileSize + 16, this.npc.y * tileSize - 22, 'pixel', 'Alda', 9)
        .setOrigin(0.5).setTint(0xffe3a5).setDepth(1510);
      sprite.setInteractive({ useHandCursor: true }).on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        if (pointer.leftButtonDown()) this.interact();
      });
    }

    const stairs = map.getObjectLayer('portais')?.objects[0];
    if (stairs) {
      const destination = stairs.properties.find((property: { name: string }) => property.name === 'destino')?.value;
      if (destination === 'cidade' || destination === 'ruinas') this.portal = { tile: this.objectTile(stairs), destination };
    }

    this.marker = this.add.rectangle(0, 0, 30, 30).setStrokeStyle(2, 0xf86f70).setDepth(1510).setVisible(false);
    this.cameras.main.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
    this.cameras.main.startFollow(this.player, true, 1, 1, -32, -32);

    const started = this.gridEngine.movementStarted().subscribe(({ charId, direction }) => {
      if (!this.performing.has(charId)) this.sprites.get(charId)?.play(`walk-${direction}`, true);
    });
    const stopped = this.gridEngine.movementStopped().subscribe(({ charId, direction }) => {
      if (!this.performing.has(charId)) this.stand(charId, direction);
    });
    const turned = this.gridEngine.directionChanged().subscribe(({ charId, direction }) => {
      if (!this.performing.has(charId) && !this.gridEngine.isMoving(charId)) this.stand(charId, direction);
    });

    this.keys = this.input.keyboard!.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D,E,F1,F2,F3,F4', true) as typeof this.keys;
    const acceptsHotkey = () => this.playing && !this.transitioning && !this.uiBlocksMovement();
    for (const [key, direction] of movementEntries) {
      this.keys[key].on('down', () => {
        if (acceptsHotkey() && !this.gridEngine.isMoving(hero)) this.gridEngine.move(hero, direction);
      });
    }
    this.keys.E.on('down', () => { if (acceptsHotkey()) this.interact(); });
    for (let index = 0; index < 4; index++) {
      this.keys[`F${index + 1}`].on('down', () => { if (acceptsHotkey()) this.ability(index); });
    }
    this.time.addEvent({ delay: 10000, loop: true, callback: this.save, callbackScope: this });
    this.time.addEvent({ delay: 2200, loop: true, callback: this.recover, callbackScope: this });
    const save = () => this.save();
    const visibility = () => { if (document.hidden) this.save(); };
    const hide = () => { this.keys && Object.values(this.keys).forEach(key => key.reset()); };
    window.addEventListener('pagehide', save);
    window.addEventListener('beforeunload', save);
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('blur', hide);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      started.unsubscribe();
      stopped.unsubscribe();
      turned.unsubscribe();
      window.removeEventListener('pagehide', save);
      window.removeEventListener('beforeunload', save);
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('blur', hide);
      this.music?.destroy();
      this.music = undefined;
      this.online?.close();
      this.online = undefined;
    });

    this.scene.launch('UI', { world: this });
    if (this.playing) {
      this.startMusic();
      const endpoint = import.meta.env.VITE_ONLINE_URL;
      if (endpoint) {
        this.online = new OnlineSession(players => this.showGuests(players), status => { this.onlineStatus = status; });
        void this.online.connect(endpoint, this.progress.mapa);
      }
    }
  }

  start(progress: Progress): void {
    this.changeScene(progress, ['Use I para abrir a mochila e E para falar com Alda.']);
  }

  save(): void {
    if (this.playing && !this.transitioning) {
      this.progress.posicao = this.gridEngine.getPosition(hero);
      storeProgress(this.progress);
    }
  }

  private changeScene(progress: Progress, messages: string[]): void {
    this.transitioning = true;
    this.scene.stop('UI');
    this.scene.restart({ progress, messages, muted: this.muted });
  }

  private startMusic(): void {
    if (!this.muted && !this.music) {
      this.music = this.sound.add('vale', { loop: true, volume: 0.16 });
      this.music.play();
    }
  }

  toggleAudio(): void {
    this.muted = !this.muted;
    if (this.muted) {
      this.music?.destroy();
      this.music = undefined;
    } else if (this.playing) this.startMusic();
  }

  private playSound(key: string): void {
    if (!this.muted) this.sound.play(key, { volume: 0.35 });
  }

  private actor(id: string): Phaser.GameObjects.Sprite {
    const sprite = this.add.sprite(0, 0, 'warrior', idleFrame(Direction.DOWN));
    this.sprites.set(id, sprite);
    return sprite;
  }

  private objectTile(object: Phaser.Types.Tilemaps.TiledObject): Tile {
    return { x: Math.floor((object.x ?? 0) / tileSize), y: Math.floor((object.y ?? 0) / tileSize) };
  }

  private stand(id: string, direction: Direction): void {
    this.sprites.get(id)?.stop().setFrame(idleFrame(direction));
  }

  private pose(id: string, key: string, duration: number): void {
    const until = this.time.now + duration;
    this.performing.set(id, until);
    this.sprites.get(id)?.play(key);
    this.time.delayedCall(duration, () => {
      if (this.performing.get(id) !== until) return;
      this.performing.delete(id);
      const direction = this.gridEngine.getFacingDirection(id);
      if (this.gridEngine.isMoving(id)) this.sprites.get(id)?.play(`walk-${direction}`);
      else this.stand(id, direction);
    });
  }

  say(text: string): void {
    this.messages = [...this.messages.slice(-2), text];
  }

  private recover(): void {
    if (!this.playing || this.transitioning) return;
    this.progress.mana = Math.min(maxMana, this.progress.mana + 1);
    if (!this.target) this.progress.vida = Math.min(maxVida(this.progress.nivel), this.progress.vida + 1);
  }

  private selectTarget(monster?: Monster): void {
    this.target = monster;
    this.marker.setVisible(Boolean(monster));
  }

  private float(sprite: Phaser.GameObjects.Sprite, text: string, color: number): void {
    const label = this.add.bitmapText(sprite.x + 32, sprite.y + 5, 'pixel', text, 12)
      .setOrigin(0.5).setTint(color).setDepth(1600);
    this.tweens.add({ targets: label, y: label.y - 24, alpha: 0, duration: 880, onComplete: () => label.destroy() });
  }

  get damage(): number {
    return 8 + (this.progress.nivel - 1) * 3 + Object.values(this.progress.equipamento)
      .reduce((total, id) => total + (getItem(id)?.ataque ?? 0), 0);
  }

  get defense(): number {
    return Object.values(this.progress.equipamento).reduce((total, id) => total + (getItem(id)?.defesa ?? 0), 0);
  }

  private strike(monster: Monster, amount: number): void {
    const facing = directionFromPos(this.gridEngine.getPosition(hero), this.gridEngine.getPosition(monster.id));
    const direction = directions.includes(facing) ? facing : this.gridEngine.getFacingDirection(hero);
    this.gridEngine.turnTowards(hero, direction);
    this.pose(hero, `slash-${direction}`, 400);
    this.playSound('golpe');
    monster.vida -= amount;
    this.float(monster.sprite, `-${amount}`, 0xffdc94);
    this.say(`Você causou ${amount} de dano.`);
    this.pose(monster.id, 'hurt', 355);
    if (monster.vida > 0) return;

    const tile = this.gridEngine.getPosition(monster.id);
    this.gridEngine.removeCharacter(monster.id);
    this.sprites.delete(monster.id);
    this.performing.delete(monster.id);
    this.monsters.delete(monster.id);
    monster.sprite.setActive(false).disableInteractive();
    this.tweens.add({ targets: monster.sprite, alpha: 0, duration: 300, onComplete: () => monster.sprite.destroy() });
    this.selectTarget();
    this.progress.xp += 30;
    this.progress.ouro += 8;
    this.say('Você ganhou 30 de XP e 8 moedas.');
    if (this.progress.xp >= requiredXp(this.progress.nivel)) {
      this.progress.xp -= requiredXp(this.progress.nivel);
      this.progress.nivel++;
      this.progress.vida = maxVida(this.progress.nivel);
      this.say(`Você chegou ao nível ${this.progress.nivel}!`);
    }
    if (monster.id === 'monstro-2' || Math.random() < 0.65) {
      const loot = monster.id === 'monstro-2' ? items.elmo : Phaser.Utils.Array.GetRandom(Object.values(items));
      this.drop(loot, tile);
    }
    this.save();
  }

  private drop(item: Item, tile: Tile): void {
    const x = tile.x * tileSize + 16;
    const y = tile.y * tileSize + 17;
    const box = this.add.rectangle(0, 0, 16, 16, 0x211f21).setStrokeStyle(1, item.cor);
    const symbol = this.add.image(0, -1, 'items', item.icone);
    const marker = this.add.container(x, y, [box, symbol]).setSize(20, 20).setDepth(1450);
    const drop = { id: item.id, tile, marker };
    this.drops.add(drop);
    marker.setInteractive({ useHandCursor: true }).on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.leftButtonDown()) this.pickup(drop);
    });
  }

  private pickup(drop: Drop): void {
    if (!this.playing || !this.drops.has(drop)) return;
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

  buy(id: string): void {
    const item = getItem(id);
    if (!item || !this.canTrade()) return;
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

  sell(index: number): void {
    const id = this.progress.mochila[index];
    const item = id && getItem(id);
    if (!item || !this.canTrade()) return;
    this.progress.ouro += Math.floor(item.preco / 2);
    this.progress.mochila[index] = null;
    this.say(`Você vendeu ${item.nome}.`);
    this.save();
  }

  canTrade(): boolean {
    return Boolean(this.npc && distance(this.gridEngine.getPosition(hero), this.npc) === 1);
  }

  private interact(): void {
    if (!this.playing || this.transitioning) return;
    if (this.canTrade()) this.scene.get('UI').events.emit('trade');
    else this.say('Fique ao lado de Alda para conversar.');
  }

  private ability(index: number): void {
    const skill = [
      { name: 'Golpe pesado', cost: 5, range: 1, power: 2 },
      { name: 'Lâmina de vento', cost: 8, range: 3, power: 1.5 },
      { name: 'Investida', cost: 10, range: 2, power: 2.5 },
      { name: 'Golpe final', cost: 14, range: 1, power: 3 }
    ][index];
    if (this.time.now < this.nextSkill) return;
    if (!this.target || distance(this.gridEngine.getPosition(hero), this.gridEngine.getPosition(this.target.id)) > skill.range) {
      this.say('Marque um alvo dentro do alcance.');
      return;
    }
    if (this.progress.mana < skill.cost) {
      this.say('Mana insuficiente.');
      return;
    }
    this.progress.mana -= skill.cost;
    this.say(skill.name);
    this.nextSkill = this.time.now + 1500;
    this.nextAttack = this.time.now + 2000;
    this.strike(this.target, Math.floor(this.damage * skill.power));
  }

  private think(monster: Monster, position: Tile, now: number): void {
    const current = this.gridEngine.getPosition(monster.id);
    const gap = distance(position, current);
    if (gap === 1 && now >= monster.nextAttack && !this.gridEngine.isMoving(monster.id)) {
      monster.nextAttack = now + 2300;
      const direction = directionFromPos(current, position);
      this.gridEngine.turnTowards(monster.id, direction);
      this.pose(monster.id, `slash-${direction}`, 400);
      const damage = Math.max(1, monster.dano - this.defense);
      this.progress.vida = Math.max(0, this.progress.vida - damage);
      this.float(this.player, `-${damage}`, 0xfd9497);
      if (!this.performing.has(hero)) this.pose(hero, 'hurt', 355);
      if (this.progress.vida === 0) {
        this.progress.vida = maxVida(this.progress.nivel);
        this.progress.posicao = null;
        this.changeScene(this.progress, ['Você desmaiou e voltou ao ponto de partida.']);
      }
      return;
    }
    if (gap === 1 || now < monster.nextAction || this.gridEngine.isMoving(monster.id)) return;
    if (gap <= monster.visao) {
      const candidates = neighbors(position)
        .filter(tile => !this.gridEngine.isBlocked(tile))
        .map(tile => {
          const path = this.gridEngine.findShortestPath(
            { position: current, charLayer: undefined },
            { position: tile, charLayer: undefined },
            { maxPathLength: monster.visao + 4 }
          );
          return { tile, path };
        })
        .filter(result => result.path.path.length > 0)
        .sort((a, b) => a.path.steps - b.path.steps);
      if (candidates.length) this.gridEngine.moveTo(monster.id, candidates[0].tile, { maxPathLength: monster.visao + 4 });
      monster.nextAction = now + 500;
    } else {
      if (distance(current, monster.spawn) > 4) this.gridEngine.moveTo(monster.id, monster.spawn);
      else this.gridEngine.move(monster.id, Phaser.Utils.Array.GetRandom(directions));
      monster.nextAction = now + Phaser.Math.Between(1300, 2600);
    }
  }

  private showGuests(players: OnlinePlayer[]): void {
    const present = new Set<string>();
    for (const player of players) {
      present.add(player.id);
      const x = player.x * tileSize + 16;
      const y = player.y * tileSize + 1;
      const existing = this.guests.get(player.id);
      if (existing && (existing.x !== x || existing.y !== y)) {
        this.tweens.killTweensOf(existing);
        existing.play(`walk-${player.direcao}`, true);
        this.tweens.add({
          targets: existing, x, y, duration: 145,
          onComplete: () => existing.stop().setFrame(idleFrame(player.direcao))
        });
      } else if (existing) {
        existing.stop().setFrame(idleFrame(player.direcao));
      } else {
        this.guests.set(player.id, this.add.sprite(x, y, 'warrior', idleFrame(player.direcao))
          .setTint(0x9ed9e5).setAlpha(0.83).setDepth(1400));
      }
    }
    for (const [id, sprite] of this.guests) {
      if (present.has(id)) continue;
      this.tweens.killTweensOf(sprite);
      sprite.destroy();
      this.guests.delete(id);
    }
  }

  private uiBlocksMovement(): boolean {
    return (this.scene.get('UI') as Phaser.Scene & { blocksMovement: boolean }).blocksMovement;
  }

  update(now: number): void {
    if (!this.playing || this.transitioning) return;
    const position = this.gridEngine.getPosition(hero);
    this.online?.send(position, this.gridEngine.getFacingDirection(hero));
    if (this.portal && distance(position, this.portal.tile) === 0 && !this.gridEngine.isMoving(hero)) {
      this.progress.mapa = this.portal.destination;
      this.progress.posicao = null;
      storeProgress(this.progress);
      this.changeScene(this.progress, [mapName[this.progress.mapa]]);
      return;
    }

    if (!this.uiBlocksMovement() && !this.gridEngine.isMoving(hero)) {
      const pressed = movementEntries.find(([key]) => this.keys[key].isDown);
      if (pressed) this.gridEngine.move(hero, pressed[1]);
    }

    if (this.target) {
      this.marker.setPosition(this.target.sprite.x + 32, this.target.sprite.y + 48);
      if (now >= this.nextAttack && !this.gridEngine.isMoving(hero)
        && distance(position, this.gridEngine.getPosition(this.target.id)) === 1) {
        this.nextAttack = now + 2000;
        this.strike(this.target, this.damage);
      }
    }
    for (const monster of this.monsters.values()) {
      if (!this.performing.has(monster.id)) this.think(monster, position, now);
      if (this.transitioning) break;
    }
  }
}
