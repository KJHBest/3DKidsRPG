// 큰 뼈, 모래 고래, 물고기
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { C, at, limb, mirror } from './geo.js';

/** 모래에 반쯤 묻힌 거대 고래 뼈: 길 위를 넘는 갈비뼈 아치 */
export function ribs({ n = 5, w = 7, h = 7, gap = 3.2 } = {}) {
  const p = [
    limb(
      [
        [0, h * 0.98, 1.5],
        [0, h * 1.02, -gap * n * 0.5],
        [0, h * 0.7, -gap * n - 1],
      ],
      0.55,
      0.35,
      C.cream,
      { n: 14 },
    ),
  ];
  for (let i = 0; i < n; i++) {
    const k = 1 - Math.abs(i / (n - 1) - 0.35) * 0.42;
    for (const s of [-1, 1])
      p.push(
        limb(
          [
            [0, h, -i * gap],
            [s * w * 0.75 * k, h * 0.92, -i * gap],
            [s * w * k, h * 0.45, -i * gap + 0.5],
            [s * w * 0.86 * k, -1, -i * gap + 1],
          ],
          0.5,
          0.24,
          i % 2 ? 0xfff2d6 : 0xf5dfb6,
          { n: 9, bulge: 0.2 },
        ),
      );
    p.push(LP.ico(0.8, 0, C.cream).translate(0, h, -i * gap));
  }
  return LP.merge(p);
}
/** 슬라임 고래(먼 사구 사이를 헤엄친다) */
export function sandWhale() {
  const p = [
    LP.paint(LP.roughen(new THREE.IcosahedronGeometry(4, 2).scale(1, 0.72, 1.7), 0.1, 2), 0x5f9fb8, {
      top: C.tealHi,
      jitter: 0.05,
    }),
    LP.paint(new THREE.IcosahedronGeometry(3.6, 2).scale(0.95, 0.5, 1.6).translate(0, -0.95, 0.3), C.cream),
  ];
  for (const s of [-1, 1])
    p.push(
      LP.ico(0.45, 1, 0x3a2340).translate(s * 3.1, 0.35, 3.9),
      LP.ico(0.5, 0, C.rubyHi).translate(s * 2.9, -0.5, 4.3),
      at(LP.bevelBox(4, 0.4, 1.9, 0.15, 0x4f8fae), { x: s * 4.6, y: -0.8, z: 1, rz: -s * 0.35, ry: s * 0.4 }),
      at(LP.bevelBox(3.2, 0.4, 1.7, 0.15, 0x4f8fae), { x: s * 1.6, y: 1, z: -8.3, ry: -s * 0.6 }),
    );
  p.push(
    at(LP.cone(1.6, 4.5, 7, 0x5f9fb8), { y: 0.3, z: -5, rx: -1.45 }),
    at(LP.cone(0.7, 0.8, 5, C.gold), { y: 2.75, z: 1.4 }),
  );
  return LP.merge(p);
}
export function fish(color = 0xff8a4a) {
  return LP.merge([
    LP.paint(new THREE.IcosahedronGeometry(0.34, 1).scale(0.55, 0.8, 1.35), color, { top: 0xffd27a }),
    at(LP.cone(0.3, 0.42, 4, C.rubyHi), { z: -0.72, rx: Math.PI / 2, sx: 0.35 }),
    at(LP.cone(0.16, 0.3, 4, C.goldHi), { y: 0.2, sx: 0.4 }),
    ...mirror((s) => LP.ico(0.06, 0, 0x2a1a35).translate(s * 0.17, 0.07, 0.26)),
  ]);
}
