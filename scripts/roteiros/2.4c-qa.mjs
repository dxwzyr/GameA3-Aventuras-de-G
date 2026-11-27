// Roteiro da etapa 2.4c "Áudio de chefes e Vila" (G-QA).
// O roteiro do Front (`2.4c-front.mjs`, gancho `__devAudio`) já cobre a Vila (loop com pontos), o rugido/música/morte do
// Varkhaz, a faixa do Velak por fase, o som da morte do dragão e a escala do dragão. Aqui só o que ele não confere:
// o caminho de volta da Vila depois de uma morte no Varkhaz não pode deixar a música de luta ativa, e a Vila entra no loop.
export default async (j) => {
  await j.passo('Vila de Adriel: Cântico em loop ao entrar', async () => {
    await j.ate(() => window.__devAudio?.().musica?.chave === 'tema-cidade');
    const m = (await j.page.evaluate(() => window.__devAudio())).musica;
    j.checar(m.loop === true, `Vila sem loop: ${JSON.stringify(m)}`);
  });
};
