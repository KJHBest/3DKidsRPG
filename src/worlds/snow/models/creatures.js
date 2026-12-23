// 펭귄과 물범. 각 함수는 바닥 y=0 기준의 지오메트리 또는 { std, soft?, glow?, hull? } 묶음을 돌려준다.
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { C, PI } from './base.js';

const { cyl, cone, ico, bevelBox, paint, place, merge } = LP;
/** 펭귄. o:{scarf, baby, chief} 키 약 1.5 */
export function penguin(o = {}) {
  const { scarf = C.orange, coat = 0x3f4a8c, seed = 1 } = o,
    std = [];
  std.push(
    paint(new THREE.IcosahedronGeometry(0.55, 2).scale(1, 1.25, 0.92).translate(0, 0.72, 0), coat, {
      top: 0x5868b4,
      seed,
    }),
    paint(new THREE.IcosahedronGeometry(0.47, 2).scale(0.95, 1.2, 0.8).translate(0, 0.66, 0.17), 0xf3eefc, {
      jitter: 0.02,
    }),
  );
  std.push(paint(new THREE.IcosahedronGeometry(0.4, 2).translate(0, 1.42, 0.02), coat, { top: 0x5868b4 }));
  for (const s of [-1, 1]) {
    std.push(
      paint(new THREE.IcosahedronGeometry(0.2, 1).scale(0.95, 1.1, 0.6).translate(s * 0.15, 1.42, 0.27), 0xf3eefc, {
        jitter: 0.01,
      }),
      ico(0.062, 1, 0x221f3c).translate(s * 0.15, 1.47, 0.4),
      ico(0.07, 0, 0xffa8b6).translate(s * 0.27, 1.32, 0.31),
    );
    std.push(
      place(paint(new THREE.IcosahedronGeometry(0.3, 1).scale(0.3, 1.3, 0.75).translate(0, -0.3, 0), coat), {
        x: s * 0.5,
        y: 1.05,
        rz: s * 0.5,
      }),
      place(bevelBox(0.3, 0.1, 0.42, 0.03, 0xffa03e), { x: s * 0.2, z: 0.2 }),
    );
  }
  std.push(place(cone(0.13, 0.3, 5, 0xffa03e), { y: 1.36, z: 0.34, rx: PI / 2 }));
  if (scarf != null)
    std.push(
      place(paint(new THREE.TorusGeometry(0.36, 0.1, 5, 9), scarf), { y: 1.1, rx: PI / 2 }),
      place(bevelBox(0.18, 0.5, 0.1, 0.03, scarf), { x: 0.2, y: 0.62, z: 0.52, rz: 0.2 }),
    );
  if (o.chief)
    std.push(
      cyl(0.34, 0.36, 0.16, 8, 0xf6f0ff).translate(0, 1.72, 0),
      cyl(0.42, 0.34, 0.2, 8, C.navy).translate(0, 1.87, 0),
      place(ico(0.1, 0, 0xffd76a), { y: 1.86, z: 0.38 }),
    );
  return merge(std);
}
/** 배를 깔고 누운 아기 물범 */
export function seal() {
  const parts = [
    paint(new THREE.IcosahedronGeometry(0.8, 2).scale(0.85, 0.62, 1.55).translate(0, 0.45, -0.2), 0xb9b6de, {
      top: 0xe9e6fb,
    }),
    paint(new THREE.IcosahedronGeometry(0.55, 2).translate(0, 0.86, 0.9), 0xc9c6ea, { top: 0xeeebfd }),
  ];
  for (const s of [-1, 1])
    parts.push(
      ico(0.09, 1, 0x221f3c).translate(s * 0.22, 0.98, 1.37),
      ico(0.13, 1, 0xf6f2ff).translate(s * 0.1, 0.76, 1.42),
      ico(0.1, 0, 0xffa8b6).translate(s * 0.36, 0.82, 1.26),
      place(ico(0.4, 0, 0xaeaad6), { x: s * 0.75, y: 0.2, z: 0.3, sx: 1.2, sy: 0.2, sz: 0.6, rz: -s * 0.3 }),
      place(ico(0.35, 0, 0xaeaad6), { x: s * 0.25, y: 0.35, z: -1.55, sx: 0.5, sy: 0.2, sz: 1.1, ry: -s * 0.5 }),
    );
  parts.push(ico(0.06, 0, 0x221f3c).translate(0, 0.86, 1.52));
  return merge(parts);
}
