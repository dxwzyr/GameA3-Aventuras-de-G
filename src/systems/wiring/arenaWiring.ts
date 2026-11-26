import type Phaser from 'phaser';
import type { GameScene } from '../../scenes/GameScene';
import { arenaPorMapa } from '../../config/arenas';
import { items } from '../../config/items';
import { ArenaExitPortal } from '../../ui/ArenaExitPortal';
import { tileSize } from '../../config/movimento';
import { aplicarRecompensa, ArenaRun } from '../ArenaRun';
import { dentroDe, tilesDe } from '../arenaLayout';
import { maxMana, maxVida, requiredXp, storeProgress, type Tile } from '../progress';

const hero = 'player';

/** Liga a `ArenaRun` à cena: passagem bloqueada, chefe, recompensa e portal de volta. Fora de arena não faz nada. */
export class ArenaWiring {
  run?: ArenaRun;
  private readonly bloqueios: { id: string; sprite: Phaser.GameObjects.Sprite }[] = [];
  private tileDoChefe?: Tile;

  constructor(private readonly scene: GameScene) {
    const arena = arenaPorMapa(scene.progress.mapa);
    if (!arena) return;
    const layout = scene.world.arenaLayout;
    const comuns = [...scene.world.monsters.values()].filter(monster => !scene.isBoss(monster)).length;
    this.run = new ArenaRun({
      abrirPassagem: () => this.abrirPassagem(),
      iniciarChefe: () => {
        scene.say('O chefe desperta!');
        scene.time.delayedCall(1200, () => this.run?.chefeEntrou());
      },
      mostrarPortalDeVolta: () => this.portalDeVolta(),
      darRecompensa: () => {
        const resultado = aplicarRecompensa(scene.progress, arena, { requiredXp, maxVida });
        for (const mensagem of resultado.mensagens) scene.say(mensagem);
        const base = layout?.saida ?? this.tileDoChefe ?? scene.position;
        resultado.itensNoChao.forEach((id, i) => {
          const lado = [{ x: -1, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -2, y: 0 }][i % 4];
          scene.sceneDrops.drop(items[id], { x: base.x + lado.x, y: base.y + lado.y });
        });
        if (resultado.primeiraVez) scene.say(`${arena.nome} vencida! A próxima arena foi aberta na praça.`);
      },
      voltarParaVila: () => voltarParaVila(scene),
      transicao: () => scene.state.transitioning
    }, {
      monstros: comuns,
      naSalaDoChefe: layout ? tile => dentroDe(layout.salaChefe, tile) : undefined,
      faseInicial: layout ? 'monstros' : 'luta'
    });
    if (layout) this.bloquearPassagem();
    this.run.iniciar();
  }

  /** O chefe só luta depois da passagem aberta e do herói na sala (sem camada `arena`: sempre solto). */
  get lutaLiberada(): boolean { return !this.run || this.run.lutaLiberada || this.run.fase === 'vitoria'; }

  monstroMorreu(): void { this.run?.monstroMorreu(); }

  chefeMorreu(tile: Tile): void {
    this.tileDoChefe = tile;
    this.run?.chefeMorreu();
  }

  heroiEntrou(tile: Tile): void { this.run?.heroiEntrou(tile); }

  /** Atalho F8: abre a passagem e põe o herói na sala do chefe. */
  irParaSalaDoChefe(): string {
    const layout = this.scene.world.arenaLayout;
    if (!this.run || !layout) return 'Esta região não tem sala de chefe.';
    this.run.forcarPassagem();
    const { salaChefe } = layout;
    const tile = { x: Math.floor((salaChefe.x0 + salaChefe.x1) / 2), y: salaChefe.y1 };
    this.scene.gridEngine.stopMovement(hero);
    this.scene.gridEngine.setPosition(hero, tile);
    return 'Você está na sala do chefe.';
  }

  private bloquearPassagem(): void {
    const { scene } = this;
    const layout = scene.world.arenaLayout!;
    for (const tile of tilesDe(layout.passagem)) {
      if (scene.gridEngine.isTileBlocked(tile)) continue;
      const id = `passagem-${tile.x}-${tile.y}`;
      const sprite = scene.add.sprite(tile.x * tileSize, tile.y * tileSize, '__DEFAULT').setVisible(false);
      scene.gridEngine.addCharacter({ id, sprite, startPosition: tile });
      this.bloqueios.push({ id, sprite });
    }
  }

  private abrirPassagem(): void {
    for (const { id, sprite } of this.bloqueios.splice(0)) {
      this.scene.gridEngine.removeCharacter(id);
      sprite.destroy();
    }
    this.scene.say('A passagem para a sala do chefe se abriu.');
  }

  private portalDeVolta(): void {
    const { scene } = this;
    const tile = scene.world.arenaLayout?.saida ?? this.tileDoChefe ?? scene.position;
    scene.world.portals.push({ tile, destination: 'cidade' });
    ArenaExitPortal.show(scene, tile.x * tileSize + 16, tile.y * tileSize + 16);
  }
}

export const montarArena = (scene: GameScene): ArenaWiring => new ArenaWiring(scene);

/** Volta à Vila de Adriel com a vida cheia (sem penalidade). */
export function voltarParaVila(scene: GameScene): void {
  const progress = scene.state.progress;
  progress.vida = maxVida(progress.nivel);
  progress.mana = maxMana;
  progress.mapa = 'cidade';
  progress.posicao = null;
  if (!scene.state.devMode) storeProgress(progress);
  scene.changeScene(progress, ['Você acordou na Vila de Adriel.']);
}

/** Herói sem vida: a arena trata; depois da vitória (ou fora de arena) volta direto à vila. */
export function heroiCaiu(scene: GameScene): void {
  if (!scene.arena.run?.heroiCaiu()) voltarParaVila(scene);
}
