// 달빛 성곽 전용 소품 모델링. 함수는 모두 "바닥 y=0, 정면 +Z" 지오메트리를 돌려준다.
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';

const { box, cyl, cone, ico, place, merge, paint, extrude, bevelBox } = LP;
const TAU = Math.PI * 2;

/** 성곽 팔레트: 남보라 밤 + 청회색 돌 + 금빛 포인트 */
export const C = {
  stone: 0x8d97b6, stoneDk: 0x737da4, stoneLt: 0xb9c0d6, trim: 0xd6d3e2, floor: 0xbdb6cc, floorDk: 0x9690b6,
  roof: 0x5a48b8, roofLt: 0x8a74e0, roofRose: 0xa8487e, roofRoseLt: 0xd8709c, gold: 0xf2c14e, goldLt: 0xffe39a,
  window: 0xffb648, windowLt: 0xffe6a0, wood: 0x9a6a4a, woodDk: 0x6d4638, rose: 0xf0568a, roseLt: 0xffa3c4, roseWh: 0xfff0f2,
  hedge: 0x2f7d6c, hedgeLt: 0x68b88c, cloth: 0x7a4fd0, cream: 0xfff0d2, moon: 0xfff1c4,
};

// ───────────────── 벽돌/타일 표면 생성기 ─────────────────
/** 사각형 단위로 색을 쌓는 작은 지오메트리 빌더 (면 순서는 바깥에서 볼 때 반시계) */
export class Quads {
  constructor(seed = 1) { this.p = []; this.c = []; this.r = LP.rng(seed); this.k = new THREE.Color(); }
  quad(a, b, c, d, color, jitter = 0.08) {
    this.k.set(color).multiplyScalar(1 + (this.r() * 2 - 1) * jitter);
    for (const v of [a, b, c, a, c, d]) { this.p.push(...v); this.c.push(this.k.r, this.k.g, this.k.b); }
  }
  tri(a, b, c, color, jitter = 0.08) {
    this.k.set(color).multiplyScalar(1 + (this.r() * 2 - 1) * jitter);
    for (const v of [a, b, c]) { this.p.push(...v); this.c.push(this.k.r, this.k.g, this.k.b); }
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.computeVertexNormals();
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); return g;
  }
}
/** 벽돌 하나의 색: 대부분 기본색, 가끔 밝거나 짙은 돌. 아래로 갈수록 이끼 낀 듯 어둡다 */
function brickColor(r, o, k) {
  const v = r(), c = new THREE.Color(v < 0.12 ? (o.light ?? C.stoneLt) : v < 0.3 ? (o.dark ?? C.stoneDk) : (o.color ?? C.stone));
  return c.lerp(new THREE.Color(o.base ?? 0x46527e), (1 - k) ** 2 * 0.55);
}
/** 벽돌 벽(중심 x,z, 바닥 y=0). o:{bw,bh 벽돌 크기, color,dark,light,base, bottom:바닥 깊이, seed} */
export function brickWall(w, h, d, o = {}) {
  const q = new Quads(o.seed ?? 5), bw = o.bw ?? 2, bh = o.bh ?? 1.05, y0 = o.bottom ?? 0, rows = Math.max(1, Math.round((h - y0) / bh)), rh = (h - y0) / rows;
  const face = (len, at) => {
    for (let r = 0; r < rows; r++) {
      const ya = y0 + r * rh, yb = ya + rh, k = (r + 0.5) / rows;
      for (let u = (r % 2 ? -bw / 2 : 0); u < len - 0.01; u += bw) {
        const a = Math.max(0, u), b = Math.min(len, u + bw); if (b - a < 0.05) continue;
        q.quad(at(a, ya), at(b, ya), at(b, yb), at(a, yb), brickColor(q.r, o, k), 0.05);
      }
    }
  };
  const x = w / 2, z = d / 2;
  face(w, (u, y) => [-x + u, y, z]); face(w, (u, y) => [x - u, y, -z]); face(d, (u, y) => [x, y, z - u]); face(d, (u, y) => [-x, y, -z + u]);
  q.quad([-x, h, z], [x, h, z], [x, h, -z], [-x, h, -z], o.top ?? C.floor, 0.02);
  return q.build();
}
/** 벽돌 원통. o:{n 변 수, bh, rt 위 반지름, bottom, top:false면 뚜껑 없음} */
export function drum(r, h, o = {}) {
  const q = new Quads(o.seed ?? 7), n = o.n ?? 14, y0 = o.bottom ?? 0, rows = Math.max(1, Math.round((h - y0) / (o.bh ?? 1.3))), rt = o.rt ?? r;
  const P = (i, y, rr) => [Math.cos(i / n * TAU) * rr, y, Math.sin(i / n * TAU) * rr];
  for (let j = 0; j < rows; j++) {
    const ya = y0 + (h - y0) * j / rows, yb = y0 + (h - y0) * (j + 1) / rows, ra = LP.lerp(r, rt, j / rows), rb = LP.lerp(r, rt, (j + 1) / rows);
    for (let i = 0; i < n; i++) q.quad(P(i + 1, ya, ra), P(i, ya, ra), P(i, yb, rb), P(i + 1, yb, rb), brickColor(q.r, o, (j + 0.5) / rows), 0.05);
  }
  if (o.top !== false) for (let i = 0; i < n; i++) q.tri([0, h, 0], P(i + 1, h, rt), P(i, h, rt), o.top ?? C.floor, 0.05);
  return q.build();
}
/** 원형 바닥 타일. rings: [[안r, 바깥r, 칸수, 색A, 색B], ...] (윗면만, y=0) */
export function roundFloor(rings, seed = 3) {
  const q = new Quads(seed), P = (a, r) => [Math.cos(a) * r, 0, Math.sin(a) * r];
  const N = 96, fit = [8, 12, 16, 24, 32, 48], k = q.k; // 모든 고리를 96등분에 맞춰 틈이 생기지 않게
  rings.forEach(([r0, r, want, c0, c1], idx) => {
    const n = fit.reduce((b, v) => (Math.abs(v - want) < Math.abs(b - want) ? v : b)), sub = N / n, r1 = idx === rings.length - 1 ? r * 0.98 : r;
    for (let i = 0; i < n; i++) { const c = k.set(i % 2 ? c1 : c0).multiplyScalar(1 + (q.r() * 2 - 1) * 0.05).clone(); for (let j = 0; j < sub; j++) { const a = (i * sub + j) / N * TAU, b = a + TAU / N; if (r0 < 0.01) q.tri([0, 0, 0], P(b, r1), P(a, r1), c, 0); else q.quad(P(a, r0), P(b, r0), P(b, r1), P(a, r1), c, 0); } }
  });
  return q.build();
}
/** 사각 포석 바닥(윗면만). pick(i,j,r)=>색 */
export function tileFloor(w, d, size, pick, seed = 4, gap = 0.05) {
  const q = new Quads(seed), nx = Math.round(w / size), nz = Math.round(d / size), sx = w / nx, sz = d / nz;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const c = pick(i, j, q.r); if (c == null) continue; const x = -w / 2 + i * sx + gap, z = -d / 2 + j * sz + gap, X = x + sx - gap * 2, Z = z + sz - gap * 2, y = q.r() * 0.03;
    q.quad([x, y, Z], [X, y, Z], [X, y, z], [x, y, z], c, 0.07);
  }
  return q.build();
}

