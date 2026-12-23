// 화산 월드 모델의 바탕 도구: 회전체, 막대, 웃는 선
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';

const { paint } = LP;

/** 반구 등 회전체: profile [[r,y],...] 를 seg각으로 돌린다 */
export const lathe = (profile, seg, color, o) =>
  paint(
    new THREE.LatheGeometry(
      profile.map(([r, y]) => new THREE.Vector2(r, y)),
      seg,
    ),
    color,
    o,
  );

/** 두 점을 잇는 막대 */
export function beam(a, b, r, color, seg = 5) {
  const A = new THREE.Vector3(...a),
    B = new THREE.Vector3(...b),
    d = B.clone().sub(A),
    g = new THREE.CylinderGeometry(r, r, d.length(), seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(
    ...A.add(B).multiplyScalar(0.5).toArray(),
  );
  return paint(g, color);
}

/** 웃는 눈(^ ^) / 입 모양 아치. up=1이면 ∩, -1이면 ∪ */
export const arcLine = (r, t, up, color, span = Math.PI * 0.8) =>
  paint(
    new THREE.TorusGeometry(r, t, 5, 9, span).rotateZ(up > 0 ? (Math.PI - span) / 2 : Math.PI + (Math.PI - span) / 2),
    color,
  );
