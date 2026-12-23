// 주인공(과 이웃) 슬라임. 얼굴이 그려진 반투명 속몸 + 그것을 감싸는 투명한 젤리 껍질, 두 겹이다. 속성 왕관·꾸미기는 앵커에 얹는다.
// 구조: group(발바닥, 외부가 위치/방향 제어) → rig(홉·기울기·회전) → body(스쿼시) / 앵커들(살짝만 눌림)
import * as THREE from 'three';
import * as LP from '../gfx/lowpoly.js';
import { patch } from '../gfx/materials.js';
import { BODY, CORE, CORE_Y, TOP, bodyRadius, buildItem, itemMeshes, warmupItems, Trail } from './cosmetics.js';

const { clamp, lerp, smooth, place: P } = LP;
const TAU = Math.PI * 2,
  damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

// ───────────────── 색 ─────────────────
// kind: 셰이더의 몸 질감. c: [위, 가운데, 아래, 속심]. thick: 더 짙은 정도(옅은 색이 밝은 바닥에 묻히지 않게)
const KIND = { jelly: 0, rainbow: 1, galaxy: 2, gold: 3, fire: 4, water: 5, ice: 6 };
const PALETTE = {
  mint: { c: [0xc8ffe8, 0x57e8c2, 0x14a4a0, 0xf2ffe0], blush: 0xff8fa8 },
  sky: { c: [0xc8efff, 0x5bb9fb, 0x2a6fd6, 0xffffff], blush: 0xff94b8 },
  lemon: { c: [0xffffc8, 0xfff04e, 0xccc424, 0xffffff], blush: 0xff8a70, thick: 0.13 },
  peach: { c: [0xffe6cc, 0xffa07a, 0xf0573f, 0xfff4e0], blush: 0xff5f6e, thick: 0.1 },
  pink: { c: [0xffdcea, 0xff8fbb, 0xd94a8c, 0xffffff], blush: 0xff4f80 },
  lime: { c: [0xebffae, 0x9bdc4c, 0x3c9034, 0xffffdc], blush: 0xff9a80, thick: 0.06 },
  grape: { c: [0xe9d6ff, 0xa57bf0, 0x6440c0, 0xffe4ff], blush: 0xff80b8 },
  cherry: { c: [0xffc0a8, 0xf4505c, 0xa81c40, 0xffe0c0], blush: 0xffa0a0 },
  milk: { c: [0xffffff, 0xf2f3fd, 0xa3b1e0, 0xffffff], blush: 0xffa6b8, thick: 0.3 },
  choco: { c: [0xe2b088, 0xa5694a, 0x5c3226, 0xffd9b0], blush: 0xff8f80, thick: 0.1 },
  night: { c: [0x9fb0ff, 0x4c5cc8, 0x232a78, 0xffe48a], blush: 0xff8fc0 },
  rainbow: { c: [0xffffff, 0xffffff, 0xffffff, 0xffffff], kind: 'rainbow', blush: 0xff6f9a },
  galaxy: { c: [0x9a6bff, 0x45309c, 0x1a1450, 0xff9fe0], kind: 'galaxy', blush: 0xff86c8 },
  gold: { c: [0xfff2a0, 0xfabd2c, 0xd4851c, 0xffffff], kind: 'gold', blush: 0xff7f5a },
};
/** 이웃 슬라임용 별칭 */
const ALIAS = {
  green: 'mint',
  blue: 'sky',
  yellow: 'lemon',
  orange: 'peach',
  purple: 'grape',
  violet: 'grape',
  red: 'cherry',
  white: 'milk',
  brown: 'choco',
  navy: 'night',
  black: 'night',
};
const ELEMENT = {
  fire: { c: [0xffd850, 0xff8128, 0xe63e1c, 0xfff08a], kind: 'fire', blush: 0xff5268, facet: 0.6 },
  water: { c: [0xc6f7ff, 0x3fb2ff, 0x1a58d8, 0xe8ffff], kind: 'water', blush: 0xff9fc8, facet: 0.35 },
  ice: { c: [0xffffff, 0x9fe6ff, 0x5aa8f6, 0xffffff], kind: 'ice', blush: 0xff9fc0, facet: 1 },
};
/** 색 키 | 별칭 | hex 숫자/문자열 | CSS 이름 → 스타일. 모르는 값은 민트 */
function resolveStyle(color) {
  if (PALETTE[color]) return PALETTE[color];
  if (ALIAS[color]) return PALETTE[ALIAS[color]];
  const ok =
    typeof color === 'number' ||
    color?.isColor ||
    (typeof color === 'string' && (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(color) || color.toLowerCase() in THREE.Color.NAMES));
  if (!ok) return PALETTE.mint;
  const c = new THREE.Color(color),
    h = c.getHSL({}); // 한 색에서 위/아래 색을 파생
  const at = (dl, ds = 0, dh = 0) => new THREE.Color().setHSL((h.h + dh + 1) % 1, clamp(h.s + ds), clamp(h.l + dl, 0.12, 0.96));
  return { c: [at(0.24, 0.05, -0.02), at(0.02), at(-0.2, 0, 0.03), at(0.35)], blush: 0xff8fa8 };
}

// ───────────────── 몸 지오메트리 (공유) ─────────────────
const TAIL = new THREE.Vector3(0, -0.45, -0.89).normalize();
/** 단위 구의 방향 → 몸 표면 */
function surface(d, out) {
  const y = BODY.cy + d.y * (d.y > 0 ? BODY.up : BODY.down),
    c = Math.hypot(d.x, d.z) || 1e-6,
    r = bodyRadius(y);
  out.set((d.x / c) * r, y, (d.z / c) * r);
  const t = smooth(0.86, 1, d.dot(TAIL));
  out.y += t * 0.05;
  out.z -= t * 0.085; // 엉덩이의 봉긋한 꼬리
  return out;
}
/** 뒤로 살짝 말린 물방울 꼭지의 삼각형 정점들 */
function curlVertices() {
  const P0 = [
      [0.25, -0.05, 0],
      [0.135, 0.02, -0.005],
      [0.085, 0.085, -0.03],
      [0.07, 0.145, -0.07],
      [0.042, 0.19, -0.115],
      [0, 0.21, -0.145],
    ],
    seg = 8,
    rows = P0.length - 1,
    out = []; // [반지름, 높이, 뒤로 휨]
  const at = (i, j) => {
    const [r, y, z] = P0[j],
      a = (i / seg) * TAU;
    return { x: Math.sin(a) * r, y: TOP + y, z: Math.cos(a) * r + z, n: [Math.sin(a) * 0.85, 0.5, Math.cos(a) * 0.85] };
  };
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < seg; i++) out.push(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j), at(i + 1, j + 1), at(i, j + 1));
  return out;
}
function bodyGeometry(detail, rough = 0) {
  const src = new THREE.IcosahedronGeometry(1, detail).attributes.position,
    n = src.count;
  const R = LP.rng(17);
  let pos = new Float32Array(n * 3),
    nor = new Float32Array(n * 3),
    tip = new Float32Array(n * 3),
    facet = new Float32Array(n);
  const d = new THREE.Vector3(),
    e = new THREE.Vector3(),
    o = new THREE.Vector3(),
    a = new THREE.Vector3(),
    b = new THREE.Vector3(),
    u = new THREE.Vector3(),
    w = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    d.fromBufferAttribute(src, i).normalize();
    if (rough)
      d.set(
        d.x + LP.noise2(d.x * 9 + 3, d.z * 9 + d.y * 5, 4) * rough,
        d.y + LP.noise2(d.y * 9, d.x * 7 - d.z * 6, 5) * rough,
        d.z + LP.noise2(d.z * 9 + 7, d.y * 8 + d.x * 5, 6) * rough,
      ).normalize();
    surface(d, o).toArray(pos, i * 3);
    // 표면을 미분해 매끈한 노멀을 얻는다 (면 노멀은 셰이더에서 따로 만들어 섞는다)
    u.set(Math.abs(d.y) < 0.9 ? 0 : 1, Math.abs(d.y) < 0.9 ? 1 : 0, 0)
      .cross(d)
      .normalize();
    w.crossVectors(d, u);
    surface(e.copy(d).addScaledVector(u, 0.02).normalize(), a).sub(surface(e.copy(d).addScaledVector(u, -0.02).normalize(), b));
    const ax = a.x,
      ay = a.y,
      az = a.z;
    surface(e.copy(d).addScaledVector(w, 0.02).normalize(), a).sub(surface(e.copy(d).addScaledVector(w, -0.02).normalize(), b));
    e.set(ax, ay, az).cross(a).normalize();
    if (e.dot(d) < 0) e.negate();
    e.toArray(nor, i * 3);
  }
  // 정수리의 물방울 꼭지: 접힌 자리(모자 착용)에서 aTip만큼 솟아난다
  const curl = curlVertices(),
    N = n + curl.length;
  const grow = (a, k) => {
    const b = new Float32Array(N * k);
    b.set(a);
    return b;
  };
  [pos, nor, tip, facet] = [grow(pos, 3), grow(nor, 3), grow(tip, 3), grow(facet, 1)];
  curl.forEach((q, i) => {
    const j = (n + i) * 3;
    pos.set([q.x * 0.3, TOP - 0.06, q.z * 0.3], j);
    tip.set([q.x * 0.7, q.y - TOP + 0.06, q.z - q.z * 0.3], j);
    nor.set(q.n, j);
  });
  for (let i = 0; i < N; i += 3) facet[i] = facet[i + 1] = facet[i + 2] = R();
  const g = new THREE.BufferGeometry();
  for (const [k, v, s] of [
    ['position', pos, 3],
    ['normal', nor, 3],
    ['aTip', tip, 3],
    ['aFacet', facet, 1],
  ])
    g.setAttribute(k, new THREE.BufferAttribute(v, s));
  return g;
}
const _geo = {};
const bodyGeo = (ice) => (_geo[ice ? 'ice' : 'jelly'] ??= ice ? bodyGeometry(2, 0.13) : bodyGeometry(3));

