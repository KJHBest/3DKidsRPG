// 자연물: 주상절리, 불꽃나무, 수정
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { C } from '../palette.js';
import { beam } from './base.js';

const { place, merge, cyl, paint, rng } = LP;

/** 주상절리: 육각 기둥 다발. o:{n,r(기둥 반지름),h,spread,seed,color,top} */
export function hexColumns(o = {}) {
  const { n = 7, r = 0.9, h = 5, seed = 1, color = C.basaltDark, top = C.basalt } = o,
    R = rng(seed),
    parts = [];
  const cells = [
    [0, 0],
    [1, 0],
    [0, 1],
    [-1, 1],
    [-1, 0],
    [0, -1],
    [1, -1],
    [2, -1],
    [1, 1],
    [-1, 2],
    [-2, 1],
    [-1, -1],
    [2, 0],
    [0, 2],
    [-2, 0],
  ];
  for (let i = 0; i < Math.min(n, cells.length); i++) {
    const [q, s] = cells[i],
      x = r * 1.75 * (q + s / 2),
      z = r * 1.52 * s,
      k = Math.max(0.16, 1 - Math.hypot(x, z) / (r * 5.2)) * R.range(0.72, 1.12);
    const hh = Math.max(0.5, h * (i ? k : 1));
    parts.push(
      place(cyl(r * 0.97, r * 1.02, hh, 6, color, { top, topMix: 0.55, jitter: 0.09, seed: seed + i }), {
        x,
        z,
        ry: Math.PI / 6,
      }),
    );
    parts.push(
      place(cyl(r * 0.8, r * 0.97, r * 0.16, 6, C.ash, { jitter: 0.12, seed: seed * 3 + i }), {
        x,
        y: hh,
        z,
        ry: Math.PI / 6,
      }),
    );
  }
  return merge(parts);
}

/** 불꽃나무: 숯가지에 불꽃 모양 잎이 층층이 (잎은 foliage용으로 분리) */
export function emberTree(o = {}) {
  const { h = 5, seed = 1, leaf = 0xc8425e, leafTop = 0xffa24e } = o,
    R = rng(seed),
    wood = [],
    leaves = [];
  let p = [0, 0, 0];
  const pts = [p];
  for (let i = 1; i <= 4; i++) pts.push([R.range(-0.3, 0.3) * i * 0.5, h * 0.17 * i, R.range(-0.3, 0.3) * i * 0.5]);
  for (let i = 0; i < 4; i++) wood.push(beam(pts[i], pts[i + 1], 0.3 - i * 0.045, C.char, 6));
  const flame = (r, hh, x, y, z, s) => {
    const g = LP.roughen(
      new THREE.LatheGeometry(
        [
          [0.02, 0],
          [0.72, 0.1],
          [1, 0.32],
          [0.74, 0.58],
          [0.34, 0.8],
          [0.02, 1.08],
        ].map(([a, b]) => new THREE.Vector2(a * r, b * hh)),
        7,
      ),
      r * 0.07,
      s,
    );
    g.translate(x, y, z);
    leaves.push(paint(g, leaf, { top: leafTop, topMix: 0.95, jitter: 0.08, seed: s }));
  };
  flame(h * 0.27, h * 0.66, pts[4][0], h * 0.42, pts[4][2], seed);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + seed,
      d = h * 0.2;
    const at = [Math.cos(a) * d, h * R.range(0.34, 0.46), Math.sin(a) * d];
    wood.push(beam(pts[2], at, 0.1, C.char));
    flame(h * R.range(0.13, 0.18), h * R.range(0.3, 0.42), ...at, seed + i + 1);
  }
  return { wood: merge(wood), leaves: merge(leaves) };
}

/** 민트 크리스탈 다발: 기울어진 육각 결정. 면마다 명암을 줘 unlit에서도 입체로 보인다 */
export function mintCrystal(o = {}) {
  const { h = 2.4, n = 5, seed = 1, color = C.mint, top = C.mintTop, dark = C.mintDark } = o,
    R = rng(seed),
    parts = [];
  for (let i = 0; i < n; i++) {
    const k = i ? R.range(0.32, 0.68) : 1,
      hh = h * k,
      r = h * 0.135 * (0.6 + k * 0.5),
      a = i * 2.4 + R();
    const g = new THREE.CylinderGeometry(r, r * 0.8, hh * 0.74, 6).translate(0, hh * 0.37, 0).toNonIndexed(),
      tip = new THREE.ConeGeometry(r, hh * 0.3, 6).translate(0, hh * 0.89, 0).toNonIndexed();
    const shade = (geo, base, hi) => {
      const q = paint(geo, base, { top: hi, topMix: 0.6, jitter: 0.03, seed }),
        nn = q.attributes.normal,
        c = q.attributes.color;
      for (let j = 0; j < nn.count; j++) {
        const l = 0.62 + 0.42 * Math.max(0, nn.getX(j) * -0.5 + nn.getY(j) * 0.6 + nn.getZ(j) * 0.45);
        c.setXYZ(j, c.getX(j) * l, c.getY(j) * l, c.getZ(j) * l);
      }
      return q;
    };
    parts.push(
      place(merge([shade(g, dark, color), shade(tip, color, top)]), {
        x: i ? Math.cos(a) * h * 0.15 : 0,
        z: i ? Math.sin(a) * h * 0.15 : 0,
        y: -0.1,
        rz: i ? -Math.cos(a) * 0.55 : 0.07,
        rx: i ? Math.sin(a) * 0.55 : 0,
      }),
    );
  }
  return merge(parts);
}
