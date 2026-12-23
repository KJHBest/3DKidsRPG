// 아마존 전용 로우폴리 소품. 모든 함수는 원점(바닥 y=0) 기준 지오메트리를 돌려준다.
// 이름 끝의 재질 메모: [std] 단단한 것 / [foliage] 바람에 흔들리는 잎 / [softglow] 은은한 발광
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';

export const P = {
  bark: 0x8a6a58, barkTop: 0xa88f74, barkDeep: 0x957a70, moss: 0x74b286,
  leaf: 0x1f8a68, leafMid: 0x2fa873, leafTop: 0x8fdc6c, leafDeep: 0x14645c,
  magenta: 0xe0468f, magentaTop: 0xff9cc8, lime: 0xc8ff6a, cream: 0xffeccb,
  wood: 0xb07a4e, woodTop: 0xd9a86c, rope: 0xe6cf9a,
  stone: 0x7d9590, stoneTop: 0xa9bfa8, stoneDeep: 0x566f74, gold: 0xf2c257,
};
const { PI } = Math, TAU = PI * 2;
const V = (p) => new THREE.Vector3(p[0], p[1], p[2]);
const geoFrom = (v) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); return g; };

// ───────────────── 도형 도구 ─────────────────
/** 매개변수 곡면. fn(u 0..1 둘레, v 0..1 높이) → [x,y,z]. 둘레가 x=cos, z=sin 방향으로 돌면 바깥이 앞면 */
export function surface(nu, nv, fn, color, o) {
  const v = [];
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = fn(i / nu, j / nv), b = fn((i + 1) / nu, j / nv), c = fn(i / nu, (j + 1) / nv), d = fn((i + 1) / nu, (j + 1) / nv);
    if ((i + j) & 1) v.push(...a, ...c, ...b, ...b, ...c, ...d); else v.push(...a, ...d, ...b, ...a, ...c, ...d);
  }
  return LP.paint(geoFrom(v), color, o);
}
/** 회전체. prof: [[반지름, y], ...] 아래 → 위 */
export const lathe = (prof, seg, color, o = {}) => {
  const n = prof.length - 1, w = o.wobble ?? 0;
  return surface(seg, n, (u, v) => { const [r, y] = prof[Math.round(v * n)], a = (u % 1) * TAU, k = 1 + w * LP.noise2(Math.cos(a) * 1.7 + 5, Math.sin(a) * 1.7 + y * 0.3, o.seed ?? 1); return [Math.cos(a) * r * k, y, Math.sin(a) * r * k]; }, color, o);
};
/** 점들을 잇는 굵기가 변하는 가지/뿌리/밧줄 */
export function limb(pts, r0, r1, color, o = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map(V)), n = o.seg ?? Math.max(3, pts.length * 2), k = o.sides ?? 6, fr = c.computeFrenetFrames(n, false), q = new THREE.Vector3(), rings = [];
  for (let i = 0; i <= n; i++) {
    c.getPoint(i / n, q); const r = o.radius ? o.radius(i / n) : r0 + (r1 - r0) * (i / n), ring = [];
    for (let j = 0; j < k; j++) { const a = j / k * TAU, x = Math.cos(a) * r, y = Math.sin(a) * r, N = fr.normals[i], B = fr.binormals[i]; ring.push([q.x + N.x * x + B.x * y, q.y + N.y * x + B.y * y, q.z + N.z * x + B.z * y]); }
    rings.push(ring);
  }
  const v = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = rings[i][j], b = rings[i][(j + 1) % k], d = rings[i + 1][j], e = rings[i + 1][(j + 1) % k]; v.push(...a, ...b, ...d, ...b, ...e, ...d); }
  if (r1 > 0.05) for (let j = 1; j < k - 1; j++) v.push(...rings[n][0], ...rings[n][j], ...rings[n][j + 1]);
  return LP.paint(geoFrom(v), color, o);
}
/** 가운데 잎맥이 접힌 휘어진 잎. +Z로 뻗는다. o:{len,w,arch(솟음),droop(처짐),fold,seg,notch} */
export function blade(o) {
  const { len = 2, w = 0.5, arch = 0.6, droop = 0.8, fold = 0.25, seg = 5, tipPow = 1, base = 0.1, notch = 0 } = o, v = [];
  const at = (k) => { const t = k / seg, wd = w * Math.pow(Math.sin(PI * Math.min(1, base + t * (1 - base))), tipPow) * (notch && k % 2 ? 1 - notch : 1); return { y: Math.sin(t * PI * 0.6) * arch - t * t * droop, z: t * len * (1 - 0.12 * t * droop), w: t >= 1 ? 0 : wd }; };
  for (let k = 0; k < seg; k++) {
    const a = at(k), b = at(k + 1);
    for (const s of [1, -1]) {
      const A = [0, a.y, a.z], B = [0, b.y, b.z], C = [s * a.w, a.y + a.w * fold, a.z], D = [s * b.w, b.y + b.w * fold, b.z];
      if (s > 0) v.push(...A, ...B, ...C, ...(b.w > 0 ? [...B, ...D, ...C] : [])); else v.push(...A, ...C, ...B, ...(b.w > 0 ? [...B, ...C, ...D] : []));
    }
  }
  return LP.paint(geoFrom(v), o.color ?? P.leafMid, { top: o.top, topMix: o.topMix ?? 1, jitter: 0.08, seed: o.seed });
}
/** 바람 흔들림 가중치. 매달린 것은 아래로 갈수록 크게 */
export function sway(geo, fn) { const p = geo.attributes.position, a = new Float32Array(p.count); for (let i = 0; i < p.count; i++) a[i] = fn(p.getX(i), p.getY(i), p.getZ(i)); geo.setAttribute('aSway', new THREE.BufferAttribute(a, 1)); return geo; }
const blob = (r, x, y, z, sy, color, top, seed, k = 0.1) => LP.paint(LP.roughen(new THREE.IcosahedronGeometry(r, 1), r * k, seed).scale(1, sy, 1).translate(x, y, z), color, { top, topMix: 0.9, jitter: 0.08, seed });

const gem = (r, color, o) => LP.paint(new THREE.OctahedronGeometry(r, 0), color, o); // 아주 작은 장식용 팔면체