// ───────────────── 성 부품 ─────────────────
/** 톱니 성가퀴 한 줄 (길이 방향 X) */
export function merlons(len, o = {}) {
  const parts = [], step = o.step ?? 2, n = Math.max(1, Math.round(len / step)), h = o.h ?? 1.1;
  parts.push(box(len, 0.34, o.d ?? 0.7, o.cap ?? C.stoneLt, { jitter: 0.03 }));
  for (let i = 0; i < n; i++) parts.push(box(len / n * 0.56, h, (o.d ?? 0.7) * 0.92, o.color ?? C.stone, { top: C.stoneLt, topMix: 0.5, jitter: 0.06, seed: i + 2 }).translate(-len / 2 + (i + 0.5) * len / n, 0.3, 0));
  return merge(parts);
}
/** 둥근 성가퀴 링. skip(각도)=>true 인 곳은 비운다 */
export function ringMerlons(r, n, o = {}) {
  const parts = [], w = TAU * r / n;
  for (let i = 0; i < n; i++) {
    const a = (i + 0.5) / n * TAU; if (o.skip?.(a)) continue; const ry = Math.PI / 2 - a, x = Math.cos(a) * r, z = Math.sin(a) * r;
    parts.push(place(box(w * 1.04, o.low ?? 0.4, 0.6, C.stoneLt, { jitter: 0.05, seed: i }), { x, z, ry }));
    if (i % 2 === 0 || o.solid) parts.push(place(box(w * 0.94, o.h ?? 1.2, 0.56, o.color ?? C.stone, { top: C.stoneLt, topMix: 0.6, seed: i }), { x, z, ry }));
  }
  return merge(parts);
}
/** 기와 고깔 지붕: 단마다 살짝 겹쳐 내려오고 끝이 나팔처럼 벌어진다 */
export function coneRoof(r, h, o = {}) {
  const q = new Quads(o.seed ?? 2), n = o.n ?? 14, rows = o.rows ?? 7, A = new THREE.Color(o.color ?? C.roof), B = new THREE.Color(o.light ?? C.roofLt);
  const R = (t) => r * ((1 - t) ** 1.25 + (t < 0.18 ? (0.18 - t) * 0.7 : 0)), P = (i, y, rr) => [Math.cos(i / n * TAU) * rr, y, Math.sin(i / n * TAU) * rr];
  for (let j = 0; j < rows; j++) {
    const t0 = j / rows, t1 = (j + 1) / rows, r0 = R(t0) * 1.07, r1 = R(t1);
    for (let i = 0; i < n; i++) { const c = A.clone().lerp(B, t0 * 0.6 + ((i + j) % 2) * 0.16 + q.r() * 0.12); const y0 = t0 * h - 0.1, y1 = t1 * h; if (j === rows - 1) q.tri(P(i + 1, y0, r0), P(i, y0, r0), [0, h, 0], c, 0.04); else q.quad(P(i + 1, y0, r0), P(i, y0, r0), P(i, y1, r1), P(i + 1, y1, r1), c, 0.04); }
  }
  for (let i = 0; i < n; i++) q.tri([0, 0.2, 0], P(i, -0.1, R(0) * 1.07), P(i + 1, -0.1, R(0) * 1.07), 0x3c3480);
  return merge([q.build(), cyl(0.09, 0.14, h * 0.16, 5, C.gold).translate(0, h * 0.98, 0), ico(Math.max(0.24, r * 0.09), 1, C.gold).translate(0, h * 1.12, 0)]);
}
const arch = (w, h) => [[-w / 2, 0], [w / 2, 0], [w / 2, h * 0.58], [w * 0.3, h * 0.84], [0, h], [-w * 0.3, h * 0.84], [-w / 2, h * 0.58]];
/** 뾰족아치 창문. {std: 창틀, glow: 빛나는 유리} */
export function gothicWindow(w = 1, h = 2, o = {}) {
  return {
    std: merge([extrude(arch(w * 1.36, h * 1.16), 0.2, o.frame ?? C.stoneLt).translate(0, -h * 0.07, 0), box(w * 1.6, 0.16, 0.5, C.trim).translate(0, -h * 0.1, 0.06), box(0.08, h * 0.96, 0.12, 0x6a5a8a).translate(0, 0, 0.17), box(w * 0.94, 0.08, 0.12, 0x6a5a8a).translate(0, h * 0.42, 0.17)]),
    glow: extrude(arch(w, h), 0.26, o.color ?? C.window, { top: o.light ?? C.windowLt, jitter: 0.03 }),
  };
}
/** 스테인드글라스 장미창 (원형) */
export function roseWindow(r = 2.2) {
  const q = new Quads(3), cols = [0xff7aa8, 0xffc65a, 0x7fd0ff, 0xb58cff], P = (a, rr) => [Math.cos(a) * rr, Math.sin(a) * rr, 0.12], n = 12, std = [paint(new THREE.TorusGeometry(r * 1.05, r * 0.1, 5, 24), C.stoneLt), paint(new THREE.TorusGeometry(r * 0.36, r * 0.05, 4, 16), 0x6a5a8a).translate(0, 0, 0.14)];
  for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU; q.quad(P(a, r * 0.36), P(a, r), P(b, r), P(b, r * 0.36), cols[i % 4]); q.tri([0, 0, 0.12], P(a, r * 0.36), P(b, r * 0.36), C.windowLt); std.push(place(box(0.08, r * 0.66, 0.1, 0x6a5a8a).translate(0, r * 0.35, 0), { rz: a, z: 0.16 })); }
  return { std: merge(std), glow: q.build() };
}
/**
 * 탑. o:{r,h,bottom, roof:{r,h,color,light}|null, windows:[[각도(0=+Z), y, 크기]], collar, seed, n}
 * 반환 {std, glow}
 */
