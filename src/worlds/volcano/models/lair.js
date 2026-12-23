// 용 둥지 소품: 갈비뼈 아치, 용 석상, 발톱 바위
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { beam } from './base.js';
import { babyDragon } from './creatures.js';

const { place, merge, cyl, cone, ico } = LP;
const BONE = 0xffeed8;

/** 길을 감싸는 커다란 갈비뼈 아치(정면 ±Z, 안쪽 폭 9m, 높이 8m) */
export function ribArch() {
  const parts = [];
  for (const s of [-1, 1]) {
    const pts = [
      [4.6, 0],
      [5.6, 2.6],
      [5.2, 5.2],
      [3.4, 7.2],
      [1.2, 8.2],
    ];
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[i + 1];
      parts.push(beam([ax * s, ay, 0], [bx * s, by, 0], 0.62 - i * 0.11, BONE, 7));
      parts.push(place(ico(0.62 - i * 0.1, 1, BONE), { x: bx * s, y: by }));
    }
    parts.push(place(cyl(1, 1.3, 0.7, 8, 0xc98a72), { x: 4.6 * s }));
  }
  parts.push(place(cone(0.5, 1.6, 6, BONE), { y: 8.1 }));
  return merge(parts);
}

/** 큰 바위 위에서 날개를 편 황금 용 석상 */
export function dragonStatue() {
  const d = babyDragon(0xe8a84e, 0xffe6a8);
  const parts = [
    LP.rock(3.6, 0xa06c72, { seed: 6, top: 0xe0b884 }),
    place(cyl(2.4, 2.8, 1.2, 9, 0xc98a72, { top: 0xf0c890 }), { y: 3 }),
    place(d.body.clone(), { y: 5.6, s: 1.5, rx: -0.3 }),
  ];
  for (const s of [-1, 1]) {
    const w = d.wing.clone();
    if (s < 0) w.rotateZ(Math.PI);
    parts.push(place(w, { x: s * 0.9, y: 6.3, s: 1.7, rz: s * 0.5 }));
  }
  return merge(parts);
}

/** 땅에서 솟은 발톱 모양 바위 셋 */
export function clawRock() {
  const parts = [];
  for (const [x, z, h, a] of [
    [0, 0, 5.2, 0.3],
    [1.7, 0.6, 3.6, 0.45],
    [-1.4, 0.9, 3, 0.2],
  ]) {
    const g = new THREE.ConeGeometry(1.15, h, 6, 3).translate(0, h / 2, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + (p.getY(i) / h) ** 2 * 1.5);
    parts.push(
      place(LP.paint(LP.roughen(g, 0.1), 0x9a5f72, { top: 0xffd8a0, topMix: 0.9 }), { x, z, rz: -a * 0.3, ry: a * 2 }),
    );
  }
  return merge(parts);
}
