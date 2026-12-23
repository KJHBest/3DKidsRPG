// 화산 월드 고유 소품 모델. 별도 표기가 없으면 바닥 y=0, 정면 +Z.
// 발광 부분이 있는 소품은 { body, glow } 를 돌려준다 (body: 'std', glow: 'softglow'|'glow').
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { C } from './palette.js';

const { place, merge, box, cyl, cone, ico, bevelBox, extrude, paint, rng } = LP;
/** 반구 등 회전체: profile [[r,y],...] 를 seg각으로 돌린다 */
export const lathe = (profile, seg, color, o) => paint(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg), color, o);
/** 두 점을 잇는 막대 */
export function beam(a, b, r, color, seg = 5) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(...A.add(B).multiplyScalar(0.5).toArray());
  return paint(g, color);
}
/** 웃는 눈(^ ^) / 입 모양 아치. up=1이면 ∩, -1이면 ∪ */
const arcLine = (r, t, up, color, span = Math.PI * 0.8) => paint(new THREE.TorusGeometry(r, t, 5, 9, span).rotateZ(up > 0 ? (Math.PI - span) / 2 : Math.PI + (Math.PI - span) / 2), color);

// ───────────── 자연물 ─────────────
/** 주상절리: 육각 기둥 다발. o:{n,r(기둥 반지름),h,spread,seed,color,top} */
export function hexColumns(o = {}) {
  const { n = 7, r = 0.9, h = 5, seed = 1, color = C.basaltDark, top = C.basalt } = o, R = rng(seed), parts = [];
  const cells = [[0, 0], [1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1], [2, -1], [1, 1], [-1, 2], [-2, 1], [-1, -1], [2, 0], [0, 2], [-2, 0]];
  for (let i = 0; i < Math.min(n, cells.length); i++) {
    const [q, s] = cells[i], x = r * 1.75 * (q + s / 2), z = r * 1.52 * s, k = Math.max(0.16, 1 - Math.hypot(x, z) / (r * 5.2)) * R.range(0.72, 1.12);
    const hh = Math.max(0.5, h * (i ? k : 1));
    parts.push(place(cyl(r * 0.97, r * 1.02, hh, 6, color, { top, topMix: 0.55, jitter: 0.09, seed: seed + i }), { x, z, ry: Math.PI / 6 }));
    parts.push(place(cyl(r * 0.8, r * 0.97, r * 0.16, 6, C.ash, { jitter: 0.12, seed: seed * 3 + i }), { x, y: hh, z, ry: Math.PI / 6 }));
  }
  return merge(parts);
}
/** 불꽃나무: 숯가지에 불꽃 모양 잎이 층층이 (잎은 foliage용으로 분리) */
export function emberTree(o = {}) {
  const { h = 5, seed = 1, leaf = 0xc8425e, leafTop = 0xffa24e } = o, R = rng(seed), wood = [], leaves = [];
  let p = [0, 0, 0]; const pts = [p];
  for (let i = 1; i <= 4; i++) pts.push([R.range(-0.3, 0.3) * i * 0.5, h * 0.17 * i, R.range(-0.3, 0.3) * i * 0.5]);
  for (let i = 0; i < 4; i++) wood.push(beam(pts[i], pts[i + 1], 0.3 - i * 0.045, C.char, 6));
  const flame = (r, hh, x, y, z, s) => { const g = LP.roughen(new THREE.LatheGeometry([[0.02, 0], [0.72, 0.1], [1, 0.32], [0.74, 0.58], [0.34, 0.8], [0.02, 1.08]].map(([a, b]) => new THREE.Vector2(a * r, b * hh)), 7), r * 0.07, s); g.translate(x, y, z); leaves.push(paint(g, leaf, { top: leafTop, topMix: 0.95, jitter: 0.08, seed: s })); };
  flame(h * 0.27, h * 0.66, pts[4][0], h * 0.42, pts[4][2], seed);
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + seed, d = h * 0.2; const at = [Math.cos(a) * d, h * R.range(0.34, 0.46), Math.sin(a) * d]; wood.push(beam(pts[2], at, 0.1, C.char)); flame(h * R.range(0.13, 0.18), h * R.range(0.3, 0.42), ...at, seed + i + 1); }
  return { wood: merge(wood), leaves: merge(leaves) };
}
/** 민트 크리스탈 다발: 기울어진 육각 결정. 면마다 명암을 줘 unlit에서도 입체로 보인다 */
export function mintCrystal(o = {}) {
  const { h = 2.4, n = 5, seed = 1, color = C.mint, top = C.mintTop, dark = C.mintDark } = o, R = rng(seed), parts = [];
  for (let i = 0; i < n; i++) {
    const k = i ? R.range(0.32, 0.68) : 1, hh = h * k, r = h * 0.135 * (0.6 + k * 0.5), a = i * 2.4 + R();
    const g = new THREE.CylinderGeometry(r, r * 0.8, hh * 0.74, 6).translate(0, hh * 0.37, 0).toNonIndexed(), tip = new THREE.ConeGeometry(r, hh * 0.3, 6).translate(0, hh * 0.89, 0).toNonIndexed();
    const shade = (geo, base, hi) => { const q = paint(geo, base, { top: hi, topMix: 0.6, jitter: 0.03, seed }), nn = q.attributes.normal, c = q.attributes.color; for (let j = 0; j < nn.count; j++) { const l = 0.62 + 0.42 * Math.max(0, nn.getX(j) * -0.5 + nn.getY(j) * 0.6 + nn.getZ(j) * 0.45); c.setXYZ(j, c.getX(j) * l, c.getY(j) * l, c.getZ(j) * l); } return q; };
    parts.push(place(merge([shade(g, dark, color), shade(tip, color, top)]), { x: i ? Math.cos(a) * h * 0.15 : 0, z: i ? Math.sin(a) * h * 0.15 : 0, y: -0.1, rz: i ? -Math.cos(a) * 0.55 : 0.07, rx: i ? Math.sin(a) * 0.55 : 0 }));
  }
  return merge(parts);
}

