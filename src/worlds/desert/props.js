// 황금 사막 전용 소품. 모두 paint된 지오메트리(바닥 y=0, 정면 +Z)를 돌려준다.
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';

/** 월드 팔레트: 지배색 황금/살구, 보조색 청록, 포인트 루비 */
export const C = {
  sand: 0xf8cb84, sandHi: 0xffe9bd, stone: 0xe8bf8a, stoneHi: 0xfbe2b4, stoneLo: 0xb98468, rock: 0xcf7f68, dark: 0x6d4058,
  teal: 0x2bada6, tealHi: 0x6fdccb, tealLo: 0x1d7a86, ruby: 0xd8365c, rubyHi: 0xff7a8c, gold: 0xf5b52e, goldHi: 0xffdc6b, cream: 0xfbe8c2, violet: 0x8a5f9e, wood: 0x9a6238, woodLo: 0x74452c, leaf: 0x3f9e56, leafHi: 0xa9d660,
};
const TAU = Math.PI * 2;
const at = (g, o) => LP.place(g, o);
const mirror = (fn) => [-1, 1].map(fn);
/** 삼각형 목록([x,y,z]×3n)을 칠한 지오메트리로 */
export function tris(v, color, o) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3)); return LP.paint(g, color, o); }
/** 회전체: profile [[r,y],...](아래→위), 면마다 색을 고른다 colorAt(칸 i, 층 j) */
export function lathe(profile, seg, colorAt, o = {}) {
  const by = new Map(), a0 = o.start ?? 0, arc = o.arc ?? TAU, P = (i, j) => { const a = a0 + (i / seg) * arc, [r, y] = profile[j]; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < seg; i++) {
    const c = colorAt(i, j); if (c == null) continue; if (!by.has(c)) by.set(c, []); const v = by.get(c), p00 = P(i, j), p01 = P(i, j + 1), p11 = P(i + 1, j + 1), p10 = P(i + 1, j);
    if (profile[j + 1][0] > 1e-3) v.push(p00, p01, p11); if (profile[j][0] > 1e-3) v.push(p00, p11, p10);
  }
  return LP.merge([...by].map(([c, v], i) => tris(v, c, { jitter: o.jitter ?? 0.05, seed: i + 1 })));
}
/** 곡선을 따라가는 굵기 변화 튜브 */
export function limb(pts, r0, r1, color, o = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n = o.n ?? 8, seg = o.seg ?? 6, g = new THREE.TubeGeometry(c, n, 1, seg), p = g.attributes.position, m = new THREE.Vector3();
  for (let i = 0; i <= n; i++) { c.getPointAt(i / n, m); const k = LP.lerp(r0, r1, i / n) * (o.bulge ? 1 + Math.sin(i / n * Math.PI) * o.bulge : 1); for (let j = 0; j <= seg; j++) { const q = i * (seg + 1) + j; p.setXYZ(q, m.x + (p.getX(q) - m.x) * k, m.y + (p.getY(q) - m.y) * k, m.z + (p.getZ(q) - m.z) * k); } }
  return LP.paint(g, color, o);
}
/** 바람에 흔들리는 천: aSway를 직접 지정(꼭대기 고정, 아래가 펄럭) */
function sway(geo, fn) { const p = geo.attributes.position, a = new Float32Array(p.count); for (let i = 0; i < p.count; i++) a[i] = fn(p.getX(i), p.getY(i), p.getZ(i)); geo.setAttribute('aSway', new THREE.BufferAttribute(a, 1)); return geo; }

