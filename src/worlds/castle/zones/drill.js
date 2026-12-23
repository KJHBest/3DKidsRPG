// ③ 기사 훈련장: 빙글 허수아비, 과녁, 장애물 길과 망루
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import * as P from '../parts.js';
import { encore } from '../play/encore.js';
import { DRILL } from '../layout.js';

const { C } = P;
const Y = DRILL.y;
/** 마지막 10초: 과녁은 하나 더 서고 두더지는 더 빨리 나온다 */
const rush = (game, toy, dt) => {
  if (toy.moles) toy.gap -= dt * 0.8;
  else if (toy.spots.filter((s) => s.up).length < 4) toy._raise();
};

/** 천막 야영지 */
function camp(k) {
  const tents = [
    [P.pavilion(3.8, 7, 0xc8487e, 0xfff0e2), 84, 136, 2.4],
    [P.pavilion(3, 5.6, 0x4a5fc8, 0xf0f2ff), 91, 142, 2.8],
    [P.pavilion(3, 5.6, 0xe09a3a, 0xfff6de), 78, 128, 1.9],
  ];
  for (const [geo, x, z, ry] of tents)
    k.put(geo, { x, z, ry }, { col: new THREE.CylinderGeometry(3, 3.4, 4, 10).translate(0, 2, 0), far: true });
  k.many(
    P.weaponRack(),
    [
      [88.6, 134.4, 2.4, 1.2],
      [96, 143, 3.1, 1.2],
    ],
    { col: P.boxCol(2.4, 1.4, 0.7) },
  );
  k.flag(80.6, 141, { h: 9, color: 0xffd04a, len: 4, far: true });
}
/** 경기장을 두른 낮은 울타리(드나드는 틈을 넉넉히)와 깃발 */
function ring(k) {
  const f = P.fence(9.6, 1.3, 0xe8d8ee);
  const { x, z } = DRILL;
  for (let i = -3; i <= 3; i++) {
    if (Math.abs(i) !== 1) k.put(f, { x: x + i * 9.6, z: z + 33.4 }, { col: P.boxCol(9.6, 1.4, 0.3) });
    if (i !== 0 && i !== 1)
      k.put(f, { x: x + 33.4, z: z + i * 9.6, ry: Math.PI / 2 }, { col: P.boxCol(9.6, 1.4, 0.3) });
    if (i > 0) k.put(f, { x: x - 33.4, z: z + i * 9.6, ry: Math.PI / 2 }, { col: P.boxCol(9.6, 1.4, 0.3) });
  }
  const colors = [0xf0568a, 0x6f8af0, 0xffc04a];
  [
    [-33, 33],
    [33, 33],
    [33, -30],
    [-33, -31],
    [0, 33.6],
    [33.6, 10],
  ].forEach(([dx, dz], i) => k.flag(x + dx, z + dz, { h: 7, color: colors[i % 3], len: 3.4 }));
}
/** 장애물 길: 통나무 → 움직이는 판 → 회전판 → 망루 */
function course(b, k, T) {
  const log = (r, h) =>
    LP.merge([
      LP.cyl(r, r * 1.06, h, 10, 0xa9756a, { jitter: 0.08 }),
      LP.cyl(r * 0.86, r * 0.86, 0.06, 10, 0xf4d8b8).translate(0, h, 0),
    ]);
  [
    [130, 142, 1],
    [133.6, 137, 1.7],
    [130.4, 132, 2.4],
  ].forEach(([x, z, h]) => k.put(log(1.7, h), { x, z }));
  const plank = LP.merge([
    LP.bevelBox(4, 0.4, 3.4, 0.08, 0x8f9af0).translate(0, -0.4, 0),
    LP.box(4.1, 0.16, 0.3, C.gold).translate(0, -0.3, 1.6),
    LP.box(4.1, 0.16, 0.3, C.gold).translate(0, -0.3, -1.6),
  ]);
  b.movingPlatform({
    path: [
      [132, Y + 3, 126.6],
      [132, Y + 4.4, 118],
    ],
    geo: plank,
    speed: 2.4,
    wait: 2.2,
  });
  const base = LP.cyl(1.4, 2, 4.4, 10, 0x9a6a5a, { jitter: 0.08 });
  k.put(base, { x: 132, z: 111.6 });
  T.spinner({ x: 132, z: 111.6, y: Y + 4.4, r: 2.2 });
  const top = 7;
  const tower = P.lookout(top, 3.2);
  const legs = [LP.box(5.6, 0.4, 5.6, 0).translate(0, top - 0.4, 0)];
  for (const [sx, sz] of [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ])
    legs.push(LP.box(0.5, top + 3, 0.5, 0).translate(sx * 2.26, 0, sz * 2.26));
  k.put(tower, { x: 132, z: 103.4 }, { col: LP.merge(legs), far: true });
  b.chest({ x: 131, z: 102.2, y: Y + top, coins: 8 });
  b.coinArc([132, Y + 6, 110], [132, Y + 8, 105], 4, 1.4);
}

export function drill({ b, k, T, X, ride }) {
  b.zone({ id: 'drill', name: '기사 훈련장', x: DRILL.x, z: DRILL.z, r: 44, icon: 'target', color: 0xffb46a });
  camp(k);
  ring(k);
  course(b, k, T);
  // 허수아비 셋 가운데 아무거나 하나만 해내면 된다
  let proud = false;
  const jumped = () => {
    if (!proud) b.level.progress('knight');
    proud = true;
  };
  [
    [104, 128, 0],
    [115, 134, 1.4],
    [119, 122, 2.6],
  ].forEach(([x, z, a]) => X.quintain({ x, z, a, onDone: jumped }));
  encore(T.targets({ x: 88, z: 112, title: '기사 과녁', move: 1.4, quest: 'knight' }), { rush });
  ride.seesaw({
    id: 'catapult',
    label: '투석 시소',
    x: 114,
    z: 101,
    to: [132, Y + 7, 104.6],
    coins: 3,
    quest: 'knight',
  });
  encore(T.whack({ x: 106, z: 114, title: '두더지 기사', moleColor: 0x8a94e0, quest: 'knight' }), { rush });
  b.checkpoint({ x: 72, z: 111, yaw: -Math.PI / 2, name: '훈련장 앞' });
  b.npc({
    x: 77,
    z: 105,
    ry: -Math.PI / 2,
    name: '대장 투구리',
    color: 'blue',
    outfit: null,
    lines: [
      '차렷! 꼬마 기사 훈련을 시작한다!',
      '허수아비 방패를 콩 치면 솜주머니가 돌아와. 폴짝 뛰어넘어!',
      '훈련 네 가지를 다 하면 진짜 기사야!',
    ],
  }).isCaptain = true;
  T.many(
    'crate',
    [
      [98, 141],
      [99.4, 141.4],
      [98.6, 142.8],
      [122, 144],
      [123.3, 144.6],
    ],
    { look: 'crate' },
  );
  T.crate({ x: 98.7, z: 141.6, y: Y + 1.08, look: 'crate' });
  T.many(
    'critter',
    [
      [84, 92],
      [124, 92],
    ],
    { kind: 'squirrel' },
  );
  T.drum({ x: 94, z: 137, n: 1, color: 0x6f8af0 });
  b.enemy({ x: 100, z: 90, range: 5, axis: 'x', color: 0x8a74e0 });
  b.enemy({ x: 124, z: 128, range: 4, axis: 'z', color: 0xc8487e });
  b.elementCoin('fire', 96, null, 122);
  T.many(
    'torch',
    [
      [80, 101],
      [80, 121],
      [116, 146],
      [138, 126],
    ],
    { coins: 2 },
  );
}
