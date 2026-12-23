// 공원 건물과 시설 모양. 모두 바닥 y=0, 앞은 +Z
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { shade, star, lathe } from '../../world/toys/models.js';

const { place, merge, box, cyl, cone, ico, bevelBox, extrude, torus, paint } = LP;
export const TAU = Math.PI * 2;
export const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
export const around = (n, r, f, off = 0) =>
  range(n, (i) => {
    const a = (i / n) * TAU + off;
    return f(Math.sin(a) * r, Math.cos(a) * r, a, i);
  });
export { shade, star, lathe };
export const CREAM = 0xfff1de;
export const GOLD = 0xffcf5c;

/** 줄무늬 원뿔 지붕. 끝자락이 물결처럼 늘어진다 */
export function stripedRoof(r, h, colors, n = 16, y = 0, lip = 0.6) {
  const by = new Map();
  const P = (a, k, q) => [Math.sin(a) * r * k, y + q, Math.cos(a) * r * k];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const c = ((i + 1) / n) * TAU;
    const m = (a + c) / 2;
    const col = colors[i % colors.length];
    if (!by.has(col)) by.set(col, []);
    const [t, a1, c1, a2, c2, a3, c3, dip] = [
      [0, y + h, 0],
      P(a, 0.52, h * 0.52),
      P(c, 0.52, h * 0.52),
      P(a, 1, 0),
      P(c, 1, 0),
      P(a, 1.02, -lip),
      P(c, 1.02, -lip),
      P(m, 1.02, -lip * 1.6),
    ];
    by.get(col).push(
      ...[t, a1, c1, a1, a2, c2, a1, c2, c1, a2, a3, c3, a2, c3, c2, a3, dip, c3, c3, a3, a2, c3, a2, c2, c3, dip, a3].flat(),
    );
  }
  return merge(
    [...by].map(([col, v], i) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      return paint(g, col, { jitter: 0.03, seed: i });
    }),
  );
}

/** 삼각 깃발 */
export const pennant = (h, color, s = 1) =>
  merge([
    cyl(0.07, 0.09, h, 5, 0xfff6ea),
    ico(0.16, 0, GOLD).translate(0, h, 0),
    extrude(
      [
        [0, h - 0.1],
        [1.9 * s, h - 0.65 * s],
        [0, h - 1.25 * s],
      ],
      0.06,
      color,
    ),
  ]);

/** 둥근 창(불 켜진 색)과 창틀 */
const windowGlow = (w, h) => {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, h - w / 2);
  s.absarc(0, h - w / 2, w / 2, 0, Math.PI, false);
  s.lineTo(-w / 2, 0);
  return s;
};
export const pane = (w, h, color = 0xffe08a, at = {}) =>
  place(paint(new THREE.ShapeGeometry(windowGlow(w, h), 5), color, { jitter: 0 }), at);
export const frame = (w, h, color = CREAM, at = {}) =>
  place(
    merge([
      paint(
        new THREE.ExtrudeGeometry(windowGlow(w + 0.34, h + 0.2), { depth: 0.12, bevelEnabled: false, curveSegments: 5 }),
        color,
      ).translate(0, -0.1, 0),
    ]),
    at,
  );

/** 줄무늬 차양 */
export function awning(w, d, colors, n = 8) {
  const t = w / n;
  const parts = [];
  for (let i = 0; i < n; i++) {
    const g = new THREE.BoxGeometry(t, 0.1, d).translate((i - (n - 1) / 2) * t, 0, d / 2);
    parts.push(paint(g.rotateX(0.42), colors[i % 2], { jitter: 0.02 }));
    const e = extrude(
      [
        [-t / 2, 0],
        [t / 2, 0],
        [0, -0.42],
      ],
      0.08,
      colors[i % 2],
    );
    parts.push(e.translate((i - (n - 1) / 2) * t, -Math.sin(0.42) * d, Math.cos(0.42) * d));
  }
  return merge(parts);
}