// ───────────────────────── 상인 캠프 ─────────────────────────
/** 줄무늬 대형 천막. 정면(+Z)에 커튼 열린 입구 */
export function tent({ r = 4, h = 5.6, a = C.ruby, b = C.cream, seg = 14 } = {}) {
  const stripes = (i) => (i % 2 ? a : b), wall = h * 0.42;
  const parts = [
    lathe([[r, 0], [r * 0.98, wall]], seg, stripes),
    lathe([[r * 1.2, wall - 0.12], [r * 0.62, wall + h * 0.2], [r * 0.2, wall + h * 0.42], [0, h]], seg, stripes),
    lathe([[r * 1.2, wall - 0.12], [r * 0.95, wall - 0.02]].reverse(), seg, () => C.stoneLo),
    LP.cyl(0.05, 0.07, 1.5, 5, C.gold).translate(0, h - 0.15, 0), LP.ico(0.2, 0, C.goldHi).translate(0, h + 1.4, 0),
  ];
  for (let i = 0; i < seg; i++) { // 처마 끝 톱니 장식
    const P = (k, y, q = 1.2) => [Math.cos(k / seg * TAU) * r * q, y, Math.sin(k / seg * TAU) * r * q], y = wall - 0.12, v = [P(i, y), P(i + 1, y), P(i + 0.5, y - 0.65)];
    parts.push(tris([...v, ...v.slice().reverse()], i % 2 ? C.gold : a));
  }
  const door = r * Math.cos(Math.PI / seg) + 0.03; // 입구: 어두운 안쪽 + 걷어 올린 커튼
  parts.push(LP.extrude([[-1.05, 0], [1.05, 0], [0.75, wall * 0.75], [0, wall * 0.96], [-0.75, wall * 0.75]], 0.16, 0x5b2f49).translate(0, 0, door));
  for (const s of [-1, 1]) parts.push(LP.extrude([[s * 1.3, 0], [s * 0.72, 0], [s * 0.95, wall * 0.4], [s * 0.15, wall * 0.98], [s * 1.25, wall * 0.9]], 0.12, C.gold).translate(0, 0, door + 0.12));
  return LP.merge(parts);
}
/** 천막 꼭대기의 삼각 깃발 (foliage 재질) */
export const pennant = (len = 1.8, color = C.teal) => sway(tris([[0, 0, 0], [0, 0.9, 0], [len * 0.5, 0.62, 0], [0, 0, 0], [len * 0.5, 0.62, 0], [len * 0.5, 0.2, 0], [len * 0.5, 0.2, 0], [len * 0.5, 0.62, 0], [len, 0.42, 0]], color), (x) => x * 1.5);
/** 세로로 늘어뜨린 문장 깃발 (foliage). 위쪽 봉에 매달린다. y=0이 봉 위치 */
export function banner(w = 1.6, h = 4, c = C.teal, trim = C.gold) {
  const parts = [], n = 5; const strip = (x0, x1, y0, y1, z, col) => { const v = []; for (let i = 0; i < n; i++) { const a = -LP.lerp(y0, y1, i / n), b = -LP.lerp(y0, y1, (i + 1) / n); v.push([x0, a, z], [x0, b, z], [x1, b, z], [x0, a, z], [x1, b, z], [x1, a, z]); } parts.push(tris(v, col, { jitter: 0.04 })); };
  strip(-w / 2, w / 2, 0, h, 0, c); strip(-w / 2, -w * 0.36, 0, h, 0.02, trim); strip(w * 0.36, w / 2, 0, h, 0.02, trim); strip(-w / 2, w / 2, h * 0.84, h * 0.9, 0.03, trim);
  parts.push(tris([[-w / 2, -h, 0], [0, -h - w * 0.45, 0], [w / 2, -h, 0]], c));
  const y = -h * 0.4, r = w * 0.24; parts.push(tris([[-r, y, 0.04], [0, y - r * 1.3, 0.04], [r, y, 0.04], [-r, y, 0.04], [r, y, 0.04], [0, y + r * 1.3, 0.04]], trim)); // 마름모 문양
  return sway(LP.merge(parts), (x, yy) => Math.min(1, -yy * 0.16));
}
/** 물결 처마 노점 {std, cloth}. 진열대에 과일·항아리·양탄자 롤 */
export function stall({ w = 4, a = C.teal, b = C.cream, seed = 1 } = {}) {
  const R = LP.rng(seed), parts = [LP.bevelBox(w, 0.95, 1.3, 0.08, C.wood, { top: 0xc98a52 }), LP.box(w * 1.04, 0.12, 1.45, C.stoneHi).translate(0, 0.95, 0), LP.box(w * 0.96, 0.5, 0.06, C.ruby).translate(0, 0.32, 0.68)];
  for (const x of [-1, 1]) for (const z of [-1, 1]) parts.push(LP.cyl(0.07, 0.09, z > 0 ? 2.7 : 3.2, 5, C.woodLo).translate(x * w * 0.47, 0, z * 0.95));
  for (let i = 0; i < 3; i++) { // 과일 상자
    const x = (i - 1) * w * 0.29; parts.push(LP.box(w * 0.24, 0.2, 0.8, C.woodLo).translate(x, 1.07, 0.1)); const col = [C.ruby, 0xff9a3c, 0x9ccf4f][(i + seed) % 3];
    for (let k = 0; k < 7; k++) parts.push(LP.ico(0.15, 0, col, { seed: k }).translate(x + R.range(-0.3, 0.3), 1.33 + (k > 4 ? 0.18 : 0), 0.1 + R.range(-0.24, 0.24)));
  }
  for (let i = 0; i < 3; i++) parts.push(at(LP.cyl(0.17, 0.17, 1.9, 7, [C.ruby, C.gold, C.violet][i]), { x: w * 0.5 + 0.35 + i * 0.36, z: 0.4 - i * 0.12, rx: -0.12, rz: 0.08 }));
  const n = 8, v = { 0: [], 1: [] }; for (let i = 0; i < n; i++) { const x0 = (i / n - 0.5) * w * 1.15, x1 = ((i + 1) / n - 0.5) * w * 1.15, xm = (x0 + x1) / 2, q = v[i % 2]; q.push([x0, 3.25, -1.1], [x0, 2.72, 1.25], [x1, 2.72, 1.25], [x0, 3.25, -1.1], [x1, 2.72, 1.25], [x1, 3.25, -1.1], [x0, 2.72, 1.25], [xm, 2.3, 1.32], [x1, 2.72, 1.25]); }
  return { std: LP.merge(parts), cloth: sway(LP.merge([tris(v[0], a), tris(v[1], b)]), (x, y, z) => (y < 2.6 ? 0.5 : 0.08)) };
}
/** 문양 양탄자 */
export function carpet(w = 3, d = 4.4, a = C.ruby, b = C.gold, c = C.teal) {
  const L = (kw, kd, y, col, ry = 0, x = 0, z = 0) => at(LP.box(w * kw, 0.05, d * kd, col, { jitter: 0.03 }), { x, z, y, ry });
  const parts = [L(1, 1, 0, a), L(0.86, 0.9, 0.02, b), L(0.78, 0.84, 0.04, a), L(0.3, 0.3 * w / d, 0.06, c, Math.PI / 4), L(0.17, 0.17 * w / d, 0.08, b, Math.PI / 4)];
  for (const s of [-1, 1]) { parts.push(L(0.17, 0.17 * w / d, 0.06, b, Math.PI / 4, 0, s * d * 0.29)); for (let i = 0; i < 9; i++) parts.push(LP.box(0.07, 0.04, 0.3, C.cream).translate((i / 8 - 0.5) * w * 0.94, 0, s * (d / 2 + 0.14))); }
  return LP.merge(parts);
}
export function pot({ h = 1, r = 0.45, a = 0xd97b4a, b = C.teal, c = C.cream } = {}) {
  return lathe([[r * 0.55, 0], [r * 0.98, h * 0.3], [r, h * 0.5], [r * 0.86, h * 0.66], [r * 0.42, h * 0.84], [r * 0.58, h], [r * 0.4, h * 0.94], [0, h * 0.9]], 9, (i, j) => (j === 1 ? b : j === 2 ? (i % 2 ? c : a) : j > 4 ? C.woodLo : a));
}
/** 크고 작은 도자기 무리 */
export function potCluster(seed = 1) {
  const R = LP.rng(seed), P = [[0xd97b4a, C.teal], [C.teal, C.gold], [C.cream, C.ruby], [0xc65f45, C.gold]], parts = [];
  for (let i = 0; i < 4; i++) { const [a, b] = P[(i + seed) % 4], h = [1.5, 1.05, 0.8, 0.95][i]; parts.push(at(pot({ h, r: h * 0.42, a, b }), { x: [0, 1, -0.75, 0.35][i], z: [0, 0.25, 0.45, 0.95][i], ry: R() * 6, rz: i === 3 ? 1.35 : 0, y: i === 3 ? 0.35 : 0 })); }
  return LP.merge(parts);
}
/** 슬라임 낙타: 말랑한 몸 + 혹 둘 + 안장 깔개. {body, head}로 나눠 숨쉬고 끄덕이게 한다 */
export function camel({ color = 0xe8a95e, hi = 0xffd99a, rug = C.ruby } = {}) {
  const blob = (r, x, y, z, sx = 1, sy = 1, sz = 1, c = color) => LP.paint(new THREE.IcosahedronGeometry(r, 2).scale(sx, sy, sz).translate(x, y, z), c, { top: hi, topMix: 0.8, jitter: 0.04 });
  const parts = [blob(1.25, 0, 0.92, 0, 0.9, 0.78, 1.25), blob(0.55, 0, 1.95, 0.62, 0.9, 1.1, 0.85), blob(0.62, 0, 2.0, -0.62, 0.9, 1.1, 0.85), blob(0.42, 0.62, 0.3, 0.95, 1, 0.8, 1.1), blob(0.42, -0.62, 0.3, 0.95, 1, 0.8, 1.1), blob(0.42, 0.66, 0.3, -0.95, 1, 0.8, 1.1), blob(0.42, -0.66, 0.3, -0.95, 1, 0.8, 1.1)];
  parts.push(LP.paint(new THREE.CylinderGeometry(1.2, 1.34, 0.95, 12, 1, true, 0, TAU).scale(0.94, 1, 0.34).translate(0, 1.36, 0), rug), LP.box(2.36, 0.12, 0.92, C.gold).translate(0, 0.86, 0), at(LP.cyl(0.3, 0.3, 1.0, 7, C.teal), { y: 1.86, z: -0.0, rz: Math.PI / 2, x: 0.5 }));
  for (const s of [-1, 1]) parts.push(at(LP.bevelBox(0.4, 0.62, 0.6, 0.1, C.wood), { x: s * 1.24, y: 0.62 }), LP.box(0.44, 0.1, 0.24, C.gold).translate(s * 1.26, 0.95, 0));
  parts.push(limb([[0, 1.4, -1.45], [0, 1.2, -1.85], [0, 0.75, -1.9]], 0.09, 0.05, color), LP.ico(0.16, 0, C.woodLo).translate(0, 0.7, -1.9));
  const h = [limb([[0, -0.75, -0.35], [0, -0.1, 0.25], [0, 0.65, 0.2]], 0.44, 0.34, color, { top: hi }), blob(0.6, 0, 1.0, 0.35, 0.95, 0.85, 1.05), blob(0.36, 0, 0.8, 0.88, 1.15, 0.75, 0.8, hi), at(LP.torus(0.37, 0.06, 4, 10, C.ruby), { y: 0.2, z: 0.24, rx: Math.PI / 2 }), LP.ico(0.13, 0, C.goldHi).translate(0, 0.08, 0.64)];
  for (const s of [-1, 1]) h.push(at(LP.ico(0.13, 1, 0x3a2340), { x: s * 0.34, y: 1.14, z: 0.82, sz: 0.5 }), LP.ico(0.045, 0, 0xffffff).translate(s * 0.3, 1.2, 0.9), at(LP.box(0.34, 0.1, 0.1, color), { x: s * 0.34, y: 1.22, z: 0.84, rz: -s * 0.15 }), at(LP.cone(0.14, 0.36, 5, color), { x: s * 0.42, y: 1.32, z: 0.2, rz: -s * 0.8 }), LP.ico(0.09, 0, C.rubyHi).translate(s * 0.44, 0.92, 0.8));
  h.push(LP.box(0.26, 0.05, 0.06, 0x8a4a3c).translate(0, 0.68, 1.15));
  return { body: LP.merge(parts), head: LP.merge(h) };
}
/** 모닥불 자리(돌+장작). 불꽃은 따로 */
export function campfire() { const p = []; for (let i = 0; i < 9; i++) p.push(at(LP.rock(0.26, C.stoneLo, { seed: i }), { x: Math.cos(i * 0.7) * 0.95, z: Math.sin(i * 0.7) * 0.95 })); for (let i = 0; i < 4; i++) p.push(at(LP.cyl(0.1, 0.13, 1.3, 5, C.woodLo), { x: Math.cos(i * 1.57) * 0.5, z: Math.sin(i * 1.57) * 0.5, y: 0.08, rz: Math.cos(i * 1.57) * 1.1, rx: -Math.sin(i * 1.57) * 1.1 })); return LP.merge(p); }