// ───────────────── 나무 ─────────────────
/** 판뿌리 거목(케이폭). 반환 {wood[std], leaves[foliage], collider(골이 없는 매끈한 기둥: 틈새 타고 오르기 방지)} */
export function kapok(o = {}) {
  const { h = 26, r = 1.6, crown = 8, seed = 1, ribs = 5, leaf = P.leaf, top = P.leafTop, layers = 2, flare = 1.4, branches = 5 } = o, R = LP.rng(seed), wood = [], leaves = [], ph = R() * 6;
  const rad = (y) => r * (0.62 + 0.38 * (1 - y / h) + flare * Math.exp(-y / (r * 1.5)));
  wood.push(surface(ribs * 2, 9, (u, v) => { const y = h * v * v * 0.98 + v * h * 0.02, a = (u % 1) * TAU + ph + v * 0.5, rib = Math.round((u % 1) * ribs * 2) % 2 ? 1 : 0.62 + 0.3 * v; return [Math.cos(a) * rad(y) * rib, y - 0.6, Math.sin(a) * rad(y) * rib]; }, P.barkDeep, { top: P.barkTop, jitter: 0.09, seed }));
  for (let i = 0; i < branches; i++) { // 우산처럼 벌어진 가지 + 구름 같은 잎층
    const a = i / branches * TAU + ph, y0 = h * R.range(0.72, 0.9), l = crown * R.range(0.55, 0.85), y1 = y0 + h * 0.12 + R() * 2, x = Math.cos(a) * l, z = Math.sin(a) * l;
    wood.push(limb([[0, y0, 0], [x * 0.5, y0 + (y1 - y0) * 0.35, z * 0.5], [x, y1, z]], r * 0.42, r * 0.14, P.bark, { sides: 5, seg: 4 }));
    leaves.push(blob(crown * R.range(0.42, 0.56), x, y1 + crown * 0.1, z, 0.42, leaf, top, seed + i));
  }
  for (let i = 0; i < layers; i++) leaves.push(blob(crown * (0.72 - i * 0.18), R.range(-0.1, 0.1) * crown, h * 1.02 + i * crown * 0.24, R.range(-0.1, 0.1) * crown, 0.42, leaf, top, seed + 20 + i));
  const prof = [-1, 0, 2, 4, 7, 11, h * 0.6, h].map((y) => [rad(Math.max(0, y)), y]);
  return { wood: LP.merge(wood), leaves: LP.merge(leaves), collider: lathe(prof, 16, P.bark) };
}
/** 언덕을 채우는 중간 정글 나무(가볍게) */
export function jungleTree(o = {}) {
  const { lite = false, h = 10, r = 3, seed = 1, leaf = P.leaf, top = P.leafTop } = o, R = LP.rng(seed), leaves = [], a0 = R() * 6;
  const wood = limb([[0, -1, 0], [R.range(-0.4, 0.4), h * 0.5, R.range(-0.4, 0.4)], [0, h * 0.95, 0]], r * 0.17, r * 0.09, P.bark, { sides: 5, seg: 3, top: P.barkTop });
  const n = lite ? 1 : 3; for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, k = R.range(0.55, 0.8); leaves.push(blob(r * k, Math.cos(a) * r * 0.55, h * R.range(0.74, 0.92), Math.sin(a) * r * 0.55, 0.62, leaf, top, seed + i)); }
  leaves.push(blob(r * (lite ? 1.1 : 0.78), 0, h * (lite ? 0.98 : 1.06), 0, 0.62, leaf, top, seed + 9));
  return { wood, leaves: LP.merge(leaves) };
}
/** 바나나 나무: 큰 잎이 분수처럼 [std 줄기 + foliage 잎] */
export function banana(o = {}) {
  const { h = 3, n = 7, len = 3.2, seed = 1, fruit = true } = o, R = LP.rng(seed), leaves = [];
  const wood = [limb([[0, -0.2, 0], [0.12, h * 0.5, 0], [0, h, 0.08]], 0.34, 0.2, 0x8a9a55, { sides: 6, seg: 4, top: 0xb7c46a })];
  for (let i = 0; i < n; i++) leaves.push(LP.place(blade({ len: len * R.range(0.8, 1.1), w: 0.55, arch: 1.7, droop: 1.9, fold: 0.35, seg: 6, tipPow: 0.55, color: i % 2 ? P.leafMid : 0x3bb673, top: P.leafTop, topMix: 0.6, seed: i }), { y: h - 0.1, ry: i / n * TAU + R() * 0.5 }));
  if (fruit) { for (let i = 0; i < 7; i++) wood.push(LP.place(limb([[0, 0, 0], [0.12, 0.18, 0], [0.08, 0.42, 0]], 0.07, 0.04, 0xffd84d, { sides: 4, seg: 2 }), { x: 0.45, y: h - 0.75, z: 0, ry: i * 0.9 })); wood.push(limb([[0, h - 0.1, 0], [0.4, h - 0.1, 0], [0.48, h - 1.1, 0]], 0.06, 0.05, 0x8a9a55, { sides: 4 }), LP.place(LP.ico(0.17, 0, P.magenta), { x: 0.48, y: h - 1.2, sy: 1.6 })); }
  return { wood: LP.merge(wood), leaves: LP.merge(leaves) };
}

