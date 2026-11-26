// Textos e estados do launcher gráfico (único lugar que escreve mensagens para a janela).
// Estado = { fase, mensagem, versao, jogoAberto, ocupado }; a janela só mostra `mensagem`.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const FASES = ['pronto', 'verificando', 'atualizando', 'atual', 'atualizado', 'offline', 'aviso', 'reiniciar'];
export const MSG = {
  pronto: 'Pronto para jogar.',
  verificando: 'Verificando…',
  atualizando: 'Atualizando…',
  atual: 'Seu jogo está atualizado',
  offline: 'Sem internet. Confira a conexão e tente de novo.',
  reiniciar: 'Atualizado! O launcher vai reabrir para concluir.',
  semgit: 'Esta cópia do jogo não recebe atualizações automáticas.',
  adiado: 'A atualização foi adiada. Você já pode jogar a versão atual.',
  sujo: 'Há alterações não salvas na pasta do jogo, então a atualização foi adiada.',
  erro: 'Não foi possível atualizar agora. Você já pode jogar a versão atual.',
  erroBuild: 'Atualizado, mas o jogo não foi preparado. Feche e abra o launcher de novo.',
};

/** Versão do package.json, lida do disco a cada chamada (muda depois de atualizar). */
export function lerVersao(root) {
  try { return JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version ?? ''; } catch { return ''; }
}

/** Monta o Estado a partir de uma fase (e mensagem opcional). `ocupado` vale só enquanto verifica/atualiza/reinicia. */
export function montarEstado(fase, { versao = '', jogoAberto = false, mensagem } = {}) {
  const ocupado = fase === 'verificando' || fase === 'atualizando' || fase === 'reiniciar';
  return { fase, mensagem: mensagem ?? MSG[fase] ?? '', versao, jogoAberto, ocupado };
}

/**
 * Resultado de atualizarRepo (+ `reiniciar`/`erroBuild` do atualizador) → Estado.
 * @param {{estado: string, reiniciar?: boolean, erroBuild?: boolean}} resultado
 */
export function estadoDoResultado(resultado, versao, jogoAberto = false) {
  const r = resultado ?? {};
  const base = { versao, jogoAberto };
  if (r.reiniciar) return montarEstado('reiniciar', base);
  switch (r.estado) {
    case 'atual': return montarEstado('atual', base);
    case 'atualizado':
      return r.erroBuild
        ? montarEstado('aviso', { ...base, mensagem: MSG.erroBuild })
        : montarEstado('atualizado', { ...base, mensagem: `Atualizado para a versão ${versao}` });
    case 'offline': return montarEstado('offline', base);
    case 'semgit': case 'adiado': case 'sujo':
      return montarEstado('aviso', { ...base, mensagem: MSG[r.estado] });
    default: return montarEstado('aviso', { ...base, mensagem: MSG.erro });
  }
}
