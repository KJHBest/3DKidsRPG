// ⑥ 달빛 무도회장: 하늘이 보이는 둥근 무도회장. 왈츠, 파이프 오르간 건반, 샹들리에 그네
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import * as P from '../parts.js';
import { chaseCam } from '../play/ridecam.js';
import { BALL } from '../layout.js';

const { C } = P;
const Y = BALL.y;
/** 기둥 자리(각도는 남쪽 0). 서쪽 정문과 남쪽 샛문은 비운다 */
const POSTS = [36, 58, 80, 102, 124, 146, 168, 192, 214, 236, 304, 326];

function hall(b, k) {
  const { x, z, r } = BALL;
  const rings = [
    [0, 2.6, 12, 0xffe08a, 0xf6cf74],
    [2.6, 7.4, 16, 0xfff0f8, 0xe8c4dc],
    [7.4, 8, 40, C.gold, 0xe8bf5c],
    [8, 13.4, 24, 0xe0b4d4, 0xf6dcec],
    [13.4, 14, 48, C.gold, 0xe8bf5c],
    [14, r - 3, 32, 0xf4d8ea, 0xe4bcd8],
    [r - 3, r - 1.2, 40, 0xc890c4, 0xb87eb8],
  ];
  k.put(P.roundFloor(rings), { x, y: Y + 0.05, z }, { col: false });
  const col = P.column(8.4, 0.62);
  const at = (deg, rr) => [x + Math.sin((deg * Math.PI) / 180) * rr, z + Math.cos((deg * Math.PI) / 180) * rr];
  const R = r - 2.2;
  for (const d of POSTS) {
    const [cx, cz] = at(d, R);
    k.put(col, { x: cx, y: Y, z: cz, ry: (d * Math.PI) / 180 }, { col: P.boxCol(1.7, 8, 1.7), far: true });
    k.put({ glow: LP.ico(0.55, 1, 0xffe4a0, { top: 0xffffff }) }, { x: cx, y: Y + 9, z: cz }, { glow: 'glow' });
  }
  for (let i = 0; i < POSTS.length - 1; i++) {
    if (POSTS[i + 1] - POSTS[i] > 30) continue;
    const [ax, az] = at(POSTS[i], R);
    const [bx, bz] = at(POSTS[i + 1], R);
    k.put(P.garland([ax, Y + 8, az], [bx, Y + 8, bz], 1.5, 8), { x: 0, y: 0, z: 0 }, { col: false, glow: 'glow' });
  }
  // 정문: 분홍 조개 벽과 장미 두 송이
  for (const s of [-1, 1]) {
    k.put(
      P.giantRose(7.4, 1.9, { seed: 4 + s, bend: s, color: 0xff8fb8, light: 0xffe0ee }),
      { x: x - r + 2, z: z + s * 9.6, y: Y },
      { col: new THREE.CylinderGeometry(0.5, 0.6, 5, 7).translate(0, 2.5, 0), far: true },
    );
    k.put(P.shellWall(4.4), { x: x + s * 13, y: Y, z: z - r - 1.4 }, { col: P.boxCol(8, 4.4, 0.8), far: true });
  }
  k.put(P.organ(), { x, y: Y, z: z - r + 1 }, { col: P.boxCol(15, 9, 3), far: true });
  // 하늘에 매달린 달 샹들리에
  const lamp = b.mesh(P.moonChandelier(5.4), 'glow', false);
  lamp.position.set(x, Y + 13, z);
  b.object(
    lamp,
    (dt, t) => {
      lamp.rotation.y = t * 0.24;
      lamp.position.y = Y + 13 + Math.sin(t * 0.7) * 0.4;
    },
    { cull: 190 },
  );
  k.pool(x, Y + 0.16, z, 15, 0xffd08a, 0.32);
}
function feast(k, T) {
  const { x, z } = BALL;
  for (const [dx, dz, ry, i] of [
    [17.6, 6, 1.35, 1],
    [15, 13.6, 0.85, 2],
  ])
    k.put(P.banquetTable(6.4, i), { x: x + dx, y: Y, z: z + dz, ry }, { col: P.boxCol(6.4, 1.4, 2) });
  for (const [dx, dz, ry] of [
    [19.8, 2.4, 1.6],
    [20, 9, 1.2],
    [12, 17.4, 0.6],
  ])
    k.put(P.chair(0xc8487e), { x: x + dx, y: Y, z: z + dz, ry: ry + Math.PI }, { col: P.boxCol(0.9, 1.6, 0.9) });
  T.many(
    'crate',
    [
      { x: x + 11, y: Y, z: z + 19 },
      { x: x + 9.6, y: Y, z: z + 20 },
      { x: x + 21, y: Y, z: z - 3 },
    ],
    { look: 'gift' },
  );
}

