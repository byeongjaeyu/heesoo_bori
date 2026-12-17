import Phaser from 'phaser';
import './ui/proto.css';
import { ArenaScene } from './scenes/ArenaScene';
import { BootScene } from './scenes/BootScene';
import { OverlayUI } from './ui/overlay';
import type { HudSnapshot, JobId, Lang } from './types';

interface ProtoGlobalApi {
  getState: () => HudSnapshot;
  startRun: (job?: JobId) => void;
  setLang: (lang: Lang) => void;
  forceWaveClear: () => void;
  jumpToWave: (wave: number) => void;
  grantGold: (amount: number) => void;
  triggerBoriSic: () => void;
  triggerBoriRecall: () => void;
  triggerUlt: () => void;
  setVictory: () => void;
}

declare global {
  interface Window {
    __PROTO__?: ProtoGlobalApi;
  }
}

const mount = document.getElementById('game-mount');
const uiRoot = document.getElementById('ui-root');

if (!mount || !uiRoot) {
  throw new Error('Missing #game-mount or #ui-root');
}

const arenaScene = new ArenaScene();
const overlay = new OverlayUI(uiRoot, arenaScene);

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: mount,
  width: 480,
  height: 270,
  pixelArt: true,
  roundPixels: true,
  antialias: false,
  backgroundColor: '#251f36',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 480,
    height: 270,
  },
  input: {
    gamepad: true,
  },
  scene: [BootScene, arenaScene],
});

game.events.once('ready', () => {
  arenaScene.setSnapshotListener((snap) => overlay.render(snap));
  window.__PROTO__ = {
    getState: () => arenaScene.getSnapshot(),
    startRun: (job?: JobId) => arenaScene.startNewRun(job),
    setLang: (lang: Lang) => arenaScene.setLang(lang),
    forceWaveClear: () => arenaScene.debugForceWaveClear(),
    jumpToWave: (wave: number) => arenaScene.debugJumpToWave(wave),
    grantGold: (amount: number) => arenaScene.debugGrantGold(amount),
    triggerBoriSic: () => arenaScene.triggerBoriSic(),
    triggerBoriRecall: () => arenaScene.triggerBoriRecall(),
    triggerUlt: () => arenaScene.triggerUltimate(),
    setVictory: () => arenaScene.debugSetVictory(),
  };
});
