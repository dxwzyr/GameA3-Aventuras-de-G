// Roteiro da etapa 2.4c "Áudio de chefes e Vila".
// Conferido pelo comportamento. Nomes exatos de chaves de áudio/config ainda não existem:
// ajustar quando o G-Front fizer commit (ver `git log` e `rg -n "audio|musica|som" src`).
export default async (j) => {
  // 1) Vila de Adriel: Cântico das Ruínas em loop, sem silêncio na volta
  await j.passo('Vila carregada', () => j.ate(() => window.__devMapa === 'cidade' || window.__devMapa !== undefined));
  await j.passo('Vila toca Cântico das Ruínas em loop', async () => {
    const info = await j.page.evaluate(() => window.__devAudio?.musicaAtual?.());
    j.checar(info?.chave === 'cantico_das_ruinas', `esperava Cântico das Ruínas, veio ${JSON.stringify(info)}`);
    j.checar(info?.loop === true, `música da Vila sem loop: ${JSON.stringify(info)}`);
  });
  await j.foto('2.4c-01-vila');

  // 2) Arena do Varkhaz: rugido na entrada, música de luta só na arena, morte
  await j.passo('vai à arena do Varkhaz pelo F8', () => j.irPara('varkhaz', 0));
  await j.passo('rugido toca no início da cutscene de entrada', async () => {
    const sons = await j.page.evaluate(() => window.__devAudio?.sonsTocados?.() ?? []);
    j.checar(sons.includes('varkhaz_rugido'), `rugido não tocou na entrada: ${JSON.stringify(sons)}`);
  });
  await j.passo('música "Luta contra o varkhaz" em loop na arena', async () => {
    const info = await j.page.evaluate(() => window.__devAudio?.musicaAtual?.());
    j.checar(info?.chave === 'luta_varkhaz', `música da arena errada: ${JSON.stringify(info)}`);
    j.checar(info?.loop === true, 'música da arena sem loop');
  });
  await j.foto('2.4c-02-arena-varkhaz');
  await j.passo('morte do Varkhaz toca "Varkhaz Die" e para a música', async () => {
    await j.page.evaluate(() => window.__devArena?.matarChefe?.('varkhaz'));
    const sons = await j.page.evaluate(() => window.__devAudio?.sonsTocados?.() ?? []);
    j.checar(sons.includes('varkhaz_die'), `"Varkhaz Die" não tocou: ${JSON.stringify(sons)}`);
    const info = await j.page.evaluate(() => window.__devAudio?.musicaAtual?.());
    j.checar(!info || info.chave !== 'luta_varkhaz', `música de luta continuou após a morte: ${JSON.stringify(info)}`);
  });
  await j.passo('sair da arena para a música de luta', async () => {
    await j.irPara('cidade', 397);
    const info = await j.page.evaluate(() => window.__devAudio?.musicaAtual?.());
    j.checar(!info || info.chave !== 'luta_varkhaz', 'música de luta continuou ao sair da arena');
  });

  // 3) Velak: morte da forma de dragão (fase 1), escala não encolhe; fases 2–4 tocam música da fase 4
  await j.passo('vai à arena do Velak pelo F8', () => j.irPara('velak', 0));
  await j.passo('morte do dragão (fase 1) toca "Velak Die fase 1" e não encolhe', async () => {
    const antes = await j.page.evaluate(() => window.__devArena?.escalaChefe?.('velak'));
    await j.page.evaluate(() => window.__devArena?.matarFaseChefe?.('velak', 1));
    const sons = await j.page.evaluate(() => window.__devAudio?.sonsTocados?.() ?? []);
    j.checar(sons.includes('velak_die_fase1'), `"Velak Die fase 1" não tocou: ${JSON.stringify(sons)}`);
    const depois = await j.page.evaluate(() => window.__devArena?.escalaChefe?.('velak'));
    j.checar(depois === antes, `dragão mudou de tamanho após morrer: antes ${antes}, depois ${depois}`);
  });
  for (const fase of [2, 3, 4]) {
    await j.passo(`fase ${fase} do Velak toca a música da fase 4`, async () => {
      await j.page.evaluate((f) => window.__devArena?.entrarFaseChefe?.('velak', f), fase);
      const info = await j.page.evaluate(() => window.__devAudio?.musicaAtual?.());
      j.checar(info?.chave === 'velak_fase4', `fase ${fase} com música errada: ${JSON.stringify(info)}`);
    });
  }
  await j.foto('2.4c-03-velak-fase4');
};
