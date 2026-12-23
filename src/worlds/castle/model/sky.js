// 달과 하늘, 나무와 동물. 함수는 모두 '바닥 y=0, 정면 +Z' 지오메트리를 돌려준다.
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { C, Quads } from './masonry.js';

const { cyl, cone, ico, place, merge, paint } = LP;

/** 달벚나무: 분홍 꽃 덩이 + 구부러진 줄기. {std, leaf} */
export function moonTree(h = 6, seed = 1) {
  const R = LP.rng(seed),
    V = (x, y, z) => new THREE.Vector3(x, y, z),
    b = R.range(-1, 1),
    c = new THREE.CatmullRomCurve3([
      V(0, -0.3, 0),
      V(b * 0.5, h * 0.3, 0.2),
      V(-b * 0.2, h * 0.6, 0),
      V(b * 0.3, h * 0.82, 0),
    ]);
  const std = [paint(new THREE.TubeGeometry(c, 8, 0.24, 6), 0x5f5288, { top: 0xa79cd8 })],
    leaf = [];
  for (let i = 0; i < 6; i++) {
    const a = i * 1.1 + seed,
      k = i ? 1.25 : 0,
      rr = (R.range(0.85, 1.3) * h) / 5.5;
    leaf.push(
      paint(LP.roughen(new THREE.IcosahedronGeometry(rr, 1), 0.12, seed + i), 0xc777b8, {
        top: 0xffd3ea,
        topMix: 0.85,
        jitter: 0.07,
        seed: i,
      }).translate(b * 0.3 + Math.cos(a) * k, h * (i ? R.range(0.72, 0.95) : 1.05), Math.sin(a) * k),
    );
  }
  return { std: merge(std), leaf: merge(leaf) };
}
/** 달 조각 발판 (윗면 y=0) */
export function moonPad(r = 1.7) {
  return merge([
    cyl(r, r * 0.92, 0.3, 10, C.moon, { jitter: 0.04 }).translate(0, -0.3, 0),
    cyl(r * 0.94, r * 0.5, 0.5, 10, 0xb9a6ea).translate(0, -0.8, 0),
    paint(new THREE.TorusGeometry(r, 0.09, 4, 16).rotateX(Math.PI / 2).translate(0, -0.1, 0), C.gold),
    cone(r * 0.34, 0.9, 6, 0x9a7ce0)
      .rotateX(Math.PI)
      .translate(0, -0.75, 0),
  ]);
}
/** 보름달: 달토끼 무늬가 비치는 구 (반지름 1, 정면 +Z) */
export function fullMoon() {
  const g = new THREE.IcosahedronGeometry(1, 13),
    p = g.attributes.position,
    col = new Float32Array(p.count * 3),
    A = new THREE.Color(0xfff3cc),
    B = new THREE.Color(0xe6cf9c),
    D = new THREE.Color(0xd3b98c),
    c = new THREE.Color();
  // [cx, cy, rx, ry, 회전] 타원들로 그린 절구 찧는 토끼
  const rabbit = [
      [-0.18, 0.02, 0.26, 0.3, 0.3],
      [0.02, 0.33, 0.17, 0.16, 0],
      [-0.02, 0.62, 0.055, 0.2, 0.25],
      [0.12, 0.62, 0.055, 0.2, -0.15],
      [-0.1, -0.27, 0.27, 0.12, 0],
      [0.18, 0.08, 0.17, 0.055, 0.5],
      [0.38, 0.1, 0.045, 0.34, -0.12],
      [0.4, -0.28, 0.19, 0.13, 0],
    ],
    crater = [
      [-0.62, 0.35, 0.13],
      [0.62, 0.45, 0.1],
      [-0.55, -0.45, 0.16],
      [0.15, -0.66, 0.12],
      [0.72, -0.15, 0.09],
    ];
  for (let i = 0; i < p.count; i += 3) {
    const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3,
      y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
    c.copy(A).lerp(B, LP.clamp(LP.fbm2(x * 3 + 9, y * 3, 4) * 0.8 + 0.12));
    if (
      rabbit.some(([cx, cy, rx, ry, a]) => {
        const dx = x - cx,
          dy = y - cy,
          u = dx * Math.cos(a) + dy * Math.sin(a),
          v = -dx * Math.sin(a) + dy * Math.cos(a);
        return (u / rx) ** 2 + (v / ry) ** 2 < 1;
      })
    )
      c.copy(D);
    else if (crater.some(([cx, cy, r]) => Math.hypot(x - cx, y - cy) < r)) c.lerp(D, 0.6);
    c.multiplyScalar(1 + Math.sin(i * 7.7) * 0.02);
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (i + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
/** 하트 모양 목을 가진 백조 배 */
export function swanBoat() {
  const V = (x, y, z) => new THREE.Vector3(x, y, z),
    neck = new THREE.CatmullRomCurve3([V(0, 0.5, 1.1), V(0, 1.3, 1.7), V(0, 2.1, 1.5), V(0, 2.5, 1.7), V(0, 2.3, 2.1)]),
    w = 0xf4f0ff,
    parts = [
      paint(new THREE.IcosahedronGeometry(1.4, 1).scale(0.85, 0.5, 1.25), 0xcfc8f0, { top: w }).translate(0, 0.45, 0),
      paint(new THREE.TubeGeometry(neck, 10, 0.22, 6), w),
      ico(0.34, 1, w).translate(0, 2.42, 1.95),
      cone(0.13, 0.45, 5, 0xff9a4a).rotateX(1.7).translate(0, 2.32, 2.2),
    ];
  for (const s of [-1, 1])
    parts.push(
      place(paint(new THREE.IcosahedronGeometry(1, 0).scale(0.18, 0.55, 1.1), 0xd8d2f6, { top: 0xffffff }), {
        x: s * 1.05,
        y: 0.9,
        z: -0.25,
        rx: 0.35,
        rz: s * -0.2,
      }),
      ico(0.06, 0, 0x2a2350).translate(s * 0.28, 2.5, 2.08),
    );
  for (let i = 0; i < 5; i++)
    parts.push(
      place(cone(0.09, 0.26, 4, C.gold), {
        x: Math.cos(i * 1.257) * 0.17,
        z: 1.92 + Math.sin(i * 1.257) * 0.17,
        y: 2.7,
      }),
    );
  return merge(parts);
}
export function bat() {
  const wing = (s) => {
    const q = new Quads(1),
      v = [
        [0, 0, 0],
        [s * 0.6, 0.18, 0],
        [s * 1.2, 0, 0],
        [s * 0.95, 0, 0.4],
        [s * 0.6, 0, 0.3],
        [s * 0.3, 0, 0.42],
      ];
    for (const o of [
      [0, 1, 5],
      [1, 4, 5],
      [1, 3, 4],
      [1, 2, 3],
    ]) {
      q.tri(v[o[0]], v[o[1]], v[o[2]], 0x4a3f86);
      q.tri(v[o[0]], v[o[2]], v[o[1]], 0x4a3f86);
    }
    return q.build();
  };
  return {
    body: merge([
      ico(0.24, 1, 0x5a4c9c),
      cone(0.08, 0.22, 4, 0x5a4c9c).translate(-0.1, 0.17, 0),
      cone(0.08, 0.22, 4, 0x5a4c9c).translate(0.1, 0.17, 0),
      ico(0.05, 0, 0xffe27a).translate(-0.09, 0.05, 0.21),
      ico(0.05, 0, 0xffe27a).translate(0.09, 0.05, 0.21),
    ]),
    wing,
  };
}
/** 숲 배경용 가벼운 분홍 나무 */
export function farTree() {
  const parts = [cyl(0.18, 0.3, 3, 5, 0x5a4470)];
  [
    [0, 4, 0, 1.7, 1],
    [1, 3.2, 0.4, 1.15, 0],
    [-1, 3.4, -0.4, 1.2, 0],
    [0.1, 5.3, -0.1, 1.1, 0],
  ].forEach(([x, y, z, r, d], i) =>
    parts.push(
      paint(LP.roughen(new THREE.IcosahedronGeometry(r, d), 0.12, i + 3), 0x7a4f9e, {
        top: 0xe08fc4,
        topMix: 0.85,
        seed: i,
      }).translate(x, y, z),
    ),
  );
  return merge(parts);
}
