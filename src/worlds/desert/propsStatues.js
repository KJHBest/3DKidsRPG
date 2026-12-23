// 석상: 스핑크스와 고양이 수호상
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { C, TAU, at, limb, mirror, tris } from './geo.js';

/** 파라오 두건 줄무늬 날개(양옆). 층마다 금/청록 */
function nemesWings({ top, bottom, inner, wTop, wBot, d, n, worn = 0, seed = 1 }) {
  const R = LP.rng(seed),
    p = [];
  for (const s of [-1, 1])
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1),
        hh = (top - bottom) / n,
        w = LP.lerp(wBot, wTop, Math.pow(t, 0.8)),
        dy = bottom + i * hh;
      if (R() < worn && i > 1) continue;
      p.push(
        at(
          LP.bevelBox(w - inner, hh * 0.98, d * (1 - t * 0.25), 0.12, i % 2 ? C.teal : C.gold, {
            jitter: 0.09,
            seed: i,
          }),
          { x: s * (inner + (w - inner) / 2), y: dy },
        ),
      );
    }
  return p;
}
/** 거대한 스핑크스 슬라임 (폭 16, 높이 13). sleepy=꾸벅꾸벅 조는 쪽 */
export function sphinx({ sleepy = false, seed = 1 } = {}) {
  const st = { top: C.stoneHi, jitter: 0.07, seed },
    parts = [];
  parts.push(LP.bevelBox(14.2, 1.1, 30, 0.35, C.stoneLo, { up: C.stone, jitter: 0.09 }).translate(0, 0, -7)); // 받침
  // 슬라임 몸통이자 얼굴
  const dome = LP.roughen(new THREE.IcosahedronGeometry(6, 3), 0.12, seed);
  {
    const p = dome.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) < -2.2) p.setY(i, -2.2 + (p.getY(i) + 2.2) * 0.35);
  }
  dome.scale(1, 1.08, 0.94);
  dome.computeVertexNormals();
  parts.push(LP.paint(dome.translate(0, 4.6, 0), C.stone, { ...st, jitter: 0.05 }));
  // 두건: 이마 위 모자 + 옆 날개
  const cap = new THREE.SphereGeometry(6.42, 20, 12).scale(1, 1.08, 0.97),
    q = cap.toNonIndexed().attributes.position,
    bands = [[], []];
  for (let i = 0; i < q.count; i += 3) {
    const c = [0, 1, 2].map((k) => [q.getX(i + k), q.getY(i + k), q.getZ(i + k)]),
      y = (c[0][1] + c[1][1] + c[2][1]) / 3,
      z = (c[0][2] + c[1][2] + c[2][2]) / 3;
    if (y > 1.6 + z * 0.42) bands[Math.floor((y + 7) / 0.95) % 2].push(...c);
  }
  bands.forEach(
    (v, i) =>
      v.length && parts.push(tris(v, i ? C.teal : C.gold, { jitter: 0.09, seed: i + seed }).translate(0, 4.6, 0)),
  );
  parts.push(
    ...nemesWings({ top: 9.4, bottom: 1.0, inner: 4.7, wTop: 6.3, wBot: 8.2, d: 3.6, n: 9, worn: 0.06, seed }),
  );
  parts.push(at(LP.torus(4.55, 0.42, 5, 14, C.goldHi, { jitter: 0.05 }), { y: 8.0, z: 1.9, rx: 1.18, sy: 0.92 })); // 이마 띠
  parts.push(
    at(LP.cyl(1, 1.1, 0.5, 8, C.goldHi), { y: 8.7, z: 5.15, rx: 1.15 }),
    at(LP.ico(0.72, 0, C.ruby), { y: 9.0, z: 5.75, ry: 0.4 }),
  );
  // 얼굴
  const F = (y) => 5.75 * Math.sqrt(Math.max(0, 1 - ((y - 4.6) / 6.6) ** 2));
  for (const s of [-1, 1]) {
    if (sleepy)
      parts.push(
        at(LP.paint(new THREE.TorusGeometry(0.95, 0.2, 5, 8, Math.PI), C.dark), {
          x: s * 2.05,
          y: 6.0,
          z: F(5.6) - 0.62,
          rz: Math.PI,
          ry: s * 0.36,
        }),
      );
    else
      parts.push(
        at(LP.ico(1.05, 2, 0x4a2b4e), { x: s * 2.05, y: 5.9, z: F(5.9) - 0.72, sy: 1.2, sz: 0.55, ry: s * 0.36 }),
        LP.ico(0.34, 1, 0xfff6e0).translate(s * 2.05 - 0.28, 6.4, F(5.9) - 0.12),
      );
    parts.push(
      at(
        LP.extrude(
          [
            [0, 0.25],
            [2.1, -0.5],
            [2.0, -0.85],
            [0, -0.2],
          ].map(([x, y]) => [x * s, y]),
          0.4,
          C.tealLo,
        ),
        { x: s * 2.75, y: 5.4, z: F(5.4) - 1.15, ry: s * 0.75 },
      ),
    ); // 눈꼬리 화장
    parts.push(
      at(LP.ico(0.72, 1, 0xf08a6c), { x: s * 3.15, y: 4.2, z: F(4.2) - 1.15, sz: 0.4, sy: 0.7, ry: s * 0.55 }),
    );
  }
  parts.push(
    at(LP.paint(new THREE.TorusGeometry(0.72, 0.17, 5, 8, Math.PI), C.dark), {
      y: 4.75,
      z: F(4.4) - 0.1,
      rz: Math.PI,
      rx: 0.05,
    }),
    at(LP.bevelBox(1.0, 1.7, 0.8, 0.2, C.teal, { top: C.gold }), { y: 1.5, z: F(2) - 0.1 }),
  );
  // 사자 몸과 앞발
  parts.push(
    LP.paint(
      LP.roughen(new THREE.IcosahedronGeometry(5, 2).scale(0.98, 0.98, 2.0), 0.12, seed + 3).translate(0, 4.4, -11),
      C.stone,
      st,
    ),
    LP.paint(
      LP.roughen(new THREE.IcosahedronGeometry(3.2, 1).scale(0.7, 1, 1.2), 0.1, seed).translate(3.6, 3.4, -16),
      C.stone,
      st,
    ),
    LP.paint(
      LP.roughen(new THREE.IcosahedronGeometry(3.2, 1).scale(0.7, 1, 1.2), 0.1, seed).translate(-3.6, 3.4, -16),
      C.stone,
      st,
    ),
  );
  parts.push(
    limb(
      [
        [1, 3, -20.4],
        [5.4, 2, -20.6],
        [6.2, 1.9, -16],
        [6.0, 2.0, -12.5],
      ],
      0.6,
      0.8,
      C.stone,
      { n: 10 },
    ),
    LP.ico(1.05, 1, C.gold).translate(6.0, 2.1, -12),
  );
  for (const s of [-1, 1]) {
    parts.push(
      at(LP.bevelBox(3.1, 2.3, 8.4, 0.5, C.stone, { ...st, up: C.stoneHi }), { x: s * 3.5, y: 1.0, z: 5.0 }),
      LP.box(3.2, 0.55, 0.9, C.teal).translate(s * 3.5, 2.86, 4.2),
    );
    for (let i = 0; i < 3; i++)
      parts.push(
        LP.paint(new THREE.IcosahedronGeometry(0.78, 1).scale(0.72, 0.95, 1.1), C.stoneHi, { jitter: 0.06 }).translate(
          s * 3.5 + (i - 1) * 0.98,
          1.9,
          9.1,
        ),
      );
  }
  return LP.merge(parts);
}
/** 스핑크스 충돌체: 다리와 몸통만 단순한 상자로 */
export const sphinxCollider = () =>
  LP.merge([
    LP.box(14.2, 1.1, 30, 0).translate(0, 0, -7),
    LP.box(16.2, 13, 4, 0).translate(0, 0, 0),
    LP.box(10.4, 11, 9, 0),
    LP.box(10, 9, 22, 0).translate(0, 0, -11),
    ...mirror((s) => LP.box(3.1, 2.4, 9.4, 0).translate(s * 3.5, 1, 5.2)),
  ]);
