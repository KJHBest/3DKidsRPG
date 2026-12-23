// 타고 다니는 것: 조랑말, 백조 배, 호박 마차
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { C } from './masonry.js';
import { swanBoat } from './sky.js';

const { box, cyl, cone, ico, place, merge, bevelBox } = LP;
const egg = (x, y, z, c, top) =>
  LP.paint(new THREE.IcosahedronGeometry(1, Math.max(x, y, z) > 0.7 ? 2 : 1).scale(x, y, z), c, {
    top: top ?? c,
    topMix: 0.6,
    jitter: 0.02,
  });
/** a에서 b까지 굵기가 변하는 막대 */
function limb(a, b, r0, r1, c) {
  const A = new THREE.Vector3(...a);
  const d = new THREE.Vector3(...b).sub(A);
  const g = LP.cyl(r1, r0, d.length(), 7, c, { jitter: 0.02 });
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  return g.translate(A.x, A.y, A.z);
}

function ponyBody(coat, light, mane, cloth) {
  const parts = [
    egg(0.6, 0.56, 1, coat, light).translate(0, 1.32, 0),
    limb([0, 1.45, 0.6], [0, 2.2, 1.05], 0.42, 0.27, coat),
    place(egg(0.31, 0.33, 0.52, coat, light), { y: 2.32, z: 1.28, rx: 0.35 }),
    egg(0.24, 0.2, 0.22, light).translate(0, 2.12, 1.66),
    egg(0.6, 0.16, 0.5, cloth).translate(0, 1.84, -0.1),
    egg(0.42, 0.13, 0.36, C.goldLt).translate(0, 1.95, -0.1),
  ];
  for (const s of [-1, 1]) {
    parts.push(egg(0.09, 0.13, 0.05, 0x2f2440).translate(s * 0.27, 2.42, 1.5));
    parts.push(ico(0.035, 0, 0xffffff).translate(s * 0.29, 2.47, 1.55));
    parts.push(place(cone(0.1, 0.32, 4, coat), { x: s * 0.16, y: 2.56, z: 1.08, rz: -s * 0.2 }));
    parts.push(place(bevelBox(0.08, 0.7, 0.9, 0.03, cloth), { x: s * 0.6, y: 1.14, z: -0.1, rz: s * 0.08 }));
    parts.push(box(0.1, 0.1, 0.94, C.gold).translate(s * 0.64, 1.14, -0.1));
    parts.push(limb([s * 0.24, 2.1, 1.5], [s * 0.3, 1.95, 0.25], 0.03, 0.03, C.gold));
  }
  for (let i = 0; i < 6; i++)
    parts.push(
      place(egg(0.14, 0.24, 0.24, i % 2 ? mane[0] : mane[1]), { y: 2.62 - i * 0.2, z: 0.94 - i * 0.11, rx: 0.5 }),
    );
  parts.push(place(egg(0.16, 0.2, 0.26, mane[0]), { y: 2.66, z: 1.22 }));
  for (let i = 0; i < 4; i++)
    parts.push(
      egg(0.17 + i * 0.025, 0.24, 0.2, i % 2 ? mane[1] : mane[0]).translate(0, 1.55 - i * 0.26, -1.02 - i * 0.12),
    );
  return merge(parts);
}
function ponyLeg(coat, hoof) {
  return merge([
    limb([0, 0.12, 0], [0, -0.5, 0.03], 0.22, 0.14, coat),
    limb([0, -0.48, 0.03], [0, -0.92, 0], 0.14, 0.12, coat),
    cyl(0.14, 0.18, 0.18, 8, hoof).translate(0, -1.06, 0.02),
  ]);
}
const LEGS = [
  { at: [0.36, 1.06, 0.6], ph: 0, amp: 1 },
  { at: [-0.36, 1.06, 0.6], ph: Math.PI, amp: 1 },
  { at: [0.36, 1.06, -0.62], ph: Math.PI, amp: 1 },
  { at: [-0.36, 1.06, -0.62], ph: 0, amp: 1 },
];
const COATS = [
  [0xfff0e2, 0xffffff, [0xff9fc8, 0xffd0e4], 0xc8487e],
  [0xc98a68, 0xf0c8a0, [0xfff0d8, 0xffe0a8], 0x4a6ad0],
  [0x8a8ed8, 0xc4c8ff, [0x5a4ab0, 0x9a7ce8], 0xf0a840],
];
/** 다리가 달리는 조랑말 탈것 */
export function pony(i = 0) {
  const [coat, light, mane, cloth] = COATS[i % COATS.length];
  return {
    body: ponyBody(coat, light, mane, cloth),
    legs: { geo: ponyLeg(coat, C.gold), at: LEGS },
    seatY: 1.86,
    h: 3.8,
    tune: { speed: 15, accel: 18, turn: 4.4, jump: 11.5 },
    sound: 'hoof',
    bob: 0.12,
    grip: 9,
    label: '조랑말',
  };
}
/** 서 있는(또는 달리는 자세의) 조랑말 장식 */
export function stillPony(i = 0, run = 0) {
  const [coat, light, mane, cloth] = COATS[i % COATS.length];
  const legs = LEGS.map(({ at, ph }) =>
    place(ponyLeg(coat, C.gold), { x: at[0], y: at[1], z: at[2], rx: Math.cos(ph) * run }),
  );
  return merge([ponyBody(coat, light, mane, cloth), ...legs]);
}
export function swan() {
  return {
    body: swanBoat().scale(1.15, 1.15, 1.15),
    seatY: 1.15,
    h: 3.4,
    tune: { speed: 13, accel: 12, turn: 3.2, jump: 7 },
    floats: ['water'],
    water: true,
    sound: 'squeak',
    grip: 2.4,
    dust: [0xffffff, 0xaeeaff],
    label: '백조 배',
  };
}
/** 조랑말 둘이 끄는 호박 마차(기찻길 칸 모양) */
export function pumpkinCoach() {
  const parts = [];
  const orange = 0xff9a3c;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 6.283;
    if (i === 0 || i === 5) continue;
    parts.push(
      place(egg(0.52, 1.35, 0.42, orange, 0xffd08a), {
        x: Math.sin(a) * 1.12,
        y: 1.95,
        z: Math.cos(a) * 1.12 - 0.9,
        ry: a,
      }),
    );
  }
  parts.push(egg(1.3, 0.3, 1.3, 0xe07a2c).translate(0, 0.95, -0.9));
  parts.push(limb([0, 3.1, -0.9], [0.3, 3.8, -1.1], 0.2, 0.1, 0x4fa86a));
  parts.push(ico(0.26, 1, C.goldLt).translate(0.32, 3.9, -1.1));
  for (const [x, z, r] of [
    [1.15, 0.2, 0.55],
    [-1.15, 0.2, 0.55],
    [1.25, -2, 0.78],
    [-1.25, -2, 0.78],
  ]) {
    parts.push(
      LP.torus(r, 0.09, 5, 14, C.gold)
        .rotateY(Math.PI / 2)
        .translate(x, r, z),
    );
    for (let k = 0; k < 3; k++)
      parts.push(
        box(0.08, r * 1.9, 0.08, C.gold)
          .translate(0, -r * 0.95, 0)
          .rotateX((k * Math.PI) / 3)
          .translate(x, r, z),
      );
  }
  parts.push(box(2, 0.16, 0.16, C.gold).translate(0, 0.6, 0.2), box(2.2, 0.16, 0.16, C.gold).translate(0, 0.8, -2));
  parts.push(limb([0, 0.8, 0.3], [0, 1, 4], 0.08, 0.06, C.gold));
  for (const [i, x] of [
    [0, -0.75],
    [2, 0.75],
  ])
    parts.push(stillPony(i, 0.45).scale(0.85, 0.85, 0.85).translate(x, 0.06, 3.2));
  return { lead: merge(parts), cars: 1, gap: 5, seat: [0, 1.65, -0.8] };
}
