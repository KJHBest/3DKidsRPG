// 별나라 고유 소품 모델. 모두 바닥 y=0(별도 표기 제외), LP 도구로만 만든다.
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { starGeo } from '../../world/entities.js';
import { tint, RAINBOW } from './kit.js';

const TAU = Math.PI * 2, { place, paint, merge, cyl, cone, ico, box, bevelBox, roughen } = LP;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const blob = (r, x, y, z, color, o = {}) => paint(roughen(new THREE.IcosahedronGeometry(r, o.detail ?? 1), r * (o.rough ?? 0.07), o.seed ?? 1).scale(1, o.sy ?? 1, 1).translate(x, y, z), color, { jitter: 0.03, ...o });
const tube = (pts, r, seg, color, o) => paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, o?.sides ?? 6), color, o);

/** 납작한 별 (면 20개). 꽃·전등 장식처럼 많이 쓰는 곳에 */
export function miniStar(r = 0.3, d = 0.12, color = 0xffdf6e) {
  const v = [], at = (i) => { const a = (i / 10) * TAU + Math.PI / 2, k = i % 2 ? r * 0.5 : r; return [Math.cos(a) * k, Math.sin(a) * k, 0]; };
  for (let i = 0; i < 10; i++) v.push(0, 0, d, ...at(i), ...at(i + 1), 0, 0, -d, ...at(i + 1), ...at(i));
  return paint(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3)), color, { jitter: 0.08 });
}
/** 나선 줄무늬 기둥(사탕 지팡이 무늬): 정점을 비틀어 경계가 매끈하다 */
export function stripedPost(h, r, c1 = 0xffffff, c2 = 0xff7fa8, seg = 8, turn = 0.5) {
  const n = LP.clamp(Math.round(h / (r * 2.4)), 2, 12), g = new THREE.CylinderGeometry(r * 0.88, r, h, seg, n).translate(0, h / 2, 0).toNonIndexed(), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = p.getY(i) * turn / r * 0.55, x = p.getX(i), z = p.getZ(i); p.setX(i, x * Math.cos(a) - z * Math.sin(a)); p.setZ(i, x * Math.sin(a) + z * Math.cos(a)); }
  const out = LP.paint(g, c1, { jitter: 0.02 }), col = out.attributes.color, c = new THREE.Color(c2), body = seg * n * 6; // 옆면은 세로 칸마다 6정점
  for (let i = 0; i < body; i++) if (Math.floor((Math.floor(i / 6) / n) / 2) % 2) col.setXYZ(i, c.r, c.g, c.b);
  return out;
}
/** 솜사탕 나무 */
export function cottonTree({ h = 5, r = 1.6, color = 0xff9fcb, top = 0xffe3ef, stripe = 0xff7fa8, seed = 1 } = {}) {
  const R = LP.rng(seed), parts = [stripedPost(h * 0.72, r * 0.13, 0xfff7ef, stripe)];
  const n = 7; // 나선으로 감아 올린 솜뭉치
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), a = i * 2.25 + seed, d = r * 0.5 * (1 - t * 0.85), s = r * (0.78 - t * 0.4) * R.range(0.92, 1.08);
    parts.push(blob(s, Math.cos(a) * d, h * 0.62 + t * h * 0.46, Math.sin(a) * d, color, { top, topMix: 0.75, sy: 0.82, seed: seed + i }));
  }
  return merge(parts);
}
/** 소용돌이 원판: 정점을 나선으로 비틀어 색 경계가 매끈하다 (+Z 면) */
function swirlDisc(r, c1, c2, arms = 4, twist = 2.6) {
  const g = new THREE.RingGeometry(0.001, r, arms * 6, 6), p = g.attributes.position, n = arms * 6;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), d = Math.hypot(x, y), a = Math.atan2(y, x) + (d / r) * twist; p.setXYZ(i, Math.cos(a) * d, Math.sin(a) * d, 0); }
  const out = LP.paint(g, c1, { jitter: 0.015 }), col = out.attributes.color, c = new THREE.Color();
  for (let i = 0; i < col.count; i++) if (Math.floor((Math.floor(i / 6) % n) / 3) % 2) { c.set(c2); col.setXYZ(i, c.r, c.g, c.b); }
  return out;
}
/** 소용돌이 막대사탕 (앞면 = +Z) */
export function lollipop({ h = 4, r = 1.1, c1 = 0xff86b0, c2 = 0xfff3e2, arms = 4 } = {}) {
  const face = () => swirlDisc(r, c1, c2, arms);
  return merge([cyl(0.09, 0.1, h, 6, 0xfff7ee), ...[face().translate(0, 0, 0.19), face().rotateY(Math.PI).translate(0, 0, -0.19), paint(new THREE.TorusGeometry(r, 0.21, 6, 24), c1)].map((g) => g.translate(0, h + r * 0.75, 0))]);
}
/** 도넛 (중심 기준, 구멍 축 = +Y. 위쪽 절반이 아이싱) */
export function donut({ R = 2, t = 0.8, icing = 0xff8fbc, dough = 0xe0a566, seed = 1 } = {}) {
  const r = LP.rng(seed), g = new THREE.TorusGeometry(R, t, 9, 26).rotateX(-Math.PI / 2);
  const parts = [tint(g, (x, y, z) => (y > Math.sin(Math.atan2(z, x) * 7) * t * 0.22 - t * 0.05 ? icing : dough), seed)];
  for (let i = 0; i < 26; i++) { // 스프링클
    const a = r() * TAU, b = r.range(0.5, 2.6), k = R + Math.cos(b) * t * 1.02;
    parts.push(place(box(0.09 * t + 0.04, 0.09, 0.36 * t + 0.08, r.pick([0xfff3b0, 0x8fe8ff, 0xffffff, 0xb7a0ff, 0x9df0b4])), { x: Math.cos(a) * k, y: Math.sin(b) * t * 1.0, z: Math.sin(a) * k, ry: r() * 6, rx: r.range(-0.4, 0.4) }));
  }
  return merge(parts);
}
/** 마카롱 발판 (윗면 y=0) */
export function macaron({ r = 2, color = 0xffa6c9, cream = 0xfff6e2 } = {}) {
  const shell = (flip) => new THREE.LatheGeometry([[0.001, 0], [r * 0.8, 0], [r * 0.97, -0.18], [r, -0.5], [r * 0.94, -0.62], [r * 1.0, -0.72], [0.001, -0.72]].map(([x, y]) => new THREE.Vector2(x, flip ? -1.68 - y : y)).sort((a, b) => a.y - b.y), 16);
  const fill = new THREE.CylinderGeometry(r * 0.88, r * 0.88, 0.34, 16).translate(0, -0.84, 0);
  return merge([paint(shell(false), color, { jitter: 0.05 }), paint(fill, cream), paint(shell(true), color, { jitter: 0.06, seed: 4 })]);
}
/** 과자집 (앞면 +Z, 약 5×5) */
export function gingerHouse() {
  const parts = [bevelBox(5, 3.2, 4.4, 0.18, 0xd08a4e, { jitter: 0.06 }), box(5.3, 0.35, 4.7, 0xffe9cf)];
  const roof = [[-3.1, 2.9], [0, 5.9], [3.1, 2.9], [2.7, 2.7], [0, 5.3], [-2.7, 2.7]];
  parts.push(LP.extrude([[-2.45, 3], [0, 5.35], [2.45, 3]], 4.3, 0xd9965a), LP.extrude(roof, 5.3, 0xffd4e6, { bevel: 0.1 }));
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) parts.push(blob(0.34, s * 3.05, 2.72, -2.5 + i * 0.625, 0xffffff, { sy: 1.25, seed: i })); // 처마 크림
    for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) parts.push(place(ico(0.3, 1, RAINBOW[(i * 2 + k * 3 + (s > 0 ? 1 : 0)) % 7]), { x: s * (0.95 + k * 1.05), y: 5.12 - k * 1.03, z: -1.7 + i * 1.7, sy: 0.7 })); // 지붕 젤리
    parts.push(place(stripedPost(3, 0.2), { x: s * 2.4, z: 2.25 }));
    parts.push(place(merge([box(0.95, 0.95, 0.1, 0xffffff), box(0.72, 0.72, 0.16, 0x9fe4ff).translate(0, 0.11, 0), box(0.08, 0.72, 0.2, 0xffffff).translate(0, 0.11, 0)]), { x: s * 1.55, y: 1.25, z: 2.2 }));
  }
  parts.push(place(LP.extrude([[-0.6, 0], [0.6, 0], [0.6, 1.3], [0.35, 1.75], [-0.35, 1.75], [-0.6, 1.3]], 0.2, 0x7d4a33, { bevel: 0.05 }), { y: 0.3, z: 2.25 }), ico(0.1, 0, 0xffdf6b).translate(0.35, 1.1, 2.45));
  parts.push(place(starGeo(0.42, 0.2, 0xffe27a), { y: 4.15, z: 2.35 }), place(cyl(0.42, 0.42, 1.7, 8, 0xb06a42), { x: 1.5, y: 4.1, z: -1 }), blob(0.55, 1.5, 5.85, -1, 0xffffff, { sy: 0.6 }));
  return merge(parts);
}
/** 젤리 곰 (앞면 +Z, 키 약 2.2) */
export function gummyBear(color = 0xff7f93) {
  const top = new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.45), p = [], b = (r, x, y, z, sy = 1) => p.push(blob(r, x, y, z, color, { top, topMix: 0.7, sy, rough: 0.02 }));
  b(0.62, 0, 0.72, 0, 1.12); b(0.52, 0, 1.62, 0.05, 0.92);
  for (const s of [-1, 1]) { b(0.2, s * 0.38, 2.02, 0); b(0.27, s * 0.38, 0.22, 0.32); b(0.22, s * 0.56, 0.98, 0.26); p.push(ico(0.07, 0, 0x4a2a4a).translate(s * 0.18, 1.72, 0.52)); }
  b(0.2, 0, 1.5, 0.45, 0.8); p.push(ico(0.07, 0, 0x4a2a4a).translate(0, 1.57, 0.66));
  return merge(p);
}
/** 거대 아이스크림 콘이 뒤집혀 녹은 언덕 */
export function iceScoop({ r = 4, color = 0xc9f2ff, top = 0xffffff, sauce = 0xff8fb4, cherry = true, seed = 1 } = {}) {
  const base = roughen(new THREE.IcosahedronGeometry(r, 2), r * 0.045, seed).translate(0, r * 0.55, 0);
  const parts = [tint(base, (x, y, z) => (y > r * 1.12 + Math.sin(Math.atan2(z, x) * 5 + seed) * r * 0.2 ? sauce : new THREE.Color(color).lerp(new THREE.Color(top), LP.clamp(y / (r * 1.3)))), seed)];
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + seed; parts.push(blob(r * 0.26, Math.cos(a) * r * 0.92, r * 0.06, Math.sin(a) * r * 0.92, color, { top, sy: 0.7, seed: i })); }
  if (cherry) parts.push(ico(r * 0.17, 1, 0xf0476a).translate(0, r * 1.62, 0), tube([V(0, r * 1.7, 0), V(r * 0.08, r * 1.95, 0), V(r * 0.26, r * 2.1, 0)], r * 0.02, 4, 0x6fae5a));
  for (let i = 0; i < 2; i++) parts.push(place(cyl(r * 0.09, r * 0.09, r * 1.1, 7, 0xe8b878, { top: 0xc98a52 }), { x: r * (0.42 + i * 0.12), y: r * 1.0, z: -r * (0.25 - i * 0.34), rz: -0.55, rx: 0.2 }));
  return merge(parts);
}
/** 팥빙수 그릇 랜드마크 (지름 약 9) */
export function bingsuBowl() {
  const bowl = new THREE.LatheGeometry([[1.9, 0], [2.1, 0.35], [1.3, 0.8], [3.4, 1.7], [4.5, 3.1], [4.2, 3.1], [3.2, 2], [0.01, 1.8]].map(([x, y]) => new THREE.Vector2(x, y)), 18), R = LP.rng(5);
  const parts = [tint(bowl, (x, y, z) => (Math.floor((Math.atan2(z, x) / TAU) * 9 + 9) % 2 ? 0x8fc9f5 : 0xdff4ff), 2)];
  parts.push(paint(roughen(new THREE.ConeGeometry(4.1, 5.6, 14, 5), 0.2, 3).translate(0, 5.4, 0), 0xd3efff, { top: 0xffffff, jitter: 0.03 }));
  for (let i = 0; i < 16; i++) { const a = R() * TAU, t = R(); parts.push(blob(R.range(0.28, 0.42), Math.cos(a) * (1 + t * 1.9), 7.0 - t * 3.1, Math.sin(a) * (1 + t * 1.9), i % 4 ? 0x8a4150 : 0xf2557a, { detail: 0, seed: i })); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; parts.push(place(bevelBox(0.8, 0.6, 0.8, 0.12, [0xffc9de, 0xd4f3c0, 0xfff1c4][i % 3]), { x: Math.cos(a) * 3.3, y: 3.35, z: Math.sin(a) * 3.3, ry: a * 2, rz: 0.2 })); }
  parts.push(blob(0.8, 0, 8.3, 0, 0xffe7b8, { sy: 0.8 }), ico(0.42, 1, 0xf0476a).translate(0, 9.1, 0));
  return merge(parts);
}
/** 생일 케이크. 반환: {geo, collider, flames:[[x,y,z]]} 층 높이 1.4, 윗층 2.8 */
export function birthdayCake() {
  const parts = [], flames = [], R1 = 8, R2 = 5;
  const drip = (r, y, h, body, cream) => { // 시트 + 크림 띠 + 흘러내리는 아이싱 + 밑단 생크림
    parts.push(cyl(r, r, h, 32, body, { jitter: 0.03 }).translate(0, y, 0), cyl(r * 1.008, r * 1.008, h * 0.16, 32, 0xfff0d6).translate(0, y + h * 0.3, 0), cyl(r * 1.02, r * 1.02, 0.22, 32, cream, { jitter: 0.02 }).translate(0, y + h - 0.19, 0));
    const n = Math.round(r * 3.6); for (let i = 0; i < n; i++) { const a = (i / n) * TAU, x = Math.cos(a) * r, z = Math.sin(a) * r, L = 0.2 + ((i * 7) % 5) * 0.11; parts.push(cyl(0.24, 0.2, L, 6, cream).translate(x, y + h - 0.15 - L, z), ico(0.22, 1, cream).translate(x, y + h - 0.15 - L, z), blob(0.3, x * 1.02, y + 0.1, z * 1.02, 0xffffff, { detail: 0, seed: i })); }
  };
  drip(R1, 0, 1.4, 0xffa3bf, 0xfff5ea); drip(R2, 1.4, 1.4, 0xc58a63, 0xffb3cb);
  const candle = (x, y, z, h, c) => { parts.push(place(stripedPost(h, 0.17, 0xffffff, c), { x, y, z })); flames.push([x, y + h, z]); };
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.35; if (Math.cos(a) > -0.75) candle(Math.cos(a) * 6.9, 1.4, Math.sin(a) * 6.9, 1.7, RAINBOW[i % 7]); }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.5; parts.push(place(merge([blob(0.42, 0, 0.36, 0, 0xf2506e, { sy: 1.2, detail: 1 }), cone(0.3, 0.2, 5, 0x7fd36a).translate(0, 0.72, 0), blob(0.5, 0, 0, 0, 0xffffff, { sy: 0.45 })]), { x: Math.cos(a) * 4.1, y: 2.85, z: Math.sin(a) * 4.1 })); }
  const collider = new THREE.BufferGeometry().copy(LP.merge([cyl(R1, R1, 1.4, 20, 0), cyl(R2, R2, 1.4, 18, 0).translate(0, 1.4, 0)]));
  return { geo: merge(parts), collider, flames };
}
/** 거대 양초 (불꽃 자리 = 꼭대기) */
export const giantCandle = (h, r, color) => merge([stripedPost(h, r, 0xfff6ea, color, 12), ...[0, 1, 2, 3, 4].map((i) => blob(r * 0.3, Math.cos(i * 1.26) * r * 0.82, h - 0.3 - (i % 3) * 0.4, Math.sin(i * 1.26) * r * 0.82, 0xfff6ea, { sy: 2.6, seed: i, rough: 0.02 })), cyl(r * 0.94, r * 0.98, 0.3, 12, 0xfff6ea).translate(0, h - 0.24, 0), cyl(0.05, 0.06, 0.4, 5, 0x5a4058).translate(0, h, 0)]);
/** 촛불 불꽃 하나 */
export const flameGeo = () => merge([paint(roughen(new THREE.ConeGeometry(0.2, 0.75, 6, 2), 0.03).translate(0, 0.42, 0), 0xff9238), paint(new THREE.ConeGeometry(0.1, 0.4, 5).translate(0, 0.3, 0.1), 0xffe9a0)]);
/** 종이배 선체 (윗면 y=0, 길이 6(X), 폭 3.8) */
export function paperBoat(color = 0xffffff) {
  const hull = (L, W, l, w, d) => { // 위가 넓은 배 모양 프리즘
    const a = [[L, 0], [L * 0.55, W], [-L * 0.55, W], [-L, 0], [-L * 0.55, -W], [L * 0.55, -W]], b = a.map(([x, z]) => [x * l, z * w]), v = [];
    for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; v.push(0, 0, 0, a[j][0], 0, a[j][1], a[i][0], 0, a[i][1]); v.push(a[i][0], 0, a[i][1], a[j][0], 0, a[j][1], b[j][0], -d, b[j][1], a[i][0], 0, a[i][1], b[j][0], -d, b[j][1], b[i][0], -d, b[i][1]); v.push(0, -d, 0, b[i][0], -d, b[i][1], b[j][0], -d, b[j][1]); }
    return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  };
  return tint(hull(3.2, 1.9, 0.62, 0.35, 1.2), (x, y, z, ny) => (ny > 0.5 ? 0xffe3ee : z > 0 ? color : 0xdcd2f7), 1, 0.02);
}
/** 종이배 돛 (장식) */
export const paperSail = () => merge([LP.extrude([[-1.25, 0], [1.25, 0], [0, 2.3]], 0.08, 0xffffff), place(LP.extrude([[-0.5, 0], [0.5, 0], [0, 1]], 0.12, 0xff9fc6), { y: 0.35 })]);
/** 열기구 (바구니 바닥 y=0, 높이 약 11) */
export function balloon(c1 = 0xff9ac4, c2 = 0xfff1dc, c3 = 0xb49bff) {
  const env = new THREE.LatheGeometry([[0.9, 0], [1.6, 1.1], [3.0, 3.1], [3.5, 4.8], [3.1, 6.4], [1.9, 7.5], [0.01, 8]].map(([x, y]) => new THREE.Vector2(x, y)), 16);
  const parts = [place(tint(env, (x, y, z) => { const g = Math.floor((Math.atan2(z, x) / TAU) * 8 + 8) % 2; return y > 3.4 && y < 4.4 ? c3 : g ? c1 : c2; }, 2, 0.02), { y: 3 }), bevelBox(1.5, 1.1, 1.5, 0.15, 0xc98a5a), box(1.66, 0.18, 1.66, 0xffe0a8).translate(0, 1.0, 0)];
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) parts.push(place(cyl(0.03, 0.03, 2.4, 4, 0xfff2dc), { x: x * 0.65, y: 1.0, z: z * 0.65 }), blob(0.28, x * 0.85, 0.4, z * 0.85, 0xf3dcb8, { detail: 0 }));
  for (let i = 0; i < 8; i++) parts.push(place(miniStar(0.5, 0.14, 0xffe28a), { x: Math.cos((i + 0.5) / 8 * TAU) * 3.55, z: Math.sin((i + 0.5) / 8 * TAU) * 3.55, y: 6.9, ry: Math.PI / 2 - (i + 0.5) / 8 * TAU }));
  return merge(parts);
}
/** 종이학 (중심 기준, 머리 +Z). scale.y로 날갯짓 */
export function paperCrane(color = 0xffffff) {
  const tri = (a, b, c, col) => { const v = [...a, ...b, ...c, ...a, ...c, ...b]; return paint(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3)), col, { jitter: 0 }); };
  const sh = new THREE.Color(color).multiplyScalar(0.82), p = [];
  for (const s of [-1, 1]) p.push(tri([0, 0, 0.5], [0, 0, -0.45], [s * 1.5, 0.75, -0.25], s > 0 ? color : sh), tri([0, -0.3, 0], [0, 0.02, 0.5], [s * 0.16, 0, 0], sh));
  p.push(tri([0, 0, 0.35], [0, -0.25, 0.1], [0, 0.55, 1.15], color), tri([0, 0.55, 1.15], [0, 0.4, 1.0], [0, 0.32, 1.5], 0xff8fb0), tri([0, 0, -0.35], [0, -0.25, -0.1], [0, 0.5, -1.2], color));
  return merge(p);
}
/** 별 전등 나무: 구름 잎 + 매달린 별 */
export function starTree({ h = 5, seed = 1, leaf = 0xa877f2, top = 0xffe6f6 } = {}) {
  const R = LP.rng(seed), parts = [tube([V(0, 0, 0), V(0.25, h * 0.25, 0.1), V(-0.1, h * 0.5, 0), V(0.1, h * 0.72, 0)], 0.17, 8, 0x8a6fc0, { sides: 6 })];
  for (const [x, y, z, r] of [[0, 0.82, 0, 1.35], [1.1, 0.68, 0.3, 0.95], [-1.1, 0.7, -0.2, 1.0], [0.2, 0.66, 1.0, 0.85], [0, 1.02, -0.2, 0.9]]) parts.push(blob(r * h / 5, x * h / 5, y * h, z * h / 5, leaf, { top, topMix: 0.7, sy: 0.8, seed: seed + r * 9 }));
  for (let i = 0; i < 5; i++) { const a = i * 1.26 + seed, d = R.range(1.0, 1.7) * h / 5, y = h * R.range(0.34, 0.46); parts.push(cyl(0.015, 0.015, h * 0.22, 3, 0xfff2c8).translate(Math.cos(a) * d, y, Math.sin(a) * d), place(miniStar(0.24 * h / 5, 0.1, 0xffdf6e), { x: Math.cos(a) * d, y: y - 0.1, z: Math.sin(a) * d, ry: R() * 3 })); }
  return merge(parts);
}
/** 별빛 가로등 */
export const starPost = (c = 0xffdf7a) => merge([cyl(0.28, 0.4, 0.3, 8, 0xfff2e2), cyl(0.07, 0.1, 2.3, 6, 0xb9a0ee).translate(0, 0.25, 0), place(starGeo(0.42, 0.22, c), { y: 2.9 })]);
/** 바람개비 날개 (중심 기준, +Z를 향함) */
export function pinwheel(colors = [0xff8fb8, 0xffe08a, 0x8fdcff, 0xb79dff], r = 1.1) {
  const p = colors.map((c, i) => place(merge([LP.extrude([[0, 0], [r, 0.08 * r], [r * 0.55, r * 0.62]], 0.05, c), place(LP.extrude([[0, 0], [r * 0.55, r * 0.6], [r * 0.2, r * 0.62]], 0.05, new THREE.Color(c).multiplyScalar(0.8)), { z: -0.04 })]), { rz: i * Math.PI / 2 }));
  return merge([...p, ico(0.14 * r, 0, 0xffffff).translate(0, 0, 0.1)]);
}
/** 천체 망원경 */
export const telescope = () => merge([...[0, 1, 2].map((i) => place(cyl(0.06, 0.09, 1.9, 5, 0xa07850), { x: Math.cos(i * 2.09) * 0.62, z: Math.sin(i * 2.09) * 0.62, rz: Math.cos(i * 2.09) * 0.34, rx: -Math.sin(i * 2.09) * 0.34 })), place(merge([cyl(0.42, 0.34, 1.5, 10, 0x7a63cf), cyl(0.5, 0.5, 0.22, 10, 0xffd56b).translate(0, 1.45, 0), cyl(0.24, 0.24, 0.9, 8, 0xffd56b).translate(0, -0.8, 0), cyl(0.38, 0.38, 0.06, 10, 0x9fe6ff).translate(0, 1.66, 0)]), { y: 1.9, rx: -0.95, ry: 0.4 })]);
/** 황금 왕관 (반지름 r, 앞쪽(+Z)이 열려 있다). 반환 {geo, collider} */
export function giantCrown(r = 8, gap = 0.62) {
  const n = 9, parts = [], cols = [], from = Math.PI / 2 + gap, span = TAU - gap * 2;
  const wall = (y0, y1, rr, t, color) => { const s = new THREE.Shape(); s.absarc(0, 0, rr + t, from, from + span, false); s.absarc(0, 0, rr, from + span, from, true); return paint(new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false, curveSegments: 26 }).rotateX(Math.PI / 2).translate(0, y1, 0), color, { jitter: 0.05 }); };
  const band = wall(0, 2.6, r, 0.55, 0xffc84d); parts.push(band, wall(0, 0.5, r - 0.12, 0.85, 0xffe9a8), wall(2.3, 2.75, r - 0.1, 0.8, 0xffe9a8), wall(0.6, 2.2, r - 0.04, 0.1, 0xe0709c)); cols.push(wall(0, 2.75, r, 0.6, 0));
  for (let i = 0; i < n; i++) {
    const a = from + (i + 0.5) / n * span, x = Math.cos(a) * (r + 0.28), z = Math.sin(a) * (r + 0.28), ry = Math.PI / 2 - a, tall = 3.4 + Math.cos((i - 4) / 4 * 1.3) * 2.2;
    parts.push(place(LP.extrude([[-2.1, 0], [2.1, 0], [0.45, tall * 0.62], [0, tall], [-0.45, tall * 0.62]], 0.42, 0xffc84d, { bevel: 0.08, top: 0xfff0b0, topMix: 0.6 }), { x, y: 2.6, z, ry }), ico(0.5, 1, RAINBOW[i % 7]).translate(x, 2.7 + tall + 0.35, z));
    parts.push(place(ico(0.55, 0, RAINBOW[(i + 3) % 7]), { x: Math.cos(a) * (r + 0.62), y: 1.4, z: Math.sin(a) * (r + 0.62), sy: 1.2 }), place(ico(0.36, 0, 0xffffff), { x: Math.cos(a) * (r + 0.5), y: 3.7, z: Math.sin(a) * (r + 0.5) }));
  }
  return { geo: merge(parts), collider: merge(cols) };
}
/** 허브 별문 틀 (폭 w 통로, 앞뒤 대칭) */
export function starGateFrame(w = 5, h = 6) {
  const p = [], x = w / 2 + 0.75; for (const s of [-1, 1]) p.push(bevelBox(1.7, 0.7, 1.9, 0.12, 0xfff0e2).translate(s * x, 0, 0), stripedPost(h, 0.62, 0xfff4e8, 0xb79dff, 12).translate(s * x, 0.6, 0), bevelBox(1.6, 0.5, 1.7, 0.12, 0xffd56b).translate(s * x, h + 0.5, 0), place(starGeo(0.8, 0.4, 0xffe27a), { x: s * x, y: h + 1.8 }));
  RAINBOW.slice(0, 6).forEach((c, i) => p.push(paint(new THREE.TorusGeometry(x + 0.9 - i * 0.3, 0.17, 5, 26, Math.PI), c).translate(0, h + 1, 0)));
  p.push(place(starGeo(1.5, 0.7, 0xffdf6e), { y: h + x + 1.9 }));
  return merge(p);
}
/** 연꽃잎 모양 수련 (수면용, y=0) */
export const lilyPad = (r = 0.9, c = 0x7fdcb0) => merge([paint(new THREE.CylinderGeometry(r, r * 0.92, 0.07, 9, 1, false, 0.3, TAU - 0.6), c, { jitter: 0.08 }), ...[0, 1, 2, 3, 4].map((i) => place(ico(r * 0.24, 0, 0xffb6da), { x: Math.cos(i * 1.257) * r * 0.2, z: Math.sin(i * 1.257) * r * 0.2, y: r * 0.18, sx: 0.6, sy: 1.3 })), ico(r * 0.12, 0, 0xffe27a).translate(0, r * 0.28, 0)]);
/** 물결 기둥(연못 가운데 물방울 탑). 윗면 y=h, 반지름 r */
export function dropTower(h, r) {
  const g = new THREE.LatheGeometry([[0.01, 0], [r * 1.25, 0], [r * 0.72, h * 0.3], [r * 0.6, h * 0.62], [r * 1.02, h - 0.35], [r, h], [0.01, h]].map(([x, y]) => new THREE.Vector2(x, y)), 14);
  const p = [tint(g, (x, y, z, ny) => (ny > 0.8 ? 0xd9fff4 : Math.floor((Math.atan2(z, x) / TAU) * 14 + 28) % 2 ? 0x86d4f2 : 0xc4f4f4), 3)];
  for (let i = 0; i < 9; i++) p.push(place(ico(0.42, 1, 0xfff3fb), { x: Math.cos(i / 9 * TAU) * r * 0.97, y: h - 0.12, z: Math.sin(i / 9 * TAU) * r * 0.97, sy: 0.5 }));
  return merge(p);
}
/** 와플 디딤판 (윗면 y=0) */
export function wafer(w = 2.8, d = 2.8, c = 0xe9b873) {
  const p = [bevelBox(w, 0.5, d, 0.08, c).translate(0, -0.56, 0), box(w * 0.92, 0.16, d * 0.92, 0xffb9d2).translate(0, -0.72, 0), bevelBox(w, 0.4, d, 0.08, 0xd9a05e).translate(0, -1.12, 0)];
  for (let i = -1; i <= 1; i++) p.push(box(w * 0.98, 0.07, 0.14, 0xc98a4a).translate(0, -0.06, i * d * 0.3), box(0.14, 0.07, d * 0.98, 0xc98a4a).translate(i * w * 0.3, -0.06, 0));
  return merge(p);
}
/** 푸딩 트램펄린 (바운스 패드용, 높이 1.1) */
export const pudding = (r = 1.4) => merge([cyl(r * 1.35, r * 1.45, 0.12, 14, 0xfff4e6), cyl(r * 0.86, r * 1.12, 0.85, 14, 0xffd98a, { top: 0xffe9b0 }).translate(0, 0.1, 0), cyl(r * 0.8, r * 0.9, 0.2, 14, 0xb8653a).translate(0, 0.92, 0), ...[0, 1, 2, 3, 4, 5].map((i) => blob(0.2, Math.cos(i * 1.047) * r * 0.9, 0.86, Math.sin(i * 1.047) * r * 0.9, 0xb8653a, { sy: 1.3, detail: 0, seed: i })), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => blob(0.26, Math.cos(i * 0.785) * r * 1.22, 0.22, Math.sin(i * 0.785) * r * 1.22, 0xffffff, { detail: 0, seed: i }))]);
/** 구름 양 (앞 +Z) */
export function cloudSheep() {
  const p = [blob(0.62, 0, 0.95, 0, 0xffffff, { top: 0xffffff, rough: 0.1 })]; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; p.push(blob(0.36, Math.cos(a) * 0.5, 0.95 + Math.sin(i * 2.4) * 0.22, Math.sin(a) * 0.66, 0xf0e2fb, { top: 0xffffff, seed: i })); }
  p.push(place(ico(0.34, 1, 0x8a72c4), { y: 1.05, z: 0.86, sy: 1.1, sz: 0.8 }), blob(0.27, 0, 1.4, 0.78, 0xffffff));
  for (const s of [-1, 1]) { p.push(place(ico(0.17, 0, 0x8a72c4), { x: s * 0.42, y: 1.16, z: 0.76, sy: 0.55, rz: -s * 0.5 }), ico(0.065, 0, 0xffffff).translate(s * 0.13, 1.12, 1.12), ico(0.05, 0, 0xffa6c4).translate(s * 0.2, 0.96, 1.08)); for (const z of [-0.35, 0.35]) p.push(cyl(0.09, 0.09, 0.5, 5, 0x8a72c4).translate(s * 0.3, 0, z)); }
  return merge(p);
}
/** 별꽃 (인스턴싱용) */
export const starFlower = (c = 0xffe08a, h = 0.55) => merge([cyl(0.025, 0.035, h, 4, 0x9a86d8), place(miniStar(0.22, 0.09, c), { y: h, rx: -0.9 }), ico(0.06, 0, 0xffffff).translate(0, h + 0.05, 0.04)]);
/** 막대 아이스바 */
export const popsicle = (h = 4, c1 = 0xff9fc0, c2 = 0xfff0c0) => merge([box(0.5, h * 0.35, 0.22, 0xe8bf88), bevelBox(h * 0.42, h * 0.72, h * 0.17, 0.2, c1, { top: c2 }).translate(0, h * 0.3, 0), bevelBox(h * 0.42 + 0.06, h * 0.2, h * 0.17 + 0.08, 0.2, 0xffffff).translate(0, h * 0.84, 0)]);
