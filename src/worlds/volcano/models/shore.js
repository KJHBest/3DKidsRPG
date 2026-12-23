// 바닷가 소품: 소라, 조각배, 청록 야자나무
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { C } from '../palette.js';
import { beam } from './base.js';

const { place, merge, cyl, ico, paint } = LP;

/** 뿌우 소리가 나는 커다란 소라 */
export function conch() {
  const parts = [];
  for (let i = 0; i < 7; i++) {
    const k = 1 - i / 8;
    const c = i % 2 ? 0xffc0b0 : 0xffe6d4;
    parts.push(place(ico(1.15 * k, 1, c), { x: -i * 0.42, y: 1 + i * 0.16, z: Math.sin(i * 1.3) * 0.16, sx: 0.7 }));
  }
  const lip = paint(new THREE.TorusGeometry(0.78, 0.24, 6, 12), 0xffb0b8);
  parts.push(place(lip, { x: 0.62, y: 0.95, ry: 1.1 }), place(ico(0.62, 1, 0xff8a9c), { x: 0.5, y: 0.95, sx: 0.3 }));
  for (let i = 0; i < 4; i++) parts.push(place(LP.cone(0.2, 0.6, 5, 0xffe6d4), { x: -i * 0.5, y: 1.9 - i * 0.12 }));
  return merge(parts);
}

/** 모래에 올라온 조각배 */
export function rowBoat() {
  const hull = [];
  for (const s of [-1, 1])
    hull.push(
      place(LP.bevelBox(3.6, 0.9, 0.22, 0.08, C.coral, { top: 0xffc0a0 }), { y: 0.2, z: s * 0.85, rx: s * 0.35 }),
      place(LP.bevelBox(3.9, 0.18, 0.3, 0.05, C.cream), { y: 1.0, z: s * 1.02 }),
    );
  hull.push(LP.bevelBox(3.4, 0.25, 1.5, 0.08, C.wood).translate(0, 0.12, 0));
  for (const s of [-1, 1])
    hull.push(place(LP.bevelBox(0.3, 1.1, 1.7, 0.1, C.coral), { x: s * 1.75, y: 0.12, rz: -s * 0.35 }));
  hull.push(
    place(LP.box(0.5, 0.12, 1.8, C.woodDark), { y: 0.75 }),
    beam([0.6, 0.9, 1.6], [-1.4, 1.3, -1.5], 0.07, C.wood),
  );
  return merge(hull);
}

/** 바람에 흔들리는 청록 야자 */
export const palmTree = () => LP.palm({ h: 5.6, leaf: 0x2fae9c, leafTop: 0x9af0cf, trunk: 0x8a6a78, len: 3 });

/** 파라솔 */
export function parasol(a = C.coral, c = C.cream) {
  const parts = [cyl(0.07, 0.09, 3.2, 6, C.cream)];
  for (let i = 0; i < 8; i++) {
    const g = new THREE.ConeGeometry(2, 0.9, 2, 1, true, (i * Math.PI) / 4, Math.PI / 4);
    parts.push(paint(g.translate(0, 3.2, 0), i % 2 ? a : c, { jitter: 0.02 }));
  }
  parts.push(ico(0.16, 0, C.brass).translate(0, 3.7, 0));
  return merge(parts);
}
