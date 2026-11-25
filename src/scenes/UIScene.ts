import Phaser from 'phaser';
import { ammoIds, ammunition, type AmmoId } from '../config/ranged';
import { createStatusBar } from '../ui/statusBar';
import { getItem, items, stock, slots, type Item, type Slot, type Shop } from '../config/items';
import { bagSize, clearProgress, loadProgress, maxMana, maxVida, newProgress, requiredXp } from '../systems/progress';
import { VelakHud } from '../ui/VelakHud';
import { mapIds, maps } from '../config/world';
import type { GameScene } from './GameScene';

const ivory = 0xf3e5c3;
import { pixelFrame } from '../ui/PixelFrame';
import { showItemIcon, tickItemIcons } from '../systems/SwordAura';
import { qualities, saveGraphics } from '../systems/settings';
import type { GameEventBus } from '../systems/GameEventBus';

const gold = 0xd9ad66;
const muted = 0xa0ad97;
const panel = 0x251b18;
const edge = 0x806244;

type DevTab = 'armas' | 'equipamentos' | 'municao';

type Label = Phaser.GameObjects.BitmapText;
type Cell = { hit: Phaser.GameObjects.Rectangle; icon: Phaser.GameObjects.Image };

export class UIScene extends Phaser.Scene {
  private world!: GameScene;
  private modal?: Phaser.GameObjects.Container;
  private mode: 'menu' | 'credits' | 'bag' | 'trade' | 'dev' | 'dev-items' | 'map' | 'pause' | null = null;
  private bars: ReturnType<typeof createStatusBar>[] = [];
  private stats: Label[] = [];
  private statGhosts: Phaser.GameObjects.Rectangle[] = [];
  private statFills: Phaser.GameObjects.Image[] = [];
  private message?: Label;
  private connection?: Label;
  private lastMessage = '';
  private logExpanded = false;
  private logPanel?: Phaser.GameObjects.NineSlice;
  private bagCells: Cell[] = [];
  private gearCells = new Map<Slot, Cell>();
  private tooltip?: Phaser.GameObjects.Container;
  private dragIcon?: Phaser.GameObjects.Image;
  private inventoryDetails?: Label;
  private ammoHud?: Label;
  private ammoIcon?: Phaser.GameObjects.Image;
  private ammoRows = new Map<AmmoId, Label>();
  private minimapDots?: Phaser.GameObjects.Graphics;
  private bossBar?: Phaser.GameObjects.Container;
  private bossFill?: Phaser.GameObjects.Image;
  private bossTitle?: Label;
  private velakHud?: VelakHud;
  private flightStatus?: Label;
  private hudSound?: Label;
  private cooldownLabel?: Label;
  private cooldownFill?: Phaser.GameObjects.Rectangle;

  constructor() { super('UI'); }

  get blocksMovement(): boolean { return this.mode !== null; }

