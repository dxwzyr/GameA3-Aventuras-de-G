import Phaser from 'phaser';
import { createStatusBar } from '../ui/statusBar';
import { getItem, items, slots, type Item, type Slot } from '../config/items';
import { bagSize, clearProgress, loadProgress, maxMana, maxVida, newProgress, requiredXp } from '../systems/progress';
import type { GameScene } from './GameScene';

const ivory = 0xf3e5c3;
const gold = 0xd9ad66;
const muted = 0xa0ad97;
const panel = 0x172724;
const edge = 0x64705b;

type Label = Phaser.GameObjects.BitmapText;
type Cell = { hit: Phaser.GameObjects.Rectangle; icon: Phaser.GameObjects.Image };

export class UIScene extends Phaser.Scene {
  private world!: GameScene;
  private modal?: Phaser.GameObjects.Container;
  private mode: 'menu' | 'credits' | 'bag' | 'trade' | null = null;
  private bars: ReturnType<typeof createStatusBar>[] = [];
  private stats: Label[] = [];
  private message?: Label;
  private connection?: Label;
  private lastMessage = '';
  private bagCells: Cell[] = [];
  private gearCells = new Map<Slot, Cell>();
  private tooltip?: Phaser.GameObjects.Container;
  private dragIcon?: Phaser.GameObjects.Image;
  private inventoryDetails?: Label;

  constructor() { super('UI'); }

  get blocksMovement(): boolean { return this.mode !== null; }

  create({ world }: { world: GameScene }): void {
    this.world = world;
    this.mode = null;
    this.modal = undefined;
    this.tooltip = undefined;
    this.dragIcon = undefined;
    this.inventoryDetails = undefined;
    this.bars = [];
    this.stats = [];
    this.message = undefined;
    this.connection = undefined;
    this.lastMessage = '';
    this.input.keyboard!.addKey('I').on('down', () => {
      if (this.world.playing) this.toggleBag();
    });
    this.input.keyboard!.addKey('ESC').on('down', () => {
      if (this.mode === 'credits') this.menu();
      else if (this.mode === 'bag' || this.mode === 'trade') this.closeModal();
    });
    this.events.on('trade', this.openTrade, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off('trade', this.openTrade, this));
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
    const background = this.box(0, 0, width, 22, primary ? gold : 0x233632, primary ? 0xffd796 : edge);
    const text = this.label(width / 2, 10, title, 10, primary ? 0x2d2920 : ivory).setOrigin(0.5);
    background.setInteractive({ useHandCursor: true });
    background.on('pointerover', () => background.setFillStyle(primary ? 0xfbd391 : 0x394d43));
    background.on('pointerout', () => background.setFillStyle(primary ? gold : 0x233632));
    background.on('pointerdown', (pointer: Phaser.Input.Pointer) => { if (pointer.leftButtonDown()) run(); });
    return this.add.container(x, y, [background, text]);
  }

  private closeModal(): void {
    this.hideTooltip();
    this.dragIcon?.destroy();
    this.dragIcon = undefined;
    this.modal?.destroy();
    this.modal = undefined;
    this.mode = null;
    this.bagCells = [];
    this.gearCells.clear();
    this.inventoryDetails = undefined;
  }

  private open(mode: typeof this.mode): Phaser.GameObjects.Container {
    this.closeModal();
    this.mode = mode;
    const veil = this.add.rectangle(0, 0, 480, 270, 0x0f1916, mode === 'menu' ? 0.51 : 0.68)
      .setOrigin(0).setInteractive();
    this.modal = this.add.container(0, 0, [veil]).setDepth(20);
    return this.modal;
  }

