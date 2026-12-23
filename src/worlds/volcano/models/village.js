// 대장간 마을 소품
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { C } from '../palette.js';
import { lathe, beam, arcLine } from './base.js';

const { place, merge, box, cyl, cone, ico, bevelBox, extrude, paint } = LP;

/** 화덕집: 가마처럼 둥근 집. 굴뚝은 뒤쪽 */
export function kilnHouse(o = {}) {
  const { r = 2.6, wall = 0xd99a86, roof = C.copperDark, door = 0x7a4a78, seed = 1 } = o,
    body = [],
    glow = [];
  body.push(cyl(r * 1.08, r * 1.16, 0.5, 10, C.basalt, { jitter: 0.1, seed }));
  body.push(
    lathe(
      [
        [r, 0.4],
        [r * 1.02, r * 0.55],
        [r * 0.9, r * 0.95],
      ],
      10,
      wall,
      { jitter: 0.07, top: 0xf0c0a0, seed },
    ),
  );
  body.push(
    lathe(
      [
        [r * 1.14, r * 0.86],
        [r * 1.02, r * 1.0],
        [r * 0.72, r * 1.34],
        [r * 0.3, r * 1.62],
        [0.01, r * 1.7],
      ],
      10,
      roof,
      { top: C.copper, jitter: 0.08, seed },
    ),
  );
  body.push(cyl(r * 1.14, r * 0.95, 0.12, 10, C.copperDark).translate(0, r * 0.8, 0));
  body.push(
    place(cyl(0.42, 0.55, r * 1.2, 7, C.basalt, { jitter: 0.12, seed }), { x: r * 0.45, y: r * 0.95, z: -r * 0.35 }),
    place(cyl(0.6, 0.5, 0.32, 7, C.copper), { x: r * 0.45, y: r * 2.1, z: -r * 0.35 }),
  );
  // 문과 차양
  const arch = (w, h) => [
    [-w, 0],
    [w, 0],
    [w, h * 0.6],
    [w * 0.7, h * 0.88],
    [0, h],
    [-w * 0.7, h * 0.88],
    [-w, h * 0.6],
  ];
  body.push(
    place(extrude(arch(0.95, 2.1), 0.5, C.basaltDark), { z: r * 0.98, y: 0.25 }),
    place(extrude(arch(0.72, 1.8), 0.24, door, { jitter: 0.1 }), { z: r * 1.12, y: 0.3 }),
    place(ico(0.1, 0, C.brass), { x: 0.4, y: 1.1, z: r * 1.2 }),
  );
  body.push(place(bevelBox(1.9, 0.3, 1, 0.08, C.basalt), { z: r * 1.25 }));
  for (const s of [-1, 1]) {
    const a = s * 0.95,
      x = Math.sin(a) * r,
      z = Math.cos(a) * r;
    body.push(place(cyl(0.52, 0.52, 0.24, 8, C.basaltDark).rotateX(Math.PI / 2), { x, y: r * 0.56, z, ry: a }));
    glow.push(
      place(cyl(0.38, 0.38, 0.3, 8, 0xffd487).rotateX(Math.PI / 2), { x: x * 1.02, y: r * 0.56, z: z * 1.02, ry: a }),
    );
    body.push(
      place(box(0.07, 0.8, 0.12, C.basaltDark).translate(0, -0.4, 0), { x: x * 1.07, y: r * 0.56, z: z * 1.07, ry: a }),
    );
  }
  return { body: merge(body), glow: merge(glow) };
}

/** 거대 모루 (윗면 y≈2.5, 길이 6). 밟고 올라설 수 있다 */
export function giantAnvil() {
  const prof = [
    [-1.5, 0],
    [1.5, 0],
    [1.4, 0.35],
    [0.75, 0.75],
    [0.75, 1.2],
    [1.7, 1.55],
    [2.0, 2.2],
    [-3.4, 2.2],
    [-2.6, 1.75],
    [-1.2, 1.45],
    [-0.75, 1.15],
    [-0.75, 0.75],
    [-1.4, 0.35],
  ];
  return merge([
    place(cyl(2.1, 2.35, 0.5, 10, C.woodDark, { jitter: 0.12 }), {}),
    place(cyl(2.12, 2.12, 0.14, 10, C.brass), { y: 0.2 }),
    place(extrude(prof, 1.5, C.iron, { top: C.ironLight, bevel: 0.1, jitter: 0.05 }), { y: 0.5 }),
    place(
      extrude(
        [
          [-0.7, 0],
          [0.7, 0],
          [0.7, 0.05],
          [-0.7, 0.05],
        ],
        1.3,
        0xc3c9ee,
      ),
      { y: 2.78, x: 0.2 },
    ),
  ]);
}

