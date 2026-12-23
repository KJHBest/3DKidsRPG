// 구역마다 다른 솟은 것과 가로등. 어디를 보아도 "여기는 그 구역"임을 알게 한다
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { beam, lathe } from './base.js';
import { limeStack } from './lime.js';

const { place, merge, cyl, cone, ico, box, paint, rng } = LP;

/** 산호 다발(바닷가) */
const coral = (h, seed) => {
  const R = rng(seed);
  const [a, t] = [[0xff7a7a, 0xffd0b0], [0xff9a5c, 0xffe6a8], [0xf07ab8, 0xffd0e8]][seed % 3];
  const parts = [];
  const grow = (p, d, len, r, k) => {
    const q = p.map((v, i) => v + d[i] * len);
    parts.push(paint(beam(p, q, r, a, 5), a, { top: t, topMix: 0.7 }), ico(r * 1.35, 0, t).translate(...q));
    if (k) for (const s of [-1, 1]) grow(q, [d[0] + s * R.range(0.35, 0.7), d[1], d[2] + R.range(-0.5, 0.5)], len * 0.66, r * 0.72, k - 1);
  };
  for (let i = 0; i < 3; i++) grow([Math.cos(i * 2.1) * h * 0.1, 0, Math.sin(i * 2.1) * h * 0.1], [Math.cos(i * 2.1) * 0.35, 1, Math.sin(i * 2.1) * 0.35], h * 0.36, h * 0.05, 2);
  return merge(parts);
};
/** 검은 유리 칼날 바위(경주장) */
const obsidian = (h, seed) => {
  const R = rng(seed);
  return merge(
    Array.from({ length: 5 }, (_, i) => {
      const k = i ? R.range(0.35, 0.75) : 1;
      const g = new THREE.CylinderGeometry(h * 0.03, h * 0.17 * (0.6 + k * 0.4), h * k, 4).translate(0, (h * k) / 2, 0);
      const a = i * 1.5 + R();
      return place(paint(g, 0x262a48, { top: 0x8f9ae0, topMix: 0.75, jitter: 0.1, seed: i }), { x: i ? Math.cos(a) * h * 0.17 : 0, z: i ? Math.sin(a) * h * 0.17 : 0, ry: a, rz: i ? -Math.cos(a) * 0.32 : 0.06, rx: i ? Math.sin(a) * 0.32 : 0 });
    }),
  );
};
/** 속이 아직 빨갛게 타는 그루터기(재의 숲) */
const stump = (h, seed) => {
  const R = rng(seed);
  const wood = [LP.paint(LP.roughen(new THREE.CylinderGeometry(h * 0.17, h * 0.27, h * 0.75, 8, 3), h * 0.025, seed).translate(0, h * 0.37, 0), 0x3c2c3c, { top: 0x7c5058, jitter: 0.1 })];
  for (let i = 0; i < 4; i++) wood.push(place(cone(h * 0.09, h * R.range(0.3, 0.55), 4, 0x4a3444), { x: Math.cos(i * 1.6) * h * 0.13, y: h * 0.68, z: Math.sin(i * 1.6) * h * 0.13, rz: -Math.cos(i * 1.6) * 0.2 }));
  for (let i = 0; i < 5; i++) wood.push(place(cone(h * 0.09, h * 0.5, 4, 0x3c2c3c).rotateX(1.35), { y: h * 0.06, ry: i * 1.26 }));
  return merge(wood);
};
/** 용암이 스민 둥근 바위(화산·호숫가) */
const cinder = (h, seed) => merge([place(LP.rock(h * 0.42, 0x4a3348, { seed, top: 0xa06a70 }), { y: h * 0.22, sy: 1.25 }), place(LP.rock(h * 0.26, 0x5c3c4c, { seed: seed + 4, top: 0xb87c78 }), { x: h * 0.36, y: h * 0.08, z: h * 0.14 }), place(LP.rock(h * 0.2, 0x4a3348, { seed: seed + 9, top: 0xa06a70 }), { x: -h * 0.3, y: h * 0.05, z: h * 0.24 })]);
/** 황토 돌탑(용 둥지) */
const cairn = (h, seed) => {
  const R = rng(seed);
  const parts = [];
  let y = 0;
  for (let i = 0; i < 5; i++) {
    const r = h * (0.27 - i * 0.042);
    const g = LP.roughen(new THREE.CylinderGeometry(r * 0.94, r, h * 0.2, 7), r * 0.08, seed + i);
    parts.push(place(paint(g, [0xc08444, 0xd89c58, 0xa86c40][i % 3], { top: 0xf2cc84, topMix: 0.5 }), { x: R.range(-0.05, 0.05) * h, y: y + h * 0.1, z: R.range(-0.05, 0.05) * h, ry: i }));
    y += h * 0.19;
  }
  parts.push(place(cone(h * 0.07, h * 0.34, 5, 0xffeed2), { y, rz: 0.25 }));
  return merge(parts);
};
/** 쇳덩이와 벽돌 더미(마을) */
const ingots = (h) => {
  const parts = [];
  const n = Math.max(2, Math.round(h / 0.75));
  for (let i = 0; i < n; i++)
    for (let k = 0; k < n - i; k++) {
      const x = (k - (n - i - 1) / 2) * 1.25;
      parts.push(place(LP.bevelBox(1.15, 0.6, 1.9, 0.12, [0xe8a04a, 0xc8745a, 0x8c94b8][(i + k) % 3], { top: 0xffe0a8, topMix: 0.4 }), { x, y: i * 0.62 }));
    }
  return merge(parts);
};
/** 구역 → 솟은 것 */
export const SPIKE = {
  beach: coral,
  village: ingots,
  nest: cairn,
  geyser: (h) => place(limeStack(h), { s: 0.62 }),
  forest: stump,
  race: obsidian,
  volcano: cinder,
  base: cinder,
};

