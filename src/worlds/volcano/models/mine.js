// 광산 소품
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { C } from '../palette.js';
import { beam } from './base.js';
import { mintCrystal } from './nature.js';

const { place, merge, box, cyl, ico, bevelBox, extrude, paint, rng } = LP;

/** 광차. load: 'ore' | 'coal' | null. 바퀴 바닥 y=0 */
export function minecart(o = {}) {
  const { load = 'ore', color = C.copper, seed = 1 } = o,
    R = rng(seed),
    body = [],
    glow = [];
  body.push(
    place(
      extrude(
        [
          [-0.85, 0],
          [0.85, 0],
          [1.15, 1.05],
          [-1.15, 1.05],
        ],
        1.35,
        color,
        { bevel: 0.05, jitter: 0.08 },
      ),
      { y: 0.5 },
    ),
    place(bevelBox(2.55, 0.18, 1.7, 0.05, C.brass), { y: 1.5 }),
    place(box(1.9, 0.18, 0.9, C.char), { y: 0.36 }),
  );
  for (const x of [-0.6, 0.6])
    for (const s of [-1, 1])
      body.push(
        place(cyl(0.34, 0.34, 0.16, 9, C.iron).rotateX(Math.PI / 2), { x, y: 0.34, z: s * 0.66 }),
        place(cyl(0.13, 0.13, 0.22, 6, C.brass).rotateX(Math.PI / 2), { x, y: 0.34, z: s * 0.68 }),
      );
  for (const s of [-1, 1])
    for (const x of [-0.7, 0, 0.7]) body.push(place(ico(0.09, 0, C.brass), { x, y: 1.05, z: s * 0.76 }));
  if (load === 'ore') {
    body.push(place(LP.rock(0.72, C.basalt, { seed }), { y: 1.35, sx: 1.2 }));
    for (let i = 0; i < 3; i++)
      glow.push(
        place(mintCrystal({ h: R.range(0.8, 1.2), n: 3, seed: seed + i }), {
          x: (i - 1) * 0.55,
          y: 1.6,
          z: R.range(-0.25, 0.25),
          rz: (1 - i) * 0.3,
        }),
      );
  }
  if (load === 'coal')
    for (let i = 0; i < 6; i++)
      body.push(
        place(ico(R.range(0.28, 0.42), 0, i % 3 ? C.char : 0x57456e, { seed: i }), {
          x: R.range(-0.8, 0.8),
          y: 1.6,
          z: R.range(-0.4, 0.4),
          ry: i,
        }),
      );
  return { body: merge(body), glow: glow.length ? merge(glow) : null };
}

/** 폴리라인 [[x,y,z],...] 을 따라 침목과 레일. 월드 좌표 그대로 만든다 */
export function rails(pts, o = {}) {
  const parts = [],
    gauge = 0.66;
  let carry = 0;
  const v = pts.map((p) => new THREE.Vector3(...p));
  for (let i = 0; i < v.length - 1; i++) {
    const a = v[i],
      c = v[i + 1],
      d = c.clone().sub(a),
      L = d.length(),
      ry = Math.atan2(-d.z, d.x),
      nx = -Math.sin(ry),
      nz = -Math.cos(ry);
    for (const s of [-1, 1])
      parts.push(
        beam(
          [a.x + nx * s * gauge, a.y + 0.2, a.z + nz * s * gauge],
          [c.x + nx * s * gauge, c.y + 0.2, c.z + nz * s * gauge],
          0.07,
          C.ironLight,
          4,
        ),
      );
    for (; carry < L; carry += o.gap ?? 0.95) {
      const p = a.clone().addScaledVector(d, carry / L);
      parts.push(
        place(box(0.34, 0.14, 2, C.woodDark, { jitter: 0.15, seed: carry * 9 + i }), { x: p.x, y: p.y, z: p.z, ry }),
      );
    }
    carry -= L;
  }
  return merge(parts);
}

/** 권양탑: 높이 11m 나무 탑. 꼭대기 바퀴는 wheel()로 따로 */
export function headframe() {
  const p = [],
    T = 10.2;
  for (const x of [-1, 1])
    for (const z of [-1, 1]) p.push(beam([x * 2.5, 0, z * 2.2], [x * 0.9, T, z * 0.9], 0.24, C.wood, 6));
  for (const [y, k] of [
    [2.6, 0.755],
    [5.4, 0.48],
    [8, 0.22],
  ]) {
    const w = 0.9 + 1.6 * k,
      d = 0.9 + 1.3 * k;
    for (const z of [-1, 1]) {
      p.push(beam([-w, y, z * d], [w, y, z * d], 0.14, C.woodDark));
      if (y > 3) p.push(beam([-w * 1.15, y - 2.6, z * d * 1.15], [w, y, z * d], 0.09, C.brass));
    }
    for (const x of [-1, 1]) p.push(beam([x * w, y, -d], [x * w, y, d], 0.14, C.woodDark));
  }
  p.push(
    place(bevelBox(2.9, 0.3, 2.6, 0.08, C.woodDark), { y: T }),
    place(
      extrude(
        [
          [-2, 0],
          [2, 0],
          [0, 1.5],
        ],
        3.2,
        C.copperDark,
        { top: C.copper, jitter: 0.1 },
      ),
      { y: T + 3.1 },
    ),
  );
  for (const x of [-1, 1])
    for (const z of [-1, 1]) p.push(beam([x * 1.25, T, z * 1.1], [x * 1.25, T + 3.2, z * 1.1], 0.12, C.wood));
  return merge(p);
}

/** 살이 달린 큰 바퀴 (중심 기준, XY평면) */
export function wheel(r = 1.3, color = C.brass) {
  const p = [
    paint(new THREE.TorusGeometry(r, 0.13, 5, 14), color),
    cyl(0.24, 0.24, 0.5, 7, C.iron)
      .translate(0, -0.25, 0)
      .rotateX(Math.PI / 2),
  ];
  for (let i = 0; i < 3; i++)
    p.push(
      beam(
        [Math.cos(i * 1.047) * r, Math.sin(i * 1.047) * r, 0],
        [-Math.cos(i * 1.047) * r, -Math.sin(i * 1.047) * r, 0],
        0.07,
        C.wood,
      ),
    );
  return merge(p);
}

/** 삭도 기둥: 높이 h, 꼭대기 좌우 팔 */
export function pylon(h = 8) {
  const p = [bevelBox(1.8, 0.6, 1.8, 0.12, C.basalt)];
  for (const s of [-1, 1]) p.push(beam([s * 0.75, 0.4, 0], [s * 0.22, h, 0], 0.18, C.wood, 6));
  for (let y = 1.8; y < h - 1; y += 1.8) p.push(beam([-0.7, y, 0], [0.7, y, 0], 0.1, C.woodDark));
  p.push(beam([-3.6, h, 0], [3.6, h, 0], 0.17, C.woodDark, 6));
  for (const s of [-1, 1])
    p.push(
      place(cyl(0.36, 0.36, 0.2, 8, C.brass).rotateX(Math.PI / 2), { x: s * 3, y: h + 0.32 }),
      beam([s * 3, h, 0], [0, h - 1.6, 0], 0.09, C.brass),
    );
  return merge(p);
}

export const pickaxe = () =>
  merge([
    beam([0, 0, 0], [0, 1.9, 0], 0.08, C.wood),
    extrude(
      [
        [-0.95, -0.22],
        [-0.4, 0.14],
        [0.4, 0.14],
        [0.95, -0.22],
        [0.4, -0.06],
        [-0.4, -0.06],
      ],
      0.16,
      C.ironLight,
    ).translate(0, 1.75, 0),
  ]);