// ───────────────── 덤불 식물 [foliage] ─────────────────
export function fern(o = {}) { const { n = 6, len = 1.3, seed = 1, color = P.leafMid, top = P.leafTop } = o, R = LP.rng(seed), p = []; for (let i = 0; i < n; i++) p.push(LP.place(blade({ len: len * R.range(0.75, 1.1), w: 0.2, arch: 0.75, droop: 0.85, seg: 5, notch: 0.45, color, top, seed: i }), { ry: i / n * TAU + R() * 0.4 })); return LP.merge(p); }
/** 코끼리귀: 하트 모양의 거대한 잎 */
export function elephantEar(o = {}) {
  const { n = 5, s = 1, seed = 1, color = P.leaf, top = 0x5fd08a } = o, R = LP.rng(seed), p = [];
  for (let i = 0; i < n; i++) { const a = i / n * TAU + R() * 0.5, h = s * R.range(0.9, 1.7), d = s * R.range(0.5, 0.9), hot = o.heart && i % 2;
    p.push(LP.place(limb([[0, 0, 0], [0, h * 0.7, d * 0.4], [0, h, d]], 0.05 * s, 0.03 * s, 0x5a9a5a, { sides: 3, seg: 2 }), { ry: a }));
    p.push(LP.place(blade({ len: 1.5 * s, w: 0.62 * s, arch: 0.16 * s, droop: 0.75 * s, fold: 0.22, seg: 4, tipPow: 0.6, base: 0.2, color: hot ? P.magenta : color, top: hot ? 0xffa8cc : top, seed: i }).translate(0, h, d - 0.35 * s), { ry: a })); }
  return LP.merge(p);
}
/** 헬리코니아: 지그재그 마젠타 꽃 */
export function heliconia(o = {}) {
  const { h = 2, seed = 1, color = P.magenta, tip = 0xffc04d } = o, R = LP.rng(seed), p = [];
  for (let k = 0; k < 2; k++) { const hh = h * (1 - k * 0.3), x = k * 0.35, parts = [limb([[0, 0, 0], [0.05, hh * 0.6, 0], [0, hh, 0]], 0.05, 0.03, 0x4a9a58, { sides: 4, seg: 3 })]; for (let i = 0; i < 5; i++) parts.push(LP.place(LP.cone(0.11, 0.62 - i * 0.06, 4, color, { top: tip }), { y: hh * (0.55 + i * 0.1), rz: (i % 2 ? 1 : -1) * 1.05, x: (i % 2 ? -1 : 1) * 0.03 })); p.push(LP.place(LP.merge(parts), { x, z: k * 0.2, ry: R() * 3 })); }
  for (let i = 0; i < 4; i++) p.push(LP.place(blade({ len: h * 0.75, w: 0.24, arch: h * 0.62, droop: 0.7, seg: 4, color: P.leafMid, top: P.leafTop, seed: i }), { ry: i * 1.57 + R() }));
  return LP.merge(p);
}
/** 라플레시아: 침대만 한 꽃 [std] */
export function rafflesia(o = {}) {
  const { r = 1.5, color = P.magenta, top = P.magentaTop } = o, p = [];
  for (let i = 0; i < 5; i++) { const g = LP.paint(LP.roughen(new THREE.IcosahedronGeometry(r * 0.62, 1), 0.05).scale(1, 0.26, 0.85).translate(r * 0.8, 0.25, 0).rotateZ(0.12), color, { top, topMix: 0.7, seed: i }); p.push(g.rotateY(i * TAU / 5)); for (let k = 0; k < 3; k++) p.push(LP.place(gem(0.15 + (k % 2) * 0.05, P.cream), { x: r * (0.6 + k * 0.17), y: r * 0.27 + 0.09 * k, z: (k % 2 ? 0.24 : -0.2) * r, sy: 0.35 }).rotateY(i * TAU / 5)); }
  p.push(lathe([[r * 0.52, 0.1], [r * 0.6, 0.55], [r * 0.42, 0.72], [r * 0.3, 0.6], [0.02, 0.35]], 9, 0xb52f74, { top: 0xffc9a0 }));
  return LP.merge(p);
}
/** 초롱 버섯 무리 → {stem[std], cap[softglow]} */
export function glowShrooms(o = {}) {
  const { n = 5, s = 1, seed = 1, color = 0x3fae62, top = 0x9fe06a } = o, R = LP.rng(seed), stem = [], cap = [];
  for (let i = 0; i < n; i++) { const a = i * 2.4 + R(), d = i ? s * R.range(0.35, 0.8) : 0, h = s * (i ? R.range(0.4, 0.9) : 1.3), r = h * 0.42, x = Math.cos(a) * d, z = Math.sin(a) * d; stem.push(LP.place(LP.cyl(r * 0.2, r * 0.32, h, 5, 0xdff0c8, { top: 0xffffff }), { x, z })); cap.push(LP.place(lathe([[r, 0], [r * 0.92, r * 0.32], [r * 0.5, r * 0.72], [0.01, r * 0.85]], 7, color, { top }), { x, y: h - r * 0.12, z }), LP.place(LP.cone(r * 0.96, r * 0.18, 7, top), { x, y: h - r * 0.12, z, rx: PI })); }
  return { stem: LP.merge(stem), cap: LP.merge(cap) };
}
/** 늘어진 이끼 덩굴 커튼 [foliage]. y=0에서 아래로 */
export function hangingVines(o = {}) {
  const { w = 4, len = 5, n = 6, seed = 1, flower = null } = o, R = LP.rng(seed), p = [];
  for (let i = 0; i < n; i++) { const x = (i / (n - 1 || 1) - 0.5) * w, l = len * R.range(0.45, 1), z = R.range(-0.3, 0.3); p.push(limb([[x, 0, z], [x + R.range(-0.2, 0.2), -l * 0.5, z], [x, -l, z]], 0.05, 0.03, 0x3f8f5a, { sides: 3, seg: 3 })); const m = Math.round(l * 1.25); for (let k = 0; k < m; k++) p.push(LP.place(blade({ len: 0.55, w: 0.16, arch: 0.05, droop: 0.3, seg: 2, color: P.leafMid, top: k % 3 ? P.leafTop : 0x5fd08a, seed: k }), { x, y: -l * (k + 0.6) / m, z, ry: k * 2.2 })); if (flower && i % 2) p.push(LP.place(LP.cone(0.2, 0.42, 5, flower, { top: P.magentaTop }), { x, y: -l - 0.25, z })); }
  return sway(LP.merge(p), (x, y) => Math.min(1.4, -y * 0.2));
}
/** 원숭이꼬리 덩굴: 끝이 돌돌 말린다 [std]. 위에서 매달림 */
export function monkeyTail(o = {}) {
  const { len = 3.5, r = 0.9, turns = 1.6, color = 0x9a5f6e, top = 0xd98a7a } = o, pts = [[0, 0, 0], [0.05, -len * 0.5, 0]], n = 14;
  for (let i = 0; i <= n; i++) { const t = i / n, a = PI + t * turns * TAU, k = r * (1 - t * 0.82); pts.push([r + Math.cos(a) * k, -len + Math.sin(a) * k, t * 0.12]); }
  const g = limb(pts, 0.2, 0.07, top, { sides: 5, seg: 34, top: color, jitter: 0.12 }), tuft = LP.ico(0.2, 0, P.magentaTop).translate(r, -len, 0.15);
  return LP.merge([g, tuft]);
}
/** 거대 뿌리 아치: from→to 를 잇는 굽은 뿌리. pts는 월드/로컬 자유 */
export const root = (pts, r0, r1, o = {}) => limb(pts, r0, r1, P.bark, { sides: 7, seg: 12, up: P.moss, upLimit: 0.72, jitter: 0.1, ...o });
/** 선반 버섯: 윗면 y=0 인 넓은 발판 [std] */
export function shelfFungus(o = {}) {
  const { r = 2.9, seed = 1, color = 0xf0b56a, rim = 0xfff0cf, under = 0xd9629a } = o;
  return LP.merge([
    lathe([[0.4, -r * 0.62], [r * 0.45, -r * 0.34], [r * 0.98, -0.22]], 12, 0xa84a86, { top: under, wobble: 0.09, seed }),
    lathe([[r * 0.98, -0.22], [r * 1.03, -0.08], [r * 0.95, 0]], 12, rim, { wobble: 0.09, seed }),
    lathe([[r * 0.95, 0], [r * 0.62, 0.02]], 12, color, { wobble: 0.09, seed }), lathe([[r * 0.62, 0.02], [r * 0.32, 0.03]], 12, 0xffd38c, { wobble: 0.09, seed }), lathe([[r * 0.32, 0.03], [0.01, 0.03]], 12, color, { wobble: 0.09, seed }),
  ]);
}
/** 통통 버섯 갓(BouncePad geo): 바닥 y=0, 윗면 약 1.1 */
export function bounceCap(r = 2) {
  const p = [lathe([[r * 0.25, 0], [r * 0.8, 0.12], [r, 0.42]], 10, 0xffd9b8, { top: 0xfff2dc }), lathe([[r, 0.42], [r * 1.02, 0.6], [r * 0.78, 0.98], [r * 0.4, 1.14], [0.01, 1.18]], 10, 0xe0468f, { top: 0xff8ac0 })];
  for (let i = 0; i < 7; i++) p.push(LP.place(LP.ico(r * 0.15, 0, 0xfff4e0), { x: Math.cos(i * 0.9) * r * 0.72, z: Math.sin(i * 0.9) * r * 0.72, y: 0.98, sy: 0.4 })); p.push(LP.place(LP.ico(r * 0.2, 0, 0xfff4e0), { y: 1.14, sy: 0.35 }));
  return LP.merge(p);
}
/** 바람꽃: 상승기류를 뿜는 거대한 나팔꽃 발판. 윗면 y=0 → {base[std], petals[foliage]} */
export function windFlower(r = 5) {
  const base = LP.merge([lathe([[0.7, -6], [1, -3], [r * 0.6, -0.9], [r * 0.95, -0.12]], 12, 0x3f9a6a, { top: 0x9fdc7a, wobble: 0.05 }), lathe([[r * 0.95, -0.12], [r * 0.95, 0], [r * 0.55, 0.02], [r * 0.3, 0.02], [0.01, 0.02]], 12, 0xffa9cf, { jitter: 0.09 })]), petals = [];
  for (let i = 0; i < 9; i++) petals.push(LP.place(blade({ len: r * 0.62, w: r * 0.27, arch: 0.35, droop: 0.9, fold: 0.18, seg: 4, tipPow: 0.7, base: 0.25, color: P.magenta, top: P.magentaTop, seed: i }).translate(0, -0.12, r * 0.72), { ry: i / 9 * TAU }));
  return { base, petals: LP.merge(petals) };
}

