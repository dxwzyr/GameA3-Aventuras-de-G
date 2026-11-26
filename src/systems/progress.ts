import { ammoIds, ammoLimit, isAmmo, type AmmoId } from '../config/ranged';
import { isMap, mapIds, type MapId } from '../config/world';
import { getItem, slots, type Slot } from '../config/items';
import { consumiveis } from '../config/consumiveis';
import { arenaPorMapa, type ArenaId } from '../config/arenas';
import { layoutVilaAtual, migrarArenas, resgatarPendentes } from './arenaProgress';

export const saveKey = 'aventuras-de-g:1';
export const bagSize = 20;
export interface Tile { x: number; y: number }

export interface Progress {
  mapa: MapId;
  descobertos: MapId[];
  posicao: Tile | null;
  nivel: number;
  xp: number;
  vida: number;
  mana: number;
  ouro: number;
  dragaoDerrotado: boolean;
  brasaPendente: boolean;
  /** Espada do Fogo Dourado deixada no pico de Varkhaz, esperando ser recolhida. */
  fogoPendente: boolean;
  velakDerrotado: boolean;
  /** Arenas cujo chefe já caiu; `dragaoDerrotado`/`velakDerrotado` são o espelho legado. */
  arenasVencidas: ArenaId[];
  /** Versão da praça da vila; se for outra, a posição salva na vila é descartada. */
  layoutVila: number;
  sonhoPendente: boolean;
  mochila: (string | null)[];
  /** Unidades por espaço da mochila (só vale para consumíveis empilháveis; o resto é 1). */
  quantidades: number[];
  /** Barra de poções (F1–F5): id do consumível de cada atalho. */
  atalhos: (string | null)[];
  municao: Partial<Record<AmmoId, number>>;
  municaoAtiva: AmmoId | null;
  equipamento: Partial<Record<Slot, string>>;
}

export const maxVida = (nivel: number) => 48 + (nivel - 1) * 12;
export const maxMana = 24;
export const requiredXp = (nivel: number) => 60 + (nivel - 1) * 30;

export function newProgress(): Progress {
  return {
    mapa: 'cidade', descobertos: ['cidade'], posicao: null, nivel: 1, xp: 0, vida: maxVida(1), mana: maxMana, ouro: 35, dragaoDerrotado: false, brasaPendente: false, fogoPendente: false,
    velakDerrotado: false, sonhoPendente: false, arenasVencidas: [], layoutVila: layoutVilaAtual,
    mochila: Array.from({ length: bagSize }, () => null),
    quantidades: Array.from({ length: bagSize }, () => 0),
    atalhos: Array.from({ length: consumiveis.atalhos }, () => null),
    equipamento: { arma: 'espada' }, municao: {}, municaoAtiva: null
  };
}

function numberBetween(value: unknown, fallback: number, min: number, max: number): number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max ? value : fallback;
}