// ───────────────── 몸 셰이더 ─────────────────
const VERT_PARS = /* glsl */ `
attribute vec3 aTip; attribute float aFacet; varying vec3 vLP; varying vec3 vLCam; varying float vFacet;
uniform float uTip, uRipple; uniform vec2 uLean;`;
const VERT_MAIN = /* glsl */ `
  transformed = position + aTip * uTip; vLP = transformed; vFacet = aFacet;
  vLCam = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz;
  { float h = clamp(transformed.y, 0., 1.2);
    transformed += normal * sin(transformed.y * 10. - uTime * 11. + position.x * 4.) * uRipple * smoothstep(0., .3, h);
    transformed.xz += uLean * h * h; }`;
const FRAG_PARS = /* glsl */ `
varying vec3 vLP; varying vec3 vLCam; varying float vFacet;
uniform vec3 uColA[4]; uniform vec3 uColB[4]; uniform vec3 uKind; /* (이전, 지금, 전환 0..1) */ uniform float uFacetMix, uSeed, uMark, uThick;
uniform vec4 uEye; /* 종류, 왼눈 뜸, 오른눈 뜸, 볼터치 */ uniform vec2 uLook, uMouth; uniform vec3 uBlush;
vec3 gAlb, gEmi; float gAlpha, gGloss;
float h31(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
vec3 hueCol(float h) { return .60 + .40 * cos(6.2831 * (h + vec3(0., .67, .33))); }
/* 눈동자에서 몸속으로 들어간 광선이 작은 공들(속심, 기포)과 스치는 정도 → 불투명한 몸에 깊이를 준다 */
float nearRay(vec3 o, vec3 d, vec3 c) { vec3 q = c - o; float k = max(dot(q, d), 0.); return length(q - d * k); }
void bodyStyle(float kind, vec3 C[4], vec3 P, vec3 N, float ndv, vec3 D, out vec3 alb, out vec3 emi, out float alpha, out float gloss) {
  float t = clamp(P.y / ${TOP.toFixed(2)}, 0., 1.15), T = uTime + uSeed;
  alb = mix(C[2], C[1], smoothstep(-.05, .5, t)); alb = mix(alb, C[0], smoothstep(.5, 1.08, t) * .85);
  emi = vec3(0.); alpha = 1.; gloss = 1.; float bub = .26, coreK = .13, coreR = .36;
  if (kind == 1.) { alb = hueCol(t * .62 + sin(P.x * 3. + T * .7) * .06 + sin(P.z * 3.4 - T * .5) * .06 - T * .05); alb = mix(alb, vec3(1.), .08 + .2 * smoothstep(.75, 1.05, t)); }
  else if (kind == 2.) {
    vec3 q = P + D * .22; float n = sin(q.x * 6. + sin(q.y * 5. + T * .3) * 1.6) * sin(q.y * 7. - q.z * 4. + T * .2);
    alb = mix(alb, vec3(.95, .28, .75), smoothstep(.15, .95, n) * .55); alb = mix(alb, vec3(.12, .5, .95), smoothstep(.2, .95, -n) * .45);
    for (int i = 0; i < 2; i++) { vec3 g = (P + D * (.05 + .2 * float(i))) * (11. + 5. * float(i)), c = floor(g); float r = h31(c); emi += vec3(1., .95, .85) * step(.86, r) * smoothstep(.34, .05, length(fract(g) - .5)) * (.55 + .45 * sin(T * 2.5 + r * 90.)); }
    bub = .12; coreK = .25; }
  else if (kind == 3.) {
    float r = reflect(D, N).y; alb = mix(C[2], C[1], smoothstep(-.55, .1, r)); alb = mix(alb, C[0], smoothstep(.12, .3, r) * .9); alb = mix(alb, C[1], smoothstep(.55, .7, r) * .6);
    bub = 0.; coreK = 0.; gloss = 1.5; emi = vec3(1., .9, .55) * smoothstep(.975, 1., sin(P.y * 7. + P.x * 5. - T * 2.2)) * .22; }
  else if (kind == 4.) {
    float a = atan(P.x, P.z), f = sin(a * 3. + sin(P.y * 8. - T * 6.) * .9) * .5 + .5; f *= sin(P.y * 11. - T * 7.5 + a * 2.) * .5 + .5;
    alb = mix(alb, C[0], smoothstep(.35, .9, f) * .6); emi = C[0] * smoothstep(.4, .95, f) * .12 + alb * .16; coreK = .5 + .12 * sin(T * 13.) + .08 * sin(T * 21.); coreR = .42; bub = .2; }
  else if (kind == 5.) {
    vec3 q = P + D * .3; float w = abs(sin(q.x * 6. + sin(q.y * 5. + T * 1.6) * 1.4) + sin(q.z * 7. - q.y * 4. + T * 1.3)); emi = vec3(.75, .97, 1.) * smoothstep(.22, .0, w) * .28;
    alb = mix(alb, C[0], pow(1. - ndv, 2.) * .5); alpha = mix(.86, 1., pow(1. - ndv, 1.5)); bub = .5; gloss = 1.25; coreK = .06; }
  else if (kind == 6.) {
    alb *= .87 + .34 * vFacet; alb = mix(alb, vec3(.96, 1., 1.), smoothstep(.3, .85, N.y + vFacet * .35 - .1) * .8);
    vec3 q = P + D * .18; float c = abs(sin(q.x * 7. + q.y * 5. + sin(q.z * 6.) * 1.3)); c = min(c, abs(sin(q.y * 8. - q.z * 6. + sin(q.x * 5.) * 1.5))); emi = vec3(.85, .97, 1.) * smoothstep(.07, .0, c) * .3;
    bub = .12; coreK = .22; gloss = 1.6; alpha = mix(.96, 1., pow(1. - ndv, 1.5)); }
  else alb *= .94 + .12 * vFacet;
  /* 반투명: 가운데는 뒤가 비치고 가장자리와 바닥은 짙다 */
  { float thin = kind == 1. ? .74 : kind == 2. ? .86 : kind == 3. ? .93 : kind == 4. ? .80 : kind == 5. ? .58 : kind == 6. ? .76 : .67; thin = min(.95, thin + uThick);
    alpha = mix(thin, 1., clamp(pow(1. - ndv, 1.6) * .8 + smoothstep(.45, 0., t) * .35, 0., 1.)); }
  if (kind != 3.) alb = mix(alb, C[0], pow(1. - ndv, 2.5) * .35);
  float core = nearRay(P, D, vec3(0., .38, 0.)); emi += mix(C[0], C[3], .5) * smoothstep(coreR, 0., core) * coreK;
  float calm = P.z > 0. ? .12 + .88 * smoothstep(.32, .5, length(vec2(atan(P.x, P.z) * .55, (P.y - .44) * 1.2))) : 1.; // 얼굴과 겹치면 흐리게
  for (int i = 0; i < 5; i++) { // 떠오르는 기포
    float fi = float(i), sp = fract(T * (.05 + .025 * fract(fi * .37)) + fi * .31), a = fi * 2.4 + uSeed; float r = (.036 + .034 * fract(fi * .57)) * smoothstep(0., .15, sp) * smoothstep(1., .8, sp);
    float d = nearRay(P, D, vec3(cos(a) * .3, .10 + sp * .62, sin(a) * .3)); float ring = smoothstep(r * 1.08, r * .92, d); emi += C[3] * ring * (.35 + .65 * smoothstep(r * .45, r * .95, d)) * bub * calm; }
}
/* ── 얼굴: 몸 앞면의 (둘레 거리, 높이) 평면에 그린다 ── */
float elli(vec2 p, vec2 r) { float a = length(p / r), b = length(p / (r * r)); return a * (a - 1.) / max(b, 1e-3); }
float seg(vec2 p, vec2 a, vec2 b) { vec2 q = p - a, e = b - a; return length(q - e * clamp(dot(q, e) / dot(e, e), 0., 1.)); }
float arcU(vec2 p, float r, float w) { p.x = abs(p.x); vec2 e = vec2(sin(w), cos(w)) * r; return (atan(p.x, p.y) < w) ? abs(length(p) - r) : length(p - e); } // 위로 볼록한 호
float heartD(vec2 p) { p.x = abs(p.x); p.y += .55; if (p.y + p.x > 1.) return length(p - vec2(.25, .75)) - .3536; vec2 q = p - vec2(0., 1.), s = p - .5 * max(p.x + p.y, 0.); return sqrt(min(dot(q, q), dot(s, s))) * sign(p.x - p.y); }
float starD(vec2 p) { float a = atan(p.x, p.y), k = 6.2831853 / 5.; a = abs(mod(a + k * .5, k) - k * .5); vec2 q = length(p) * vec2(sin(a), cos(a)); return dot(q - vec2(.0, 1.), normalize(vec2(.595, .294))); }
void over(inout vec4 dst, vec3 c, float a) { dst = vec4(mix(dst.rgb, c, a), max(dst.a, a)); }
#define COV(d) (1. - smoothstep(-w * .7, w * .7, d))
void drawEye(inout vec4 F, vec2 p, float open, float side, float w, vec3 iris) {
  float k = uEye.x, big = 1. + .14 * smoothstep(.008, .03, w); vec3 ink = vec3(.018, .010, .045);
  if (k == 1.) { over(F, ink, COV(arcU(p + vec2(0., .052), .088, 1.12) - .021 * big)); return; }                                   // ^^
  if (k == 2.) { vec2 q = vec2(p.x * -side, p.y); over(F, ink, COV(min(seg(q, vec2(-.06, .066), vec2(.05, 0.)), seg(q, vec2(-.06, -.066), vec2(.05, 0.))) - .021 * big)); return; } // ><
  if (k == 5.) { over(F, ink, COV(arcU(vec2(p.x, -p.y + .03), .082, .95) - .016 * big)); return; }                                 // 잠
  if (open < .16) { over(F, ink, COV(arcU(vec2(p.x, p.y * (k == 0. ? -1. : 1.) + .045), .088, 1.0) - .017 * big)); return; }                    // 깜빡/윙크
  if (k == 6.) { float h = heartD(p / .175) * .175; over(F, vec3(.9, .06, .2), COV(h)); over(F, vec3(1.), COV(elli(p - vec2(-.038, .036), vec2(.022, .017)))); return; }
  vec2 r = vec2(.088, .118) * big; if (k == 3.) r *= vec2(1.12, 1.1); r.y *= max(open, .10);
  float d = elli(p, r); if (k == 4.) d = max(d, p.y - .052 - p.x * side * .55);
  float m = COV(d); vec3 c = mix(ink, iris, smoothstep(.02, -.10, p.y / max(open, .3)) * .75); c = mix(c, iris * 1.7 + .06, COV(elli(p - vec2(0., -.078 * open), vec2(.052, .026 * open))) * .55);
  if (k == 7.) c = mix(c, vec3(1., .80, .16), COV(starD((p - vec2(0., -.004)) / .072) * .072));
  else { float hs = k == 3. ? .82 : 1.; c = mix(c, vec3(1.), COV(elli(p - vec2(-.028, .046 * open), vec2(.037, .041) * hs * vec2(1., max(open, .2))))); c = mix(c, vec3(1.), COV(length(p - vec2(.034, -.036 * open)) - .017 * hs * open)); }
  over(F, c, m); if (k == 4.) over(F, ink, COV(seg(p, vec2(-.092 * side, .025), vec2(.085 * side, .118)) - .018));
}
void drawMouth(inout vec4 F, vec2 p, float w) {
  float k = uMouth.x, s = uMouth.y; vec3 ink = vec3(.05, .012, .05);
  if (k == 1. || k == 4.) { // 활짝 / 씩씩하게 이를 드러낸 입
    vec2 r = vec2(.085, .098) * s; float d = max(elli(p - vec2(0., .035), r), p.y - .032); over(F, vec3(.20, .015, .06), COV(d));
    if (k == 1.) over(F, vec3(.95, .20, .26), COV(max(d + .006, elli(p - vec2(0., .035 - r.y), r * vec2(.72, .5))))); else over(F, vec3(1.), COV(max(d + .006, .012 - p.y))); }
  else if (k == 2.) over(F, ink, COV((abs(p.y - sin(p.x * 62.) * .013) - .013) * .8 + max(0., abs(p.x) - .066)));
  else if (k == 3.) { float d = elli(p - vec2(0., -.004), vec2(.036, .044) * s); over(F, vec3(.20, .015, .06), COV(d)); over(F, vec3(.95, .20, .26), COV(max(d + .005, elli(p - vec2(0., -.036 * s), vec2(.03, .022) * s)))); }
  else if (k == 5.) { p.x = abs(p.x); over(F, ink, COV(arcU(vec2(p.x - .036, -p.y + .016), .036, 1.5) - .012)); }
  else over(F, ink, COV(arcU(vec2(p.x, -p.y + .04), .062, .82) - .0135));
}
vec4 face(vec3 P, vec3 iris) {
  vec2 q = vec2(atan(P.x, P.z) * ${BODY.r.toFixed(2)}, P.y); float w = clamp(max(length(vec2(dFdx(vLP.x), dFdy(vLP.x))), length(vec2(dFdx(vLP.y), dFdy(vLP.y)))), .0008, .05);
  vec4 F = vec4(0.); if (P.z < 0.) return F; q -= uLook * vec2(1., .8);
  if (abs(q.x) < .36 && q.y > .28 && q.y < .68) { drawEye(F, q - vec2(-.215, .47), uEye.y, -1., w, iris); drawEye(F, q - vec2(.215, .47), uEye.z, 1., w, iris); }
  if (abs(q.x) < .14) drawMouth(F, q - vec2(0., .355), w);
  return F;
}
float blushMask(vec3 P) { vec2 q = vec2(abs(atan(P.x, P.z) * ${BODY.r.toFixed(2)} - uLook.x), P.y - uLook.y * .8); return P.z < 0. ? 0. : smoothstep(1.15, .45, length((q - vec2(.375, .355)) / vec2(.088, .055))) * uEye.w; }
/* 뒤통수의 별 무늬: 플레이 카메라에서 보이는 주인공 표식 */
float markMask(vec3 P) { vec2 q = vec2(atan(P.x, -P.z) * ${BODY.r.toFixed(2)}, P.y - .575); float w = .012; return P.z > 0. ? 0. : (1. - smoothstep(-w, w, starD(q / .19) * .19)) * uMark; }`;
/** 라이팅 직전: 알베도/발광을 정하고 면 노멀을 섞는다 */
const FRAG_ALBEDO = /* glsl */ `{
  vec3 nFlat = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); normal = normalize(mix(normal, nFlat, uFacetMix));
  vec3 vWd = normalize(cameraPosition - vWPos), nWd = inverseTransformDirection(normal, viewMatrix); float ndv = clamp(dot(nWd, vWd), 0., 1.);
  vec3 D = normalize(normalize(vLP - vLCam) - nWd * .35 * ndv);
  float line = uKind.z * 1.5 - .15, d = vLP.y + sin(vLP.x * 14. + vLP.z * 9.) * .05 - line, wipe = uKind.z >= 1. ? 1. : smoothstep(.02, -.02, d);
  if (wipe < 1.) bodyStyle(uKind.x, uColA, vLP, nWd, ndv, D, gAlb, gEmi, gAlpha, gGloss);
  if (wipe > 0.) bodyStyle(uKind.y, uColB, vLP, nWd, ndv, D, gAlb, gEmi, gAlpha, gGloss);
  if (uKind.z < 1.) gEmi += mix(uColB[0], vec3(1.), .5) * smoothstep(.13, 0., abs(d)) * .9;
  gAlb = mix(gAlb, uBlush, blushMask(vLP) * .9); { float mk = markMask(vLP); gAlb = mix(gAlb, vec3(1., .93, .58), mk * .62); gEmi += vec3(.16, .13, .05) * mk; }
  gAlpha = max(gAlpha, max(blushMask(vLP) * .9, markMask(vLP) * .95)); diffuseColor = vec4(gAlb, gAlpha); gGloss *= .4; /* 또렷한 반짝임은 바깥 껍질이 맡는다 */ }`;