/** 천막 줄에 매다는 등불 */
export const lantern = (color) => LP.merge([lathe([[0.1, -0.34], [0.26, -0.16], [0.26, 0.12], [0.1, 0.28]], 7, (i) => (i % 2 ? color : C.goldHi)), LP.cyl(0.12, 0.14, 0.1, 6, C.woodLo).translate(0, 0.26, 0)]);

// ───────────────────────── 식물 ─────────────────────────
/** 휘어진 대추야자 {trunk, leaves} */
export function datePalm({ h = 7, seed = 1, lean = 1.6, fronds = 9, len = 3.4 } = {}) {
  const R = LP.rng(seed), n = 8, trunk = [], X = (t) => t * t * lean;
  for (let i = 0; i < n; i++) { const t = i / n; trunk.push(at(LP.cyl(0.36 - t * 0.14, 0.27 - t * 0.12, h / n + 0.14, 6, i % 2 ? 0xb87f4c : 0x9c6640), { x: X(t), y: t * h, rz: -Math.atan2(2 * (t + 0.5 / n) * lean, h) })); }
  for (let i = 0; i < 5; i++) trunk.push(LP.ico(0.2, 0, i % 2 ? 0xc0552f : 0xe07a35).translate(X(1) + Math.cos(i * 1.26) * 0.36, h - 0.4 - (i % 2) * 0.2, Math.sin(i * 1.26) * 0.36));
  const leaves = []; for (let i = 0; i < fronds; i++) {
    const L = len * R.range(0.8, 1.1), up = i % 2 ? 1.1 : 0.45, seg = 5, v = [], F = (k, s) => { const t = k / seg, w = 0.62 * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.12)); return [t * L, Math.sin(t * 2.3) * up - t * t * 2.0 - Math.abs(s) * w * 0.5, s * w]; };
    for (let k = 0; k < seg; k++) for (const s of [-1, 1]) { v.push(F(k, 0), F(k, s), F(k + 1, 0)); if (k < seg - 1) v.push(F(k + 0.55, s), F(k + 1.05, s * 0.6), F(k + 1, 0)); v.push(F(k, s), F(k + 0.62, s), F(k + 1, 0)); }
    leaves.push(at(tris(v, C.leaf, { top: C.leafHi, jitter: 0.09, seed: i }), { x: X(1), y: h, ry: i / fronds * TAU + R() * 0.4 }));
  }
  return { trunk: LP.merge(trunk), leaves: sway(LP.merge(leaves), (x, y, z) => Math.hypot(x - X(1), z) * 0.16) };
}
/** 팔 벌린 기둥 선인장(세로 골 + 꽃) */
export function cactus({ h = 3.4, seed = 1, color = 0x3f9a6b } = {}) {
  const R = LP.rng(seed), hi = 0x8fd08a, rib = (r, hh) => lathe([[r * 0.85, 0], [r, hh * 0.4], [r * 0.92, hh * 0.85], [r * 0.5, hh * 0.97], [0, hh]], 10, (i) => (i % 2 ? color : hi)), parts = [rib(0.48, h)];
  for (const s of [-1, 1]) { const y = h * R.range(0.32, 0.5), l = R.range(0.7, 1), up = h * R.range(0.28, 0.42); parts.push(at(LP.cyl(0.26, 0.26, l, 7, color), { x: s * 0.2, y, rz: -s * Math.PI / 2 }), LP.ico(0.29, 1, color).translate(s * (l + 0.18), y, 0), at(rib(0.28, up), { x: s * (l + 0.18), y }), LP.ico(0.15, 0, C.rubyHi).translate(s * (l + 0.18), y + up, 0)); }
  parts.push(at(LP.flower({ color: 0xff7d9c, h: 0.05, r: 0.24, petals: 6 }), { y: h - 0.06 })); return LP.merge(parts);
}
export function barrelCactus(seed = 1) { const p = []; [[0, 0, 0.6], [0.85, 0.3, 0.42], [-0.45, 0.75, 0.34]].forEach(([x, z, r], i) => { p.push(at(lathe([[r * 0.7, 0], [r, r * 0.6], [r * 0.9, r * 1.1], [r * 0.4, r * 1.5], [0, r * 1.55]], 12, (k) => (k % 2 ? 0x4fa56c : 0xa5d98a)), { x, z, ry: seed }), LP.ico(r * 0.28, 0, i % 2 ? C.goldHi : 0xff7d9c).translate(x, r * 1.6, z)); }); return LP.merge(p); }
/** 갈대 다발 (foliage) */
export function reeds(seed = 1) { const R = LP.rng(seed), p = []; for (let i = 0; i < 9; i++) { const h = R.range(1.2, 2.4), x = R.range(-0.7, 0.7), z = R.range(-0.7, 0.7), w = 0.07, l = R.range(-0.4, 0.4); p.push(tris([[x - w, 0, z], [x + w, 0, z], [x + l, h, z + l], [x, 0, z - w], [x, 0, z + w], [x + l, h, z + l]], 0x5fa85a, { top: 0xc7d978 })); if (i % 3 === 0) p.push(LP.cyl(0.09, 0.09, 0.5, 5, 0xa8623c).translate(x + l, h - 0.3, z + l)); } return LP.merge(p); }
/** 연잎과 연꽃 */
export function lotus(seed = 1, bloom = true) {
  const R = LP.rng(seed), p = []; for (let i = 0; i < 4; i++) { const r = R.range(0.5, 0.95), a = i * 1.7 + seed; p.push(at(LP.paint(new THREE.CircleGeometry(r, 9, 0.3, 5.7).rotateX(-Math.PI / 2), i % 2 ? 0x4fae74 : 0x7cc777), { x: Math.cos(a) * 1.05, z: Math.sin(a) * 1.05, y: 0.02 * i })); }
  if (bloom) for (let k = 0; k < 2; k++) for (let i = 0; i < 7; i++) p.push(at(LP.ico(0.24, 0, k ? 0xffe3ef : 0xff9dc0), { x: Math.cos(i * 0.9 + k * 0.4) * (0.3 - k * 0.12), z: Math.sin(i * 0.9 + k * 0.4) * (0.3 - k * 0.12), y: 0.2 + k * 0.12, sy: 1.3, sx: 0.55, ry: -(i * 0.9 + k * 0.4), rz: -0.5 + k * 0.3 })); if (bloom) p.push(LP.ico(0.12, 0, C.goldHi).translate(0, 0.42, 0)); return LP.merge(p);
}