// ───────────────── 강 ─────────────────
/** 빅토리아 연잎: 테두리가 솟은 원판. 윗면 y=0 [std] */
export function lilyPad(o = {}) {
  const { r = 2.4, seed = 1, flower = true } = o, p = [lathe([[r * 0.7, -0.25], [r * 1.02, -0.05], [r * 1.05, 0.26]], 14, 0xc2557e, { top: 0xe88aa0, wobble: 0.05, seed }), lathe([[r * 1.05, 0.26], [r * 0.95, 0], [r * 0.55, 0.01], [0.01, 0.01]], 14, 0x58b85a, { jitter: 0.1, wobble: 0.05, seed })];
  for (let i = 0; i < 7; i++) p.push(LP.place(LP.box(0.07, 0.03, r * 0.9, 0xa8e07a), { ry: i / 7 * TAU }).translate(Math.sin(i / 7 * TAU) * r * 0.46, 0.005, Math.cos(i / 7 * TAU) * r * 0.46));
  if (flower) p.push(LP.place(lotus(0.55), { x: r * 0.62, z: -r * 0.55, y: 0.02 }));
  return LP.merge(p);
}
export function lotus(r = 0.6, color = 0xee5f9e) { const p = []; for (let l = 0; l < 2; l++) for (let i = 0; i < 6; i++) p.push(LP.place(gem(r * 0.52, color, { top: 0xffd0e4 }), { sx: 0.45, sz: 0.3, sy: 1 }).translate(0, r * 0.42, 0).rotateX(0.95 - l * 0.55).rotateY(i * TAU / 6 + l * 0.5)); p.push(gem(r * 0.24, 0xffe066).translate(0, r * 0.3, 0)); return LP.merge(p); }
/** 착한 악어 몸통(머리 +Z, 등 윗면 y=0, 길이 약 6). 꼬리는 따로 흔든다 */
export function crocBody() {
  const c = 0x4f9e5c, t = 0x86cc6a, p = [];
  p.push(LP.bevelBox(2.5, 0.95, 3.8, 0.28, c, { up: t }).translate(0, -0.95, -0.4)); // 몸
  p.push(LP.bevelBox(1.75, 0.5, 2.3, 0.18, c, { up: t }).translate(0, -0.62, 2.2)); // 윗턱
  p.push(LP.bevelBox(1.6, 0.28, 2.15, 0.1, 0xf4e6b0).translate(0, -0.92, 2.15));
  for (const s of [-1, 1]) {
    p.push(LP.ico(0.36, 1, t).translate(s * 0.55, 0.06, 1.35), LP.ico(0.27, 1, 0xffffff).translate(s * 0.55, 0.2, 1.52), LP.ico(0.15, 1, 0x1d2a33).translate(s * 0.55, 0.24, 1.74), LP.ico(0.16, 0, t).translate(s * 0.4, -0.12, 3.15));
    p.push(LP.place(LP.ico(0.2, 0, 0xff9fb8), { x: s * 0.86, y: -0.28, z: 2.0, sx: 0.4 }));
    for (let i = 0; i < 4; i++) p.push(LP.place(LP.cone(0.08, 0.2, 4, 0xffffff), { x: s * 0.82, y: -0.6, z: 1.7 + i * 0.42, rx: PI }));
    for (const z of [-1.7, 0.7]) p.push(LP.place(LP.ico(0.42, 0, c), { x: s * 1.35, y: -0.65, z, sy: 0.6 }));
  }
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) p.push(LP.place(LP.cone(0.17, 0.26, 4, 0x3a8052), { x: s * 0.95, y: -0.08, z: -1.9 + i * 0.85 }));
  return LP.merge(p);
}
export function crocTail() { const p = [limb([[0, -0.4, 0], [0, -0.42, -1.2], [0, -0.3, -2.4]], 0.72, 0.12, 0x4f9e5c, { sides: 6, seg: 4, up: 0x86cc6a })]; for (let i = 0; i < 4; i++) p.push(LP.cone(0.16, 0.34, 4, 0x3a8052).translate(0, 0.12 - i * 0.1, -0.35 - i * 0.5)); return LP.merge(p); }
/** 뗏목: 통나무 + 잎사귀 돛 [std] */
export function raft() {
  const p = []; for (let i = 0; i < 6; i++) p.push(LP.place(LP.cyl(0.33, 0.33, 5 + (i % 2) * 0.5, 7, i % 2 ? P.wood : 0xc08a58, { jitter: 0.08, seed: i }).translate(0, -2.6, 0), { x: (i - 2.5) * 0.64, y: 0, rx: PI / 2 }));
  for (const z of [-1.6, 1.6]) p.push(LP.box(4.1, 0.16, 0.34, 0x8a5a3c).translate(0, 0.26, z));
  p.push(LP.cyl(0.09, 0.13, 5.2, 6, 0x8a5a3c), LP.place(LP.cyl(0.06, 0.06, 3, 5, 0x8a5a3c).translate(0, -1.5, 0), { y: 4.6, rz: PI / 2 }));
  const s = []; for (let k = 0; k < 5; k++) for (let j = 0; j < 2; j++) { const w = (t) => 1.45 - Math.pow(Math.abs(t - 0.35), 1.6) * 0.9, y = (t) => 4.55 - t * 3.3, z = (t) => Math.sin(t * PI) * 0.7, a = k / 5, b = (k + 1) / 5, x0 = j ? 0 : -1, x1 = j ? 1 : 0; const q = (t, x) => [x * w(t), y(t), 0.15 + z(t) * (1 - Math.abs(x) * 0.35)]; s.push(...q(a, x0), ...q(b, x0), ...q(a, x1), ...q(a, x1), ...q(b, x0), ...q(b, x1), ...q(a, x0), ...q(a, x1), ...q(b, x0), ...q(a, x1), ...q(b, x1), ...q(b, x0)); }
  p.push(LP.paint(geoFrom(s), 0xf0d48a, { top: 0xfff3cf, jitter: 0.06 }), LP.place(LP.ico(0.55, 1, P.magentaTop), { y: 3, z: 0.86, sz: 0.18 }));
  p.push(LP.place(LP.bevelBox(1, 0.8, 0.9, 0.08, 0xc98a52), { x: 1.1, y: 0.3, z: 1.3, ry: 0.3 }), LP.place(LP.cyl(0.4, 0.36, 0.7, 8, 0x9a6238), { x: -1.2, y: 0.3, z: 1.2 }));
  return LP.merge(p);
}
/** 물놀이하는 카피바라 [std]. +Z를 본다 */
export function capybara() {
  const c = 0xb98458, d = 0x8f6242, p = [LP.bevelBox(1.15, 1.05, 1.9, 0.3, c, { top: 0xd3a070 }).translate(0, 0.3, 0), LP.bevelBox(0.85, 0.8, 1.05, 0.22, c, { top: 0xd3a070 }).translate(0, 0.85, 1.2), LP.bevelBox(0.7, 0.5, 0.35, 0.12, d).translate(0, 0.86, 1.66)];
  for (const s of [-1, 1]) { p.push(LP.ico(0.15, 0, d).translate(s * 0.32, 1.7, 0.95), LP.box(0.2, 0.05, 0.06, 0x3a2a2a).translate(s * 0.37, 1.36, 1.72 - 0.02), LP.ico(0.05, 0, 0x3a2a2a).translate(s * 0.14, 1.2, 1.85)); for (const z of [-0.6, 0.6]) p.push(LP.cyl(0.17, 0.2, 0.4, 5, d).translate(s * 0.38, 0, z)); }
  p.push(LP.ico(0.24, 1, 0xffa02e).translate(0, 1.88, 1.1), LP.place(LP.ico(0.1, 0, 0x5fbf57), { y: 2.1, x: 0.06, z: 1.1, sy: 0.4 })); // 머리 위 귤
  return LP.merge(p);
}
/** 거북섬 등껍질(반지름 r). 윗면은 완만한 돔 [std] */
export function turtleShell(r = 5) {
  const p = [surface(12, 5, (u, v) => { const a = (u % 1) * TAU, t = v * PI / 2, k = Math.cos(t) * (1 + (Math.round(u * 12) % 2) * 0.03); return [Math.cos(a) * r * k, -0.4 + Math.sin(t) * r * 0.42, Math.sin(a) * r * 1.15 * k]; }, 0x5a8f58, { top: 0xa8d06a, jitter: 0.12 }), lathe([[r * 0.9, -0.9], [r * 1.1, -0.35], [r * 0.98, -0.15]], 12, 0xe0c27a, { top: 0xf4e2a0 }).scale(1, 1, 1.15)];
  for (const [x, z] of [[0.75, 0.85], [-0.75, 0.85], [0.75, -0.8], [-0.75, -0.8]]) p.push(LP.place(LP.ico(r * 0.3, 1, 0x7fc08a), { x: x * r * 1.15, y: -0.35, z: z * r * 1.15, sy: 0.35, ry: x * z }));
  return LP.merge(p);
}
export function turtleHead() { const p = [limb([[0, -0.3, -0.6], [0, 0.6, 0.4], [0, 1.3, 1.1]], 0.7, 0.6, 0x7fc08a, { sides: 7 }), LP.paint(LP.roughen(new THREE.IcosahedronGeometry(1, 2), 0.03).scale(1, 0.85, 1.15).translate(0, 1.7, 1.6), 0x7fc08a, { top: 0xb4e08a })]; for (const s of [-1, 1]) p.push(LP.place(LP.torus(0.2, 0.05, 4, 8, 0x2a4038), { x: s * 0.72, y: 1.8, z: 2.25, ry: s * 0.75, sy: 0.5 }), LP.place(LP.ico(0.18, 0, 0xffa0a8), { x: s * 0.82, y: 1.45, z: 2.1, sy: 0.6 })); return LP.merge(p); }

