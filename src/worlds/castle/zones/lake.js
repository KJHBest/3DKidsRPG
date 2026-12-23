// ⑦' 백조 호수: 백조 배로 물 고리를 지나고, 연잎을 건너 달섬에 가고, 대관람차에서 성을 본다
import * as LP from '../../../gfx/lowpoly.js';
import * as P from '../parts.js';
import { LAKE, WATER } from '../layout.js';

const { C } = P;
const ISLE = { x: 116, z: 14 };
const PADS = [
  [110, 45, 1.9],
  [114, 39.5, 1.7],
  [110.6, 34, 1.9],
  [115, 28.6, 1.7],
];

/** 물가 언덕에서 내려오는 나무 비탈길과 넓은 선착장. 백조 배 두 척이 양옆에 매여 있다 */
function dock(b, k) {
  const y = 1.5;
  const x = 98;
  const deck = P.tileFloor(5, 14, 1.4, (i, j) => (j % 2 ? 0xc99a86 : 0xb98a7a), 3);
  const posts = [];
  for (const s of [-1, 1])
    for (const z of [-6, 0, 6])
      posts.push(
        LP.cyl(0.22, 0.26, 5.4, 7, 0x8a5f62).translate(s * 2.4, -4.4, z),
        LP.ico(0.3, 1, C.gold).translate(s * 2.4, 1.2, z),
      );
  const under = LP.box(5, 0.3, 14, 0x9a6c66).translate(0, -0.36, 0);
  k.put(LP.merge([deck, under, ...posts]), { x, y, z: 43 }, { col: P.boxCol(5, 0.5, 14, -0.5), far: true });
  const run = 5.2;
  const rise = b.heightAt(x, 50 + run) + 0.22 - y;
  const len = Math.hypot(run, rise) + 0.6;
  const planks = [];
  for (let i = 0; i < 12; i++)
    planks.push(
      LP.box(4.6, 0.26, len / 12 - 0.06, i % 2 ? 0xc99a86 : 0xb98a7a, { jitter: 0.03 }).translate(
        0,
        -0.13,
        ((i + 0.5) / 12 - 0.5) * len,
      ),
    );
  k.put(
    LP.place(LP.merge(planks), { rx: -Math.atan2(rise, run) }),
    { x, y: y + rise / 2, z: 50 + run / 2 },
    { col: LP.place(P.boxCol(4.6, 0.3, len, -0.3), { rx: -Math.atan2(rise, run) }), far: true },
  );
  for (const s of [-1, 1]) {
    k.lamp(x + s * 2.4, 37.2, { y: y + 0.9, h: 2.6 });
    k.lamp(x + s * 3.4, 60);
  }
}
/** 달섬: 작은 정자와 숨은 아기 */
function moonIsle(b, k, T) {
  const { x, z } = ISLE;
  b.island({ x, y: 1.6, z, r: 7.5, h: 6, top: 0x5cb094, side: 0x6b67a8, bottom: 0x4a4688, seed: 4 });
  k.put(P.greenhouseRibs(3.4, 5, 7), { x, y: 1.6, z }, { col: false, far: true });
  k.put(P.moonTree(6.4, 3), { x: x + 4.6, y: 1.5, z: z - 3 }, { col: LP.cyl(0.4, 0.5, 5, 6, 0), far: true });
  T.baby({ x: x + 1, y: 1.6, z: z - 1, color: 0x9ad8ff });
  b.chest({ x: x - 3.6, y: 1.6, z: z - 2, coins: 8 });
  k.lamp(x - 4.6, z + 2.6, { y: 1.6, h: 3 });
  PADS.forEach(([px, pz, r], i) => {
    k.put(
      P.moonPad(r),
      { x: px, y: WATER + 0.26, z: pz, ry: i * 1.7 },
      { col: LP.cyl(r, r, 0.5, 12, 0).translate(0, -0.46, 0) },
    );
    b.coin(px, WATER + 1.5, pz);
  });
  // 가장자리의 작은 연잎과 별꽃(장식)
  const R = LP.rng(5);
  const pts = [];
  for (const [cx, cz] of [
    [78, 44],
    [126, 40],
    [70, 14],
    [134, 16],
    [88, 0],
  ]) {
    for (let i = 0; i < 7; i++)
      pts.push({
        x: cx + R.range(-5, 5),
        y: WATER + 0.1,
        z: cz + R.range(-3.4, 3.4),
        ry: R() * 6,
        s: R.range(0.35, 0.8),
      });
  }
  b.scatter(P.moonPad(1.6), pts, { cast: false });
}

