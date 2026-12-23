// 식물: 대추야자, 선인장, 갈대, 연꽃
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { C, TAU, at, lathe, sway, tris } from './geo.js';

/** 휘어진 대추야자 {trunk, leaves} */
export function datePalm({ h = 7, seed = 1, lean = 1.6, fronds = 8, len = 3.4 } = {}) {
  const R = LP.rng(seed),
    n = 6,
    trunk = [],
    X = (t) => t * t * lean;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    trunk.push(
      at(LP.cyl(0.36 - t * 0.14, 0.27 - t * 0.12, h / n + 0.14, 6, i % 2 ? 0xb87f4c : 0x9c6640), {
        x: X(t),
        y: t * h,
        rz: -Math.atan2(2 * (t + 0.5 / n) * lean, h),
      }),
    );
  }
  for (let i = 0; i < 5; i++)
    trunk.push(
      LP.ico(0.2, 0, i % 2 ? 0xc0552f : 0xe07a35).translate(
        X(1) + Math.cos(i * 1.26) * 0.36,
        h - 0.4 - (i % 2) * 0.2,
        Math.sin(i * 1.26) * 0.36,
      ),
    );
  const leaves = [];
  for (let i = 0; i < fronds; i++) {
    const L = len * R.range(0.8, 1.1),
      up = i % 2 ? 1.1 : 0.45,
      seg = 4,
      v = [],
      F = (k, s) => {
        const t = k / seg,
          w = 0.62 * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.12));
        return [t * L, Math.sin(t * 2.3) * up - t * t * 2.0 - Math.abs(s) * w * 0.5, s * w];
      };
    for (let k = 0; k < seg; k++)
      for (const s of [-1, 1]) {
        v.push(F(k, 0), F(k, s), F(k + 1, 0));
        if (k < seg - 1) v.push(F(k + 0.55, s), F(k + 1.05, s * 0.6), F(k + 1, 0));
        v.push(F(k, s), F(k + 0.62, s), F(k + 1, 0));
      }
    leaves.push(
      at(tris(v, C.leaf, { top: C.leafHi, jitter: 0.09, seed: i }), {
        x: X(1),
        y: h,
        ry: (i / fronds) * TAU + R() * 0.4,
      }),
    );
  }
  return { trunk: LP.merge(trunk), leaves: sway(LP.merge(leaves), (x, y, z) => Math.hypot(x - X(1), z) * 0.16) };
}
/** 팔 벌린 기둥 선인장(세로 골 + 꽃) */
export function cactus({ h = 3.4, seed = 1, color = 0x3f9a6b } = {}) {
  const R = LP.rng(seed),
    hi = 0x8fd08a,
    rib = (r, hh, seg = 8) =>
      lathe(
        [
          [r * 0.85, 0],
          [r, hh * 0.4],
          [r * 0.92, hh * 0.85],
          [r * 0.5, hh * 0.97],
          [0, hh],
        ],
        seg,
        (i) => (i % 2 ? color : hi),
      ),
    parts = [rib(0.48, h)];
  for (const s of [-1, 1]) {
    const y = h * R.range(0.32, 0.5),
      l = R.range(0.7, 1),
      up = h * R.range(0.28, 0.42);
    parts.push(
      at(LP.cyl(0.26, 0.26, l, 6, color), { x: s * 0.2, y, rz: (-s * Math.PI) / 2 }),
      LP.ico(0.3, 0, color).translate(s * (l + 0.18), y, 0),
      at(rib(0.28, up, 6), { x: s * (l + 0.18), y }),
      LP.ico(0.15, 0, C.rubyHi).translate(s * (l + 0.18), y + up, 0),
    );
  }
  parts.push(at(LP.flower({ color: 0xff7d9c, h: 0.05, r: 0.26, petals: 5 }), { y: h - 0.06 }));
  return LP.merge(parts);
}
export function barrelCactus(seed = 1) {
  const p = [];
  [
    [0, 0, 0.6],
    [0.85, 0.3, 0.42],
    [-0.45, 0.75, 0.34],
  ].forEach(([x, z, r], i) => {
    p.push(
      at(
        lathe(
          [
            [r * 0.7, 0],
            [r, r * 0.6],
            [r * 0.9, r * 1.1],
            [r * 0.4, r * 1.5],
            [0, r * 1.55],
          ],
          12,
          (k) => (k % 2 ? 0x4fa56c : 0xa5d98a),
        ),
        { x, z, ry: seed },
      ),
      LP.ico(r * 0.28, 0, i % 2 ? C.goldHi : 0xff7d9c).translate(x, r * 1.6, z),
    );
  });
  return LP.merge(p);
}
/** 갈대 다발 (foliage) */
export function reeds(seed = 1) {
  const R = LP.rng(seed),
    p = [];
  for (let i = 0; i < 9; i++) {
    const h = R.range(1.2, 2.4),
      x = R.range(-0.7, 0.7),
      z = R.range(-0.7, 0.7),
      w = 0.07,
      l = R.range(-0.4, 0.4);
    p.push(
      tris(
        [
          [x - w, 0, z],
          [x + w, 0, z],
          [x + l, h, z + l],
          [x, 0, z - w],
          [x, 0, z + w],
          [x + l, h, z + l],
        ],
        0x5fa85a,
        { top: 0xc7d978 },
      ),
    );
    if (i % 3 === 0) p.push(LP.cyl(0.09, 0.09, 0.5, 5, 0xa8623c).translate(x + l, h - 0.3, z + l));
  }
  return LP.merge(p);
}
/** 연잎과 연꽃 */
export function lotus(seed = 1, bloom = true) {
  const R = LP.rng(seed),
    p = [];
  for (let i = 0; i < 4; i++) {
    const r = R.range(0.5, 0.95),
      a = i * 1.7 + seed;
    p.push(
      at(LP.paint(new THREE.CircleGeometry(r, 9, 0.3, 5.7).rotateX(-Math.PI / 2), i % 2 ? 0x4fae74 : 0x7cc777), {
        x: Math.cos(a) * 1.05,
        z: Math.sin(a) * 1.05,
        y: 0.02 * i,
      }),
    );
  }
  if (bloom)
    for (let k = 0; k < 2; k++)
      for (let i = 0; i < 7; i++)
        p.push(
          at(LP.ico(0.24, 0, k ? 0xffe3ef : 0xff9dc0), {
            x: Math.cos(i * 0.9 + k * 0.4) * (0.3 - k * 0.12),
            z: Math.sin(i * 0.9 + k * 0.4) * (0.3 - k * 0.12),
            y: 0.2 + k * 0.12,
            sy: 1.3,
            sx: 0.55,
            ry: -(i * 0.9 + k * 0.4),
            rz: -0.5 + k * 0.3,
          }),
        );
  if (bloom) p.push(LP.ico(0.12, 0, C.goldHi).translate(0, 0.42, 0));
  return LP.merge(p);
}
