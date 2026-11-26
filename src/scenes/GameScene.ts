import Phaser from 'phaser';
import GridEngine, { Direction, NumberOfDirections } from 'grid-engine';
import { OnlineSession, type OnlinePlayer } from '../systems/online';
import { HeroEquipment } from '../entities/HeroEquipment';
import { attackBodyFrame, localHeroSkin } from '../config/weaponArt';
import { Monster } from '../entities/Monster';
import { directions, idleFrame } from '../entities/warrior';
import { getItem, items, stock, swordLoot, type Item, type Slot, type Shop } from '../config/items';
import { showItemIcon, tickItemIcons } from '../systems/SwordAura';
import { maxMana, maxVida, newProgress, requiredXp, storeProgress, type Progress, type Tile } from '../systems/progress';

import { isEnemy, isMap, maps, type MapId } from '../config/world';
import { ammoIds, ammoLimit, ammunition, isAmmo, type AmmoId } from '../config/ranged';
import { readGraphics, readSoundMuted, saveSoundMuted } from '../systems/settings';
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
import { HeroMovement } from '../systems/HeroMovement';
import { InventoryActions } from '../systems/InventoryActions';
import { PlayerCombat } from '../systems/PlayerCombat';
import { EnemyCombat } from '../systems/EnemyCombat';
import { GuestMotion } from '../systems/GuestMotion';
import { getGameEventBus } from '../systems/GameEventBus';
import { WorldSceneSetup } from '../systems/WorldSceneSetup';
import { SceneAudio } from '../systems/SceneAudio';
import { SceneDev } from '../systems/SceneDev';
import { SceneVisuals } from '../systems/SceneVisuals';
import { SceneCombat } from '../systems/SceneCombat';
import { SceneTravel } from '../systems/SceneTravel';
import { SceneTarget } from '../systems/SceneTarget';
import { SceneDrops } from '../systems/SceneDrops';
import { RunState, type RunOptions } from '../systems/RunState';
import { SceneGetters, type BossStatus, type MinimapData } from '../systems/SceneGetters';

const hero = 'player';
const distance = (a: Tile, b: Tile) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const neighbors = ({ x, y }: Tile) => [{ x, y: y - 1 }, { x: x - 1, y }, { x, y: y + 1 }, { x: x + 1, y }];
const { walkSpeed } = movimento;

interface Destination {
  tile: Tile;
  destination: MapId;
  arrival?: Tile;
}

export class GameScene extends Phaser.Scene {
  declare gridEngine: GridEngine;
  private online?: OnlineSession;
  private monsters = new Map<string, Monster>();
  private heroEquipment!: HeroEquipment;
  private player!: Phaser.GameObjects.Sprite;
  private marker!: Phaser.GameObjects.Graphics;
  private sceneTarget!: SceneTarget;
  private sceneTravel!: SceneTravel;
  private get target(): Monster | undefined { return this.sceneTarget.target; }
  private merchants = new Map<Shop, Tile>();
  private portals: Destination[] = [];
  private board!: Phaser.Tilemaps.Tilemap;
  private dragon?: Monster;
  private dragonFight?: DragonFight;
  private varkhazMusic?: VarkhazMusic;
  private velak?: Monster;
  private velakFight?: VelakFight;
  private velakMusic?: VelakMusic;
  private heroMovement!: HeroMovement;
  private inventoryActions!: InventoryActions;
  private playerCombat!: PlayerCombat;
  private enemyCombat!: EnemyCombat;
  private music?: Phaser.Sound.BaseSound;
  private sceneAudio!: SceneAudio;
  private sceneDev!: SceneDev;
  private sceneVisuals!: SceneVisuals;
  private sceneCombat!: SceneCombat;
  private getters!: SceneGetters;
  private sceneDrops!: SceneDrops;
  private tileAnimation!: TileAnimation;
  readonly graphics = readGraphics();
  private combatAudio!: CombatAudio;
  private atmosphere!: WorldAtmosphere;

  readonly state = new RunState();

