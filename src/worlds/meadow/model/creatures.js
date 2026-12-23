// 벌, 양, 나비, 새, 열기구, 소풍 소품
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { PAL, lathe, tube } from './shape.js';
const { paint, place, merge, box, cyl, cone, ico } = LP;

/** 벌집 바구니(짚으로 엮은 옛 벌통). 꿀이 흘러내린다 */
export function skep(s = 1) {
  const p = [],
    n = 7;
  for (let i = 0; i < n; i++) {
    const t = i / n,
      r = 1.5 * Math.cos(t * 1.35);
    p.push(
      place(cyl(r * 0.94, r, 0.44, 12, i % 2 ? PAL.straw : 0xf2cf7e, { jitter: 0.07, seed: i }), {
        y: 0.5 + i * 0.4,
      }),
    );
  }
  p.push(
    place(cyl(0.1, 0.42, 0.4, 8, PAL.straw), { y: 3.28 }),
    place(cyl(1.9, 2.05, 0.3, 10, PAL.wood, { jitter: 0.1 }), { y: 0.25 }),
  );
  for (let i = 0; i < 4; i++) {
    const a = i * 1.57 + 0.78;
    p.push(place(box(0.26, 0.5, 0.26, PAL.woodDark), { x: Math.cos(a) * 1.5, z: Math.sin(a) * 1.5, y: -0.2 }));
  }
  p.push(
    place(cyl(0.42, 0.42, 0.2, 9, 0x5a3b30).rotateX(Math.PI / 2), { y: 1.35, z: 1.38, rx: -0.12 }),
    place(paint(new THREE.TorusGeometry(0.44, 0.09, 4, 9), PAL.coral), { y: 1.35, z: 1.5, rx: -0.12 }),
  );
  for (const [a, y, l] of [
    [0.9, 2.5, 1],
    [1.4, 2.3, 0.7],
    [-0.8, 2.6, 0.8],
    [2.9, 2.4, 1],
  ])
    p.push(
      place(ico(0.2, 1, 0xffb52e, { top: 0xffe08a }), {
        x: Math.sin(a) * 1.12,
        y,
        z: Math.cos(a) * 1.12,
        sy: l * 2.6,
        sz: 0.7,
      }),
    );
  return place(merge(p), { s });
}
export const bee = () =>
  merge([
    place(ico(0.22, 1, 0xffcb3d), { sz: 1.3 }),
    place(
      cyl(0.225, 0.225, 0.09, 8, 0x4a3540)
        .translate(0, -0.045, 0)
        .rotateX(Math.PI / 2),
      { z: -0.06 },
    ),
    place(cyl(0.19, 0.19, 0.08, 8, 0x4a3540).rotateX(Math.PI / 2), { z: -0.22 }),
    ...[-1, 1].flatMap((s) => [
      ico(0.045, 0, 0x2c2a4a).translate(s * 0.1, 0.05, 0.25),
      place(ico(0.2, 0, 0xffffff), { x: s * 0.22, y: 0.2, sy: 0.12, sz: 0.6, rz: s * 0.4 }),
    ]),
  ]);