/** 두건을 쓴 수호 슬라임 석상 (높이 약 3.6) */
export function guardian({ seed = 1, gold = false } = {}) {
  const st = gold ? C.gold : C.stone,
    hi = gold ? C.goldHi : C.stoneHi,
    p = [
      LP.bevelBox(2.6, 0.7, 2.6, 0.14, C.stoneLo, { up: C.stone }),
      LP.box(2.66, 0.2, 2.66, C.teal).translate(0, 0.28, 0),
    ];
  p.push(
    LP.paint(new THREE.IcosahedronGeometry(1.15, 2).scale(1, 1, 0.92).translate(0, 1.72, 0), st, { top: hi, seed }),
  );
  const cap = new THREE.SphereGeometry(1.24, 12, 8, 0, TAU, 0, 1.15).scale(1, 1, 0.94);
  cap.rotateX(-0.35);
  p.push(
    LP.paint(cap.translate(0, 1.74, 0), C.teal),
    ...nemesWings({ top: 2.5, bottom: 0.72, inner: 0.85, wTop: 1.2, wBot: 1.55, d: 0.8, n: 6, seed }),
  );
  p.push(
    at(LP.torus(0.92, 0.1, 4, 12, C.goldHi), { y: 2.42, z: 0.32, rx: 1.2 }),
    at(LP.ico(0.2, 0, C.ruby), { y: 2.6, z: 1.12 }),
  );
  for (const s of [-1, 1])
    p.push(
      at(LP.ico(0.17, 1, 0x4a2b4e), { x: s * 0.4, y: 1.9, z: 0.98, sz: 0.5, sy: 1.25 }),
      at(LP.ico(0.14, 0, 0xf08a6c), { x: s * 0.66, y: 1.6, z: 0.88, sz: 0.4 }),
    );
  p.push(at(LP.paint(new THREE.TorusGeometry(0.14, 0.04, 4, 6, Math.PI), C.dark), { y: 1.68, z: 1.08, rz: Math.PI }));
  p.push(
    at(LP.cyl(0.06, 0.06, 2.4, 5, C.gold), { x: 1.35, y: 0.7, z: 0.7 }),
    at(LP.torus(0.24, 0.07, 4, 8, C.gold), { x: 1.35, y: 3.25, z: 0.7 }),
  );
  return LP.merge(p);
}
/** 상형문자: 눈·물결·별·슬라임·불꽃을 납작한 조각으로 */
