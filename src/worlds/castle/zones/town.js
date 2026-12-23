// ① 성문 앞 장터: 넓은 돌 광장, 뾰족지붕 집, 천막 가게, 회전목마, 북과 종
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import * as P from '../parts.js';
import { chaseCam } from '../play/ridecam.js';
import { encore } from '../play/encore.js';
import { HUB } from '../layout.js';

const { C } = P;
/** 광장 가운데에서 본 자리(각도는 남쪽 0, 동쪽으로 +) */
const around = (deg, r) => {
  const a = (deg * Math.PI) / 180;
  return { x: HUB.x + Math.sin(a) * r, z: HUB.z + Math.cos(a) * r, ry: a + Math.PI };
};

/** 황금 슬라임 왕 분수 */
function fountain(b, k) {
  const { x, z } = HUB;
  const y = k.y(x, z);
  k.put(
    P.roundFloor([
      [4.6, 8, 24, 0xe9d4e6, 0xd4c2e6],
      [8, 12.6, 32, 0xc9bce6, 0xd9cdf0],
      [12.6, 13.2, 48, C.gold, 0xe8bf5c],
    ]),
    { x, y: y + 0.05, z },
    { col: false },
  );
  const base = LP.merge([
    P.fountainBase(4.4),
    LP.cyl(1.2, 1.7, 1.4, 10, C.stoneLt).translate(0, 0.5, 0),
    LP.cyl(2.3, 1.4, 0.5, 14, C.trim).translate(0, 1.8, 0),
  ]);
  k.put(base, { x, z }, { col: LP.merge([P.fountainBase(4.4, true), LP.cyl(2.3, 2, 2.3, 12, 0)]) });
  const gold = (g) => LP.paint(g, C.gold, { top: C.goldLt, topMix: 0.7, jitter: 0.03 });
  const crown = [0, 1, 2, 3, 4].map((i) =>
    LP.cone(0.3, 0.9, 4, C.goldLt).translate(Math.cos(i * 1.257) * 0.62, 4.75, Math.sin(i * 1.257) * 0.62),
  );
  const king = [
    gold(new THREE.IcosahedronGeometry(1.5, 2).scale(1.05, 0.86, 1)).translate(0, 3.5, 0),
    LP.cyl(0.8, 0.74, 0.4, 10, C.goldLt).translate(0, 4.55, 0),
    ...crown,
  ];
  for (const s of [-1, 1]) king.push(LP.ico(0.17, 1, 0x4a3a6a).translate(s * 0.5, 3.7, 1.34));
  k.put(LP.merge(king), { x, z }, { col: false });
  const water = b.mesh(
    LP.merge([LP.cyl(4, 4, 0.1, 20, 0x6fc4ff), LP.cyl(2.1, 2.1, 0.1, 16, 0x8fd8ff).translate(0, 1.85, 0)]),
    'glass',
    false,
  );
  water.position.set(x, y + 0.42, z);
  b.object(water, null, { cull: 130 });
  b.animate((dt, t, g) => {
    if (g.player.pos.distanceToSquared(water.position) > 4900 || Math.random() > dt * 22) return;
    const a = Math.random() * 6.283;
    g.particles.burst({
      pos: new THREE.Vector3(x + Math.cos(a) * 1.2, y + 2.6, z + Math.sin(a) * 1.2),
      colors: [0xffffff, 0x9fe0ff, 0xd0c4ff],
      count: 2,
      speed: 3.4,
      up: 0.8,
      size: 0.14,
      life: 0.9,
    });
  });
}
/** 광장을 둘러싼 집들: 크기와 색을 달리해 무리 지어 */
function houses(b, k) {
  const looks = [
    { w: 7.6, d: 6.4, h: 5, wall: 0xf8dcd4, roof: C.roofRose, roofLt: C.roofRoseLt },
    { w: 6.4, d: 6, h: 6.6, wall: 0xe4e0fa, roof: 0x4a54b0, roofLt: 0x7486dc },
    { w: 9, d: 7, h: 4.6, wall: 0xfdeccb, roof: 0x7a4fb8, roofLt: 0xa67ce0 },
    { w: 6, d: 5.6, h: 5.4, wall: 0xd4ecec, roof: 0x3f7f9e, roofLt: 0x68b4cc },
  ];
  const made = looks.map((o, i) => P.house({ ...o, seed: i + 2 }));
  const spots = [
    [54, 39, 0],
    [68, 41, 1],
    [116, 40, 2],
    [131, 40, 3],
    [146, 43, 1],
    [-50, 41, 1],
    [-64, 38, 2],
    [-118, 41, 0],
    [-132, 38, 3],
  ];
  for (const [deg, r, i] of spots) {
    const at = around(deg, r);
    const { w, d, h } = looks[i];
    k.put(made[i], at, { col: P.boxCol(w + 0.4, h + 3, d + 0.4), far: true });
    k.pool(
      at.x + Math.sin(at.ry) * (d / 2 + 1.6),
      k.y(at.x, at.z) + 0.12,
      at.z + Math.cos(at.ry) * (d / 2 + 1.6),
      4,
      0xffb060,
      0.34,
    );
  }
}
/** 줄무늬 천막 가게와 그 앞의 살림살이 */
function market(b, k, T) {
  const cloth = [
    [C.rose, C.cream],
    [0x5f7ae0, 0xf4f0ff],
    [0xf2a63c, 0xfff4d8],
    [0x4fb488, 0xf0fff4],
  ];
  const stalls = [
    [44, 21.5, 0],
    [60, 21.5, 1],
    [122, 21.5, 2],
    [138, 21.5, 3],
  ];
  for (const [deg, r, i] of stalls) {
    const at = around(deg, r);
    k.put(P.stall(...cloth[i]), { ...at, s: 1.35 }, { col: P.boxCol(3.4, 2.2, 2) });
  }
  T.many(
    'crate',
    [
      [21, 122],
      [22.3, 122.6],
      [21.4, 124],
    ],
    { look: 'barrel' },
  );
  T.many(
    'crate',
    [
      [10, 84],
      [11.2, 83.4],
      [10.4, 82.6],
    ],
    { look: 'pumpkin' },
  );
  T.many('pot', [
    [27, 95],
    [28, 96.2],
    [26.6, 97],
    [28.6, 94.4],
  ]);
  T.many(
    'crate',
    [
      [-23.4, 91],
      [-24.6, 91.8],
    ],
    { look: 'gift' },
  );
  // 광장 등불과 하늘을 가로지르는 꼬마전구
  const posts = [30, -30, 160, -160, 90 - 12, -90 + 12, 90 + 14, -90 - 14].map((deg) => around(deg, 26));
  for (const p of posts) k.lamp(p.x, p.z, { h: 4.6 });
  const mast = [35, 145, -145, -35].map((deg) => around(deg, 25));
  for (const p of mast)
    k.put(P.flagPole(9), { x: p.x, z: p.z }, { col: new THREE.CylinderGeometry(0.2, 0.2, 6, 5).translate(0, 3, 0) });
  mast.forEach((p, i) => {
    const q = mast[(i + 1) % 4];
    if (i === 1 || i === 3) return;
    k.put(
      P.garland([p.x, k.y(p.x, p.z) + 8.6, p.z], [q.x, k.y(q.x, q.z) + 8.6, q.z], 1.8, 20),
      { x: 0, y: 0, z: 0 },
      { col: false, glow: 'glow' },
    );
  });
}
function music(b, T) {
  const [x, z] = [-19, 90];
  [0, 2, 4].forEach((n, i) =>
    T.drum({ x: x - 3.4 + i * 3, z: z + (i % 2 ? -1.6 : 0.4), n, color: [0xff6b8a, 0x6f8af0, 0xffb84a][i], coins: 3 }),
  );
  T.bell({ x: x + 7.5, z: z - 4.6, ry: 0.5 });
}