// ───────────────── 나무 위 마을 ─────────────────
/** 원형 나무 갑판. 윗면 y=0 [std] */
export function deck(r = 5, seed = 1, gap = null) {
  const p = [], n = 16, step = 0.86;
  for (let z = -r + step / 2; z < r; z += step) { const e = Math.abs(z) + step / 2, w = 2 * Math.sqrt(Math.max(0, r * r * 1.02 - e * e)); if (w < 0.8) continue; const k = Math.round(z * 7 + seed); p.push(LP.box(w, 0.26, step * 0.95, [0xc99560, 0xb9834f, 0xd6a670][((k % 3) + 3) % 3], { jitter: 0.06, seed: k }).translate(((k * 37) % 5) * 0.03, -0.26, z)); }
  p.push(lathe([[r * 0.7, -0.85], [r * 0.95, -0.55], [r * 1.02, -0.3], [r * 1.02, -0.04], [r * 0.9, -0.03]], n, 0x7a523a, { top: 0xa87850 }));
  for (let i = 0; i < n; i++) { const a = i / n * TAU; if (gap?.some(([g, w]) => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < w)) continue; const x = Math.cos(a) * r * 0.97, z = Math.sin(a) * r * 0.97; p.push(LP.cyl(0.09, 0.12, 1.25, 5, 0x8a5a3c, { top: 0xc99560 }).translate(x, 0, z)); const a2 = (i + 1) / n * TAU; if (gap?.some(([g, w]) => Math.abs(Math.atan2(Math.sin(a2 - g), Math.cos(a2 - g))) < w)) continue; for (const y of [0.55, 1.05]) p.push(limb([[x, y, z], [Math.cos(a + 0.196) * r * 0.95, y - 0.12, Math.sin(a + 0.196) * r * 0.95], [Math.cos(a2) * r * 0.97, y, Math.sin(a2) * r * 0.97]], 0.045, 0.045, P.rope, { sides: 3, seg: 2 })); }
  return LP.merge(p);
}
/** 도토리 모양 나무집. 문은 +Z [std]. 창문 불빛은 hutGlow */
export function hut(o = {}) {
  const { r = 1.7, h = 2.1, wall = 0xe8c998, roof = 0x2f9a6e, roofTop = 0xa6e070, seed = 1 } = o;
  const p = [lathe([[r * 0.86, 0], [r, h * 0.5], [r * 0.9, h]], 10, wall, { top: 0xfff0cf, seed }), LP.cyl(r * 1.02, r * 1.05, 0.2, 10, 0x96693f)];
  for (let l = 0; l < 3; l++) for (let i = 0; i < 9; i++) p.push(LP.place(blade({ len: r * (1.25 - l * 0.27), w: 0.46 * r * (1 - l * 0.2), arch: 0.15, droop: r * (0.95 - l * 0.15), fold: -0.18, seg: 3, tipPow: 0.55, base: 0.3, color: roof, top: roofTop, seed: i + l }).translate(0, 0, r * 0.12), { y: h + 0.55 * r + l * 0.32 * r, ry: (i + l * 0.5) / 9 * TAU }));
  p.push(LP.cone(r * 1.15, r * 1.15, 9, 0x23705a).translate(0, h - 0.12, 0), LP.cone(r * 0.42, r * 0.5, 7, roof, { top: roofTop }).translate(0, h + r * 1.1, 0), LP.ico(0.24, 0, P.magentaTop).translate(0, h + r * 1.62, 0));
  p.push(LP.place(LP.cyl(0.58, 0.58, 0.24, 10, 0x8a5a3c).translate(0, -0.12, 0), { y: 0.72, z: r * 0.93, rx: PI / 2 }), LP.box(1.16, 0.75, 0.24, 0x8a5a3c).translate(0, 0, r * 0.9), LP.place(LP.cyl(0.42, 0.42, 0.3, 10, 0x4a3436).translate(0, -0.15, 0), { y: 0.72, z: r * 0.94, rx: PI / 2 }), LP.box(0.84, 0.7, 0.3, 0x4a3436).translate(0, 0.02, r * 0.9));
  return LP.merge(p);
}
export const hutGlow = (r = 1.7) => LP.merge([-1, 1].map((s) => LP.place(LP.cyl(0.26, 0.26, 0.1, 8, 0xffd27a).translate(0, -0.05, 0), { x: Math.sin(s * 0.95) * r * 0.97, y: 1.25, z: Math.cos(s * 0.95) * r * 0.97, ry: s * 0.95, rx: PI / 2 })));
/** 꽃초롱 등불(매달림): {frame[std], bulb[softglow]} */
export const lantern = () => ({ frame: LP.merge([LP.cyl(0.02, 0.02, 0.7, 4, 0x4a9a58).translate(0, -0.7, 0), ...Array.from({ length: 5 }, (_, i) => LP.place(blade({ len: 0.5, w: 0.17, arch: 0.1, droop: 0.55, seg: 3, color: P.magenta, top: P.magentaTop }), { y: -0.62, ry: i * TAU / 5 }))]), bulb: LP.place(LP.ico(0.24, 1, 0xf2ff9a), { y: -0.92, sy: 1.25 }) });
/** 해먹 [std] 길이 4 */
export function hammock() { const s = [], q = (u, v) => [(u - 0.5) * 4, 1.5 - Math.sin(u * PI) * 0.9 + Math.abs(v) * 0.35, v * 0.65 * Math.sin(u * PI)]; for (let i = 0; i < 8; i++) for (const [a, b] of [[-1, 0], [0, 1]]) { const A = q(i / 8, a), B = q((i + 1) / 8, a), C = q(i / 8, b), D = q((i + 1) / 8, b); s.push(...A, ...C, ...B, ...B, ...C, ...D, ...A, ...B, ...C, ...B, ...D, ...C); } const g = LP.paint(geoFrom(s), P.magenta, { top: 0xffc9a0, jitter: 0.14 }); return LP.merge([g, LP.cyl(0.1, 0.13, 1.8, 5, 0x8a5a3c).translate(-2.05, 0, 0), LP.cyl(0.1, 0.13, 1.8, 5, 0x8a5a3c).translate(2.05, 0, 0)]); }