// ───────────────── 가로등 ─────────────────
const pole = (h, r, a, t) => cyl(r * 0.8, r * 1.3, h, 6, a, { top: t, topMix: 0.4 });
const LAMPS = {
  /** 바닷가: 소라 횃불 */
  beach: () => ({
    body: merge([pole(2.7, 0.13, 0x8a6a5c, 0xb8906c), place(cone(0.5, 0.75, 7, 0xffc8b4, { top: 0xfff0e0 }).rotateX(Math.PI), { y: 3.35 }), place(LP.torus(0.44, 0.09, 5, 8, 0xff9a8c).rotateX(Math.PI / 2), { y: 3.32 })]),
    glow: place(ico(0.4, 1, 0xffc04a, { top: 0xfff2b0 }), { y: 3.72, sy: 1.35 }),
  }),
  /** 광산: 노란 안전등 */
  mine: () => ({
    body: merge([pole(3.5, 0.12, 0x5a5f8c, 0x8f97c4), beam([0, 3.4, 0], [0.95, 3.7, 0], 0.07, 0x8f97c4), place(cone(0.62, 0.5, 8, 0xe8b04e), { x: 0.95, y: 3.32 }), place(box(0.7, 0.16, 0.7, 0x3c3f68), {})]),
    glow: place(ico(0.38, 1, 0xffd23d, { top: 0xfff6b8 }), { x: 0.95, y: 3.22 }),
  }),
  /** 온천: 종이 등롱 */
  spring: () => ({
    body: merge([pole(3.1, 0.1, 0x7c5a58, 0xa87c6c), beam([-0.55, 3, 0], [0.55, 3, 0], 0.07, 0x7c5a58), place(box(0.6, 0.12, 0.6, 0x7c5a58), { y: 2.02 }), place(cone(0.62, 0.32, 4, 0x3f9a9a), { y: 2.86, ry: 0.78 })]),
    glow: lathe([[0.22, 2.12], [0.4, 2.3], [0.42, 2.6], [0.24, 2.86]], 8, 0xc8fff0),
  }),
  /** 용 둥지: 뿔 화로 */
  nest: () => ({
    body: merge([...[0, 2.1, 4.2].map((a) => beam([Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62], [Math.cos(a) * 0.16, 2.4, Math.sin(a) * 0.16], 0.09, 0xffeed2)), place(cone(0.62, 0.8, 7, 0xa86c40, { top: 0xe0ab62 }).rotateX(Math.PI), { y: 2.95 })]),
    glow: place(ico(0.46, 1, 0xff9a3c, { top: 0xffe28a }), { y: 3.1, sy: 1.2 }),
  }),
  /** 간헐천: 석회 그릇 */
  geyser: () => ({
    body: merge([lathe([[0.42, 0], [0.2, 0.4], [0.16, 2.2], [0.62, 2.8], [0.68, 3], [0.01, 2.9]], 8, 0xf0dcb8, { top: 0xfffaf0 })]),
    glow: place(ico(0.44, 1, 0x7ff0e0, { top: 0xf0fffb }), { y: 3.12, sy: 0.8 }),
  }),
  /** 재의 숲: 호박 등 */
  forest: () => ({
    body: merge([beam([0, 0, 0], [0.12, 1.8, 0], 0.13, 0x4a3444), beam([0.12, 1.8, 0], [0.7, 3.1, 0], 0.09, 0x4a3444), beam([0.7, 3.1, 0], [1, 2.86, 0], 0.05, 0x4a3444), place(LP.ico(0.13, 0, 0x5a8a4a), { x: 1, y: 2.84 })]),
    glow: place(ico(0.46, 1, 0xff7a2c, { top: 0xffc860 }), { x: 1, y: 2.36, sy: 0.82 }),
  }),
  /** 경주장: 신호등 */
  race: () => ({
    body: merge([pole(3, 0.12, 0x2c3052, 0x59659c), LP.bevelBox(0.7, 1.7, 0.5, 0.1, 0x2c3052).translate(0, 2.9, 0), box(0.8, 0.2, 0.8, 0xe08848)]),
    glow: merge([0xff5a4a, 0xffc83c, 0x5ae08a].map((c, i) => ico(0.2, 1, c).translate(0, 4.2 - i * 0.48, 0.24))),
  }),
  /** 화산: 용암 등잔 */
  volcano: () => ({
    body: merge([cyl(0.2, 0.42, 2.3, 6, 0x4a3348, { top: 0x7c5060 }), cyl(0.62, 0.3, 0.5, 6, 0x5c3c4c).translate(0, 2.2, 0), ...[0, 2.1, 4.2].map((a) => place(cone(0.13, 0.6, 4, 0x4a3348), { x: Math.cos(a) * 0.5, y: 2.6, z: Math.sin(a) * 0.5 }))]),
    glow: place(ico(0.42, 1, 0xff7a26, { top: 0xffe07a }), { y: 2.95, sy: 1.25 }),
  }),
};
const made = new Map();
/** 구역 가로등. 없는 구역은 null(기본 수정 등) */
export function zoneLamp(zone) {
  if (!LAMPS[zone]) return null;
  if (!made.has(zone)) made.set(zone, LAMPS[zone]());
  return made.get(zone);
}
