// 동물 모양. +Z가 앞
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { P, PI, TAU, geoFrom, lathe, limb, surface } from './shape.js';

/** 착한 악어 몸통(머리 +Z, 등 윗면 y=0, 길이 약 6). 꼬리는 따로 흔든다 */
export function crocBody() {
  const c = 0x4f9e5c,
    t = 0x86cc6a,
    p = [];
  p.push(LP.bevelBox(2.5, 0.95, 3.8, 0.28, c, { up: t }).translate(0, -0.95, -0.4)); // 몸
  p.push(LP.bevelBox(1.75, 0.5, 2.3, 0.18, c, { up: t }).translate(0, -0.62, 2.2)); // 윗턱
  p.push(LP.bevelBox(1.6, 0.28, 2.15, 0.1, 0xf4e6b0).translate(0, -0.92, 2.15));
  for (const s of [-1, 1]) {
    p.push(
      LP.ico(0.36, 1, t).translate(s * 0.55, 0.06, 1.35),
      LP.ico(0.27, 1, 0xffffff).translate(s * 0.55, 0.2, 1.52),
      LP.ico(0.15, 1, 0x1d2a33).translate(s * 0.55, 0.24, 1.74),
      LP.ico(0.16, 0, t).translate(s * 0.4, -0.12, 3.15),
    );
    p.push(LP.place(LP.ico(0.2, 0, 0xff9fb8), { x: s * 0.86, y: -0.28, z: 2.0, sx: 0.4 }));
    for (let i = 0; i < 4; i++)
      p.push(LP.place(LP.cone(0.08, 0.2, 4, 0xffffff), { x: s * 0.82, y: -0.6, z: 1.7 + i * 0.42, rx: PI }));
    for (const z of [-1.7, 0.7]) p.push(LP.place(LP.ico(0.42, 0, c), { x: s * 1.35, y: -0.65, z, sy: 0.6 }));
  }
  for (let i = 0; i < 4; i++)
    for (const s of [-1, 1])
      p.push(LP.place(LP.cone(0.17, 0.26, 4, 0x3a8052), { x: s * 0.95, y: -0.08, z: -1.9 + i * 0.85 }));
  return LP.merge(p);
}
export function crocTail() {
  const p = [
    limb(
      [
        [0, -0.4, 0],
        [0, -0.42, -1.2],
        [0, -0.3, -2.4],
      ],
      0.72,
      0.12,
      0x4f9e5c,
      { sides: 6, seg: 4, up: 0x86cc6a },
    ),
  ];
  for (let i = 0; i < 4; i++) p.push(LP.cone(0.16, 0.34, 4, 0x3a8052).translate(0, 0.12 - i * 0.1, -0.35 - i * 0.5));
  return LP.merge(p);
}
/** 물놀이하는 카피바라 [std]. +Z를 본다 */
export function capybara() {
  const c = 0xb98458,
    d = 0x8f6242,
    p = [
      LP.bevelBox(1.15, 1.05, 1.9, 0.3, c, { top: 0xd3a070 }).translate(0, 0.3, 0),
      LP.bevelBox(0.85, 0.8, 1.05, 0.22, c, { top: 0xd3a070 }).translate(0, 0.85, 1.2),
      LP.bevelBox(0.7, 0.5, 0.35, 0.12, d).translate(0, 0.86, 1.66),
    ];
  for (const s of [-1, 1]) {
    p.push(
      LP.ico(0.15, 0, d).translate(s * 0.32, 1.7, 0.95),
      LP.box(0.2, 0.05, 0.06, 0x3a2a2a).translate(s * 0.37, 1.36, 1.72 - 0.02),
      LP.ico(0.05, 0, 0x3a2a2a).translate(s * 0.14, 1.2, 1.85),
    );
    for (const z of [-0.6, 0.6]) p.push(LP.cyl(0.17, 0.2, 0.4, 5, d).translate(s * 0.38, 0, z));
  }
  p.push(
    LP.ico(0.24, 1, 0xffa02e).translate(0, 1.88, 1.1),
    LP.place(LP.ico(0.1, 0, 0x5fbf57), { y: 2.1, x: 0.06, z: 1.1, sy: 0.4 }),
  ); // 머리 위 귤
  return LP.merge(p);
}
/** 거북섬 등껍질(반지름 r). 윗면은 완만한 돔 [std] */
export function turtleShell(r = 5) {
  const p = [
    surface(
      12,
      5,
      (u, v) => {
        const a = (u % 1) * TAU,
          t = (v * PI) / 2,
          k = Math.cos(t) * (1 + (Math.round(u * 12) % 2) * 0.03);
        return [Math.cos(a) * r * k, -0.4 + Math.sin(t) * r * 0.42, Math.sin(a) * r * 1.15 * k];
      },
      0x5a8f58,
      { top: 0xa8d06a, jitter: 0.12 },
    ),
    lathe(
      [
        [r * 0.9, -0.9],
        [r * 1.1, -0.35],
        [r * 0.98, -0.15],
      ],
      12,
      0xe0c27a,
      { top: 0xf4e2a0 },
    ).scale(1, 1, 1.15),
  ];
  for (const [x, z] of [
    [0.75, 0.85],
    [-0.75, 0.85],
    [0.75, -0.8],
    [-0.75, -0.8],
  ])
    p.push(LP.place(LP.ico(r * 0.3, 1, 0x7fc08a), { x: x * r * 1.15, y: -0.35, z: z * r * 1.15, sy: 0.35, ry: x * z }));
  return LP.merge(p);
}
export function turtleHead() {
  const p = [
    limb(
      [
        [0, -0.3, -0.6],
        [0, 0.6, 0.4],
        [0, 1.3, 1.1],
      ],
      0.7,
      0.6,
      0x7fc08a,
      { sides: 7 },
    ),
    LP.paint(
      LP.roughen(new THREE.IcosahedronGeometry(1, 2), 0.03).scale(1, 0.85, 1.15).translate(0, 1.7, 1.6),
      0x7fc08a,
      { top: 0xb4e08a },
    ),
  ];
  for (const s of [-1, 1])
    p.push(
      LP.place(LP.torus(0.2, 0.05, 4, 8, 0x2a4038), { x: s * 0.72, y: 1.8, z: 2.25, ry: s * 0.75, sy: 0.5 }),
      LP.place(LP.ico(0.18, 0, 0xffa0a8), { x: s * 0.82, y: 1.45, z: 2.1, sy: 0.6 }),
    );
  return LP.merge(p);
}

