// 나무집 마을 소품
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { P, PI, TAU, blade, geoFrom, lathe, limb } from './shape.js';

/** 원형 나무 갑판. 윗면 y=0 [std] */
export function deck(r = 5, seed = 1, gap = null) {
  const p = [],
    n = 16,
    step = 0.86;
  for (let z = -r + step / 2; z < r; z += step) {
    const e = Math.abs(z) + step / 2,
      w = 2 * Math.sqrt(Math.max(0, r * r * 1.02 - e * e));
    if (w < 0.8) continue;
    const k = Math.round(z * 7 + seed);
    p.push(
      LP.box(w, 0.26, step * 0.95, [0xc99560, 0xb9834f, 0xd6a670][((k % 3) + 3) % 3], {
        jitter: 0.06,
        seed: k,
      }).translate(((k * 37) % 5) * 0.03, -0.26, z),
    );
  }
  p.push(
    lathe(
      [
        [r * 0.7, -0.85],
        [r * 0.95, -0.55],
        [r * 1.02, -0.3],
        [r * 1.02, -0.04],
        [r * 0.9, -0.03],
      ],
      n,
      0x7a523a,
      { top: 0xa87850 },
    ),
  );
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    if (gap?.some(([g, w]) => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < w)) continue;
    const x = Math.cos(a) * r * 0.97,
      z = Math.sin(a) * r * 0.97;
    p.push(LP.cyl(0.09, 0.12, 1.25, 5, 0x8a5a3c, { top: 0xc99560 }).translate(x, 0, z));
    const a2 = ((i + 1) / n) * TAU;
    if (gap?.some(([g, w]) => Math.abs(Math.atan2(Math.sin(a2 - g), Math.cos(a2 - g))) < w)) continue;
    for (const y of [0.55, 1.05])
      p.push(
        limb(
          [
            [x, y, z],
            [Math.cos(a + 0.196) * r * 0.95, y - 0.12, Math.sin(a + 0.196) * r * 0.95],
            [Math.cos(a2) * r * 0.97, y, Math.sin(a2) * r * 0.97],
          ],
          0.045,
          0.045,
          P.rope,
          { sides: 3, seg: 2 },
        ),
      );
  }
  return LP.merge(p);
}
/** 도토리 모양 나무집. 문은 +Z [std]. 창문 불빛은 hutGlow */
export function hut(o = {}) {
  const { r = 1.7, h = 2.1, wall = 0xe8c998, roof = 0x2f9a6e, roofTop = 0xa6e070, seed = 1 } = o;
  const p = [
    lathe(
      [
        [r * 0.86, 0],
        [r, h * 0.5],
        [r * 0.9, h],
      ],
      10,
      wall,
      { top: 0xfff0cf, seed },
    ),
    LP.cyl(r * 1.02, r * 1.05, 0.2, 10, 0x96693f),
  ];
  for (let l = 0; l < 3; l++)
    for (let i = 0; i < 9; i++)
      p.push(
        LP.place(
          blade({
            len: r * (1.25 - l * 0.27),
            w: 0.46 * r * (1 - l * 0.2),
            arch: 0.15,
            droop: r * (0.95 - l * 0.15),
            fold: -0.18,
            seg: 3,
            tipPow: 0.55,
            base: 0.3,
            color: roof,
            top: roofTop,
            seed: i + l,
          }).translate(0, 0, r * 0.12),
          { y: h + 0.55 * r + l * 0.32 * r, ry: ((i + l * 0.5) / 9) * TAU },
        ),
      );
  p.push(
    LP.cone(r * 1.15, r * 1.15, 9, 0x23705a).translate(0, h - 0.12, 0),
    LP.cone(r * 0.42, r * 0.5, 7, roof, { top: roofTop }).translate(0, h + r * 1.1, 0),
    LP.ico(0.24, 0, P.magentaTop).translate(0, h + r * 1.62, 0),
  );
  p.push(
    LP.place(LP.cyl(0.58, 0.58, 0.24, 10, 0x8a5a3c).translate(0, -0.12, 0), { y: 0.72, z: r * 0.93, rx: PI / 2 }),
    LP.box(1.16, 0.75, 0.24, 0x8a5a3c).translate(0, 0, r * 0.9),
    LP.place(LP.cyl(0.42, 0.42, 0.3, 10, 0x4a3436).translate(0, -0.15, 0), { y: 0.72, z: r * 0.94, rx: PI / 2 }),
    LP.box(0.84, 0.7, 0.3, 0x4a3436).translate(0, 0.02, r * 0.9),
  );
  return LP.merge(p);
}
export const hutGlow = (r = 1.7) =>
  LP.merge(
    [-1, 1].map((s) =>
      LP.place(LP.cyl(0.26, 0.26, 0.1, 8, 0xffd27a).translate(0, -0.05, 0), {
        x: Math.sin(s * 0.95) * r * 0.97,
        y: 1.25,
        z: Math.cos(s * 0.95) * r * 0.97,
        ry: s * 0.95,
        rx: PI / 2,
      }),
    ),
  );
