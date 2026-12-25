// ② 장미 미로: 8x8칸 울타리 길. 잠자는 장미 다섯을 깨우면 가운데 별 정자가 열린다
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import * as P from '../parts.js';
import { MAZE } from '../layout.js';

const { C } = P;
const N = 8;
const CELL = 9.4;
const HALF = (N * CELL) / 2;
const at = (i, j) => [MAZE.x - HALF + (i + 0.5) * CELL, MAZE.z - HALF + (j + 0.5) * CELL];
const id = (i, j) => j * N + i;
/** 들어가는 문: 동쪽 가운데 칸 */
const DOOR = [N - 1, 3];
const inner = (i, j) => (i === 3 || i === 4) && (j === 3 || j === 4);
/** 봉오리가 잠자는 칸 */
const BUDS = [
  [6, 0],
  [1, 1],
  [0, 5],
  [3, 7],
  [7, 6],
];

/** 칸과 칸 사이가 뚫렸나. 깊이 우선으로 파고, 막다른 길 일부를 이어 고리를 만든다 */
function carve() {
  const R = LP.rng(77);
  const open = new Set();
  const key = (a, b) => (a < b ? a + '-' + b : b + '-' + a);
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  const inside = (i, j) => i >= 0 && j >= 0 && i < N && j < N;
  const seen = new Set([id(...DOOR)]);
  const stack = [DOOR];
  while (stack.length) {
    const [i, j] = stack[stack.length - 1];
    const next = dirs.map(([a, b]) => [i + a, j + b]).filter(([a, b]) => inside(a, b) && !seen.has(id(a, b)));
    if (!next.length) {
      stack.pop();
      continue;
    }
    const n = next[Math.floor(R() * next.length)];
    open.add(key(id(i, j), id(...n)));
    seen.add(id(...n));
    stack.push(n);
  }
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      for (const [a, b] of [
        [1, 0],
        [0, 1],
      ]) {
        if (!inside(i + a, j + b)) continue;
        if ((inner(i, j) && inner(i + a, j + b)) || R() < 0.3) open.add(key(id(i, j), id(i + a, j + b)));
      }
    }
  }
  return { linked: (a, b) => open.has(key(a, b)) };
}
const GRID = carve();

/** 칸에서 칸까지 가장 짧은 길(자동 주행 봇과 코인 길에 쓴다) */
export function walk(from, to) {
  const back = new Map([[id(...from), null]]);
  const queue = [from];
  while (queue.length) {
    const c = queue.shift();
    if (c[0] === to[0] && c[1] === to[1]) break;
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const n = [c[0] + a, c[1] + b];
      if (n[0] < 0 || n[1] < 0 || n[0] >= N || n[1] >= N) continue;
      if (back.has(id(...n)) || !GRID.linked(id(...c), id(...n))) continue;
      back.set(id(...n), c);
      queue.push(n);
    }
  }
  const out = [];
  for (let c = to; c; c = back.get(id(...c))) out.unshift(at(...c));
  return out;
}
export const MAZE_TOUR = { door: DOOR, buds: BUDS, center: [3, 3], at };

function hedges(k) {
  const list = [];
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const [x, z] = at(i, j);
      const right = i < N - 1 ? GRID.linked(id(i, j), id(i + 1, j)) : i === DOOR[0] && j === DOOR[1];
      const down = j < N - 1 && GRID.linked(id(i, j), id(i, j + 1));
      if (!right) list.push([x + CELL / 2, z, Math.PI / 2, i === N - 1]);
      if (!down) list.push([x, z + CELL / 2, 0, j === N - 1]);
      if (i === 0) list.push([x - CELL / 2, z, Math.PI / 2, true]);
      if (j === 0) list.push([x, z - CELL / 2, 0, true]);
    }
  }
  const shapes = [0, 1, 2].map((s) => P.hedge(CELL + 1.4, 2.5 + s * 0.12, 1.5, s + 1));
  const rim = [0, 1].map((s) => P.hedge(CELL + 1.6, 3.5, 2, s + 6));
  list.forEach(([x, z, ry, edge], i) => {
    const geo = edge ? rim[i % 2] : shapes[i % 3];
    k.put(geo, { x, z, ry }, { col: P.boxCol(CELL + 1.4, edge ? 3.4 : 2.5, 1.4) });
  });
  return list;
}
/** 울타리에 무리 지어 핀 장미 */
function blooms(b, list) {
  const R = LP.rng(31);
  const sets = [[], [], []];
  list.forEach(([x, z, ry, edge], n) => {
    const color = n % 3;
    const count = R() < 0.4 ? 0 : R.int ? R.int(3, 7) : 5;
    for (let i = 0; i < count; i++) {
      const u = R.range(-3.6, 3.6) * (n % 2 ? 0.5 : 1);
      const side = R() < 0.5 ? -1 : 1;
      const top = R() < 0.4;
      const v = top ? R.range(-0.4, 0.4) : side * (edge ? 1.05 : 0.82);
      const y = MAZE.y + (top ? (edge ? 3.5 : 2.55) : R.range(1, 2.2));
      const px = x + (ry ? v : u);
      const pz = z + (ry ? u : v);
      sets[color].push({ x: px, y, z: pz, ry: R() * 6, rx: top ? 0.2 : 0.9, s: R.range(0.8, 1.5) });
    }
  });
  const looks = [
    [C.rose, C.roseLt],
    [C.roseWh, 0xffffff],
    [0xffa04a, 0xffe0a0],
  ];
  sets.forEach((pts, i) => b.scatter(P.roseBloom(0.42, ...looks[i], true), pts));
}