  private menu(): void {
    const layer = this.open('menu');
    const save = loadProgress();
    const ornament = this.add.graphics();
    ornament.lineStyle(1, gold, 0.8);
    ornament.lineBetween(118, 80, 213, 80);
    ornament.lineBetween(267, 80, 362, 80);
    ornament.fillStyle(gold);
    ornament.fillPoints([{ x: 240, y: 66 }, { x: 249, y: 80 }, { x: 240, y: 94 }, { x: 231, y: 80 }], true);
    ornament.fillStyle(0x3b5143);
    ornament.fillPoints([{ x: 240, y: 71 }, { x: 245, y: 80 }, { x: 240, y: 89 }, { x: 235, y: 80 }], true);
    const heading = this.add.text(240, 111, 'Aventuras de G', {
      fontFamily: 'Georgia, serif', fontSize: '35px', color: '#f8e7c5',
      shadow: { offsetY: 2, color: '#12221b', fill: true }
    }).setOrigin(0.5);
    const subtitle = this.label(240, 140, 'VALE DO CARVALHO', 10, 0xe9c78a).setOrigin(0.5);
    const newGame = () => {
      if (save && this.footerConfirm(layer)) return;
      clearProgress();
      this.world.start(newProgress());
    };
    layer.add([ornament, heading, subtitle]);
    if (save) {
      layer.add(this.button(135, 168, 102, 'Continuar', () => this.world.start(save), true));
      layer.add(this.button(243, 168, 102, 'Novo jogo', newGame));
    } else {
      layer.add(this.button(178, 168, 124, 'Novo jogo', newGame, true));
    }
    layer.add(this.button(197, 197, 86, 'Créditos', () => this.credits()));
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
      this.box(44, 38, 392, 193), this.label(60, 48, 'Créditos', 13, gold), credits,
      this.button(191, 196, 98, 'Voltar', () => this.menu())
    ]);
  }

  private hud(): void {
    this.add.container(0, 0, [
      this.box(9, 9, 143, 55).setFillStyle(panel, 0.96),
      this.label(16, 12, 'GUERREIRO', 9, gold),
      this.box(333, 9, 138, 23).setFillStyle(panel, 0.96),
      this.label(402, 14, this.world.location, 9, ivory).setOrigin(0.5, 0)
    ]);
    this.connection = this.label(470, 34, '', 8, ivory).setOrigin(1, 0);
    this.stats.push(this.label(143, 12, '', 9, muted).setOrigin(1, 0));
    for (const [index, title, color] of [[0, 'VIDA', 0xd65e5a], [1, 'MANA', 0x6d9fc6], [2, 'XP', 0xcfa25c]] as const) {
      const y = 29 + index * 12;
      this.label(16, y - 6, title, 8, muted);
      this.bars.push(createStatusBar(this, 86, y, color));
      this.stats.push(this.label(143, y - 6, '', 8, ivory).setOrigin(1, 0));
    }
    this.box(9, 211, 264, 49).setFillStyle(panel, 0.96);
    this.label(16, 214, 'REGISTRO', 8, gold);
    this.message = this.label(16, 224, '', 8);
    this.box(286, 236, 185, 24).setFillStyle(panel, 0.96);
    this.label(296, 242, 'CLIQUE DIR.  ALVO', 8, muted);
    this.button(389, 237, 52, 'I Mochila', () => this.toggleBag());
    const audioButton = this.button(443, 237, 27, this.world.muted ? 'Off' : 'Som', () => {
      this.world.toggleAudio();
      (audioButton.getAt(1) as Label).setText(this.world.muted ? 'Off' : 'Som');
    });
  }

  private toggleBag(): void {
    if (this.mode === 'bag') this.closeModal();
    else if (this.world.playing) this.inventory('bag');
  }

  private openTrade(): void {
    if (this.world.canTrade()) this.inventory('trade');
  }

  private inventory(mode: 'bag' | 'trade'): void {
    const layer = this.open(mode);
    const shop = mode === 'trade';
    layer.add([
      this.box(82, 40, 316, 189, panel, gold),
      this.label(96, 49, shop ? 'Alda, mercadora do vale' : 'Inventário', 13, gold),
      this.label(96, 68, shop ? 'Escolha um item para comprar. Na mochila, clique para vender.' : 'Arraste para equipar. Clique no equipamento para guardar.', 8, muted),
      this.button(363, 45, 23, 'X', () => this.closeModal()),
      this.label(96, 86, 'MOCHILA', 9, gold),
      this.label(216, 86, shop ? 'MERCADORIAS' : 'EQUIPAMENTO', 9, gold)
    ]);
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
          if (pointer.leftButtonDown()) this.world.sell(i);
        });
      } else {
        this.input.setDraggable(cell.hit);
        cell.hit.on('dragstart', (pointer: Phaser.Input.Pointer) => {
          const id = this.world.progress.mochila[i];
          if (!id) return;
          this.hideTooltip();
          this.dragIcon = this.add.image(pointer.x, pointer.y, 'items', getItem(id)!.icone).setDepth(25);
        });
        cell.hit.on('drag', (pointer: Phaser.Input.Pointer) => this.dragIcon?.setPosition(pointer.x, pointer.y));
        cell.hit.on('dragend', (pointer: Phaser.Input.Pointer) => {
          if (!this.dragIcon) return;
          this.dragIcon.destroy();
          this.dragIcon = undefined;
          for (const [slot, target] of this.gearCells) {
            if (target.hit.getBounds().contains(pointer.x, pointer.y)) {
              this.world.equip(i, slot);
              break;
            }
          }
        });
      }
    }
    if (shop) {
      Object.values(items).forEach((item, index) => {
        const y = 99 + index * 17;
        const hit = this.box(215, y, 168, 16, 0x263a34, 0x46594b).setInteractive({ useHandCursor: true });
        const label = this.label(221, y + 1, `${item.nome}  ${item.preco} ou.`, 8);
        hit.on('pointerdown', (pointer: Phaser.Input.Pointer) => { if (pointer.leftButtonDown()) this.world.buy(item.id); });
        hit.on('pointerover', () => hit.setFillStyle(0x405348));
        hit.on('pointerout', () => hit.setFillStyle(0x263a34));
        layer.add([hit, label]);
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
    const hit = this.box(x, y, 23, 18, 0x263a34, 0x4b6153).setInteractive({ useHandCursor: true });
    const icon = this.add.image(x + 11, y + 9, 'items').setVisible(false);
    hit.on('pointerover', (pointer: Phaser.Input.Pointer) => {
      hit.setStrokeStyle(1, gold);
      if (item() && !this.dragIcon) this.showTooltip(pointer, item()!);
    });
    hit.on('pointerout', () => {
      hit.setStrokeStyle(1, 0x4b6153);
      this.hideTooltip();
    });
    return { hit, icon };
  }

  private showTooltip(pointer: Phaser.Input.Pointer, item: Item): void {
    this.hideTooltip();
    const x = Math.min(pointer.x + 10, 355);
    const y = Math.min(pointer.y + 12, 239);
    this.tooltip = this.add.container(x, y, [
      this.box(0, 0, 122, 28, 0x172322, gold),
      this.label(5, 2, item.nome, 9, item.cor),
      this.label(5, 14, `Ataque +${item.ataque}  Defesa +${item.defesa}`, 8, ivory)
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
      cell.icon.setFrame(item?.icone ?? 0).setVisible(Boolean(item));
    };
    this.bagCells.forEach((cell, index) => update(cell, progress.mochila[index]));
    this.gearCells.forEach((cell, slot) => update(cell, progress.equipamento[slot]));
    this.inventoryDetails?.setText(`Ouro ${progress.ouro}     Ataque ${this.world.damage}     Defesa ${this.world.defense}`);
  }

  update(): void {
    if (!this.world.playing) return;
    this.connection?.setText(this.world.onlineStatus);
    const { nivel, vida, mana, xp } = this.world.progress;
    const maximum = [maxVida(nivel), maxMana, requiredXp(nivel)];
    this.stats[0]?.setText(`NÍVEL ${nivel}`);
    [vida, mana, xp].forEach((value, index) => {
      this.bars[index]?.setValue(value / maximum[index]);
      this.stats[index + 1]?.setText(`${value}/${maximum[index]}`);
    });
    const message = this.world.messages.join('\n');
    if (message !== this.lastMessage) {
      this.lastMessage = message;
      this.message?.setText(message);
    }
    if (this.mode === 'bag' || this.mode === 'trade') this.refreshInventory();
  }
}