  create({ world }: { world: GameScene }): void {
    this.world = world;
    this.mode = null;
    this.modal = undefined;
    this.tooltip = undefined;
    this.dragIcon = undefined;
    this.inventoryDetails = undefined;
    this.ammoHud = undefined;
    this.ammoIcon = undefined;
    this.minimapDots = undefined;
    this.bossBar = undefined;
    this.bossFill = undefined;
    this.bossTitle = undefined;
    this.velakHud = undefined;
    this.flightStatus = undefined;
    this.hudSound = undefined;
    this.cooldownLabel = undefined;
    this.cooldownFill = undefined;
    this.bars = [];
    this.stats = [];
    this.statFills = [];
    this.statGhosts = [];
    this.message = undefined;
    this.connection = undefined;
    this.lastMessage = '';
    this.logExpanded = false;
    this.logPanel = undefined;
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (!this.mode && pointer.rightButtonDown()) this.world.targetAtPointer(pointer);
    });
    this.input.keyboard!.addKey('I').on('down', () => {
      if (this.world.playing && (!this.mode || this.mode === 'bag')) this.toggleBag();
    });
    this.input.keyboard!.addKey('L').on('down', () => {
      if (!this.mode && this.world.playing) this.toggleLog();
    });
    this.input.keyboard!.addKey('M').on('down', () => this.toggleWorldMap());
    this.input.keyboard!.addKey('ESC').on('down', () => {
      if (this.mode === 'credits') this.menu();
      else if (this.mode && this.mode !== 'menu') this.closeModal();
      else if (this.world.playing) this.pauseMenu();
    });
    if (world.devMode) {
      this.input.keyboard!.addKey('F8').on('down', () => this.toggleDev());
      this.input.keyboard!.addKey('F9').on('down', () => {
        if (this.mode && this.mode !== 'dev') return;
        const flying = this.world.toggleFlight();
        this.world.say(flying ? 'Voo ligado.' : 'Voo desligado.');
        if (this.mode === 'dev') this.devPanel();
      });
    }
    const eventBus = this.game.registry.get('gameEventBus') as GameEventBus;
    const onTradeRequest = ({ shop }: { shop: Shop }) => this.openTrade(shop);
    eventBus.on('trade:request', onTradeRequest, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => eventBus.off('trade:request', onTradeRequest, this));
    if (world.playing) this.hud();
    else this.menu();
  }

  private label(x: number, y: number, text: string, size = 9, color = ivory): Label {
    return this.add.bitmapText(x, y, size <= 9 ? `pixel-${size}` : 'pixel', text, size).setTint(color);
  }

  private box(x: number, y: number, width: number, height: number, color = panel, stroke = edge): Phaser.GameObjects.Rectangle {
    return this.add.rectangle(x, y, width, height, color).setOrigin(0).setStrokeStyle(1, stroke);
  }

  private button(x: number, y: number, width: number, title: string, run: () => void, primary = false): Phaser.GameObjects.Container {
    const background = this.box(0, 0, width, 22, primary ? gold : 0x392821, primary ? 0xffd796 : edge);
    const text = this.label(width / 2, 10, title, 10, primary ? 0x2d2920 : ivory).setOrigin(0.5);
    background.setInteractive({ useHandCursor: true });
    background.on('pointerover', () => background.setFillStyle(primary ? 0xfbd391 : 0x594030));
    background.on('pointerout', () => background.setFillStyle(primary ? gold : 0x392821));
    background.on('pointerdown', (pointer: Phaser.Input.Pointer) => { if (pointer.leftButtonDown()) run(); });
    return this.add.container(x, y, [background, text]);
  }

  private closeModal(keepPaused = false): void {
    if (!keepPaused && (this.mode === 'pause' || this.mode === 'dev-items')) this.scene.resume('Game');
    this.hideTooltip();
    this.dragIcon?.destroy();
    this.dragIcon = undefined;
    this.modal?.destroy();
    this.modal = undefined;
    this.mode = null;
    this.bagCells = [];
    this.gearCells.clear();
    this.ammoRows.clear();
    this.inventoryDetails = undefined;
  }

  private open(mode: typeof this.mode): Phaser.GameObjects.Container {
    const keepPaused = mode === 'dev-items' && this.mode === 'dev-items';
    this.closeModal(keepPaused);
    this.mode = mode;
    if (mode === 'dev-items' && !keepPaused) this.scene.pause('Game');
    const veil = this.add.rectangle(0, 0, 480, 270, 0x120c0b, mode === 'menu' ? 0.51 : 0.68)
      .setOrigin(0).setInteractive();
    this.modal = this.add.container(0, 0, [veil]).setDepth(20);
    return this.modal;
  }

  private menu(): void {
    const layer = this.open('menu');
    const save = loadProgress();
    const frame = this.add.image(240, 134, 'arte-menu').setDisplaySize(450, 250);
    const shade = pixelFrame(this, 90, 58, 300, 166).setAlpha(0.94);
    const heading = this.label(240, 110, 'Aventuras de G', 24, 0xffe28a).setOrigin(0.5);
    const subtitle = this.label(240, 140, 'O DRAGÃO DAS CINZAS', 10, 0xe9c78a).setOrigin(0.5);
    const newGame = () => {
      if (save && this.footerConfirm(layer)) return;
      clearProgress();
      this.world.start(newProgress());
    };
    layer.add([frame, shade, heading, subtitle]);
    if (save) {
      layer.add(this.button(135, 168, 102, 'Continuar', () => this.world.start(save), true));
      layer.add(this.button(243, 168, 102, 'Novo jogo', newGame));
    } else {
      layer.add(this.button(178, 168, 124, 'Novo jogo', newGame, true));
    }
    layer.add(this.button(135, 197, 102, 'Modo dev', () => this.world.startDev()));
    layer.add(this.button(243, 197, 102, 'Créditos', () => this.credits()));
    layer.add(this.label(240, 247, 'WASD / SETAS    E  CONVERSAR    I  MOCHILA', 8, muted).setOrigin(0.5));
  }

  private footerConfirm(layer: Phaser.GameObjects.Container): boolean {
    if (layer.getByName('confirm')) return true;
    const confirm = this.add.container(0, 0, [
      this.box(123, 149, 234, 76, 0x192722, gold),
      this.label(240, 159, 'Apagar o progresso e recomeçar?', 10).setOrigin(0.5, 0),
      this.button(144, 188, 90, 'Cancelar', () => this.menu()),
      this.button(245, 188, 90, 'Recomeçar', () => {
        clearProgress();
        this.world.start(newProgress());
      }, true)
    ]).setName('confirm');
    confirm.first?.setInteractive();
    layer.add(confirm);
    return true;
  }

  private credits(): void {
    const layer = this.open('credits');
    const text = this.cache.text.get('credits') as string;
    const credits = this.label(60, 72, text.trim(), 9, ivory).setMaxWidth(358, ' '.charCodeAt(0));
    const mask = this.make.graphics({ x: 0, y: 0 }, false);
    mask.fillRect(58, 70, 364, 119);
    credits.setMask(mask.createGeometryMask());
    const scroll = (_pointer: Phaser.Input.Pointer, _objects: unknown[], _dx: number, dy: number) => {
      credits.y = Phaser.Math.Clamp(credits.y - Math.sign(dy) * 18, Math.min(72, 187 - credits.height), 72);
    };
    this.input.on('wheel', scroll);
    layer.once(Phaser.GameObjects.Events.DESTROY, () => {
      this.input.off('wheel', scroll);
      credits.clearMask(true);
      mask.destroy();
    });
    layer.add([
      pixelFrame(this, 44, 38, 392, 193), this.label(60, 48, 'Créditos', 13, gold), credits,
      this.button(191, 196, 98, 'Voltar', () => this.menu())
    ]);
  }

  private hud(): void {
    pixelFrame(this, 8, 8, 121, 49).setAlpha(0.94);
    this.stats.push(this.label(15, 9, '', 8, gold));
    for (const [index, title, color] of [[0, 'VIDA', 0xd65e5a], [1, 'MANA', 0x6d9fc6], [2, 'XP', 0xcfa25c]] as const) {
      const y = 24 + index * 10;
      this.label(15, y - 6, title, 8, muted);
      this.bars[index] = createStatusBar(this, 65, y, index === 2 ? color : 0x604034, 39);
      if (index < 2) {
        this.statGhosts[index] = this.add.rectangle(45, y, 39, 5, index === 0 ? 0xffad57 : 0x91d5c1)
          .setOrigin(0, 0.5);
        this.statFills[index] = this.add.image(45, y, index === 0 ? 'arte-vida' : 'arte-mana')
          .setOrigin(0, 0.5).setDisplaySize(39, 5);
      }
      this.stats.push(this.label(123, y - 6, '', 8, ivory).setOrigin(1, 0));
    }

    this.cooldownLabel = this.label(15, 46, 'ATAQUE PRONTO', 8, gold);
    this.cooldownFill = this.add.rectangle(9, 55, 119, 2, gold).setOrigin(0);
    this.ammoIcon = this.add.image(14, 65, 'municao-ui').setVisible(false);
    this.ammoHud = this.label(23, 59, '', 8, ivory).setInteractive({ useHandCursor: true });
    this.ammoHud.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.leftButtonDown() && !this.blocksMovement) this.world.cycleAmmo();
    });

    const mapX = 445;
    const mapY = 32;
    pixelFrame(this, mapX - 29, mapY - 28, 57, 56);
    this.add.image(mapX, mapY, `mini-${this.world.progress.mapa}`).setDisplaySize(40, 22);
    this.minimapDots = this.add.graphics();
    this.add.image(mapX, mapY, 'arte-bussola').setDisplaySize(60, 60);
    this.label(469, 60, this.world.location, 8, ivory).setOrigin(1, 0);
    this.label(469, 70, 'M Mapa', 8, gold).setOrigin(1, 0);
    this.add.zone(433, 42, 74, 78).setInteractive({ useHandCursor: true })
      .on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        if (pointer.leftButtonDown()) this.toggleWorldMap();
      });
    this.connection = this.label(469, 81, '', 8, ivory).setOrigin(1, 0);

    this.logPanel = pixelFrame(this, 8, 223, 235, 39).setAlpha(0.94);
    this.button(14, 226, 58, 'L Registro', () => this.toggleLog());
    this.message = this.label(78, 225, '', 8).setMaxWidth(158, 32);

    ['F1', 'F2', 'F3', 'F4'].forEach((key, index) => {
      this.button(351 + 29 * index, 215, 26, key, () => this.world.useAbility(index));
    });
    this.button(351, 240, 79, 'I Mochila', () => this.toggleBag());
    const audioButton = this.button(433, 240, 31, this.world.muted ? 'Mudo' : 'Som', () => {
      this.world.toggleAudio();
      this.hudSound?.setText(this.world.muted ? 'Mudo' : 'Som');
    });
    this.hudSound = audioButton.getAt(1) as Label;
    if (this.world.devMode) {
      this.button(280, 240, 67, 'F8 Dev', () => this.toggleDev());
      this.flightStatus = this.label(15, 73, '', 8, 0xa7ecff);
    }
    if (this.world.progress.mapa === 'sonho') {
      this.velakHud = new VelakHud(this);
      return;
    }
    const frame = pixelFrame(this, 0, 0, 190, 34);
    const seal = this.add.image(17, 17, 'arte-icone-dragao').setDisplaySize(24, 24);
    const backing = this.add.rectangle(33, 19, 148, 8, 0x321928).setOrigin(0);
    this.bossFill = this.add.image(33, 19, 'arte-lava').setOrigin(0).setDisplaySize(148, 8);
    this.bossTitle = this.label(252, 10, '', 8, 0xffd3a0).setOrigin(0.5).setDepth(1).setVisible(false);
    this.bossBar = this.add.container(145, 4, [frame, backing, this.bossFill, seal]).setVisible(false);
  }

  private toggleLog(): void {
    this.logExpanded = !this.logExpanded;
    this.logPanel?.setPosition(8, this.logExpanded ? 181 : 223).setSize(this.logExpanded ? 326 : 235, this.logExpanded ? 81 : 39);
    this.message?.setPosition(78, this.logExpanded ? 186 : 225).setMaxWidth(this.logExpanded ? 243 : 158, 32);
    this.lastMessage = '';
  }

  private toggleWorldMap(): void {
    if (!this.world.playing) return;
    if (this.mode === 'map') {
      this.closeModal();
      return;
    }
    if (this.mode) return;
    const layer = this.open('map');
    const progress = this.world.progress;
    layer.add([
      this.box(64, 33, 352, 205),
      this.label(82, 41, 'MAPA GERAL', 14, gold),
      this.label(82, 65, `${progress.descobertos.length}/${mapIds.length} regiões descobertas`, 8, ivory),
      this.button(377, 39, 23, 'X', () => this.closeModal()),
      this.label(82, 219, 'Siga as setas nas trilhas para atravessar as bordas.', 8, muted)
    ]);
    mapIds.forEach((map, index) => {
      const x = 82 + (index % 2) * 161;
      const y = 84 + Math.floor(index / 2) * 65;
      const known = progress.descobertos.includes(map);
      const here = progress.mapa === map;
      layer.add(this.box(x, y, 153, 58, here ? 0x51402b : 0x2d211b, here ? gold : edge));
      if (known) {
        layer.add(this.add.image(x + 37, y + 29, `mini-${map}`).setDisplaySize(63, 43));
        const title = this.label(x + 75, y + 10, maps[map], 8, ivory).setMaxWidth(74, 32);
        layer.add([title, this.label(x + 75, y + 40, here ? 'VOCÊ ESTÁ AQUI' : 'Descoberta', 8, here ? gold : muted)]);
      } else {
        layer.add(this.label(x + 76, y + 24, 'Região desconhecida', 8, muted).setOrigin(0.5));
      }
    });
  }

  private pauseMenu(): void {
    const layer = this.open('pause');
    this.scene.pause('Game');
    const soundLabel = () => this.world.muted ? 'Som: desligado' : 'Som: ligado';
    const sound = this.button(119, 108, 116, soundLabel(), () => {
      this.world.toggleAudio();
      (sound.getAt(1) as Label).setText(soundLabel());
      this.hudSound?.setText(this.world.muted ? 'Mudo' : 'Som');
    });
    const displayLabel = () => document.fullscreenElement ? 'Modo janela' : 'Tela cheia';
    const display = this.button(245, 108, 116, displayLabel(), () => {
      const change = document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen();
      void change.then(() => {
        if (this.modal === layer) (display.getAt(1) as Label).setText(displayLabel());
      }).catch(() => this.world.say('O modo de tela cheia não está disponível.'));
    });
    const options = this.world.graphics;
    const quality = this.button(119, 135, 116, `Gráficos: ${options.quality}`, () => {
      options.quality = qualities[(qualities.indexOf(options.quality) + 1) % qualities.length];
      saveGraphics(options);
      (quality.getAt(1) as Label).setText(`Gráficos: ${options.quality}`);
    });
    const shakeLabel = () => options.shake ? 'Tremor: ligado' : 'Tremor: desligado';
    const shake = this.button(245, 135, 116, shakeLabel(), () => {
      options.shake = !options.shake;
      saveGraphics(options);
      (shake.getAt(1) as Label).setText(shakeLabel());
    });
    layer.add([
      this.add.image(240, 135, 'arte-menu').setDisplaySize(307, 196),
      pixelFrame(this, 102, 56, 276, 161).setAlpha(0.98),
      this.label(119, 73, 'JOGO PAUSADO', 15, gold),
      this.label(119, 94, 'CONFIGURAÇÕES', 8, muted),
      sound, display, quality, shake,
      this.button(119, 167, 116, 'Continuar', () => this.closeModal(), true),
      this.button(245, 167, 116, 'Menu inicial', () => {
        this.closeModal();
        this.world.returnToMenu();
      }),
      this.label(119, 198, 'Esc para continuar', 8, muted)
    ]);
  }

  private toggleDev(): void {
    if (!this.world.devMode) return;
    if (this.mode === 'dev') this.closeModal();
    else if (!this.mode || this.mode === 'dev-items') this.devPanel();
  }

  private devPanel(): void {
    const layer = this.open('dev');
    layer.add([
      this.box(64, 46, 352, 179),
      this.label(81, 54, 'MODO DEV', 14, gold),
      this.label(81, 76, 'Sessão separada do seu progresso normal.', 9, ivory),
      this.label(81, 95, 'TELEPORTE', 9, gold),
      this.button(279, 51, 93, 'Itens de teste', () => this.devCatalog('armas'), true),
      this.button(380, 51, 23, 'X', () => this.closeModal())
    ]);
    const destinations = { cidade: 'Vila', ruinas: 'Cripta', cume: 'Pico', sonho: 'Covil' };
    mapIds.forEach((map, index) => layer.add(this.button(81 + index * 79, 109, 76, destinations[map], () => this.world.devTravel(map))));
    const inDream = this.world.progress.mapa === 'sonho';
    const inArena = this.world.progress.mapa === 'cume' || inDream;
    layer.add([
      this.button(81, 143, 102, inDream ? 'Reiniciar Velak' : inArena ? 'Reiniciar Varkhaz' : 'Testar Varkhaz',
        () => this.world.devTravel(inDream ? 'sonho' : 'cume'), true),
      this.button(187, 143, 102, inArena ? 'Sair do boss' : 'Restaurar vida', () => {
        if (inArena) this.world.devTravel('cidade');
        else {
          this.world.restoreHero();
          this.world.say('Vida e mana restauradas.');
          this.closeModal();
        }
      }),
      this.button(293, 143, 102, this.world.flying ? 'F9 Voo ligado' : 'F9 Ligar voo', () => {
        this.world.toggleFlight();
        this.closeModal();
      }),
      this.button(81, 183, 124, 'Voltar ao menu', () => this.world.returnToMenu()),
      ...(!inDream ? [this.button(214, 183, 84, 'Testar Velak', () => this.world.devTravel('sonho'))] : []),
      ...(inArena ? [this.button(inDream ? 215 : 301, 183, inDream ? 132 : 94, 'Vida e mana', () => {
        this.world.restoreHero();
        this.closeModal();
      })] : [])
    ]);
  }

  private devCatalog(tab: DevTab, selectedId?: string, feedback = ''): void {
    if (!this.world.playing || !this.world.devMode) return;
    const entries = tab === 'municao'
      ? ammoIds.map(id => ({ id, label: ammunition[id].name, icon: ammunition[id].frame }))
      : Object.values(items).filter(item => tab === 'armas' ? item.tipo === 'arma' : item.tipo !== 'arma')
        .map(item => ({ id: item.id, label: item.nome, icon: item.icone }));
    const layer = this.open('dev-items');
    const selected = entries.find(entry => entry.id === selectedId) ?? entries[0];
    const tabs = [['armas', 'Armas'], ['equipamentos', 'Equipamentos'], ['municao', 'Munição']] as const;
    // Oito itens por página; a página acompanha o item selecionado.
    const perPage = 8;
    const pages = Math.ceil(entries.length / perPage);
    const page = Math.floor(entries.indexOf(selected) / perPage);
    const turn = (step: number) => this.devCatalog(tab, entries[((page + step + pages) % pages) * perPage].id);
    layer.add([
      this.box(49, 17, 382, 235),
      this.label(66, 25, 'ITENS DE TESTE', 14, gold),
      this.button(345, 23, 69, 'Voltar', () => this.devPanel()),
      ...tabs.map(([id, label], index) => this.button(66 + index * 109, 50, 102, label,
        () => this.devCatalog(id), tab === id))
    ]);
    if (pages > 1) {
      layer.add([
        this.button(250, 23, 23, '<', () => turn(-1)),
        this.label(296, 28, `${page + 1}/${pages}`, 8, muted).setOrigin(0.5, 0),
        this.button(318, 23, 23, '>', () => turn(1))
      ]);
    }
    entries.slice(page * perPage, (page + 1) * perPage).forEach(({ id, label, icon }, index) => {
      const x = 66 + (index % 2) * 178;
      const y = 83 + Math.floor(index / 2) * 27;
      const active = id === selected.id;
      const item = getItem(id);
      const equipped = item && this.world.progress.equipamento[item.tipo] === id;
      const hit = this.box(x, y, 170, 23, active ? 0x55402d : 0x2d211b, active ? gold : edge)
        .setInteractive({ useHandCursor: true });
      hit.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        if (pointer.leftButtonDown()) this.devCatalog(tab, id);
      });
      layer.add([
        hit,
        tab === 'municao'
          ? this.add.image(x + 14, y + 11, 'municao-ui', icon)
          : showItemIcon(this.add.image(x + 14, y + 11, 'items', icon), item),
        this.label(x + 29, y + 4, label, 8, equipped ? gold : ivory)
      ]);
    });
    const item = getItem(selected.id);
    const details = item
      ? `ATQ +${item.ataque}   DEF +${item.defesa}${item.disparo ? `   ALCANCE ${item.disparo.range}` : ''}`
      : `ESTOQUE ${this.world.progress.municao[selected.id as AmmoId] ?? 0}`;
    layer.add([
      this.label(67, 195, feedback || details, 8, feedback ? gold : muted),
      this.button(67, 215, 151, item ? 'Equipar' : 'Carregar +30', () => {
        const result = item ? this.world.devItem(item.id, true) : this.world.devAmmo(selected.id);
        this.devCatalog(tab, selected.id, result);
      }, true)
    ]);
    if (item) {
      layer.add(this.button(228, 215, 185, 'Adicionar à mochila', () => {
        this.devCatalog(tab, item.id, this.world.devItem(item.id, false));
      }));
    }
  }

  private updateMinimap(): void {
    if (!this.minimapDots) return;
    const { width, height, markers } = this.world.minimap;
    this.minimapDots.clear();
    for (const { tile, color } of markers) {
      const radius = color === 0xfaf8e0 ? 1.5 : 0.85;
      const x = 425 + ((tile.x + 0.5) / width) * 40;
      const y = 21 + ((tile.y + 0.5) / height) * 22;
      this.minimapDots.fillStyle(0x1d1010).fillCircle(x, y, radius + 1);
      this.minimapDots.fillStyle(color).fillCircle(x, y, radius);
    }
  }

  private toggleBag(): void {
    if (this.mode === 'bag') this.closeModal();
    else if (this.world.playing) this.inventory('bag');
  }

  private openTrade(shop: Shop): void {
    if (this.world.canTrade(shop)) this.inventory('trade', shop, false, 0);
  }

  private inventory(mode: 'bag' | 'trade', shop?: Shop, showAmmo = false, page = 0): void {
    const layer = this.open(mode);
    const hasAmmoTab = !shop || shop === 'ferreiro';
    layer.add([
      this.add.image(240, 134, shop ? 'arte-loja' : 'arte-menu').setDisplaySize(346, 223),
      pixelFrame(this, 82, 40, 316, 189).setAlpha(0.98),
      this.label(96, 49, shop === 'ferreiro' ? 'Bram, ferreiro de armas' : shop ? 'Alda, loja de itens' : 'Inventário', 13, gold),
      this.label(96, 68, shop ? 'Clique no estoque para comprar; na mochila, para vender.' : 'Arraste para equipar. Clique no equipamento para guardar.', 8, muted),
      this.button(363, 45, 23, 'X', () => this.closeModal()),
      this.label(96, 86, 'MOCHILA', 9, gold),
      this.label(216, 86, showAmmo ? (shop ? 'ESTOQUE' : 'ALJAVA') : shop ? 'MERCADORIAS' : 'EQUIPAMENTO', 9, gold)
    ]);
    if (hasAmmoTab) {
      const nextTab = showAmmo ? (shop ? 'Armas' : 'Equipar') : 'Munição';
      layer.add(this.button(315, 76, 69, nextTab, () => this.inventory(mode, shop, !showAmmo, page)));
    }
    if (!shop && !showAmmo) {
      layer.add(this.add.image(148, 150, 'arte-mochila').setDisplaySize(115, 105).setAlpha(0.48));
      layer.add(this.add.image(284, 146, 'arte-equipamento').setDisplaySize(152, 104).setAlpha(0.33));
    }
    this.inventoryDetails = this.label(96, 207, '', 9, muted);
    layer.add(this.inventoryDetails);
    for (let i = 0; i < bagSize; i++) {
      const x = 96 + (i % 4) * 26;
      const y = 101 + Math.floor(i / 4) * 20;
      const cell = this.cell(x, y, () => {
        const id = this.world.progress.mochila[i];
        return id ? getItem(id) : undefined;
      });
      layer.add([cell.hit, cell.icon]);
      this.bagCells.push(cell);
      if (shop) {
        cell.hit.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
          if (pointer.leftButtonDown()) this.world.sell(i, shop);
        });
      } else {
        this.input.setDraggable(cell.hit);
        cell.hit.on('dragstart', (pointer: Phaser.Input.Pointer) => {
          const id = this.world.progress.mochila[i];
          if (!id) return;
          this.hideTooltip();
          const point = this.uiPoint(pointer);
          this.dragIcon = showItemIcon(this.add.image(point.x, point.y, 'items'), getItem(id)).setDepth(25);
        });
        cell.hit.on('drag', (pointer: Phaser.Input.Pointer) => {
          const point = this.uiPoint(pointer);
          this.dragIcon?.setPosition(point.x, point.y);
        });
        cell.hit.on('dragend', (pointer: Phaser.Input.Pointer) => {
          if (!this.dragIcon) return;
          this.dragIcon.destroy();
          this.dragIcon = undefined;
          const point = this.uiPoint(pointer);
          for (const [slot, target] of this.gearCells) {
            if (target.hit.getBounds().contains(point.x, point.y)) {
              this.world.equip(i, slot);
              break;
            }
          }
        });
      }
    }
    if (showAmmo) {
      ammoIds.forEach((id, index) => {
        const ammo = ammunition[id];
        const y = 100 + index * 17;
        const hit = this.box(215, y, 168, 16, 0x362922, 0x795c40).setInteractive({ useHandCursor: true });
        const icon = this.add.image(224, y + 8, 'municao-ui', ammo.frame);
        const label = this.label(235, y + 1, '', 8);
        this.ammoRows.set(id, label);
        hit.on('pointerover', () => hit.setFillStyle(0x614531));
        hit.on('pointerout', () => hit.setFillStyle(0x362922));
        hit.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
          if (!pointer.leftButtonDown()) return;
          if (shop) this.world.buyAmmo(id);
          else if (this.world.rangedWeapon?.family === ammo.family) this.world.selectAmmo(id);
          else this.world.say('Essa munição não é compatível com a arma equipada.');
        });
        layer.add([hit, icon, label]);
      });
    } else if (shop) {
      // Cinco mercadorias por página; a linha de baixo fica livre para o ouro e os atributos.
      const goods = stock(shop);
      const perPage = 5;
      const pages = Math.ceil(goods.length / perPage);
      const current = Math.min(page, pages - 1);
      if (pages > 1) {
        const turn = (step: number) => this.inventory(mode, shop, showAmmo, (current + step + pages) % pages);
        layer.add([
          this.button(215, 184, 23, '<', () => turn(-1)),
          this.label(299, 190, `Página ${current + 1} de ${pages}`, 8, muted).setOrigin(0.5, 0),
          this.button(360, 184, 23, '>', () => turn(1))
        ]);
      }
      goods.slice(current * perPage, (current + 1) * perPage).forEach((item, index) => {
        const y = 99 + index * 17;
        const hit = this.box(215, y, 168, 16, 0x362922, 0x795c40).setInteractive({ useHandCursor: true });
        const icon = showItemIcon(this.add.image(225, y + 8, 'items', item.icone), item);
        const label = this.label(235, y + 1, `${item.nome}  ${item.preco} ou.`, 8);
        hit.on('pointerdown', (pointer: Phaser.Input.Pointer) => { if (pointer.leftButtonDown()) this.world.buy(item.id, shop); });
        hit.on('pointerover', () => hit.setFillStyle(0x614531));
        hit.on('pointerout', () => hit.setFillStyle(0x362922));
        layer.add([hit, icon, label]);
      });
    } else {
      slots.forEach((slot, index) => {
        const x = 216 + (index % 2) * 86;
        const y = 101 + Math.floor(index / 2) * 31;
        const cell = this.cell(x, y, () => {
          const id = this.world.progress.equipamento[slot];
          return id ? getItem(id) : undefined;
        });
        cell.hit.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
          if (pointer.leftButtonDown()) this.world.unequip(slot);
        });
        this.gearCells.set(slot, cell);
        layer.add([cell.hit, cell.icon, this.label(x + 28, y + 3, slot, 8, muted)]);
      });
    }
    this.refreshInventory();
  }

  private cell(x: number, y: number, item: () => Item | undefined): Cell {
    const hit = this.box(x, y, 23, 18, 0x362922, 0x74573b).setInteractive({ useHandCursor: true });
    const icon = this.add.image(x + 11, y + 9, 'items').setVisible(false);
    hit.on('pointerover', (pointer: Phaser.Input.Pointer) => {
      hit.setStrokeStyle(1, gold);
      if (item() && !this.dragIcon) this.showTooltip(pointer, item()!);
    });
    hit.on('pointerout', () => {
      hit.setStrokeStyle(1, 0x74573b);
      this.hideTooltip();
    });
    return { hit, icon };
  }

  private uiPoint(pointer: Phaser.Input.Pointer): Phaser.Math.Vector2 {
    return this.cameras.main.getWorldPoint(pointer.x, pointer.y);
  }

  private showTooltip(pointer: Phaser.Input.Pointer, item: Item): void {
    this.hideTooltip();
    const point = this.uiPoint(pointer);
    const x = Math.min(point.x + 10, 355);
    const y = Math.min(point.y + 12, 239);
    this.tooltip = this.add.container(x, y, [
      this.box(0, 0, 122, 28, 0x172322, gold),
      this.label(5, 2, item.nome, 9, item.cor),
      this.label(5, 14, item.disparo
        ? `Ataque +${item.ataque}  Alcance ${item.disparo.range}`
        : `Ataque +${item.ataque}  Defesa +${item.defesa}`, 8, ivory)
    ]).setDepth(24);
  }

  private hideTooltip(): void {
    this.tooltip?.destroy();
    this.tooltip = undefined;
  }

  private refreshInventory(): void {
    const progress = this.world.progress;
    const update = (cell: Cell, id?: string | null) => {
      const item = id ? getItem(id) : undefined;
      showItemIcon(cell.icon, item).setVisible(Boolean(item));
    };
    this.bagCells.forEach((cell, index) => update(cell, progress.mochila[index]));
    this.gearCells.forEach((cell, slot) => update(cell, progress.equipamento[slot]));
    const selected = this.world.selectedAmmo;
    for (const [id, label] of this.ammoRows) {
      const ammo = ammunition[id];
      const count = progress.municao[id] ?? 0;
      const suffix = this.mode === 'trade' ? ` ${ammo.pack}x/${ammo.price} ou.` : ` x${count}`;
      label.setText(ammo.name + suffix).setTint(this.mode === 'bag' && selected === id ? gold : ivory);
    }
    this.inventoryDetails?.setText(`Ouro ${progress.ouro}     Ataque ${this.world.damage}     Defesa ${this.world.defense}`);
  }

  update(time: number): void {
    tickItemIcons(time);
    if (!this.world.playing) return;
    this.updateMinimap();
    const cooldown = this.world.attackCooldown;
    const ready = cooldown.remaining === 0;
    this.cooldownLabel?.setText(ready ? 'ATAQUE PRONTO' : `RECARGA  ${(Math.ceil(cooldown.remaining / 100) / 10).toFixed(1).replace('.', ',')} s`)
      .setTint(ready ? gold : 0xffb68e);
    this.cooldownFill?.setDisplaySize(119 * cooldown.progress, 2).setFillStyle(ready ? gold : 0xe98553);
    const selectedAmmo = this.world.selectedAmmo;
    this.ammoIcon?.setVisible(Boolean(selectedAmmo));
    this.ammoHud?.setVisible(Boolean(selectedAmmo));
    if (selectedAmmo) {
      const ammo = ammunition[selectedAmmo];
      const count = this.world.progress.municao[selectedAmmo] ?? 0;
      this.ammoIcon?.setFrame(ammo.frame);
      this.ammoHud?.setText(`${ammo.name} x${count}  T`).setTint(count > 0 ? ivory : 0xff9c88);
    }
    this.flightStatus?.setText(this.world.flying ? 'DEV IMORTAL · VOO LIGADO' : 'DEV IMORTAL');
    const encounter = this.world.bossStatus;
    this.velakHud?.update(time, encounter?.id === 'velak' ? encounter : undefined);
    const boss = encounter?.id === 'dragao' ? encounter : undefined;
    this.bossBar?.setVisible(Boolean(boss));
    this.bossTitle?.setVisible(Boolean(boss));
    if (boss) {
      this.bossFill?.setCrop(0, 0, this.bossFill.width * boss.life / boss.total, this.bossFill.height);
      this.bossTitle?.setText(`VARKHAZ  ·  FASE ${boss.phase}  ·  ${boss.life}/${boss.total}`);
    }
    this.connection?.setText(this.world.onlineStatus);
    const { nivel, vida, mana, xp } = this.world.progress;
    const maximum = [maxVida(nivel), maxMana, requiredXp(nivel)];
    this.stats[0]?.setText(`NÍVEL ${nivel}`);
    [vida, mana, xp].forEach((value, index) => {
      const ratio = value / maximum[index];
      this.bars[index]?.setValue(index === 2 ? ratio : 0);
      const fill = this.statFills[index];
      if (fill) {
        const ghost = this.statGhosts[index];
        const target = Math.round(39 * ratio);
        ghost.setDisplaySize(Math.max(target, ghost.displayWidth - 0.22), 5);
        const visible = Math.round(fill.width * ratio);
        fill.setCrop(0, 0, visible, fill.height);
      }
      this.stats[index + 1]?.setText(`${value}/${maximum[index]}`);
    });
    const latest = this.world.messages.at(-1) ?? '';
    const message = this.logExpanded ? this.world.messages.join('\n') : latest.length > 78 ? latest.slice(0, 75) + '...' : latest;
    if (message !== this.lastMessage) {
      this.lastMessage = message;
      this.message?.setText(message);
    }
    if (this.mode === 'bag' || this.mode === 'trade') this.refreshInventory();
  }
}
