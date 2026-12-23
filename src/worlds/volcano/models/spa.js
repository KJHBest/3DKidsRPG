// 온천 소품: 목욕탕, 파라솔 자리, 디딤돌
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { C } from '../palette.js';
import { beam, lathe } from './base.js';
import { parasol } from './shore.js';

const { place, merge, box, cyl, bevelBox, ico } = LP;

/** 동그란 지붕의 목욕탕. 문은 +Z */
export function bathhouse() {
  const body = [
    cyl(5, 5.3, 0.6, 12, 0xe8d6c8),
    cyl(4.2, 4.4, 3.4, 12, 0xf6ead8, { jitter: 0.04 }).translate(0, 0.6, 0),
    lathe(
      [
        [5.2, 3.8],
        [4.8, 4.5],
        [3.3, 5.8],
        [1.2, 6.6],
        [0.01, 6.8],
      ],
      12,
      0x2fa9a8,
      { top: 0x7fe6da, jitter: 0.06 },
    ),
    lathe(
      [
        [1.7, 6.3],
        [1.7, 7.4],
        [2.2, 7.5],
        [1.2, 8.5],
        [0.01, 8.8],
      ],
      10,
      0x35c4c4,
      { top: 0xb8f6ec },
    ),
    place(ico(0.4, 1, C.brass), { y: 9 }),
  ];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.39;
    body.push(place(cyl(0.28, 0.34, 3.6, 7, 0xff9a86), { x: Math.sin(a) * 4.75, y: 0.4, z: Math.cos(a) * 4.75 }));
  }
  // 문과 천
  body.push(place(bevelBox(2.6, 3, 0.5, 0.1, C.wood), { y: 0.5, z: 4.1 }));
  for (let i = -1; i <= 1; i++)
    body.push(place(box(0.72, 1.3, 0.1, i ? 0x4a86d8 : 0x35c4c4), { x: i * 0.78, y: 2, z: 4.42 }));
  const glow = [place(box(1.9, 2, 0.1, 0xffd894), { y: 0.7, z: 4.34 })];
  for (const s of [-1, 1]) {
    const a = s * 0.95;
    const g = cyl(0.55, 0.55, 0.2, 10, 0xffe0a0).rotateX(Math.PI / 2);
    glow.push(place(g, { x: Math.sin(a) * 4.3, y: 2.6, z: Math.cos(a) * 4.3, ry: a }));
  }
  return { body: merge(body), glow: merge(glow) };
}

/** 파라솔 하나와 누울 자리 둘 */
export function parasolSet() {
  const parts = [parasol(0x35c4c4, C.cream)];
  for (const s of [-1, 1]) {
    const bed = merge([
      bevelBox(0.95, 0.2, 2.2, 0.06, s > 0 ? C.coral : 0xffd23c).translate(0, 0.35, 0),
      place(bevelBox(0.95, 0.18, 0.9, 0.05, s > 0 ? C.coral : 0xffd23c), { y: 0.5, z: -1.2, rx: 0.8 }),
      beam([-0.4, 0, 0.8], [-0.4, 0.4, 0.8], 0.06, C.wood),
      beam([0.4, 0, 0.8], [0.4, 0.4, 0.8], 0.06, C.wood),
      beam([0, 0, -0.8], [0, 0.4, -0.8], 0.06, C.wood),
    ]);
    parts.push(place(bed, { x: s * 1.1, z: 0.3 }));
  }
  return merge(parts);
}

/** 물 위로 나온 넓적한 디딤돌(윗면 약 1.75m) */
export const steppingStone = () => {
  const g = new THREE.CylinderGeometry(1.3, 1.7, 1.75, 9).translate(0, 0.875, 0);
  return LP.paint(g, 0xd8c0b8, { up: 0xfff0dc, jitter: 0.07 });
};