export function tower(o) {
  const { r, h } = o, std = [drum(r, h, { n: o.n ?? 14, bottom: o.bottom, seed: o.seed, bh: o.bh, rt: o.rt })], glow = [], rt = o.rt ?? r;
  std.push(cyl(rt * 1.16, rt * 1.02, 0.7, o.n ?? 14, C.stoneLt, { jitter: 0.04 }).translate(0, h - 0.7, 0));
  if (o.belt) std.push(cyl(r * 1.05, r * 1.05, 0.35, o.n ?? 14, C.trim).translate(0, h * 0.55, 0));
  for (const [ry, y, s = 1] of o.windows ?? []) { const w = gothicWindow(0.95 * s, 2 * s, o), rr = LP.lerp(r, rt, y / h) * Math.cos(Math.PI / (o.n ?? 14)) - 0.02; for (const [k, L] of [['std', std], ['glow', glow]]) L.push(place(w[k], { x: Math.sin(ry) * rr, y, z: Math.cos(ry) * rr, ry })); }
  if (o.roof) std.push(coneRoof(o.roof.r ?? rt * 1.35, o.roof.h, { ...o.roof, n: o.n ?? 14, seed: o.seed }).translate(0, h, 0));
  return { std: merge(std), glow: glow.length ? merge(glow) : null };
}
/** 관문을 감싸는 뾰족아치 돌문. 안쪽 폭 w, 꼭대기 높이 h */
export function gateArch(w, h) {
  const parts = [], hw = w / 2 + 0.45, y0 = h * 0.62, n = 6;
  for (const s of [-1, 1]) {
    parts.push(place(brickWall(0.9, y0, 1.1, { bw: 0.9, bh: 0.7, seed: s + 4 }), { x: s * hw }), bevelBox(1.3, 0.34, 1.5, 0.08, C.trim).translate(s * hw, y0, 0), bevelBox(1.35, 0.5, 1.5, 0.1, C.stoneDk).translate(s * hw, 0, 0));
    const P = (t) => [s * hw * Math.cos(t * Math.PI / 2) ** 0.85, y0 + 0.3 + (h - y0) * Math.sin(t * Math.PI / 2) ** 1.15]; // 옆 기둥에서 꼭대기로 휘는 아치돌
    for (let i = 0; i < n; i++) { const A = P(i / n), B = P((i + 1) / n), L = Math.hypot(B[0] - A[0], B[1] - A[1]); parts.push(place(box(0.62, L * 1.12, 0.85, i % 2 ? C.stoneLt : C.trim, { jitter: 0.05, seed: i }), { x: A[0], y: A[1], rz: Math.atan2(-(B[0] - A[0]), B[1] - A[1]) })); }
  }
  parts.push(cone(0.26, 0.8, 5, C.gold).translate(0, h + 0.45, 0), ico(0.2, 1, C.goldLt).translate(0, h + 1.3, 0)); return merge(parts);
}
/** 부서진 고딕 아치 (대연회장 벽의 흔적) */
export function ruinArch(w = 5, h = 8, o = {}) {
  const parts = [], R = LP.rng(o.seed ?? 1);
  for (const s of [-1, 1]) { const hh = o.broken === s ? h * 0.42 : h * 0.62; parts.push(place(brickWall(0.95, hh, 1, { bw: 0.95, bh: 0.9, seed: s + 9 }), { x: s * w / 2 }), bevelBox(1.35, 0.35, 1.4, 0.08, C.trim).translate(s * w / 2, hh, 0), bevelBox(1.4, 0.5, 1.45, 0.1, C.stoneDk).translate(s * w / 2, 0, 0)); }
  const n = 9, P = (t) => { const a = Math.PI * (1 - LP.clamp(t)); return [Math.cos(a) * w / 2, h * 0.62 + 0.3 + Math.sin(a) ** 0.8 * h * 0.36]; };
  for (let i = 0; i < n; i++) { // 아치돌: 곡선의 접선을 따라 눕힌다
    const t = (i + 0.5) / n; if (o.broken && (o.broken > 0 ? t > 0.56 : t < 0.44)) continue; const [x, y] = P(t), A = P(t - 0.06), B = P(t + 0.06);
    parts.push(place(box(w * 0.21, 0.8, 0.95, i % 2 ? C.stone : C.stoneLt, { jitter: 0.07, seed: i }).translate(0, -0.4, 0), { x, y, rz: Math.atan2(B[1] - A[1], B[0] - A[0]) }));
  }
  if (o.broken) for (let i = 0; i < 3; i++) parts.push(place(box(0.8, 0.6, 0.8, C.stone, { seed: i }), { x: o.broken * w / 2 + R.range(-1.4, 1.4), z: R.range(0.8, 1.8), ry: R() * 3, rx: 0.3 }));
  return merge(parts);
}

// ───────────────── 천/깃발 (foliage 재질로 바람에 흔들림) ─────────────────
const setSway = (g, fn) => { const p = g.attributes.position, a = new Float32Array(p.count); for (let i = 0; i < p.count; i++) a[i] = Math.max(0, fn(p.getX(i), p.getY(i))); g.setAttribute('aSway', new THREE.BufferAttribute(a, 1)); return g; };
/** 벽걸이 현수막: 위가 y=0, 아래로 h. 슬라임 왕관 문장 */
export function banner(w = 1.8, h = 4.5, color = C.cloth, trim = C.gold) {
  const q = new Quads(4), n = 6, c0 = new THREE.Color(color), c1 = c0.clone().multiplyScalar(0.72);
  for (let i = 0; i < n; i++) { const y0 = -h * i / n, y1 = -h * (i + 1) / n, z0 = Math.sin(i * 1.1) * 0.06, z1 = Math.sin((i + 1) * 1.1) * 0.06, c = c0.clone().lerp(c1, i / n); if (i < n - 1) q.quad([-w / 2, y1, z1], [w / 2, y1, z1], [w / 2, y0, z0], [-w / 2, y0, z0], c, 0.03); else { q.tri([-w / 2, y1, z1], [0, y0 - 0.1, z0], [-w / 2, y0, z0], c); q.tri([w / 2, y1, z1], [w / 2, y0, z0], [0, y0 - 0.1, z0], c); q.tri([-w / 2, y0, z0], [0, y0 - 0.1, z0], [w / 2, y0, z0], c); } }
  const e = 0.09; q.quad([-w * 0.3, -h * 0.5, e], [w * 0.3, -h * 0.5, e], [w * 0.24, -h * 0.34, e], [-w * 0.24, -h * 0.34, e], trim); // 슬라임
  q.tri([-w * 0.24, -h * 0.34, e], [w * 0.24, -h * 0.34, e], [0, -h * 0.27, e], trim); for (let k = -1; k <= 1; k++) q.tri([k * w * 0.15 - w * 0.075, -h * 0.22, e], [k * w * 0.15 + w * 0.075, -h * 0.22, e], [k * w * 0.15, -h * 0.14, e], trim); // 왕관
  q.quad([-w / 2, -h * 0.07, e], [w / 2, -h * 0.07, e], [w / 2, 0, e], [-w / 2, 0, e], trim);
  return setSway(q.build(), (x, y) => Math.max(0, -y - 0.3) * 0.07).translate(0, 0, 0.2);
}
/** 깃대 끝에서 펄럭이는 긴 삼각기 (깃대 x=0) */
export function pennant(len = 3, h = 1.1, color = C.rose) {
  const q = new Quads(6), n = 6, c = new THREE.Color(color); for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, h0 = h * (1 - t0) / 2, h1 = h * (1 - t1) / 2, z0 = Math.sin(t0 * 6) * 0.18, z1 = Math.sin(t1 * 6) * 0.18, k = c.clone().multiplyScalar(i % 2 ? 0.86 : 1.06); q.quad([len * t0, -h0, z0], [len * t1, -h1, z1], [len * t1, h1, z1], [len * t0, h0, z0], k, 0.02); }
  return setSway(q.build(), (x) => x * 0.5);
}
export const flagPole = (h = 5) => merge([cyl(0.06, 0.1, h, 5, C.goldLt), ico(0.17, 0, C.gold).translate(0, h + 0.1, 0)]);

