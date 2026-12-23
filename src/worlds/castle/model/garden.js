// 장미 정원: 장미, 울타리, 토피어리, 꽃 화단. 함수는 모두 '바닥 y=0, 정면 +Z' 지오메트리를 돌려준다.
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { C } from './masonry.js';

const { cyl, cone, ico, place, merge, paint, bevelBox } = LP;
const TAU = Math.PI * 2;

/** 겹꽃잎 장미 송이 (중심이 y=0) */
export function roseBloom(r = 0.5, color = C.rose, light = C.roseLt, low = false) {
  const parts = [],
    rows = [
      [6, 0.62, -0.06, 0.95],
      [5, 0.4, 0.14, 0.5],
      [3, 0.18, 0.3, 0.18],
    ];
  rows.forEach(([n, rad, y, tilt], k) => {
    for (let i = 0; i < n; i++)
      parts.push(
        place(
          paint(
            (low
              ? new THREE.OctahedronGeometry(r * (0.7 - k * 0.1), 0)
              : new THREE.IcosahedronGeometry(r * (0.62 - k * 0.1), 0)
            ).scale(1, 1.15, 0.3),
            color,
            { top: light, topMix: 0.75 - k * 0.2, seed: i + k * 7 },
          )
            .translate(0, r * 0.3, 0)
            .rotateX(tilt),
          { y: y * r, ry: (i / n) * TAU + k * 0.5 },
        ).translate(
          Math.sin((i / n) * TAU + k * 0.5) * rad * r * 0.7,
          0,
          Math.cos((i / n) * TAU + k * 0.5) * rad * r * 0.7,
        ),
      );
  });
  return merge(parts);
}
/** 집채만 한 장미나무: 휘어진 가시 줄기 + 거대한 송이 */
export function giantRose(h = 7, r = 1.5, o = {}) {
  const R = LP.rng(o.seed ?? 1),
    V = (x, y, z) => new THREE.Vector3(x, y, z),
    bend = o.bend ?? 1.2,
    c = new THREE.CatmullRomCurve3([
      V(0, -0.4, 0),
      V(bend * 0.9, h * 0.3, 0.2),
      V(-bend * 0.3, h * 0.65, -0.2),
      V(bend * 0.4, h, 0),
    ]);
  const parts = [paint(new THREE.TubeGeometry(c, 14, 0.2 + r * 0.09, 6), 0x2f7a5c, { top: 0x5cb884, jitter: 0.08 })];
  for (let i = 0; i < 9; i++) {
    const p = c.getPoint(0.1 + i * 0.09),
      a = R() * TAU;
    parts.push(
      place(cone(0.1, 0.5, 4, 0xd8c8f0), {
        x: p.x + Math.cos(a) * 0.3,
        y: p.y,
        z: p.z + Math.sin(a) * 0.3,
        rz: -Math.cos(a) * 1.3,
        rx: Math.sin(a) * 1.3,
      }),
    );
  }
  for (let i = 0; i < 4; i++) {
    const p = c.getPoint(0.3 + i * 0.16),
      a = i * 2.4 + (o.seed ?? 0);
    parts.push(
      place(
        paint(
          new THREE.IcosahedronGeometry(1, 0).scale(r * 0.75, r * 0.1, r * 0.36).translate(r * 0.75, 0, 0),
          0x2f8a68,
          { top: 0x74cf96, seed: i },
        ),
        { x: p.x, y: p.y, z: p.z, ry: a, rz: 0.4 },
      ),
    );
  }
  parts.push(
    cone(r * 0.55, r * 0.8, 6, 0x3f9a70)
      .rotateX(Math.PI)
      .translate(bend * 0.4, h + r * 0.15, 0),
    place(roseBloom(r, o.color ?? C.rose, o.light ?? C.roseLt), {
      x: bend * 0.4,
      y: h + r * 0.2,
      rx: o.tilt ?? 0.5,
      rz: -0.15,
    }),
  );
  return merge(parts);
}
/** 다듬은 생울타리 (길이 X) */
export function hedge(len, h = 2.4, d = 1.7, seed = 1) {
  const g = LP.roughen(
    new THREE.BoxGeometry(len, h, d, Math.max(1, Math.round(len / 1.3)), Math.max(2, Math.round(h / 1.1)), 2),
    0.13,
    seed,
  ).translate(0, h / 2 - 0.1, 0);
  return paint(g, 0x245f62, { top: C.hedgeLt, topMix: 0.75, jitter: 0.1, seed, up: 0x7fcb95, upLimit: 0.8 });
}
/** 토피어리: 왕관 쓴 슬라임 */
export function topiarySlime(s = 1) {
  const leaf = (g, k) =>
    paint(LP.roughen(g, 0.06 * s, k), 0x2a7466, { top: 0x7cc98e, topMix: 0.8, jitter: 0.1, seed: k });
  const parts = [
    cyl(1.2 * s, 1.45 * s, 0.7 * s, 8, C.stoneLt),
    cyl(1.35 * s, 1.35 * s, 0.18 * s, 8, C.trim).translate(0, 0.7 * s, 0),
    leaf(new THREE.IcosahedronGeometry(1.35 * s, 2).scale(1, 0.85, 1), 3).translate(0, 1.95 * s, 0),
  ];
  for (const x of [-1, 1])
    parts.push(
      ico(0.15 * s, 1, 0x1f2f4c).translate(x * 0.45 * s, 2.15 * s, 1.24 * s),
      ico(0.18 * s, 0, C.rose).translate(x * 0.8 * s, 1.85 * s, 1.05 * s),
    );
  for (let i = 0; i < 5; i++)
    parts.push(
      place(cone(0.2 * s, 0.6 * s, 4, C.gold), {
        x: Math.cos(i * 1.257) * 0.45 * s,
        z: Math.sin(i * 1.257) * 0.45 * s,
        y: 3.05 * s,
      }),
    );
  parts.push(cyl(0.56 * s, 0.52 * s, 0.26 * s, 8, C.gold).translate(0, 2.92 * s, 0));
  return merge(parts);
}
/** 토피어리: 체스 말(기사) */
export function topiaryKnight(s = 1) {
  const leaf = (g, k) =>
    paint(LP.roughen(g, 0.05 * s, k), 0x2a7466, { top: 0x7cc98e, topMix: 0.8, jitter: 0.1, seed: k });
  const parts = [
    cyl(1.1 * s, 1.35 * s, 0.7 * s, 8, C.stoneLt),
    leaf(new THREE.CylinderGeometry(0.75 * s, 1.1 * s, 0.7 * s, 9, 1), 1).translate(0, 1 * s, 0),
    leaf(new THREE.CylinderGeometry(0.5 * s, 0.8 * s, 1.7 * s, 8, 3), 2)
      .rotateX(-0.12)
      .translate(0, 2.1 * s, 0),
    place(leaf(new THREE.BoxGeometry(0.72 * s, 0.75 * s, 1.7 * s, 1, 1, 3), 4), { y: 3.15 * s, z: 0.42 * s, rx: 0.35 }),
  ];
  for (const x of [-1, 1])
    parts.push(
      place(cone(0.18 * s, 0.55 * s, 4, 0x4fa57e), { x: x * 0.22 * s, y: 3.55 * s, z: -0.2 * s }),
      ico(0.1 * s, 0, C.gold).translate(x * 0.37 * s, 3.25 * s, 0.45 * s),
    );
  for (let i = 0; i < 4; i++)
    parts.push(
      place(leaf(new THREE.IcosahedronGeometry(0.32 * s, 0), i + 8), {
        y: (3.35 - i * 0.42) * s,
        z: (-0.5 - i * 0.05) * s,
      }),
    );
  return merge(parts);
}
/** 나선 토피어리 */
export function topiarySpiral(h = 4) {
  const parts = [cyl(0.8, 1, 0.8, 8, C.stoneLt), cyl(0.12, 0.16, h, 5, C.woodDk)],
    n = 16;
  for (let i = 0; i < n; i++) {
    const t = i / n,
      a = t * TAU * 2.6,
      r = (1 - t) * 0.75;
    parts.push(
      paint(LP.roughen(new THREE.IcosahedronGeometry(0.62 * (1 - t * 0.6), 1), 0.05, i), 0x2a7466, {
        top: 0x86d296,
        topMix: 0.8,
        seed: i,
      }).translate(Math.cos(a) * r, 1.2 + t * h, Math.sin(a) * r),
    );
  }
  return merge(parts);
}