/** 라이팅 뒤: 투과광, 만화 같은 하이라이트, 얼굴을 얹고 블룸이 번지지 않게 상한을 둔다 */
const FRAG_FINAL = /* glsl */ `{
  vec3 nJ = inverseTransformDirection(normal, viewMatrix), vJ = normalize(cameraPosition - vWPos); float nv = clamp(dot(nJ, vJ), 0., 1.);
  float back = clamp(dot(nJ, -uSunDir) * .6 + .4, 0., 1.); outgoingLight += gAlb * (.17 + .24 * back * smoothstep(.75, .0, vLP.y));
  outgoingLight += gEmi;
  vec3 up = normalize((vec4(-.42, .80, .62, 0.) * viewMatrix).xyz), hv = normalize(vJ + up * 1.15); vec3 nS = normalize(mix(inverseTransformDirection(normalize(vNormal), viewMatrix), nJ, .22)); float sp = dot(nS, hv); gGloss *= (1. - .7 * smoothstep(.95, 1., vLP.y)) * (1. - smoothstep(-.28, -.42, vLP.z) * smoothstep(.62, .48, vLP.y)); // 꼭지와 엉덩이에는 번쩍임을 줄인다
  outgoingLight = mix(outgoingLight, vec3(1.), clamp((smoothstep(.978, .984, sp) * .80 + smoothstep(.82, .985, sp) * .14) * min(gGloss, 1.15), 0., 1.));
  vec3 h2 = normalize(vJ + normalize((vec4(.75, .35, .6, 0.) * viewMatrix).xyz)); outgoingLight = mix(outgoingLight, vec3(1.), smoothstep(.9935, .996, dot(nS, h2)) * .45 * min(gGloss, 1.2) * smoothstep(-.25, .05, vLP.z));
  outgoingLight += uRimColor * gAlb * pow(1. - nv, 4.) * .5;
  float lum = dot(outgoingLight, vec3(.2126, .7152, .0722)); outgoingLight = max(mix(vec3(lum), outgoingLight, 1.16), 0.);
  outgoingLight /= max(1., max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)));
  /* 젤리의 짙은 가장자리: 밝은 바닥에서는 이 선이, 어두운 바닥에서는 바깥 껍질의 흰 선이 윤곽을 잡는다 */
  { float nS2 = clamp(dot(inverseTransformDirection(normalize(vNormal), viewMatrix), vJ), 0., 1.), ln = smoothstep(.50, .16, nS2);
    vec3 deep = uKind.y == 1. ? hueCol(vLP.y * .62 - (uTime + uSeed) * .05 + .04) * .55 : uColB[2] * mix(.62, .8, step(.5, uColB[2].b)); outgoingLight = mix(outgoingLight, deep, ln * .72); }
  vec4 F = face(vLP, mix(uColB[2], uColB[1], .35)); outgoingLight = mix(outgoingLight, F.rgb, F.a); diffuseColor.a = max(diffuseColor.a, F.a); }`;

