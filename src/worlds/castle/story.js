// 줄거리의 뼈대: 관문 셋, 체크포인트, 속성 코인, 보스와 무지개 문
import * as LP from '../../gfx/lowpoly.js';
import * as P from './parts.js';
import { DrawBridge } from './drawbridge.js';
import { CloudKing } from './boss/King.js';
import { dressStage } from './arena.js';
import { iceGate } from './icegate.js';
import { LOW, MID, STAGE } from './layout.js';

const { C } = P;
/** 무대 위 속성 코인 자리 */
export const STAGE_COINS = { fire: [-17, -152], water: [17, -152], ice: [0, -171] };

/** 남쪽 물가에서 도개교 앞까지 이어진 돌다리 */
function stoneBridge(b, k) {
  const len = 19;
  const at = { x: 0, y: LOW, z: 12.6 };
  const deck = P.tileFloor(10, len, 1.6, (i, j, r) => (r() < 0.3 ? C.floorDk : C.floor), 5);
  const under = LP.box(10.6, 1.1, len, C.stone, { jitter: 0.05 }).translate(0, -1.15, 0);
  const piers = [];
  for (const z of [-6.6, 0, 6.6]) {
    piers.push(P.brickWall(9, 6, 2, { bw: 1.8, bh: 1 }).translate(0, -7, z));
    piers.push(
      LP.cyl(1.2, 1.6, 6.4, 8, C.stoneDk).translate(-4.8, -7.2, z),
      LP.cyl(1.2, 1.6, 6.4, 8, C.stoneDk).translate(4.8, -7.2, z),
    );
  }
  k.put(LP.merge([deck, under, ...piers]), at, { col: P.boxCol(10, 1.2, len, -1.18), far: true });
  for (const s of [-1, 1]) {
    k.put(P.balustrade(len), { x: s * 5, y: LOW - 0.05, z: 12.6, ry: Math.PI / 2 }, { col: P.boxCol(len, 1.2, 0.7) });
    k.lamp(s * 5.1, 21.6, { y: LOW + 1, h: 3 });
    k.lamp(s * 5.1, 4, { y: LOW + 1, h: 3 });
  }
}

/** 관문 1: 다리목 화로 둘 → 도개교 */
function firstGate(b, k) {
  stoneBridge(b, k);
  const bridge = new DrawBridge(b.level, {
    id: 'bridge',
    needs: 2,
    x: 0,
    y: LOW,
    z: -10.2,
    len: 14,
    w: 9.4,
    gateW: 12,
    gateH: 9,
    gemY: 14.2,
  });
  b.entity(bridge);
  for (const s of [-1, 1]) {
    b.brazier({ x: s * 9.5, z: 32, link: 'bridge' });
    k.put(P.knightStatue(1.5), { x: s * 9.5, z: 25.5, ry: 0 }, { col: P.boxCol(2.8, 6, 2.8) });
  }
  b.elementCoin('fire', -5, null, 44);
  b.elementCoin('fire', 5, null, 44);
  return bridge;
}
/** 관문 2: 큰 성 문을 막은 불길 */
function secondGate(b, k) {
  b.fireWall({ x: 0, y: MID + 0.7, z: -94, w: 14, h: 6, blockW: 17, blockH: 30 }).isPalaceFire = true;
  b.elementCoin('water', -6, null, -78);
  b.elementCoin('water', 6, null, -78);
  for (const s of [-1, 1]) k.lamp(s * 9, -84, { h: 4.4 });
}
/** 달빛 무대: 넓은 원형 연회장. 가운데는 비우고 살림은 가장자리로(바닥과 빛은 arena.js) */
function stage(b, k) {
  const { x, y, z, r } = STAGE;
  // 왕좌는 비켜 놓아 무지개 문이 바로 보이게 한다
  k.put(P.throne(), { x: x - 9.4, y, z: z - r + 5.6, ry: 0.4 }, { col: P.boxCol(4.4, 5, 3.6) });
  // 뒤쪽 가장자리의 잔칫상과 기사상
  for (const s of [-1, 1]) {
    k.put(P.banquetTable(7, 3 + s), { x: s * 17, y, z: z - 17.2, ry: s * 0.78 }, { col: P.boxCol(7, 1.4, 2) });
    k.put(P.knightStatue(1.5), { x: s * 9.2, y, z: z + r - 3.4, ry: 0 }, { col: P.boxCol(2.8, 5, 2.8) });
    for (const [dx, dz] of [
      [23.6, 6],
      [23.6, -6],
      [14, 20],
    ])
      k.lamp(x + s * dx, z + dz, { y, h: 4.6 });
    k.cloth(P.banner(2.6, 6, s < 0 ? C.cloth : 0xc23f78), { x: s * 9.6, y: y + 8.5, z: -176.6 });
    k.put(P.flagPole(9), { x: s * 9.6, y, z: -176.9 });
  }
  const goal = b.goal({ x: 0, y, z: -185, locked: true });
  const king = new CloudKing(b.level, {
    x,
    y,
    z,
    r: r - 1.2,
    coins: STAGE_COINS,
    home: [0, z - 10],
    enter: [0, z + 17],
    gate: { x: 0, y, z: z + r - 0.6, w: 9 },
    onWin(game) {
      goal.unlock();
      game.toast('대왕이 친구가 됐어! 무지개 문이 열렸다!');
    },
  });
  b.entity(king);
  dressStage(b, k, king);
  b.level.cullable(king.g, 150);
  b.level.cullable(goal.g, 170);
  for (const [el, [cx, cz]] of Object.entries(STAGE_COINS)) b.elementCoin(el, cx, y, cz);
  b.heart(-20, y, z + 12);
  b.heart(20, y, z + 12);
}

export function buildStory(b, k) {
  const bridge = firstGate(b, k);
  secondGate(b, k);
  iceGate(b, k); // 관문 3: 얼리면 계단이 되는 간헐천 둘
  stage(b, k);
  b.checkpoint({ x: 5, z: 145, name: '시작 언덕' });
  b.checkpoint({ x: 4, z: 39, name: '다리목' });
  b.checkpoint({ x: 4.5, z: -38, name: '성 안마당' });
  b.checkpoint({ x: 6.6, z: -114.8, name: '달빛 무대 앞' });
  return bridge;
}