// ───────────────── 동물 ─────────────────
export function toucanBody() {
  const k = 0x2b3450, p = [LP.paint(new THREE.IcosahedronGeometry(0.42, 1).scale(0.85, 0.9, 1.25), k, { top: 0x4a5a80 }), LP.ico(0.31, 1, k).translate(0, 0.38, 0.38), LP.place(LP.ico(0.28, 1, 0xfff6dc), { y: 0.22, z: 0.5, sz: 0.7 })];
  p.push(LP.place(LP.cone(0.19, 0.95, 5, 0xffa52e, { top: 0xff5a3d }), { y: 0.42, z: 0.58, rx: 1.72, sx: 0.75 })); for (const s of [-1, 1]) p.push(LP.ico(0.1, 0, 0x6fd3ff).translate(s * 0.24, 0.48, 0.52), LP.ico(0.055, 0, 0x14182a).translate(s * 0.31, 0.49, 0.57));
  p.push(LP.place(LP.box(0.34, 0.07, 0.75, 0x2b3450, { up: 0xe0468f }).translate(0, 0, -0.35), { y: 0.02, z: -0.42, rx: 0.2 }));
  return LP.merge(p);
}
export const toucanWing = (s) => { const g = geoFrom([0, 0, 0.3, 0, 0, -0.35, s * 0.75, 0.05, -0.35, 0, 0, 0.3, s * 0.75, 0.05, -0.35, s * 0.6, 0.05, 0.25, s * 0.6, 0.05, 0.25, s * 0.75, 0.05, -0.35, s * 1.25, 0, -0.3, 0, -0.03, 0.3, s * 0.75, 0.02, -0.35, 0, -0.03, -0.35, 0, -0.03, 0.3, s * 0.6, 0.02, 0.25, s * 0.75, 0.02, -0.35, s * 0.6, 0.02, 0.25, s * 1.25, -0.03, -0.3, s * 0.75, 0.02, -0.35]); return LP.paint(g, 0x35406a, { jitter: 0.1 }); };
/** 나비 한쪽 날개(양면) */
export const butterflyWing = (s) => { const f = [[0, 0, 0.05], [s * 0.42, 0, 0.38], [s * 0.5, 0, 0.05], [0, 0, 0.05], [s * 0.5, 0, 0.05], [s * 0.34, 0, -0.32], [0, 0, 0.05], [s * 0.34, 0, -0.32], [0, 0, -0.15]], v = []; for (let i = 0; i < 9; i += 3) v.push(...f[i], ...f[i + 1], ...f[i + 2], ...f[i], ...f[i + 2], ...f[i + 1]); return LP.paint(geoFrom(v), 0xffffff, { jitter: 0.12 }); };
export function fish() { const p = [LP.place(LP.ico(0.4, 1, 0xff8a4d, { top: 0xffd27a }), { sx: 0.5, sz: 1.3 }), LP.place(LP.cone(0.34, 0.5, 4, 0xe0468f), { z: -0.85, rx: PI / 2, sx: 0.3 }).translate(0, 0, 0), LP.place(LP.cone(0.15, 0.35, 4, 0xe0468f), { y: 0.3, sx: 0.4 })]; for (const s of [-1, 1]) p.push(LP.ico(0.09, 0, 0x1d2a33).translate(s * 0.17, 0.08, 0.32)); return LP.merge(p); }
/** 나뭇가지에 매달린 나무늘보. 손 위치가 원점 [std] */
export function sloth() {
  const c = 0xa8906e, p = [LP.paint(LP.roughen(new THREE.IcosahedronGeometry(0.75, 1), 0.05).scale(0.9, 1.15, 0.85).translate(0, -1.7, 0), c, { top: 0xcbb48c }), LP.ico(0.52, 1, c).translate(0, -1.0, 0.45), LP.place(LP.ico(0.42, 1, 0xf7e8cc), { y: -1.0, z: 0.62, sz: 0.72 })];
  for (const s of [-1, 1]) p.push(limb([[s * 0.5, -1.4, 0.1], [s * 0.75, -0.7, 0.1], [s * 0.42, 0.05, 0]], 0.2, 0.13, c, { sides: 5 }), LP.place(LP.ico(0.13, 0, 0x6b5240), { x: s * 0.2, y: -0.96, z: 0.9, sx: 1.3, sy: 0.7, sz: 0.4, rz: -s * 0.4 }), LP.ico(0.045, 0, 0x201a1a).translate(s * 0.2, -0.95, 0.96), limb([[s * 0.35, -2.3, 0.2], [s * 0.4, -2.75, 0.45]], 0.2, 0.15, c, { sides: 5, seg: 2 }));
  p.push(LP.place(LP.ico(0.09, 0, 0x4a3436), { y: -1.06, z: 0.94, sy: 0.7 }));
  return LP.merge(p);
}

