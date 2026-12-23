// 시장과 야영지 소품: 천막, 가게, 항아리, 낙타. 모두 바닥 y=0, 정면 +Z
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { C, TAU, at, limb, lathe, sway, tris } from './geo.js';

/** 줄무늬 대형 천막. 정면(+Z)에 커튼 열린 입구 */
export function tent({ r = 4, h = 5.6, a = C.ruby, b = C.cream, seg = 14 } = {}) {
  const stripes = (i) => (i % 2 ? a : b),
    wall = h * 0.42;
  const parts = [
    lathe(
      [
        [r, 0],
        [r * 0.98, wall],
      ],
      seg,
      stripes,
    ),
    lathe(
      [
        [r * 1.2, wall - 0.12],
        [r * 0.62, wall + h * 0.2],
        [r * 0.2, wall + h * 0.42],
        [0, h],
      ],
      seg,
      stripes,
    ),
    lathe(
      [
        [r * 1.2, wall - 0.12],
        [r * 0.95, wall - 0.02],
      ].reverse(),
      seg,
      () => C.stoneLo,
    ),
    LP.cyl(0.05, 0.07, 1.5, 5, C.gold).translate(0, h - 0.15, 0),
    LP.ico(0.2, 0, C.goldHi).translate(0, h + 1.4, 0),
  ];
  for (let i = 0; i < seg; i++) {
    // 처마 끝 톱니 장식
    const P = (k, y, q = 1.2) => [Math.cos((k / seg) * TAU) * r * q, y, Math.sin((k / seg) * TAU) * r * q],
      y = wall - 0.12,
      v = [P(i, y), P(i + 1, y), P(i + 0.5, y - 0.65)];
    parts.push(tris([...v, ...v.slice().reverse()], i % 2 ? C.gold : a));
  }
  const door = r * Math.cos(Math.PI / seg) + 0.03; // 입구: 어두운 안쪽 + 걷어 올린 커튼
  parts.push(
    LP.extrude(
      [
        [-1.05, 0],
        [1.05, 0],
        [0.75, wall * 0.75],
        [0, wall * 0.96],
        [-0.75, wall * 0.75],
      ],
      0.16,
      0x5b2f49,
    ).translate(0, 0, door),
  );
  for (const s of [-1, 1])
    parts.push(
      LP.extrude(
        [
          [s * 1.3, 0],
          [s * 0.72, 0],
          [s * 0.95, wall * 0.4],
          [s * 0.15, wall * 0.98],
          [s * 1.25, wall * 0.9],
        ],
        0.12,
        C.gold,
      ).translate(0, 0, door + 0.12),
    );
  return LP.merge(parts);
}
/** 천막 꼭대기의 삼각 깃발 (foliage 재질) */
export const pennant = (len = 1.8, color = C.teal) =>
  sway(
    tris(
      [
        [0, 0, 0],
        [0, 0.9, 0],
        [len * 0.5, 0.62, 0],
        [0, 0, 0],
        [len * 0.5, 0.62, 0],
        [len * 0.5, 0.2, 0],
        [len * 0.5, 0.2, 0],
        [len * 0.5, 0.62, 0],
        [len, 0.42, 0],
      ],
      color,
    ),
    (x) => x * 1.5,
  );