/**
 * 바깥 껍질: 비눗방울처럼 맑은 막. 정면은 거의 투명, 가장자리로 갈수록 몸 색 + 옅은 무지갯빛.
 * 뒷면(gl_FrontFacing=false)은 아래쪽에 고인 빛을 그려 두께감을 준다.
 */
const SHELL_FINAL = /* glsl */ `{
  vec3 nW = inverseTransformDirection(normal, viewMatrix), v = normalize(cameraPosition - vWPos); float nv = clamp(abs(dot(nW, v)), 0., 1.), f = 1. - nv;
  vec3 light = mix(uColA[0], uColB[0], uKind.z), mid = mix(uColA[1], uColB[1], uKind.z); if (uKind.y == 1.) { light = hueCol(vLP.y * .6 + uTime * .05); mid = light; }
  float bright = clamp(dot(outgoingLight, vec3(.333)) * 1.25 + .25, .35, 1.);
  if (!gl_FrontFacing) {
    float pool = smoothstep(.62, .02, vLP.y); outgoingLight = mix(mid, vec3(1.), .45) * bright; diffuseColor.a = pool * (.12 + .30 * f) + pow(f, 4.) * .12;
  } else {
    vec3 iri = .5 + .5 * cos(6.2831 * (f * 1.15 + nW.y * .35 + uSeed * .1 + vec3(0., .33, .67)));
    float rim = pow(f, 3.2), edge = smoothstep(.74, .97, f);
    vec3 c = mix(mid * 1.12, light, .55 + .3 * edge); c = mix(c, vec3(1.), .5 * edge); c = mix(c, iri, .26 * smoothstep(.2, .65, f) * (1. - edge)); c = min(c * mix(1.08, bright, .55), vec3(1.));
    float a = .035 + rim * .42 + edge * .42;
    vec3 up = normalize((vec4(-.42, .80, .62, 0.) * viewMatrix).xyz), h1 = normalize(v + up * 1.15), h2 = normalize(v + normalize((vec4(.75, .35, .6, 0.) * viewMatrix).xyz)), h3 = normalize(v + normalize((vec4(.55, -.75, .5, 0.) * viewMatrix).xyz));
    vec3 nS = normalize(mix(inverseTransformDirection(normalize(vNormal), viewMatrix), nW, uKind.y == 6. ? .6 : .12)); float tame = 1. - .75 * smoothstep(.92, 1., vLP.y);
    float s = smoothstep(.976, .982, dot(nS, h1)) * .95 + smoothstep(.86, .985, dot(nS, h1)) * .20 + smoothstep(.9935, .996, dot(nS, h2)) * .7; s = clamp(s, 0., 1.) * tame;
    float glow = smoothstep(.90, .99, dot(nS, h3)) * .22; /* 아래쪽 반사광 */
    outgoingLight = mix(c, vec3(1.), clamp(s + glow * .6, 0., 1.)); diffuseColor.a = clamp(max(a + glow, s * .96), 0., .97);
  } }`;
const shellMaterial = (uniforms, twoSided) => {
  const m = new THREE.MeshLambertMaterial({
    transparent: true,
    depthWrite: false,
    side: twoSided ? THREE.DoubleSide : THREE.FrontSide,
  });
  m.forceSinglePass = false;
  m.userData.uniforms = uniforms;
  return patch(m, {
    rim: 0,
    key: 'slimeShell' + (twoSided ? 2 : 1),
    fragment: SHELL_FINAL,
    onShader: (sh) => {
      sh.vertexShader = sh.vertexShader
        .replace('void main() {', VERT_PARS + '\nvoid main() {')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VERT_MAIN);
      sh.fragmentShader = sh.fragmentShader
        .replace('void main() {', FRAG_PARS + '\nvoid main() {')
        .replace(
          '#include <lights_lambert_fragment>',
          '{ vec3 nFlat = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); if (dot(nFlat, normal) < 0.) nFlat = -nFlat; normal = normalize(mix(normal, nFlat, uFacetMix * .55)); }\n#include <lights_lambert_fragment>',
        );
    },
  });
};
/**
 * 빛을 먹는 층: 몸 뒤의 배경을 젤리 색으로 물들인다(곱하기 혼합).
 * 이게 없으면 눈밭처럼 밝은 바닥이 속까지 비쳐 색이 하얗게 바랜다. 주인공에게만 쓴다.
 */
const ABSORB = /* glsl */ `{
  vec3 c = mix(uColA[1], uColB[1], uKind.z);
  if (uKind.y == 1.) c = hueCol(vLP.y * .62 - (uTime + uSeed) * .05);
  c /= max(c.r, max(c.g, max(c.b, .05)));
  outgoingLight = mix(vec3(1.), c, .82) * .72;
}`;
const absorbMaterial = (uniforms) => {
  const m = new THREE.MeshLambertMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.ZeroFactor,
    blendDst: THREE.SrcColorFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
  });
  m.userData.uniforms = uniforms;
  return patch(m, {
    rim: 0,
    key: 'slimeAbsorb',
    fragment: ABSORB,
    fog: ' ',
    onShader: (sh) => {
      sh.vertexShader = sh.vertexShader
        .replace('void main() {', VERT_PARS + '\nvoid main() {')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VERT_MAIN);
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', FRAG_PARS + '\nvoid main() {');
    },
  });
};

const bodyMaterial = (uniforms) => {
  const m = new THREE.MeshLambertMaterial({ transparent: true });
  m.userData.uniforms = uniforms;
  return patch(m, {
    rim: 0.8,
    key: 'slimeCore',
    fragment: FRAG_FINAL,
    onShader: (sh) => {
      sh.vertexShader = sh.vertexShader
        .replace('void main() {', VERT_PARS + '\nvoid main() {')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VERT_MAIN);
      sh.fragmentShader = sh.fragmentShader
        .replace('void main() {', FRAG_PARS + '\nvoid main() {')
        .replace('#include <lights_lambert_fragment>', FRAG_ALBEDO + '\n#include <lights_lambert_fragment>');
    },
  });
};

// ───────────────── 속성 왕관 / 정령 (공유 지오메트리·재질) ─────────────────
/** 불꽃 한 갈래. aLick = (높이비, 위상) 로 셰이더가 일렁이게 한다 */
function flameTongue(h, r, colors, phase, seg = 6) {
  const g = new THREE.CylinderGeometry(1, 1, h, seg, 5).translate(0, h / 2, 0),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / h,
      k = r * (t < 0.3 ? 0.62 + t * 1.27 : Math.max(0, 1 - t) ** 0.8 * 1.33) + 0.002;
    p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
  }
  const out = LP.paint(g, 0xffffff, { jitter: 0.05, seed: (phase * 7) | 0 }),
    q = out.attributes.position,
    c = out.attributes.color,
    a = new Float32Array(q.count * 2),
    cols = colors.map((x) => new THREE.Color(x)),
    m = new THREE.Color();
  for (let i = 0; i < q.count; i += 3) {
    const t = (q.getY(i) + q.getY(i + 1) + q.getY(i + 2)) / 3 / h,
      s = clamp(t * 1.1) * (cols.length - 1),
      j = Math.min(cols.length - 2, Math.floor(s));
    m.lerpColors(cols[j], cols[j + 1], s - j);
    for (let k = i; k < i + 3; k++) c.setXYZ(k, c.getX(k) * m.r, c.getY(k) * m.g, c.getZ(k) * m.b);
  }
  for (let i = 0; i < q.count; i++) {
    a[i * 2] = q.getY(i) / h;
    a[i * 2 + 1] = phase;
  }
  out.setAttribute('aLick', new THREE.BufferAttribute(a, 2));
  return out;
}
const HOT = [0xfff6a8, 0xffcf3a, 0xff8a1f, 0xf0421c],
  HOT_IN = [0xffffff, 0xfff3a0, 0xffd040, 0xffa62a];