const SIGN = {
  icecream: () =>
    merge([
      place(cone(0.42, 1, 7, 0xe8b06a), { y: 1, rx: Math.PI }),
      ico(0.5, 1, 0xffb3d0).translate(0, 1.15, 0),
      ico(0.38, 1, 0xfff1de).translate(0, 1.7, 0),
      ico(0.14, 0, 0xff5f7e).translate(0, 2.1, 0),
    ]),
  gift: () =>
    merge([
      box(1.2, 1, 0.8, 0x7fd0ff),
      box(0.24, 1.04, 0.84, 0xfff1de),
      box(1.3, 0.28, 0.9, 0xff8fb8).translate(0, 0.9, 0),
      place(torus(0.3, 0.09, 5, 8, 0xff8fb8), { x: -0.3, y: 1.42 }),
      place(torus(0.3, 0.09, 5, 8, 0xff8fb8), { x: 0.3, y: 1.42 }),
    ]),
  hat: () =>
    merge([
      cyl(0.9, 0.9, 0.12, 12, 0x6a5ac0),
      cyl(0.62, 0.52, 1.1, 12, 0x7a68d6).translate(0, 0.1, 0),
      cyl(0.6, 0.56, 0.24, 12, 0xff8fb8).translate(0, 0.16, 0),
    ]),
  balloon: () =>
    merge([
      ico(0.55, 1, 0xff7a9c).scale(1, 1.18, 1).translate(-0.4, 1.3, 0),
      ico(0.5, 1, 0x7fd0ff).scale(1, 1.18, 1).translate(0.45, 1.05, 0.1),
      ico(0.45, 1, 0xffe066).scale(1, 1.18, 1).translate(0.05, 1.9, -0.1),
    ]),
  note: () =>
    merge([
      ico(0.34, 1, 0xfff1de).translate(-0.4, 0.4, 0),
      ico(0.34, 1, 0xfff1de).translate(0.5, 0.6, 0),
      cyl(0.08, 0.08, 1.4, 5, 0xfff1de).translate(-0.12, 0.4, 0),
      cyl(0.08, 0.08, 1.4, 5, 0xfff1de).translate(0.78, 0.6, 0),
      place(box(1, 0.3, 0.12, 0xfff1de), { x: 0.33, y: 1.65, rz: 0.22 }),
    ]),
  star: () => star(0.9, 0.3, 0xffdf5c).translate(0, 0.9, 0),
};

/**
 * 동화 거리의 가게. 반환 {std, glow, w, d, h}
 * o:{w,h,d, wall, roof, trim, stripe:[두 색], kind:'gable'|'tower'|'round', sign}
 */
