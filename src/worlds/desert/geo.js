// 황금 사막 공용: 색표와 지오메트리 도구
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';

/** 월드 팔레트: 지배색 황금/살구, 보조색 청록, 포인트 루비 */
export const C = {
  sand: 0xf8cb84,
  sandHi: 0xffe9bd,
  stone: 0xe8bf8a,
  stoneHi: 0xfbe2b4,
  stoneLo: 0xb98468,
  rock: 0xcf7f68,
  dark: 0x6d4058,
  teal: 0x2bada6,
  tealHi: 0x6fdccb,
  tealLo: 0x1d7a86,
  ruby: 0xd8365c,
  rubyHi: 0xff7a8c,
  gold: 0xf5b52e,
  goldHi: 0xffdc6b,
  cream: 0xfbe8c2,
  violet: 0x8a5f9e,
  wood: 0x9a6238,
  woodLo: 0x74452c,
  leaf: 0x3f9e56,
  leafHi: 0xa9d660,
};
export const TAU = Math.PI * 2;
export const at = (g, o) => LP.place(g, o);
export const mirror = (fn) => [-1, 1].map(fn);
/** 삼각형 목록([x,y,z]×3n)을 칠한 지오메트리로 */
export function tris(v, color, o) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3));
  return LP.paint(g, color, o);
}
/** 회전체: profile [[r,y],...](아래→위), 면마다 색을 고른다 colorAt(칸 i, 층 j) */
export function lathe(profile, seg, colorAt, o = {}) {
  const by = new Map(),
    a0 = o.start ?? 0,
    arc = o.arc ?? TAU,
    P = (i, j) => {
      const a = a0 + (i / seg) * arc,
        [r, y] = profile[j];
      return [Math.cos(a) * r, y, Math.sin(a) * r];
    };
  for (let j = 0; j < profile.length - 1; j++)
    for (let i = 0; i < seg; i++) {
      const c = colorAt(i, j);
      if (c == null) continue;
      if (!by.has(c)) by.set(c, []);
      const v = by.get(c),
        p00 = P(i, j),
        p01 = P(i, j + 1),
        p11 = P(i + 1, j + 1),
        p10 = P(i + 1, j);
      if (profile[j + 1][0] > 1e-3) v.push(p00, p01, p11);
      if (profile[j][0] > 1e-3) v.push(p00, p11, p10);
    }
  return LP.merge([...by].map(([c, v], i) => tris(v, c, { jitter: o.jitter ?? 0.05, seed: i + 1 })));
}
/** 곡선을 따라가는 굵기 변화 튜브 */
export function limb(pts, r0, r1, color, o = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))),
    n = o.n ?? 8,
    seg = o.seg ?? 6,
    g = new THREE.TubeGeometry(c, n, 1, seg),
    p = g.attributes.position,
    m = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    c.getPointAt(i / n, m);
    const k = LP.lerp(r0, r1, i / n) * (o.bulge ? 1 + Math.sin((i / n) * Math.PI) * o.bulge : 1);
    for (let j = 0; j <= seg; j++) {
      const q = i * (seg + 1) + j;
      p.setXYZ(q, m.x + (p.getX(q) - m.x) * k, m.y + (p.getY(q) - m.y) * k, m.z + (p.getZ(q) - m.z) * k);
    }
  }
  return LP.paint(g, color, o);
}
/** 바람에 흔들리는 천: aSway를 직접 지정(꼭대기 고정, 아래가 펄럭) */
export function sway(geo, fn) {
  const p = geo.attributes.position,
    a = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) a[i] = fn(p.getX(i), p.getY(i), p.getZ(i));
  geo.setAttribute('aSway', new THREE.BufferAttribute(a, 1));
  return geo;
}