// ───────────────── 장미 정원 ─────────────────
/** 겹꽃잎 장미 송이 (중심이 y=0) */
export function roseBloom(r = 0.5, color = C.rose, light = C.roseLt, low = false) {
  const parts = [], rows = [[6, 0.62, -0.06, 0.95], [5, 0.4, 0.14, 0.5], [3, 0.18, 0.3, 0.18]];
  rows.forEach(([n, rad, y, tilt], k) => { for (let i = 0; i < n; i++) parts.push(place(paint((low ? new THREE.OctahedronGeometry(r * (0.7 - k * 0.1), 0) : new THREE.IcosahedronGeometry(r * (0.62 - k * 0.1), 0)).scale(1, 1.15, 0.3), color, { top: light, topMix: 0.75 - k * 0.2, seed: i + k * 7 }).translate(0, r * 0.3, 0).rotateX(tilt), { y: y * r, ry: i / n * TAU + k * 0.5 }).translate(Math.sin(i / n * TAU + k * 0.5) * rad * r * 0.7, 0, Math.cos(i / n * TAU + k * 0.5) * rad * r * 0.7)); });
  return merge(parts);
}
/** 집채만 한 장미나무: 휘어진 가시 줄기 + 거대한 송이 */
export function giantRose(h = 7, r = 1.5, o = {}) {
  const R = LP.rng(o.seed ?? 1), V = (x, y, z) => new THREE.Vector3(x, y, z), bend = o.bend ?? 1.2, c = new THREE.CatmullRomCurve3([V(0, -0.4, 0), V(bend * 0.9, h * 0.3, 0.2), V(-bend * 0.3, h * 0.65, -0.2), V(bend * 0.4, h, 0)]);
  const parts = [paint(new THREE.TubeGeometry(c, 14, 0.2 + r * 0.09, 6), 0x2f7a5c, { top: 0x5cb884, jitter: 0.08 })];
  for (let i = 0; i < 9; i++) { const p = c.getPoint(0.1 + i * 0.09), a = R() * TAU; parts.push(place(cone(0.1, 0.5, 4, 0xd8c8f0), { x: p.x + Math.cos(a) * 0.3, y: p.y, z: p.z + Math.sin(a) * 0.3, rz: -Math.cos(a) * 1.3, rx: Math.sin(a) * 1.3 })); }
  for (let i = 0; i < 4; i++) { const p = c.getPoint(0.3 + i * 0.16), a = i * 2.4 + (o.seed ?? 0); parts.push(place(paint(new THREE.IcosahedronGeometry(1, 0).scale(r * 0.75, r * 0.1, r * 0.36).translate(r * 0.75, 0, 0), 0x2f8a68, { top: 0x74cf96, seed: i }), { x: p.x, y: p.y, z: p.z, ry: a, rz: 0.4 })); }
  parts.push(cone(r * 0.55, r * 0.8, 6, 0x3f9a70).rotateX(Math.PI).translate(bend * 0.4, h + r * 0.15, 0), place(roseBloom(r, o.color ?? C.rose, o.light ?? C.roseLt), { x: bend * 0.4, y: h + r * 0.2, rx: o.tilt ?? 0.5, rz: -0.15 }));
  return merge(parts);
}
/** 다듬은 생울타리 (길이 X) */
export function hedge(len, h = 2.4, d = 1.7, seed = 1) {
  const g = LP.roughen(new THREE.BoxGeometry(len, h, d, Math.max(1, Math.round(len / 1.3)), Math.max(2, Math.round(h / 1.1)), 2), 0.13, seed).translate(0, h / 2 - 0.1, 0);
  return paint(g, 0x245f62, { top: C.hedgeLt, topMix: 0.75, jitter: 0.1, seed, up: 0x7fcb95, upLimit: 0.8 });
}
/** 토피어리: 왕관 쓴 슬라임 */
export function topiarySlime(s = 1) {
  const leaf = (g, k) => paint(LP.roughen(g, 0.06 * s, k), 0x2a7466, { top: 0x7cc98e, topMix: 0.8, jitter: 0.1, seed: k });
  const parts = [cyl(1.2 * s, 1.45 * s, 0.7 * s, 8, C.stoneLt), cyl(1.35 * s, 1.35 * s, 0.18 * s, 8, C.trim).translate(0, 0.7 * s, 0), leaf(new THREE.IcosahedronGeometry(1.35 * s, 2).scale(1, 0.85, 1), 3).translate(0, 1.95 * s, 0)];
  for (const x of [-1, 1]) parts.push(ico(0.15 * s, 1, 0x1f2f4c).translate(x * 0.45 * s, 2.15 * s, 1.24 * s), ico(0.18 * s, 0, C.rose).translate(x * 0.8 * s, 1.85 * s, 1.05 * s));
  for (let i = 0; i < 5; i++) parts.push(place(cone(0.2 * s, 0.6 * s, 4, C.gold), { x: Math.cos(i * 1.257) * 0.45 * s, z: Math.sin(i * 1.257) * 0.45 * s, y: 3.05 * s }));
  parts.push(cyl(0.56 * s, 0.52 * s, 0.26 * s, 8, C.gold).translate(0, 2.92 * s, 0)); return merge(parts);
}
/** 토피어리: 체스 말(기사) */
export function topiaryKnight(s = 1) {
  const leaf = (g, k) => paint(LP.roughen(g, 0.05 * s, k), 0x2a7466, { top: 0x7cc98e, topMix: 0.8, jitter: 0.1, seed: k });
  const parts = [cyl(1.1 * s, 1.35 * s, 0.7 * s, 8, C.stoneLt), leaf(new THREE.CylinderGeometry(0.75 * s, 1.1 * s, 0.7 * s, 9, 1), 1).translate(0, 1 * s, 0), leaf(new THREE.CylinderGeometry(0.5 * s, 0.8 * s, 1.7 * s, 8, 3), 2).rotateX(-0.12).translate(0, 2.1 * s, 0), place(leaf(new THREE.BoxGeometry(0.72 * s, 0.75 * s, 1.7 * s, 1, 1, 3), 4), { y: 3.15 * s, z: 0.42 * s, rx: 0.35 })];
  for (const x of [-1, 1]) parts.push(place(cone(0.18 * s, 0.55 * s, 4, 0x4fa57e), { x: x * 0.22 * s, y: 3.55 * s, z: -0.2 * s }), ico(0.1 * s, 0, C.gold).translate(x * 0.37 * s, 3.25 * s, 0.45 * s));
  for (let i = 0; i < 4; i++) parts.push(place(leaf(new THREE.IcosahedronGeometry(0.32 * s, 0), i + 8), { y: (3.35 - i * 0.42) * s, z: (-0.5 - i * 0.05) * s })); return merge(parts);
}
/** 나선 토피어리 */
export function topiarySpiral(h = 4) {
  const parts = [cyl(0.8, 1, 0.8, 8, C.stoneLt), cyl(0.12, 0.16, h, 5, C.woodDk)], n = 16;
  for (let i = 0; i < n; i++) { const t = i / n, a = t * TAU * 2.6, r = (1 - t) * 0.75; parts.push(paint(LP.roughen(new THREE.IcosahedronGeometry(0.62 * (1 - t * 0.6), 1), 0.05, i), 0x2a7466, { top: 0x86d296, topMix: 0.8, seed: i }).translate(Math.cos(a) * r, 1.2 + t * h, Math.sin(a) * r)); } return merge(parts);
}
/** 장미 아치 (길을 가로지른다) */
export function roseArch(w = 6, h = 5.4) {
  const parts = [], c = new THREE.CatmullRomCurve3([[-w / 2, 0], [-w / 2, h * 0.55], [-w * 0.34, h * 0.88], [0, h], [w * 0.34, h * 0.88], [w / 2, h * 0.55], [w / 2, 0]].map(([x, y]) => new THREE.Vector3(x, y, 0))), R = LP.rng(8);
  for (const z of [-0.45, 0.45]) parts.push(paint(new THREE.TubeGeometry(c, 20, 0.1, 5), C.goldLt).translate(0, 0, z));
  for (let i = 0; i < 24; i++) { const p = c.getPoint(i / 23); parts.push(paint(LP.roughen(new THREE.IcosahedronGeometry(R.range(0.42, 0.62), i % 2), 0.08, i), 0x2a7466, { top: 0x74c48c, jitter: 0.1, seed: i }).translate(p.x, p.y, R.range(-0.4, 0.4))); if (i % 2) parts.push(place(roseBloom(R.range(0.3, 0.46), i % 4 === 1 ? C.rose : C.roseWh, i % 4 === 1 ? C.roseLt : 0xffffff, true), { x: p.x * (1 + 0.06), y: p.y + 0.12, z: R.range(0.3, 0.6), rx: 1.1 })); }
  return merge(parts);
}