// ───────────────────────── 고대 유적 ─────────────────────────
/** 파라오 두건 줄무늬 날개(양옆). 층마다 금/청록 */
function nemesWings({ top, bottom, inner, wTop, wBot, d, n, worn = 0, seed = 1 }) {
  const R = LP.rng(seed), p = []; for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const t = i / (n - 1), hh = (top - bottom) / n, w = LP.lerp(wBot, wTop, Math.pow(t, 0.8)), dy = bottom + i * hh; if (R() < worn && i > 1) continue; p.push(at(LP.bevelBox(w - inner, hh * 0.98, d * (1 - t * 0.25), 0.12, i % 2 ? C.teal : C.gold, { jitter: 0.09, seed: i }), { x: s * (inner + (w - inner) / 2), y: dy })); } return p;
}
/** 거대한 스핑크스 슬라임 (폭 16, 높이 13). sleepy=꾸벅꾸벅 조는 쪽 */
export function sphinx({ sleepy = false, seed = 1 } = {}) {
  const st = { top: C.stoneHi, jitter: 0.07, seed }, parts = [];
  parts.push(LP.bevelBox(14.2, 1.1, 30, 0.35, C.stoneLo, { up: C.stone, jitter: 0.09 }).translate(0, 0, -7)); // 받침
  // 슬라임 몸통이자 얼굴
  const dome = LP.roughen(new THREE.IcosahedronGeometry(6, 3), 0.12, seed); { const p = dome.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < -2.2) p.setY(i, -2.2 + (p.getY(i) + 2.2) * 0.35); } dome.scale(1, 1.08, 0.94); dome.computeVertexNormals(); parts.push(LP.paint(dome.translate(0, 4.6, 0), C.stone, { ...st, jitter: 0.05 }));
  // 두건: 이마 위 모자 + 옆 날개
  const cap = new THREE.SphereGeometry(6.42, 20, 12).scale(1, 1.08, 0.97), q = cap.toNonIndexed().attributes.position, bands = [[], []];
  for (let i = 0; i < q.count; i += 3) { const c = [0, 1, 2].map((k) => [q.getX(i + k), q.getY(i + k), q.getZ(i + k)]), y = (c[0][1] + c[1][1] + c[2][1]) / 3, z = (c[0][2] + c[1][2] + c[2][2]) / 3; if (y > 1.6 + z * 0.42) bands[Math.floor((y + 7) / 0.95) % 2].push(...c); }
  bands.forEach((v, i) => v.length && parts.push(tris(v, i ? C.teal : C.gold, { jitter: 0.09, seed: i + seed }).translate(0, 4.6, 0)));
  parts.push(...nemesWings({ top: 9.4, bottom: 1.0, inner: 4.7, wTop: 6.3, wBot: 8.2, d: 3.6, n: 9, worn: 0.06, seed }));
  parts.push(at(LP.torus(4.55, 0.42, 5, 14, C.goldHi, { jitter: 0.05 }), { y: 8.0, z: 1.9, rx: 1.18, sy: 0.92 })); // 이마 띠
  parts.push(at(LP.cyl(1, 1.1, 0.5, 8, C.goldHi), { y: 8.7, z: 5.15, rx: 1.15 }), at(LP.ico(0.72, 0, C.ruby), { y: 9.0, z: 5.75, ry: 0.4 }));
  // 얼굴
  const F = (y) => 5.75 * Math.sqrt(Math.max(0, 1 - ((y - 4.6) / 6.6) ** 2));
  for (const s of [-1, 1]) {
    if (sleepy) parts.push(at(LP.paint(new THREE.TorusGeometry(0.95, 0.2, 5, 8, Math.PI), C.dark), { x: s * 2.05, y: 6.0, z: F(5.6) - 0.62, rz: Math.PI, ry: s * 0.36 }));
    else parts.push(at(LP.ico(1.05, 2, 0x4a2b4e), { x: s * 2.05, y: 5.9, z: F(5.9) - 0.72, sy: 1.2, sz: 0.55, ry: s * 0.36 }), LP.ico(0.34, 1, 0xfff6e0).translate(s * 2.05 - 0.28, 6.4, F(5.9) - 0.12));
    parts.push(at(LP.extrude([[0, 0.25], [2.1, -0.5], [2.0, -0.85], [0, -0.2]].map(([x, y]) => [x * s, y]), 0.4, C.tealLo), { x: s * 2.75, y: 5.4, z: F(5.4) - 1.15, ry: s * 0.75 })); // 눈꼬리 화장
    parts.push(at(LP.ico(0.72, 1, 0xf08a6c), { x: s * 3.15, y: 4.2, z: F(4.2) - 1.15, sz: 0.4, sy: 0.7, ry: s * 0.55 }));
  }
  parts.push(at(LP.paint(new THREE.TorusGeometry(0.72, 0.17, 5, 8, Math.PI), C.dark), { y: 4.75, z: F(4.4) - 0.1, rz: Math.PI, rx: 0.05 }), at(LP.bevelBox(1.0, 1.7, 0.8, 0.2, C.teal, { top: C.gold }), { y: 1.5, z: F(2) - 0.1 }));
  // 사자 몸과 앞발
  parts.push(LP.paint(LP.roughen(new THREE.IcosahedronGeometry(5, 2).scale(0.98, 0.98, 2.0), 0.12, seed + 3).translate(0, 4.4, -11), C.stone, st), LP.paint(LP.roughen(new THREE.IcosahedronGeometry(3.2, 1).scale(0.7, 1, 1.2), 0.1, seed).translate(3.6, 3.4, -16), C.stone, st), LP.paint(LP.roughen(new THREE.IcosahedronGeometry(3.2, 1).scale(0.7, 1, 1.2), 0.1, seed).translate(-3.6, 3.4, -16), C.stone, st));
  parts.push(limb([[1, 3, -20.4], [5.4, 2, -20.6], [6.2, 1.9, -16], [6.0, 2.0, -12.5]], 0.6, 0.8, C.stone, { n: 10 }), LP.ico(1.05, 1, C.gold).translate(6.0, 2.1, -12));
  for (const s of [-1, 1]) { parts.push(at(LP.bevelBox(3.1, 2.3, 8.4, 0.5, C.stone, { ...st, up: C.stoneHi }), { x: s * 3.5, y: 1.0, z: 5.0 }), LP.box(3.2, 0.55, 0.9, C.teal).translate(s * 3.5, 2.86, 4.2)); for (let i = 0; i < 3; i++) parts.push(LP.paint(new THREE.IcosahedronGeometry(0.78, 1).scale(0.72, 0.95, 1.1), C.stoneHi, { jitter: 0.06 }).translate(s * 3.5 + (i - 1) * 0.98, 1.9, 9.1)); }
  return LP.merge(parts);
}
/** 스핑크스 충돌체: 다리와 몸통만 단순한 상자로 */
export const sphinxCollider = () => LP.merge([LP.box(14.2, 1.1, 30, 0).translate(0, 0, -7), LP.box(16.2, 13, 4, 0).translate(0, 0, 0), LP.box(10.4, 11, 9, 0), LP.box(10, 9, 22, 0).translate(0, 0, -11), ...mirror((s) => LP.box(3.1, 2.4, 9.4, 0).translate(s * 3.5, 1, 5.2))]);
/** 두건을 쓴 수호 슬라임 석상 (높이 약 3.6) */
export function guardian({ seed = 1, gold = false } = {}) {
  const st = gold ? C.gold : C.stone, hi = gold ? C.goldHi : C.stoneHi, p = [LP.bevelBox(2.6, 0.7, 2.6, 0.14, C.stoneLo, { up: C.stone }), LP.box(2.66, 0.2, 2.66, C.teal).translate(0, 0.28, 0)];
  p.push(LP.paint(new THREE.IcosahedronGeometry(1.15, 2).scale(1, 1, 0.92).translate(0, 1.72, 0), st, { top: hi, seed })); const cap = new THREE.SphereGeometry(1.24, 12, 8, 0, TAU, 0, 1.15).scale(1, 1, 0.94); cap.rotateX(-0.35); p.push(LP.paint(cap.translate(0, 1.74, 0), C.teal), ...nemesWings({ top: 2.5, bottom: 0.72, inner: 0.85, wTop: 1.2, wBot: 1.55, d: 0.8, n: 6, seed }));
  p.push(at(LP.torus(0.92, 0.1, 4, 12, C.goldHi), { y: 2.42, z: 0.32, rx: 1.2 }), at(LP.ico(0.2, 0, C.ruby), { y: 2.6, z: 1.12 }));
  for (const s of [-1, 1]) p.push(at(LP.ico(0.17, 1, 0x4a2b4e), { x: s * 0.4, y: 1.9, z: 0.98, sz: 0.5, sy: 1.25 }), at(LP.ico(0.14, 0, 0xf08a6c), { x: s * 0.66, y: 1.6, z: 0.88, sz: 0.4 })); p.push(at(LP.paint(new THREE.TorusGeometry(0.14, 0.04, 4, 6, Math.PI), C.dark), { y: 1.68, z: 1.08, rz: Math.PI }));
  p.push(at(LP.cyl(0.06, 0.06, 2.4, 5, C.gold), { x: 1.35, y: 0.7, z: 0.7 }), at(LP.torus(0.24, 0.07, 4, 8, C.gold), { x: 1.35, y: 3.25, z: 0.7 })); return LP.merge(p);
}
/** 상형문자: 눈·물결·별·슬라임·불꽃을 납작한 조각으로 */
export function glyph(kind, s = 1, color = C.teal) {
  const B = (w, h, x, y, c = color, rz = 0) => at(LP.box(w * s, h * s, 0.12, c, { jitter: 0.03 }).translate(0, -h * s / 2, 0), { x: x * s, y: y * s, rz });
  if (kind === 0) return LP.merge([B(0.9, 0.14, 0, 0.3), B(0.7, 0.12, 0, -0.18), at(LP.cyl(0.2 * s, 0.2 * s, 0.14, 8, C.ruby), { y: 0.05 * s, z: -0.05, rx: Math.PI / 2 }), B(0.12, 0.3, -0.3, -0.38), B(0.3, 0.1, 0.42, -0.36, color, 0.7)]);
  if (kind === 1) return LP.merge([0, 1, 2].flatMap((r) => [0, 1, 2, 3].map((i) => B(0.32, 0.11, (i - 1.5) * 0.24, 0.3 - r * 0.3, color, i % 2 ? 0.7 : -0.7))));
  if (kind === 2) return LP.merge([0, 1, 2].map((i) => B(0.13, 0.95, 0, 0, C.gold, i * Math.PI / 3)).concat(at(LP.cyl(0.17 * s, 0.17 * s, 0.16, 7, C.ruby), { z: -0.05, rx: Math.PI / 2 })));
  if (kind === 3) return LP.merge([B(0.8, 0.34, 0, -0.2), B(0.62, 0.24, 0, 0.08), B(0.36, 0.16, 0, 0.27), B(0.1, 0.16, -0.14, 0.02, C.cream), B(0.1, 0.16, 0.14, 0.02, C.cream)].map((g, i) => (i > 2 ? g.translate(0, 0, 0.05) : g)));
  return LP.merge([B(0.5, 0.3, 0, -0.32, C.ruby), B(0.34, 0.3, 0, -0.04, C.ruby), B(0.16, 0.3, 0.04, 0.24, C.gold)]);
}
/** 무늬 띠가 있는 신전 기둥. broken=부러진 윗부분 */
export function column({ h = 6, r = 1, broken = false, seed = 1 } = {}) {
  const R = LP.rng(seed), p = [LP.bevelBox(r * 2.7, 0.5, r * 2.7, 0.1, C.stoneLo, { up: C.stone })], n = Math.max(2, Math.round((h - 0.5) / 1.6)), top = broken ? h - 0.5 : h - 1.5, dh = top / n;
  for (let i = 0; i < n; i++) { const c = i % 3 === 1 ? C.stoneHi : C.stone; p.push(at(LP.cyl(r * (1 - i * 0.012), r * (1.03 - i * 0.012), dh * 0.97, 10, c, { jitter: 0.08, seed: i + seed }), { y: 0.5 + i * dh, ry: R() * 2, x: R.range(-0.05, 0.05) * r })); }
  p.push(LP.cyl(r * 1.05, r * 1.05, 0.3, 10, C.teal).translate(0, 0.5 + dh * 0.98, 0), LP.cyl(r * 1.05, r * 1.05, 0.16, 10, C.gold).translate(0, 0.86 + dh * 0.98, 0));
  if (broken) p.push(at(LP.cone(r * 0.8, 0.8, 6, C.stone, { jitter: 0.1 }), { y: h - 0.05, x: -r * 0.3, rz: 0.25 })); else p.push(lathe([[r * 0.95, 0], [r * 1.1, 0.25], [r * 1.65, 1]], 10, (i) => (i % 2 ? C.teal : C.gold)).translate(0, top + 0.4, 0), LP.bevelBox(r * 3, 0.45, r * 3, 0.1, C.stoneHi).translate(0, top + 1.35, 0));
  return LP.merge(p);
}
/** 윗면이 평평한 디딤 기둥: 깊은 아래에서 솟아 있다. 윗면 y=0 */
export function pillarStep({ r = 1.6, depth = 30, seed = 1, crown = C.teal } = {}) {
  const R = LP.rng(seed), p = [LP.cyl(r * 1.12, r * 1.12, 0.4, 10, C.stoneHi, { up: C.sandHi }).translate(0, -0.4, 0), LP.cyl(r * 1.16, r * 1.02, 0.45, 10, crown).translate(0, -0.85, 0), LP.cyl(r * 1.08, r * 1.0, 0.25, 10, C.gold).translate(0, -1.1, 0)];
  let y = -1.1, i = 0; while (y > -depth) { const h = R.range(1.8, 3); p.push(at(LP.cyl(r * R.range(0.9, 1), r * R.range(0.92, 1.03), h, 10, i++ % 3 === 1 ? C.stoneHi : C.stone, { jitter: 0.08, seed: i }), { y: y - h, ry: R() * 2, x: R.range(-0.07, 0.07), z: R.range(-0.07, 0.07) })); y -= h; } return LP.merge(p);
}
export function obelisk({ h = 9, seed = 1 } = {}) {
  const p = [LP.bevelBox(3, 0.8, 3, 0.15, C.stoneLo, { up: C.stone }), LP.bevelBox(2.4, 0.5, 2.4, 0.1, C.teal).translate(0, 0.8, 0), LP.paint(new THREE.CylinderGeometry(0.72, 1.18, h, 4, 5).rotateY(Math.PI / 4).translate(0, 1.3 + h / 2, 0), C.stone, { top: C.stoneHi, seed }), LP.paint(new THREE.ConeGeometry(0.8, 1.3, 4).rotateY(Math.PI / 4).translate(0, 1.95 + h, 0), C.goldHi)];
  for (let f = 0; f < 4; f++) for (let i = 0; i < 4; i++) { const t = (i + 0.7) / 4.6; p.push(at(glyph((i + Math.round(Math.abs(seed)) + f) % 5, 0.78 - t * 0.2, i % 2 ? C.tealLo : C.teal), { y: 1.3 + h * t, z: LP.lerp(0.835, 0.51, t) + 0.02, rx: -0.036 }).rotateY(f * Math.PI / 2)); } return LP.merge(p);
}
/** 돌판: 떠다니는 움직이는 석판. 윗면 y=0 */
export function slab(w = 3.6, d = 3.6) { const p = [LP.bevelBox(w, 0.7, d, 0.16, C.stone, { up: C.sandHi }).translate(0, -0.7, 0), LP.bevelBox(w * 0.7, 0.5, d * 0.7, 0.16, C.teal).translate(0, -1.15, 0), LP.paint(new THREE.ConeGeometry(w * 0.3, 1.1, 4).rotateY(Math.PI / 4).rotateX(Math.PI).translate(0, -1.65, 0), C.gold)]; for (const s of [-1, 1]) p.push(LP.box(w * 0.8, 0.06, 0.16, C.teal).translate(0, -0.03, s * d * 0.38), LP.box(0.16, 0.06, d * 0.76, C.teal).translate(s * w * 0.4, -0.03, 0)); return LP.merge(p); }
/** 하늘을 나는 양탄자(발판용, 윗면 y=0) */
export function flyingCarpet(w = 3.2, d = 4.2) { const p = [carpet(w, d).translate(0, -0.13, 0)]; for (const x of [-1, 1]) for (const z of [-1, 1]) p.push(LP.ico(0.16, 0, C.goldHi).translate(x * w / 2, -0.12, z * d / 2), LP.cone(0.13, 0.5, 5, C.gold).translate(x * w / 2, -0.68, z * d / 2)); return LP.merge(p); }
/** 흘러넘치는 보물 더미 */
export function treasure({ r = 2.4, seed = 1 } = {}) {
  const R = LP.rng(seed), h = r * 0.62, p = [LP.paint(LP.roughen(new THREE.ConeGeometry(r, h, 11, 4), r * 0.07, seed).translate(0, h / 2, 0), 0xe09a28, { top: C.goldHi, jitter: 0.2 })];
  for (let i = 0; i < 16; i++) { const a = R() * TAU, k = R.range(0.2, 0.95); p.push(at(LP.cyl(0.3, 0.3, 0.09, 8, i % 3 ? C.goldHi : C.gold), { x: Math.cos(a) * r * k, z: Math.sin(a) * r * k, y: h * (1 - k) + 0.08, rx: R.range(-0.7, 0.7), rz: R.range(-0.7, 0.7) })); }
  for (let i = 0; i < 6; i++) { const a = R() * TAU, k = R.range(0.3, 0.8); p.push(at(LP.ico(R.range(0.2, 0.38), 0, [C.ruby, C.teal, C.violet][i % 3]), { x: Math.cos(a) * r * k, z: Math.sin(a) * r * k, y: h * (1 - k) + 0.25, ry: R() * 3 })); }
  p.push(at(pot({ h: 1.1, r: 0.42, a: C.gold, b: C.ruby }), { x: r * 0.3, y: h * 0.55, z: r * 0.15, rz: -0.5 }), at(LP.cyl(0.07, 0.07, 1.7, 5, C.goldHi), { x: -r * 0.3, y: h * 0.4, rz: 0.4 }), at(LP.torus(0.4, 0.1, 5, 10, C.goldHi), { x: -r * 0.55, y: h * 0.45 + 0.3, z: r * 0.3, rx: 1.2 })); return LP.merge(p);
}

