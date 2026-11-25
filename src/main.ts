import Phaser from 'phaser';
import GridEngine from 'grid-engine';
import { BootScene } from './scenes/BootScene';
import { GameScene } from './scenes/GameScene';
import { UIScene } from './scenes/UIScene';
import './style.css';

const width = 480;
const height = 270;
const parent = document.getElementById('game')!;

new Phaser.Game({
  type: Phaser.WEBGL,
  parent,
  width,
  height,
  backgroundColor: '#17261f',
  pixelArt: true,
  antialias: false,
  roundPixels: true,
  disableContextMenu: true,
  scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.CENTER_BOTH, zoom: 1 },
  plugins: { scene: [{ key: 'gridEngine', plugin: GridEngine, mapping: 'gridEngine' }] },
  scene: [BootScene, GameScene, UIScene]
});
