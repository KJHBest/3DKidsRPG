// 성 부품: 성가퀴, 고깔 지붕, 창문, 탑, 성문 아치. 함수는 모두 '바닥 y=0, 정면 +Z' 지오메트리를 돌려준다.
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { C, Quads, brickWall, drum } from './masonry.js';

const { box, cyl, cone, ico, place, merge, paint, extrude, bevelBox } = LP;
const TAU = Math.PI * 2;

/** 톱니 성가퀴 한 줄 (길이 방향 X) */
export function merlons(len, o = {}) {
  const parts = [],
    step = o.step ?? 2,
    n = Math.max(1, Math.round(len / step)),
    h = o.h ?? 1.1;
  parts.push(box(len, 0.34, o.d ?? 0.7, o.cap ?? C.stoneLt, { jitter: 0.03 }));
  for (let i = 0; i < n; i++)
    parts.push(
      box((len / n) * 0.56, h, (o.d ?? 0.7) * 0.92, o.color ?? C.stone, {
        top: C.stoneLt,
        topMix: 0.5,
        jitter: 0.06,
        seed: i + 2,
      }).translate(-len / 2 + ((i + 0.5) * len) / n, 0.3, 0),
    );
  return merge(parts);
}
/** 둥근 성가퀴 링. skip(각도)=>true 인 곳은 비운다 */
export function ringMerlons(r, n, o = {}) {
  const parts = [],
    w = (TAU * r) / n;
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * TAU;
    if (o.skip?.(a)) continue;
    const ry = Math.PI / 2 - a,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    parts.push(place(box(w * 1.04, o.low ?? 0.4, 0.6, C.stoneLt, { jitter: 0.05, seed: i }), { x, z, ry }));
    if (i % 2 === 0 || o.solid)
      parts.push(
        place(box(w * 0.94, o.h ?? 1.2, 0.56, o.color ?? C.stone, { top: C.stoneLt, topMix: 0.6, seed: i }), {
          x,
          z,
          ry,
        }),
      );
  }
  return merge(parts);
}
/** 기와 고깔 지붕: 단마다 살짝 겹쳐 내려오고 끝이 나팔처럼 벌어진다 */
export function coneRoof(r, h, o = {}) {
  const q = new Quads(o.seed ?? 2),
    n = o.n ?? 14,
    rows = o.rows ?? 7,
    A = new THREE.Color(o.color ?? C.roof),
    B = new THREE.Color(o.light ?? C.roofLt);
  const R = (t) => r * ((1 - t) ** 1.25 + (t < 0.18 ? (0.18 - t) * 0.7 : 0)),
    P = (i, y, rr) => [Math.cos((i / n) * TAU) * rr, y, Math.sin((i / n) * TAU) * rr];
  for (let j = 0; j < rows; j++) {
    const t0 = j / rows,
      t1 = (j + 1) / rows,
      r0 = R(t0) * 1.07,
      r1 = R(t1);
    for (let i = 0; i < n; i++) {
      const c = A.clone().lerp(B, t0 * 0.6 + ((i + j) % 2) * 0.16 + q.r() * 0.12);
      const y0 = t0 * h - 0.1,
        y1 = t1 * h;
      if (j === rows - 1) q.tri(P(i + 1, y0, r0), P(i, y0, r0), [0, h, 0], c, 0.04);
      else q.quad(P(i + 1, y0, r0), P(i, y0, r0), P(i, y1, r1), P(i + 1, y1, r1), c, 0.04);
    }
  }
  for (let i = 0; i < n; i++) q.tri([0, 0.2, 0], P(i, -0.1, R(0) * 1.07), P(i + 1, -0.1, R(0) * 1.07), 0x3c3480);
  return merge([
    q.build(),
    cyl(0.09, 0.14, h * 0.16, 5, C.gold).translate(0, h * 0.98, 0),
    ico(Math.max(0.24, r * 0.09), 1, C.gold).translate(0, h * 1.12, 0),
  ]);
}
const arch = (w, h) => [
  [-w / 2, 0],
  [w / 2, 0],
  [w / 2, h * 0.58],
  [w * 0.3, h * 0.84],
  [0, h],
  [-w * 0.3, h * 0.84],
  [-w / 2, h * 0.58],
];
/** 뾰족아치 창문. {std: 창틀, glow: 빛나는 유리} */
export function gothicWindow(w = 1, h = 2, o = {}) {
  return {
    std: merge([
      extrude(arch(w * 1.36, h * 1.16), 0.2, o.frame ?? C.stoneLt).translate(0, -h * 0.07, 0),
      box(w * 1.6, 0.16, 0.5, C.trim).translate(0, -h * 0.1, 0.06),
      box(0.08, h * 0.96, 0.12, 0x6a5a8a).translate(0, 0, 0.17),
      box(w * 0.94, 0.08, 0.12, 0x6a5a8a).translate(0, h * 0.42, 0.17),
    ]),
    glow: extrude(arch(w, h), 0.26, o.color ?? C.window, { top: o.light ?? C.windowLt, jitter: 0.03 }),
  };
}
/** 스테인드글라스 장미창 (원형) */
export function roseWindow(r = 2.2) {
  const q = new Quads(3),
    cols = [0xff7aa8, 0xffc65a, 0x7fd0ff, 0xb58cff],
    P = (a, rr) => [Math.cos(a) * rr, Math.sin(a) * rr, 0.12],
    n = 12,
    std = [
      paint(new THREE.TorusGeometry(r * 1.05, r * 0.1, 5, 24), C.stoneLt),
      paint(new THREE.TorusGeometry(r * 0.36, r * 0.05, 4, 16), 0x6a5a8a).translate(0, 0, 0.14),
    ];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU,
      b = ((i + 1) / n) * TAU;
    q.quad(P(a, r * 0.36), P(a, r), P(b, r), P(b, r * 0.36), cols[i % 4]);
    q.tri([0, 0, 0.12], P(a, r * 0.36), P(b, r * 0.36), C.windowLt);
    std.push(place(box(0.08, r * 0.66, 0.1, 0x6a5a8a).translate(0, r * 0.35, 0), { rz: a, z: 0.16 }));
  }
  return { std: merge(std), glow: q.build() };
}
/**
 * 탑. o:{r,h,bottom, roof:{r,h,color,light}|null, windows:[[각도(0=+Z), y, 크기]], collar, seed, n}
 * 반환 {std, glow}
 */
