import Phaser from 'phaser';
import GridEngine from 'grid-engine';
import { BootScene } from './scenes/BootScene';
import { GameScene } from './scenes/GameScene';
import { UIScene } from './scenes/UIScene';
import './style.css';

const width = 480;
const height = 270;
const parent = document.getElementById('game')!;

function escalaInteira(): number {
  return Math.max(1, Math.floor(Math.min(window.innerWidth / width, window.innerHeight / height)));
}

const game = new Phaser.Game({
  type: Phaser.WEBGL,
  parent,
  width,
  height,
  backgroundColor: '#17261f',
  pixelArt: true,
  antialias: false,
  roundPixels: true,
  disableContextMenu: true,
  scale: { mode: Phaser.Scale.NONE, autoCenter: Phaser.Scale.CENTER_BOTH, zoom: escalaInteira() },
  plugins: { scene: [{ key: 'gridEngine', plugin: GridEngine, mapping: 'gridEngine' }] },
  scene: [BootScene, GameScene, UIScene]
});

const ajustar = () => game.scale.setZoom(escalaInteira());
window.addEventListener('resize', ajustar);
document.addEventListener('fullscreenchange', ajustar);
game.events.once(Phaser.Core.Events.DESTROY, () => {
  window.removeEventListener('resize', ajustar);
  document.removeEventListener('fullscreenchange', ajustar);
});

if (import.meta.env.DEV) {
  void import('./systems/debugVisual').then(({ enableVisualDebug }) => enableVisualDebug(game));
}
