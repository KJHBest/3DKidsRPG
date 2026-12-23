// 화산 문과 용암 폭포 아치
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { C } from '../palette.js';
import { hexColumns } from './nature.js';

const { place, merge, cyl, cone, bevelBox } = LP;

/** 화산 문의 양쪽 탑과 문틀. 가운데 폭 9m를 비운다(정면 +Z) */
export function gatehouse() {
  const parts = [];
  for (const s of [-1, 1]) {
    const x = s * 6.6;
    parts.push(
      place(cyl(2, 2.6, 10, 8, 0x7a4a7e, { top: 0xb0749a, jitter: 0.08 }), { x }),
      place(cyl(2.5, 2.1, 0.8, 8, C.brass), { x, y: 9.8 }),
      place(cone(2.5, 3.6, 8, 0xd8584a, { top: 0xffb25a }), { x, y: 10.6 }),
      place(cyl(2.25, 2.35, 0.5, 8, C.brass), { x, y: 3 }),
      place(cone(0.4, 1.6, 5, 0xffe6cc), { x: s * 4.9, y: 10.2, rz: -s * 0.4 }),
      place(hexColumns({ n: 6, r: 1.1, h: 9, seed: 4 + s, color: 0x6e4274, top: 0xb0749a }), { x: s * 10.4, z: -0.8 }),
    );
  }
  parts.push(place(bevelBox(11, 1.6, 2, 0.2, 0x8a5484, { top: 0xc088a4 }), { y: 7.6 }));
  parts.push(place(bevelBox(11.4, 0.4, 2.3, 0.1, C.brass), { y: 9.1 }));
  for (let i = -2; i <= 2; i++) parts.push(place(bevelBox(1.2, 1, 1.8, 0.12, 0x8a5484), { x: i * 2.1, y: 9.4 }));
  return merge(parts);
}

/** 길 위에 걸친 큰 바위 아치(다니는 길은 X 방향이 폭, 안쪽 폭 13m, 높이 9m) */
export function lavaArch() {
  const g = new THREE.TorusGeometry(9.4, 2.1, 6, 12, Math.PI);
  LP.roughen(g, 0.5, 6);
  g.scale(1, 1.1, 1.3);
  const parts = [LP.paint(g, 0x7a4a7e, { top: 0xd69aa6, jitter: 0.08 })];
  for (const s of [-1, 1])
    parts.push(
      place(hexColumns({ n: 7, r: 1.2, h: 6, seed: 8 + s, color: 0x6e4274, top: 0xb0749a }), { x: s * 10.6, z: 1.6 }),
    );
  for (let i = 0; i < 7; i++) {
    const a = 0.45 + i * 0.375;
    const h = 1.4 + (i % 3) * 0.7;
    parts.push(
      place(cone(0.42, h, 5, 0x9a5f8a).rotateX(Math.PI), { x: Math.cos(a) * 7.7, y: Math.sin(a) * 8.4 + 0.3 }),
    );
  }
  return merge(parts);
}