// ───────────── 대장간 마을 ─────────────
/** 화덕집: 가마처럼 둥근 집. 굴뚝은 뒤쪽 */
export function kilnHouse(o = {}) {
  const { r = 2.6, wall = 0xd99a86, roof = C.copperDark, door = 0x7a4a78, seed = 1 } = o, body = [], glow = [];
  body.push(cyl(r * 1.08, r * 1.16, 0.5, 10, C.basalt, { jitter: 0.1, seed }));
  body.push(lathe([[r, 0.4], [r * 1.02, r * 0.55], [r * 0.9, r * 0.95]], 10, wall, { jitter: 0.07, top: 0xf0c0a0, seed }));
  body.push(lathe([[r * 1.14, r * 0.86], [r * 1.02, r * 1.0], [r * 0.72, r * 1.34], [r * 0.3, r * 1.62], [0.01, r * 1.7]], 10, roof, { top: C.copper, jitter: 0.08, seed }));
  body.push(cyl(r * 1.14, r * 0.95, 0.12, 10, C.copperDark).translate(0, r * 0.8, 0));
  body.push(place(cyl(0.42, 0.55, r * 1.2, 7, C.basalt, { jitter: 0.12, seed }), { x: r * 0.45, y: r * 0.95, z: -r * 0.35 }), place(cyl(0.6, 0.5, 0.32, 7, C.copper), { x: r * 0.45, y: r * 2.1, z: -r * 0.35 }));
  // 문과 차양
  const arch = (w, h) => [[-w, 0], [w, 0], [w, h * 0.6], [w * 0.7, h * 0.88], [0, h], [-w * 0.7, h * 0.88], [-w, h * 0.6]];
  body.push(place(extrude(arch(0.95, 2.1), 0.5, C.basaltDark), { z: r * 0.98, y: 0.25 }), place(extrude(arch(0.72, 1.8), 0.24, door, { jitter: 0.1 }), { z: r * 1.12, y: 0.3 }), place(ico(0.1, 0, C.brass), { x: 0.4, y: 1.1, z: r * 1.2 }));
  body.push(place(bevelBox(1.9, 0.3, 1, 0.08, C.basalt), { z: r * 1.25 }));
  for (const s of [-1, 1]) { const a = s * 0.95, x = Math.sin(a) * r, z = Math.cos(a) * r; body.push(place(cyl(0.52, 0.52, 0.24, 8, C.basaltDark).rotateX(Math.PI / 2), { x, y: r * 0.56, z, ry: a })); glow.push(place(cyl(0.38, 0.38, 0.3, 8, 0xffd487).rotateX(Math.PI / 2), { x: x * 1.02, y: r * 0.56, z: z * 1.02, ry: a })); body.push(place(box(0.07, 0.8, 0.12, C.basaltDark).translate(0, -0.4, 0), { x: x * 1.07, y: r * 0.56, z: z * 1.07, ry: a })); }
  return { body: merge(body), glow: merge(glow) };
}
/** 거대 모루 (윗면 y≈2.5, 길이 6). 밟고 올라설 수 있다 */
export function giantAnvil() {
  const prof = [[-1.5, 0], [1.5, 0], [1.4, 0.35], [0.75, 0.75], [0.75, 1.2], [1.7, 1.55], [2.0, 2.2], [-3.4, 2.2], [-2.6, 1.75], [-1.2, 1.45], [-0.75, 1.15], [-0.75, 0.75], [-1.4, 0.35]];
  return merge([place(cyl(2.1, 2.35, 0.5, 10, C.woodDark, { jitter: 0.12 }), {}), place(cyl(2.12, 2.12, 0.14, 10, C.brass), { y: 0.2 }), place(extrude(prof, 1.5, C.iron, { top: C.ironLight, bevel: 0.1, jitter: 0.05 }), { y: 0.5 }), place(extrude([[-0.7, 0], [0.7, 0], [0.7, 0.05], [-0.7, 0.05]], 1.3, 0xc3c9ee), { y: 2.78, x: 0.2 })]);
}
/** 물레망치: { frame, arm(회전축 원점, 머리는 -X쪽 3.4m) } */
export function tripHammer() {
  const frame = []; for (const s of [-1, 1]) frame.push(beam([-0.5, 0, s * 1.0], [0, 4.3, s * 0.75], 0.17, C.wood, 6), beam([0.9, 0, s * 1.0], [0, 4.3, s * 0.75], 0.17, C.wood, 6), place(box(2, 0.2, 0.32, C.woodDark), { x: 0.2, y: 1.2, z: s * 0.95 }));
  frame.push(beam([0, 4.1, -1.05], [0, 4.1, 1.05], 0.16, C.brass, 8), place(bevelBox(2.4, 0.4, 2.8, 0.1, C.basalt), { x: 0.2 }));
  const arm = merge([beam([1.7, 0, 0], [-3.5, 0, 0], 0.17, C.wood, 6), place(bevelBox(1.05, 1.7, 1.05, 0.16, C.iron, { top: C.ironLight }), { x: -3.4, y: -1.25 }), place(cyl(0.62, 0.62, 0.2, 8, C.brass), { x: -3.4, y: -0.9 }), place(bevelBox(0.7, 0.8, 0.8, 0.1, C.basalt), { x: 1.7, y: -0.4 })]);
  return { frame: merge(frame), arm };
}
/** 용광로 아저씨: 웃는 얼굴의 큰 화덕 */
export function furnace() {
  const body = [
    cyl(2.9, 3.2, 0.7, 10, C.basalt, { jitter: 0.1 }), lathe([[2.7, 0.6], [2.95, 1.9], [2.65, 3.6], [1.7, 5], [1.05, 5.7], [1.0, 7.4]], 10, C.copperDark, { top: 0xe09a72, jitter: 0.08 }),
    place(cyl(1.35, 1.1, 0.5, 10, C.brass), { y: 7.2 }), place(cyl(3.02, 3.0, 0.3, 10, C.brass), { y: 1.75 }), place(cyl(1.85, 2.0, 0.26, 10, C.brass), { y: 4.6 }),
  ];
  const mouth = [[-1.35, 0.55], [1.35, 0.55], [1.25, -0.25], [0.7, -0.85], [-0.7, -0.85], [-1.25, -0.25]];
  body.push(place(extrude(mouth.map(([x, y]) => [x * 1.22, y * 1.22]), 0.5, C.basaltDark), { y: 2.2, z: 2.72 }));
  for (let i = -1; i <= 1; i++) body.push(place(box(0.16, 1.2, 0.16, C.char), { x: i * 0.62, y: 1.45, z: 3.08 }));
  for (const s of [-1, 1]) body.push(place(arcLine(0.42, 0.11, 1, C.char), { x: s * 0.95, y: 3.45, z: 2.62, rx: -0.2, ry: s * 0.3 }), place(cyl(0.3, 0.3, 0.12, 7, C.coral).rotateX(Math.PI / 2), { x: s * 1.55, y: 3.15, z: 2.42, ry: s * 0.6 }));
  for (const s of [-1, 1]) body.push(beam([s * 2.6, 1.2, 0.4], [s * 3.7, 1.2, 0.6], 0.32, C.copper, 7), beam([s * 3.7, 1.2, 0.6], [s * 3.7, 3.1, 0.6], 0.32, C.copper, 7), place(ico(0.42, 1, C.copper), { x: s * 3.7, y: 1.2, z: 0.6 }), place(cyl(0.5, 0.36, 0.3, 7, C.brass), { x: s * 3.7, y: 3.1, z: 0.6 }));
  return { body: merge(body), glow: place(extrude(mouth, 0.34, 0xf26a24, { top: 0xffc35a }), { y: 2.2, z: 2.86 }) };
}
/** 광차. load: 'ore' | 'coal' | null. 바퀴 바닥 y=0 */
export function minecart(o = {}) {
  const { load = 'ore', color = C.copper, seed = 1 } = o, R = rng(seed), body = [], glow = [];
  body.push(place(extrude([[-0.85, 0], [0.85, 0], [1.15, 1.05], [-1.15, 1.05]], 1.35, color, { bevel: 0.05, jitter: 0.08 }), { y: 0.5 }), place(bevelBox(2.55, 0.18, 1.7, 0.05, C.brass), { y: 1.5 }), place(box(1.9, 0.18, 0.9, C.char), { y: 0.36 }));
  for (const x of [-0.6, 0.6]) for (const s of [-1, 1]) body.push(place(cyl(0.34, 0.34, 0.16, 9, C.iron).rotateX(Math.PI / 2), { x, y: 0.34, z: s * 0.66 }), place(cyl(0.13, 0.13, 0.22, 6, C.brass).rotateX(Math.PI / 2), { x, y: 0.34, z: s * 0.68 }));
  for (const s of [-1, 1]) for (const x of [-0.7, 0, 0.7]) body.push(place(ico(0.09, 0, C.brass), { x, y: 1.05, z: s * 0.76 }));
  if (load === 'ore') { body.push(place(LP.rock(0.72, C.basalt, { seed }), { y: 1.35, sx: 1.2 })); for (let i = 0; i < 3; i++) glow.push(place(mintCrystal({ h: R.range(0.8, 1.2), n: 3, seed: seed + i }), { x: (i - 1) * 0.55, y: 1.6, z: R.range(-0.25, 0.25), rz: (1 - i) * 0.3 })); }
  if (load === 'coal') for (let i = 0; i < 6; i++) body.push(place(ico(R.range(0.28, 0.42), 0, i % 3 ? C.char : 0x57456e, { seed: i }), { x: R.range(-0.8, 0.8), y: 1.6, z: R.range(-0.4, 0.4), ry: i }));
  return { body: merge(body), glow: glow.length ? merge(glow) : null };
}
/** 폴리라인 [[x,y,z],...] 을 따라 침목과 레일. 월드 좌표 그대로 만든다 */
export function rails(pts, o = {}) {
  const parts = [], gauge = 0.66; let carry = 0; const v = pts.map((p) => new THREE.Vector3(...p));
  for (let i = 0; i < v.length - 1; i++) {
    const a = v[i], c = v[i + 1], d = c.clone().sub(a), L = d.length(), ry = Math.atan2(-d.z, d.x), nx = -Math.sin(ry), nz = -Math.cos(ry);
    for (const s of [-1, 1]) parts.push(beam([a.x + nx * s * gauge, a.y + 0.2, a.z + nz * s * gauge], [c.x + nx * s * gauge, c.y + 0.2, c.z + nz * s * gauge], 0.07, C.ironLight, 4));
    for (; carry < L; carry += o.gap ?? 0.95) { const p = a.clone().addScaledVector(d, carry / L); parts.push(place(box(0.34, 0.14, 2, C.woodDark, { jitter: 0.15, seed: carry * 9 + i }), { x: p.x, y: p.y, z: p.z, ry })); } carry -= L;
  }
  return merge(parts);
}
/** 크리스탈 가로등 */
export function crystalLamp(h = 3.2) {
  const body = [cyl(0.34, 0.5, 0.3, 6, C.basalt), cyl(0.1, 0.16, h, 6, C.char).translate(0, 0.2, 0), place(cyl(0.42, 0.24, 0.16, 6, C.brass), { y: h }), place(cone(0.5, 0.42, 6, C.copper), { y: h + 0.98 })];
  for (let i = 0; i < 3; i++) body.push(place(box(0.06, 0.9, 0.06, C.brass), { x: Math.cos(i * 2.1) * 0.36, z: Math.sin(i * 2.1) * 0.36, y: h + 0.12 }));
  return { body: merge(body), glow: place(paint(new THREE.OctahedronGeometry(0.3), C.mint, { top: C.mintTop, jitter: 0.12 }), { y: h + 0.56, sy: 1.35 }) };
}
/** 증기 배출구: 황동 테를 두른 파이프. r=안쪽 반지름, 발판 높이 거의 없음 */
export function steamVent(r = 2) {
  const parts = [cyl(r * 1.05, r * 1.25, 0.22, 12, C.basalt, { jitter: 0.1 }), paint(new THREE.TorusGeometry(r * 0.98, 0.17, 5, 14).rotateX(Math.PI / 2).translate(0, 0.26, 0), C.brass), place(cyl(r * 0.88, r * 0.88, 0.06, 12, 0xffd9b8), { y: 0.2 })];
  for (let i = -2; i <= 2; i++) parts.push(place(box(0.14, 0.12, Math.sqrt(Math.max(0.1, 0.78 - (i * 0.36) ** 2)) * r * 2, C.char), { x: i * 0.36 * r, y: 0.24 }));
  for (let i = 0; i < 8; i++) parts.push(place(ico(0.12, 0, C.cream), { x: Math.cos(i * 0.785) * r * 0.98, y: 0.42, z: Math.sin(i * 0.785) * r * 0.98 }));
  return merge(parts);
}
/** 황동 파이프(꺾은선)와 밸브 핸들 */
export function pipe(pts, r = 0.26) {
  const parts = []; for (let i = 0; i < pts.length - 1; i++) parts.push(beam(pts[i], pts[i + 1], r, C.copper, 7)); for (const p of pts) parts.push(place(ico(r * 1.35, 1, C.brass), { x: p[0], y: p[1], z: p[2] })); return merge(parts);
}