/** 물레망치: { frame, arm(회전축 원점, 머리는 -X쪽 3.4m) } */
export function tripHammer() {
  const frame = [];
  for (const s of [-1, 1])
    frame.push(
      beam([-0.5, 0, s * 1.0], [0, 4.3, s * 0.75], 0.17, C.wood, 6),
      beam([0.9, 0, s * 1.0], [0, 4.3, s * 0.75], 0.17, C.wood, 6),
      place(box(2, 0.2, 0.32, C.woodDark), { x: 0.2, y: 1.2, z: s * 0.95 }),
    );
  frame.push(
    beam([0, 4.1, -1.05], [0, 4.1, 1.05], 0.16, C.brass, 8),
    place(bevelBox(2.4, 0.4, 2.8, 0.1, C.basalt), { x: 0.2 }),
  );
  const arm = merge([
    beam([1.7, 0, 0], [-3.5, 0, 0], 0.17, C.wood, 6),
    place(bevelBox(1.05, 1.7, 1.05, 0.16, C.iron, { top: C.ironLight }), { x: -3.4, y: -1.25 }),
    place(cyl(0.62, 0.62, 0.2, 8, C.brass), { x: -3.4, y: -0.9 }),
    place(bevelBox(0.7, 0.8, 0.8, 0.1, C.basalt), { x: 1.7, y: -0.4 }),
  ]);
  return { frame: merge(frame), arm };
}

/** 용광로 아저씨: 웃는 얼굴의 큰 화덕 */
export function furnace() {
  const body = [
    cyl(2.9, 3.2, 0.7, 10, C.basalt, { jitter: 0.1 }),
    lathe(
      [
        [2.7, 0.6],
        [2.95, 1.9],
        [2.65, 3.6],
        [1.7, 5],
        [1.05, 5.7],
        [1.0, 7.4],
      ],
      10,
      C.copperDark,
      { top: 0xe09a72, jitter: 0.08 },
    ),
    place(cyl(1.35, 1.1, 0.5, 10, C.brass), { y: 7.2 }),
    place(cyl(3.02, 3.0, 0.3, 10, C.brass), { y: 1.75 }),
    place(cyl(1.85, 2.0, 0.26, 10, C.brass), { y: 4.6 }),
  ];
  const mouth = [
    [-1.35, 0.55],
    [1.35, 0.55],
    [1.25, -0.25],
    [0.7, -0.85],
    [-0.7, -0.85],
    [-1.25, -0.25],
  ];
  body.push(
    place(
      extrude(
        mouth.map(([x, y]) => [x * 1.22, y * 1.22]),
        0.5,
        C.basaltDark,
      ),
      { y: 2.2, z: 2.72 },
    ),
  );
  for (let i = -1; i <= 1; i++) body.push(place(box(0.16, 1.2, 0.16, C.char), { x: i * 0.62, y: 1.45, z: 3.08 }));
  for (const s of [-1, 1])
    body.push(
      place(arcLine(0.42, 0.11, 1, C.char), { x: s * 0.95, y: 3.45, z: 2.62, rx: -0.2, ry: s * 0.3 }),
      place(cyl(0.3, 0.3, 0.12, 7, C.coral).rotateX(Math.PI / 2), { x: s * 1.55, y: 3.15, z: 2.42, ry: s * 0.6 }),
    );
  for (const s of [-1, 1])
    body.push(
      beam([s * 2.6, 1.2, 0.4], [s * 3.7, 1.2, 0.6], 0.32, C.copper, 7),
      beam([s * 3.7, 1.2, 0.6], [s * 3.7, 3.1, 0.6], 0.32, C.copper, 7),
      place(ico(0.42, 1, C.copper), { x: s * 3.7, y: 1.2, z: 0.6 }),
      place(cyl(0.5, 0.36, 0.3, 7, C.brass), { x: s * 3.7, y: 3.1, z: 0.6 }),
    );
  return { body: merge(body), glow: place(extrude(mouth, 0.34, 0xf26a24, { top: 0xffc35a }), { y: 2.2, z: 2.86 }) };
}

