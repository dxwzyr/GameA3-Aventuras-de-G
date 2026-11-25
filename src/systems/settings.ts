const muteKey = 'aventuras-de-g:som-mudo';

export function readSoundMuted(): boolean {
  try {
    return localStorage.getItem(muteKey) === '1';
  } catch {
    return false;
  }
}

export function saveSoundMuted(muted: boolean): void {
  try {
    localStorage.setItem(muteKey, muted ? '1' : '0');
  } catch {
    // O ajuste continua valendo na sessão atual.
  }
}
