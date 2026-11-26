import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { atualizarRepo } from './atualizar-repo.mjs';
import { estadoDoResultado, lerVersao, MSG } from './launcher-estado.mjs';

const tmp = mkdtempSync(join(tmpdir(), 'launcher-estado-'));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

const git = (cwd, ...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...args], { cwd, encoding: 'utf8' });

// origin (bare) + dois clones: "jogo" (quem joga) e "dev" (quem publica).
const origin = join(tmp, 'origin.git');
const jogo = join(tmp, 'jogo');
const dev = join(tmp, 'dev');
git(tmp, 'init', '-q', '--bare', '-b', 'main', origin);
git(tmp, 'clone', '-q', origin, dev);
git(dev, 'checkout', '-q', '-B', 'main');
writeFileSync(join(dev, 'package.json'), JSON.stringify({ version: '1.2.3' }));
git(dev, 'add', '.');
git(dev, 'commit', '-q', '-m', 'inicio');
git(dev, 'push', '-q', 'origin', 'main');
git(tmp, 'clone', '-q', '-b', 'main', origin, jogo);

describe('estadoDoResultado com repositório git temporário', () => {
  it('igual ao origin → atual "Seu jogo está atualizado"', () => {
    const fases = [];
    const e = estadoDoResultado(atualizarRepo(jogo, { aoFase: (f) => fases.push(f) }), lerVersao(jogo));
    expect(e).toMatchObject({ fase: 'atual', mensagem: 'Seu jogo está atualizado', versao: '1.2.3', ocupado: false, jogoAberto: false });
    expect(fases).toEqual([]);
  });

  it('commit novo no origin → atualizado, passando por "atualizando"', () => {
    writeFileSync(join(dev, 'novo.txt'), 'novidade');
    git(dev, 'add', '.');
    git(dev, 'commit', '-q', '-m', 'novidade');
    git(dev, 'push', '-q', 'origin', 'main');
    const fases = [];
    const e = estadoDoResultado(atualizarRepo(jogo, { aoFase: (f) => fases.push(f) }), lerVersao(jogo));
    expect(fases).toEqual(['atualizando']);
    expect(e).toMatchObject({ fase: 'atualizado', mensagem: 'Atualizado para a versão 1.2.3' });
  });

  it('remoto inválido → offline com mensagem amigável', () => {
    git(jogo, 'remote', 'set-url', 'origin', join(tmp, 'nao-existe.git'));
    const e = estadoDoResultado(atualizarRepo(jogo), '1.2.3');
    expect(e).toMatchObject({ fase: 'offline', mensagem: MSG.offline, ocupado: false });
  });

  it('pasta sem git → aviso; reiniciar e erro de build', () => {
    const solto = join(tmp, 'solto');
    mkdirSync(solto);
    expect(estadoDoResultado(atualizarRepo(solto), '1').fase).toBe('aviso');
    expect(estadoDoResultado({ estado: 'atualizado', reiniciar: true }, '1')).toMatchObject({ fase: 'reiniciar', ocupado: true });
    expect(estadoDoResultado({ estado: 'atualizado', erroBuild: true }, '1').fase).toBe('aviso');
  });
});
