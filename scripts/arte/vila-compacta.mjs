// Reconstrói as camadas Tiled, os pontos das peças e as miniaturas da Vila de Adriel.
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { assets, colisao, imagemColisao, lerMapa } from './mapas.mjs';

const W = 58, H = 34, T = 32;
const mapa = lerMapa('cidade');
const arquivoConfig = new URL('../../src/config/vilaAdriel.json', import.meta.url);
const config = JSON.parse(readFileSync(arquivoConfig));
const camada = nome => mapa.layers.find(l => l.name === nome);

const portais = camada('portais').objects;
const arcos = portais.map(p => {
  const x = Math.floor(p.x / T), y = Math.floor(p.y / T);
  return Array.from({ length: 12 }, (_, i) =>
    camada('vila').data[(y - 4 + Math.floor(i / 3)) * mapa.width + x - 1 + i % 3]);
});
const ordemPortais = { 'praca-2': 16, 'praca-3': 28, 'praca-1': 42 };

const pecas = {
  entrada: [8, 19], acampamento: [16, 23], fonte: [30, 20], treino: [43, 23],
  ferreiro: [19, 13], alda: [38, 13], caravana: [4, 25], templo: [6, 12]
};
const atores = {
  ferreiro: ['ferreiro', 170, 148], mercador: ['alda', 173, 132],
  'boneco-treino': ['treino', 104, 104],
  'caravana-1': ['caravana', 61, 147], 'caravana-2': ['caravana', 222, 146],
  'devoto-marrom': ['templo', 60, 112], 'devota-loira': ['templo', 126, 136],
  'devoto-capuz': ['templo', 187, 110], 'devoto-azul': ['templo', 193, 153]
};

for (const [nome, [x, y]] of Object.entries(pecas)) {
  const [, topo, base] = config.pecas[nome];
  config.pecas[nome] = [x * T, y * T, y * T + base - topo];
}
for (const [nome, [peca, x, y]] of Object.entries(atores)) {
  config.atores[nome] = [pecas[peca][0] * T + x, pecas[peca][1] * T + y];
}

const chao = new Array(W * H), objetos = new Array(W * H), vila = new Array(W * H).fill(0);
const indice = (x, y) => y * W + x;
const escolha = (x, y) => ((x * 73 + y * 37) ^ (x * y * 11)) & 3;
const dentro = (x, y, [l, t, r, b]) => x >= l && x <= r && y >= t && y <= b;
const caminhos = [
  [13, 7, 47, 11], [16, 11, 45, 12], [27, 12, 34, 29],
  [12, 19, 49, 21], [11, 21, 14, 29], [6, 29, 27, 30], [42, 22, 48, 24]
];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const esquerda = y < 9 ? 10 - Math.floor(y / 2) : y < 24 ? 4 : 2;
  const direita = y < 10 ? 47 + Math.floor(y / 3) : 54 - Math.floor(Math.max(0, y - 24) / 2);
  const ilha = y >= 4 && y < 31 && x >= esquerda && x <= direita;
  const penhasco = (y === 31 || y === 32) && x >= 3 && x <= 51;
  const variacao = escolha(x, y);
  chao[indice(x, y)] = ilha ? 80 + variacao : penhasco ? 84 + variacao : 88 + variacao;
  objetos[indice(x, y)] = ilha ? 0 : 5;
  if (ilha && caminhos.some(r => dentro(x, y, r))) chao[indice(x, y)] = 74 + variacao % 2;
}

function bloquear(esquerda, topo, direita, base) {
  for (let y = topo; y <= base; y++) for (let x = esquerda; x <= direita; x++) objetos[indice(x, y)] = 5;
}
bloquear(8, 19, 9, 22);   // torre de entrada
bloquear(16, 23, 22, 25); // acampamento
bloquear(31, 20, 35, 23); // fonte
bloquear(43, 23, 49, 24); // equipamentos do treino
bloquear(19, 14, 26, 16); // forja
bloquear(38, 14, 45, 16); // loja
bloquear(5, 26, 11, 28);  // carroça
bloquear(8, 13, 12, 15);  // altar

