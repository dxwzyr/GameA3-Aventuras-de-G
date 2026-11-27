import Phaser from 'phaser';
import { portaisDaPraca, totalPortais, type ArenaId } from '../config/arenas';
import { tileSize } from '../config/movimento';

/** vencida = chefe já derrotado (continua aberta para repetir); aberta = pode entrar; trancada = falta vencer a anterior. */
export type EstadoPortal = 'vencida' | 'aberta' | 'trancada' | 'embreve';

/** Estado pronto de cada portal; o cálculo é de `systems/arenaProgress`. */
export interface PortalPlazaItem {
  ordem: number;
  estado: EstadoPortal;
  /** Nome da arena ("Em breve" nas ainda sem arena). */
  rotulo: string;
}

/** Contrato que o G-Back cumpre no `GameScene`/arenaProgress: estado pronto dos 12 portais. */
export interface PlazaSource { plazaItems(): PortalPlazaItem[] }

/** Estado de quem ainda não tem progresso: só a primeira arena aberta. */
export function defaultPlazaItems(): PortalPlazaItem[] {
  return portaisDaPraca.map(portal => ({
    ordem: portal.ordem,
    rotulo: portal.rotulo,
    estado: !portal.arena ? 'embreve' : portal.ordem === 1 ? 'aberta' : 'trancada'
  }));
}

export interface PortalPlazaPoint { ordem: number; x: number; y: number }

// Os arcos fazem parte da paisagem. A luz e as chispas animam só o interior de cada arco.
const estilos = {
  cripta: { nome: 'Grakkar', cor: 0x57e99c, centroX: -12, centroY: -105 },
  pico: { nome: 'Varkhaz', cor: 0xff6838, centroX: -8, centroY: -104 },
  covil: { nome: 'Velak', cor: 0xc488ff, centroX: 7, centroY: -104 }
} satisfies Record<ArenaId, { nome: string; cor: number; centroX: number; centroY: number }>;

/** Lê os objetos `praca-N` (propriedade `ordem`) da camada `portais` do mapa. */
export function readPlazaPoints(map: Phaser.Tilemaps.Tilemap): PortalPlazaPoint[] {
  const points: PortalPlazaPoint[] = [];
  for (const object of map.getObjectLayer('portais')?.objects ?? []) {
    const order = (object.properties ?? []).find((prop: { name: string }) => prop.name === 'ordem')?.value;
    if (typeof order !== 'number' || order < 1 || order > totalPortais) continue;
    points.push({
      ordem: order,
      x: Math.floor((object.x ?? 0) / tileSize) * tileSize + tileSize / 2,
      y: Math.floor((object.y ?? 0) / tileSize) * tileSize + tileSize / 2
    });
  }
  return points.sort((a, b) => a.ordem - b.ordem);
}

/** Texto curto sob o portal. */
export function plazaCaption(item: PortalPlazaItem, all: readonly PortalPlazaItem[]): string {
  if (item.estado === 'embreve') return 'EM BREVE';
  if (item.estado === 'trancada') {
    const previous = all.find(other => other.ordem === item.ordem - 1);
    return `Vença ${previous?.rotulo ?? 'a anterior'}`;
  }
  return item.rotulo;
}

/** Anima os portais que têm arco na paisagem e indica o estado de cada arena. */
export class PortalPlaza {
  private readonly points: PortalPlazaPoint[];
  private objects: Phaser.GameObjects.GameObject[] = [];

  constructor(private readonly scene: Phaser.Scene, map: Phaser.Tilemaps.Tilemap) {
    this.points = readPlazaPoints(map);
  }

  /** Redesenha a praça; chame ao entrar no mapa e depois de cada vitória. */
  set(items: readonly PortalPlazaItem[]): void {
    this.destroy();
    for (const point of this.points) {
      const item = items.find(other => other.ordem === point.ordem);
      const arena = portaisDaPraca.find(portal => portal.ordem === point.ordem)?.arena;
      if (item && arena) this.draw(point, item, estilos[arena]);
    }
  }

  destroy(): void {
    for (const object of this.objects) {
      this.scene.tweens.killTweensOf(object);
      object.destroy();
    }
    this.objects = [];
  }

  private track<T extends Phaser.GameObjects.GameObject>(object: T): T {
    this.objects.push(object);
    return object;
  }

  private draw({ x, y }: PortalPlazaPoint, item: PortalPlazaItem, estilo: typeof estilos[ArenaId]): void {
    const { scene } = this;
    const { cor, nome, centroX, centroY } = estilo;
    const trancado = item.estado === 'trancada';

    const luz = this.track(scene.add.image(x + centroX, y + centroY, 'luz-pixel')
      .setDisplaySize(50, 115).setTint(cor).setBlendMode(Phaser.BlendModes.ADD).setDepth(-5)
      .setAlpha(trancado ? .12 : .24));
    scene.tweens.add({
      targets: luz, alpha: trancado ? .22 : .44,
      duration: 870 + item.ordem * 160, ease: 'Sine.InOut', yoyo: true, repeat: -1
    });
    for (let i = 0; i < 5; i++) {
      const chispa = this.track(scene.add.rectangle(x + centroX + (i - 2) * 8, y + centroY + 34 - i * 12,
        i % 2 ? 2 : 3, i % 2 ? 3 : 4, cor, .65).setBlendMode(Phaser.BlendModes.ADD).setDepth(-4));
      scene.tweens.add({
        targets: chispa, y: chispa.y - 22, alpha: .03, delay: 110 * i,
        duration: 670 + i * 81, repeatDelay: 120 * i, repeat: -1
      });
    }

    const legenda = trancado ? `${nome} · Selado` : nome;
    const texto = scene.add.bitmapText(x, y + 15, 'pixel-8', legenda, 8).setOrigin(.5).setTint(cor).setDepth(1501);
    const placa = scene.add.rectangle(x, y + 15, texto.width + 10, 13, 0x121621, .88)
      .setStrokeStyle(1, cor, .62).setDepth(1500);
    this.track(placa);
    this.track(texto);
  }
}