const drop = (r, h, c, top, seed) => {
  const g = new THREE.SphereGeometry(r, 7, 6),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++)
    if (p.getY(i) > 0) {
      const t = p.getY(i) / r;
      p.setXYZ(i, p.getX(i) * (1 - t * 0.45), t ** 1.3 * h, p.getZ(i) * (1 - t * 0.45));
    }
  return LP.paint(g, c, { top, jitter: 0.05, seed });
};
const shard = (r, h, c = 0x9fe6ff, seed = 1) =>
  LP.merge([
    LP.cyl(r, r * 0.7, h * 0.66, 5, c, { top: 0xe8fdff, seed, jitter: 0.12 }),
    LP.cone(r, h * 0.34, 5, 0xffffff, { jitter: 0.06, seed }).translate(0, h * 0.66, 0),
  ]);
const withPhase = (g, ph) => {
  const n = g.attributes.position.count,
    a = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) a[i * 2 + 1] = ph;
  g.setAttribute('aLick', new THREE.BufferAttribute(a, 2));
  return g;
};
const CROWN = {
  // 원점 = 정수리
  fire: () =>
    LP.merge([
      flameTongue(0.72, 0.2, HOT, 0),
      flameTongue(0.4, 0.12, HOT_IN, 0.4).translate(0, 0.02, 0.1),
      ...range(6, (i) => {
        const a = (i / 6) * TAU + 0.3;
        return P(flameTongue(i % 2 ? 0.4 : 0.5, 0.135, HOT, 1 + i * 1.3, 5), {
          x: Math.cos(a) * 0.2,
          z: Math.sin(a) * 0.2,
          y: -0.06,
          rz: -Math.cos(a) * 0.42,
          rx: Math.sin(a) * 0.42,
        });
      }),
    ]).translate(0, -0.06, 0),
  water: () =>
    LP.merge(
      [
        ...range(7, (i) => {
          const a = (i / 7) * TAU,
            h = i % 2 ? 0.26 : 0.34,
            r = 0.27;
          const spike = new THREE.CylinderGeometry(0.02, 0.095, h, 6, 4).translate(0, h / 2, 0),
            p = spike.attributes.position;
          for (let k = 0; k < p.count; k++) {
            const t = p.getY(k) / h;
            p.setX(k, p.getX(k) + t * t * 0.13);
          }
          return withPhase(
            LP.merge([
              LP.paint(spike, 0x3aa6f5, { top: 0xc8f6ff, jitter: 0.05 }),
              LP.ico(0.062, 1, 0xd8fbff).translate(0.14, h + 0.045, 0),
            ])
              .translate(r, -0.12, 0)
              .rotateY(-a),
            i * 1.1,
          );
        }),
        LP.paint(new THREE.TorusGeometry(0.27, 0.06, 5, 14).rotateX(Math.PI / 2).translate(0, -0.1, 0), 0x3aa6f5, {
          top: 0x9fe8ff,
        }),
      ]
        .map((g) => (g.attributes.aLick ? g : withPhase(g, 0)))
        .concat([withPhase(drop(0.105, 0.24, 0x4fbaff, 0xe6fcff, 3).translate(0, 0.34, 0), 9)]),
    ),
  ice: () =>
    LP.merge([
      P(shard(0.115, 0.66, 0x8fdcff, 1), { y: -0.1, rz: 0.08 }),
      ...range(6, (i) => {
        const a = (i / 6) * TAU + 0.4,
          k = [0.5, 0.36, 0.46, 0.34, 0.5, 0.38][i];
        return P(shard(0.085, k, 0x86d6ff, i + 2), {
          x: Math.cos(a) * 0.2,
          z: Math.sin(a) * 0.2,
          y: -0.13,
          rz: -Math.cos(a) * 0.55,
          rx: Math.sin(a) * 0.55,
        });
      }),
    ]),
};
const ORBIT = {
  // 모자를 썼을 때 몸 둘레를 도는 정령 셋
  fire: () =>
    LP.merge(
      range(3, (i) =>
        LP.merge([flameTongue(0.36, 0.105, HOT, i * 2.1), flameTongue(0.2, 0.06, HOT_IN, i * 2.1 + 0.5).translate(0, 0, 0.05)])
          .translate(0, -0.14, 0.92)
          .rotateY((i / 3) * TAU),
      ),
    ),
  water: () =>
    LP.merge(
      range(3, (i) =>
        withPhase(
          drop(0.11, 0.24, 0x4fbaff, 0xe6fcff, i)
            .translate(0, -0.05, 0.92)
            .rotateY((i / 3) * TAU),
          9 + i * 2,
        ),
      ),
    ),
  ice: () =>
    LP.merge(
      range(3, (i) =>
        withPhase(
          P(LP.merge([shard(0.075, 0.24, 0x86d6ff, i), P(shard(0.075, 0.2, 0x86d6ff, i + 4), { rx: Math.PI })]), {
            z: 0.92,
            rz: 0.3,
          }).rotateY((i / 3) * TAU),
          9 + i * 2,
        ),
      ),
    ),
};
function range(n, f) {
  return Array.from({ length: n }, (_, i) => f(i));
}
const _elGeo = {},
  _elMat = {};
const elementGeo = (kind, el) => (_elGeo[kind + el] ??= (kind === 'crown' ? CROWN : ORBIT)[el]());
const LICK_PARS = 'attribute vec2 aLick;';
const elementMat = (el) =>
  (_elMat[el] ??= {
    fire: () =>
      patch(new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.22, 1.16, 1.1) }), {
        rim: 0,
        key: 'elFire',
        onShader: lick(
          `float fl = aLick.x, ph = aLick.y; transformed.x += (sin(uTime * 9. + ph * 3. - fl * 3.5) * .07 + sin(uTime * 15. + ph * 5. - fl * 6.) * .03) * fl * fl; transformed.z += cos(uTime * 8. + ph * 4. - fl * 4.) * .06 * fl * fl; transformed.y += (sin(uTime * 11. + ph * 6.) * .10 + sin(uTime * 17. + ph * 2.) * .05) * fl;`,
        ),
      }),
    water: () =>
      patch(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x1f6fd0, emissiveIntensity: 0.35 }), {
        rim: 2.4,
        key: 'elWater',
        fragment: GLINT,
        onShader: lick(
          `float ph = aLick.y; transformed.y += ph > 8. ? sin(uTime * 3. + ph) * .055 : sin(uTime * 5. + ph * 2.) * .03 * smoothstep(-.1, .3, transformed.y); if (ph < 8.) transformed.xz *= 1. + sin(uTime * 4. + ph) * .05;`,
        ),
      }),
    ice: () =>
      patch(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x4fb4ff, emissiveIntensity: 0.28 }), {
        rim: 2.6,
        key: 'elIce',
        fragment: GLINT,
      }),
  }[el]());
const GLINT = `{ vec3 nG = inverseTransformDirection(normal, viewMatrix), vG = normalize(cameraPosition - vWPos); outgoingLight = mix(outgoingLight, vec3(1.05), smoothstep(.93, .97, dot(nG, normalize(vG + uSunDir))) * .8); outgoingLight = min(outgoingLight, vec3(1.08)); }`;
function lick(code) {
  return (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('void main() {', LICK_PARS + '\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n{' + code + '}');
  };
}

/** 첫 변신·첫 방울 때 셰이더 컴파일로 멈칫하지 않도록 미리 컴파일할 메시들 */
export const warmupMeshes = () => [
  ...Object.keys(ELEMENT).map((el) => new THREE.Mesh(elementGeo('crown', el), elementMat(el))),
  bubbleMesh(),
  ...warmupItems(),
];

// ───────────────── 비눗방울 ─────────────────
let _bubble;
const bubbleMesh = () => {
  _bubble ??= {
    geo: new THREE.IcosahedronGeometry(1, 4),
    mat: patch(new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false }), {
      rim: 0,
      key: 'slimeBubble',
      fragment: /* glsl */ `{
    vec3 nB = inverseTransformDirection(normal, viewMatrix), vB = normalize(cameraPosition - vWPos); float f = pow(1. - max(dot(nB, vB), 0.), 2.2);
    vec3 iri = .62 + .38 * cos(6.2831 * (f * 1.3 + nB.y * .5 + uTime * .15 + vec3(0., .33, .67)));
    float s = smoothstep(.985, .99, dot(nB, normalize(vB + normalize((vec4(-.6, .8, .5, 0.) * viewMatrix).xyz)))) + .6 * smoothstep(.992, .996, dot(nB, normalize(vB + normalize((vec4(.7, -.5, .5, 0.) * viewMatrix).xyz))));
    outgoingLight = mix(iri, vec3(1.), s); diffuseColor.a = clamp(.06 + f * .75 + s, 0., .95); }`,
      onShader: (sh) => {
        sh.vertexShader = sh.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\ntransformed += normal * (sin(uTime * 5. + position.y * 4.) + sin(uTime * 6.3 + position.x * 5.)) * .02;',
        );
      },
    }),
  };
  const m = new THREE.Mesh(_bubble.geo, _bubble.mat);
  m.renderOrder = 3;
  return m;
};

