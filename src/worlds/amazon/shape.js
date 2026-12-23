// 아마존 소품의 바탕: 색 이름과 곡면·가지·잎 도구
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';

export const P = {
  bark: 0x9a6a4c,
  barkTop: 0xc09468,
  barkDeep: 0x8a5f4a,
  moss: 0x9ccf6e,
  leaf: 0x2f9f5c,
  leafMid: 0x4bb862,
  leafTop: 0xb0e86c,
  leafDeep: 0x14645c,
  magenta: 0xe0468f,
  magentaTop: 0xff9cc8,
  lime: 0xc8ff6a,
  cream: 0xffeccb,
  wood: 0xb07a4e,
  woodTop: 0xd9a86c,
  rope: 0xe6cf9a,
  stone: 0xf0dcae,
  stoneTop: 0xfff3d2,
  stoneDeep: 0xe2c48e,
  gold: 0xf2c257,
};
export const { PI } = Math;
export const TAU = PI * 2;
export const V = (p) => new THREE.Vector3(p[0], p[1], p[2]);
export const geoFrom = (v) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  return g;
};

/** 매개변수 곡면. fn(u 0..1 둘레, v 0..1 높이) → [x,y,z]. 둘레가 x=cos, z=sin 방향으로 돌면 바깥이 앞면 */
export function surface(nu, nv, fn, color, o) {
  const v = [];
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = fn(i / nu, j / nv),
        b = fn((i + 1) / nu, j / nv),
        c = fn(i / nu, (j + 1) / nv),
        d = fn((i + 1) / nu, (j + 1) / nv);
      if ((i + j) & 1) v.push(...a, ...c, ...b, ...b, ...c, ...d);
      else v.push(...a, ...d, ...b, ...a, ...c, ...d);
    }
  return LP.paint(geoFrom(v), color, o);
}
/** 회전체. prof: [[반지름, y], ...] 아래 → 위 */
export const lathe = (prof, seg, color, o = {}) => {
  const n = prof.length - 1,
    w = o.wobble ?? 0;
  return surface(
    seg,
    n,
    (u, v) => {
      const [r, y] = prof[Math.round(v * n)],
        a = (u % 1) * TAU,
        k = 1 + w * LP.noise2(Math.cos(a) * 1.7 + 5, Math.sin(a) * 1.7 + y * 0.3, o.seed ?? 1);
      return [Math.cos(a) * r * k, y, Math.sin(a) * r * k];
    },
    color,
    o,
  );
};
/** 점들을 잇는 굵기가 변하는 가지/뿌리/밧줄 */
export function limb(pts, r0, r1, color, o = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map(V)),
    n = o.seg ?? Math.max(3, pts.length * 2),
    k = o.sides ?? 6,
    fr = c.computeFrenetFrames(n, false),
    q = new THREE.Vector3(),
    rings = [];
  for (let i = 0; i <= n; i++) {
    c.getPoint(i / n, q);
    const r = o.radius ? o.radius(i / n) : r0 + (r1 - r0) * (i / n),
      ring = [];
    for (let j = 0; j < k; j++) {
      const a = (j / k) * TAU,
        x = Math.cos(a) * r,
        y = Math.sin(a) * r,
        N = fr.normals[i],
        B = fr.binormals[i];
      ring.push([q.x + N.x * x + B.x * y, q.y + N.y * x + B.y * y, q.z + N.z * x + B.z * y]);
    }
    rings.push(ring);
  }
  const v = [];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < k; j++) {
      const a = rings[i][j],
        b = rings[i][(j + 1) % k],
        d = rings[i + 1][j],
        e = rings[i + 1][(j + 1) % k];
      v.push(...a, ...b, ...d, ...b, ...e, ...d);
    }
  if (r1 > 0.05) for (let j = 1; j < k - 1; j++) v.push(...rings[n][0], ...rings[n][j], ...rings[n][j + 1]);
  return LP.paint(geoFrom(v), color, o);
}
/** 가운데 잎맥이 접힌 휘어진 잎. +Z로 뻗는다. o:{len,w,arch(솟음),droop(처짐),fold,seg,notch} */
export function blade(o) {
  const { len = 2, w = 0.5, arch = 0.6, droop = 0.8, fold = 0.25, seg = 5, tipPow = 1, base = 0.1, notch = 0 } = o,
    v = [];
  const at = (k) => {
    const t = k / seg,
      wd = w * Math.pow(Math.sin(PI * Math.min(1, base + t * (1 - base))), tipPow) * (notch && k % 2 ? 1 - notch : 1);
    return {
      y: Math.sin(t * PI * 0.6) * arch - t * t * droop,
      z: t * len * (1 - 0.12 * t * droop),
      w: t >= 1 ? 0 : wd,
    };
  };
  for (let k = 0; k < seg; k++) {
    const a = at(k),
      b = at(k + 1);
    for (const s of [1, -1]) {
      const A = [0, a.y, a.z],
        B = [0, b.y, b.z],
        C = [s * a.w, a.y + a.w * fold, a.z],
        D = [s * b.w, b.y + b.w * fold, b.z];
      if (s > 0) v.push(...A, ...B, ...C, ...(b.w > 0 ? [...B, ...D, ...C] : []));
      else v.push(...A, ...C, ...B, ...(b.w > 0 ? [...B, ...C, ...D] : []));
    }
  }
  return LP.paint(geoFrom(v), o.color ?? P.leafMid, { top: o.top, topMix: o.topMix ?? 1, jitter: 0.08, seed: o.seed });
}
/** 바람 흔들림 가중치. 매달린 것은 아래로 갈수록 크게 */
export function sway(geo, fn) {
  const p = geo.attributes.position,
    a = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) a[i] = fn(p.getX(i), p.getY(i), p.getZ(i));
  geo.setAttribute('aSway', new THREE.BufferAttribute(a, 1));
  return geo;
}
export const blob = (r, x, y, z, sy, color, top, seed, k = 0.1) =>
  LP.paint(
    LP.roughen(new THREE.IcosahedronGeometry(r, 1), r * k, seed)
      .scale(1, sy, 1)
      .translate(x, y, z),
    color,
    { top, topMix: 0.9, jitter: 0.08, seed },
  );

export const gem = (r, color, o) => LP.paint(new THREE.OctahedronGeometry(r, 0), color, o); // 아주 작은 장식용 팔면체