for (const [i, portal] of portais.entries()) {
  const x = ordemPortais[portal.name], y = 8;
  if (!arcos[i].every(Boolean)) throw new Error(`Arco incompleto: ${portal.name}`);
  for (const [j, gid] of arcos[i].entries()) {
    const px = x - 1 + j % 3, py = y - 4 + Math.floor(j / 3);
    vila[indice(px, py)] = gid;
    objetos[indice(px, py)] = 5;
  }
  Object.assign(portal, { x: x * T + 16, y: y * T + 16 });
}
Object.assign(camada('spawns').objects[0], { x: 13 * T + 16, y: 24 * T + 16 });
for (const o of [...camada('npcs').objects, ...camada('monstros').objects]) {
  const posicao = o.name === 'guarda' ? [46 * T + 16, 20 * T + 16] : config.atores[o.name];
  if (!posicao) throw new Error(`Personagem sem posição: ${o.name}`);
  [o.x, o.y] = posicao;
  objetos[indice(Math.floor(o.x / T), Math.floor(o.y / T))] = 0;
}

Object.assign(mapa, { width: W, height: H });
for (const [nome, data] of Object.entries({ chao, vila, objetos, acima: new Array(W * H).fill(0) })) {
  Object.assign(camada(nome), { width: W, height: H, data });
}
const gravarJson = (destino, valor, indentacao) => writeFileSync(destino, JSON.stringify(valor, null, indentacao) + '\n');
gravarJson(new URL('maps/cidade.json', assets), mapa);
gravarJson(arquivoConfig, config, 2);

// O radar usa os tiles reais. As construções ficam marcadas pelas suas miniaturas.
const atlas = await sharp(new URL('tiles/adriel.png', assets).pathname).ensureAlpha().raw().toBuffer();
const lado = 6;
const radar = Buffer.alloc(W * H * lado * lado * 4);
for (let y = 0; y < H * lado; y++) for (let x = 0; x < W * lado; x++) {
  const k = indice(Math.floor(x / lado), Math.floor(y / lado));
  const px = Math.floor((x % lado + 0.5) * T / lado);
  const py = Math.floor((y % lado + 0.5) * T / lado);
  const pixel = gid => (((Math.floor((gid - 74) / 16) * T + py) * 512) + (gid - 74) % 16 * T + px) * 4;
  const topo = vila[k] ? pixel(vila[k]) : -1;
  const origem = topo >= 0 && atlas[topo + 3] > 0 ? topo : pixel(chao[k]);
  atlas.copy(radar, (y * W * lado + x) * 4, origem, origem + 4);
}
const construcoes = await Promise.all(Object.entries(pecas).map(async ([nome, [x, y]]) => {
  const origem = sharp(new URL(`pacotes/adriel/${nome}.png`, assets).pathname);
  const { width } = await origem.metadata();
  const input = await origem.resize(Math.round(width * config.escalaPecas * lado / T)).png().toBuffer();
  return { input, left: x * lado, top: y * lado };
}));
const imagemRadar = await sharp(radar, { raw: { width: W * lado, height: H * lado, channels: 4 } })
  .composite(construcoes).png().toBuffer();
await sharp(imagemRadar).png().toFile(new URL('ui/radar-cidade.png', assets).pathname);
await sharp(imagemRadar).resize(174, 102).png({ palette: true }).toFile(new URL('arte/cidade-mini.png', assets).pathname);

const referencia = new URL('../../docs/arte/antes-depois/antes/', import.meta.url);
gravarJson(new URL('estrutura-cidade.json', referencia), {
  width: W, height: H, tilewidth: T, tileheight: T, colisao: colisao(mapa).map(Number).join(''),
  objetos: mapa.layers.filter(l => l.type === 'objectgroup')
});
writeFileSync(new URL('colisao-cidade.png', referencia), imagemColisao(mapa));