/** 원형 화단: 낮은 돌테 + 생울타리 + 장미 */
export function flowerBed(r = 2.6) {
  const parts = [],
    n = 10;
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * TAU;
    parts.push(
      place(bevelBox(r * 0.64, 0.45, 0.42, 0.07, i % 2 ? C.stoneLt : C.trim, { seed: i }), {
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
        ry: Math.PI / 2 - a,
      }),
    );
  }
  parts.push(cyl(r * 0.96, r * 0.96, 0.34, 12, 0x3f8f7e, { jitter: 0.1 }));
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU,
      w = r * (i % 2 ? 0.72 : 0.6);
    parts.push(
      place(paint(LP.roughen(new THREE.IcosahedronGeometry(0.42, 1), 0.05, i), 0x2a7466, { top: 0x7cc98e, seed: i }), {
        x: Math.cos(a) * w,
        z: Math.sin(a) * w,
        y: 0.5,
      }),
      place(roseBloom(0.3, i % 3 ? C.rose : C.roseWh, i % 3 ? C.roseLt : 0xffffff, true), {
        x: Math.cos(a) * w * 1.08,
        z: Math.sin(a) * w * 1.08,
        y: 0.85,
        rx: 0.4,
      }),
    );
  }
  return merge(parts);
}
/** 온실의 흔적: 금빛 살대만 남은 돔 */
export function greenhouseRibs(r = 9, h = 8, n = 8) {
  const parts = [];
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * TAU,
      c = new THREE.CatmullRomCurve3(
        [
          [1, 0],
          [1, 0.4],
          [0.78, 0.78],
          [0.3, 0.98],
          [0, 1],
        ].map(([x, y]) => new THREE.Vector3(Math.cos(a) * r * x, y * h, Math.sin(a) * r * x)),
      );
    parts.push(paint(new THREE.TubeGeometry(c, 12, 0.11, 4), C.gold));
  }
  parts.push(
    paint(new THREE.TorusGeometry(r * 0.8, 0.09, 4, 24).rotateX(Math.PI / 2).translate(0, h * 0.75, 0), C.gold),
    ico(0.5, 0, C.goldLt).translate(0, h + 0.3, 0),
  );
  return merge(parts);
}