/** 크리스탈 가로등 */
export function crystalLamp(h = 3.2) {
  const body = [
    cyl(0.34, 0.5, 0.3, 6, C.basalt),
    cyl(0.1, 0.16, h, 6, C.char).translate(0, 0.2, 0),
    place(cyl(0.42, 0.24, 0.16, 6, C.brass), { y: h }),
    place(cone(0.5, 0.42, 6, C.copper), { y: h + 0.98 }),
  ];
  for (let i = 0; i < 3; i++)
    body.push(
      place(box(0.06, 0.9, 0.06, C.brass), { x: Math.cos(i * 2.1) * 0.36, z: Math.sin(i * 2.1) * 0.36, y: h + 0.12 }),
    );
  return {
    body: merge(body),
    glow: place(paint(new THREE.OctahedronGeometry(0.3), C.mint, { top: C.mintTop, jitter: 0.12 }), {
      y: h + 0.56,
      sy: 1.35,
    }),
  };
}

/** 황동 파이프(꺾은선)와 밸브 핸들 */
export function pipe(pts, r = 0.26) {
  const parts = [];
  for (let i = 0; i < pts.length - 1; i++) parts.push(beam(pts[i], pts[i + 1], r, C.copper, 7));
  for (const p of pts) parts.push(place(ico(r * 1.35, 1, C.brass), { x: p[0], y: p[1], z: p[2] }));
  return merge(parts);
}

/** 증기 배출구: 황동 테를 두른 파이프. r=안쪽 반지름, 발판 높이 거의 없음 */
export function steamVent(r = 2) {
  const parts = [
    cyl(r * 1.05, r * 1.25, 0.22, 12, C.basalt, { jitter: 0.1 }),
    paint(new THREE.TorusGeometry(r * 0.98, 0.17, 5, 14).rotateX(Math.PI / 2).translate(0, 0.26, 0), C.brass),
    place(cyl(r * 0.88, r * 0.88, 0.06, 12, 0xffd9b8), { y: 0.2 }),
  ];
  for (let i = -2; i <= 2; i++)
    parts.push(
      place(box(0.14, 0.12, Math.sqrt(Math.max(0.1, 0.78 - (i * 0.36) ** 2)) * r * 2, C.char), {
        x: i * 0.36 * r,
        y: 0.24,
      }),
    );
  for (let i = 0; i < 8; i++)
    parts.push(
      place(ico(0.12, 0, C.cream), { x: Math.cos(i * 0.785) * r * 0.98, y: 0.42, z: Math.sin(i * 0.785) * r * 0.98 }),
    );
  return merge(parts);
}

/** 작은 소품: 통, 상자, 곡괭이, 삽, 이정표 깃발 */
export const barrel = () =>
  merge([
    lathe(
      [
        [0.42, 0],
        [0.56, 0.35],
        [0.56, 0.75],
        [0.42, 1.1],
        [0.01, 1.1],
      ],
      8,
      C.wood,
      { jitter: 0.12 },
    ),
    cyl(0.57, 0.57, 0.1, 8, C.brass).translate(0, 0.24, 0),
    cyl(0.57, 0.57, 0.1, 8, C.brass).translate(0, 0.76, 0),
  ]);

export function banner(h = 5, color = C.ember) {
  return {
    pole: merge([
      cyl(0.09, 0.14, h, 6, C.char),
      place(ico(0.2, 0, C.brass), { y: h + 0.1 }),
      beam([0, h - 0.3, 0], [1.3, h - 0.3, 0], 0.06, C.char),
    ]),
    flag: place(
      merge([
        extrude(
          [
            [0, 0],
            [1.2, 0],
            [1.2, -2.1],
            [0.6, -1.6],
            [0, -2.1],
          ],
          0.05,
          color,
          { jitter: 0.04 },
        ),
        extrude(
          [
            [0.6, -0.3],
            [0.9, -0.85],
            [0.6, -1.15],
            [0.3, -0.85],
          ],
          0.1,
          C.cream,
        ),
      ]),
      { y: h - 0.35 },
    ),
  };
}