// ───────────────── 표정 ─────────────────
// eye: 0 보통 1 ^^ 2 >< 3 놀람 4 힘찬 5 감음 6 하트 7 별   mouth: 0 미소 1 활짝 2 물결 3 오 4 이 5 ω
const FACE = {
  idle: [0, 0, 1],
  cat: [0, 5, 1],
  run: [0, 1, 0.78],
  jump: [0, 1, 1],
  fall: [3, 3, 1],
  glide: [1, 1, 1],
  blow: [4, 3, 1.35],
  happy: [1, 1, 1.15],
  hurt: [2, 2, 1],
  power: [4, 4, 1.05],
  ride: [0, 1, 1.05], // 놀이기구에 앉아 있을 때
  wheee: [1, 1, 1.5], // 신나서 소리 지를 때
  surprised: [3, 3, 1.15],
  love: [6, 1, 1.05],
  star: [7, 1, 1.15],
  wink: [0, 1, 0.8],
  sleep: [5, 3, 0.55],
  bubble: [3, 3, 0.8],
};
const EMOTE_TIME = { happy: 1.5, hurt: 0.9, power: 1, wheee: 1.3, surprised: 0.9, love: 1.6, star: 1.7, wink: 1.1, sleep: 4 };

let _seed = 0;
const _vel = new THREE.Vector3(),
  _acc = new THREE.Vector3(),
  _dir = new THREE.Vector3(),
  _inv = new THREE.Quaternion();
export class SlimeModel {
  /** o: {color?: 팔레트 키|별칭|hex, outfit?: {color,hat,...}, npc?: 이웃(가벼운 설정, 등 별무늬 없음)} */
  constructor(o = {}) {
    this.npc = !!o.npc;
    this.group = new THREE.Group();
    this.rig = new THREE.Group();
    this.group.add(this.rig);
    const seed = ++_seed * 1.37;
    this.u = {
      uColA: { value: range(4, () => new THREE.Color()) },
      uColB: { value: range(4, () => new THREE.Color()) },
      uKind: { value: new THREE.Vector3(0, 0, 1) },
      uFacetMix: { value: 0.62 },
      uSeed: { value: seed },
      uMark: { value: this.npc ? 0 : 1 },
      uThick: { value: 0 },
      uEye: { value: new THREE.Vector4(0, 1, 1, 1) },
      uLook: { value: new THREE.Vector2() },
      uMouth: { value: new THREE.Vector2(0, 1) },
      uBlush: { value: new THREE.Color() },
      uTip: { value: 1 },
      uRipple: { value: 0 },
      uLean: { value: new THREE.Vector2() },
    };
    // 껍질은 속몸보다 크게 출렁이도록 기울기·물결 유니폼만 따로 갖는다
    this.mat = bodyMaterial(this.u);
    this.shellU = { ...this.u, uLean: { value: new THREE.Vector2() }, uRipple: { value: 0 } };
    this.shellMat = shellMaterial(this.shellU, !this.npc);
    this.body = new THREE.Mesh(bodyGeo(false), this.mat);
    this.body.renderOrder = 2.2; // 물(1)·바닥 그림자(2)가 몸 너머로 비치게 그 뒤에 그린다
    this.shell = new THREE.Mesh(this.body.geometry, this.shellMat);
    this.shell.renderOrder = 2.5;
    this.shell.castShadow = true;
    this.rig.add(this.body, this.shell);
    if (!this.npc) {
      this.absorbMat = absorbMaterial(this.u);
      this.absorb = new THREE.Mesh(this.body.geometry, this.absorbMat);
      this.absorb.renderOrder = 2.15; // 속몸 바로 앞에
      this.body.add(this.absorb);
    }
    this.slots = {};
    this.outfit = {};
    this.element = null;
    this.color = o.color ?? 'mint';
    this.t = seed;
    this.s = 0;
    this.v = 0; // 세로 늘어남 스프링
    this.wob = { x: 0, z: 0, vx: 0, vz: 0 };
    this.lastPos = new THREE.Vector3(NaN);
    this.vel = new THREE.Vector3(); // 그룹이 실제로 움직인 속도(놀이기구에 실려 갈 때도 안다)
    this.lastRy = 0;
    this.rideT = 0;
    this.riding = false;
    this.sit = 0;
    this.hopPhase = 0;
    this.hopAmp = 0;
    this.tilt = 0;
    this.spinT = 0;
    this.lunge = 0;
    this.flap = 0;
    this.spread = 0;
    this.idle = 0;
    this.blinkT = 1 + (seed % 3);
    this.blink = 0;
    this.lookT = 0;
    this.lookTo = { x: 0, y: 0 };
    this.emo = null;
    this.emoT = 0;
    this.faceKey = '';
    this.crownPop = 1;
    this._applyStyle(true);
    if (o.outfit) this.setOutfit(o.outfit);
  }

  // ── 속성/색 ─────────────────────────────────────────
  setElement(el) {
    el = ELEMENT[el] ? el : null;
    if (el === this.element) return;
    this.element = el;
    this._applyStyle(false);
    this._buildCrown();
    this.v += 4.5;
    this.spinT = 1;
    this.crownPop = 0;
  }
  /** 몸 색을 지금 상태에 맞춘다. instant가 아니면 아래에서 위로 물드는 전환 */
  _applyStyle(instant) {
    const st = this.element ? ELEMENT[this.element] : resolveStyle(this.color),
      u = this.u,
      k = u.uKind.value,
      kind = KIND[st.kind ?? 'jelly'];
    if (!instant) {
      u.uColB.value.forEach((c, i) => u.uColA.value[i].copy(c));
      k.x = k.y;
    }
    st.c.forEach((c, i) => u.uColB.value[i].set(c));
    u.uBlush.value.set(st.blush);
    k.y = kind;
    k.z = instant ? 1 : 0;
    u.uFacetMix.value = st.facet ?? 0.62;
    u.uThick.value = (st.thick ?? 0) + (this.npc ? 0.1 : 0);
    this.body.geometry = this.shell.geometry = bodyGeo(this.element === 'ice');
    if (this.absorb) this.absorb.geometry = this.body.geometry;
    this._updateTip();
  }
  _updateTip() {
    this.u.uTip.value = this.outfit.hat ? 0 : this.element ? 0.25 : 1;
  }
  _buildCrown() {
    this.crown?.removeFromParent();
    this.crown = null;
    if (!this.element) return;
    const orbit = !!this.outfit.hat;
    this.crown = new THREE.Mesh(elementGeo(orbit ? 'orbit' : 'crown', this.element), elementMat(this.element));
    this.crown.castShadow = this.element !== 'fire';
    this.crownOrbit = orbit;
    this.rig.add(this.crown);
  }

  // ── 꾸미기 ─────────────────────────────────────────
  /** o: {color,hat,wings,face,back,trail} 아이템 id. 빠진 항목은 벗는다(color만 유지) */
  setOutfit(o = {}) {
    const next = { ...o },
      prev = this.outfit;
    this.outfit = next;
    if (o.color != null && o.color !== this.color) {
      this.color = o.color;
      if (!this.element) this._applyStyle(true);
    }
    // 우주 헬멧 위에 두르는 망토는 유리 바깥으로 도는 다른 모양을 쓴다
    const helmet = !!buildItem('hat', next.hat)?.helmet;
    const refit = helmet !== !!this.helmet;
    this.helmet = helmet;
    for (const cat of ['hat', 'wings', 'face', 'back'])
      if ((next[cat] ?? null) !== (prev[cat] ?? null) || (cat === 'back' && refit)) this._setSlot(cat, next[cat]);
    this._fitWings();
    if ((next.trail ?? null) !== (this.trail?.id ?? null)) {
      this.trail?.dispose();
      this.trail = null;
      if (next.trail)
        try {
          this.trail = new Trail(next.trail);
        } catch {
          /* 모르는 효과는 무시 */
        }
    }
    this._updateTip();
    if (this.element && this.crownOrbit !== !!next.hat) this._buildCrown();
  }
  _setSlot(cat, id) {
    this.slots[cat]?.node.removeFromParent();
    this.slots[cat] = null;
    const item = id && buildItem(cat, id, cat === 'back' && this.helmet ? 'helmet' : null);
    if (!item) return;
    const node = new THREE.Group(),
      slot = { item, node, sway: 0, swayV: 0, pop: 0 };
    if (cat === 'wings')
      slot.sides = [1, -1].map((s) => {
        const side = new THREE.Group(),
          hinge = itemMeshes(item, this.npc);
        side.scale.x = s;
        hinge.rotation.order = 'YXZ';
        side.add(hinge);
        node.add(side);
        return hinge;
      });
    else {
      slot.inner = itemMeshes(item, this.npc);
      node.add(slot.inner);
    }
    this.slots[cat] = slot;
    this.rig.add(node);
  }
  /** 등에 망토나 가방이 있으면 날개 뿌리를 그 바깥으로 옮긴다 */
  _fitWings() {
    const W = this.slots.wings;
    if (!W) return;
    const [back, up, open] = this.slots.back?.item.wingFit ?? [0, 0, 0];
    W.open = open;
    for (const h of W.sides) h.position.set(0.13, 0.52 + up, -0.5 - back);
  }

