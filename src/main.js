import { Game } from './core/Game.js';

const canvas = document.getElementById('game');
const boot = document.getElementById('boot');

function hideBoot() {
  if (!boot) return;
  boot.classList.add('done');
  setTimeout(() => boot.remove(), 700);
}
function showProblem(e) {
  console.error(e);
  if (!boot) return;
  let gl = null;
  try {
    gl = document.createElement('canvas').getContext('webgl2');
  } catch {
    /* 아래 안내로 충분하다 */
  }
  boot.querySelector('p').textContent = gl
    ? '앗, 문이 안 열려! 다시 해 볼까?'
    : '이 기기에서는 3D 화면을 열 수 없어. 다른 기기에서 해 보자! (WebGL 필요)';
}

try {
  const game = new Game(canvas);
  window.__game = game;
  if (game.debug) {
    const { installTestApi } = await import('./core/testApi.js');
    installTestApi(game);
    document.documentElement.dataset.ready = '1';
  } else {
    await document.fonts?.load('20px Jua').catch(() => {});
    game.toTitle(); // 첫 화면이 실제로 만들어진 다음에 로딩 화면을 치운다
    game.start();
    hideBoot();
    game.offline.start();
  }
} catch (e) {
  showProblem(e);
}