/** 배가 물가를 넘어 언덕으로 기어오르지 않게 마지막 물 위 자리로 되돌린다 */
function ashore(b) {
  const last = { x: 0, z: 0 };
  return (p) => {
    const h = b.heightAt(p.pos.x, p.pos.z);
    if (h < 0.7) {
      last.x = p.pos.x;
      last.z = p.pos.z;
    } else if (Math.hypot(p.pos.x - last.x, p.pos.z - last.z) < 6) {
      p.pos.x = last.x;
      p.pos.z = last.z;
      p.vel.x *= -0.4;
      p.vel.z *= -0.4;
    }
  };
}

export function lake({ b, k, T, X, ride }) {
  b.zone({ id: 'lake', name: '백조 호수', x: 94, z: 40, r: 38, icon: 'water', color: 0x9fd8ff });
  ride.ferrisWheel({
    id: 'wheel',
    label: '왕실 대관람차',
    x: 66,
    z: 63,
    ry: 0,
    color: 0x9a7ce8,
    trim: C.goldLt,
    frame: 0xf0e8ff,
    cabins: [C.rose, 0x6f8af0, 0xffb84a, 0x5cc8a0, 0xc890ff],
    quest: 'ride',
    onTop: (game) => game.toast('우와! 성이 한눈에 보인다!'),
  });
  dock(b, k);
  moonIsle(b, k, T);
  const mounts = [93, 103].map((x) =>
    ride.vehicle({
      kind: P.swan(),
      x,
      y: WATER,
      z: 41,
      ry: Math.PI,
      zone: { x: LAKE.x - 2, z: 24, r: 44 },
      onDrive: ashore(b),
    }),
  );
  const y = 1.3;
  const rings = [
    [88, y, 42],
    [78, y, 32],
    [72, y, 18],
    [82, y, 6],
    [96, y, 4],
    [103, y, 16],
    [100, y, 28],
    [92, y, 34],
  ];
  // 선착장 끝의 발판: 밟으면 옆에 매인 백조에 저절로 올라탄다
  X.mountRace({
    mounts,
    x: 98,
    y: 1.52,
    z: 39.2,
    rings,
    r: 2.9,
    time: 70,
    title: '백조 물길',
    how: '백조가 태워 줄게! 물 위의 고리를 차례로 지나자!',
    color: 0x7fd0ff,
  });
  T.fish({ x: 122, z: 34, y: WATER, water: false, r: 4 });
  T.fish({ x: 74, z: 38, y: WATER, water: false, r: 4 });
  T.photoSpot({ x: 98, z: 45.4, y: 1.5, ry: Math.PI });
  T.many(
    'critter',
    [
      [112, 64],
      [80, 72],
    ],
    { kind: 'frog' },
  );
  T.many(
    'bush',
    [
      [118, 62],
      [120, 65],
      [122, 61.6],
      [50, 52],
      [47, 55],
    ],
    { color: 0x4fa890, berry: 0xb79cff },
  );
  T.many(
    'lantern',
    [
      [90, 66],
      [106, 66],
    ],
    { any: true, coins: 2, glow: 0xffc070 },
  );
  b.npc({
    x: 104.5,
    z: 63,
    ry: 0.3,
    name: '뱃사공 꽥이',
    color: 'yellow',
    lines: [
      '백조 배에 올라타 볼래?',
      '물 위의 고리를 다 지나면 백조가 기뻐해!',
      '연잎을 폴짝폴짝 밟으면 달섬이야. 아기 슬라임이 거기 있어!',
      '물에 빠져도 방울이 데려다주니까 괜찮아.',
    ],
  });
  b.heart(54, null, 78);
  b.coinRing(66, k.y(66, 46) + 1, 46, 3, 6);
}
