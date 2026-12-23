// 유적: 상형문자, 기둥, 오벨리스크, 벽돌, 보물 더미
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { C, TAU, at, lathe, tris } from './geo.js';
import { carpet, pot } from './propsCamp.js';

export function glyph(kind, s = 1, color = C.teal) {
  const B = (w, h, x, y, c = color, rz = 0) =>
    at(LP.box(w * s, h * s, 0.12, c, { jitter: 0.03 }).translate(0, (-h * s) / 2, 0), { x: x * s, y: y * s, rz });
  if (kind === 0)
    return LP.merge([
      B(0.9, 0.14, 0, 0.3),
      B(0.7, 0.12, 0, -0.18),
      at(LP.cyl(0.2 * s, 0.2 * s, 0.14, 8, C.ruby), { y: 0.05 * s, z: -0.05, rx: Math.PI / 2 }),
      B(0.12, 0.3, -0.3, -0.38),
      B(0.3, 0.1, 0.42, -0.36, color, 0.7),
    ]);
  if (kind === 1)
    return LP.merge(
      [0, 1, 2].flatMap((r) =>
        [0, 1, 2, 3].map((i) => B(0.32, 0.11, (i - 1.5) * 0.24, 0.3 - r * 0.3, color, i % 2 ? 0.7 : -0.7)),
      ),
    );
  if (kind === 2)
    return LP.merge(
      [0, 1, 2]
        .map((i) => B(0.13, 0.95, 0, 0, C.gold, (i * Math.PI) / 3))
        .concat(at(LP.cyl(0.17 * s, 0.17 * s, 0.16, 7, C.ruby), { z: -0.05, rx: Math.PI / 2 })),
    );
  if (kind === 3)
    return LP.merge(
      [
        B(0.8, 0.34, 0, -0.2),
        B(0.62, 0.24, 0, 0.08),
        B(0.36, 0.16, 0, 0.27),
        B(0.1, 0.16, -0.14, 0.02, C.cream),
        B(0.1, 0.16, 0.14, 0.02, C.cream),
      ].map((g, i) => (i > 2 ? g.translate(0, 0, 0.05) : g)),
    );
  return LP.merge([B(0.5, 0.3, 0, -0.32, C.ruby), B(0.34, 0.3, 0, -0.04, C.ruby), B(0.16, 0.3, 0.04, 0.24, C.gold)]);
}
/** 무늬 띠가 있는 신전 기둥. broken=부러진 윗부분 */
export function column({ h = 6, r = 1, broken = false, seed = 1 } = {}) {
  const R = LP.rng(seed),
    p = [LP.bevelBox(r * 2.7, 0.5, r * 2.7, 0.1, C.stoneLo, { up: C.stone })],
    n = Math.max(2, Math.round((h - 0.5) / 1.6)),
    top = broken ? h - 0.5 : h - 1.5,
    dh = top / n;
  for (let i = 0; i < n; i++) {
    const c = i % 3 === 1 ? C.stoneHi : C.stone;
    p.push(
      at(LP.cyl(r * (1 - i * 0.012), r * (1.03 - i * 0.012), dh * 0.97, 10, c, { jitter: 0.08, seed: i + seed }), {
        y: 0.5 + i * dh,
        ry: R() * 2,
        x: R.range(-0.05, 0.05) * r,
      }),
    );
  }
  p.push(
    LP.cyl(r * 1.05, r * 1.05, 0.3, 10, C.teal).translate(0, 0.5 + dh * 0.98, 0),
    LP.cyl(r * 1.05, r * 1.05, 0.16, 10, C.gold).translate(0, 0.86 + dh * 0.98, 0),
  );
  if (broken) p.push(at(LP.cone(r * 0.8, 0.8, 6, C.stone, { jitter: 0.1 }), { y: h - 0.05, x: -r * 0.3, rz: 0.25 }));
  else
    p.push(
      lathe(
        [
          [r * 0.95, 0],
          [r * 1.1, 0.25],
          [r * 1.65, 1],
        ],
        10,
        (i) => (i % 2 ? C.teal : C.gold),
      ).translate(0, top + 0.4, 0),
      LP.bevelBox(r * 3, 0.45, r * 3, 0.1, C.stoneHi).translate(0, top + 1.35, 0),
    );
  return LP.merge(p);
}
/** 윗면이 평평한 디딤 기둥: 깊은 아래에서 솟아 있다. 윗면 y=0 */
export function pillarStep({ r = 1.6, depth = 30, seed = 1, crown = C.teal } = {}) {
  const R = LP.rng(seed),
    p = [
      LP.cyl(r * 1.12, r * 1.12, 0.4, 10, C.stoneHi, { up: C.sandHi }).translate(0, -0.4, 0),
      LP.cyl(r * 1.16, r * 1.02, 0.45, 10, crown).translate(0, -0.85, 0),
      LP.cyl(r * 1.08, r * 1.0, 0.25, 10, C.gold).translate(0, -1.1, 0),
    ];
  let y = -1.1,
    i = 0;
  while (y > -depth) {
    const h = R.range(1.8, 3);
    p.push(
      at(
        LP.cyl(r * R.range(0.9, 1), r * R.range(0.92, 1.03), h, 10, i++ % 3 === 1 ? C.stoneHi : C.stone, {
          jitter: 0.08,
          seed: i,
        }),
        { y: y - h, ry: R() * 2, x: R.range(-0.07, 0.07), z: R.range(-0.07, 0.07) },
      ),
    );
    y -= h;
  }
  return LP.merge(p);
}
export function obelisk({ h = 9, seed = 1 } = {}) {
  const p = [
    LP.bevelBox(3, 0.8, 3, 0.15, C.stoneLo, { up: C.stone }),
    LP.bevelBox(2.4, 0.5, 2.4, 0.1, C.teal).translate(0, 0.8, 0),
    LP.paint(
      new THREE.CylinderGeometry(0.72, 1.18, h, 4, 5).rotateY(Math.PI / 4).translate(0, 1.3 + h / 2, 0),
      C.stone,
      { top: C.stoneHi, seed },
    ),
    LP.paint(new THREE.ConeGeometry(0.8, 1.3, 4).rotateY(Math.PI / 4).translate(0, 1.95 + h, 0), C.goldHi),
  ];
  for (let f = 0; f < 4; f++)
    for (let i = 0; i < 4; i++) {
      const t = (i + 0.7) / 4.6;
      p.push(
        at(glyph((i + Math.round(Math.abs(seed)) + f) % 5, 0.78 - t * 0.2, i % 2 ? C.tealLo : C.teal), {
          y: 1.3 + h * t,
          z: LP.lerp(0.835, 0.51, t) + 0.02,
          rx: -0.036,
        }).rotateY((f * Math.PI) / 2),
      );
    }
  return LP.merge(p);
}
/** 돌판: 떠다니는 움직이는 석판. 윗면 y=0 */
export function slab(w = 3.6, d = 3.6) {
  const p = [
    LP.bevelBox(w, 0.7, d, 0.16, C.stone, { up: C.sandHi }).translate(0, -0.7, 0),
    LP.bevelBox(w * 0.7, 0.5, d * 0.7, 0.16, C.teal).translate(0, -1.15, 0),
    LP.paint(
      new THREE.ConeGeometry(w * 0.3, 1.1, 4)
        .rotateY(Math.PI / 4)
        .rotateX(Math.PI)
        .translate(0, -1.65, 0),
      C.gold,
    ),
  ];
  for (const s of [-1, 1])
    p.push(
      LP.box(w * 0.8, 0.06, 0.16, C.teal).translate(0, -0.03, s * d * 0.38),
      LP.box(0.16, 0.06, d * 0.76, C.teal).translate(s * w * 0.4, -0.03, 0),
    );
  return LP.merge(p);
}
/** 하늘을 나는 양탄자(발판용, 윗면 y=0) */
export function flyingCarpet(w = 3.2, d = 4.2) {
  const p = [carpet(w, d).translate(0, -0.13, 0)];
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      p.push(
        LP.ico(0.16, 0, C.goldHi).translate((x * w) / 2, -0.12, (z * d) / 2),
        LP.cone(0.13, 0.5, 5, C.gold).translate((x * w) / 2, -0.68, (z * d) / 2),
      );
  return LP.merge(p);
}
/** 흘러넘치는 보물 더미 */
export function treasure({ r = 2.4, seed = 1 } = {}) {
  const R = LP.rng(seed),
    h = r * 0.62,
    p = [
      LP.paint(LP.roughen(new THREE.ConeGeometry(r, h, 11, 4), r * 0.07, seed).translate(0, h / 2, 0), 0xe09a28, {
        top: C.goldHi,
        jitter: 0.2,
      }),
    ];
  for (let i = 0; i < 16; i++) {
    const a = R() * TAU,
      k = R.range(0.2, 0.95);
    p.push(
      at(LP.cyl(0.3, 0.3, 0.09, 8, i % 3 ? C.goldHi : C.gold), {
        x: Math.cos(a) * r * k,
        z: Math.sin(a) * r * k,
        y: h * (1 - k) + 0.08,
        rx: R.range(-0.7, 0.7),
        rz: R.range(-0.7, 0.7),
      }),
    );
  }
  for (let i = 0; i < 6; i++) {
    const a = R() * TAU,
      k = R.range(0.3, 0.8);
    p.push(
      at(LP.ico(R.range(0.2, 0.38), 0, [C.ruby, C.teal, C.violet][i % 3]), {
        x: Math.cos(a) * r * k,
        z: Math.sin(a) * r * k,
        y: h * (1 - k) + 0.25,
        ry: R() * 3,
      }),
    );
  }
  p.push(
    at(pot({ h: 1.1, r: 0.42, a: C.gold, b: C.ruby }), { x: r * 0.3, y: h * 0.55, z: r * 0.15, rz: -0.5 }),
    at(LP.cyl(0.07, 0.07, 1.7, 5, C.goldHi), { x: -r * 0.3, y: h * 0.4, rz: 0.4 }),
    at(LP.torus(0.4, 0.1, 5, 10, C.goldHi), { x: -r * 0.55, y: h * 0.45 + 0.3, z: r * 0.3, rx: 1.2 }),
  );
  return LP.merge(p);
}

