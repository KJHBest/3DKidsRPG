// 초원마을 소품의 색과 모양 도구
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
const { paint, roughen } = LP;
export const TAU = Math.PI * 2;

export const PAL = {
  petal: 0xebe5d8, // 흰 꽃잎(순백은 햇빛에서 번져서 살짝 낮춘다)
  coral: 0xff7f73,
  coralDeep: 0xe85f62,
  pink: 0xffb0bd,
  cream: 0xfff1d6,
  plaster: 0xfbe6c4,
  straw: 0xe9bf62,
  strawTop: 0xf9e09a,
  wood: 0xa9744c,
  woodDark: 0x7d5238,
  woodLight: 0xd3a06a,
  stone: 0xd9d0c8,
  stoneDark: 0xb3a8b0,
  sky: 0x86cdea,
  window: 0xffe9a8,
  leaf: 0x67bf55,
  leafTop: 0xcaf080,
};
export const lathe = (pts, seg, color, o) =>
  paint(
    new THREE.LatheGeometry(
      pts.map(([x, y]) => new THREE.Vector2(x, y)),
      seg,
    ),
    color,
    o,
  );
export const tube = (pts, r, seg, sides, color, o) =>
  paint(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, sides),
    color,
    o,
  );
/** 끝으로 갈수록 가늘어지는 관 (뿌리, 가지) */
export function taper(pts, r0, r1, seg, sides, color, o) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))),
    g = new THREE.TubeGeometry(c, seg, 1, sides),
    p = g.attributes.position,
    v = new THREE.Vector3(),
    q = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    c.getPointAt(i / seg, q);
    const r = LP.lerp(r0, r1, i / seg);
    for (let j = 0; j <= sides; j++) {
      const k = i * (sides + 1) + j;
      v.fromBufferAttribute(p, k).sub(q).multiplyScalar(r).add(q);
      p.setXYZ(k, v.x, v.y, v.z);
    }
  }
  return paint(g, color, o);
}
export const puff = (r, x, y, z, color, top, seed, o = {}) =>
  paint(
    roughen(new THREE.IcosahedronGeometry(r, o.detail ?? 1), r * 0.1, seed)
      .scale(1, o.flat ?? 0.82, 1)
      .translate(x, y, z),
    color,
    { top, topMix: 0.9, jitter: 0.06, seed },
  );