export function shop({
  w = 8,
  h = 6.5,
  d = 7,
  wall = 0xffc2d2,
  roof = 0x8f7ad8,
  trim = CREAM,
  stripe = [0xff7f9f, CREAM],
  kind = 'gable',
  sign = 'gift',
} = {}) {
  const std = [
    bevelBox(w, h, d, 0.12, wall),
    box(w + 0.3, 0.5, d + 0.3, 0xb99ad0),
    box(w + 0.34, 0.3, d + 0.34, trim).translate(0, h * 0.5, 0),
    box(w + 0.5, 0.36, d + 0.5, trim).translate(0, h - 0.1, 0),
  ];
  const glow = [];
  const z = d / 2;
  // 1층: 큰 진열창과 문
  std.push(frame(1.5, 2.5, trim, { x: -w * 0.28, y: 0.3, z }), frame(w * 0.42, 2.2, trim, { x: w * 0.17, y: 0.7, z }));
  glow.push(
    pane(1.5, 2.5, 0xffc66e, { x: -w * 0.28, y: 0.3, z: z + 0.14 }),
    pane(w * 0.42, 2.2, 0xffe6a0, { x: w * 0.17, y: 0.7, z: z + 0.14 }),
  );
  std.push(place(awning(w * 0.96, 1.5, stripe), { y: h * 0.5 + 0.1, z: z + 0.05 }));
  // 2층 창
  const n = Math.max(2, Math.round(w / 2.7));
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * (w / n);
    std.push(frame(0.95, 1.4, trim, { x, y: h * 0.64, z }), box(1.4, 0.3, 0.5, 0xe88fa8).translate(x, h * 0.6, z + 0.25));
    std.push(
      ...[-0.4, 0, 0.4].map((k) =>
        ico(0.2, 0, [0xffe066, 0xff8fc0, 0xffffff][Math.round(k * 2.5) + 1]).translate(x + k, h * 0.6 + 0.4, z + 0.3),
      ),
    );
    glow.push(pane(0.95, 1.4, 0xffdc8c, { x, y: h * 0.64, z: z + 0.14 }));
  }
  let top = h;
  if (kind === 'gable') {
    top = h + w * 0.42;
    std.push(
      extrude(
        [
          [-w / 2 - 0.35, 0],
          [w / 2 + 0.35, 0],
          [0, w * 0.42],
        ],
        d + 0.5,
        roof,
        { bevel: 0.1 },
      ).translate(0, h + 0.2, 0),
    );
    glow.push(pane(1.1, 1.3, 0xffb870, { y: h + 0.7, z: z + 0.42 }));
  } else if (kind === 'tower') {
    std.push(
      cyl(w * 0.3, w * 0.3, h * 0.5, 10, wall).translate(0, h, 0),
      cyl(w * 0.34, w * 0.34, 0.3, 10, trim).translate(0, h * 1.5, 0),
      cone(w * 0.42, h * 0.75, 10, roof).translate(0, h * 1.5 + 0.2, 0),
    );
    glow.push(pane(1, 1.6, 0xffdc8c, { y: h + h * 0.12, z: w * 0.3 + 0.03 }));
    top = h * 2.25;
  } else {
    std.push(
      paint(
        new THREE.SphereGeometry(w * 0.46, 12, 5, 0, TAU, 0, Math.PI / 2).scale(1, 0.72, d / w).translate(0, h + 0.2, 0),
        roof,
      ),
    );
    top = h + w * 0.34;
  }
  std.push(place(pennant(2.2, stripe[0], 0.8), { y: top }));
  std.push(place(SIGN[sign](), { x: w * 0.17, y: h * 0.5 + 0.1, z: z + 1.5, s: 0.9 }));
  return { std: merge(std), glow: merge(glow), w, d, h: top };
}

/** 장터 천막 가게: 카운터와 줄무늬 지붕 */
export function stall({ w = 6, d = 3.4, colors = [0xff7f8f, CREAM], counter = 0xd99a6a, goods = 'plush' } = {}) {
  const parts = [
    bevelBox(w, 1.1, 0.7, 0.08, counter).translate(0, 0, d / 2 - 0.35),
    box(w + 0.2, 0.14, 0.95, CREAM).translate(0, 1.1, d / 2 - 0.3),
    box(w, 2.9, 0.2, colors[0]).translate(0, 0, -d / 2 + 0.1),
  ];
  for (const x of [-1, 1])
    for (const z of [-1, 1]) parts.push(cyl(0.12, 0.14, 3.3, 6, CREAM).translate((x * w) / 2, 0, (z * d) / 2));
  const n = 8;
  for (let i = 0; i < n; i++) {
    const t = w / n + 0.05;
    const x = (i - (n - 1) / 2) * t;
    for (const s of [-1, 1])
      parts.push(place(box(t, 0.12, d * 0.62, colors[i % 2]).translate(0, 0, (s * d * 0.62) / 2), { x, y: 4.4, rx: s * 0.52 }));
    parts.push(
      extrude(
        [
          [-t / 2, 0],
          [t / 2, 0],
          [0, -0.45],
        ],
        0.08,
        colors[i % 2],
      ).translate(x, 4.4 - Math.sin(0.52) * d * 0.62, Math.cos(0.52) * d * 0.62),
    );
  }
  const pal = [0xff8fb8, 0x8fd0ff, 0xffe27a, 0xb7a0ff, 0x8fe0a8];
  for (let i = 0; i < 9; i++) {
    const x = ((i % 5) - 2) * (w / 5.4) + (i > 4 ? w / 11 : 0);
    const y = i > 4 ? 2.2 : 1.35;
    if (goods === 'plush')
      parts.push(
        ico(0.36, 1, pal[i % 5]).translate(x, y, -d / 2 + 0.55),
        ...[-1, 1].map((s) => ico(0.14, 0, pal[i % 5]).translate(x + s * 0.24, y + 0.32, -d / 2 + 0.55)),
      );
    else
      parts.push(
        place(cone(0.26, 0.8, 7, 0xe8b06a), { x, y: y + 0.4, z: -d / 2 + 0.6, rx: Math.PI }),
        ico(0.34, 1, pal[i % 5]).translate(x, y + 0.6, -d / 2 + 0.6),
      );
  }
  return merge(parts);
}