export function loadProgress(): Progress | null {
  try {
    const raw = localStorage.getItem(saveKey);
    if (raw === null) return null;
    const saved = JSON.parse(raw);
    if (!saved || typeof saved !== 'object' || saved.version !== 1) return null;
    const progress = newProgress();
    progress.mapa = isMap(saved.mapa) ? saved.mapa : 'cidade';
    progress.dragaoDerrotado = saved.dragaoDerrotado === true;
    progress.velakDerrotado = saved.velakDerrotado === true;
    migrarArenas(saved, progress);
    progress.sonhoPendente = progress.velakDerrotado && saved.sonhoPendente === true;
    // Os saves anteriores registravam a região atual e as vitórias, mas não o mapa geral.
    const legacyFurthest = progress.velakDerrotado ? 'sonho' : progress.dragaoDerrotado ? 'cume' : progress.mapa;
    const visited = Array.isArray(saved.descobertos)
      ? saved.descobertos.filter(isMap)
      : mapIds.slice(0, mapIds.indexOf(legacyFurthest) + 1);
    progress.descobertos = [...new Set<MapId>(['cidade', ...visited, progress.mapa])];

    if (Number.isSafeInteger(saved.posicao?.x) && Number.isSafeInteger(saved.posicao?.y)) {
      progress.posicao = { x: saved.posicao.x, y: saved.posicao.y };
    }
    progress.nivel = numberBetween(saved.nivel, 1, 1, 10000);
    progress.xp = numberBetween(saved.xp, 0, 0, requiredXp(progress.nivel) - 1);
    progress.vida = numberBetween(saved.vida, maxVida(progress.nivel), 1, maxVida(progress.nivel));
    progress.mana = numberBetween(saved.mana, maxMana, 0, maxMana);
    progress.ouro = numberBetween(saved.ouro, 15, 0, Number.MAX_SAFE_INTEGER);
    const valid = (id: unknown) => typeof id === 'string' && getItem(id) ? id : null;
    if (Array.isArray(saved.mochila)) {
      progress.mochila = Array.from({ length: bagSize }, (_, index) => valid(saved.mochila[index]));
    }
    if (Array.isArray(saved.quantidades)) {
      progress.quantidades = progress.mochila.map((id, i) =>
        id && getItem(id)?.tipo === 'consumivel' ? numberBetween(saved.quantidades[i], 1, 1, consumiveis.pilhaMax) : id ? 1 : 0);
    } else progress.quantidades = progress.mochila.map(id => id ? 1 : 0);
    if (Array.isArray(saved.atalhos)) {
      progress.atalhos = Array.from({ length: consumiveis.atalhos }, (_, i) => {
        const id = valid(saved.atalhos[i]);
        return id && getItem(id)?.tipo === 'consumivel' ? id : null;
      });
    }
    for (const id of ammoIds) {
      const count = numberBetween(saved.municao?.[id], 0, 0, ammoLimit);
      if (count > 0) progress.municao[id] = count;
    }
    if (isAmmo(saved.municaoAtiva)) progress.municaoAtiva = saved.municaoAtiva;
    if (saved.equipamento && typeof saved.equipamento === 'object') {
      progress.equipamento = {};
      for (const slot of slots) {
        const id = valid(saved.equipamento[slot]);
        if (id && getItem(id)?.tipo === slot) progress.equipamento[slot] = id;
      }
    }
    const hasLance = progress.equipamento.arma === 'brasa' || progress.mochila.includes('brasa');
    // Saves antigos não tinham como registrar a lança deixada no chão.
    progress.brasaPendente = progress.dragaoDerrotado && !hasLance && saved.brasaPendente !== false;
    const fogo = 'espada-fogo-dourado';
    const hasFire = progress.equipamento.arma === fogo || progress.mochila.includes(fogo);
    // Quem já venceu Varkhaz antes desta versão também encontra a espada no pico.
    progress.fogoPendente = progress.dragaoDerrotado && !hasFire && saved.fogoPendente !== false;
    // A arena não é salva no meio: quem fechou o jogo dentro de uma volta à vila.
    if (arenaPorMapa(progress.mapa)) {
      progress.mapa = 'cidade';
      progress.posicao = null;
    }
    // A praça mudou de lugar: a posição antiga na vila pode cair em parede ou portal.
    if (saved.layoutVila !== layoutVilaAtual && progress.mapa === 'cidade') progress.posicao = null;
    if (progress.equipamento.arma === 'adaga-sonho' || progress.mochila.includes('adaga-sonho')) {
      progress.sonhoPendente = false;
    }
    resgatarPendentes(progress);
    return progress;
  } catch {
    return null;
  }
}

export function storeProgress(progress: Progress): boolean {
  try {
    localStorage.setItem(saveKey, JSON.stringify({ ...progress, version: 1 }));
    return true;
  } catch {
    return false;
  }
}

export function clearProgress(): boolean {
  try {
    localStorage.removeItem(saveKey);
    return true;
  } catch {
    return false;
  }
}