  // ── 반응 ─────────────────────────────────────────
  emote(kind) {
    this.emo = FACE[kind] ? kind : 'happy';
    this.emoT = EMOTE_TIME[this.emo] ?? 1.2;
    this.idle = 0;
    if (this.emo === 'happy' || this.emo === 'star' || this.emo === 'love') {
      this.v += 4;
      if (!this.riding) this.spinT ||= 1; // 의자에 앉아서는 돌지 않는다
    }
    if (this.emo === 'wheee') this.v += 5;
    if (this.emo === 'hurt') {
      this.v -= 5;
      this.wob.vx += 6;
    }
    if (this.emo === 'power') this.v += 3;
    if (this.emo === 'surprised') this.v += 3;
  }
  attack() {
    this.v += 3.5;
    this.lunge = 1;
    this.idle = 0;
  }
  jump(n = 1) {
    this.v += n === 2 ? 5.5 : 4.5;
    if (this.npc && !this.selfY) this.selfV = 3.1;
    if (n === 2) this.spinT = 1;
    this.idle = 0;
  }
  land(k = 0.5) {
    this.v = Math.min(this.v, 0) - 2 - 3.6 * k;
    this.s = Math.min(this.s, -0.06 - 0.12 * k);
    this.hopPhase = 0;
  }
  setBubble(on) {
    if (on && !this.bubble) {
      this.bubble = bubbleMesh();
      this.group.add(this.bubble);
      this.bubbleS = 0;
    }
    this.bubbleOn = !!on;
  }

