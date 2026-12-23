// 재의 숲 한가운데의 큰 불꽃나무와 나무집
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { C } from '../palette.js';
import { beam } from './base.js';

const { place, merge, bevelBox, box, cone } = LP;

/** 높이 26m. { wood, leaves } */
export function grandTree() {
  const bark = 0x5a4468;
  const wood = [];
  const trunk = LP.roughen(new THREE.CylinderGeometry(1.7, 2.9, 13, 9, 4), 0.25, 3).translate(0, 6.5, 0);
  wood.push(LP.paint(trunk, bark, { top: 0x8a6480 }));
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05;
    const root = cone(1.1, 5, 6, bark).rotateX(1.35);
    wood.push(place(root, { x: Math.sin(a) * 1.8, y: 0.6, z: Math.cos(a) * 1.8, ry: a }));
  }
  const leaves = [];
  const puff = (x, y, z, r, k) => {
    const g = LP.roughen(new THREE.IcosahedronGeometry(r, 1), r * 0.09, k + 3).scale(1, 0.82, 1);
    leaves.push(LP.paint(g.translate(x, y, z), 0xc03a5c, { top: 0xffa850, topMix: 0.95, jitter: 0.08, seed: k }));
  };
  puff(0, 18, 0, 6.4, 1);
  puff(0.6, 23, -0.4, 4, 2);
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + 0.5;
    const tip = [Math.sin(a) * 7, 13.4 + (i % 3) * 1.6, Math.cos(a) * 7];
    wood.push(beam([Math.sin(a), 9.5 + (i % 2), Math.cos(a)], tip, 0.55, bark, 6));
    // 나무집(동쪽) 앞은 잎을 한 층 위로 올려 바다와 화산이 트여 보이게 한다
    const open = Math.sin(a) > 0.1;
    puff(tip[0] * (open ? 0.86 : 1), tip[1] + (open ? 6.5 : 0), tip[2] * (open ? 0.86 : 1), 3.6 + (i % 2) * 0.8 - (open ? 0.5 : 0), i + 5);
  }
  return { wood: merge(wood), leaves: merge(leaves) };
}

/** 가지에 얹힌 나무집. 발판 윗면 y=0 근처, 문은 +Z */
export function treeHouse() {
  const parts = [
    bevelBox(5.4, 0.4, 5.4, 0.12, C.wood, { jitter: 0.12 }).translate(0, -0.2, 0),
    place(bevelBox(2.6, 2.4, 2.2, 0.12, 0xe0a07a, { jitter: 0.08 }), { x: -1, y: 0.2, z: -1.4 }),
    place(cone(2.4, 1.9, 4, 0xb8405c, { top: 0xffa850 }), { x: -1, y: 2.6, z: -1.4, ry: 0.78 }),
    place(box(0.9, 1.6, 0.1, 0x5a4468), { x: -1, y: 0.2, z: -0.28 }),
  ];
  for (const [x, z] of [
    [2.5, 2.5],
    [2.5, -2.5],
    [-2.5, 2.5],
    [2.5, 0],
  ])
    parts.push(place(box(0.2, 1, 0.2, C.woodDark), { x, y: 0.2, z }));
  parts.push(place(box(0.14, 0.14, 5.2, C.brass), { x: 2.5, y: 1.1 }));
  parts.push(beam([-2.6, -0.2, 0], [-5.4, -3.4, 0], 0.3, C.wood), beam([-2.6, -0.2, 2], [-5.4, -3.4, 1], 0.3, C.wood));
  return merge(parts);
}