// ───────────── 노천 광산 ─────────────
/** 권양탑: 높이 11m 나무 탑. 꼭대기 바퀴는 wheel()로 따로 */
export function headframe() {
  const p = [], T = 10.2; for (const x of [-1, 1]) for (const z of [-1, 1]) p.push(beam([x * 2.5, 0, z * 2.2], [x * 0.9, T, z * 0.9], 0.24, C.wood, 6));
  for (const [y, k] of [[2.6, 0.755], [5.4, 0.48], [8, 0.22]]) { const w = 0.9 + 1.6 * k, d = 0.9 + 1.3 * k; for (const z of [-1, 1]) { p.push(beam([-w, y, z * d], [w, y, z * d], 0.14, C.woodDark)); if (y > 3) p.push(beam([-w * 1.15, y - 2.6, z * d * 1.15], [w, y, z * d], 0.09, C.brass)); } for (const x of [-1, 1]) p.push(beam([x * w, y, -d], [x * w, y, d], 0.14, C.woodDark)); }
  p.push(place(bevelBox(2.9, 0.3, 2.6, 0.08, C.woodDark), { y: T }), place(extrude([[-2, 0], [2, 0], [0, 1.5]], 3.2, C.copperDark, { top: C.copper, jitter: 0.1 }), { y: T + 3.1 })); for (const x of [-1, 1]) for (const z of [-1, 1]) p.push(beam([x * 1.25, T, z * 1.1], [x * 1.25, T + 3.2, z * 1.1], 0.12, C.wood)); return merge(p);
}
/** 살이 달린 큰 바퀴 (중심 기준, XY평면) */
export function wheel(r = 1.3, color = C.brass) {
  const p = [paint(new THREE.TorusGeometry(r, 0.13, 5, 14), color), cyl(0.24, 0.24, 0.5, 7, C.iron).translate(0, -0.25, 0).rotateX(Math.PI / 2)]; for (let i = 0; i < 3; i++) p.push(beam([Math.cos(i * 1.047) * r, Math.sin(i * 1.047) * r, 0], [-Math.cos(i * 1.047) * r, -Math.sin(i * 1.047) * r, 0], 0.07, C.wood)); return merge(p);
}
/** 삭도 기둥: 높이 h, 꼭대기 좌우 팔 */
export function pylon(h = 8) {
  const p = [bevelBox(1.8, 0.6, 1.8, 0.12, C.basalt)]; for (const s of [-1, 1]) p.push(beam([s * 0.75, 0.4, 0], [s * 0.22, h, 0], 0.18, C.wood, 6)); for (let y = 1.8; y < h - 1; y += 1.8) p.push(beam([-0.7, y, 0], [0.7, y, 0], 0.1, C.woodDark)); p.push(beam([-3.6, h, 0], [3.6, h, 0], 0.17, C.woodDark, 6)); for (const s of [-1, 1]) p.push(place(cyl(0.36, 0.36, 0.2, 8, C.brass).rotateX(Math.PI / 2), { x: s * 3, y: h + 0.32 }), beam([s * 3, h, 0], [0, h - 1.6, 0], 0.09, C.brass)); return merge(p);
}
/** 삭도 바구니: 윗면 y=0 발판(충돌용 floor)과 장식(hanger: 케이블까지 rope m) */
export function skyBucket(rope = 5) {
  const floor = cyl(2.1, 1.75, 0.7, 8, C.wood, { jitter: 0.12 }).translate(0, -0.7, 0), dec = [cyl(2.2, 2.2, 0.2, 8, C.brass).translate(0, -0.3, 0), cyl(1.95, 1.85, 0.2, 8, C.copper).translate(0, -0.72, 0), cone(1.6, 0.8, 8, C.woodDark).rotateX(Math.PI).translate(0, -0.62, 0)];
  for (const s of [-1, 1]) dec.push(beam([s * 2.1, -0.2, 0], [s * 1.7, 1.6, 0], 0.09, C.brass), beam([s * 1.7, 1.6, 0], [0, rope - 0.4, 0], 0.07, C.iron)); dec.push(place(wheel(0.42), { y: rope }));
  return { floor, dec: merge(dec) };
}