// ───────────────── 고대 신전 ─────────────────
const slimeProfile = (r, h) => [[r * 1.0, 0], [r * 1.06, h * 0.14], [r * 0.98, h * 0.42], [r * 0.76, h * 0.72], [r * 0.4, h * 0.93], [0.01, h]];
/** 돌 슬라임 석상. 얼굴 +Z. {stone[std], eyes[softglow]} */
export function slimeStatue(o = {}) {
  const { r = 2, h = 2.6, seg = 12, crown = true, seed = 1, mouth = 'smile' } = o, k = r / 2;
  const at = (a, y) => { const t = y / h, R = r * (t < 0.14 ? 1.03 : LP.lerp(1.06, 0.4, Math.pow((t - 0.14) / 0.86, 1.7))); return { x: Math.sin(a) * R, y, z: Math.cos(a) * R, ry: a }; };
  const p = [lathe(slimeProfile(r, h), seg, P.stoneDeep, { top: P.stoneTop, up: P.moss, upLimit: 0.78, jitter: 0.09, seed })], eyes = [];
  for (const s of [-1, 1]) { const e = at(s * 0.42, h * 0.52); p.push(LP.place(LP.cyl(0.4 * k, 0.4 * k, 0.24 * k, 8, P.stoneDeep).translate(0, -0.12 * k, 0).rotateX(PI / 2), e)); eyes.push(LP.place(LP.cyl(0.25 * k, 0.25 * k, 0.32 * k, 6, 0xd6ff7a).translate(0, -0.16 * k, 0).rotateX(PI / 2), e)); p.push(LP.place(LP.ico(0.2 * k, 0, 0xd98a9a), { ...at(s * 0.85, h * 0.36), sz: 0.5 })); }
  if (mouth === 'smile') for (let i = -2; i <= 2; i++) p.push(LP.place(LP.box(0.24 * k, 0.12 * k, 0.24 * k, 0x3f545c), { ...at(i * 0.11, h * (0.29 + Math.abs(i) * 0.018)), rz: 0 }));
  if (crown) { p.push(LP.cyl(0.62 * r, 0.66 * r, h * 0.1, 10, P.gold).translate(0, h * 0.76, 0)); for (let i = 0; i < 8; i++) p.push(LP.place(LP.cone(0.13 * r, h * 0.2, 4, P.gold, { top: 0xffe9a0 }), { x: Math.cos(i * TAU / 8) * r * 0.58, z: Math.sin(i * TAU / 8) * r * 0.58, y: h * 0.85 })); }
  return { stone: LP.merge(p), eyes: LP.merge(eyes) };
}
/** 슬라임 토템 기둥: 얼굴 셋이 층층이 → {stone, eyes} */
export function totem(o = {}) { const st = [], ey = []; let y = 0; [[1.15, 1.5, false], [1, 1.35, false], [0.85, 1.35, true]].forEach(([r, h, crown], i) => { const s = slimeStatue({ r, h, crown, seed: i + (o.seed ?? 0), seg: 9 }); st.push(s.stone.translate(0, y, 0)); ey.push(s.eyes.translate(0, y, 0)); y += h * 0.82; }); return { stone: LP.merge(st), eyes: LP.merge(ey) }; }
/** 이끼 낀 돌벽 조각(폭 w, 높이 h). 윗면이 들쭉날쭉 */
export function ruinWall(w = 6, h = 6, o = {}) {
  const { d = 1.6, seed = 1, broken = 0.25 } = o, R = LP.rng(seed), p = [], rows = Math.round(h / 1.25), bh = h / rows;
  for (let j = 0; j < rows; j++) { let x = -w / 2; const off = j % 2 ? 0.7 : 0; while (x < w / 2 - 0.1) { let bw = Math.min(w / 2 - x, x === -w / 2 ? 1.5 - off * 0.8 : R.range(1.5, 2.4)); if (w / 2 - x - bw < 0.6) bw = w / 2 - x; if (!(j >= rows - 2 && R() < broken * (j === rows - 1 ? 1.6 : 0.6))) p.push(LP.box(bw - 0.07, bh - 0.05, d * R.range(0.9, 1.06), R.pick([P.stone, 0x738a8a, 0x8a9f92]), { up: j >= rows - 2 ? P.moss : 0x94aa9c, jitter: 0.08, seed: seed + j * 9 + Math.round(x * 5) }).translate(x + bw / 2, j * bh, 0)); x += bw; } }
  return LP.merge(p);
}
/** 돌기둥. broken이면 부러진 모양 */
export function pillar(h = 5, broken = false, seed = 1) { const p = [LP.bevelBox(1.7, 0.5, 1.7, 0.1, P.stoneDeep, { up: P.moss }), LP.place(LP.cyl(0.55, 0.65, h - 0.5, 8, P.stone, { top: P.stoneTop, jitter: 0.1, seed }), { y: 0.5 })]; for (let i = 1; i < h - 1; i += 1.6) p.push(LP.cyl(0.7, 0.7, 0.16, 8, P.stoneDeep).translate(0, i, 0)); if (broken) p.push(LP.place(LP.rock(0.6, P.stone, { up: P.moss, seed }), { y: h - 0.4 })); else p.push(LP.bevelBox(1.7, 0.45, 1.7, 0.1, P.stoneTop, { up: P.moss }).translate(0, h, 0), LP.place(LP.ico(0.5, 1, P.gold), { y: h + 0.75, sy: 0.8 })); return LP.merge(p); }
/** 룬이 새겨진 이정표 돌 → {stone, rune[softglow]} */
export function runeStone(seed = 1) { const R = LP.rng(seed), s = LP.place(LP.paint(LP.roughen(new THREE.CylinderGeometry(0.55, 0.85, 2.6, 6, 2), 0.1, seed).translate(0, 1.1, 0), P.stoneDeep, { top: P.stoneTop, up: P.moss }), { sz: 0.6, rz: R.range(-0.1, 0.1) }); const r = [LP.place(LP.torus(0.24, 0.05, 4, 10, P.lime), { y: 1.55, z: 0.48 })]; for (let i = 0; i < 3; i++) r.push(LP.box(0.08, 0.3, 0.08, P.lime).translate((i - 1) * 0.22, 0.75 + (i % 2) * 0.12, 0.52)); return { stone: s, rune: LP.merge(r) }; }
/** 절벽을 덮는 이끼 낀 육각 기둥 */
export const cliffColumn = (r, h, seed) => LP.paint(LP.roughen(new THREE.CylinderGeometry(r * 0.9, r * 1.12, h, 6, Math.max(2, Math.round(h / 5))), r * 0.09, seed).translate(0, h / 2, 0), 0x4a6668, { top: 0x7c9a88, up: P.moss, jitter: 0.1, seed });