export function toucanBody() {
  const k = 0x3a4fa0,
    p = [
      LP.paint(new THREE.IcosahedronGeometry(0.42, 1).scale(0.85, 0.9, 1.25), k, { top: 0x6f9ae8 }),
      LP.ico(0.31, 1, k).translate(0, 0.38, 0.38),
      LP.place(LP.ico(0.28, 1, 0xfff6dc), { y: 0.22, z: 0.5, sz: 0.7 }),
    ];
  p.push(LP.place(LP.cone(0.19, 0.95, 5, 0xffa52e, { top: 0xff5a3d }), { y: 0.42, z: 0.58, rx: 1.72, sx: 0.75 }));
  for (const s of [-1, 1])
    p.push(
      LP.ico(0.1, 0, 0x6fd3ff).translate(s * 0.24, 0.48, 0.52),
      LP.ico(0.055, 0, 0x14182a).translate(s * 0.31, 0.49, 0.57),
    );
  p.push(
    LP.place(LP.box(0.34, 0.07, 0.75, 0x3a4fa0, { up: 0xe0468f }).translate(0, 0, -0.35), {
      y: 0.02,
      z: -0.42,
      rx: 0.2,
    }),
  );
  return LP.merge(p);
}
export const toucanWing = (s) => {
  const g = geoFrom([
    0,
    0,
    0.3,
    0,
    0,
    -0.35,
    s * 0.75,
    0.05,
    -0.35,
    0,
    0,
    0.3,
    s * 0.75,
    0.05,
    -0.35,
    s * 0.6,
    0.05,
    0.25,
    s * 0.6,
    0.05,
    0.25,
    s * 0.75,
    0.05,
    -0.35,
    s * 1.25,
    0,
    -0.3,
    0,
    -0.03,
    0.3,
    s * 0.75,
    0.02,
    -0.35,
    0,
    -0.03,
    -0.35,
    0,
    -0.03,
    0.3,
    s * 0.6,
    0.02,
    0.25,
    s * 0.75,
    0.02,
    -0.35,
    s * 0.6,
    0.02,
    0.25,
    s * 1.25,
    -0.03,
    -0.3,
    s * 0.75,
    0.02,
    -0.35,
  ]);
  return LP.paint(g, 0x35406a, { jitter: 0.1 });
};
/** 나비 한쪽 날개(양면) */
export const butterflyWing = (s) => {
  const f = [
      [0, 0, 0.05],
      [s * 0.42, 0, 0.38],
      [s * 0.5, 0, 0.05],
      [0, 0, 0.05],
      [s * 0.5, 0, 0.05],
      [s * 0.34, 0, -0.32],
      [0, 0, 0.05],
      [s * 0.34, 0, -0.32],
      [0, 0, -0.15],
    ],
    v = [];
  for (let i = 0; i < 9; i += 3) v.push(...f[i], ...f[i + 1], ...f[i + 2], ...f[i], ...f[i + 2], ...f[i + 1]);
  return LP.paint(geoFrom(v), 0xffffff, { jitter: 0.12 });
};
export function fish() {
  const p = [
    LP.place(LP.ico(0.4, 1, 0xff8a4d, { top: 0xffd27a }), { sx: 0.5, sz: 1.3 }),
    LP.place(LP.cone(0.34, 0.5, 4, 0xe0468f), { z: -0.85, rx: PI / 2, sx: 0.3 }).translate(0, 0, 0),
    LP.place(LP.cone(0.15, 0.35, 4, 0xe0468f), { y: 0.3, sx: 0.4 }),
  ];
  for (const s of [-1, 1]) p.push(LP.ico(0.09, 0, 0x1d2a33).translate(s * 0.17, 0.08, 0.32));
  return LP.merge(p);
}
/** 나뭇가지에 매달린 나무늘보. 손 위치가 원점 [std] */
export function sloth() {
  const c = 0xa8906e,
    p = [
      LP.paint(
        LP.roughen(new THREE.IcosahedronGeometry(0.75, 1), 0.05).scale(0.9, 1.15, 0.85).translate(0, -1.7, 0),
        c,
        { top: 0xcbb48c },
      ),
      LP.ico(0.52, 1, c).translate(0, -1.0, 0.45),
      LP.place(LP.ico(0.42, 1, 0xf7e8cc), { y: -1.0, z: 0.62, sz: 0.72 }),
    ];
  for (const s of [-1, 1])
    p.push(
      limb(
        [
          [s * 0.5, -1.4, 0.1],
          [s * 0.75, -0.7, 0.1],
          [s * 0.42, 0.05, 0],
        ],
        0.2,
        0.13,
        c,
        { sides: 5 },
      ),
      LP.place(LP.ico(0.13, 0, 0x6b5240), { x: s * 0.2, y: -0.96, z: 0.9, sx: 1.3, sy: 0.7, sz: 0.4, rz: -s * 0.4 }),
      LP.ico(0.045, 0, 0x201a1a).translate(s * 0.2, -0.95, 0.96),
      limb(
        [
          [s * 0.35, -2.3, 0.2],
          [s * 0.4, -2.75, 0.45],
        ],
        0.2,
        0.15,
        c,
        { sides: 5, seg: 2 },
      ),
    );
  p.push(LP.place(LP.ico(0.09, 0, 0x4a3436), { y: -1.06, z: 0.94, sy: 0.7 }));
  return LP.merge(p);
}