// ───────────────── 등불/동상/생활 소품 ─────────────────
/** 초승달 가로등. {std, glow} — 빛은 (0, h, .55) 근처 */
export function moonLantern(h = 3.6) {
  const cres = []; for (let i = 0; i <= 10; i++) { const a = -1.9 + i / 10 * 3.8; cres.push([Math.cos(a) * 0.62, Math.sin(a) * 0.62]); } for (let i = 10; i >= 0; i--) { const a = -1.75 + i / 10 * 3.5; cres.push([Math.cos(a) * 0.47 - 0.2, Math.sin(a) * 0.5]); }
  return { std: merge([cyl(0.32, 0.45, 0.3, 6, C.stoneLt), cyl(0.07, 0.11, h, 6, 0x5a5490), extrude(cres, 0.14, C.gold).translate(0, h + 0.35, 0), cyl(0.015, 0.015, 0.3, 4, C.gold).translate(-0.02, h + 0.38, 0)]), glow: ico(0.24, 0, 0xffd27a).translate(-0.02, h + 0.24, 0) };
}
/** 돌 슬라임 기사상 (투구+창) */
export function knightStatue(s = 1) {
  const st = (g, k, o) => paint(g, k, { jitter: 0.06, ...o }), parts = [bevelBox(1.9, 0.5, 1.9, 0.1, C.stoneDk), brickWall(1.5, 0.9, 1.5, { bw: 0.75, bh: 0.45 }).translate(0, 0.5, 0), bevelBox(1.8, 0.22, 1.8, 0.07, C.trim).translate(0, 1.4, 0)];
  parts.push(st(new THREE.IcosahedronGeometry(0.78, 1).scale(1, 0.86, 1).translate(0, 2.25, 0), 0xa3a9d0, { top: 0xd2d6f0 }), st(new THREE.SphereGeometry(0.84, 9, 5, 0, TAU, 0, 1.45).translate(0, 2.32, 0), C.gold, { top: C.goldLt }), box(0.95, 0.15, 0.2, 0x343066).translate(0, 2.32, 0.7), place(paint(new THREE.IcosahedronGeometry(0.36, 1).scale(0.5, 1.2, 1.3), C.rose, { top: C.roseLt }), { y: 3.3, z: -0.15 }));
  parts.push(cyl(0.06, 0.06, 3.4, 5, C.wood).translate(0.98, 1.6, 0.2), cone(0.2, 0.6, 4, C.goldLt).translate(0.98, 5, 0.2)); const m = merge(parts); return m.scale(s, s, s);
}
/** NPC 기사 투구 (머리 위에 얹음) */
export function knightHelmet() {
  return merge([paint(new THREE.SphereGeometry(0.62, 9, 5, 0, TAU, 0, 1.35), 0xc3c9e8, { top: 0xf2f4ff }), paint(new THREE.TorusGeometry(0.61, 0.06, 5, 14).rotateX(Math.PI / 2).translate(0, 0.14, 0), C.gold), box(0.1, 0.5, 0.95, C.gold).translate(0, 0.28, 0), place(paint(new THREE.IcosahedronGeometry(0.26, 1).scale(0.5, 1.1, 1.5), C.rose, { top: C.roseLt }), { y: 0.86, z: -0.12 })]);
}
/** 줄무늬 시장 천막 */
export function stall(a = C.rose, b = C.cream) {
  const parts = []; for (const x of [-1.5, 1.5]) for (const z of [-0.9, 0.9]) parts.push(cyl(0.07, 0.09, z > 0 ? 2.5 : 3, 5, C.wood).translate(x, 0, z));
  for (let i = 0; i < 7; i++) parts.push(place(box(0.5, 0.1, 2.5, i % 2 ? b : a), { x: (i - 3) * 0.5, y: 2.68, rx: 0.22 }), cone(0.25, 0.4, 4, i % 2 ? b : a).rotateX(Math.PI).translate((i - 3) * 0.5, 2.42, 1.2));
  parts.push(bevelBox(3.2, 0.95, 0.9, 0.06, C.wood, { jitter: 0.1 }).translate(0, 0, 0.5)); const R = LP.rng(4); for (let i = 0; i < 14; i++) parts.push(ico(0.17, 0, R.pick([0xff7a6a, 0xffc857, 0x9be07a, 0xff9fc8])).translate(-1.35 + (i % 7) * 0.45, 1.08, 0.35 + Math.floor(i / 7) * 0.34)); return merge(parts);
}
export function barrel(s = 1) { return merge([cyl(0.42, 0.36, 0.5, 9, C.wood, { jitter: 0.12 }).translate(0, 0.5, 0), cyl(0.36, 0.42, 0.5, 9, C.wood, { jitter: 0.12 }).rotateX(Math.PI).translate(0, 0.5, 0), cyl(0.44, 0.44, 0.09, 9, C.gold).translate(0, 0.74, 0), cyl(0.44, 0.44, 0.09, 9, C.gold).translate(0, 0.2, 0)]).scale(s, s, s); }
export function weaponRack() { const parts = [box(2.4, 0.12, 0.3, C.woodDk).translate(0, 0.9, 0), box(0.14, 1, 0.5, C.woodDk).translate(-1.1, 0, 0), box(0.14, 1, 0.5, C.woodDk).translate(1.1, 0, 0)]; for (let i = 0; i < 4; i++) parts.push(place(merge([box(0.17, 1.3, 0.07, 0xe3cfa2), box(0.5, 0.1, 0.12, C.gold).translate(0, 0.3, 0)]), { x: -0.75 + i * 0.5, y: 0.1, rx: -0.22, z: 0.22 })); return merge(parts); }
/** 분수대 받침(가운데는 간헐천 자리). plain=충돌용(디딤이 될 장식 없음) */
export function fountainBase(r = 3.4, plain = false) {
  const parts = [], n = 12; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU; parts.push(place(bevelBox(r * 0.54, 0.62, 0.55, 0.09, i % 2 ? C.stoneLt : C.trim, { seed: i }), { x: Math.cos(a) * r, z: Math.sin(a) * r, ry: Math.PI / 2 - a })); if (!plain && i % 3 === 0) parts.push(place(ico(0.36, 1, C.gold, { top: C.goldLt }), { x: Math.cos(a) * r, z: Math.sin(a) * r, y: 0.86, sy: 0.85 })); }
  parts.push(cyl(1.95, 2.2, 0.6, 10, C.stone, { top: C.stoneLt })); return merge(parts);
}

