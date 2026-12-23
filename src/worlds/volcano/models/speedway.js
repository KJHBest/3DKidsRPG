// 경주장 소품: 출발 아치, 타이어 더미
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { C } from '../palette.js';

const { place, merge, bevelBox, box, paint } = LP;

/** 바둑판 무늬 출발 아치. 안쪽 폭 11m, 높이 6m */
export function startArch() {
  const parts = [];
  for (const s of [-1, 1]) {
    parts.push(place(bevelBox(1.2, 6.6, 1.2, 0.15, C.iron, { top: C.ironLight }), { x: s * 6 }));
    parts.push(place(LP.cone(0.8, 1.4, 6, C.ember), { x: s * 6, y: 6.6 }));
    parts.push(place(bevelBox(1.8, 0.6, 1.8, 0.12, C.basalt), { x: s * 6 }));
  }
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 2; j++)
      parts.push(place(box(1, 0.8, 0.7, (i + j) % 2 ? 0xfff4e6 : 0x3f3a66), { x: (i - 5.5) * 1, y: 5 + j * 0.8 }));
  parts.push(place(box(12.4, 0.2, 0.9, C.brass), { y: 6.6 }), place(box(12.4, 0.2, 0.9, C.brass), { y: 4.85 }));
  return merge(parts);
}

/** 알록달록 타이어 셋 */
export function tireStack() {
  const parts = [];
  [C.ember, 0xfff0dc, C.teal].forEach((c, i) => {
    const g = new THREE.TorusGeometry(0.6, 0.24, 6, 11).rotateX(Math.PI / 2);
    parts.push(paint(g.translate(i === 1 ? 0.08 : 0, 0.24 + i * 0.42, 0), c));
  });
  return merge(parts);
}
