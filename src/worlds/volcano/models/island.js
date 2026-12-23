// 용암 호수의 검은 바위 섬
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { C } from '../palette.js';
import { lathe } from './base.js';

/** 위가 평평한 바위 섬. 바닥 y=0, 윗면 y=h. 둘레는 비스듬해서 용암에서 걸어 올라온다 */
export function basaltIsle(r, h) {
  const profile = [
    [r * 1.5, 0],
    [r * 1.28, h - 1.6],
    [r * 1.02, h - 0.25],
    [r * 0.94, h],
    [0.01, h],
  ];
  const parts = [lathe(profile, 14, C.basaltDark, { up: 0xb79cc4, upLimit: 0.75, jitter: 0.09 })];
  const R = LP.rng(Math.round(r * 7));
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + R() * 0.3;
    const d = r * 1.24;
    const k = R.range(0.8, 1.7);
    const post = LP.paint(new THREE.CylinderGeometry(0.7, 0.8, k + h - 1.4, 6), 0x4b3f78, { up: 0x8c74a8 });
    parts.push(LP.place(post, { x: Math.cos(a) * d, y: (h - 1.4) / 2, z: Math.sin(a) * d }));
  }
  return LP.merge(parts);
}