// ───────────── 생물 ─────────────
/** 바위거북: 등딱지 윗면 y=0, 반지름 r. { shell(충돌), body, flipper(어깨 원점, +X로 뻗음) } 머리는 +Z */
export function rockTurtle(r = 2.6) {
  const shell = merge([cyl(r, r * 1.06, 0.34, 9, C.path, { jitter: 0.07 }).translate(0, -0.34, 0), cyl(r * 1.06, r * 0.72, 1.0, 9, C.basalt, { jitter: 0.1 }).translate(0, -1.32, 0)]);
  const b = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; b.push(place(LP.bevelBox(r * 0.5, 0.46, 0.42, 0.1, i % 2 ? C.mintDark : C.brass), { x: Math.sin(a) * r * 1.02, y: -0.72, z: Math.cos(a) * r * 1.02, ry: a })); }
  b.push(paint(LP.roughen(new THREE.IcosahedronGeometry(1.02, 1), 0.05).scale(1, 0.92, 1.05).translate(0, -0.5, r + 0.95), 0x9f86c4, { top: 0xcdb2dc })); b.push(place(cyl(0.5, 0.6, 1, 7, 0x9f86c4).rotateX(Math.PI / 2), { y: -0.75, z: r - 0.2 }));
  for (const s of [-1, 1]) { b.push(place(ico(0.24, 1, 0x2c2148), { x: s * 0.52, y: -0.28, z: r + 1.72, sy: 1.25, sz: 0.5 }), place(ico(0.08, 0, 0xffffff), { x: s * 0.46, y: -0.14, z: r + 1.8, sz: 0.6 }), place(ico(0.17, 1, C.pink), { x: s * 0.76, y: -0.62, z: r + 1.6, sz: 0.4 })); }
  b.push(place(arcLine(0.2, 0.045, -1, 0x2c2148), { y: -0.5, z: r + 1.98 })); b.push(place(cone(0.35, 1, 5, 0x9f86c4).rotateX(-Math.PI / 2), { y: -0.9, z: -r - 0.2 }));
  const flipper = extrude([[0, -0.45], [1.0, -0.62], [1.9, -0.2], [1.95, 0.15], [1.2, 0.5], [0, 0.45]], 0.22, 0x9f86c4, { bevel: 0.06 }).rotateX(Math.PI / 2);
  return { shell, body: merge(b), flipper };
}
/** 용암 물고기 (중심 기준, 머리 +X) */
export function lavaFish() {
  const p = [paint(LP.roughen(new THREE.IcosahedronGeometry(0.8, 1), 0.04).scale(1.25, 0.95, 0.75), 0xe8552e, { top: 0xffc25a, jitter: 0.06 })];
  p.push(place(extrude([[0, 0], [-1, 0.75], [-0.72, 0], [-1, -0.75]], 0.16, 0xffa03c), { x: -0.8 }), place(extrude([[0.3, 0], [-0.5, 0.75], [-0.6, 0]], 0.14, 0xffa03c), { y: 0.62 }));
  for (const s of [-1, 1]) p.push(place(ico(0.21, 1, 0xffffff), { x: 0.6, y: 0.2, z: s * 0.46, sz: 0.5 }), place(ico(0.12, 1, 0x2c1a35), { x: 0.68, y: 0.2, z: s * 0.54, sz: 0.5 }), place(extrude([[0, 0], [-0.55, -0.4], [-0.5, 0.1]], 0.08, 0xffa03c), { x: 0, y: -0.1, z: s * 0.6, ry: s * 0.6 }));
  return merge(p);
}
/** 아기 용: { body(머리 +Z), wing(어깨 원점, +X로 뻗음) } */
export function babyDragon(col = 0x4fc9b0, belly = 0xffe9c0) {
  const p = [paint(LP.roughen(new THREE.IcosahedronGeometry(1, 1), 0.04).scale(0.95, 0.95, 1.2), col, { top: 0x9af0cf }), place(ico(0.85, 1, belly), { y: -0.24, z: 0.24, sy: 0.85 })];
  p.push(paint(LP.roughen(new THREE.IcosahedronGeometry(0.78, 1), 0.03).translate(0, 0.85, 1.25), col, { top: 0x9af0cf }), place(ico(0.46, 1, belly), { y: 0.62, z: 1.86, sy: 0.7 }));
  for (const s of [-1, 1]) p.push(place(ico(0.2, 1, 0x2c2148), { x: s * 0.42, y: 1.02, z: 1.82, sy: 1.3, sz: 0.5 }), place(ico(0.07, 0, 0xffffff), { x: s * 0.38, y: 1.12, z: 1.92 }), place(cone(0.16, 0.6, 5, 0xffb25a), { x: s * 0.38, y: 1.45, z: 0.95, rx: -0.5, rz: -s * 0.3 }), place(ico(0.3, 0, col), { x: s * 0.5, y: -0.85, z: 0.45, sz: 1.3 }), place(ico(0.06, 0, 0x2c2148), { x: s * 0.13, y: 0.76, z: 2.24 }));
  for (let i = 0; i < 4; i++) { const t = i / 4; p.push(place(ico(0.5 - t * 0.32, 0, col), { y: -0.1 + t * t * 0.7, z: -1.05 - i * 0.48 })); p.push(place(cone(0.17, 0.4, 4, 0xffb25a), { y: 0.95 - i * 0.24 + (i > 1 ? 0.05 : 0), z: 0.25 - i * 0.55, rx: -0.4 })); }
  p.push(place(extrude([[0, 0.42], [0.36, 0], [0, -0.42], [-0.36, 0]], 0.14, 0xffb25a), { y: 0.75, z: -2.9, rx: Math.PI / 2 }));
  const wing = merge([extrude([[0, 0.3], [1.2, 0.95], [2.6, 0.7], [2.15, 0.2], [1.9, -0.35], [1.35, -0.1], [0.9, -0.55], [0.5, -0.15], [0, -0.3]], 0.08, 0xffb25a, { jitter: 0.08 }).rotateX(Math.PI / 2), beam([0, 0.03, -0.25], [1.2, 0.05, -0.95], 0.09, col), beam([1.2, 0.05, -0.95], [2.6, 0.05, -0.7], 0.07, col)]);
  return { body: merge(p), wing };
}
/** 줄무늬 열기구 (바구니 바닥 y=0) */
export function balloon(a = C.coral, b = C.cream) {
  const parts = [bevelBox(1.5, 1.1, 1.5, 0.12, C.wood), place(bevelBox(1.7, 0.2, 1.7, 0.05, C.brass), { y: 1.05 })]; for (const x of [-1, 1]) for (const z of [-1, 1]) parts.push(beam([x * 0.65, 1, z * 0.65], [x * 1.1, 3.2, z * 1.1], 0.05, C.char, 4));
  const prof = [[0.9, 3], [2.2, 4.4], [3.3, 6.2], [3.5, 7.8], [2.8, 9.4], [1.4, 10.5], [0.01, 10.8]];
  for (let i = 0; i < 8; i++) parts.push(paint(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 2, i * Math.PI / 4, Math.PI / 4), i % 2 ? a : b, { jitter: 0.03 })); return merge(parts);
}