// ───────────────── 연회장 ─────────────────
/** 만찬 테이블: 케이크, 젤리, 촛대 */
export function banquetTable(len = 7, seed = 1) {
  const R = LP.rng(seed), parts = [bevelBox(len, 0.22, 1.9, 0.06, C.cream).translate(0, 1.0, 0), box(len * 0.98, 0.5, 1.94, C.cloth).translate(0, 0.62, 0)];
  for (const x of [-1, 1]) parts.push(cyl(0.22, 0.3, 1, 6, C.woodDk).translate(x * len * 0.42, 0, 0)); for (let i = 0; i < Math.round(len / 0.6); i++) parts.push(cone(0.3, 0.34, 3, C.gold).rotateX(Math.PI).translate(-len / 2 + 0.3 + i * 0.6, 0.66, 0.98), cone(0.3, 0.34, 3, C.gold).rotateX(Math.PI).translate(-len / 2 + 0.3 + i * 0.6, 0.66, -0.98));
  const cake = [cyl(0.75, 0.8, 0.45, 10, 0xfff2f4), cyl(0.54, 0.56, 0.4, 10, C.roseLt).translate(0, 0.45, 0), cyl(0.32, 0.34, 0.34, 9, 0xfff2f4).translate(0, 0.85, 0), ico(0.17, 1, 0xff4f6e).translate(0, 1.3, 0)]; for (let i = 0; i < 8; i++) cake.push(ico(0.13, 0, 0xffffff).translate(Math.cos(i * 0.785) * 0.68, 0.47, Math.sin(i * 0.785) * 0.68)); parts.push(merge(cake).translate(0, 1.22, 0));
  for (const s of [-1, 1]) { const x = s * len * 0.27; parts.push(paint(new THREE.IcosahedronGeometry(0.42, 1).scale(1, 0.8, 1), R.pick([0x8fe08a, 0xffb14f, 0x86c8ff]), { top: 0xffffff, topMix: 0.4 }).translate(x, 1.5, 0.1), cyl(0.55, 0.4, 0.08, 9, C.goldLt).translate(x, 1.22, 0.1)); for (let k = 0; k < 2; k++) parts.push(merge([cyl(0.04, 0.12, 0.25, 6, C.gold), cyl(0.16, 0.08, 0.26, 7, C.gold).translate(0, 0.24, 0)]).translate(s * len * (0.12 + k * 0.27), 1.22, 0.55)); }
  return merge(parts);
}
export function chair(color = C.cloth) { return merge([bevelBox(0.95, 0.5, 0.9, 0.06, C.woodDk), bevelBox(0.85, 0.2, 0.8, 0.07, color).translate(0, 0.5, 0), bevelBox(0.95, 1.5, 0.18, 0.06, C.woodDk).translate(0, 0.5, -0.42), bevelBox(0.7, 1, 0.12, 0.04, color).translate(0, 0.85, -0.32), ico(0.13, 0, C.gold).translate(-0.4, 2.08, -0.42), ico(0.13, 0, C.gold).translate(0.4, 2.08, -0.42)]); }
/** 먹구름 왕좌 */
export function throne() {
  const parts = [bevelBox(4.4, 0.6, 3.6, 0.12, C.roofRose), bevelBox(3.4, 0.9, 2.4, 0.12, C.gold).translate(0, 0.6, -0.2), bevelBox(3, 0.4, 2, 0.14, 0x8a3f70).translate(0, 1.5, 0), bevelBox(3.6, 4.6, 0.6, 0.18, C.gold).translate(0, 1.4, -1.5), bevelBox(2.8, 3.6, 0.4, 0.14, 0x8a3f70).translate(0, 1.9, -1.2)];
  for (const s of [-1, 1]) parts.push(bevelBox(0.6, 1.5, 2.2, 0.12, C.gold).translate(s * 1.75, 1.2, -0.1), ico(0.45, 1, C.goldLt).translate(s * 1.75, 2.95, 0.9)); for (let i = 0; i < 5; i++) parts.push(ico(0.75 - Math.abs(i - 2) * 0.12, 1, 0x7c79b4, { top: 0xb8b4e6 }).translate((i - 2) * 0.72, 6.2 + (2 - Math.abs(i - 2)) * 0.22, -1.5)); return merge(parts);
}
/** 떠다니는 촛불. {std, glow} */
export function candle() { return { std: merge([cyl(0.13, 0.15, 0.75, 6, C.cream), cyl(0.26, 0.16, 0.12, 7, C.gold).translate(0, -0.06, 0)]), glow: merge([ico(0.13, 0, 0xffc45a).scale(0.8, 1.7, 0.8).translate(0, 0.98, 0)]) }; }
/** 커다란 종 */
export function bell(r = 1.2) { return merge([paint(new THREE.LatheGeometry([[0.12, 1.5], [0.5, 1.42], [0.66, 1], [0.74, 0.5], [1, 0.1], [1.08, 0]].map(([x, y]) => new THREE.Vector2(x * r, (y - 1.5) * r)), 12), C.gold, { top: C.goldLt }), ico(0.2 * r, 1, 0x9a6a2a).translate(0, -1.55 * r, 0)]); }

