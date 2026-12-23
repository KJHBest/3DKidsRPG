// 얼음 기둥, 수정, 폭포, 빙산, 설산. 각 함수는 바닥 y=0 기준의 지오메트리 또는 { std, soft?, glow?, hull? } 묶음을 돌려준다.
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { C, PI } from './base.js';

const { cyl, cone, paint, place, merge, roughen, rng } = LP;
/** 비스듬히 잘린 얼음 기둥 하나 */
export function shard(h, r, seed = 1, lo = C.iceLo, hi = C.iceHi) {
  const R = rng(seed),
    g = new THREE.CylinderGeometry(r * 0.62, r, h, 6, 2),
    p = g.attributes.position,
    a = R() * 6;
  for (let i = 0; i < p.count; i++)
    if (p.getY(i) > h * 0.49) p.setY(i, p.getY(i) + (p.getX(i) * Math.cos(a) + p.getZ(i) * Math.sin(a)) * 1.15); // 윗면 사선
  return paint(roughen(g, r * 0.06, seed).translate(0, h / 2, 0), lo, { top: hi, topMix: 1, jitter: 0.1, seed });
}
/** 한 점에서 부챗살처럼 뻗는 얼음 무리 */
export function shardCluster(h, n = 6, seed = 1, lo, hi) {
  const R = rng(seed),
    out = [];
  for (let i = 0; i < n; i++) {
    const k = i ? R.range(0.35, 0.8) : 1,
      a = i * 2.4 + R(),
      t = i ? R.range(0.2, 0.55) : 0.06;
    out.push(
      place(shard(h * k, h * k * 0.15 + 0.1, seed + i, lo, hi), {
        x: Math.cos(a) * h * 0.13 * (i ? 1 : 0),
        z: Math.sin(a) * h * 0.13 * (i ? 1 : 0),
        y: -0.15 * h * k,
        rz: -Math.cos(a) * t,
        rx: Math.sin(a) * t,
      }),
    );
  }
  return { std: merge(out) };
}
/** 육각 수정: 어두운 밑동 → 밝은 끝. soft는 빛나는 끝 */
export function gem(h, seed = 1, lo = C.violet, hi = C.violetHi, n = 5) {
  const R = rng(seed),
    std = [],
    soft = [];
  for (let i = 0; i < n; i++) {
    const k = i ? R.range(0.35, 0.72) : 1,
      a = i * 2.2 + R(),
      H = h * k,
      r = H * 0.13 + 0.08,
      P = {
        x: i ? Math.cos(a) * h * 0.17 : 0,
        z: i ? Math.sin(a) * h * 0.17 : 0,
        y: -0.2,
        rz: i ? -Math.cos(a) * R.range(0.3, 0.6) : R.range(-0.1, 0.1),
        rx: i ? Math.sin(a) * R.range(0.3, 0.6) : 0,
      };
    std.push(
      place(
        merge([
          cyl(r, r * 0.8, H * 0.74, 6, lo, { top: hi, jitter: 0.12, seed: seed + i }),
          place(cone(r, H * 0.26, 6, hi, { top: 0xffffff, topMix: 0.4, jitter: 0.12, seed: i }), { y: H * 0.74 }),
        ]),
        P,
      ),
    );
    if (i < 2)
      soft.push(place(place(cone(r * 0.62, H * 0.17, 6, hi, { top: 0xffffff, jitter: 0.03 }), { y: H * 0.845 }), P)); // 은은히 빛나는 끝
  }
  return { std: merge(std), soft: merge(soft) };
}
/** 벽을 타고 내리다 얼어붙은 폭포 (폭 w, 높이 h, +Z가 앞) */
export function frozenFall(w = 6, h = 12, seed = 1) {
  const R = rng(seed),
    std = [],
    n = Math.round(w * 1.7);
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * w,
      r = R.range(0.35, 0.75),
      z = Math.cos((x / w) * PI) * 0.9 + R.range(-0.2, 0.2),
      full = R() < 0.6,
      H = full ? h : h * R.range(0.35, 0.75);
    if (full)
      std.push(
        paint(
          roughen(new THREE.CylinderGeometry(r, r * R.range(0.7, 1.2), H, 6, 4), 0.14, seed + i).translate(x, H / 2, z),
          0x79b8ee,
          { top: 0xf2fbff, jitter: 0.09, seed: i },
        ),
        place(cone(r * 1.5, R.range(1, 2.2), 6, C.iceHi), { x, z: z + 0.4 }),
      );
    else std.push(place(cone(r, H, 6, 0xf2fbff, { top: 0x8fc6f2, seed: i }), { x, y: h, z: z + 0.3, rx: PI }));
    std.push(
      paint(new THREE.IcosahedronGeometry(r * 1.25, 1).scale(1, 0.6, 1.2).translate(x, h, z - 0.3), C.snowLo, {
        top: C.snow,
      }),
    );
  }
  return { std: merge(std) };
}
/** 빙산: 평평한 윗면 y=0(반지름 r), 물속으로 depth. peak>0이면 뒤쪽에 봉우리 */
export function berg(r = 2.6, depth = 2.6, seed = 1, peak = 0) {
  const R = rng(seed),
    n = 9,
    ring = (k, y, j = 0.12) =>
      Array.from({ length: n }, (_, i) => {
        const a = (i / n) * 2 * PI + seed,
          q = r * k * (1 + LP.noise2(i * 1.7, k * 3, seed) * j);
        return [Math.cos(a) * q, y, Math.sin(a) * q];
      });
  const L = [ring(1, 0), ring(1.08, -0.35), ring(1.02, -0.9), ring(1.25, -1.5), ring(0.5, -depth)],
    top = [],
    side = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    top.push(0, 0, 0, ...L[0][j], ...L[0][i], ...L[0][i], ...L[0][j], ...L[1][j], ...L[0][i], ...L[1][j], ...L[1][i]);
    for (let k = 1; k < 4; k++)
      side.push(...L[k][i], ...L[k][j], ...L[k + 1][j], ...L[k][i], ...L[k + 1][j], ...L[k + 1][i]);
  }
  const mk = (v) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    return g;
  };
  const out = [
    paint(mk(top), C.snow, { jitter: 0.03, seed }),
    paint(mk(side), 0x57a8e8, { top: 0xbfe8fb, jitter: 0.08, seed }),
  ];
  if (peak)
    for (let i = 0; i < 3; i++) {
      const a = seed + 2.2 * i,
        k = i ? R.range(0.4, 0.6) : 1;
      out.push(
        place(
          paint(
            roughen(new THREE.ConeGeometry(r * 0.52 * (i ? 0.8 : 1), peak * k, 6, 2), r * 0.06, seed + i).translate(
              0,
              (peak * k) / 2 - 0.1,
              0,
            ),
            0x86c2ee,
            { top: C.snow, jitter: 0.08, seed: i },
          ),
          { x: Math.cos(a) * r * 0.45, z: Math.sin(a) * r * 0.45 },
        ),
      );
    }
  return merge(out);
}
/** 빙하 아치: 안쪽 폭 w, 높이 h */
export function iceArch(w = 16, h = 11, seed = 1) {
  const n = 11,
    out = [],
    R = rng(seed);
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * PI,
      thick = 1.5 + Math.abs(Math.cos(a)) * 1.5;
    out.push(
      place(
        paint(roughen(new THREE.IcosahedronGeometry(1, 0).scale(thick, 1.9, thick * 0.9), 0.22, seed + i), C.iceLo, {
          top: C.iceHi,
          jitter: 0.12,
          seed: i,
          up: C.snow,
          upLimit: 0.75,
        }),
        { x: Math.cos(a) * (w / 2 + 1), y: Math.sin(a) * h, z: R.range(-0.4, 0.4), rz: a },
      ),
    );
  }
  for (let i = 0; i < 8; i++)
    out.push(
      place(cone(0.3, R.range(1, 2.2), 5, C.iceHi), {
        x: R.range(-w * 0.3, w * 0.3),
        y: h * 0.93,
        z: R.range(-0.5, 0.5),
        rx: PI,
      }),
    );
  return { std: merge(out) };
}
/** 속에 불꽃을 품은 얼음 등 */
export const iceLamp = (h = 2.6) => ({
  std: merge([
    cyl(0.55, 0.75, 0.4, 6, C.snow),
    cyl(0.2, 0.34, h * 0.5, 6, 0x8f9fe8).translate(0, 0.3, 0),
    ...[0, 1, 2, 3, 4].map((i) =>
      place(shard(h * 0.45, 0.16, i, 0x9fc4f6, C.iceHi), {
        x: Math.cos(i * 1.257) * 0.36,
        z: Math.sin(i * 1.257) * 0.36,
        y: h * 0.46,
        rz: -Math.cos(i * 1.257) * 0.2,
        rx: Math.sin(i * 1.257) * 0.2,
      }),
    ),
  ]),
  soft: cone(0.36, 1.15, 6, C.warm, { top: C.warmHi, jitter: 0 }).translate(0, h * 0.54, 0),
  hull: cyl(0.4, 0.6, h, 6, 0),
});
/** 얼어붙은 3단 분수 */
export function frozenFountain() {
  const std = [cyl(4.2, 4.6, 0.8, 12, 0xa9b9f4, { up: 0xb8e6fb })];
  for (const [y, r, h] of [
    [0.7, 0.8, 2.6],
    [3.2, 0.5, 2],
  ])
    std.push(
      cyl(r * 0.8, r, h, 8, 0xc4d0ff).translate(0, y, 0),
      cyl(r * 3.1, r * 1.1, 0.6, 10, 0xd9e2ff).translate(0, y + h - 0.2, 0),
    );
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * 2 * PI;
    std.push(place(cone(0.3, 2.4, 5, C.iceHi), { x: Math.cos(a) * 2.35, z: Math.sin(a) * 2.35, y: 3.4, rx: PI }));
    if (i % 2)
      std.push(place(cone(0.2, 1.5, 5, C.iceHi), { x: Math.cos(a) * 1.45, z: Math.sin(a) * 1.45, y: 5.2, rx: PI }));
  }
  std.push(shard(2.4, 0.5, 4, 0x8cc9f2, 0xffffff).translate(0, 5.3, 0));
  return { std: merge(std), hull: cyl(4.2, 4.6, 0.8, 10, 0) };
}
/** 원경의 뾰족한 설산 */
export function peak(r, h, seed, lo = 0x6f6cb4, hi = 0xcfcbf4) {
  const g = new THREE.ConeGeometry(r, h, 9, 5, true),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / h + 0.5,
      a = Math.atan2(p.getZ(i), p.getX(i)),
      k = 1 + LP.noise2(Math.cos(a) * 2 + seed, Math.sin(a) * 2 + y * 3, seed) * 0.42 * (1 - y);
    p.setXYZ(
      i,
      p.getX(i) * k,
      p.getY(i) + LP.noise2(a * 1.4, y * 5, seed + 3) * h * 0.05 * (y > 0.95 ? 0 : 1),
      p.getZ(i) * k,
    );
  }
  g.translate(0, h / 2, 0);
  return paint(g, lo, { top: hi, topMix: 1, jitter: 0.07, seed });
}