// ───────────────── 숲 바닥 꾸밈 ─────────────────
/** 쓰러진 통나무: 속이 비고 이끼와 버섯이 자란다 [std] */
export function fallenLog(o = {}) {
  const { len = 7, r = 0.95, seed = 1 } = o, p = [LP.place(lathe([[r, 0], [r * 1.05, len * 0.3], [r * 0.95, len * 0.7], [r * 0.9, len]], 9, P.barkDeep, { wobble: 0.12, seed }).translate(0, -len / 2, 0), { rz: PI / 2 })];
  const moss = LP.place(lathe([[r * 1.06, 0], [r * 1.12, len * 0.35], [r * 1.02, len * 0.62]], 9, P.moss, { wobble: 0.12, seed }).translate(0, -len / 2, 0), { rz: PI / 2 }); p.push(moss.scale(1, 1, 0.8).translate(0, 0.08, 0));
  for (const s of [-1, 1]) p.push(LP.place(LP.cyl(r * 0.62, r * 0.62, 0.05, 9, 0x2e2830), { x: s * len / 2, rz: PI / 2 }), LP.place(LP.torus(r * 0.8, r * 0.17, 4, 9, 0xc99560), { x: s * len / 2, ry: PI / 2 }));
  for (let i = 0; i < 4; i++) p.push(LP.place(LP.mushroom({ h: 0.45 + (i % 2) * 0.2, r: 0.3 + (i % 3) * 0.09, cap: i % 2 ? 0xff7a8a : 0xffb35c, seed: i }), { x: -len * 0.32 + i * len * 0.2, y: r * 0.92, z: i % 2 ? 0.25 : -0.2, rx: i % 2 ? 0.25 : -0.2 }));
  p.push(limb([[len * 0.2, r * 0.6, 0], [len * 0.26, r * 1.7, 0.3], [len * 0.34, r * 2.1, 0.35]], 0.26, 0.1, P.barkDeep, { sides: 5 }));
  return LP.merge(p.map((g) => g.translate(0, r * 0.82, 0)));
}
/** 작은 꽃 무더기 [foliage] */
export function flowerPatch(o = {}) {
  const { n = 7, color = P.magenta, top = P.magentaTop, center = 0xffe27a, seed = 1, rad = 0.9 } = o, R = LP.rng(seed), v = [], c = [];
  for (let i = 0; i < n; i++) { const a = R() * TAU, d = Math.sqrt(R()) * rad, x = Math.cos(a) * d, z = Math.sin(a) * d, h = R.range(0.35, 0.75), k = R.range(0.13, 0.2); c.push(LP.paint(geoFrom([x - k * 0.4, h + 0.06, z + k * 0.25, x + k * 0.4, h + 0.06, z + k * 0.25, x, h + 0.06, z - k * 0.45]), center)); v.push(x - 0.03, 0, z, x + 0.03, 0, z, x, h, z); for (let q = 0; q < 5; q++) { const b = q / 5 * TAU + a, w = 0.5; c.push(LP.paint(geoFrom([x, h, z, x + Math.cos(b + w) * k, h + 0.05, z + Math.sin(b + w) * k, x + Math.cos(b) * k * 1.7, h + 0.02, z + Math.sin(b) * k * 1.7, x, h, z, x + Math.cos(b) * k * 1.7, h + 0.02, z + Math.sin(b) * k * 1.7, x + Math.cos(b - w) * k, h + 0.05, z + Math.sin(b - w) * k]), q % 2 ? color : top, { seed: i + q })); } }
  return LP.merge([LP.paint(geoFrom(v), 0x3f9a62), ...c]);
}
/** 반쯤 묻힌 납작한 디딤돌(장식) */
export const flagstone = (r = 0.8, seed = 1, color = 0xc9cdb2) => LP.paint(LP.roughen(new THREE.CylinderGeometry(r * 0.94, r, 0.16, 7), r * 0.09, seed).scale(1, 1, 0.82).translate(0, -0.015, 0), color, { jitter: 0.08, seed });
/** 가시덩굴 관문에 덧붙이는 잎과 가시 줄기(관문 폭 w, 높이 h) */
export function brambles(w, h, seed = 1) {
  const R = LP.rng(seed), p = [];
  for (let i = 0; i < 7; i++) { const y = h * (0.08 + i * 0.13), q = (k) => [k * w * 0.6, y + R.range(-1, 1), R.range(-0.5, 0.8)]; p.push(limb([q(-1), q(-0.6), q(-0.2), q(0.2), q(0.6), q(1)], 0, 0.02, 0x7a4590, { top: 0xb060a8, sides: 5, seg: 14, seed: i, radius: (t) => 0.06 + 0.17 * Math.sin(t * PI) })); }
  for (let i = 0; i < w * 5; i++) { const x = R.range(-0.52, 0.52) * w, y = R.range(0.05, 0.95) * h, z = R.range(0.2, 0.75); p.push(i % 3 ? LP.place(LP.ico(0.34, 0, i % 2 ? 0x3f9a62 : 0x2a7d62, { top: 0x7fd07a }), { x, y, z, sy: 0.3, rx: R() * 2, ry: R() * 6 }) : LP.place(LP.cone(0.12, 0.55, 4, 0xffd9f0), { x, y, z, rx: 1.2, rz: R.range(-1, 1) })); }
  for (let i = 0; i < w * 0.7; i++) p.push(LP.place(lotus(0.55, 0xff5fa8), { x: R.range(-0.45, 0.45) * w, y: R.range(0.2, 0.9) * h, z: 0.8, rx: 1.2 }));
  return LP.merge(p);
}
/** 양산 버섯: 청록빛 키다리 → {wood(줄기) , leaves(갓, foliage)} */
export function parasol(o = {}) {
  const { h = 4, r = 1.7, color = 0x2f8fa8, top = 0x9fe8dc, seed = 1 } = o, R = LP.rng(seed), bend = R.range(-0.5, 0.5);
  const cap = [lathe([[r * 0.96, -r * 0.12], [r, 0], [r * 0.8, r * 0.34], [r * 0.42, r * 0.62], [0.01, r * 0.78]], 11, color, { top, wobble: 0.08, seed }), lathe([[0.14, r * 0.12], [r * 0.96, -r * 0.12]], 11, 0xe8c8dc, { top: 0xfff0f4, wobble: 0.08, seed })];
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + R(), k = R.range(0.35, 0.8); cap.push(LP.place(LP.ico(r * R.range(0.07, 0.13), 0, 0xf4fff8), { x: Math.cos(a) * r * k, z: Math.sin(a) * r * k, y: r * (0.72 - k * k * 0.62), sy: 0.45 })); }
  return { wood: LP.merge([limb([[0, -0.3, 0], [bend, h * 0.5, 0], [bend * 0.4, h + r * 0.1, 0]], 0.3, 0.17, 0xe6dccb, { sides: 6, seg: 5, top: 0xffffff }), lathe([[0.2, h * 0.7], [0.52, h * 0.62]], 8, 0xf4e6e0).translate(bend * 0.8, 0, 0)]), leaves: LP.merge(cap).translate(bend * 0.4, h, 0) };
}