// ───────────────── 마법 정원(허브)/하늘 ─────────────────
/** 달벚나무: 분홍 꽃 덩이 + 구부러진 줄기. {std, leaf} */
export function moonTree(h = 6, seed = 1) {
  const R = LP.rng(seed), V = (x, y, z) => new THREE.Vector3(x, y, z), b = R.range(-1, 1), c = new THREE.CatmullRomCurve3([V(0, -0.3, 0), V(b * 0.5, h * 0.3, 0.2), V(-b * 0.2, h * 0.6, 0), V(b * 0.3, h * 0.82, 0)]);
  const std = [paint(new THREE.TubeGeometry(c, 8, 0.24, 6), 0x5f5288, { top: 0xa79cd8 })], leaf = []; for (let i = 0; i < 6; i++) { const a = i * 1.1 + seed, k = i ? 1.25 : 0, rr = R.range(0.85, 1.3) * h / 5.5; leaf.push(paint(LP.roughen(new THREE.IcosahedronGeometry(rr, 1), 0.12, seed + i), 0xc777b8, { top: 0xffd3ea, topMix: 0.85, jitter: 0.07, seed: i }).translate(b * 0.3 + Math.cos(a) * k, h * (i ? R.range(0.72, 0.95) : 1.05), Math.sin(a) * k)); }
  return { std: merge(std), leaf: merge(leaf) };
}
/** 온실의 흔적: 금빛 살대만 남은 돔 */
export function greenhouseRibs(r = 9, h = 8, n = 8) { const parts = []; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU, c = new THREE.CatmullRomCurve3([[1, 0], [1, 0.4], [0.78, 0.78], [0.3, 0.98], [0, 1]].map(([x, y]) => new THREE.Vector3(Math.cos(a) * r * x, y * h, Math.sin(a) * r * x))); parts.push(paint(new THREE.TubeGeometry(c, 12, 0.11, 4), C.gold)); } parts.push(paint(new THREE.TorusGeometry(r * 0.8, 0.09, 4, 24).rotateX(Math.PI / 2).translate(0, h * 0.75, 0), C.gold), ico(0.5, 0, C.goldLt).translate(0, h + 0.3, 0)); return merge(parts); }
/** 달 조각 발판 (윗면 y=0) */
export function moonPad(r = 1.7) { return merge([cyl(r, r * 0.92, 0.3, 10, C.moon, { jitter: 0.04 }).translate(0, -0.3, 0), cyl(r * 0.94, r * 0.5, 0.5, 10, 0xb9a6ea).translate(0, -0.8, 0), paint(new THREE.TorusGeometry(r, 0.09, 4, 16).rotateX(Math.PI / 2).translate(0, -0.1, 0), C.gold), cone(r * 0.34, 0.9, 6, 0x9a7ce0).rotateX(Math.PI).translate(0, -0.75, 0)]); }
/** 보름달: 달토끼 무늬가 비치는 구 (반지름 1, 정면 +Z) */
export function fullMoon() {
  const g = new THREE.IcosahedronGeometry(1, 13), p = g.attributes.position, col = new Float32Array(p.count * 3), A = new THREE.Color(0xfff3cc), B = new THREE.Color(0xe6cf9c), D = new THREE.Color(0xd3b98c), c = new THREE.Color();
  // [cx, cy, rx, ry, 회전] 타원들로 그린 절구 찧는 토끼
  const rabbit = [[-0.18, 0.02, 0.26, 0.3, 0.3], [0.02, 0.33, 0.17, 0.16, 0], [-0.02, 0.62, 0.055, 0.2, 0.25], [0.12, 0.62, 0.055, 0.2, -0.15], [-0.1, -0.27, 0.27, 0.12, 0], [0.18, 0.08, 0.17, 0.055, 0.5], [0.38, 0.1, 0.045, 0.34, -0.12], [0.4, -0.28, 0.19, 0.13, 0]], crater = [[-0.62, 0.35, 0.13], [0.62, 0.45, 0.1], [-0.55, -0.45, 0.16], [0.15, -0.66, 0.12], [0.72, -0.15, 0.09]];
  for (let i = 0; i < p.count; i += 3) {
    const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3; c.copy(A).lerp(B, LP.clamp(LP.fbm2(x * 3 + 9, y * 3, 4) * 0.8 + 0.12));
    if (rabbit.some(([cx, cy, rx, ry, a]) => { const dx = x - cx, dy = y - cy, u = dx * Math.cos(a) + dy * Math.sin(a), v = -dx * Math.sin(a) + dy * Math.cos(a); return (u / rx) ** 2 + (v / ry) ** 2 < 1; })) c.copy(D); else if (crater.some(([cx, cy, r]) => Math.hypot(x - cx, y - cy) < r)) c.lerp(D, 0.6);
    c.multiplyScalar(1 + Math.sin(i * 7.7) * 0.02); for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (i + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
}
/** 하트 모양 목을 가진 백조 배 */
export function swanBoat() {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), neck = new THREE.CatmullRomCurve3([V(0, 0.5, 1.1), V(0, 1.3, 1.7), V(0, 2.1, 1.5), V(0, 2.5, 1.7), V(0, 2.3, 2.1)]), w = 0xf4f0ff, parts = [paint(new THREE.IcosahedronGeometry(1.4, 1).scale(0.85, 0.5, 1.25), 0xcfc8f0, { top: w }).translate(0, 0.45, 0), paint(new THREE.TubeGeometry(neck, 10, 0.22, 6), w), ico(0.34, 1, w).translate(0, 2.42, 1.95), cone(0.13, 0.45, 5, 0xff9a4a).rotateX(1.7).translate(0, 2.32, 2.2)];
  for (const s of [-1, 1]) parts.push(place(paint(new THREE.IcosahedronGeometry(1, 0).scale(0.18, 0.55, 1.1), 0xd8d2f6, { top: 0xffffff }), { x: s * 1.05, y: 0.9, z: -0.25, rx: 0.35, rz: s * -0.2 }), ico(0.06, 0, 0x2a2350).translate(s * 0.28, 2.5, 2.08)); for (let i = 0; i < 5; i++) parts.push(place(cone(0.09, 0.26, 4, C.gold), { x: Math.cos(i * 1.257) * 0.17, z: 1.92 + Math.sin(i * 1.257) * 0.17, y: 2.7 })); return merge(parts);
}
export function bat() { const wing = (s) => { const q = new Quads(1), v = [[0, 0, 0], [s * 0.6, 0.18, 0], [s * 1.2, 0, 0], [s * 0.95, 0, 0.4], [s * 0.6, 0, 0.3], [s * 0.3, 0, 0.42]]; for (const o of [[0, 1, 5], [1, 4, 5], [1, 3, 4], [1, 2, 3]]) { q.tri(v[o[0]], v[o[1]], v[o[2]], 0x4a3f86); q.tri(v[o[0]], v[o[2]], v[o[1]], 0x4a3f86); } return q.build(); }; return { body: merge([ico(0.24, 1, 0x5a4c9c), cone(0.08, 0.22, 4, 0x5a4c9c).translate(-0.1, 0.17, 0), cone(0.08, 0.22, 4, 0x5a4c9c).translate(0.1, 0.17, 0), ico(0.05, 0, 0xffe27a).translate(-0.09, 0.05, 0.21), ico(0.05, 0, 0xffe27a).translate(0.09, 0.05, 0.21)]), wing }; }
/** 계단: z=0에서 -Z로 run만큼 가며 rise만큼 오른다 */
export function stairs(w, rise, run, n, color = C.stoneLt) { const parts = []; for (let i = 0; i < n; i++) parts.push(box(w, rise * (i + 1) / n, run / n + 0.02, i % 2 ? color : C.trim, { jitter: 0.04, seed: i }).translate(0, 0, -(i + 0.5) * run / n)); return merge(parts); }
/** 계단용 매끈한 경사 충돌체 */
export function rampCollider(w, rise, run) { const g = new THREE.BufferGeometry(), x = w / 2, v = [[-x, 0, 0.3], [x, 0, 0.3], [x, rise, -run], [-x, 0, 0.3], [x, rise, -run], [-x, rise, -run], [x, 0, 0.3], [x, 0, -run], [x, rise, -run], [-x, 0, 0.3], [-x, rise, -run], [-x, 0, -run]]; g.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3)); return g; }
export const boxCol = (w, h, d, y = 0) => new THREE.BoxGeometry(w, h, d).toNonIndexed().translate(0, y + h / 2, 0);
/** 항아리 기둥 난간 (길이 X) */
export function balustrade(len) { const parts = [box(len, 0.22, 0.7, C.stoneLt), box(len, 0.2, 0.75, C.trim).translate(0, 0.95, 0)], n = Math.round(len / 0.75); for (let i = 0; i < n; i++) parts.push(cyl(0.11, 0.2, 0.75, 6, i % 2 ? C.stoneLt : C.trim).translate(-len / 2 + (i + 0.5) * len / n, 0.2, 0)); for (const s of [-1, 0, 1]) parts.push(bevelBox(0.8, 1.4, 0.9, 0.08, C.stoneLt).translate(s * (len / 2 - 0.4), 0, 0)); return merge(parts); }
/** 초승달 등받이 벤치 */
export function bench() { const parts = [bevelBox(2.4, 0.16, 0.8, 0.05, C.wood).translate(0, 0.5, 0), bevelBox(2.4, 0.5, 0.12, 0.04, C.wood).translate(0, 0.85, -0.38)]; for (const s of [-1, 1]) parts.push(bevelBox(0.2, 0.55, 0.8, 0.05, C.gold).translate(s * 0.95, 0, 0), ico(0.12, 0, C.gold).translate(s * 1.1, 1.42, -0.38)); return merge(parts); }
/** 반원으로 늘어진 꼬마전구 줄. {std: 줄, glow: 전구} (월드 좌표 a→b) */
export function garland(a, b, sag = 1.6, n = 12) {
  const std = [], glow = [], P = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t], v = (p) => new THREE.Vector3(...p);
  std.push(paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => v(P(t)))), 12, 0.03, 3), 0x4a4478)); for (let i = 1; i < n; i++) { const p = P(i / n); glow.push(ico(0.13, 0, [0xffc65a, 0xff9ab8, 0x9fd6ff][i % 3]).translate(p[0], p[1] - 0.16, p[2])); } return { std: merge(std), glow: merge(glow) };
}
/** 원형 화단: 낮은 돌테 + 생울타리 + 장미 */
export function flowerBed(r = 2.6) { const parts = [], n = 10; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU; parts.push(place(bevelBox(r * 0.64, 0.45, 0.42, 0.07, i % 2 ? C.stoneLt : C.trim, { seed: i }), { x: Math.cos(a) * r, z: Math.sin(a) * r, ry: Math.PI / 2 - a })); } parts.push(cyl(r * 0.96, r * 0.96, 0.34, 12, 0x3f8f7e, { jitter: 0.1 })); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, w = r * (i % 2 ? 0.72 : 0.6); parts.push(place(paint(LP.roughen(new THREE.IcosahedronGeometry(0.42, 1), 0.05, i), 0x2a7466, { top: 0x7cc98e, seed: i }), { x: Math.cos(a) * w, z: Math.sin(a) * w, y: 0.5 }), place(roseBloom(0.3, i % 3 ? C.rose : C.roseWh, i % 3 ? C.roseLt : 0xffffff, true), { x: Math.cos(a) * w * 1.08, z: Math.sin(a) * w * 1.08, y: 0.85, rx: 0.4 })); } return merge(parts); }
/** 숲 배경용 가벼운 분홍 나무 */
export function farTree() { const parts = [cyl(0.18, 0.3, 3, 5, 0x5a4470)]; [[0, 4, 0, 1.7, 1], [1, 3.2, 0.4, 1.15, 0], [-1, 3.4, -0.4, 1.2, 0], [0.1, 5.3, -0.1, 1.1, 0]].forEach(([x, y, z, r, d], i) => parts.push(paint(LP.roughen(new THREE.IcosahedronGeometry(r, d), 0.12, i + 3), 0x7a4f9e, { top: 0xe08fc4, topMix: 0.85, seed: i }).translate(x, y, z))); return merge(parts); }
