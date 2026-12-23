// 큰 줄기: 물, 관문, 속성 코인, 깃발, 길 안내 코인, 자동 주행 경로
import * as L from './layout.js';
import { coinPath } from './place.js';

/** 구역 이름과 할 일 */
export function zones(b) {
  const zone = (id, name, at, r, icon, color) => b.zone({ id, name, x: at.x, z: at.z, r, icon, color });
  zone('plaza', '눈마을 광장', L.PLAZA, 44, 'flag', 0xffb870);
  zone('forest', '눈사람 숲', L.FOREST, 46, 'ride', 0x6fc4c0);
  zone('lake', '꽁꽁 호수', L.LAKE, 46, 'game', 0x7fd4ff);
  zone('ski', '쌩쌩 스키산', { x: -100, z: 22 }, 50, 'ride', 0xff9a6a);
  zone('bay', '고래 푸우 만', { x: 0, z: -66 }, 42, 'star', 0x6f9fe8);
  zone('spring', '모락모락 온천', L.SPRING, 42, 'game', 0xffa88a);
  zone('harbor', '펭귄 항구', L.HARBOR, 42, 'ride', 0xffd34d);
  zone('cave', '노래하는 수정동굴', L.CAVE, 40, 'star', 0xb79bff);
  zone('aurora', '오로라 언덕', L.AURORA, 42, 'ride', 0x6fe0c4);
  zone('palace', '얼음 궁전', { x: 0, z: -166 }, 34, 'goal', 0xc4b8ff);

  b.quest({ id: 'baby', title: '아기 슬라임 5마리 찾기', need: 5, reward: 40, icon: 'baby' });
  b.quest({ id: 'ride', title: '놀이기구 4가지 타기', need: 4, reward: 30, icon: 'ride' });
  b.quest({ id: 'snowman', title: '눈사람 식구 셋 만들기', need: 3, reward: 30, icon: 'game' });
  b.quest({ id: 'fish', title: '얼음 낚시로 3마리 낚기', need: 3, reward: 20, icon: 'game' });
  b.quest({ id: 'play', title: '미니게임 3번 이기기', need: 3, reward: 30, icon: 'game' });
  b.quest({ id: 'whale', title: '얼음 자물쇠 셋 녹여 푸우 깨우기', need: 3, reward: 30, icon: 'star' });
  b.quest({ id: 'aurora', title: '오로라를 세 가지 색으로 칠하기', need: 3, reward: 20, icon: 'star' });
}
export function sea(b) {
  b.liquid({
    type: 'water',
    x: 0,
    z: -94,
    w: 344,
    d: 92,
    y: L.SEA.y,
    seg: 3.2,
    shallow: 0x9fe4f0,
    deep: 0x4f7ccc,
    foam: 0xbccff6,
    wave: 0.12,
    flow: [0.12, 0.05],
    opacity: 0.9,
  });
}
/** 산줄기와 땅끝의 투명벽: 활강이나 활공으로도 넘지 못한다 */
function borders(b) {
  for (const s of [-1, 1]) {
    b.wall(s * 93, -10, L.GATE.z, 172, 130, 2);
    b.wall(s * (L.EDGE.x + 5), -10, -17, 2, 130, 380);
  }
  b.wall(0, -10, L.EDGE.south + 5, 340, 130, 2);
  b.wall(0, -10, L.EDGE.north - 6, 340, 130, 2);
}
/** 북쪽 물가에 처음 닿으면 광장으로 통하는 눈굴이 열린다 (바다 관문을 미리 건너뛸 수 없게) */
function shortcut(b) {
  const north = { x: -17, z: -143, ry: -2.6 };
  b.toy.warp({
    a: { x: 25, z: 55, ry: -1 },
    b: north,
    look: 'pot',
    color: 0x8fc8ff,
    locked: true,
    id: 'shortcut',
    lockHint: '아직 얼어 있어. 바다 건너편에 가면 열린대!',
  });
  const watch = {
    pos: new b.THREE.Vector3(north.x, 0, north.z),
    step(dt, game) {
      const p = game.player.pos;
      if (this.done || p.z > -134 || Math.abs(p.x) > 40 || game.player.mounted) return;
      this.done = true;
      b.level.signal('shortcut', game);
      game.toast('눈굴이 열렸어! 이제 눈마을까지 한 번에 슝~');
    },
  };
  b.entity(watch);
}
export function story(b) {
  shortcut(b);
  borders(b);
  // 1. 광장의 불 → 산골 얼음문
  b.elementCoin('fire', 0, null, 56);
  b.iceWall({ x: 0, z: L.GATE.z, w: 14, h: 7.5, blockW: 24, blockH: 130 });
  b.elementCoin('fire', 5, null, -34);
  // 2. 자물쇠 셋 (zones/bay.js) → 3. 선착장의 얼음 → 바다
  b.elementCoin('ice', 0, null, -94.5);
  b.sign({ x: 5.4, z: -91, ry: -0.5, icon: 'ice', text: '얼음 슬라임이면 바다도 스케이트장!' });

  coinPath(
    b,
    L.ROADS.main.filter((p) => p[1] < 146 && p[1] > 104),
    9,
  );
  b.coinRing(0, null, 70, 9, 12);
  coinPath(b, [[0, 46], [0, -14]], 13); // prettier-ignore
  coinPath(b, L.ROADS.springA, 14);
  coinPath(b, L.ROADS.harborA, 14);
  coinPath(b, [[0, -62], [0, -90]], 7); // prettier-ignore
  for (let i = 0; i < 10; i++) b.coin(Math.sin(i * 0.7) * 3, 1, -101 - i * 3.4);
  b.enemy({ x: 0, z: 18, range: 4, color: 0x7a86d8 });
  b.enemy({ x: 0, z: -76, range: 4, color: 0x5fa0e0 });

  b.checkpoint({ x: 5, z: 50, name: '눈마을 광장' });
  b.checkpoint({ x: 5, z: -33, r: 8, name: '고래 만 입구' });
  b.checkpoint({ x: 3.6, z: -138.4, r: 10, yaw: 0, name: '얼음 궁전 앞' });
}

