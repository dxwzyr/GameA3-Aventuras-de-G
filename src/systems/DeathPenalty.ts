/**
 * Contrato (2.4): `registrarMorte(progress, dev)` aplica a penalidade UMA vez, na hora da morte, e quem chama grava o save antes de qualquer tela.
 * Estado para a UI: `progress.debuffs` (ex.: `['marca-da-queda']`). Evento no GameEventBus: `heroi-morreu` {xpPerdido, ouroPerdido, jaTinhaMarca},
 * emitido depois de gravar. O retorno à vila segue automático (não há `morte-confirmada` ainda). Modo dev: sem penalidade nem debuff.
 */
import { MARCA_DA_QUEDA, PERDA_OURO_MORTE, PERDA_XP_MORTE } from '../config/death';
import type { Progress } from './progress';

export interface ResultadoMorte { xpPerdido: number; ouroPerdido: number; jaTinhaMarca: boolean }

type ComMorte = Pick<Progress, 'xp' | 'ouro' | 'debuffs'>;

/** Perde 10% do XP do nível atual (nunca o nível) e 10% do ouro (arredonda para baixo); liga a Marca da Queda sem duplicar. */
export function aplicarPenalidadeMorte(estado: ComMorte): ResultadoMorte {
  const xpPerdido = Math.min(estado.xp, Math.floor(estado.xp * PERDA_XP_MORTE));
  const ouroPerdido = Math.min(estado.ouro, Math.floor(estado.ouro * PERDA_OURO_MORTE));
  estado.xp -= xpPerdido;
  estado.ouro -= ouroPerdido;
  const jaTinhaMarca = estado.debuffs.includes(MARCA_DA_QUEDA);
  if (!jaTinhaMarca) estado.debuffs.push(MARCA_DA_QUEDA);
  return { xpPerdido, ouroPerdido, jaTinhaMarca };
}

/** Porta única da morte real: no modo dev (imortal) não faz nada e devolve null. */
export function registrarMorte(estado: ComMorte, dev: boolean): ResultadoMorte | null {
  return dev ? null : aplicarPenalidadeMorte(estado);
}
