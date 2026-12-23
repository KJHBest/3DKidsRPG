// ⑧ 대포 성벽: 대포에 올라 심술 구름을 쏘고, 포탄 볼링을 하고, 별똥별 대포로 언덕까지 날아간다
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import * as P from '../parts.js';
import { encore, kindBowling } from '../play/encore.js';
import { HILL, RAMP } from '../layout.js';

const Y = RAMP.y;

function walls(k) {
  const wall = P.brickWall(12, 3.4, 2, { bw: 2.2, bh: 1.1, seed: 3 });
  const teeth = P.merlons(12, { step: 2.4, d: 1 });
  // 구름바다 쪽 성벽. 대포 앞은 낮게 튼다
  for (const [x, z, ry] of [
    [-117, -172, 0],
    [-83, -172, 0],
    [-125, -164, 1.57],
    [-125, -151, 1.57],
  ]) {
    k.put(wall, { x, y: Y - 1, z, ry }, { col: P.boxCol(12, 3.4, 2), far: true });
    k.put(teeth, { x, y: Y + 2.4, z, ry }, { col: false, far: true });
  }
  k.put(P.balustrade(20), { x: -100, y: Y, z: -173 }, { col: P.boxCol(20, 1.3, 0.8), far: true });
  for (const s of [-1, 1])
    k.flag(-100 + s * 11, -171, { h: 9, y: Y, color: s < 0 ? 0xf0568a : 0x6f8af0, len: 4.4, far: true });
}
const CARPET = { x: -100, z0: -137, z1: -158.4, w: 5 };
/** 성벽 바닥 전체를 덮는 격자무늬와 별 타일, 대포 발판까지 곧게 이어진 붉은 융단 */
function floor(k) {
  const w = 46;
  const d = 40;
  const n = 14; // 융단 너비가 격자 두 칸과 맞아떨어진다
  const size = w / n;
  const stars = [];
  k.put(
    P.tileFloor(w, d, size, (i, j, r) => {
      const x = -w / 2 + (i + 0.5) * size;
      const z = -152 - d / 2 + (j + 0.5) * (d / Math.round(d / size));
      if (Math.abs(x) < CARPET.w / 2 && z > CARPET.z1 + 1 && z < CARPET.z0 - 1) return null;
      const dark = (i + j) % 2;
      if (dark && i % 4 === 1 && j % 4 === 2) stars.push([x, z]);
      return dark ? (r() < 0.5 ? 0x8791cc : 0x8f99d4) : r() < 0.5 ? 0xd3d8f4 : 0xc9cfee;
    }, 9, 0.04),
    { x: -100, y: Y + 0.05, z: -152 },
    { col: false },
  );
  k.put(LP.merge(stars.map(([x, z]) => P.flatStar(1.15, 0xffe9a0).translate(x, 0, z + 152))), { x: -100, y: Y + 0.08, z: -152 }, { col: false });
  const len = CARPET.z0 - CARPET.z1;
  const rug = [LP.box(CARPET.w, 0.06, len, 0xd0487e, { jitter: 0.02 }), LP.box(CARPET.w * 0.66, 0.07, len - 1, 0xe06a98, { jitter: 0.02 })];
  for (const s of [-1, 1]) {
    rug.push(LP.box(0.4, 0.09, len, P.C.gold, { jitter: 0.03 }).translate(s * (CARPET.w / 2 - 0.2), 0, 0));
    // 앞쪽 끝의 금술
    for (let i = 0; i < 9 && s > 0; i++)
      rug.push(LP.box(0.26, 0.05, 0.9, i % 2 ? P.C.gold : P.C.goldLt).translate((i / 8 - 0.5) * (CARPET.w - 0.4), 0, len / 2 + 0.4));
  }
  for (let i = 0; i < 4; i++) rug.push(P.flatStar(1, 0xffe39a).translate(0, 0.05, (i - 1.5) * 5));
  k.put(LP.merge(rug), { x: CARPET.x, y: Y + 0.07, z: (CARPET.z0 + CARPET.z1) / 2 }, { col: false });
}

/** 투구 모양 큰 분수: 볏에서 물이 솟는다 */
function helmet(b, k, x, z) {
  const metal = (g) => LP.paint(g, 0x9aa4dc, { top: 0xe6eaff, topMix: 0.7, jitter: 0.04 });
  const parts = [
    P.fountainBase(3.4),
    LP.cyl(1.5, 1.8, 0.9, 12, P.C.stoneLt).translate(0, 0.5, 0),
    metal(new THREE.SphereGeometry(1.75, 12, 7, 0, 6.283, 0, 1.75)).translate(0, 2.4, 0),
    LP.torus(1.78, 0.2, 5, 18, P.C.gold).rotateX(Math.PI / 2).translate(0, 2.1, 0),
    LP.box(2.5, 0.42, 0.7, 0x2f2c66).translate(0, 2.44, 1.3),
    LP.box(0.36, 1.7, 0.5, P.C.gold).translate(0, 1.95, 1.56),
    ...[-1, 1].flatMap((s) => [
      LP.ico(0.26, 1, 0xffffff).translate(s * 0.62, 2.66, 1.62),
      LP.ico(0.13, 0, 0x241c4a).translate(s * 0.6, 2.64, 1.84),
    ]),
  ];
  for (let i = 0; i < 6; i++) {
    const a = -0.75 + i * 0.42;
    parts.push(LP.ico(0.62 - Math.abs(i - 2) * 0.05, 1, P.C.rose, { top: P.C.roseLt, seed: i }).translate(0, 2.4 + Math.cos(a) * 2.05, -Math.sin(a) * 2.05));
  }
  k.put(LP.merge(parts), { x, y: Y, z, ry: 0.35 }, { col: LP.merge([P.fountainBase(3.4, true), LP.cyl(1.7, 1.8, 4.2, 10, 0)]), far: true });
  const at = new THREE.Vector3(x, Y + 0.42, z);
  const pool = b.mesh(LP.cyl(3.1, 3.1, 0.1, 18, 0x7fd0ff), 'glass', false);
  pool.position.copy(at);
  b.object(pool, null, { cull: 110 });
  b.animate((dt, t, g) => {
    if (g.player.pos.distanceToSquared(at) > 3600 || Math.random() > dt * 30) return;
    g.particles.burst({ pos: { x, y: Y + 4.7, z }, colors: [0xbfeaff, 0xffffff], count: 4, speed: 3.6, up: 1.2, size: 0.16, gravity: -13, life: 1.1 });
  });
}