  constructor() { super('Game'); }

  // API pública lida (e em alguns casos escrita) por UIScene, painéis, debugVisual e scripts de arte.
  get progress(): Progress { return this.state.progress; }
  get location(): string { return this.state.location; }
  get playing(): boolean { return this.state.playing; }
  get onlineStatus(): string { return this.state.onlineStatus; }
  get messages(): string[] { return this.state.messages; }
  get muted(): boolean { return this.state.muted; }
  set muted(value: boolean) { this.state.muted = value; }
  get devMode(): boolean { return this.state.devMode; }
  get flying(): boolean { return this.state.flying; }


  create(data: RunOptions = {}): void {
    this.enemyCombat?.clear();
    this.state.reset(data);
    this.getters = new SceneGetters({
      progress: () => this.state.progress,
      tileOf: id => this.gridEngine.getPosition(id),
      board: () => this.board,
      portals: () => this.portals,
      merchants: () => this.merchants.values(),
      monsters: () => this.monsters.values(),
      velak: () => this.velak,
      velakFight: () => this.velakFight,
      dragon: () => this.dragon,
      dragonFight: () => this.dragonFight,
      attackCooldown: () => this.playerCombat.attackCooldown
    });
    this.combatAudio = new CombatAudio(this);
    const scene = this;
    // O host lê o estado da cena por getters: copiar o valor aqui congelaria o que muda depois.
    this.sceneAudio = new SceneAudio({
      get muted() { return scene.state.muted; },
      setMuted: muted => { scene.state.muted = muted; },
      get playing() { return scene.state.playing; },
      get transitioning() { return scene.state.transitioning; },
      get velakFight() { return scene.velakFight; },
      get varkhazMusic() { return scene.varkhazMusic; },
      get velakMusic() { return scene.velakMusic; },
      get combatAudio() { return scene.combatAudio; },
      getMusic: () => scene.music,
      setMusic: music => { scene.music = music; },
      get sound() { return scene.sound; },
      saveSoundMuted: muted => saveSoundMuted(muted),
      get progress() { return scene.state.progress; }
    });
    this.monsters.clear();
    this.sceneDrops?.clear();
    this.sceneDrops = new SceneDrops({
      add: this.add,
      tweens: this.tweens,
      tileSize,
      showItemIcon: (image, item) => showItemIcon(image, item),
      pickup: (id, tile, onTaken) => this.inventoryActions.pickup(id, tile, onTaken)
    });
    this.sceneTravel = new SceneTravel({
      progress: () => this.state.progress,
      playing: () => this.state.playing,
      devMode: () => this.state.devMode,
      muted: () => this.state.muted,
      position: () => this.position,
      transitioning: () => this.state.transitioning,
      setTransitioning: value => { this.state.transitioning = value; },
      store: progress => storeProgress(progress),
      clearEnemies: () => this.enemyCombat?.clear(),
      stopUI: () => { this.scene.stop('UI'); },
      restart: data => { this.scene.restart(data); }
    });
    this.sceneTarget = new SceneTarget({
      playing: () => this.state.playing,
      flying: () => this.state.flying,
      transitioning: () => this.state.transitioning,
      uiBlocking: () => (this.scene.get('UI') as Phaser.Scene & { blocksMovement: boolean }).blocksMovement,
      camera: () => this.cameras.main,
      monsters: () => this.monsters.values(),
      hitTest: (pointer, sprites, camera, hits) => this.input.manager.hitTest(pointer, sprites, camera, hits),
      setMarkerVisible: visible => this.marker.setVisible(visible),
      shops: () => this.merchants.keys(),
      canTrade: shop => this.canTrade(shop),
      requestTrade: shop => getGameEventBus(this.game).emit('trade:request', { shop }),
      say: text => this.say(text)
    });
    this.merchants.clear();
    this.portals = [];
    this.dragon = undefined;
    this.dragonFight = undefined;
    this.varkhazMusic = undefined;
    this.velak = undefined;
    this.velakFight = undefined;
    this.velakMusic = undefined;

    this.sceneVisuals = new SceneVisuals({
      scene,
      get sprites() { return scene.state.sprites; },
      gridEngine: {
        getFacingDirection: id => scene.gridEngine.getFacingDirection(id),
        isMoving: id => scene.gridEngine.isMoving(id),
        getPosition: id => scene.gridEngine.getPosition(id),
        isTileBlocked: tile => scene.gridEngine.isTileBlocked(tile),
        getCharactersAt: tile => scene.gridEngine.getCharactersAt(tile)
      },
      get walks() { return scene.state.walks; },
      get performing() { return scene.state.performing; },
      get heroMovement() { return scene.heroMovement; },
      get playerCombat() { return scene.playerCombat; },
      get player() { return scene.player; },
      get progress() { return scene.state.progress; },
      atmosphere: {
        footstep: (target, tile) => scene.atmosphere.footstep(target, tile),
        draw: (time, worldView, sprites, quality) => scene.atmosphere.draw(time, worldView, sprites, quality)
      },
      get board() { return scene.board; },
      get portals() { return scene.portals; },
      get position() { return scene.position; },
      get bossStatus() { return scene.bossStatus; },
      get velak() { return scene.velak; },
      get lastBossPhase() { return scene.state.lastBossPhase; },
      set lastBossPhase(value: number) { scene.state.lastBossPhase = value; },
      get cameras() { return scene.cameras; },
      get graphics() { return scene.graphics; },
      get playTime() { return scene.state.playTime; },
      get flying() { return scene.state.flying; },
      get transitioning() { return scene.state.transitioning; },
      get playing() { return scene.state.playing; },
      get walkingOnDirt() { return scene.state.walkingOnDirt; },
      set walkingOnDirt(value: boolean) { scene.state.walkingOnDirt = value; },
      setWalkingOnDirt: value => { scene.state.walkingOnDirt = value; },
      heroEquipment: {
        update: (player, equipamento, direction, attack) =>
          scene.heroEquipment.update(player, equipamento, direction, attack)
      },
      sceneAudio: {
        playCombat: (cue, detune, pan) => scene.sceneAudio.playCombat(cue, detune, pan)
      },
      movimento: { footstepPan: movimento.footstepPan },
      get guests() { return scene.state.guests; }
    });

    const setup = new WorldSceneSetup(this, {
      progress: this.state.progress,
      muted: this.state.muted,
      devMode: this.state.devMode,
      playing: () => this.state.playing,
      actor: (id, skin = localHeroSkin) => this.sceneVisuals.actor(id, skin),
      gridEngine: this.gridEngine,
      hurtPlayer: amount => this.hurtPlayer(amount),
      say: text => this.say(text),
      playCombat: cue => this.sceneAudio.playCombat(cue),
      musicPhase: phase => {
        this.music?.destroy();
        this.music = undefined;
        this.velakMusic?.setPhase(phase);
      },
      awakenMusic: () => {
        this.music?.destroy();
        this.music = undefined;
        this.varkhazMusic?.start();
      },
      interact: shop => this.interact(shop),
      clearDrops: () => this.sceneDrops.clear(),
      drop: (item, tile) => this.sceneDrops.drop(item, tile),
      placeSign: (tile, name, offset) => this.sceneVisuals.placeSign(tile, name, offset),
      markTrail: (edge, start, label) => this.sceneVisuals.markTrail(edge, start, label)
    });
    const world = setup.setup();
    this.board = world.board;
    this.tileAnimation = world.tileAnimation;
    this.atmosphere = world.atmosphere;
    this.player = world.player;
    this.heroEquipment = world.heroEquipment;
    this.gridEngine = world.gridEngine;
    this.monsters = world.monsters;
    this.portals = world.portals;
    this.marker = world.marker;
    this.merchants = world.merchants;
    this.dragon = world.dragon;
    this.dragonFight = world.dragonFight;
    this.varkhazMusic = world.varkhazMusic;
    this.velak = world.velak;
    this.velakFight = world.velakFight;
    this.velakMusic = world.velakMusic;

    this.sceneDev = new SceneDev({
      get devMode() { return scene.state.devMode; },
      get transitioning() { return scene.state.transitioning; },
      get playing() { return scene.state.playing; },
      get progress() { return scene.state.progress; },
      travel: (destination, entrance) => this.travel(destination, entrance),
      getItem: id => getItem(id),
      ammoIds,
      ammunition,
      isAmmo,
      ammoLimit,
      getRangedWeapon: () => this.rangedWeapon,
      getSelectedAmmo: () => this.selectedAmmo,
      playSound: key => this.sceneAudio.playSound(key),
      getDevMode: () => this.state.devMode,
      getPlaying: () => this.state.playing,
      getTransitioning: () => this.state.transitioning,
      getFlying: () => this.state.flying,
      setFlying: value => { this.state.flying = value; },
      getPosition: () => this.position,
      getBoard: () => ({ width: this.board.width, height: this.board.height }),
      isLandingTile: tile => this.sceneVisuals.isLandingTile(tile),
      setWalkingOnDirt: value => { this.state.walkingOnDirt = value; },
      gridEngine: {
        setPosition: (id, tile) => this.gridEngine.setPosition(id, tile),
        stopMovement: id => this.gridEngine.stopMovement(id),
        setOffsetY: (id, offset) => this.gridEngine.setOffsetY(id, offset),
        getPosition: id => this.gridEngine.getPosition(id)
      },
      atmosphere: {
        footstep: (scene, tile) => this.atmosphere.footstep(scene, tile)
      },
      walks: this.state.walks,
      selectTarget: () => this.sceneTarget.select(),
      heroMovement: {
        finishDodge: () => this.heroMovement.finishDodge()
      },
      player: {
        setTint: color => this.player.setTint(color)
      },
      scene: this,
      maxVida: nivel => maxVida(nivel),
      maxMana
    });

    this.sceneCombat = new SceneCombat({
      get progress() { return scene.state.progress; },
      gridEngine: {
        getPosition: id => scene.gridEngine.getPosition(id),
        removeCharacter: id => scene.gridEngine.removeCharacter(id)
      },
      get sprites() { return scene.state.sprites; },
      get walks() { return scene.state.walks; },
      get performing() { return scene.state.performing; },
      get monsters() { return scene.monsters; },
      get target() { return scene.target; },
      marker: { setVisible: visible => scene.marker.setVisible(visible) },
      get velak() { return scene.velak; },
      set velak(value) { scene.velak = value; },
      get velakFight() { return scene.velakFight; },
      set velakFight(value) { scene.velakFight = value as VelakFight | undefined; },
      get dragon() { return scene.dragon; },
      set dragon(value) { scene.dragon = value; },
      get dragonFight() { return scene.dragonFight; },
      set dragonFight(value) { scene.dragonFight = value as DragonFight | undefined; },
      get varkhazMusic() { return scene.varkhazMusic; },
      set varkhazMusic(value) { scene.varkhazMusic = value as VarkhazMusic | undefined; },
      get velakMusic() { return scene.velakMusic; },
      sceneAudio: {
        playCombat: (cue, detune, pan) => scene.sceneAudio.playCombat(cue, detune, pan)
      },
      hurtPlayer: amount => scene.hurtPlayer(amount),
      isBoss: monster => scene.isBoss(monster),
      selectTarget: monster => scene.sceneTarget.select(monster),
      startMusic: () => scene.sceneAudio.startMusic(),
      getMusic: () => scene.music,
      setMusic: music => { scene.music = music; },
      drop: (item, tile) => scene.sceneDrops.drop(item, tile),
      say: text => scene.say(text),
      pose: (id, key, duration) => scene.sceneVisuals.pose(id, key, duration),
      float: (sprite, text, color) => scene.sceneVisuals.float(sprite, text, color),
      hitSparks: (sprite, color) => scene.sceneVisuals.hitSparks(sprite, color),
      get playTime() { return scene.state.playTime; },
      shakeCamera: (duration, strength) => scene.cameras.main.shake(duration, strength),
      requiredXp: nivel => requiredXp(nivel),
      maxVida: nivel => maxVida(nivel),
      get tweens() { return scene.tweens; },
      time: { delayedCall: (delay, callback) => scene.time.delayedCall(delay, callback) },
      save: () => scene.save(),
      items,
      visual,
      swordLoot,
      stock: (shopId: string) => stock(shopId as Shop)
    });

    for (const [id, sprite] of this.state.sprites) this.state.walks.set(id, new WalkAnimator(sprite));
    this.inventoryActions = new InventoryActions({
      progress: this.state.progress,
      playerTile: () => this.position,
      playing: () => this.state.playing,
      flying: () => this.state.flying,
      transitioning: () => this.state.transitioning,
      rangedFamily: () => this.rangedWeapon?.family,
      selectedAmmo: () => this.selectedAmmo,
      merchantTile: shop => this.merchants.get(shop),
      say: message => this.say(message),
      sound: () => this.sceneAudio.playSound('item'),
      save: () => this.save()
    });
    this.playerCombat = new PlayerCombat({
      scene: this,
      progress: this.state.progress,
      player: this.player,
      playerTile: () => this.position,
      facing: () => this.gridEngine.getFacingDirection(hero),
      turnTowards: direction => this.gridEngine.turnTowards(hero, direction),
      target: () => this.target,
      monsters: () => this.monsters.values(),
      hasMonster: monster => this.monsters.has(monster.id),
      tileOf: monster => this.gridEngine.getPosition(monster.id),
      rangedWeapon: () => this.rangedWeapon,
      selectedAmmo: () => this.selectedAmmo,
      damage: () => this.damage,
      now: () => this.state.playTime,
      playing: () => this.state.playing,
      transitioning: () => this.state.transitioning,
      flying: () => this.state.flying,
      uiBlocksCombat: () => this.sceneTarget.uiBlocksMovement(),
      invulnerableUntil: () => this.heroMovement?.invulnerableUntil ?? 0,
      heroMoving: () => this.gridEngine.isMoving(hero),
      isBoss: monster => this.isBoss(monster),
      isWalkable: tile => this.sceneVisuals.isWalkable(tile),
      tileInDirection: direction => this.sceneVisuals.stepInDirection(direction),
      setMonsterSpeed: (monster, speed) => this.gridEngine.setSpeed(monster.id, speed),
      hand: (player, weapon, direction, frame) => this.heroEquipment.hand(player, weapon, direction, frame),
      playCombat: (cue) => this.sceneAudio.playCombat(cue),
      say: message => this.say(message),
      save: () => this.save(),
      damageMonster: (monster, amount, cue) => this.sceneCombat.damageMonster(monster, amount, cue),
      hitSparks: (sprite, color) => this.sceneVisuals.hitSparks(sprite, color)
    });
    this.enemyCombat = new EnemyCombat({
      playerTile: () => this.gridEngine.getPosition(hero),
      tileOf: monster => this.gridEngine.getPosition(monster.id),
      isMoving: monster => this.gridEngine.isMoving(monster.id),
      isBlocked: tile => this.gridEngine.isBlocked(tile),
      findPath: (from, to, maxPathLength) => this.gridEngine.findShortestPath(
        { position: from, charLayer: undefined }, { position: to, charLayer: undefined }, { maxPathLength }),
      moveTo: (monster, tile, maxPathLength) => this.gridEngine.moveTo(monster.id, tile, { maxPathLength }),
      move: (monster, direction) => this.gridEngine.move(monster.id, direction),
      turnTowards: (monster, direction) => this.gridEngine.turnTowards(monster.id, direction),
      pose: (monster, name, duration) => this.sceneVisuals.pose(monster.id, name, duration),
      hurtPlayer: amount => this.hurtPlayer(amount),
      playCombat: cue => this.sceneAudio.playCombat(cue),
      hasMonster: monster => this.monsters.has(monster.id),
      transitioning: () => this.state.transitioning,
      warning: tile => this.add.rectangle(tile.x * tileSize + 16, tile.y * tileSize + 16, 27, 27, 0xb74c38, 0.28)
        .setStrokeStyle(1, 0xffa471).setDepth(15),
      schedule: (delay, callback) => {
        const timer = this.time.delayedCall(delay, callback);
        return { remove: () => timer.remove(false) };
      },
      randomDirection: () => Phaser.Utils.Array.GetRandom(directions),
      randomWanderDelay: () => Phaser.Math.Between(1300, 2600)
    });
    this.heroMovement = new HeroMovement(this, {
      isPlaying: () => this.state.playing,
      isTransitioning: () => this.state.transitioning,
      isFlying: () => this.state.flying,
      isMoving: () => this.gridEngine.isMoving(hero),
      isStepEndingAtPortal: () => this.state.stepEndsAtPortal,
      isUiBlockingMovement: () => this.sceneTarget.uiBlocksMovement(),
      now: () => this.state.playTime,
      isInsideMap: tile => tile.x >= 0 && tile.y >= 0 && tile.x < this.board.width && tile.y < this.board.height,
      facing: () => this.gridEngine.getFacingDirection(hero),
      tileInDirection: direction => this.sceneVisuals.stepInDirection(direction),
      canDodgeTo: tile => this.sceneVisuals.isWalkable(tile) && !this.gridEngine.isBlocked(tile),
      moveGrid: direction => this.gridEngine.move(hero, direction),
      setHeroSpeed: speed => this.gridEngine.setSpeed(hero, speed),
      moveFlight: (tile, direction) => {
        this.gridEngine.setPosition(hero, tile);
        this.gridEngine.turnTowards(hero, direction);
      },
      hasReadyAttack: now => this.playerCombat.hasReadyAttack(now),
      processQueuedAttack: now => this.playerCombat.processQueuedAttack(now),
      clearQueuedAttack: () => this.playerCombat.clearQueuedAttack(),
      queueAttack: () => this.playerCombat.queueAttack(),
      pointerAttack: (pointer, hits) => this.playerCombat.pointerAttack(pointer, hits),
      cycleAmmo: () => this.cycleAmmo(),
      interact: () => this.interact(),
      useAbility: index => this.playerCombat.useAbility(index),
      onDodge: () => {
        this.sceneAudio.playCombat('esquiva');
        const trace = this.add.sprite(this.player.x, this.player.y, this.player.texture.key, this.player.frame.name)
          .setOrigin(0).setDepth(this.player.depth - 1).setTint(0xbedfff).setAlpha(0.55);
        this.tweens.add({ targets: trace, alpha: 0, duration: 180, onComplete: () => trace.destroy() });
      },
      onInputHidden: () => this.combatAudio.stop()
    });
    const step = this.gridEngine.positionChangeStarted().subscribe(({ charId, enterTile }) => {
      if (charId !== hero) return;
      this.heroMovement.stepStarted(this.gridEngine.getFacingDirection(hero));
      this.state.stepEndsAtPortal = this.portals.some(({ tile, destination }) =>
        tile.x === enterTile.x && tile.y === enterTile.y &&
        (destination !== 'sonho' || this.state.progress.dragaoDerrotado || this.state.devMode));
    });

    const finished = this.gridEngine.positionChangeFinished().subscribe(({ charId }) => {
      if (charId === hero) this.heroMovement.stepFinished();
    });

    this.time.addEvent({ delay: 10000, loop: true, callback: this.save, callbackScope: this });
    this.time.addEvent({ delay: 2200, loop: true, callback: this.recover, callbackScope: this });
    const save = () => this.save();
    const visibility = () => { if (document.hidden) this.save(); };
    const onPostUpdate = (time: number, delta: number) => this.sceneVisuals.updateMovementVisuals(time, delta);
    this.events.on(Phaser.Scenes.Events.POST_UPDATE, onPostUpdate);
    window.addEventListener('pagehide', save);
    window.addEventListener('beforeunload', save);
    document.addEventListener('visibilitychange', visibility);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.enemyCombat.clear();
      this.sceneDrops.clear();
      this.events.off(Phaser.Scenes.Events.POST_UPDATE, onPostUpdate);
      step.unsubscribe();
      finished.unsubscribe();
      window.removeEventListener('pagehide', save);
      window.removeEventListener('beforeunload', save);
      document.removeEventListener('visibilitychange', visibility);
      this.music?.destroy();
      this.music = undefined;
      this.velakMusic?.stop();
      this.varkhazMusic?.stop();
      this.combatAudio.stop();
      this.online?.close();
      this.online = undefined;
    });

    this.scene.launch('UI', { world: this });
    if (this.state.playing) {
      this.cameras.main.fadeIn(240, 12, 13, 19);
      this.sceneAudio.startMusic();
      const endpoint = import.meta.env.VITE_ONLINE_URL;
      if (endpoint && !this.state.devMode) {
        this.online = new OnlineSession(players => this.showGuests(players), status => { this.state.onlineStatus = status; });
        void this.online.connect(endpoint, this.state.progress.mapa);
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
    if (!this.state.playing || this.state.transitioning) return;
    this.save();
    this.changeScene(undefined, [], false);
  }

  devTravel(destination: MapId): void {
    this.sceneDev.devTravel(destination);
  }

  devItem(id: string, equipNow: boolean): string {
    return this.sceneDev.devItem(id, equipNow);
  }

  devAmmo(id: string): string {
    return this.sceneDev.devAmmo(id);
  }

  restoreHero(): void {
    this.sceneDev.restoreHero();
  }

  toggleFlight(): boolean {
    return this.sceneDev.toggleFlight();
  }

  get position(): Tile { return this.getters.position; }
  get minimap(): MinimapData { return this.getters.minimap; }
  get bossStatus(): BossStatus | undefined { return this.getters.bossStatus; }
  private isBoss(monster?: Monster): boolean { return this.getters.isBoss(monster); }

  save(): void { this.sceneTravel.save(); }

  private travel(destination: MapId, entrance: Tile | null = null): void { this.sceneTravel.travel(destination, entrance); }

  private changeScene(progress: Progress | undefined, messages: string[], dev = this.state.devMode): void {
    this.sceneTravel.changeScene(progress, messages, dev);
  }

  toggleAudio(): void {
    this.sceneAudio.toggleAudio();
  }

  private hurtPlayer(amount: number): void {
    if (this.state.devMode || this.state.flying || this.state.transitioning || this.state.playTime < this.heroMovement.invulnerableUntil) return;
    const damage = Math.max(1, amount - this.defense);
    this.state.progress.vida = Math.max(0, this.state.progress.vida - damage);
    this.sceneVisuals.float(this.player, `-${damage}`, 0xfd9497);
    this.sceneVisuals.hitSparks(this.player, 0xff9d83);
    this.sceneAudio.playCombat('dano-heroi');
    if (!this.playerCombat.attack && !this.state.performing.has(hero)) this.sceneVisuals.pose(hero, 'hurt', 210);
    if (this.state.progress.vida > 0) return;
    this.state.progress.vida = maxVida(this.state.progress.nivel);
    this.state.progress.mana = maxMana;
    this.state.progress.mapa = 'cidade';
    this.state.progress.posicao = null;
    if (!this.state.devMode) storeProgress(this.state.progress);
    this.changeScene(this.state.progress, ['Você acordou na Vila do Carvalho.']);
  }

  say(text: string): void {
    this.state.messages = [...this.state.messages.slice(-2), text];
  }

  private recover(): void {
    if (!this.state.playing || this.state.transitioning) return;
    this.state.progress.mana = Math.min(maxMana, this.state.progress.mana + 1);
    if (!this.target) this.state.progress.vida = Math.min(maxVida(this.state.progress.nivel), this.state.progress.vida + 1);
  }

  targetAtPointer(pointer: Phaser.Input.Pointer): void { this.sceneTarget.atPointer(pointer); }

  get damage(): number { return this.getters.damage; }
  get defense(): number { return this.getters.defense; }
  get rangedWeapon() { return this.getters.rangedWeapon; }
  get selectedAmmo(): AmmoId | null { return this.getters.selectedAmmo; }

  selectAmmo(id: AmmoId): void {
    this.inventoryActions.selectAmmo(id);
  }

  cycleAmmo(): void {
    this.inventoryActions.cycleAmmo();
  }

  buyAmmo(id: AmmoId): void {
    this.inventoryActions.buyAmmo(id);
  }

  equip(index: number, slot: Slot): boolean {
    return this.inventoryActions.equip(index, slot);
  }

  unequip(slot: Slot): void {
    this.inventoryActions.unequip(slot);
  }

  buy(id: string, shop: Shop): void {
    this.inventoryActions.buy(id, shop);
  }

  sell(index: number, shop: Shop): void {
    this.inventoryActions.sell(index, shop);
  }

  canTrade(shop: Shop): boolean {
    return this.inventoryActions.canTrade(shop);
  }

  private interact(preferred?: Shop): void { this.sceneTarget.interact(preferred); }

  useAbility(index: number): void {
    this.playerCombat.useAbility(index);
  }

  get attackCooldown(): { remaining: number; progress: number } { return this.getters.attackCooldown; }

  private showGuests(players: OnlinePlayer[]): void {
    const present = new Set<string>();
    const now = performance.now();
    for (const player of players) {
      present.add(player.id);
      const x = player.x * tileSize + 16;
      const y = player.y * tileSize + 1;
      const existing = this.state.guests.get(player.id);
      if (existing) existing.receive(x, y, player.direcao, now);
      else {
        const sprite = this.add.sprite(x, y, 'cavaleiro', idleFrame(player.direcao))
          .setTint(0x9ed9e5).setAlpha(0.83).setDepth(1400);
        this.state.guests.set(player.id, new GuestMotion(sprite, x, y, player.direcao, now));
      }
    }
    for (const [id, guest] of this.state.guests) {
      if (present.has(id)) continue;
      guest.sprite.destroy();
      this.state.guests.delete(id);
    }
  }

  update(time: number, delta: number): void {
    this.tileAnimation.update(delta);
    tickItemIcons(time);
    if (!this.state.playing || this.state.transitioning) return;
    this.state.playTime += delta;
    this.playerCombat.updateAttack(this.state.playTime);
    const now = this.state.playTime;
    const position = this.gridEngine.getPosition(hero);
    this.online?.send(position, this.gridEngine.getFacingDirection(hero));
    const portal = !this.state.flying && !this.gridEngine.isMoving(hero) && this.portals.find(entry => distance(position, entry.tile) === 0);
    if (portal) {
      if (portal.destination !== 'sonho' || this.state.progress.dragaoDerrotado || this.state.devMode) {
        this.travel(portal.destination, portal.arrival ?? null);
        return;
      }
      const message = 'Derrote Varkhaz para abrir o Covil do Sonho.';
      if (this.state.messages.at(-1) !== message) this.say(message);
    }

    if (!this.sceneTarget.uiBlocksMovement()) this.heroMovement.update(now);
    if (this.state.flying) return;
    this.dragonFight?.update(now);
    this.velakFight?.update(now);
    if (this.state.transitioning) return;
    this.sceneVisuals.updateBossVisuals();

    if (this.target) {
      this.marker.setAlpha(0.78 + Math.sin(time * 0.012) * 0.20).setPosition(this.target.sprite.x + this.target.sprite.width / 2, this.target.sprite.y + this.target.sprite.height - 16);
    }
    this.enemyCombat.update([...this.monsters.values()].filter(monster =>
      !this.isBoss(monster) && !this.state.performing.has(monster.id)), position, now);
  }
}
