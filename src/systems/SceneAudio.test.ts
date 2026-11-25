import { describe, expect, it } from 'vitest';
import { SceneAudio, type SceneAudioHost } from './SceneAudio';
import type { CombatCue } from './CombatAudio';

function makeHost(overrides: Partial<SceneAudioHost> = {}) {
  let muted = false;
  let playing = false;
  let transitioning = false;
  let music: { destroy: () => void; play: () => void } | undefined;
  const calls: string[] = [];
  const host: SceneAudioHost = {
    get muted() { return muted; },
    setMuted: (value: boolean) => { muted = value; },
    get playing() { return playing; },
    get transitioning() { return transitioning; },
    velakFight: undefined,
    varkhazMusic: undefined,
    velakMusic: { setMuted: () => {} },
    combatAudio: {
      play: () => calls.push('combatAudio.play'),
      stop: () => calls.push('combatAudio.stop')
    } as any,
    getMusic: () => music as any,
    setMusic: (value: { destroy: () => void; play: () => void } | undefined) => { music = value; },
    sound: {
      play: () => calls.push('sound.play'),
      add: () => ({ destroy: () => calls.push('music.destroy'), play: () => {} }) as any
    } as any,
    saveSoundMuted: () => calls.push('saveSoundMuted'),
    progress: { mapa: 'vila' },
    ...overrides
  };
  const audio = new SceneAudio(host);
  return {
    audio, calls,
    setMuted: (value: boolean) => { muted = value; },
    setPlaying: (value: boolean) => { playing = value; },
    setTransitioning: (value: boolean) => { transitioning = value; },
    setMusic: (value: { destroy: () => void; play: () => void } | undefined) => { music = value; },
    getMusic: () => music
  };
}

describe('SceneAudio', () => {
  it('não toca música se estiver mutado', () => {
    const { audio, setMuted, getMusic } = makeHost();
    setMuted(true);
    audio.startMusic();
    expect(getMusic()).toBeUndefined();
  });

  it('toca música se não estiver mutado, sem música tocando e sem chefe ativo', () => {
    const { audio, setPlaying, getMusic } = makeHost();
    setPlaying(true);
    audio.startMusic();
    expect(getMusic()).toBeDefined();
  });

  it('não toca música se uma luta de chefe estiver ativa', () => {
    const { audio, setPlaying, getMusic } = makeHost({ velakFight: { active: true } });
    setPlaying(true);
    audio.startMusic();
    expect(getMusic()).toBeUndefined();
  });

  it('desligar áudio para a música, chama combatAudio.stop e saveSoundMuted', () => {
    const { audio, calls, setPlaying, getMusic } = makeHost();
    setPlaying(true);
    audio.startMusic();
    expect(getMusic()).toBeDefined();
    audio.toggleAudio();
    expect(getMusic()).toBeUndefined();
    expect(calls).toContain('combatAudio.stop');
    expect(calls).toContain('saveSoundMuted');
    expect(calls).toContain('music.destroy');
  });

  it('ligar áudio retoma a música se estiver jogando', () => {
    const { audio, setMuted, setPlaying, getMusic } = makeHost();
    setMuted(true);
    setPlaying(true);
    audio.toggleAudio();
    expect(getMusic()).toBeDefined();
  });

  it('playCombat não toca se estiver em transição', () => {
    const { audio, setPlaying, setTransitioning, calls } = makeHost();
    setPlaying(true);
    setTransitioning(true);
    audio.playCombat('impacto-fisico' as CombatCue);
    expect(calls).not.toContain('combatAudio.play');
  });

  it('playSound não toca se estiver mutado', () => {
    const { audio, setMuted, calls } = makeHost();
    setMuted(true);
    audio.playSound('item');
    expect(calls).not.toContain('sound.play');
  });
});