/** 큰 서커스 천막 */
export function bigTop({ r = 11, h = 7, colors = [0xff6f8a, CREAM] } = {}) {
  const wall = paint(new THREE.CylinderGeometry(r, r * 1.04, h, 24, 1, true).translate(0, h / 2, 0), colors[0]);
  shade(wall, (x, y, z) => colors[Math.floor(((Math.atan2(x, z) + Math.PI) / TAU) * 24) % 2], 0.03, true);
  const parts = [wall, stripedRoof(r * 1.1, h * 1.15, colors, 24, h, 0.9), cyl(0.18, 0.2, 4, 6, GOLD).translate(0, h * 2.1, 0)];
  parts.push(place(pennant(3.4, 0xffd45c, 1.5), { y: h * 2.1 + 1.5 }));
  parts.push(...around(8, r * 1.1, (x, z, a) => ico(0.34, 1, GOLD).translate(x, h - 0.1, z)));
  // 입구
  parts.push(
    place(
      extrude(
        [
          [-3, 0],
          [-2.4, 5],
          [0, 6.4],
          [2.4, 5],
          [3, 0],
        ],
        0.9,
        0x6a4fae,
      ),
      { z: r * 1.0 },
    ),
  );
  parts.push(
    place(
      extrude(
        [
          [-3.5, 0],
          [-2.9, 5.3],
          [0, 7.1],
          [2.9, 5.3],
          [3.5, 0],
          [3, 0],
          [2.4, 5],
          [0, 6.4],
          [-2.4, 5],
          [-3, 0],
        ],
        1.3,
        GOLD,
      ),
      { z: r * 1.0 },
    ),
  );
  return merge(parts);
}

/** 휘어진 가로등: {std, bulb:[x,y,z]} */
export const lamp = (color = 0x7a68c8) => ({
  std: merge([
    cyl(0.34, 0.46, 0.4, 8, CREAM),
    cyl(0.1, 0.16, 4.4, 6, color),
    ico(0.2, 0, GOLD).translate(0, 2.3, 0),
    place(torus(0.5, 0.07, 4, 8, color, {}), { x: 0.5, y: 4.4, rz: 0 }),
    cyl(0.36, 0.2, 0.26, 8, color).translate(1, 4.06, 0),
  ]),
  bulb: [1, 3.75, 0],
});

/** 벤치, 쓰레기통 대신 놓는 꽃 화분 */
export const bench = (c = 0xff9fb8) =>
  merge([
    bevelBox(2.4, 0.16, 0.7, 0.05, c).translate(0, 0.55, 0),
    place(bevelBox(2.4, 0.6, 0.12, 0.05, c), { y: 0.8, z: -0.32, rx: -0.16 }),
    ...[-0.9, 0.9].map((x) => box(0.16, 0.56, 0.66, 0x7a68c8).translate(x, 0, 0)),
  ]);
export const planter = (c = 0xc79be6, seed = 1) => {
  const R = LP.rng(seed);
  const parts = [
    cyl(1.15, 0.85, 0.75, 8, c),
    cyl(1.25, 1.25, 0.16, 8, CREAM).translate(0, 0.68, 0),
    ico(0.95, 1, 0x5fbf8c).scale(1, 0.6, 1).translate(0, 0.95, 0),
  ];
  for (let i = 0; i < 10; i++)
    parts.push(
      ico(0.19, 0, [0xff8fc0, 0xffe27a, 0xffffff, 0xffa86a][i % 4]).translate(
        R.range(-0.75, 0.75),
        R.range(1.15, 1.5),
        R.range(-0.75, 0.75),
      ),
    );
  return merge(parts);
};