/** 기울어 놓인 커다란 물뿌리개 */
export function wateringCan(color = 0x6fc7b9) {
  const p = [
    cyl(1.15, 1.25, 2, 12, color, { top: 0xa7e8da, jitter: 0.05 }),
    place(paint(new THREE.TorusGeometry(1.17, 0.1, 4, 12).rotateX(Math.PI / 2), PAL.cream), { y: 2 }),
    place(paint(new THREE.TorusGeometry(1.27, 0.1, 4, 12).rotateX(Math.PI / 2), PAL.cream), { y: 0.1 }),
    place(cyl(1.1, 1.1, 0.05, 12, 0x4c8f86), { y: 1.93 }),
  ];
  p.push(
    tube(
      [
        [1.1, 0.5, 0],
        [1.9, 1, 0],
        [2.7, 2.3, 0],
      ],
      0.2,
      6,
      6,
      color,
    ),
    place(cyl(0.55, 0.22, 0.4, 10, PAL.cream), { x: 2.65, y: 2.2, rz: -0.95 }),
    tube(
      [
        [-1.05, 0.4, 0],
        [-2, 0.9, 0],
        [-1.9, 1.9, 0],
        [-1.05, 1.8, 0],
      ],
      0.13,
      10,
      5,
      PAL.coral,
    ),
    tube(
      [
        [0.7, 2, 0],
        [0.4, 3, 0],
        [-0.4, 3, 0],
        [-0.7, 2, 0],
      ],
      0.13,
      10,
      5,
      PAL.coral,
    ),
  );
  for (const a of [0, 1.05, 2.1])
    p.push(place(ico(0.26, 0, 0xfff1d6), { x: Math.sin(a - 1) * 1.18, y: 1.05, z: Math.cos(a - 1) * 1.18, sz: 0.5 }));
  return merge(p);
}
/** 소풍 돗자리: 체크무늬 천, 바구니, 케이크, 찻잔 */
export function picnic() {
  const p = [];
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 5; j++)
      p.push(
        place(box(0.8, 0.07, 0.8, (i + j) % 2 ? PAL.coral : 0xfff6e6, { jitter: 0.04 }), {
          x: (i - 2) * 0.8,
          z: (j - 2) * 0.8,
        }),
      );
  p.push(
    place(
      merge([
        cyl(0.55, 0.45, 0.55, 9, PAL.woodLight, { jitter: 0.14 }),
        paint(new THREE.TorusGeometry(0.5, 0.05, 4, 10, Math.PI).translate(0, 0.5, 0), PAL.wood),
        ico(0.24, 0, 0xff8f73).translate(0.1, 0.62, 0.1),
        ico(0.22, 0, 0xffd25e).translate(-0.2, 0.6, -0.05),
      ]),
      { x: -1.1, y: 0.07, z: -0.8 },
    ),
  );
  p.push(
    place(
      merge([
        cyl(0.62, 0.62, 0.08, 12, 0xffffff),
        cyl(0.48, 0.5, 0.36, 12, 0xffe6c8).translate(0, 0.08, 0),
        cyl(0.5, 0.46, 0.12, 12, PAL.pink).translate(0, 0.42, 0),
        ico(0.13, 0, PAL.coralDeep).translate(0, 0.62, 0),
      ]),
      { x: 0.5, y: 0.07, z: 0.1 },
    ),
  );
  for (const [x, z] of [
    [-0.7, 0.9],
    [1.4, -0.9],
  ])
    p.push(place(merge([cyl(0.2, 0.14, 0.24, 8, PAL.sky), cyl(0.3, 0.26, 0.04, 8, 0xffffff)]), { x, z, y: 0.07 }));
  return merge(p);
}