export function ballroom({ b, k, T, X, ride }) {
  const { x, z, r } = BALL;
  b.zone({ id: 'ball', name: '달빛 무도회장', x, z, r: 36, icon: 'music', color: 0xffb3d6 });
  hall(b, k);
  feast(k, T);
  X.waltz({ x, y: Y, z: z + 13, depth: 13, quest: 'ball' });
  T.pianoTiles({ x, y: Y, z: z - r + 6, song: 'bell', quest: 'ball', title: '오르간 연주', mark: { icon: 'music', label: '달빛 오르간' } });
  T.photoSpot({ x: x - 16, y: Y, z: z + 13, ry: -0.9, friends: [0xff9ac0, 0xffd86a, 0x9fd0ff] });
  const lights = ride.swingRide({
    id: 'chandelier',
    label: '샹들리에 그네',
    x: 77,
    z: -84,
    colors: [0xd87ab8, 0xfff0f6],
    trim: C.goldLt,
    chairs: [0xff9ac0, 0xffd86a, 0x9fb8ff],
    quest: 'ride',
  });
  chaseCam(lights, { dist: 7, pitch: 0.02, out: 0.5 });
  T.many(
    'butterflies',
    [
      [84, -34],
      [136, -82],
    ],
    { colors: [0xffc0e0, 0xffe6a0, 0xd0c0ff] },
  );
  T.many(
    'bush',
    [
      [72, -34],
      [74.4, -32],
      [76, -35],
      [138, -30],
      [141, -33],
      [139, -36],
    ],
    { color: 0xa04a8c, top: 0xf0a0cc, berry: 0xfff0b0 },
  );
  T.many(
    'critter',
    [
      [90, -28],
      [128, -26],
    ],
    { kind: 'bunny', color: 0xffe0f0 },
  );
  T.many(
    'lantern',
    [
      [77, -45],
      [77, -60],
    ],
    { any: true, coins: 2, glow: 0xffb0d0 },
  );
  for (const s of [-1, 1]) k.lamp(75, z + s * 5, { h: 4.4 });
  k.put(P.topiarySlime(1.6), { x: 72, z: -70, ry: -1 }, { col: P.boxCol(4, 5, 4) });
  b.checkpoint({ x: 70, z: -51, yaw: -Math.PI / 2, name: '무도회장' });
  b.npc({
    x: x - 20,
    y: Y,
    z: z + 6,
    ry: -1.2,
    name: '공주 라라',
    color: 'pink',
    lines: [
      '달빛 무도회에 온 걸 환영해!',
      '달빛 동그라미를 따라다니면 저절로 춤이 돼.',
      '오르간 건반도 밟아 봐. 반짝이는 순서대로!',
    ],
  });
  b.enemy({ x: 118, z: -20, range: 5, axis: 'x', color: 0xc8487e });
  b.coinRing(x, Y + 1, z, 5, 10);
  b.heart(140, null, -58);
  b.chest({ x: 144, z: -40, coins: 8 });
}