/** 벽돌 결이 보이는 석조 상자(바닥 y=0, 밑면 없음). 줄마다 어긋난 벽돌을 면 단위로 칠한다 */
export function masonry(
  w,
  h,
  d,
  { cell = 3, row = 1.7, seed = 1, colors = [C.stone, 0xf0cc98, 0xddae7c, C.stoneHi], top = C.sandHi } = {},
) {
  const R = LP.rng(seed),
    by = new Map(),
    rows = Math.max(1, Math.round(h / row));
  const quad = (a, b, c, e, col) => {
    if (!by.has(col)) by.set(col, []);
    by.get(col).push(a, b, c, a, c, e);
  };
  const face = (len, P) => {
    const n = Math.max(1, Math.round(len / cell));
    for (let j = 0; j < rows; j++) {
      const cuts = [0];
      for (let i = 0; i < n; i++) {
        const c = (i + (j % 2 ? 0.5 : 1)) / n;
        if (c < 0.999) cuts.push(c);
      }
      cuts.push(1);
      for (let i = 0; i < cuts.length - 1; i++)
        quad(
          P(cuts[i], j / rows),
          P(cuts[i + 1], j / rows),
          P(cuts[i + 1], (j + 1) / rows),
          P(cuts[i], (j + 1) / rows),
          R.pick(colors),
        );
    }
  };
  const X = w / 2,
    Z = d / 2;
  face(w, (u, v) => [-X + u * w, v * h, Z]);
  face(w, (u, v) => [X - u * w, v * h, -Z]);
  face(d, (u, v) => [X, v * h, Z - u * d]);
  face(d, (u, v) => [-X, v * h, -Z + u * d]);
  quad([-X, h, Z], [X, h, Z], [X, h, -Z], [-X, h, -Z], top);
  return LP.merge([...by].map(([c, v], i) => tris(v, c, { seed: seed + i, jitter: 0.02 })));
}
/** 두 모서리 좌표로 석조 상자 배치: x0..x1, z0..z1, y0에서 높이 h */
export const block = (x0, x1, z0, z1, y0, h, o) =>
  masonry(Math.abs(x1 - x0), h, Math.abs(z1 - z0), o).translate((x0 + x1) / 2, y0, (z0 + z1) / 2);