// ───────────── 심술 대왕의 얼음 성문 ─────────────
/** 성벽 + 열린 문구멍(gap). 높이 h. 문 위에는 심술 구름 문장과 고드름 */
export function frostGate(gap = 6.4, h = 8.5, span = 30) {
  const p = [], R = rng(5), side = (span - gap) / 2, stone = 0x5a5597, stoneTop = 0x857cc4;
  for (const s of [-1, 1]) {
    const cx = s * (gap / 2 + side / 2); p.push(place(box(side, h - 1.4, 1.9, stone, { top: stoneTop, jitter: 0.06 }), { x: cx }));
    for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) { const w = side / 4 * R.range(0.55, 0.9); p.push(place(bevelBox(w, 1.05, 0.3, 0.07, R() > 0.4 ? 0x6b66ab : 0x514c8c, { jitter: 0.08, seed: r * 9 + i }), { x: cx + (i - 1.5) * side / 4 + (r % 2 ? 0.5 : -0.3) * 0.8, y: 0.4 + r * 1.45, z: 0.92 })); }
    p.push(place(cyl(1.5, 1.75, h + 0.8, 8, stone, { top: stoneTop }), { x: s * (gap / 2 + 1.35), z: 0.1 }), place(cyl(1.85, 1.5, 0.5, 8, 0x9a90d8), { x: s * (gap / 2 + 1.35), y: h + 0.7, z: 0.1 }), place(cone(1.95, 2.8, 8, 0x3f6fae, { top: C.iceTop, topMix: 0.8 }), { x: s * (gap / 2 + 1.35), y: h + 1.15, z: 0.1 }));
    for (let x = gap / 2 + 3.6; x < span / 2; x += 2) p.push(place(bevelBox(1.15, 1, 1.9, 0.1, 0x7d75bd), { x: s * x, y: h - 1.45 }), place(box(1.2, 0.16, 1.95, C.iceTop), { x: s * x, y: h - 0.46 }));
  }
  p.push(place(bevelBox(gap + 0.8, 1.9, 1.8, 0.16, stone, { top: stoneTop }), { y: h - 1.9 }));
  // 심술 구름 문장
  const cl = [[0, 0, 1.05], [-0.95, -0.2, 0.75], [0.95, -0.2, 0.75], [-0.45, 0.45, 0.75], [0.5, 0.42, 0.72]]; for (const [x, y, r] of cl) p.push(place(ico(r, 1, 0x8f86c9, { top: 0xc9c2f2 }), { x, y: h - 0.2 + y, z: 1.0, sz: 0.55 }));
  for (const s of [-1, 1]) p.push(place(ico(0.18, 1, 0x241a42), { x: s * 0.42, y: h - 0.2, z: 1.62, sz: 0.4 }), place(box(0.62, 0.15, 0.14, 0x241a42), { x: s * 0.46, y: h + 0.1, z: 1.6, rz: s * 0.42 })); p.push(place(arcLine(0.3, 0.07, 1, 0x241a42), { y: h - 0.85, z: 1.6 }));
  const ice = []; for (let i = 0; i < 26; i++) { const x = (i / 25 - 0.5) * (span - 1), inGap = Math.abs(x) < gap / 2; ice.push(place(cone(R.range(0.16, 0.32), R.range(0.7, inGap ? 1.3 : 2.1), 5, C.ice, { top: C.iceTop }).rotateX(Math.PI), { x, y: (inGap ? h - 1.85 : h - 1.5), z: 1.0 })); }
  return { body: merge(p), glow: null, ice: merge(ice) };
}
/** 작은 소품: 통, 상자, 곡괭이, 삽, 이정표 깃발 */
export const barrel = () => merge([lathe([[0.42, 0], [0.56, 0.35], [0.56, 0.75], [0.42, 1.1], [0.01, 1.1]], 8, C.wood, { jitter: 0.12 }), cyl(0.57, 0.57, 0.1, 8, C.brass).translate(0, 0.24, 0), cyl(0.57, 0.57, 0.1, 8, C.brass).translate(0, 0.76, 0)]);
export const crate = (s = 1.1) => merge([bevelBox(s, s, s, 0.05, C.wood, { jitter: 0.12 }), ...[-1, 1].flatMap((k) => [place(box(s * 1.04, s * 0.14, s * 1.04, C.woodDark), { y: k > 0 ? s * 0.84 : s * 0.02 })])]);
export const pickaxe = () => merge([beam([0, 0, 0], [0, 1.9, 0], 0.08, C.wood), extrude([[-0.95, -0.22], [-0.4, 0.14], [0.4, 0.14], [0.95, -0.22], [0.4, -0.06], [-0.4, -0.06]], 0.16, C.ironLight).translate(0, 1.75, 0)]);
export function banner(h = 5, color = C.ember) { return { pole: merge([cyl(0.09, 0.14, h, 6, C.char), place(ico(0.2, 0, C.brass), { y: h + 0.1 }), beam([0, h - 0.3, 0], [1.3, h - 0.3, 0], 0.06, C.char)]), flag: place(merge([extrude([[0, 0], [1.2, 0], [1.2, -2.1], [0.6, -1.6], [0, -2.1]], 0.05, color, { jitter: 0.04 }), extrude([[0.6, -0.3], [0.9, -0.85], [0.6, -1.15], [0.3, -0.85]], 0.1, C.cream)]), { y: h - 0.35 }) }; }

