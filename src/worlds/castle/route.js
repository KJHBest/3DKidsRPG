// 자동 주행 봇이 따라가는 줄거리 길. 별조각 셋을 모두 줍고 대왕과 화해한 뒤 무지개 문까지 간다
import { STAGE_COINS } from './story.js';
import { MAZE_TOUR, walk } from './zones/maze.js';
import { PAINT_TOUR } from './zones/painting.js';

const find = (g, key) => g.level.entities.find((e) => e[key]);
const now = () => globalThis.__game;
const boss = () => find(now(), 'isBoss');

/** 가까운 봉오리부터 차례로 깨우고 가운데 별까지. 울타리 길은 최단 경로로 찾는다 */
function mazeTour() {
  const { door, buds, at } = MAZE_TOUR;
  const steps = [];
  const go = (from, to) =>
    walk(from, to)
      .slice(1)
      .forEach((p) => steps.push({ to: p, r: 2.2, air: true }));
  let here = door;
  let left = [...buds];
  steps.push({ to: at(...door) });
  while (left.length) {
    const len = (c) => walk(here, c).length;
    const next = left.reduce((a, c) => (len(c) < len(a) ? c : a));
    left = left.filter((c) => c !== next);
    go(here, next);
    here = next;
  }
  const inner = [
    [3, 3],
    [4, 3],
    [3, 4],
    [4, 4],
  ].reduce((a, c) => (walk(here, c).length < walk(here, a).length ? c : a));
  go(here, inner);
  steps.push({ to: [-106, 112], jump: true, r: 1.6 });
  go(inner, door);
  return steps;
}
/** 물결치는 그림으로 들어가 크레용 계단 위 별을 줍고 돌아온다 */
function paintTour() {
  const { frame, steps, back } = PAINT_TOUR;
  const front = [frame.x - 2, frame.z + 5.4];
  return [
    { to: [-26, -52] },
    { to: [-70, -52] },
    { to: front },
    { to: [frame.x, frame.z], r: 400, until: (g) => g.player.pos.y > 50 },
    ...steps.map(([x, y, z]) => ({ to: [x, y, z], jump: true, double: true })),
    { to: [back[0] - 6, back[1] - 16] },
    { to: [back[0], back[1] - 5] },
    { to: back, r: 400, until: (g) => g.player.pos.y < 40 },
    { to: [-70, -52] },
    { to: [-26, -52] },
  ];
}
/** 불꽃놀이 언덕 꼭대기의 별 */
const hillTour = [
  { to: [6, -118] },
  { to: [32, -124] },
  { to: [58, -132] },
  { to: [92, -146] },
  { to: [103, -150] },
  { to: [106, 30.5, -156.4], jump: true, double: true },
  { to: [92, -146] },
  { to: [58, -132] },
  { to: [32, -124] },
];

/** 대왕을 향해 달리며 속성탄을 쏜다. 대왕이 움직이므로 1초마다 다시 겨눈다 */
const chase = (n) =>
  Array.from({ length: n }, () => {
    let t0 = 0;
    return {
      get to() {
        const k = boss();
        t0 = k.clock;
        return [k.pos.x, k.pos.z];
      },
      r: 60,
      attack: true,
      t: 6,
      air: true,
      until: (g) => {
        const k = find(g, 'isBoss');
        return k.dizzy || k.clock > t0 + 0.9;
      },
    };
  });
/** 어지러운 대왕에게 박치기 */
const headbutt = () => {
  let hp = 0;
  return {
    get to() {
      const k = boss();
      hp = k.hp;
      return [k.pos.x, k.pos.z];
    },
    r: 60,
    t: 9,
    air: true,
    until: (g) => find(g, 'isBoss').hp < hp,
  };
};
const phase = (el) => [{ to: STAGE_COINS[el], element: el, r: 1.1 }, ...chase(10), headbutt()];

export const ROUTE = [
  // 시작 언덕 → 장터 → 장미 미로(별 1)
  { to: [0, 128] },
  { to: [-22, 104] },
  { to: [-46, 104] },
  { to: [-64, 107] },
  ...mazeTour(),
  { to: [-64, 107] },
  { to: [-46, 104] },
  { to: [-22, 98] },
  { to: [0, 78] },
  // 다리목 화로 둘 → 도개교
  { to: [-5, 44], element: 'fire' },
  { to: [-6, 34], attack: true, until: (g) => find(g, 'isBridge').n >= 1 },
  { to: [-9.5, 34.6], attack: true, until: (g) => find(g, 'isBridge').n >= 1 },
  { to: [6, 34], attack: true },
  { to: [9.5, 34.6], attack: true, until: (g) => find(g, 'isBridge').n >= 2 },
  { to: [0, 26], until: (g) => find(g, 'isBridge').t >= 1 },
  { to: [0, -8] },
  { to: [0, -34] },
  { to: [-9, -44] },
  // 그림 속 나라(별 2)
  ...paintTour(),
  { to: [-9, -62] },
  // 안마당 → 불길
  { to: [-6, -78], element: 'water' },
  { to: [0, -89], attack: true, until: (g) => !find(g, 'isPalaceFire').active },
  { to: [0, -112] },
  ...hillTour,
  // 간헐천 계단
  { to: [5, -117.5], element: 'ice' },
  { to: [2.6, -118.6], attack: true },
  { to: [0, -118.4], attack: true, until: (g) => !find(g, 'isStepA').active },
  { to: [0, 20.8, -120.6], jump: true, double: true },
  { to: [0, 20.8, -121.5], attack: true, until: (g) => !find(g, 'isStepB').active },
  { to: [0, 23.5, -124.2], jump: true, double: true },
  { to: [0, 26, -130], jump: true, double: true },
  // 먹구름 대왕
  { to: [0, -142], until: (g) => find(g, 'isBoss').fighting },
  ...phase('fire'),
  ...phase('water'),
  ...phase('ice'),
  { to: [6, -168], until: (g) => !g.level.goal.locked, t: 16 },
  { to: [0, -176] },
  { to: [0, -185] },
];
