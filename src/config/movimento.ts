export const tileSize = 32;

export const movimento = {
  walkSpeed: 5,
  dodgeSpeed: 10,
  dodgeInvulnerability: 145,
  controlBuffer: 235,
  idleGrace: 45,
  footstepPan: 0.16,
  // Um ciclo completo tem dois contatos, separados por um tile no cavaleiro.
  cycleTiles: { cavaleiro: 2, outros: 1 },
  guestDelay: 340,
  guestTeleportTiles: 2
} as const;
