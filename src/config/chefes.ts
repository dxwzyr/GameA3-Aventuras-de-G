import type { EnemyId } from './world';

export type BossId = 'troll-chefe' | 'dragao' | 'velak';
/** Qual lógica de ataque usar (a de hoje). */
export type BossBrain = 'basico' | 'varkhaz' | 'velak';

export interface BossPhase {
  /** A fase começa quando a vida cai a esta fração (1 = início). Ex.: [1, 0.5]. */
  aPartirDe: number;
  nome?: string;
  danoMult?: number;
  velocidadeMult?: number;
}

export interface BossConfig {
  id: BossId;
  /** Stats base em world.ts (vida, dano, xp, ouro). */
  especie: EnemyId;
  nome: string;
  titulo: string;
  /** Chave do sprite. */
  textura: string;
  /** Inteiro (regra da pixel art). */
  escala: number;
  /** Tiles ocupados (colisão e alcance). */
  area: { largura: number; altura: number };
  /** 1 a 4 fases. */
  fases: BossPhase[];
  entrada: { tipo: 'queda' | 'surgir' | 'rugido'; duracaoMs: number };
  saida: { tipo: 'desabar' | 'dissolver'; duracaoMs: number };
  cor: { barra: number; titulo: number };
  cerebro: BossBrain;
}

export const chefes: Record<BossId, BossConfig> = {
  'troll-chefe': {
    id: 'troll-chefe',
    especie: 'troll-chefe',
    nome: 'GRAKKAR',
    titulo: 'O Troll do Gelo Eterno',
    textura: 'troll',
    escala: 2,
    area: { largura: 2, altura: 2 },
    fases: [{ aPartirDe: 1 }, { aPartirDe: 0.5, nome: 'Fúria do gelo', danoMult: 1.25, velocidadeMult: 1.2 }],
    entrada: { tipo: 'queda', duracaoMs: 1800 },
    saida: { tipo: 'desabar', duracaoMs: 2000 },
    cor: { barra: 0x6fc7e8, titulo: 0xcfefff },
    cerebro: 'basico'
  },
  dragao: {
    id: 'dragao',
    especie: 'dragao',
    nome: 'VARKHAZ',
    titulo: 'O Dragão das Cinzas',
    textura: 'dragao',
    escala: 1,
    area: { largura: 1, altura: 1 },
    fases: [{ aPartirDe: 1 }, { aPartirDe: 0.5, nome: 'Furioso' }],
    entrada: { tipo: 'rugido', duracaoMs: 1500 },
    saida: { tipo: 'desabar', duracaoMs: 2000 },
    cor: { barra: 0xe5482a, titulo: 0xffb089 },
    cerebro: 'varkhaz'
  },
  velak: {
    id: 'velak',
    especie: 'velak',
    nome: 'Velak',
    titulo: 'O Dragão do Sonho',
    textura: 'velak-corpo',
    escala: 1,
    area: { largura: 1, altura: 1 },
    fases: [{ aPartirDe: 1 }, { aPartirDe: 0.75 }, { aPartirDe: 0.5 }, { aPartirDe: 0.25 }],
    entrada: { tipo: 'surgir', duracaoMs: 1500 },
    saida: { tipo: 'dissolver', duracaoMs: 2200 },
    cor: { barra: 0x9a6bff, titulo: 0xd8c4ff },
    cerebro: 'velak'
  }
};
