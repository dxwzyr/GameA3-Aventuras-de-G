// Limites do alarme de quadros (npm run arte:alarme). Comparam quadros vizinhos do ciclo de andar
// (o último volta ao primeiro). Calibrados para pegar os defeitos do cavaleiro.png (esquerda 3/5/6,
// direita 5/6, cima 5/6: quadros viram de lado e perdem escudo/capa) sem acusar os monstros atuais.
export const arteLimites = {
  /** % de pixels opacos que diferem entre dois quadros vizinhos (ciclo de andar normal: até ~67). */
  pixelsDiferentesPct: 70,
  /** Variação máxima (em px) da largura ou da altura da caixa ocupada. */
  caixaPx: 11,
  /** Variação máxima (em px) da linha dos pés (pixel opaco mais baixo): o personagem não pode "pular". */
  pesPx: 2,
  /** Distância (0–100) entre os histogramas de cor dos quadros: pega escudo/capa que somem ou trocam. */
  coresPct: 15
} as const;

// Exceções conhecidas: "textura/direção/quadro X→Y" (quadros contam de 1). Remover na ordem 2/3 (arte nova do herói).
// Quadros novos com defeito NÃO entram aqui: corrija a arte.
export const arteExcecoes: readonly string[] = [
  'cavaleiro/esquerda/quadro 2→3',
  'cavaleiro/esquerda/quadro 3→4',
  'cavaleiro/esquerda/quadro 4→5',
  'cavaleiro/esquerda/quadro 5→6',
  'cavaleiro/esquerda/quadro 6→1',
  'cavaleiro/direita/quadro 4→5',
  'cavaleiro/direita/quadro 5→6',
  'cavaleiro/cima/quadro 1→2',
  'cavaleiro/cima/quadro 3→4',
  'cavaleiro/cima/quadro 4→5',
  'cavaleiro/cima/quadro 6→1',
  'cavaleiro-sem-arma/baixo/quadro 2→3',
  'cavaleiro-sem-arma/baixo/quadro 3→4',
  'cavaleiro-sem-arma/esquerda/quadro 2→3',
  'cavaleiro-sem-arma/esquerda/quadro 3→4',
  'cavaleiro-sem-arma/esquerda/quadro 4→5',
  'cavaleiro-sem-arma/esquerda/quadro 5→6',
  'cavaleiro-sem-arma/esquerda/quadro 6→1',
  'cavaleiro-sem-arma/direita/quadro 4→5',
  'cavaleiro-sem-arma/direita/quadro 5→6',
  'cavaleiro-sem-arma/direita/quadro 6→1',
  'cavaleiro-sem-arma/cima/quadro 3→4',
  'cavaleiro-sem-arma/cima/quadro 4→5',
  'cavaleiro-sem-arma/cima/quadro 6→1'
];