// ───────────────────────── 바위와 큰 배경 ─────────────────────────
const STRATA = [0xc96f5c, 0xe8a888, 0xb35a5c, 0xf2c8a4, 0xd58a70, 0xf7d7ae]; // 장밋빛 지층
/** 층층이 쌓인 바위 탑(전경·원경 겸용) */
export function mesa({ r = 4, h = 10, seed = 1, seg = 9, taper = 0.35 } = {}) {
  const R = LP.rng(seed), ring = Array.from({ length: seg }, () => R.range(0.78, 1.15)), n = LP.clamp(Math.round(h / 2), 3, 9), prof = [], hs = Array.from({ length: n }, () => R.range(0.5, 1.5)), sum = hs.reduce((a, q) => a + q, 0); let y = -1;
  for (let j = 0; j < n; j++) { const k = (1 - (j / n) * taper) * R.range(0.92, 1.06), hh = (h + 1) / sum * hs[j]; prof.push([k, y], [k * 0.95, y + hh]); y += hh; } prof.push([0, y + 0.3]);
  const g = lathe(prof, seg, (i, j) => (j >= prof.length - 2 ? C.sand : j % 2 ? 0xf0b98c : STRATA[(j / 2 + seed) % 6 | 0]), { jitter: 0.08 }), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.round(((Math.atan2(z, x) / TAU + 1) % 1) * seg) % seg, k = r * ring[a]; p.setX(i, x * k); p.setZ(i, z * k); } g.computeVertexNormals(); return g;
}
/** 점들을 일정 간격으로 다시 나눈다 */
function resample(pts, gap) { const out = [pts[0]]; let acc = 0; for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az); let t = gap - acc; while (t < L) { out.push([ax + (bx - ax) * t / L, az + (bz - az) * t / L]); t += gap; } acc = L - (t - gap); } out.push(pts.at(-1)); return out; }
/**
 * 윤곽선을 따라 선 층암 절벽. side: 바깥 방향(+1 오른쪽). bottom/top:(x,z,nx,nz)=>y
 * 반환 {geo, collider}: 보이는 것은 울퉁불퉁한 지층, 부딪히는 것은 매끈한 벽(턱을 딛고 오를 수 없다)
 */