export function town({ b, k, T, ride }) {
  b.zone({ id: 'town', name: '성문 앞 장터', x: HUB.x, z: HUB.z, r: 42, icon: 'home', color: 0xffb0cc });
  fountain(b, k);
  houses(b, k);
  market(b, k, T);
  music(b, T);
  const horses = ride.carousel({
    id: 'carousel',
    label: '달빛 회전목마',
    x: -17,
    z: 119,
    ry: 2.3,
    animals: ['unicorn', 'horse', 'swan'],
    colors: [0x8a74e0, 0xfff0f6],
    trim: C.gold,
    quest: 'ride',
  });
  chaseCam(horses, { dist: 5.6, pitch: 0.06, out: 0.4 });
  T.nest({ x: -31, z: 93, color: 0xe8a8c8 });
  T.baby({ x: 47, z: 82, color: 0xffb03a });
  T.many(
    'critter',
    [
      [12, 96],
      [-8, 92],
    ],
    { kind: 'mouse' },
  );
  T.many('pinwheel', [
    [7, 131],
    [-7, 131],
    [8.5, 78],
    [-8.5, 78],
  ]);
  T.many(
    'bush',
    [
      [34, 88],
      [36.4, 90],
      [-36, 82],
      [-38, 84],
      [-35, 134],
      [33, 137],
    ],
    { flowers: true, berry: C.rose },
  );
  b.npc({
    x: 5.5,
    z: 121,
    name: '토리',
    color: 'pink',
    lines: [
      '어서 와! 여기는 성문 앞 장터야.',
      '다리를 내리려면 북쪽 화로 둘에 불을 붙여야 해!',
      '아기 슬라임을 찾으면 장터 둥지로 데려와 줘. 장터 동쪽에도 하나 숨었대!',
      '그 전에 실컷 놀아도 돼. 왼쪽은 장미 미로, 오른쪽은 기사 훈련장!',
    ],
  });
  b.sign({ x: -6, z: 80, text: '북쪽: 큰 성. 서쪽: 장미 미로와 마구간. 동쪽: 훈련장과 백조 호수!' });
}