// ───────────────── 생물/탈것 ─────────────────
/** 구름양 */
export function sheep(color = 0xfffaf0) {
  const p = [];
  for (const [x, y, z, r] of [
    [0, 0.8, 0, 0.62],
    [0.32, 0.85, -0.25, 0.45],
    [-0.32, 0.85, -0.25, 0.45],
    [0, 0.78, -0.6, 0.5],
    [0.3, 0.72, 0.2, 0.4],
    [-0.3, 0.72, 0.2, 0.4],
    [0, 1.2, -0.1, 0.42],
  ])
    p.push(ico(r, 1, color, { jitter: 0.03, top: 0xffffff }).translate(x, y, z));
  p.push(
    place(ico(0.34, 1, 0xf7c0a8), { y: 0.95, z: 0.62, sz: 1.05, sy: 0.95 }),
    ico(0.24, 0, color).translate(0, 1.28, 0.56),
  );
  for (const s of [-1, 1]) {
    p.push(
      place(ico(0.17, 0, 0xf0a890), { x: s * 0.4, y: 1, z: 0.52, sy: 0.4, rz: -s * 0.5 }),
      ico(0.06, 0, 0x33253f).translate(s * 0.16, 1.02, 0.94),
      place(ico(0.06, 0, PAL.coral), { x: s * 0.24, y: 0.9, z: 0.9, sy: 0.6 }),
    );
    for (const z of [0.25, -0.5]) p.push(place(cyl(0.09, 0.08, 0.4, 5, 0x8a6a66), { x: s * 0.27, z }));
  }
  return merge(p);
}
/** 슬라임 모양 열기구 */
export function balloon() {
  const p = [
    lathe(
      [
        [0.7, -3.6],
        [2.2, -2.4],
        [3.5, -0.6],
        [3.7, 0.9],
        [3, 2.4],
        [1.5, 3.3],
        [0.01, 3.55],
      ],
      12,
      0x7fe0c0,
      { top: 0xc9fbe0, jitter: 0.04 },
    ),
    cyl(0.85, 0.65, 0.9, 8, PAL.woodLight, { jitter: 0.1 }).translate(0, -6, 0),
    place(paint(new THREE.TorusGeometry(0.87, 0.12, 4, 8).rotateX(Math.PI / 2), PAL.coral), { y: -5.1 }),
  ];
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.78;
    p.push(
      tube(
        [
          [Math.cos(a) * 0.75, -5.2, Math.sin(a) * 0.75],
          [Math.cos(a) * 1, -3.4, Math.sin(a) * 1],
        ],
        0.05,
        2,
        4,
        PAL.cream,
      ),
    );
  }
  for (const s of [-1, 1])
    p.push(
      place(ico(0.42, 1, 0x2c2a4a), { x: s * 1.05, y: 0.5, z: 3.35, sz: 0.4, sy: 1.25 }),
      place(ico(0.14, 0, 0xffffff), { x: s * 1.05 + 0.12, y: 0.78, z: 3.52 }),
      place(ico(0.36, 0, 0xff9aa6), { x: s * 1.8, y: -0.25, z: 3, sy: 0.55, sz: 0.4 }),
    );
  p.push(place(paint(new THREE.TorusGeometry(0.3, 0.07, 4, 7, Math.PI), 0x2c2a4a), { y: 0.1, z: 3.62, rz: Math.PI }));
  return merge(p);
}
export const butterfly = () => {
  const s = (pts) => {
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))));
    return paint(g.rotateX(-Math.PI / 2), 0xffffff);
  };
  const w = [
    [0.02, 0.02],
    [0.16, 0.3],
    [0.36, 0.26],
    [0.32, 0.04],
    [0.26, -0.2],
    [0.1, -0.22],
    [0.02, -0.04],
  ];
  return merge([s(w), s(w.map(([x, y]) => [-x, y]).reverse()), place(box(0.04, 0.04, 0.3, 0x54405a), { y: -0.02 })]);
};
export const bird = () =>
  merge([
    place(ico(0.3, 0, 0xffffff), { sz: 1.8, sy: 0.7 }),
    place(cone(0.1, 0.24, 4, 0xffb14d).rotateX(Math.PI / 2), { z: 0.5 }),
    ...[-1, 1].map((s) => {
      const g = new THREE.BufferGeometry();
      const A = [s * 0.12, 0.05, 0.2],
        B = [s * 1.15, 0.42, -0.1],
        C = [s * 0.12, 0.05, -0.28];
      g.setAttribute('position', new THREE.Float32BufferAttribute([...A, ...B, ...C, ...A, ...C, ...B], 3));
      return paint(g, 0xf3f8ff);
    }),
  ]);
export const fish = () =>
  merge([
    place(ico(0.3, 1, 0xff9b6b, { top: 0xffe0b0 }), { sz: 1.7, sx: 0.65 }),
    place(cone(0.24, 0.36, 4, 0xff7f73).rotateX(Math.PI / 2), { z: -0.62, sx: 0.4 }),
    ...[-1, 1].map((s) => ico(0.05, 0, 0x2c2a4a).translate(s * 0.17, 0.06, 0.32)),
  ]);