/** 세로로 늘어뜨린 문장 깃발 (foliage). 위쪽 봉에 매달린다. y=0이 봉 위치 */
export function banner(w = 1.6, h = 4, c = C.teal, trim = C.gold) {
  const parts = [],
    n = 5;
  const strip = (x0, x1, y0, y1, z, col) => {
    const v = [];
    for (let i = 0; i < n; i++) {
      const a = -LP.lerp(y0, y1, i / n),
        b = -LP.lerp(y0, y1, (i + 1) / n);
      v.push([x0, a, z], [x0, b, z], [x1, b, z], [x0, a, z], [x1, b, z], [x1, a, z]);
    }
    parts.push(tris(v, col, { jitter: 0.04 }));
  };
  strip(-w / 2, w / 2, 0, h, 0, c);
  strip(-w / 2, -w * 0.36, 0, h, 0.02, trim);
  strip(w * 0.36, w / 2, 0, h, 0.02, trim);
  strip(-w / 2, w / 2, h * 0.84, h * 0.9, 0.03, trim);
  parts.push(
    tris(
      [
        [-w / 2, -h, 0],
        [0, -h - w * 0.45, 0],
        [w / 2, -h, 0],
      ],
      c,
    ),
  );
  const y = -h * 0.4,
    r = w * 0.24;
  parts.push(
    tris(
      [
        [-r, y, 0.04],
        [0, y - r * 1.3, 0.04],
        [r, y, 0.04],
        [-r, y, 0.04],
        [r, y, 0.04],
        [0, y + r * 1.3, 0.04],
      ],
      trim,
    ),
  ); // 마름모 문양
  return sway(LP.merge(parts), (x, yy) => Math.min(1, -yy * 0.16));
}
/** 물결 처마 노점 {std, cloth}. 진열대에 과일·항아리·양탄자 롤 */
export function stall({ w = 4, a = C.teal, b = C.cream, seed = 1 } = {}) {
  const R = LP.rng(seed),
    parts = [
      LP.bevelBox(w, 0.95, 1.3, 0.08, C.wood, { top: 0xc98a52 }),
      LP.box(w * 1.04, 0.12, 1.45, C.stoneHi).translate(0, 0.95, 0),
      LP.box(w * 0.96, 0.5, 0.06, C.ruby).translate(0, 0.32, 0.68),
    ];
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      parts.push(LP.cyl(0.07, 0.09, z > 0 ? 2.7 : 3.2, 5, C.woodLo).translate(x * w * 0.47, 0, z * 0.95));
  for (let i = 0; i < 3; i++) {
    // 과일 상자
    const x = (i - 1) * w * 0.29;
    parts.push(LP.box(w * 0.24, 0.2, 0.8, C.woodLo).translate(x, 1.07, 0.1));
    const col = [C.ruby, 0xff9a3c, 0x9ccf4f][(i + seed) % 3];
    for (let k = 0; k < 7; k++)
      parts.push(
        LP.ico(0.15, 0, col, { seed: k }).translate(
          x + R.range(-0.3, 0.3),
          1.33 + (k > 4 ? 0.18 : 0),
          0.1 + R.range(-0.24, 0.24),
        ),
      );
  }
  for (let i = 0; i < 3; i++)
    parts.push(
      at(LP.cyl(0.17, 0.17, 1.9, 7, [C.ruby, C.gold, C.violet][i]), {
        x: w * 0.5 + 0.35 + i * 0.36,
        z: 0.4 - i * 0.12,
        rx: -0.12,
        rz: 0.08,
      }),
    );
  const n = 8,
    v = { 0: [], 1: [] };
  for (let i = 0; i < n; i++) {
    const x0 = (i / n - 0.5) * w * 1.15,
      x1 = ((i + 1) / n - 0.5) * w * 1.15,
      xm = (x0 + x1) / 2,
      q = v[i % 2];
    q.push(
      [x0, 3.25, -1.1],
      [x0, 2.72, 1.25],
      [x1, 2.72, 1.25],
      [x0, 3.25, -1.1],
      [x1, 2.72, 1.25],
      [x1, 3.25, -1.1],
      [x0, 2.72, 1.25],
      [xm, 2.3, 1.32],
      [x1, 2.72, 1.25],
    );
  }
  return {
    std: LP.merge(parts),
    cloth: sway(LP.merge([tris(v[0], a), tris(v[1], b)]), (x, y, z) => (y < 2.6 ? 0.5 : 0.08)),
  };
}
/** 문양 양탄자 */
export function carpet(w = 3, d = 4.4, a = C.ruby, b = C.gold, c = C.teal) {
  const L = (kw, kd, y, col, ry = 0, x = 0, z = 0) =>
    at(LP.box(w * kw, 0.05, d * kd, col, { jitter: 0.03 }), { x, z, y, ry });
  const parts = [
    L(1, 1, 0, a),
    L(0.86, 0.9, 0.02, b),
    L(0.78, 0.84, 0.04, a),
    L(0.3, (0.3 * w) / d, 0.06, c, Math.PI / 4),
    L(0.17, (0.17 * w) / d, 0.08, b, Math.PI / 4),
  ];
  for (const s of [-1, 1]) {
    parts.push(L(0.17, (0.17 * w) / d, 0.06, b, Math.PI / 4, 0, s * d * 0.29));
    for (let i = 0; i < 9; i++)
      parts.push(LP.box(0.07, 0.04, 0.3, C.cream).translate((i / 8 - 0.5) * w * 0.94, 0, s * (d / 2 + 0.14)));
  }
  return LP.merge(parts);
}
export function pot({ h = 1, r = 0.45, a = 0xd97b4a, b = C.teal, c = C.cream } = {}) {
  return lathe(
    [
      [r * 0.55, 0],
      [r * 0.98, h * 0.3],
      [r, h * 0.5],
      [r * 0.86, h * 0.66],
      [r * 0.42, h * 0.84],
      [r * 0.58, h],
      [r * 0.4, h * 0.94],
      [0, h * 0.9],
    ],
    9,
    (i, j) => (j === 1 ? b : j === 2 ? (i % 2 ? c : a) : j > 4 ? C.woodLo : a),
  );
}
/** 크고 작은 도자기 무리 */
export function potCluster(seed = 1) {
  const R = LP.rng(seed),
    P = [
      [0xd97b4a, C.teal],
      [C.teal, C.gold],
      [C.cream, C.ruby],
      [0xc65f45, C.gold],
    ],
    parts = [];
  for (let i = 0; i < 4; i++) {
    const [a, b] = P[(i + seed) % 4],
      h = [1.5, 1.05, 0.8, 0.95][i];
    parts.push(
      at(pot({ h, r: h * 0.42, a, b }), {
        x: [0, 1, -0.75, 0.35][i],
        z: [0, 0.25, 0.45, 0.95][i],
        ry: R() * 6,
        rz: i === 3 ? 1.35 : 0,
        y: i === 3 ? 0.35 : 0,
      }),
    );
  }
  return LP.merge(parts);
}
/** 슬라임 낙타: 말랑한 몸 + 혹 둘 + 안장 깔개. {body, head}로 나눠 숨쉬고 끄덕이게 한다 */
export function camel({ color = 0xe8a95e, hi = 0xffd99a, rug = C.ruby } = {}) {
  const blob = (r, x, y, z, sx = 1, sy = 1, sz = 1, c = color) =>
    LP.paint(new THREE.IcosahedronGeometry(r, 2).scale(sx, sy, sz).translate(x, y, z), c, {
      top: hi,
      topMix: 0.8,
      jitter: 0.04,
    });
  const parts = [
    blob(1.25, 0, 0.92, 0, 0.9, 0.78, 1.25),
    blob(0.55, 0, 1.95, 0.62, 0.9, 1.1, 0.85),
    blob(0.62, 0, 2.0, -0.62, 0.9, 1.1, 0.85),
    blob(0.42, 0.62, 0.3, 0.95, 1, 0.8, 1.1),
    blob(0.42, -0.62, 0.3, 0.95, 1, 0.8, 1.1),
    blob(0.42, 0.66, 0.3, -0.95, 1, 0.8, 1.1),
    blob(0.42, -0.66, 0.3, -0.95, 1, 0.8, 1.1),
  ];
  parts.push(
    LP.paint(
      new THREE.CylinderGeometry(1.2, 1.34, 0.95, 12, 1, true, 0, TAU).scale(0.94, 1, 0.34).translate(0, 1.36, 0),
      rug,
    ),
    LP.box(2.36, 0.12, 0.92, C.gold).translate(0, 0.86, 0),
    at(LP.cyl(0.3, 0.3, 1.0, 7, C.teal), { y: 1.86, z: -0.0, rz: Math.PI / 2, x: 0.5 }),
  );
  for (const s of [-1, 1])
    parts.push(
      at(LP.bevelBox(0.4, 0.62, 0.6, 0.1, C.wood), { x: s * 1.24, y: 0.62 }),
      LP.box(0.44, 0.1, 0.24, C.gold).translate(s * 1.26, 0.95, 0),
    );
  parts.push(
    limb(
      [
        [0, 1.4, -1.45],
        [0, 1.2, -1.85],
        [0, 0.75, -1.9],
      ],
      0.09,
      0.05,
      color,
    ),
    LP.ico(0.16, 0, C.woodLo).translate(0, 0.7, -1.9),
  );
  const h = [
    limb(
      [
        [0, -0.75, -0.35],
        [0, -0.1, 0.25],
        [0, 0.65, 0.2],
      ],
      0.44,
      0.34,
      color,
      { top: hi },
    ),
    blob(0.6, 0, 1.0, 0.35, 0.95, 0.85, 1.05),
    blob(0.36, 0, 0.8, 0.88, 1.15, 0.75, 0.8, hi),
    at(LP.torus(0.37, 0.06, 4, 10, C.ruby), { y: 0.2, z: 0.24, rx: Math.PI / 2 }),
    LP.ico(0.13, 0, C.goldHi).translate(0, 0.08, 0.64),
  ];
  for (const s of [-1, 1])
    h.push(
      at(LP.ico(0.13, 1, 0x3a2340), { x: s * 0.34, y: 1.14, z: 0.82, sz: 0.5 }),
      LP.ico(0.045, 0, 0xffffff).translate(s * 0.3, 1.2, 0.9),
      at(LP.box(0.34, 0.1, 0.1, color), { x: s * 0.34, y: 1.22, z: 0.84, rz: -s * 0.15 }),
      at(LP.cone(0.14, 0.36, 5, color), { x: s * 0.42, y: 1.32, z: 0.2, rz: -s * 0.8 }),
      LP.ico(0.09, 0, C.rubyHi).translate(s * 0.44, 0.92, 0.8),
    );
  h.push(LP.box(0.26, 0.05, 0.06, 0x8a4a3c).translate(0, 0.68, 1.15));
  return { body: LP.merge(parts), head: LP.merge(h) };
}
/** 모닥불 자리(돌+장작). 불꽃은 따로 */
export function campfire() {
  const p = [];
  for (let i = 0; i < 9; i++)
    p.push(at(LP.rock(0.26, C.stoneLo, { seed: i }), { x: Math.cos(i * 0.7) * 0.95, z: Math.sin(i * 0.7) * 0.95 }));
  for (let i = 0; i < 4; i++)
    p.push(
      at(LP.cyl(0.1, 0.13, 1.3, 5, C.woodLo), {
        x: Math.cos(i * 1.57) * 0.5,
        z: Math.sin(i * 1.57) * 0.5,
        y: 0.08,
        rz: Math.cos(i * 1.57) * 1.1,
        rx: -Math.sin(i * 1.57) * 1.1,
      }),
    );
  return LP.merge(p);
}

/** 천막 줄에 매다는 등불 */
export const lantern = (color) =>
  LP.merge([
    lathe(
      [
        [0.1, -0.34],
        [0.26, -0.16],
        [0.26, 0.12],
        [0.1, 0.28],
      ],
      7,
      (i) => (i % 2 ? color : C.goldHi),
    ),
    LP.cyl(0.12, 0.14, 0.1, 6, C.woodLo).translate(0, 0.26, 0),
  ]);