/** 시작 전망 언덕: 거대한 장미가 액자처럼 성을 감싼다 */
export function hilltop({ b, k, T }) {
  const big = [
    P.giantRose(8.5, 2.1, { seed: 2, bend: 1.6 }),
    P.giantRose(6.4, 1.6, { seed: 5, bend: -1.2, color: 0xb07cf0, light: 0xe8d0ff }),
  ];
  const small = P.giantRose(4, 1.1, { seed: 8, bend: 0.8, color: C.roseWh, light: 0xffffff });
  const post = new THREE.CylinderGeometry(0.5, 0.6, 5, 7).translate(0, 2.5, 0);
  for (const s of [-1, 1]) {
    k.put(big[0], { x: s * 15.5, z: 141, ry: s > 0 ? 2.6 : -0.3 }, { col: post });
    k.put(big[1], { x: s * 20.5, z: 145.5, ry: s > 0 ? 3 : 0.4 }, { col: post });
    k.put(small, { x: s * 12.6, z: 137, ry: s }, { col: post });
    k.put(P.flowerBed(2.4), { x: s * 11.4, z: 148 }, { col: LP.cyl(2.5, 2.6, 0.45, 12, 0) });
    k.put(P.bench(), { x: s * 7.6, z: 155, ry: Math.PI }, { col: P.boxCol(2.4, 0.7, 0.9) });
    k.lamp(s * 6.2, 136, { h: 4 });
    k.lamp(s * 6.2, 160, { h: 4 });
  }
  T.photoSpot({ x: -11.5, z: 156, ry: 0.35 });
  const candy = T.catchFalling({
    x: 34,
    z: 153,
    title: '사탕비 받기',
    how: '하늘에서 떨어지는 사탕을 받아 보자!',
    items: ['candy', 'star'],
  });
  encore(candy, { rush: (game, toy, dt) => (toy.gap -= dt * 0.8) });
  T.many(
    'critter',
    [
      [22, 160],
      [-24, 158],
    ],
    { kind: 'bunny' },
  );
  T.butterflies({ x: 12, z: 143 });
  T.many(
    'bush',
    [
      [45, 146],
      [46, 141],
      [23, 134],
      [-31, 150],
      [-33, 153],
    ],
    { color: 0x3f9a78, berry: 0xffd04a },
  );
}