export function tower(o) {
  const { r, h } = o,
    std = [drum(r, h, { n: o.n ?? 14, bottom: o.bottom, seed: o.seed, bh: o.bh, rt: o.rt })],
    glow = [],
    rt = o.rt ?? r;
  std.push(cyl(rt * 1.16, rt * 1.02, 0.7, o.n ?? 14, C.stoneLt, { jitter: 0.04 }).translate(0, h - 0.7, 0));
  if (o.belt) std.push(cyl(r * 1.05, r * 1.05, 0.35, o.n ?? 14, C.trim).translate(0, h * 0.55, 0));
  for (const [ry, y, s = 1] of o.windows ?? []) {
    const w = gothicWindow(0.95 * s, 2 * s, o),
      rr = LP.lerp(r, rt, y / h) * Math.cos(Math.PI / (o.n ?? 14)) - 0.02;
    for (const [k, L] of [
      ['std', std],
      ['glow', glow],
    ])
      L.push(place(w[k], { x: Math.sin(ry) * rr, y, z: Math.cos(ry) * rr, ry }));
  }
  if (o.roof)
    std.push(coneRoof(o.roof.r ?? rt * 1.35, o.roof.h, { ...o.roof, n: o.n ?? 14, seed: o.seed }).translate(0, h, 0));
  return { std: merge(std), glow: glow.length ? merge(glow) : null };
}
/** 관문을 감싸는 뾰족아치 돌문. 안쪽 폭 w, 꼭대기 높이 h */
export function gateArch(w, h) {
  const parts = [],
    hw = w / 2 + 0.45,
    y0 = h * 0.62,
    n = 6;
  for (const s of [-1, 1]) {
    parts.push(
      place(brickWall(0.9, y0, 1.1, { bw: 0.9, bh: 0.7, seed: s + 4 }), { x: s * hw }),
      bevelBox(1.3, 0.34, 1.5, 0.08, C.trim).translate(s * hw, y0, 0),
      bevelBox(1.35, 0.5, 1.5, 0.1, C.stoneDk).translate(s * hw, 0, 0),
    );
    const P = (t) => [
      s * hw * Math.cos((t * Math.PI) / 2) ** 0.85,
      y0 + 0.3 + (h - y0) * Math.sin((t * Math.PI) / 2) ** 1.15,
    ]; // 옆 기둥에서 꼭대기로 휘는 아치돌
    for (let i = 0; i < n; i++) {
      const A = P(i / n),
        B = P((i + 1) / n),
        L = Math.hypot(B[0] - A[0], B[1] - A[1]);
      parts.push(
        place(box(0.62, L * 1.12, 0.85, i % 2 ? C.stoneLt : C.trim, { jitter: 0.05, seed: i }), {
          x: A[0],
          y: A[1],
          rz: Math.atan2(-(B[0] - A[0]), B[1] - A[1]),
        }),
      );
    }
  }
  parts.push(cone(0.26, 0.8, 5, C.gold).translate(0, h + 0.45, 0), ico(0.2, 1, C.goldLt).translate(0, h + 1.3, 0));
  return merge(parts);
}
/** 부서진 고딕 아치 (대연회장 벽의 흔적) */
export function ruinArch(w = 5, h = 8, o = {}) {
  const parts = [],
    R = LP.rng(o.seed ?? 1);
  for (const s of [-1, 1]) {
    const hh = o.broken === s ? h * 0.42 : h * 0.62;
    parts.push(
      place(brickWall(0.95, hh, 1, { bw: 0.95, bh: 0.9, seed: s + 9 }), { x: (s * w) / 2 }),
      bevelBox(1.35, 0.35, 1.4, 0.08, C.trim).translate((s * w) / 2, hh, 0),
      bevelBox(1.4, 0.5, 1.45, 0.1, C.stoneDk).translate((s * w) / 2, 0, 0),
    );
  }
  const n = 9,
    P = (t) => {
      const a = Math.PI * (1 - LP.clamp(t));
      return [(Math.cos(a) * w) / 2, h * 0.62 + 0.3 + Math.sin(a) ** 0.8 * h * 0.36];
    };
  for (let i = 0; i < n; i++) {
    // 아치돌: 곡선의 접선을 따라 눕힌다
    const t = (i + 0.5) / n;
    if (o.broken && (o.broken > 0 ? t > 0.56 : t < 0.44)) continue;
    const [x, y] = P(t),
      A = P(t - 0.06),
      B = P(t + 0.06);
    parts.push(
      place(box(w * 0.21, 0.8, 0.95, i % 2 ? C.stone : C.stoneLt, { jitter: 0.07, seed: i }).translate(0, -0.4, 0), {
        x,
        y,
        rz: Math.atan2(B[1] - A[1], B[0] - A[0]),
      }),
    );
  }
  if (o.broken)
    for (let i = 0; i < 3; i++)
      parts.push(
        place(box(0.8, 0.6, 0.8, C.stone, { seed: i }), {
          x: (o.broken * w) / 2 + R.range(-1.4, 1.4),
          z: R.range(0.8, 1.8),
          ry: R() * 3,
          rx: 0.3,
        }),
      );
  return merge(parts);
}
