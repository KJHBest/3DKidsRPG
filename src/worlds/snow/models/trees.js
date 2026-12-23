// 눈 쌓인 나무와 덤불. 각 함수는 바닥 y=0 기준의 지오메트리 또는 { std, soft?, glow?, hull? } 묶음을 돌려준다.
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { beam, C, PI } from './base.js';

const { cyl, ico, extrude, paint, place, merge, roughen, rng } = LP;
/** 눈을 두툼하게 인 전나무: 어두운 잎 층 위에 흰 눈 지붕 */
export function snowPine(h = 6, seed = 1, o = {}) {
  const R = rng(seed),
    n = o.layers ?? (h > 7 ? 5 : 4),
    r = o.r ?? h * 0.27,
    leaf = o.leaf ?? R.pick([0x4a7fa6, 0x53719f, 0x3f8090]),
    parts = [cyl(h * 0.03, h * 0.05, h * 0.26, 5, C.woodLo)];
  for (let i = 0; i < n; i++) {
    const k = i / n,
      rr = r * (1 - k * 0.76),
      hh = h * 0.36,
      y = h * (0.15 + k * 0.62),
      tilt = R.range(-0.05, 0.05),
      ry = R() * 6;
    parts.push(
      place(
        paint(roughen(new THREE.ConeGeometry(rr, hh, 8), rr * 0.07, seed + i).translate(0, hh / 2, 0), leaf, {
          top: 0x86b7d0,
          topMix: 0.5,
          jitter: 0.09,
          seed: seed + i,
        }),
        { y, ry, rz: tilt },
      ),
    );
    parts.push(
      place(
        paint(
          roughen(new THREE.ConeGeometry(rr * 0.84, hh * 0.72, 8, 1, true), rr * 0.09, seed + i + 9).translate(
            0,
            hh * 0.36,
            0,
          ),
          C.snowLo,
          { top: C.snow, topMix: 1, jitter: 0.03, seed },
        ),
        { y: y + hh * 0.3, ry: ry + 0.4, rz: tilt },
      ),
    );
  }
  return { std: merge(parts) };
}
/** 가지만 남은 서리 나무 (보랏빛 숲의 리듬용) */
export function frostTree(h = 5, seed = 1) {
  const R = rng(seed),
    parts = [cyl(h * 0.03, h * 0.06, h * 0.6, 6, 0x7b6aa0, { top: 0xb5a8dc })];
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4 + R(),
      y0 = h * R.range(0.3, 0.58),
      L = h * R.range(0.28, 0.45),
      up = R.range(0.5, 0.9);
    const e = [Math.cos(a) * L, y0 + L * up, Math.sin(a) * L];
    parts.push(beam([0, y0, 0], e, h * 0.014, 0x9688c4, 4));
    parts.push(
      paint(
        roughen(new THREE.IcosahedronGeometry(h * R.range(0.1, 0.17), 0).scale(1.3, 0.8, 1.3), 0.08, i).translate(...e),
        0xc9b9f2,
        { top: C.snow },
      ),
    );
  }
  parts.push(
    paint(
      roughen(new THREE.IcosahedronGeometry(h * 0.2, 1).scale(1.2, 0.8, 1.2), h * 0.02, seed).translate(0, h * 0.72, 0),
      0xb9a8ea,
      { top: C.snow },
    ),
  );
  return { std: merge(parts) };
}
/** 마을 한가운데 소원나무: 전구를 두른 초대형 전나무 */
export function wishTree() {
  const h = 17,
    t = snowPine(h, 5, { layers: 6, r: 5, leaf: 0x3f7a92 }),
    glow = [],
    R = rng(8),
    cols = [0xffb060, 0xff8f9e, 0x9fe4ff, 0xffe08a];
  for (let i = 0; i < 64; i++) {
    const k = i / 64,
      a = k * 6.28 * 6.5,
      y = h * (0.2 + k * 0.7),
      rr = 5 * (1 - k * 0.9) * 0.93 + 0.12;
    glow.push(ico(0.19 + R() * 0.07, 0, cols[i % 4]).translate(Math.cos(a) * rr, y, Math.sin(a) * rr));
  }
  const s = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 2 * PI + PI / 2,
      k = i % 2 ? 0.5 : 1.15;
    s.push([Math.cos(a) * k, Math.sin(a) * k]);
  }
  glow.push(extrude(s, 0.35, 0xffd76a, { bevel: 0.08 }).translate(0, h * 1.02 + 0.8, 0));
  return { std: t.std, glow: merge(glow), hull: cyl(1.2, 1.7, 6, 7, 0) };
}
/** 눈을 인 겨울 열매 덤불 */
export function berryBush(seed = 1, berry = 0xff7a4a) {
  const R = rng(seed),
    parts = [];
  for (let i = 0; i < 3; i++) {
    const r = R.range(0.45, 0.75),
      x = (i - 1) * 0.6,
      z = R.range(-0.25, 0.25);
    parts.push(
      paint(roughen(new THREE.IcosahedronGeometry(r, 1), 0.07, seed + i).translate(x, r * 0.55, z), 0x3f8a8c, {
        top: C.snow,
        topMix: 0.5,
        seed: i,
      }),
    );
    for (let k = 0; k < 5; k++) {
      const a = R.range(0.2, 2.9),
        h = R.range(0.1, 0.75);
      parts.push(ico(0.13, 0, berry).translate(x + Math.cos(a) * r * 0.95, r * h + 0.1, z + Math.sin(a) * r * 0.9));
    }
  }
  return merge(parts);
}
/** 눈모자를 쓴 그루터기 */
export const stump = (seed = 1) =>
  merge([
    cyl(0.42, 0.55, 0.6, 7, C.wood, { seed }),
    paint(
      roughen(new THREE.IcosahedronGeometry(0.52, 1), 0.05, seed).scale(1, 0.45, 1).translate(0.05, 0.66, 0),
      C.snowLo,
      { top: C.snow, topMix: 1 },
    ),
  ]);