export function maze({ b, k, T, X }) {
  b.zone({ id: 'maze', name: '장미 미로', x: MAZE.x, z: MAZE.z, r: 48, icon: 'flower', color: 0xff8fb8 });
  const list = hedges(k);
  blooms(b, list);
  const roses = BUDS.map(([i, j], n) => {
    const [x, z] = at(i, j);
    return X.rosebud({ x, z, i: n, group: 'maze-roses', of: BUDS.length, opens: 'rosegate', quest: 'rose' });
  });
  // 가운데 별 정자
  const { x, z } = MAZE;
  const cage = X.roseCage({ x, z, r: 5.4, id: 'rosegate' });
  // 하다 말고 나갔으면 이어서 한다
  const done = b.resumed('rose', roses.map((r) => r.key)); // prettier-ignore
  for (const r of roses) if (done.includes(r.key)) r.resume();
  if (done.length === roses.length) cage.resume();
  k.put(P.greenhouseRibs(4.6, 6.4, 8), { x, z }, { col: false, far: true });
  k.put(LP.merge([LP.cyl(2.1, 2.4, 0.4, 14, C.stoneLt), LP.cyl(1.3, 1.6, 0.4, 12, C.trim).translate(0, 0.4, 0)]), {
    x,
    z,
  });
  b.star(x, MAZE.y + 2.3, z);
  const giants = [
    P.giantRose(9.5, 2.4, { seed: 3, bend: 1 }),
    P.giantRose(8, 2, { seed: 7, bend: -1.3, color: 0xffb04a, light: 0xffeab0 }),
  ];
  const post = new THREE.CylinderGeometry(0.5, 0.6, 5, 7).translate(0, 2.5, 0);
  [
    [-1, -1],
    [1, 1],
    [-1, 1],
    [1, -1],
  ].forEach(([sx, sz], i) => {
    k.put(giants[i % 2], { x: x + sx * 7.8, z: z + sz * 7.8, ry: i * 1.7 }, { col: post, far: true });
    k.lamp(x + sx * 7.6, z + sz * 5, { h: 3.4 });
  });
  // 문 앞: 토피어리 둘과 안내
  const [dx, dz] = at(...DOOR);
  const front = dx + CELL / 2;
  k.put(P.topiarySlime(1.5), { x: front + 4, z: dz - 7, ry: Math.PI / 2 }, { col: P.boxCol(4, 5, 4) });
  k.put(P.topiaryKnight(1.5), { x: front + 4, z: dz + 7, ry: Math.PI / 2 }, { col: P.boxCol(3.4, 5, 3.4) });
  k.put(P.topiarySlime(1), { x: front + 5.6, z: dz + 11, ry: Math.PI / 2 }, { col: P.boxCol(2.8, 4, 2.8) });
  b.checkpoint({ x: front + 9, z: dz - 1, yaw: Math.PI / 2, name: '장미 미로 앞' });
  b.npc({
    x: front + 7.5,
    z: dz + 5,
    ry: Math.PI / 2,
    name: '정원사 봉봉',
    color: 'green',
    lines: [
      '미로 안에 잠꾸러기 장미가 다섯 송이 있어.',
      '톡 건드리면 깨어나! 활짝 핀 꽃을 밟으면 하늘로 통!',
      '길을 잃으면 울타리 위로 폴짝 올라가도 돼.',
      '미로 맨 구석에서 아기 슬라임 목소리도 들렸어!',
    ],
  });
  const spots = [
    [2, 2],
    [5, 5],
    [6, 2],
    [1, 6],
  ].map((c) => at(...c));
  T.many('butterflies', [spots[0], spots[1]], { colors: [0xffb0d8, 0xc8b0ff, 0xffe08a] });
  T.many('critter', [spots[2], spots[3]], { kind: 'bunny', range: 4 });
  T.baby({ x: at(0, 0)[0] - 1.5, z: at(0, 0)[1] - 1.5, color: 0xff8fc0 });
  b.chest({ x: at(7, 7)[0], z: at(7, 7)[1], coins: 8 });
  b.heart(at(5, 2)[0], null, at(5, 2)[1]);
  for (const [i, j] of [
    [1, 3],
    [6, 4],
    [4, 1],
    [2, 6],
  ]) {
    const [lx, lz] = at(i, j);
    k.lamp(lx + CELL / 2 - 1.6, lz + CELL / 2 - 1.6, { h: 3.2 });
  }
}