  // ── 매 프레임 ─────────────────────────────────────────
  /** st: {speed,vy,onGround,gliding,floating,element,state, riding?(놀이기구·탈것에 앉음), preview?(무대에서 꼬리 효과 미리보기)} */
  update(dt, st = {}) {
    dt = Math.min(dt, 0.05);
    this.t += dt;
    const { speed = 0, vy = 0, onGround = true, gliding = false, floating = false } = st;
    this._motion(dt, speed, onGround, st);
    this.wind = this.riding ? this.vel.length() : speed; // 망토·날개·불꽃이 받는 바람
    this._hop(dt, speed, vy, onGround, gliding, floating);
    this._pose(dt, speed, vy, onGround, gliding);
    this._face(dt, st);
    this._anchors(dt, st);
    this._effects(dt, st);
  }
  /** 실제 위치 변화에서 가속도를 얻어 젤리를 출렁이게 한다 */
  _motion(dt, speed, onGround, st) {
    const p = this.group.position,
      w = this.wob,
      L = this.lastPos;
    _acc.set(0, 0, 0);
    if (dt > 0 && Number.isFinite(L.x) && L.distanceToSquared(p) < 9) {
      _vel.subVectors(p, L).divideScalar(dt);
      _acc.subVectors(_vel, this.vel).clampScalar(-6, 6);
      this.vel.copy(_vel);
    } else {
      this.vel.set(0, 0, 0);
    }
    L.copy(p);
    // 제 발로 걷지 않는데(speed 0) 계속 움직이고 있으면 무언가에 실려 가는 중이다
    const carried = onGround && speed < 0.1 && this.vel.lengthSq() > 2.5;
    this.rideT = clamp(this.rideT + (carried ? dt : -dt), 0, 0.8);
    this.riding = st.riding ?? this.rideT > 0.5;
    this.sit = damp(this.sit, this.riding ? 1 : 0, 6, dt);

    // 앞이 향한 쪽. 롤러코스터에서 거꾸로 설 때 방향이 홱 뒤집혀 보이는 것을 누른다
    _dir.set(0, 0, 1).applyQuaternion(this.group.quaternion);
    const flat = Math.hypot(_dir.x, _dir.z),
      ry = flat > 0.05 ? Math.atan2(_dir.x, _dir.z) : this.lastRy;
    let turn = Math.atan2(Math.sin(ry - this.lastRy), Math.cos(ry - this.lastRy));
    this.lastRy = ry;
    if (this.riding) turn = clamp(turn * flat, -0.12, 0.12);

    // 가속 반대쪽으로 밀림
    _acc.applyQuaternion(_inv.copy(this.group.quaternion).invert());
    w.vx -= _acc.x * 0.32 + turn * (1.2 + speed * 0.12);
    w.vz -= _acc.z * 0.32;
    if (this.riding) this.v -= _acc.y * 0.3; // 의자가 떠오르면 눌리고, 떨어지면 길쭉해진다
    const h = dt / 2;
    for (let i = 0; i < 2; i++) {
      w.vx += (-w.x * 190 - w.vx * 10) * h;
      w.vz += (-w.z * 190 - w.vz * 10) * h;
      w.x = clamp(w.x + w.vx * h, -0.3, 0.3);
      w.z = clamp(w.z + w.vz * h, -0.3, 0.3);
      this.v += (-this.s * 230 - this.v * 12) * h;
      this.s = clamp(this.s + this.v * h, -0.45, 0.5);
    }
  }
  /** 통통 뛰는 걸음: hopH 0(접촉) ~ 1(정점) */
  _hop(dt, speed, vy, onGround, gliding, floating) {
    const run = onGround ? clamp((speed - 0.4) / 6) : 0;
    this.hopAmp = damp(this.hopAmp, run, run ? 14 : 9, dt);
    if (this.hopAmp > 0.02) this.hopPhase = (this.hopPhase + dt * (1.7 + speed * 0.2) * (floating ? 0.7 : 1)) % 1;
    else this.hopPhase = 0;
    const k = Math.sin(this.hopPhase * Math.PI),
      h = this.hopAmp * (floating ? 0.45 : 1);
    this.hopY = k * 0.3 * h;
    this.hopS = lerp(-0.24, 0.1, Math.min(1, k * 1.25)) * h;
    if (this.selfV || this.selfY) {
      this.selfY = (this.selfY ?? 0) + this.selfV * dt;
      this.selfV -= 13 * dt;
      if (this.selfY <= 0) {
        this.selfY = this.selfV = 0;
        this.land(0.3);
      }
      this.hopY += this.selfY;
    } // 이웃: 제자리 통통
    if (floating) this.hopY += 0.03 + Math.sin(this.t * 3) * 0.03;
    this.airS = damp(this.airS ?? 0, onGround ? 0 : gliding ? -0.1 : clamp(Math.abs(vy) * 0.014, 0, 0.17), 12, dt);
  }
  _pose(dt, speed, vy, onGround, gliding) {
    const r = this.rig,
      breath = Math.sin(this.t * 2.3) * 0.018 * (1 - this.hopAmp),
      sleepy = this.emo === 'sleep' ? Math.sin(this.t * 1.6) * 0.03 : 0;
    const sy = clamp(1 + this.s + this.hopS + this.airS + breath + sleepy - this.sit * 0.07, 0.6, 1.5),
      sx = 1 / Math.sqrt(sy);
    this.sy = sy;
    this.sx = sx;
    this.shell.scale.set(sx, sy, sx);
    this.body.scale.set(sx, sy, sx).multiplyScalar(CORE);
    this.body.position.y = CORE_Y * sy;
    this.tilt = damp(
      this.tilt,
      gliding ? 0.24 : onGround ? clamp(speed * 0.014, 0, 0.13) : clamp(vy * -0.012, -0.14, 0.12),
      10,
      dt,
    );
    this.spinT = Math.max(0, this.spinT - dt * 2.1);
    this.lunge = Math.max(0, this.lunge - dt * 4.2);
    const e = this.spinT,
      lunge = Math.sin(this.lunge * Math.PI);
    r.position.set(0, this.hopY, lunge * 0.28);
    r.rotation.set(
      this.tilt + lunge * 0.18,
      e * e * (3 - 2 * e) * -TAU,
      gliding
        ? Math.sin(this.t * 2.6) * 0.09
        : this.emo === 'happy' || this.emo === 'star'
          ? Math.sin(this.t * 13) * 0.07
          : this.faceKey === 'wheee'
            ? Math.sin(this.t * 10) * 0.06
            : 0,
    );
    this.u.uLean.value.set(this.wob.x / sx, this.wob.z / sx).multiplyScalar(0.72);
    this.shellU.uLean.value.set(this.wob.x / sx, this.wob.z / sx).multiplyScalar(1.12);
    const k = this.u.uKind.value;
    if (k.z < 1) k.z = Math.min(1, k.z + dt / 0.5);
    this.u.uRipple.value = damp(
      this.u.uRipple.value,
      (this.element === 'water' ? 0.011 : 0.002) + Math.min(0.018, Math.abs(this.v) * 0.004),
      8,
      dt,
    );
    this.shellU.uRipple.value = this.u.uRipple.value * 1.5 + 0.003;
  }
  /** 놀이기구가 빠르거나 떨어지는 중인가. 표정이 깜빡이지 않게 조금 이어진다 */
  _thrill(dt) {
    const v = this.vel;
    if (v.length() > 11 || v.y < -4.5) this.thrillT = 0.7;
    this.thrillT = Math.max(0, (this.thrillT ?? 0) - dt);
    return this.thrillT > 0;
  }
  /** 상황 → 표정. 우선순위: 감정 > 방울 > 공격 > 공중 > 달리기 > 대기 */
  _face(dt, st) {
    const { speed = 0, vy = 0, onGround = true } = st;
    this.emoT -= dt;
    if (this.emoT <= 0) this.emo = null;
    const busy = speed > 0.5 || !onGround || this.riding || st.state === 'bubble',
      hat = this.outfit.hat;
    if (busy && this.emo === 'sleep') this.emo = null;
    this.idle = busy || (this.emo && this.emo !== 'sleep') ? 0 : this.idle + dt;
    if (!this.npc && !st.preview && this.idle > 14) {
      this.emo = 'sleep';
      this.emoT = 0.3;
    } // 오래 가만히 있으면 꾸벅꾸벅
    const key =
      this.emo ??
      (st.state === 'bubble'
        ? 'bubble'
        : this.lunge > 0
          ? 'blow'
          : this.riding
            ? this._thrill(dt)
              ? 'wheee'
              : 'ride'
            : !onGround
              ? st.gliding
                ? 'glide'
                : vy < -9
                  ? 'fall'
                  : 'jump'
              : speed > 2
                ? 'run'
                : hat === 'cat' || hat === 'bunny'
                  ? 'cat'
                  : 'idle');
    if (key !== this.faceKey) {
      this.faceKey = key;
      this.pop = 0.35;
    }
    this.pop = Math.min(1, (this.pop ?? 1) + dt * 7); // 표정이 바뀔 때 살짝 튀어나오듯
    const [eye, mouth, size] = FACE[key];
    this.blinkT -= dt;
    if (this.blinkT < 0) {
      this.blinkT = 1.8 + Math.random() * 3.4;
      this.blink = Math.random() < 0.2 ? 2 : 1;
    }
    this.blink = Math.max(0, this.blink - dt * 6.5);
    const b = 1 - Math.sin((this.blink % 1) * Math.PI),
      open = Math.max(0.08, b * this.pop),
      u = this.u;
    u.uEye.value.set(
      eye,
      open,
      key === 'wink' ? 0.08 : open,
      this.outfit.face === 'heartcheek' ? 0 : key === 'happy' || key === 'love' || key === 'wheee' ? 1.15 : 0.9,
    );
    u.uMouth.value.set(mouth, size * (0.7 + 0.3 * this.pop));
    this.lookT -= dt;
    if (this.lookT < 0) {
      this.lookT = 1 + Math.random() * 2.5;
      const wander = onGround && speed < 1 && !this.emo && !this.riding;
      this.lookTo.x = wander ? (Math.random() - 0.5) * 0.1 : 0;
      this.lookTo.y = wander ? (Math.random() - 0.35) * 0.05 : 0;
    }
    const ty = onGround ? this.lookTo.y : clamp(vy * 0.004, -0.045, 0.045);
    u.uLook.value.x = damp(u.uLook.value.x, this.lookTo.x - clamp(this.wob.x * 0.25, -0.05, 0.05), 9, dt);
    u.uLook.value.y = damp(u.uLook.value.y, ty, 9, dt);
  }
  /** 몸이 눌리고 기울 때 장식의 위치는 따라가되 모양은 조금만 찌그러뜨린다 */
  _anchors(dt, st) {
    const { sx, sy, wob } = this,
      S = this.slots;
    const attach = (node, h, follow) => {
      const fx = lerp(1, sx, follow),
        fy = lerp(1, sy, follow);
      node.scale.set(fx, fy, fx);
      node.position.set(wob.x * h * h, h * (sy - fy), wob.z * h * h);
    };
    const spring = (s, force) => {
      s.swayV += (-s.sway * 150 - s.swayV * 7) * dt + force;
      s.sway = clamp(s.sway + s.swayV * dt, -0.6, 0.6);
      s.pop = Math.min(1, s.pop + dt * 4.5);
    };
    const popped = (s) => {
      const k = s.pop - 1;
      return 1 + 2.7 * k ** 3 + 1.7 * k ** 2;
    };
    if (S.hat) {
      // 정수리 위에 얹고, 부드러운 모자는 한 박자 늦게 흔들린다
      const s = S.hat,
        it = s.item,
        f = it.follow ?? 0.35,
        b = it.bounce ?? 0.25;
      spring(s, -this.v * dt * 3 * b + wob.vz * dt * 6 * b);
      s.node.position.set(wob.x * TOP * TOP, TOP * sy, wob.z * TOP * TOP);
      s.node.scale.set(lerp(1, sx, f), lerp(1, sy, f), lerp(1, sx, f)).multiplyScalar(0.3 + 0.7 * popped(s));
      s.node.rotation.set(
        (it.tilt ?? 0) + wob.z * 1.4 + s.sway * 0.55 * b,
        it.spin ? this.t * it.spin : 0,
        -wob.x * 1.4 - s.sway * 0.12,
      );
      it.tick?.(s.inner.userData, this.t, st, this.vel);
      if (it.bounce) s.inner.scale.y = 1 + clamp(s.sway * 0.35 * b, -0.18, 0.18);
    }
    if (S.face) attach(S.face.node, 0.45, 1);
    if (S.back) {
      const s = S.back,
        it = s.item,
        b = it.bounce ?? 0.4;
      spring(s, -this.v * dt * 2.4 * b);
      attach(s.node, 0.5, it.follow ?? 0.4);
      s.node.scale.multiplyScalar(0.3 + 0.7 * popped(s));
      if (it.lift) {
        this.capeLift = damp(
          this.capeLift ?? 0,
          clamp(this.wind * 0.024 + Math.max(0, -(st.vy ?? 0)) * 0.03, 0, 0.6) * it.lift,
          6,
          dt,
        );
        const a = this.capeLift + s.sway * 0.1,
          y = it.hingeY ?? 0.74;
        s.inner.position.set(0, y - Math.cos(a) * y, -Math.sin(a) * y - a * 0.06);
        s.inner.rotation.x = a;
      } else s.inner.rotation.x = s.sway * 0.12 * b;
      it.tick?.(s.inner.userData, this.t, st);
      const jet = s.inner.userData.jet;
      if (jet)
        jet.scale.y = ((st.onGround ?? true) ? 0.55 : 1.5) * (0.8 + 0.25 * Math.sin(this.t * 40) + 0.15 * Math.sin(this.t * 57));
    }
    if (S.wings) this._wings(dt, st, S.wings, attach, popped, spring);
  }
  _wings(dt, st, s, attach, popped, spring) {
    const it = s.item,
      air = !(st.onGround ?? true),
      glide = !!st.gliding;
    spring(s, -this.v * dt * 1.2);
    attach(s.node, 0.5, 0.35);
    s.node.scale.multiplyScalar(0.3 + 0.7 * popped(s));
    this.spread = damp(this.spread, glide ? 1 : air ? 0.55 : 0, 9, dt);
    this.flap += dt * it.rate * (glide ? 0.55 : air ? 1.9 : 0.35 + Math.min(1, this.wind / 8) * 0.7);
    const amp = it.flap * (glide ? 0.35 : air ? 1 : 0.35),
      w = Math.sin(this.flap),
      fold = (it.fold - (s.open ?? 0)) * (1 - this.spread * 0.85),
      size = 1 + this.spread * 0.15;
    for (const h of s.sides) {
      h.rotation.set(
        0,
        fold + (it.rate > 6 && it.flap > 0.7 ? w * amp * 0.7 : w * amp * 0.3),
        0.12 + this.spread * 0.12 + w * amp * 0.75 + s.sway * 0.4,
      );
      h.scale.setScalar(size);
      it.tick?.(h.userData, this.t, st);
    }
  }
  _effects(dt, st) {
    if (this.crown) {
      // 속성 왕관 또는 정령
      this.crownPop = Math.min(1, this.crownPop + dt * 2.6);
      const k = this.crownPop - 1,
        e = Math.max(0.001, 1 + 3.2 * k ** 3 + 2.2 * k ** 2),
        c = this.crown,
        w = this.wob;
      if (this.crownOrbit) {
        c.position.set(0, 0.5 * this.sy, 0);
        c.rotation.y = this.t * 1.7;
        c.scale.setScalar(e);
      } else {
        const lag = this.element === 'fire' ? 2.6 : 1.4;
        c.position.set(w.x * TOP * TOP, TOP * this.sy, w.z * TOP * TOP);
        c.rotation.set(w.z * lag - (this.element === 'fire' ? clamp(this.wind * 0.05, 0, 0.42) : 0), 0, -w.x * lag);
        c.scale.set(e, e * lerp(1, this.sy, 0.8), e);
      }
    }
    if (this.bubble) {
      // 방울: 뿅 생기고 톡 터진다
      const on = this.bubbleOn;
      this.bubbleS = on ? damp(this.bubbleS, 1, 9, dt) : this.bubbleS + dt * 7;
      const s = on ? this.bubbleS * 1.02 : this.bubbleS * 1.05;
      this.bubble.position.y = 0.55;
      this.bubble.scale.setScalar(Math.max(0.01, s * (this.outfit.hat ? 1.2 : 1.05)));
      if (!on && this.bubbleS > 1.35) {
        this.bubble.removeFromParent();
        this.bubble = null;
      }
    }
    this.trail?.update(dt, this.group, !!st.preview);
  }
  /** 공유 지오메트리/재질은 남기고 이 슬라임만의 것만 정리 */
  dispose() {
    this.trail?.dispose();
    this.trail = null;
    this.mat.dispose();
    this.shellMat.dispose();
    this.absorbMat?.dispose();
    this.group.removeFromParent();
  }
}
