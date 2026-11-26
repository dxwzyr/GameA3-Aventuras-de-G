/** Penalidade leve de morte (etapa 2.4): números e catálogo do debuff. */
export const PERDA_XP_MORTE = 0.10;
export const PERDA_OURO_MORTE = 0.10;

/** Sem resposta do painel de morte, volta à vila sozinho depois disto. */
export const ESPERA_MORTE_MS = 60_000;

export const MARCA_DA_QUEDA = 'marca-da-queda';

export const debuffs = {
  [MARCA_DA_QUEDA]: {
    id: MARCA_DA_QUEDA,
    nome: 'Marca da Queda',
    descricao: 'Você caiu em combate. Ainda sem efeito.',
    /** Nenhuma poção ou consumível remove; permanente por enquanto. */
    removivel: false
  }
} as const;

export type DebuffId = keyof typeof debuffs;
export const debuffIds = Object.keys(debuffs) as DebuffId[];
export const ehDebuff = (id: unknown): id is DebuffId => typeof id === 'string' && id in debuffs;
