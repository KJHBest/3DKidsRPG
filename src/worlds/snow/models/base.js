// 설원 모델 공통: 색표와 작은 도우미. 각 함수는 바닥 y=0 기준의 지오메트리 또는 { std, soft?, glow?, hull? } 묶음을 돌려준다.
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';

const { cone, paint, place, merge, rng } = LP;
export const C = {
  snow: 0xe0def7,
  snowLo: 0xb4b2e4,
  ice: 0x8cc9f2,
  iceHi: 0xdcf3ff,
  iceLo: 0x5b86d6,
  violet: 0x8f7fdc,
  violetHi: 0xcfc3ff,
  wood: 0x96614f,
  woodLo: 0x633f48,
  warm: 0xffa24a,
  warmHi: 0xffd48a,
  navy: 0x3c4488,
  orange: 0xf58a45,
  red: 0xe05a6a,
  teal: 0x3f7f98,
};
export const PI = Math.PI;
/** 두 점을 잇는 가는 막대 */
export function beam(a, b, r, color, seg = 5) {
  const A = new THREE.Vector3(...a),
    B = new THREE.Vector3(...b),
    d = B.clone().sub(A),
    len = d.length();
  const g = new THREE.CylinderGeometry(r, r, len, seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate(...A.add(B).multiplyScalar(0.5).toArray());
  return paint(g, color);
}
/** 아래로 자라는 고드름 줄 (x축 방향) */
export function icicles(w, n, len, seed) {
  const R = rng(seed),
    out = [];
  for (let i = 0; i < n; i++) {
    const h = len * R.range(0.4, 1.1);
    out.push(place(cone(0.09 + h * 0.07, h, 5, C.iceHi), { x: (i / (n - 1) - 0.5) * w, rx: PI }));
  }
  return merge(out);
}
