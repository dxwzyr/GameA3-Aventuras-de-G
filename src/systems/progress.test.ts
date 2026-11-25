import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadProgress, newProgress, saveKey, storeProgress } from './progress';

const storage = new Map<string, string>();
const local = {
  getItem: (key: string) => storage.get(key) ?? null,
  setItem: (key: string, value: string) => { storage.set(key, value); },
  removeItem: (key: string) => { storage.delete(key); }
};
vi.stubGlobal('localStorage', local);
afterEach(() => storage.clear());

describe('compatibilidade do save v1', () => {
  it('carrega save antigo e infere mapas visitados pelas vitórias', () => {
    storage.set(saveKey, JSON.stringify({ version: 1, mapa: 'ruinas', nivel: 4, xp: 20, vida: 80, mana: 12, ouro: 70, dragaoDerrotado: true, mochila: ['arco', null], equipamento: { arma: 'espada' } }));
    const p = loadProgress();
    expect(p).not.toBeNull();
    expect(p).toMatchObject({ mapa: 'ruinas', descobertos: ['cidade', 'ruinas', 'cume'], nivel: 4, xp: 20, ouro: 70, dragaoDerrotado: true, brasaPendente: true, fogoPendente: true });
    expect(p?.mochila).toHaveLength(20);
    expect(p?.mochila[0]).toBe('arco');
  });

  it('normaliza mapas, itens, valores e munição inválidos sem rejeitar o save', () => {
    storage.set(saveKey, JSON.stringify({ version: 1, mapa: 'sonho', mochila: ['inexistente', 'espada'], nivel: -2, xp: 999999, ouro: -1, municao: { 'ferro': 999999 } }));
    const p = loadProgress();
    expect(p).toMatchObject({ mapa: 'ruinas', nivel: 1, xp: 0, ouro: 15, municao: {} });
    expect(p?.mochila.slice(0, 2)).toEqual([null, 'espada']);
  });

  it('mantém mochila, progresso e pendências ao salvar e recarregar', () => {
    const p = newProgress();
    p.nivel = 5; p.xp = 30; p.ouro = 123; p.mochila[3] = 'arco'; p.municao = { 'ferro': 7 };
    expect(storeProgress(p)).toBe(true);
    expect(loadProgress()).toMatchObject({ nivel: 5, xp: 30, ouro: 123, mochila: expect.arrayContaining([null, null, null, 'arco']), municao: { 'ferro': 7 } });
  });

  it('retorna null para JSON inválido ou versão desconhecida', () => {
    storage.set(saveKey, '{'); expect(loadProgress()).toBeNull();
    storage.set(saveKey, JSON.stringify({ version: 2 })); expect(loadProgress()).toBeNull();
  });
});
