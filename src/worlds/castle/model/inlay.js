// 바닥에 박아 넣는 납작한 무늬: 별, 초승달, 보름달, 왕관, 별자리. 모두 윗면이 위를 보고 북쪽(-Z)이 무늬의 위쪽이다
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';

const TAU = Math.PI * 2;
const T = 0.05; // 두께

const lay = (g) => g.rotateX(-Math.PI / 2).translate(0, T / 2, 0);
export const starPts = (r, inner = 0.46, n = 5) =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = Math.PI / 2 + (i / (n * 2)) * TAU;
    const k = i % 2 ? r * inner : r;
    return [Math.cos(a) * k, Math.sin(a) * k];
  });
/** 또렷한 별 판 */
export const flatStar = (r, color, inner = 0.46, n = 5) => lay(LP.extrude(starPts(r, inner, n), T, color, { jitter: 0.02 }));
export const flatDisc = (r, color, n = 24) => LP.cyl(r, r, T, n, color, { jitter: 0.02 });
/** 테두리 고리 */
export const flatRing = (r0, r1, color, n = 32) =>
  LP.paint(new THREE.RingGeometry(r0, r1, n).toNonIndexed(), color, { jitter: 0.02 }).rotateX(-Math.PI / 2).translate(0, T, 0);
export function flatMoon(r, color) {
  const pts = [];
  for (let i = 0; i <= 12; i++) {
    const a = -1.95 + (i / 12) * 3.9;
    pts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  for (let i = 12; i >= 0; i--) {
    const a = -1.62 + (i / 12) * 3.24;
    pts.push([Math.cos(a) * r * 0.78 - r * 0.36, Math.sin(a) * r * 0.86]);
  }
  return lay(LP.extrude(pts, T, color, { jitter: 0.02 }));
}
/** 두 점을 잇는 가는 띠 */
export function flatLine(a, b, w, color) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  return LP.place(LP.box(w, T, Math.hypot(dx, dz), color, { jitter: 0 }), {
    x: (a[0] + b[0]) / 2,
    z: (a[1] + b[1]) / 2,
    ry: Math.atan2(dx, dz),
  });
}
/** 별자리: 점들을 잇고 점마다 별 */
export function constellation(pts, { w = 0.14, r = 0.7, color = 0xfff0c8, line = 0xa9b4f4, close = false } = {}) {
  const parts = [];
  const n = pts.length;
  for (let i = 0; i < (close ? n : n - 1); i++) parts.push(flatLine(pts[i], pts[(i + 1) % n], w, line));
  pts.forEach(([x, z], i) => parts.push(flatStar(r * (i % 3 === 0 ? 1.3 : 0.9), color).translate(x, 0.012, z)));
  return LP.merge(parts);
}
const crownPts = (w, h, grow = 0) => {
  const x = w / 2 + grow;
  const top = h / 2 + grow;
  const low = -h / 2 - grow;
  return [
    [-x * 0.84, low],
    [x * 0.84, low],
    [x * 1.04, top * 0.62],
    [x * 0.5, -h * 0.06 + grow],
    [0, top * 1.12],
    [-x * 0.5, -h * 0.06 + grow],
    [-x * 1.04, top * 0.62],
  ];
};
/** 왕관 문장: 짙은 테두리 위에 금빛 왕관과 보석 */
export function crownCrest(w = 7, { gold = 0xffc83c, light = 0xffe9a0, dark = 0x3a3c86 } = {}) {
  const h = w * 0.7;
  const x = w / 2;
  const top = h / 2;
  return LP.merge([
    lay(LP.extrude(crownPts(w, h, w * 0.055), T, dark, { jitter: 0 })),
    lay(LP.extrude(crownPts(w, h), T, gold, { jitter: 0.02 })).translate(0, 0.025, 0),
    LP.box(w * 0.8, T, h * 0.13, light, { jitter: 0 }).translate(0, 0.05, h * 0.36),
    ...[
      [-x * 1.04, -top * 0.62 - 0.3],
      [0, -top * 1.12 - 0.3],
      [x * 1.04, -top * 0.62 - 0.3],
    ].flatMap(([dx, dz]) => [
      flatDisc(w * 0.1, dark, 14).translate(dx, 0, dz),
      flatDisc(w * 0.072, light, 14).translate(dx, 0.03, dz),
    ]),
    ...[-1, 0, 1].map((s) =>
      LP.place(LP.box(w * 0.085, T, w * 0.085, s ? 0xff5c86 : 0x5cc8ff, { jitter: 0 }), {
        x: s * w * 0.22,
        y: 0.06,
        z: h * 0.13,
        ry: Math.PI / 4,
      }),
    ),
  ]);
}
