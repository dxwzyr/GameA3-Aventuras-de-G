import type { BossConfig } from '../config/chefes';
import type { BossStatusGeral } from './SceneGetters';

/** Alvo visual do chefe (sprite ou container do Phaser); o molde não depende do Phaser. */
export type BossAlvo = unknown;

/** Cinemática de entrada e saída do chefe. Implementada pelo G-Front em `src/ui/BossCinematics.ts`. */
export interface BossFx {
  entrada(cfg: BossConfig, alvo: BossAlvo): Promise<void>;
  saida(cfg: BossConfig, alvo: BossAlvo): Promise<void>;
}

/** Barra de vida do chefe. Implementada pelo G-Front em `src/ui/BossBar.ts`. */
export interface BossHud {
  mostrar(status: BossStatusGeral): void;
  atualizar(status: BossStatusGeral): void;
  esconder(): void;
}
