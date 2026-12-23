// 광산의 큰 소품: 갱도 입구, 별을 받치는 수정 기둥
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { C } from '../palette.js';
import { beam } from './base.js';
import { mintCrystal } from './nature.js';

const { place, merge, cyl, bevelBox, paint } = LP;

/** 나무 버팀목을 두른 갱도 입구(정면 +Z). 안쪽은 보랏빛으로 빛난다 */
export function mineGate() {
  const body = [];
  for (const s of [-1, 1])
    body.push(
      place(bevelBox(0.8, 5.2, 0.9, 0.12, C.wood, { jitter: 0.1 }), { x: s * 2.7 }),
      beam([s * 2.6, 3.4, 0.2], [s * 1.2, 5, 0.2], 0.2, C.woodDark),
      place(LP.rock(2, 0x5a4aa0, { seed: 4 + s }), { x: s * 4.3, z: -0.4 }),
    );
  body.push(place(bevelBox(7, 0.9, 1.1, 0.14, C.wood, { jitter: 0.1 }), { y: 4.8 }));
  body.push(place(bevelBox(3.6, 1, 0.24, 0.08, C.brass), { y: 5.7, z: 0.3 }));
  body.push(place(LP.rock(2.6, 0x6a5ab0, { seed: 9 }), { y: 5, z: -1.6, sx: 1.7 }));
  const hole = paint(new THREE.CircleGeometry(2.5, 12).scale(1, 1.05, 1).translate(0, 2.4, -0.1), 0x2c1f5c);
  body.push(hole);
  const glow = [
    place(mintCrystal({ h: 2, n: 5, seed: 5, color: C.violet, top: C.violetTop, dark: C.violetDark }), {
      x: -1.2,
      z: 0.1,
    }),
    place(mintCrystal({ h: 1.4, n: 4, seed: 7 }), { x: 1.4, z: 0.1 }),
    place(LP.box(2.6, 0.24, 0.1, 0xfff0c0), { y: 6.05, z: 0.45 }),
  ];
  return { body: merge(body), glow: merge(glow) };
}

/** 위가 평평한 굵은 수정 기둥. 윗면 y=h */
export function crystalPillar(h) {
  const parts = [
    cyl(2.1, 1.7, h - 0.3, 6, 0x7a58d0, { top: 0xc9a0ff, jitter: 0.08 }),
    cyl(1.9, 2.1, 0.3, 6, 0xf0dcff).translate(0, h - 0.3, 0),
  ];
  for (let i = 0; i < 5; i++) {
    const a = i * 1.3;
    const k = h * (0.3 + (i % 3) * 0.16);
    const spike = merge([
      cyl(0.6, 0.75, k, 6, 0x8f6ae0, { top: 0xd0b0ff }),
      place(LP.cone(0.6, 0.9, 6, 0xead0ff), { y: k }),
    ]);
    parts.push(
      place(spike, { x: Math.cos(a) * 1.9, z: Math.sin(a) * 1.9, rz: -Math.cos(a) * 0.22, rx: Math.sin(a) * 0.22 }),
    );
  }
  return merge(parts);
}