// ───────────── 화산 얼굴 ─────────────
/** 웃는 얼굴 파츠(원점=얼굴 중심, +Z 정면, 크기 s) */
export function volcanoFace(s = 1) {
  const dark = 0x3a2050, p = [];
  for (const k of [-1, 1]) p.push(place(arcLine(1.25 * s, 0.32 * s, 1, dark), { x: k * 3.3 * s, y: 0.9 * s, ry: k * 0.18 }), place(paint(new THREE.CylinderGeometry(1.15 * s, 1.15 * s, 0.4 * s, 9).rotateX(Math.PI / 2), 0xff8a86), { x: k * 5.1 * s, y: -1.0 * s, z: -0.7 * s, ry: k * 0.35 }));
  p.push(place(paint(new THREE.CircleGeometry(1.9 * s, 10, Math.PI, Math.PI), dark), { y: -0.6 * s, z: 0.25 * s }), place(paint(new THREE.CircleGeometry(1.0 * s, 8, Math.PI * 1.08, Math.PI * 0.84), 0xff7a6a), { y: -1.25 * s, z: 0.4 * s }));
  return merge(p);
}
/** 거대한 엄마 화산. 분화구 높이 y=60, 아래로 -80까지 이어진 치마 */
export function mamaVolcano() {
  const prof = [[150, -80], [104, -30], [74, 0], [49, 22], [31, 42], [20, 56], [17.5, 60], [14, 60.5], [11, 55], [0.1, 53]];
  const g = LP.roughen(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 18), 1.6, 5);
  const body = [paint(g, 0x59407f, { top: 0x9a5f92, topMix: 0.9, jitter: 0.05 })], glow = [];
  // 흘러내린 용암 줄기
  const drip = (a, y1, w) => { const n = 7, v = []; const rad = (y) => { for (let i = 1; i < prof.length - 3; i++) if (y >= prof[i - 1][1] && y <= prof[i][1]) return LP.lerp(prof[i - 1][0], prof[i][0], (y - prof[i - 1][1]) / (prof[i][1] - prof[i - 1][1])); return 18; }; for (let i = 0; i < n; i++) { const q = (t) => { const y = 61 - (61 - y1) * t, r = rad(Math.min(59, y)) + 1.8, aa = a + Math.sin(t * 7 + a) * 0.05, ww = w * (1 - t * 0.55) * (t >= 1 ? 0.2 : 1); return [[Math.sin(aa - ww / r) * r, y, Math.cos(aa - ww / r) * r], [Math.sin(aa + ww / r) * r, y, Math.cos(aa + ww / r) * r]]; }; const [A, B] = q(i / n), [D, E] = q((i + 1) / n); v.push(...A, ...D, ...E, ...A, ...E, ...B); } const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); glow.push(paint(gg, 0xe84a32, { top: 0xffb050, jitter: 0.06 })); };
  for (const [a, y1, w] of [[0.62, 20, 3.4], [-0.7, 8, 4.2], [0.05, 49, 4.5], [-0.32, 46, 2.6], [1.5, 10, 4], [-1.6, 24, 4], [2.6, 10, 4]]) drip(a, y1, w);
  glow.push(cyl(14, 13, 1.5, 14, 0xffb452).translate(0, 57, 0));
  body.push(place(volcanoFace(3.7), { y: 28, z: 45.5, rx: -0.62 })); return { body: merge(body), glow: merge(glow) };
}
