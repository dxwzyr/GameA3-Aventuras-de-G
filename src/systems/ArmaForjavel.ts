import { espadaForjavel, nivelForjado, niveisForja } from '../config/forja';
import type { Progress } from './progress';

type Posse = Pick<Progress, 'equipamento' | 'mochila'>;
type EstadoForja = Posse & Pick<Progress, 'ouro' | 'forjaNivel'>;

export function possuiEspadaForjavel(progresso: Posse): boolean {
  return progresso.equipamento.arma === espadaForjavel || progresso.mochila.includes(espadaForjavel);
}

export function melhoriaDisponivel(progresso: EstadoForja) {
  const nivel = nivelForjado(progresso.forjaNivel);
  const atual = niveisForja[nivel - 1];
  const proximo = niveisForja[nivel];
  const erro = !possuiEspadaForjavel(progresso) ? 'Encontre a Espada da Cripta.' :
    !proximo ? 'Nível máximo alcançado.' :
    progresso.ouro < proximo.custo ? 'Moedas insuficientes.' : undefined;
  return { nivel, atual, proximo, erro };
}

/** Aplica somente o nível apresentado na confirmação, mesmo se o botão receber dois cliques. */
export function melhorarEspada(progresso: EstadoForja, nivelExibido: number): boolean {
  const { nivel, proximo, erro } = melhoriaDisponivel(progresso);
  if (erro || !proximo || nivel !== nivelExibido) return false;
  progresso.ouro -= proximo.custo;
  progresso.forjaNivel = nivel + 1;
  return true;
}
