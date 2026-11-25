import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { packAsync } from 'free-tex-packer-core';
import { PNG } from 'pngjs';
import { assets } from './mapas.mjs';
import { gravarIndexado, quantizar } from './paleta.mjs';

const pasta = new URL('atlas/', assets);
await mkdir(pasta, { recursive: true });
const config = JSON.parse(await readFile(new URL('../../src/config/texturas.json', import.meta.url), 'utf8'));
const imagens = await Promise.all(Object.entries(config).map(async ([chave, [fonte]]) => ({
  path: `${chave}.png`, contents: await readFile(new URL(`arte/${fonte}`, assets))
})));
const arquivos = await packAsync(imagens, {
  textureName: 'arte', width: 2048, height: 2048, padding: 2, extrude: 1,
  allowTrim: false, allowRotation: false, detectIdentical: false, removeFileExtension: true,
  exporter: 'Phaser3'
});
for (const { name, buffer } of arquivos) {
  const destino = new URL(name, pasta);
  if (name.endsWith('.png')) {
    const png = PNG.sync.read(buffer);
    quantizar(png.data)(png.width, png.height);
    await gravarIndexado(destino, png.data, png.width, png.height);
  } else {
    await writeFile(destino, buffer);
  }
}