export function strataWall({ pts, side = 1, bottom, top, seed = 1, layers = 9, gap = 3.2, lean = 0.18, cap = 8, capY }) {
  const R = LP.rng(seed), P = resample(pts, gap), n = P.length, hs = Array.from({ length: layers }, () => R.range(0.65, 1.35)), sum = hs.reduce((a, q) => a + q, 0), cols = P.map(([x, z], i) => {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -side * (b[1] - a[1]) / L, nz = side * (b[0] - a[0]) / L; return { x, z, nx, nz, y0: bottom(x, z, nx, nz), y1: top(x, z, nx, nz), j: R.range(0, 0.75) };
  });
  const off = hs.map((_, j) => j * lean + R.range(0, 0.65)), lv = [0]; hs.forEach((q) => lv.push(lv.at(-1) + q / sum));
  const V = (i, o, y) => [cols[i].x + cols[i].nx * o, y, cols[i].z + cols[i].nz * o], Y = (i, t) => LP.lerp(cols[i].y0, cols[i].y1, t), by = new Map(), hit = []; const quad = (a, b, c, d, col, to = null) => { const q = side > 0 ? [a, c, b, a, d, c] : [a, b, c, a, c, d]; if (to) to.push(...q); else { if (!by.has(col)) by.set(col, []); by.get(col).push(...q); } };
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < layers; j++) {
      const o0 = off[j] + cols[i].j, o1 = off[j] + cols[i + 1].j, c = STRATA[(j + seed) % 6]; quad(V(i, o0, Y(i, lv[j])), V(i + 1, o1, Y(i + 1, lv[j])), V(i + 1, o1 + 0.12, Y(i + 1, lv[j + 1])), V(i, o0 + 0.12, Y(i, lv[j + 1])), c);
      const last = j === layers - 1, capAt = (k) => Math.max(capY(...V(k, cap, 0)), cols[k].y1 - 1.5), q0 = last ? cap : off[j + 1] + cols[i].j, q1 = last ? cap : off[j + 1] + cols[i + 1].j, y0 = last && capY ? capAt(i) : Y(i, lv[j + 1]), y1 = last && capY ? capAt(i + 1) : Y(i + 1, lv[j + 1]);
      quad(V(i, o0 + 0.12, Y(i, lv[j + 1])), V(i + 1, o1 + 0.12, Y(i + 1, lv[j + 1])), V(i + 1, q1, y1), V(i, q0, y0), last ? C.sand : 0xf0b98c);
    }
    quad(V(i, 0.3, Y(i, 0)), V(i + 1, 0.3, Y(i + 1, 0)), V(i + 1, 0.9, Y(i + 1, 1)), V(i, 0.9, Y(i, 1)), 0, hit); quad(V(i, 0.4, Y(i, 1)), V(i + 1, 0.4, Y(i + 1, 1)), V(i + 1, cap, Y(i + 1, 1)), V(i, cap, Y(i, 1)), 0, hit);
  }
  return { geo: LP.merge([...by].map(([c, v], i) => tris(v, c, { jitter: 0.09, seed: seed + i }))), collider: tris(hit, 0) };
}
/** 모래에 반쯤 묻힌 거대 고래 뼈: 길 위를 넘는 갈비뼈 아치 */
export function ribs({ n = 5, w = 7, h = 7, gap = 3.2 } = {}) { const p = [limb([[0, h * 0.98, 1.5], [0, h * 1.02, -gap * n * 0.5], [0, h * 0.7, -gap * n - 1]], 0.55, 0.35, C.cream, { n: 14 })]; for (let i = 0; i < n; i++) { const k = 1 - Math.abs(i / (n - 1) - 0.35) * 0.42; for (const s of [-1, 1]) p.push(limb([[0, h, -i * gap], [s * w * 0.75 * k, h * 0.92, -i * gap], [s * w * k, h * 0.45, -i * gap + 0.5], [s * w * 0.86 * k, -1, -i * gap + 1]], 0.5, 0.24, i % 2 ? 0xfff2d6 : 0xf5dfb6, { n: 9, bulge: 0.2 })); p.push(LP.ico(0.8, 0, C.cream).translate(0, h, -i * gap)); } return LP.merge(p); }
/** 슬라임 고래(먼 사구 사이를 헤엄친다) */
export function sandWhale() { const p = [LP.paint(LP.roughen(new THREE.IcosahedronGeometry(4, 2).scale(1, 0.72, 1.7), 0.1, 2), 0x5f9fb8, { top: C.tealHi, jitter: 0.05 }), LP.paint(new THREE.IcosahedronGeometry(3.6, 2).scale(0.95, 0.5, 1.6).translate(0, -0.95, 0.3), C.cream)]; for (const s of [-1, 1]) p.push(LP.ico(0.45, 1, 0x3a2340).translate(s * 3.1, 0.35, 3.9), LP.ico(0.5, 0, C.rubyHi).translate(s * 2.9, -0.5, 4.3), at(LP.bevelBox(4, 0.4, 1.9, 0.15, 0x4f8fae), { x: s * 4.6, y: -0.8, z: 1, rz: -s * 0.35, ry: s * 0.4 }), at(LP.bevelBox(3.2, 0.4, 1.7, 0.15, 0x4f8fae), { x: s * 1.6, y: 1, z: -8.3, ry: -s * 0.6 })); p.push(at(LP.cone(1.6, 4.5, 7, 0x5f9fb8), { y: 0.3, z: -5, rx: -1.45 }), at(LP.cone(0.7, 0.8, 5, C.gold), { y: 2.75, z: 1.4 })); return LP.merge(p); }
export function fish(color = 0xff8a4a) { return LP.merge([LP.paint(new THREE.IcosahedronGeometry(0.34, 1).scale(0.55, 0.8, 1.35), color, { top: 0xffd27a }), at(LP.cone(0.3, 0.42, 4, C.rubyHi), { z: -0.72, rx: Math.PI / 2, sx: 0.35 }), at(LP.cone(0.16, 0.3, 4, C.goldHi), { y: 0.2, sx: 0.4 }), ...mirror((s) => LP.ico(0.06, 0, 0x2a1a35).translate(s * 0.17, 0.07, 0.26))]); }
/** 벽돌 결이 보이는 석조 상자(바닥 y=0, 밑면 없음). 줄마다 어긋난 벽돌을 면 단위로 칠한다 */
export function masonry(w, h, d, { cell = 3, row = 1.7, seed = 1, colors = [C.stone, 0xf0cc98, 0xddae7c, C.stoneHi], top = C.sandHi } = {}) {
  const R = LP.rng(seed), by = new Map(), rows = Math.max(1, Math.round(h / row)); const quad = (a, b, c, e, col) => { if (!by.has(col)) by.set(col, []); by.get(col).push(a, b, c, a, c, e); };
  const face = (len, P) => { const n = Math.max(1, Math.round(len / cell)); for (let j = 0; j < rows; j++) { const cuts = [0]; for (let i = 0; i < n; i++) { const c = (i + (j % 2 ? 0.5 : 1)) / n; if (c < 0.999) cuts.push(c); } cuts.push(1); for (let i = 0; i < cuts.length - 1; i++) quad(P(cuts[i], j / rows), P(cuts[i + 1], j / rows), P(cuts[i + 1], (j + 1) / rows), P(cuts[i], (j + 1) / rows), R.pick(colors)); } };
  const X = w / 2, Z = d / 2; face(w, (u, v) => [-X + u * w, v * h, Z]); face(w, (u, v) => [X - u * w, v * h, -Z]); face(d, (u, v) => [X, v * h, Z - u * d]); face(d, (u, v) => [-X, v * h, -Z + u * d]); quad([-X, h, Z], [X, h, Z], [X, h, -Z], [-X, h, -Z], top);
  return LP.merge([...by].map(([c, v], i) => tris(v, c, { seed: seed + i, jitter: 0.02 })));
}
/** 두 모서리 좌표로 석조 상자 배치: x0..x1, z0..z1, y0에서 높이 h */
export const block = (x0, x1, z0, z1, y0, h, o) => masonry(Math.abs(x1 - x0), h, Math.abs(z1 - z0), o).translate((x0 + x1) / 2, y0, (z0 + z1) / 2);
