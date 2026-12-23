// 덤불·잎 식물 [foliage]
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { P, PI, TAU, blade, geoFrom, limb, sway } from './shape.js';

export function fern(o = {}) {
  const { n = 6, len = 1.3, seed = 1, color = P.leafMid, top = P.leafTop } = o,
    R = LP.rng(seed),
    p = [];
  for (let i = 0; i < n; i++)
    p.push(
      LP.place(
        blade({
          len: len * R.range(0.75, 1.1),
          w: 0.2,
          arch: 0.75,
          droop: 0.85,
          seg: 5,
          notch: 0.45,
          color,
          top,
          seed: i,
        }),
        { ry: (i / n) * TAU + R() * 0.4 },
      ),
    );
  return LP.merge(p);
}
/** 코끼리귀: 하트 모양의 거대한 잎 */
export function elephantEar(o = {}) {
  const { n = 5, s = 1, seed = 1, color = P.leaf, top = 0x5fd08a } = o,
    R = LP.rng(seed),
    p = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + R() * 0.5,
      h = s * R.range(0.9, 1.7),
      d = s * R.range(0.5, 0.9),
      hot = o.heart && i % 2;
    p.push(
      LP.place(
        limb(
          [
            [0, 0, 0],
            [0, h * 0.7, d * 0.4],
            [0, h, d],
          ],
          0.05 * s,
          0.03 * s,
          0x5a9a5a,
          { sides: 3, seg: 2 },
        ),
        { ry: a },
      ),
    );
    p.push(
      LP.place(
        blade({
          len: 1.5 * s,
          w: 0.62 * s,
          arch: 0.16 * s,
          droop: 0.75 * s,
          fold: 0.22,
          seg: 4,
          tipPow: 0.6,
          base: 0.2,
          color: hot ? P.magenta : color,
          top: hot ? 0xffa8cc : top,
          seed: i,
        }).translate(0, h, d - 0.35 * s),
        { ry: a },
      ),
    );
  }
  return LP.merge(p);
}
/** 헬리코니아: 지그재그 마젠타 꽃 */
export function heliconia(o = {}) {
  const { h = 2, seed = 1, color = P.magenta, tip = 0xffc04d } = o,
    R = LP.rng(seed),
    p = [];
  for (let k = 0; k < 2; k++) {
    const hh = h * (1 - k * 0.3),
      x = k * 0.35,
      parts = [
        limb(
          [
            [0, 0, 0],
            [0.05, hh * 0.6, 0],
            [0, hh, 0],
          ],
          0.05,
          0.03,
          0x4a9a58,
          { sides: 4, seg: 3 },
        ),
      ];
    for (let i = 0; i < 5; i++)
      parts.push(
        LP.place(LP.cone(0.11, 0.62 - i * 0.06, 4, color, { top: tip }), {
          y: hh * (0.55 + i * 0.1),
          rz: (i % 2 ? 1 : -1) * 1.05,
          x: (i % 2 ? -1 : 1) * 0.03,
        }),
      );
    p.push(LP.place(LP.merge(parts), { x, z: k * 0.2, ry: R() * 3 }));
  }
  for (let i = 0; i < 4; i++)
    p.push(
      LP.place(
        blade({
          len: h * 0.75,
          w: 0.24,
          arch: h * 0.62,
          droop: 0.7,
          seg: 4,
          color: P.leafMid,
          top: P.leafTop,
          seed: i,
        }),
        { ry: i * 1.57 + R() },
      ),
    );
  return LP.merge(p);
}
/** 늘어진 이끼 덩굴 커튼 [foliage]. y=0에서 아래로 */
export function hangingVines(o = {}) {
  const { w = 4, len = 5, n = 6, seed = 1, flower = null } = o,
    R = LP.rng(seed),
    p = [];
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1 || 1) - 0.5) * w,
      l = len * R.range(0.45, 1),
      z = R.range(-0.3, 0.3);
    p.push(
      limb(
        [
          [x, 0, z],
          [x + R.range(-0.2, 0.2), -l * 0.5, z],
          [x, -l, z],
        ],
        0.05,
        0.03,
        0x3f8f5a,
        { sides: 3, seg: 3 },
      ),
    );
    const m = Math.round(l * 1.25);
    for (let k = 0; k < m; k++)
      p.push(
        LP.place(
          blade({
            len: 0.55,
            w: 0.16,
            arch: 0.05,
            droop: 0.3,
            seg: 2,
            color: P.leafMid,
            top: k % 3 ? P.leafTop : 0x5fd08a,
            seed: k,
          }),
          { x, y: (-l * (k + 0.6)) / m, z, ry: k * 2.2 },
        ),
      );
    if (flower && i % 2) p.push(LP.place(LP.cone(0.2, 0.42, 5, flower, { top: P.magentaTop }), { x, y: -l - 0.25, z }));
  }
  return sway(LP.merge(p), (x, y) => Math.min(1.4, -y * 0.2));
}
/** 원숭이꼬리 덩굴: 끝이 돌돌 말린다 [std]. 위에서 매달림 */
export function monkeyTail(o = {}) {
  const { len = 3.5, r = 0.9, turns = 1.6, color = 0x9a5f6e, top = 0xd98a7a } = o,
    pts = [
      [0, 0, 0],
      [0.05, -len * 0.5, 0],
    ],
    n = 14;
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      a = PI + t * turns * TAU,
      k = r * (1 - t * 0.82);
    pts.push([r + Math.cos(a) * k, -len + Math.sin(a) * k, t * 0.12]);
  }
  const g = limb(pts, 0.2, 0.07, top, { sides: 5, seg: 34, top: color, jitter: 0.12 }),
    tuft = LP.ico(0.2, 0, P.magentaTop).translate(r, -len, 0.15);
  return LP.merge([g, tuft]);
}
/** 작은 꽃 무더기 [foliage] */
export function flowerPatch(o = {}) {
  const { n = 7, color = P.magenta, top = P.magentaTop, center = 0xffe27a, seed = 1, rad = 0.9 } = o,
    R = LP.rng(seed),
    v = [],
    c = [];
  for (let i = 0; i < n; i++) {
    const a = R() * TAU,
      d = Math.sqrt(R()) * rad,
      x = Math.cos(a) * d,
      z = Math.sin(a) * d,
      h = R.range(0.35, 0.75),
      k = R.range(0.13, 0.2);
    c.push(
      LP.paint(
        geoFrom([x - k * 0.4, h + 0.06, z + k * 0.25, x + k * 0.4, h + 0.06, z + k * 0.25, x, h + 0.06, z - k * 0.45]),
        center,
      ),
    );
    v.push(x - 0.03, 0, z, x + 0.03, 0, z, x, h, z);
    for (let q = 0; q < 5; q++) {
      const b = (q / 5) * TAU + a,
        w = 0.5;
      c.push(
        LP.paint(
          geoFrom([
            x,
            h,
            z,
            x + Math.cos(b + w) * k,
            h + 0.05,
            z + Math.sin(b + w) * k,
            x + Math.cos(b) * k * 1.7,
            h + 0.02,
            z + Math.sin(b) * k * 1.7,
            x,
            h,
            z,
            x + Math.cos(b) * k * 1.7,
            h + 0.02,
            z + Math.sin(b) * k * 1.7,
            x + Math.cos(b - w) * k,
            h + 0.05,
            z + Math.sin(b - w) * k,
          ]),
          q % 2 ? color : top,
          { seed: i + q },
        ),
      );
    }
  }
  return LP.merge([LP.paint(geoFrom(v), 0x3f9a62), ...c]);
}
