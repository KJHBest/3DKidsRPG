import { Game } from './core/Game.js';
const canvas = document.getElementById('game');
try {
  const game = new Game(canvas);
  window.__game = game;
  if (game.debug) { const { installTestApi } = await import('./core/testApi.js'); installTestApi(game); document.documentElement.dataset.ready = '1'; }
  else { await document.fonts?.load('20px Jua').catch(() => {}); document.getElementById('boot')?.classList.add('done'); setTimeout(() => document.getElementById('boot')?.remove(), 700); game.start(); game.toTitle(); }
} catch (e) {
  console.error(e); const b = document.getElementById('boot'); if (b) b.querySelector('p').textContent = '이 기기에서는 3D 화면을 열 수 없어요 (WebGL 필요)';
}