/** 포탄 더미로 만든 꼬불길과 통통 화약통 */
function yard(b, k, T, X) {
  const pile = P.cannonballs();
  const rows = [
    [-141, [-104.6, -108]],
    [-145.4, [-109.4, -112.8]],
    [-149.8, [-104.6, -108]],
  ];
  for (const [z, xs] of rows)
    xs.forEach((x, i) => k.put(pile, { x, z, y: Y, ry: i * 1.7 + z, s: 1.35 }, { col: P.boxCol(2.5, 1.8, 2.3) }));
  b.coinLine([-111.6, Y + 1, -141.4], [-114, Y + 1, -143.4], 3);
  b.coinLine([-106, Y + 1, -145], [-104.4, Y + 1, -147.4], 3);
  for (const [x, z] of [
    [-94.4, -152.6],
    [-91, -155.6],
    [-94.2, -139.4],
  ])
    X.keg({ x, y: Y, z });
  [0, 2, 4].forEach((n, i) => T.drum({ x: -119.5 + i * 3.1, y: Y, z: -154.4 - i * 1.7, n, color: [0xc8487e, 0x5a6ad0, 0xe0a030][i] }));
  helmet(b, k, -88.6, -146.6);
}

/** 무너진 아치와 막사 */
function camp(k) {
  k.put(P.ruinArch(6, 9), { x: -76, z: -146, ry: 1.3 }, { far: true });
  k.put(P.ruinArch(5, 6.6), { x: -121, z: -132, ry: 0.5 }, { far: true });
  k.put(
    P.pavilion(3.4, 6.4, 0x4a5fc8, 0xfff0e2),
    { x: -118, z: -142, ry: 0.9 },
    { col: new THREE.CylinderGeometry(2.8, 3.2, 4, 10).translate(0, 2, 0), far: true },
  );
  k.many(
    P.cannonballs(),
    [
      [-91, -168, 0.3, 1.2],
      [-109, -168, 1.4, 1.2],
      [-114.6, -135.4, 0.8, 1.4],
    ],
    { col: P.boxCol(2.4, 1.8, 2.2) },
  );
  k.many(P.weaponRack(), [[-122.4, -147, 1.2, 1.3]], { col: P.boxCol(2.4, 1.4, 0.7) });
  for (const [x, z] of [
    [-86, -164],
    [-111, -163.4],
    [-82.6, -139],
    [-117, -149],
  ])
    k.lamp(x, z, { h: 4 });
}

export function rampart({ b, k, T, X, ride }) {
  b.zone({ id: 'rampart', name: '대포 성벽', x: RAMP.x, z: RAMP.z, r: 36, icon: 'target', color: 0x9fb0ff });
  walls(k);
  floor(k);
  camp(k);
  yard(b, k, T, X);
  // 시간이 다 될 때까지 쏘고, 마지막 10초에는 두 배로 빨리 장전된다
  encore(X.cloudCannon({ x: -100, y: Y, z: -160, quest: 'cannon' }), { rush: (game, toy, dt) => (toy.cool2 -= dt) });
  const lane = T.bowling({
    x: -90,
    z: -132,
    ry: Math.PI / 2 + 0.2,
    n: 10,
    len: 15,
    title: '포탄 볼링',
    how: '포탄을 콩 쳐서 병정들을 쓰러뜨리자!',
    coins: 15,
  });
  kindBowling(lane);
  ride.cannon({
    id: 'starcannon',
    label: '별똥별 대포',
    x: -82,
    z: -156,
    to: [HILL.x - 27, HILL.z + 12],
    apex: 22,
    coins: 10,
    quest: 'ride',
  });
  T.many(
    'crate',
    [
      [-122, -152],
      [-121, -153.4],
      [-120.6, -151],
    ],
    { look: 'barrel' },
  );
  T.many(
    'torch',
    [
      [-88, -138],
      [-108, -132],
    ],
    { any: true, coins: 2 },
  );
  b.npc({
    x: -95,
    z: -143.4,
    ry: 0.3,
    name: '포병 뻥이',
    color: 'red',
    lines: [
      '저기 심술 구름들 보이지? 대포에 올라타 봐!',
      '구름을 겨누고 있으면 저절로 뻥! 하고 나가.',
      '맞은 구름은 하얗고 착한 구름이 돼!',
    ],
  });
  b.enemy({ x: -72, z: -136, range: 4, axis: 'x', color: 0x5a62b8 });
  b.enemy({ x: -106, z: -121, range: 5, axis: 'x', color: 0x5a62b8 });
  b.chest({ x: -121, z: -168, coins: 10, ry: 0.8 });
  b.heart(-60, null, -132);
}
