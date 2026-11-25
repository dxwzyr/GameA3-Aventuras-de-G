import type { RangedWeapon } from './ranged';

export const slots = ['elmo', 'armadura', 'arma', 'escudo', 'calças', 'botas'] as const;
export type Slot = typeof slots[number];

export interface Item {
  id: string;
  nome: string;
  tipo: Slot;
  ataque: number;
  defesa: number;
  icone: number;
  cor: number;
  preco: number;
  disparo?: RangedWeapon;
}

export type Shop = 'mercador' | 'ferreiro';

const catalog: Item[] = [
  { id: 'adaga-sonho', nome: 'Adaga do Sonho', tipo: 'arma', ataque: 72, defesa: 12, icone: 12, cor: 0xa6f5ff, preco: 0 },
  { id: 'arco', nome: 'Arco de caça', tipo: 'arma', ataque: 6, defesa: 0, icone: 9, cor: 0xe0c398, preco: 27,
    disparo: { family: 'flecha', range: 6, interval: 1550 } },
  { id: 'besta', nome: 'Besta do vigia', tipo: 'arma', ataque: 13, defesa: 0, icone: 10, cor: 0xbbd0ce, preco: 51,
    disparo: { family: 'virote', range: 7, interval: 2350 } },
  { id: 'azagaia', nome: 'Azagaias', tipo: 'arma', ataque: 10, defesa: 0, icone: 11, cor: 0xd9ac75, preco: 31,
    disparo: { family: 'dardo', range: 4, interval: 1700 } },
  { id: 'lanca', nome: 'Lança de vigia', tipo: 'arma', ataque: 9, defesa: 0, icone: 6, cor: 0xc0c8a1, preco: 32 },
  { id: 'alabarda', nome: 'Alabarda da cripta', tipo: 'arma', ataque: 15, defesa: 0, icone: 7, cor: 0xc0c8a1, preco: 58 },
  { id: 'brasa', nome: 'Lança de Varkhaz', tipo: 'arma', ataque: 22, defesa: 2, icone: 8, cor: 0xf7ac72, preco: 120 },
  { id: 'espada', nome: 'Espada de ferro', tipo: 'arma', ataque: 4, defesa: 0, icone: 0, cor: 0x9fbfc9, preco: 18 },
  { id: 'elmo', nome: 'Elmo do vigia', tipo: 'elmo', ataque: 0, defesa: 2, icone: 1, cor: 0xc0b297, preco: 14 },
  { id: 'cota', nome: 'Cota de malha', tipo: 'armadura', ataque: 0, defesa: 3, icone: 2, cor: 0x8eaaa9, preco: 22 },
  { id: 'escudo', nome: 'Escudo de carvalho', tipo: 'escudo', ataque: 0, defesa: 2, icone: 3, cor: 0xbb8d58, preco: 16 },
  { id: 'calcas', nome: 'Calças de couro', tipo: 'calças', ataque: 0, defesa: 1, icone: 4, cor: 0xa98274, preco: 10 },
  { id: 'botas', nome: 'Botas de viajante', tipo: 'botas', ataque: 0, defesa: 1, icone: 5, cor: 0xd4a177, preco: 10 }
];

export const items = Object.fromEntries(catalog.map(item => [item.id, item]));

export function getItem(id: string): Item | undefined {
  return Object.hasOwn(items, id) ? items[id] : undefined;
}

export function stock(shop: Shop): Item[] {
  return catalog.filter(item => shop === 'ferreiro' ? item.tipo === 'arma' && item.id !== 'brasa' && item.id !== 'adaga-sonho' : item.tipo !== 'arma');
}
