// 얼어붙은 고래 '푸우'. 각 함수는 바닥 y=0 기준의 지오메트리 또는 { std, soft?, glow?, hull? } 묶음을 돌려준다.
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { beam, PI } from './base.js';

const { ico, extrude, paint, place, merge, rng } = LP;
const WHALE_AXIS = [
  [-57, 36],
  [-49, 23],
  [-33, 13.5],
  [-14, 15.5],
  [3, 24],
  [18, 32.5],
  [28, 37.5],
  [33, 39.5],
];
const WHALE_R = [0.9, 2.2, 5.2, 7.8, 8.8, 8.5, 6.6, 2.4];
const axis = new THREE.CatmullRomCurve3(WHALE_AXIS.map(([x, y]) => new THREE.Vector3(x, y, 0)));
const radius = (u) => {
  const f = u * (WHALE_R.length - 1),
    i = Math.min(WHALE_R.length - 2, Math.floor(f)),
    t = f - i,
    s = t * t * (3 - 2 * t);
  return WHALE_R[i] + (WHALE_R[i + 1] - WHALE_R[i]) * s;
};
/** 고래 몸 표면의 점. u: 꼬리0→코1, a: 등0 / +Z 옆구리 π/2 / 배π */
export function whalePoint(u, a, lift = 0) {
  const p = axis.getPoint(u),
    t = axis.getTangent(u),
    r = radius(u) + lift;
  const nx = -t.y,
    ny = t.x; // 단면의 위 방향
  return new THREE.Vector3(p.x + nx * Math.cos(a) * r, p.y + ny * Math.cos(a) * r, Math.sin(a) * r * 1.02);
}
/** 뛰어오르다 얼어붙은 고래. 원점 = 협곡 바닥 기준 좌표(y는 절대 높이로 설계), 머리는 +X */
export function whale() {
  const nu = 24,
    na = 26,
    back = new THREE.Color(0x5a7ad8),
    top = new THREE.Color(0x86a8ee),
    frost = new THREE.Color(0xd8dcf8),
    belly = new THREE.Color(0xfaf2ff),
    groove = new THREE.Color(0xa79be4),
    c = new THREE.Color();
  const pos = [],
    col = [],
    nor = [],
    A = new THREE.Vector3(),
    B = new THREE.Vector3(),
    N = new THREE.Vector3(),
    R = rng(3);
  const tri = (p, q, r, a, u, j) => {
    N.crossVectors(A.subVectors(q, p), B.subVectors(r, p)).normalize();
    const k = -Math.cos(a);
    if (k > 0.25 && u > 0.34) c.copy(j % 2 ? groove : belly);
    else if (k > 0.25) c.copy(belly);
    else c.copy(back).lerp(top, LP.clamp(Math.cos(a)) * 0.8);
    c.lerp(frost, LP.smooth(0.45, 1, Math.cos(a) + LP.noise2(u * 7, a * 1.5, 4) * 0.35) * 0.8); // 등에 쌓인 눈
    c.multiplyScalar(1 + (R() - 0.5) * 0.08);
    for (const v of [p, q, r]) {
      pos.push(v.x, v.y, v.z);
      nor.push(N.x, N.y, N.z);
      col.push(c.r, c.g, c.b);
    }
  };
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < na; j++) {
      const u0 = i / nu,
        u1 = (i + 1) / nu,
        a0 = (j / na) * 2 * PI,
        a1 = ((j + 1) / na) * 2 * PI,
        p = whalePoint(u0, a0),
        q = whalePoint(u1, a0),
        r = whalePoint(u1, a1),
        s = whalePoint(u0, a1),
        am = (a0 + a1) / 2,
        um = (u0 + u1) / 2;
      tri(p, s, r, am, um, j);
      tri(p, r, q, am, um, j);
    }
  const nose = axis.getPoint(1).add(axis.getTangent(1).multiplyScalar(1.1));
  for (let j = 0; j < na; j++) {
    const a0 = (j / na) * 2 * PI,
      a1 = ((j + 1) / na) * 2 * PI;
    tri(whalePoint(1, a0), whalePoint(1, a1), nose, (a0 + a1) / 2, 1, j);
  }
  const body = new THREE.BufferGeometry();
  body.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  body.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  body.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const parts = [body.clone()];
  // 꼬리지느러미 / 가슴지느러미
  const fluke = extrude(
    [
      [0, -1],
      [2.2, 0.6],
      [6.4, 3.4],
      [7.2, 5.4],
      [4, 5],
      [1.2, 3.4],
      [0, 4.2],
      [-1.2, 3.4],
      [-4, 5],
      [-7.2, 5.4],
      [-6.4, 3.4],
      [-2.2, 0.6],
    ],
    0.7,
    0x4a63b8,
    { bevel: 0.25, top: 0x86a4e6, jitter: 0.07 },
  );
  // 꼬리는 따로 움직인다(깨어날 때 철썩!)
  const tail = place(place(fluke, { rx: -0.45 }), { ry: PI / 2 + 0.35 });
  const fin = () =>
    extrude(
      [
        [0, 0],
        [2.6, 0.3],
        [3, -3],
        [1.8, -7.5],
        [0.2, -10],
        [-0.9, -8],
        [-0.9, -3.4],
      ],
      0.7,
      0x4a63b8,
      { bevel: 0.22, top: 0x7f9fe4, jitter: 0.07 },
    );
  for (const s of [1, -1]) {
    const p = whalePoint(0.66, s * 1.95);
    parts.push(place(fin(), { x: p.x, y: p.y + 1.2, z: p.z, rx: -s * 1.3, rz: -0.5 }));
  }
  for (let i = 0; i < 46; i++) {
    const u = R.range(0.3, 0.97),
      a = R.range(0.75, 1.45) * (i % 2 ? 1 : -1),
      p = whalePoint(u, a, -0.12),
      k = R.range(0.22, 0.6);
    parts.push(paint(new THREE.IcosahedronGeometry(k, 0), 0xcfe2ff).translate(p.x, p.y, p.z));
  } // 별자리 같은 주근깨
  // 입꼬리(웃는 선)와 볼터치
  for (const s of [1, -1]) {
    for (let i = 0; i < 9; i++) {
      const t = i / 8,
        p = whalePoint(0.985 - t * 0.16, s * (1.98 - Math.sin(t * 1.9) * 0.16 - (t > 0.8 ? 0.13 : 0)), 0.06),
        q = whalePoint(
          0.985 - (t + 0.125) * 0.16,
          s * (1.98 - Math.sin((t + 0.125) * 1.9) * 0.16 - (t > 0.68 ? 0.13 : 0)),
          0.06,
        );
      parts.push(beam(p.toArray(), q.toArray(), 0.17, 0x39407f, 5));
    }
    const b = whalePoint(0.8, s * 1.66, -0.12);
    parts.push(
      place(paint(new THREE.IcosahedronGeometry(1.15, 1).scale(1, 0.8, 0.3), 0xf3a5c8), {
        x: b.x,
        y: b.y,
        z: b.z,
        ry: s > 0 ? 0 : PI,
        rz: 0.4,
      }),
    );
  }
  return { std: merge(parts), body, tail };
}
/** 고래 눈 (중심 기준, +Z를 본다). ball: 눈알, lid: 앞을 덮는 반구 눈꺼풀(뒤로 돌리면 눈이 뜨인다), lash: 잠든 눈 곡선 */
export function whaleEye() {
  return {
    ball: merge([
      ico(1.15, 2, 0x2b2c5e),
      ico(0.36, 1, 0xffffff).translate(0.3, 0.42, 0.95),
      ico(0.18, 1, 0xffffff).translate(-0.3, -0.3, 1.05),
    ]),
    lid: paint(new THREE.SphereGeometry(1.42, 14, 6, 0, 2 * PI, 0, PI * 0.56).rotateX(PI / 2), 0x7f9fec, {
      top: 0xa3bff6,
      jitter: 0.03,
    }),
    lash: merge(
      Array.from({ length: 7 }, (_, i) => {
        const a = PI + 0.35 + (i / 6) * (PI - 0.7),
          b = a + (PI - 0.7) / 6;
        return i < 6
          ? beam(
              [Math.cos(a) * 1.1, Math.sin(a) * 0.6 + 0.2, 1.44 - Math.abs(Math.cos(a)) * 0.55],
              [Math.cos(b) * 1.1, Math.sin(b) * 0.6 + 0.2, 1.44 - Math.abs(Math.cos(b)) * 0.55],
              0.13,
              0x2b2c5e,
            )
          : null;
      }),
    ),
  };
}