/** 꽃초롱 등불(매달림): {frame[std], bulb[softglow]} */
export const lantern = () => ({
  frame: LP.merge([
    LP.cyl(0.02, 0.02, 0.7, 4, 0x4a9a58).translate(0, -0.7, 0),
    ...Array.from({ length: 5 }, (_, i) =>
      LP.place(blade({ len: 0.5, w: 0.17, arch: 0.1, droop: 0.55, seg: 3, color: P.magenta, top: P.magentaTop }), {
        y: -0.62,
        ry: (i * TAU) / 5,
      }),
    ),
  ]),
  bulb: LP.place(LP.ico(0.24, 1, 0xf2ff9a), { y: -0.92, sy: 1.25 }),
});
/** 해먹 [std] 길이 4 */
export function hammock() {
  const s = [],
    q = (u, v) => [(u - 0.5) * 4, 1.5 - Math.sin(u * PI) * 0.9 + Math.abs(v) * 0.35, v * 0.65 * Math.sin(u * PI)];
  for (let i = 0; i < 8; i++)
    for (const [a, b] of [
      [-1, 0],
      [0, 1],
    ]) {
      const A = q(i / 8, a),
        B = q((i + 1) / 8, a),
        C = q(i / 8, b),
        D = q((i + 1) / 8, b);
      s.push(...A, ...C, ...B, ...B, ...C, ...D, ...A, ...B, ...C, ...B, ...D, ...C);
    }
  const g = LP.paint(geoFrom(s), P.magenta, { top: 0xffc9a0, jitter: 0.14 });
  return LP.merge([
    g,
    LP.cyl(0.1, 0.13, 1.8, 5, 0x8a5a3c).translate(-2.05, 0, 0),
    LP.cyl(0.1, 0.13, 1.8, 5, 0x8a5a3c).translate(2.05, 0, 0),
  ]);
}

/** 뗏목: 통나무 + 잎사귀 돛 [std] */
export function raft() {
  const p = [];
  for (let i = 0; i < 6; i++)
    p.push(
      LP.place(
        LP.cyl(0.33, 0.33, 5 + (i % 2) * 0.5, 7, i % 2 ? P.wood : 0xc08a58, { jitter: 0.08, seed: i }).translate(
          0,
          -2.6,
          0,
        ),
        { x: (i - 2.5) * 0.64, y: 0, rx: PI / 2 },
      ),
    );
  for (const z of [-1.6, 1.6]) p.push(LP.box(4.1, 0.16, 0.34, 0x8a5a3c).translate(0, 0.26, z));
  p.push(
    LP.cyl(0.09, 0.13, 5.2, 6, 0x8a5a3c),
    LP.place(LP.cyl(0.06, 0.06, 3, 5, 0x8a5a3c).translate(0, -1.5, 0), { y: 4.6, rz: PI / 2 }),
  );
  const s = [];
  for (let k = 0; k < 5; k++)
    for (let j = 0; j < 2; j++) {
      const w = (t) => 1.45 - Math.pow(Math.abs(t - 0.35), 1.6) * 0.9,
        y = (t) => 4.55 - t * 3.3,
        z = (t) => Math.sin(t * PI) * 0.7,
        a = k / 5,
        b = (k + 1) / 5,
        x0 = j ? 0 : -1,
        x1 = j ? 1 : 0;
      const q = (t, x) => [x * w(t), y(t), 0.15 + z(t) * (1 - Math.abs(x) * 0.35)];
      s.push(
        ...q(a, x0),
        ...q(b, x0),
        ...q(a, x1),
        ...q(a, x1),
        ...q(b, x0),
        ...q(b, x1),
        ...q(a, x0),
        ...q(a, x1),
        ...q(b, x0),
        ...q(a, x1),
        ...q(b, x1),
        ...q(b, x0),
      );
    }
  p.push(
    LP.paint(geoFrom(s), 0xf0d48a, { top: 0xfff3cf, jitter: 0.06 }),
    LP.place(LP.ico(0.55, 1, P.magentaTop), { y: 3, z: 0.86, sz: 0.18 }),
  );
  p.push(
    LP.place(LP.bevelBox(1, 0.8, 0.9, 0.08, 0xc98a52), { x: 1.1, y: 0.3, z: 1.3, ry: 0.3 }),
    LP.place(LP.cyl(0.4, 0.36, 0.7, 8, 0x9a6238), { x: -1.2, y: 0.3, z: 1.2 }),
  );
  return LP.merge(p);
}
