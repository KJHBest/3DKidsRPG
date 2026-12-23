// 살아 있는 것: 바위거북, 용암 물고기, 아기 용
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { C } from '../palette.js';
import { beam, arcLine } from './base.js';

const { place, merge, cyl, cone, ico, extrude, paint } = LP;

/** 바위거북: 등딱지 윗면 y=0, 반지름 r. { shell(충돌), body, flipper(어깨 원점, +X로 뻗음) } 머리는 +Z */
export function rockTurtle(r = 2.6) {
  const shell = merge([
    cyl(r, r * 1.06, 0.34, 9, C.path, { jitter: 0.07 }).translate(0, -0.34, 0),
    cyl(r * 1.06, r * 0.72, 1.0, 9, C.basalt, { jitter: 0.1 }).translate(0, -1.32, 0),
  ]);
  const b = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 6.283;
    b.push(
      place(LP.bevelBox(r * 0.5, 0.46, 0.42, 0.1, i % 2 ? C.mintDark : C.brass), {
        x: Math.sin(a) * r * 1.02,
        y: -0.72,
        z: Math.cos(a) * r * 1.02,
        ry: a,
      }),
    );
  }
  b.push(
    paint(
      LP.roughen(new THREE.IcosahedronGeometry(1.02, 1), 0.05)
        .scale(1, 0.92, 1.05)
        .translate(0, -0.5, r + 0.95),
      0x9f86c4,
      { top: 0xcdb2dc },
    ),
  );
  b.push(place(cyl(0.5, 0.6, 1, 7, 0x9f86c4).rotateX(Math.PI / 2), { y: -0.75, z: r - 0.2 }));
  for (const s of [-1, 1]) {
    b.push(
      place(ico(0.24, 1, 0x2c2148), { x: s * 0.52, y: -0.28, z: r + 1.72, sy: 1.25, sz: 0.5 }),
      place(ico(0.08, 0, 0xffffff), { x: s * 0.46, y: -0.14, z: r + 1.8, sz: 0.6 }),
      place(ico(0.17, 1, C.pink), { x: s * 0.76, y: -0.62, z: r + 1.6, sz: 0.4 }),
    );
  }
  b.push(place(arcLine(0.2, 0.045, -1, 0x2c2148), { y: -0.5, z: r + 1.98 }));
  b.push(place(cone(0.35, 1, 5, 0x9f86c4).rotateX(-Math.PI / 2), { y: -0.9, z: -r - 0.2 }));
  const flipper = extrude(
    [
      [0, -0.45],
      [1.0, -0.62],
      [1.9, -0.2],
      [1.95, 0.15],
      [1.2, 0.5],
      [0, 0.45],
    ],
    0.22,
    0x9f86c4,
    { bevel: 0.06 },
  ).rotateX(Math.PI / 2);
  return { shell, body: merge(b), flipper };
}

/** 용암 물고기 (중심 기준, 머리 +X) */
export function lavaFish() {
  const p = [
    paint(LP.roughen(new THREE.IcosahedronGeometry(0.8, 1), 0.04).scale(1.25, 0.95, 0.75), 0xe8552e, {
      top: 0xffc25a,
      jitter: 0.06,
    }),
  ];
  p.push(
    place(
      extrude(
        [
          [0, 0],
          [-1, 0.75],
          [-0.72, 0],
          [-1, -0.75],
        ],
        0.16,
        0xffa03c,
      ),
      { x: -0.8 },
    ),
    place(
      extrude(
        [
          [0.3, 0],
          [-0.5, 0.75],
          [-0.6, 0],
        ],
        0.14,
        0xffa03c,
      ),
      { y: 0.62 },
    ),
  );
  for (const s of [-1, 1])
    p.push(
      place(ico(0.21, 1, 0xffffff), { x: 0.6, y: 0.2, z: s * 0.46, sz: 0.5 }),
      place(ico(0.12, 1, 0x2c1a35), { x: 0.68, y: 0.2, z: s * 0.54, sz: 0.5 }),
      place(
        extrude(
          [
            [0, 0],
            [-0.55, -0.4],
            [-0.5, 0.1],
          ],
          0.08,
          0xffa03c,
        ),
        { x: 0, y: -0.1, z: s * 0.6, ry: s * 0.6 },
      ),
    );
  return merge(p);
}

/** 아기 용: { body(머리 +Z), wing(어깨 원점, +X로 뻗음) } */
export function babyDragon(col = 0x4fc9b0, belly = 0xffe9c0) {
  const p = [
    paint(LP.roughen(new THREE.IcosahedronGeometry(1, 1), 0.04).scale(0.95, 0.95, 1.2), col, { top: 0x9af0cf }),
    place(ico(0.85, 1, belly), { y: -0.24, z: 0.24, sy: 0.85 }),
  ];
  p.push(
    paint(LP.roughen(new THREE.IcosahedronGeometry(0.78, 1), 0.03).translate(0, 0.85, 1.25), col, { top: 0x9af0cf }),
    place(ico(0.46, 1, belly), { y: 0.62, z: 1.86, sy: 0.7 }),
  );
  for (const s of [-1, 1])
    p.push(
      place(ico(0.2, 1, 0x2c2148), { x: s * 0.42, y: 1.02, z: 1.82, sy: 1.3, sz: 0.5 }),
      place(ico(0.07, 0, 0xffffff), { x: s * 0.38, y: 1.12, z: 1.92 }),
      place(cone(0.16, 0.6, 5, 0xffb25a), { x: s * 0.38, y: 1.45, z: 0.95, rx: -0.5, rz: -s * 0.3 }),
      place(ico(0.3, 0, col), { x: s * 0.5, y: -0.85, z: 0.45, sz: 1.3 }),
      place(ico(0.06, 0, 0x2c2148), { x: s * 0.13, y: 0.76, z: 2.24 }),
    );
  for (let i = 0; i < 4; i++) {
    const t = i / 4;
    p.push(place(ico(0.5 - t * 0.32, 0, col), { y: -0.1 + t * t * 0.7, z: -1.05 - i * 0.48 }));
    p.push(
      place(cone(0.17, 0.4, 4, 0xffb25a), { y: 0.95 - i * 0.24 + (i > 1 ? 0.05 : 0), z: 0.25 - i * 0.55, rx: -0.4 }),
    );
  }
  p.push(
    place(
      extrude(
        [
          [0, 0.42],
          [0.36, 0],
          [0, -0.42],
          [-0.36, 0],
        ],
        0.14,
        0xffb25a,
      ),
      { y: 0.75, z: -2.9, rx: Math.PI / 2 },
    ),
  );
  const wing = merge([
    extrude(
      [
        [0, 0.3],
        [1.2, 0.95],
        [2.6, 0.7],
        [2.15, 0.2],
        [1.9, -0.35],
        [1.35, -0.1],
        [0.9, -0.55],
        [0.5, -0.15],
        [0, -0.3],
      ],
      0.08,
      0xffb25a,
      { jitter: 0.08 },
    ).rotateX(Math.PI / 2),
    beam([0, 0.03, -0.25], [1.2, 0.05, -0.95], 0.09, col),
    beam([1.2, 0.05, -0.95], [2.6, 0.05, -0.7], 0.07, col),
  ]);
  return { body: merge(p), wing };
}