export const ROUTE = [
  { to: [2, 128] },
  { to: [0, 104] },
  { to: [0, 74] },
  { to: [0, 56], r: 0.6, element: 'fire' },
  { to: [0, 20] },
  { to: [0, -18.5], attack: true, wait: 0.8 },
  { to: [0, -34], attack: true },
  { to: [0, -52.2], attack: true, wait: 0.8, r: 1.2 },
  { to: [-30, -42.5] },
  { to: [-60, -48.6], attack: true, wait: 0.8, r: 1.2 },
  { to: [-30, -42.5] },
  { to: [0, -46] },
  { to: [30, -42.5] },
  { to: [60, -48.6], attack: true, wait: 2.5, r: 1.2 },
  { to: [30, -42.5] },
  { to: [5, -46] },
  { to: [4, -62] },
  { to: [0, -80] },
  { to: [0, -94.5], r: 0.6, element: 'ice', t: 20 },
  { to: [0, -118] },
  { to: [0, -132] },
  { to: [-3, 5.6, -138.6], r: 1.3, attack: true, element: 'ice', t: 20 },
  { to: [1.6, 8, -142], r: 1.3, jump: true, double: true, attack: true, t: 20 },
  { to: [1, 10.4, -148.6], jump: true, double: true },
  { to: [0, -151], r: 0.6, element: 'fire' },
  { to: [-9, -156] },
  { to: [-15, -158], r: 1.4, attack: true, wait: 0.8 },
  { to: [-9, -154] },
  { to: [9, -154] },
  { to: [15, -158], r: 1.4, attack: true, wait: 0.8 },
  { to: [6, -163.6], r: 1.6 },
  { to: [0, -166], wait: 1.5 },
  { to: [0, -184], t: 20 },
];
