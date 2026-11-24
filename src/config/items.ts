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
}

const catalog: Item[] = [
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
