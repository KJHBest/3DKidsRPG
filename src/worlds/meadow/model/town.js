// 마을 광장과 농장, 경주장에 쓰는 큰 소품
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { PAL, TAU, lathe, tube } from './shape.js';

const { place, merge, box, cyl, cone, ico, bevelBox, extrude, rng } = LP;
const ring = (n, fn) => Array.from({ length: n }, (_, i) => fn((i / n) * TAU, i));

/** 세 단짜리 꽃 분수. {stone, water(납작한 물)} */
export function fountain() {
  const stone = merge([
    lathe(
      [
        [4.3, 0],
        [4.4, 0.5],
        [4.1, 0.85],
        [3.7, 0.85],
        [3.5, 0.3],
        [0, 0.3],
      ],
      12,
      0xf2dfc4,
      { jitter: 0.04 },
    ),
    lathe(
      [
        [0.9, 0.2],
        [0.55, 0.9],
        [0.5, 1.7],
        [1.9, 2.25],
        [2.05, 2.5],
        [1.8, 2.5],
        [0.4, 2.2],
      ],
      10,
      0xf7e6cf,
      { jitter: 0.04 },
    ),
    lathe(
      [
        [0.36, 2.2],
        [0.28, 3.2],
        [1.05, 3.6],
        [1.15, 3.8],
        [0.9, 3.8],
        [0.2, 3.6],
      ],
      9,
      0xfff0dc,
    ),
    ...ring(12, (a, i) =>
      place(bevelBox(1.5, 0.32, 0.8, 0.08, i % 2 ? 0xffc9b8 : 0xffe3b4), {
        x: Math.sin(a) * 4.05,
        z: Math.cos(a) * 4.05,
        y: 0.72,
        ry: a,
      }),
    ),
    ...ring(6, (a, i) =>
      place(ico(0.34, 0, [PAL.coral, 0xffdf74, PAL.pink][i % 3]), {
        x: Math.sin(a) * 1.96,
        z: Math.cos(a) * 1.96,
        y: 2.5,
        sy: 0.7,
      }),
    ),
    place(ico(0.5, 1, PAL.coral), { y: 4.2 }),
    ...ring(5, (a) => place(ico(0.42, 0, PAL.pink), { x: Math.sin(a) * 0.55, z: Math.cos(a) * 0.55, y: 4, sy: 0.5 })),
  ]);
  const water = merge([
    cyl(3.75, 3.75, 0.06, 12, 0x7fe0f2).translate(0, 0.52, 0),
    cyl(1.8, 1.8, 0.05, 10, 0x9beaf5).translate(0, 2.36, 0),
    cyl(0.9, 0.9, 0.05, 9, 0xb8f3f8).translate(0, 3.68, 0),
  ]);
  return { stone, water };
}
/** 줄무늬 천막 가게. kind: 'fruit' | 'flower' | 'bread' */
export function stall(kind = 'fruit', c1 = PAL.coral, c2 = PAL.cream) {
  const parts = [
    bevelBox(4.2, 1, 1.6, 0.08, PAL.woodLight).translate(0, 0, 0.9),
    box(4.3, 0.12, 1.75, c2).translate(0, 1, 0.9),
    box(3.6, 1.6, 0.14, PAL.wood).translate(0, 0, -0.95),
  ];
  for (const x of [-2, 2])
    for (const z of [-1, 1.6]) parts.push(cyl(0.09, 0.11, z > 0 ? 2.9 : 3.5, 6, PAL.wood).translate(x, 0, z));
  for (let i = 0; i < 7; i++) {
    const x = -2.1 + i * 0.7;
    const c = i % 2 ? c2 : c1;
    parts.push(place(bevelBox(0.69, 0.12, 3.6, 0.03, c), { x, y: 3.2, z: 0.35, rx: 0.2 }));
    parts.push(place(cone(0.36, 0.42, 4, c), { x, y: 2.86, z: 2.12, rx: Math.PI, ry: Math.PI / 4 }));
  }
  const R = rng(kind.length);
  const goods = {
    fruit: [0xff6f61, 0xffb347, 0xb7e05a],
    flower: [PAL.pink, 0xffdf74, 0xc9b4f5],
    bread: [0xe2a45c, 0xf0c27a, 0xd98e4e],
  }[kind];
  for (let k = 0; k < 3; k++) {
    const x = -1.35 + k * 1.35;
    parts.push(place(box(1.1, 0.26, 1, PAL.straw), { x, y: 1.1, z: 0.95, rx: 0.16 }));
    for (let i = 0; i < 6; i++)
      parts.push(
        place(ico(R.range(0.16, 0.22), 0, goods[k]), {
          x: x - 0.34 + (i % 3) * 0.34,
          y: 1.46 - Math.floor(i / 3) * 0.08,
          z: 0.72 + Math.floor(i / 3) * 0.42,
          sy: kind === 'bread' ? 0.7 : 1,
        }),
      );
  }
  return merge(parts);
}
/** 농장 헛간: 빨간 벽, 크림 테두리, 둥근 지붕 */
export function barn() {
  const roof = [
    [-3.6, 3.6],
    [-3, 5.4],
    [-1.4, 6.8],
    [0, 7.2],
    [1.4, 6.8],
    [3, 5.4],
    [3.6, 3.6],
  ];
  const wall = [
    [-3.2, 0],
    [3.2, 0],
    [3.2, 3.8],
    [2.7, 5.2],
    [1.2, 6.5],
    [0, 6.8],
    [-1.2, 6.5],
    [-2.7, 5.2],
    [-3.2, 3.8],
  ];
  const parts = [extrude(wall, 7.6, 0xe5685c, { jitter: 0.04 })];
  for (let i = 0; i < roof.length - 1; i++) {
    const [ax, ay] = roof[i];
    const [bx, by] = roof[i + 1];
    const len = Math.hypot(bx - ax, by - ay) + 0.3;
    parts.push(
      place(bevelBox(len, 0.34, 9, 0.08, i % 2 ? 0x8d7bb8 : 0x9c8ac6), {
        x: (ax + bx) / 2,
        y: (ay + by) / 2,
        z: 0,
        rz: Math.atan2(by - ay, bx - ax),
      }),
    );
  }
  for (const s of [-1, 1]) {
    parts.push(
      place(box(1.5, 3.4, 0.16, 0xd2564e), { x: s * 0.78, z: 3.86 }),
      place(box(1.5, 0.2, 0.22, PAL.cream), { x: s * 0.78, y: 0.1, z: 3.9 }),
      place(box(1.5, 0.2, 0.22, PAL.cream), { x: s * 0.78, y: 3.2, z: 3.9 }),
    );
    parts.push(
      place(box(0.2, 3.7, 0.22, PAL.cream), { x: s * 0.78, y: 0, z: 3.92, rz: s * 0.4 }),
      place(box(0.24, 3.8, 0.26, PAL.cream), { x: s * 3.1, y: 0, z: 3.8 }),
    );
  }
  parts.push(
    place(cyl(0.8, 0.8, 0.2, 10, PAL.cream).rotateX(Math.PI / 2), { y: 5, z: 3.78 }),
    place(cyl(0.58, 0.58, 0.24, 10, PAL.window).rotateX(Math.PI / 2), { y: 5, z: 3.8 }),
  );
  return merge(parts);
}
/** 경주장 출발 문: 체크무늬 띠와 깃발 */
export function raceArch(w = 13) {
  const parts = [];
  for (const s of [-1, 1])
    parts.push(
      cyl(0.34, 0.5, 6, 8, PAL.cream).translate((s * w) / 2, 0, 0),
      cyl(0.42, 0.42, 0.6, 8, PAL.coral).translate((s * w) / 2, 2, 0),
      place(cone(0.6, 1.1, 7, 0xffc94d), { x: (s * w) / 2, y: 6 }),
    );
  const n = 13;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 2; j++)
      parts.push(
        box(w / n, 0.72, 0.4, (i + j) % 2 ? 0xffffff : 0x4b4a78).translate(
          -w / 2 + ((i + 0.5) * w) / n,
          4.3 + j * 0.72,
          0,
        ),
      );
  parts.push(
    place(
      extrude(
        [
          [-0.9, 0],
          [0, 2.4],
          [0.9, 0],
          [0, 0.5],
        ],
        0.5,
        0xff9a4d,
        { jitter: 0.05 },
      ).rotateZ(Math.PI),
      { y: 8.4 },
    ),
  );
  parts.push(
    place(ico(0.5, 0, 0x7fd35c), { y: 8.3, sy: 1.4 }),
    place(ico(0.4, 0, 0x7fd35c), { x: 0.5, y: 8.2 }),
    place(ico(0.4, 0, 0x7fd35c), { x: -0.5, y: 8.2 }),
  );
  return merge(parts);
}
/** 하늘에 뜬 연. 앞이 +Z, 꼬리가 아래로 */
export function kite(a, b) {
  const face = (pts, c) => extrude(pts, 0.05, c);
  const parts = [
    face(
      [
        [0, 0],
        [0, 1.5],
        [-1.1, 0.4],
      ],
      a,
    ),
    face(
      [
        [0, 0],
        [1.1, 0.4],
        [0, 1.5],
      ],
      b,
    ),
    face(
      [
        [0, 0],
        [-1.1, 0.4],
        [0, -1.7],
      ],
      b,
    ),
    face(
      [
        [0, 0],
        [0, -1.7],
        [1.1, 0.4],
      ],
      a,
    ),
  ];
  for (let i = 0; i < 6; i++)
    parts.push(
      place(cone(0.2, 0.42, 3, i % 2 ? a : b), { x: Math.sin(i * 1.1) * 0.35, y: -2.2 - i * 0.6, rz: 1.5 + i }),
    );
  return merge(parts);
}
/** 꼬마 깃발 줄: a → b, 축 늘어지며 */
export function bunting(a, b, n = 12, colors = [PAL.coral, 0xffdf74, 0x8fd3f0, PAL.pink, 0xa7e08a]) {
  const A = new THREE.Vector3(...a);
  const B = new THREE.Vector3(...b);
  const at = (t) =>
    new THREE.Vector3().lerpVectors(A, B, t).setY(A.y + (B.y - A.y) * t - Math.sin(t * Math.PI) * 1.4);
  const ry = Math.atan2(B.x - A.x, B.z - A.z) + Math.PI / 2;
  const line = tube(
    Array.from({ length: 7 }, (_, i) => at(i / 6).toArray()),
    0.035,
    12,
    3,
    0xf6ead2,
  );
  return merge([
    line,
    ...Array.from({ length: n }, (_, i) => {
      const p = at((i + 0.5) / n);
      return place(
        extrude(
          [
            [-0.32, 0],
            [0.32, 0],
            [0, -0.7],
          ],
          0.04,
          colors[i % colors.length],
        ),
        { x: p.x, y: p.y, z: p.z, ry },
      );
    }),
  ]);
}
