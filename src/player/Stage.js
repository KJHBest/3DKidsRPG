// 타이틀 / 월드맵 / 꾸미기 방이 함께 쓰는 무대: 구름 바다 위에 뜬 초원 섬과 여덟 세상의 미니 섬.
import * as THREE from 'three';
import * as LP from '../gfx/lowpoly.js';
import { U, FOG_PARS, getMat, glowSprite } from '../gfx/materials.js';
import { Sky } from '../gfx/Sky.js';
import { applyThemeUniforms, makeLights } from '../world/Level.js';
import { SlimeModel, warmupMeshes } from './SlimeModel.js';
import { prebuildNext } from './cosmetics.js';

const { place: P, clamp, lerp } = LP,
  PI = Math.PI,
  TAU = PI * 2;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));

const THEME = {
  sky: { top: 0x3a7cec, mid: 0x8fd0ff, bottom: 0xffd3e6, sunSize: 0 },
  sun: { dir: [-0.42, 0.74, 0.52], color: 0xfff0d2, intensity: 2.65, shadow: 0.8 },
  hemi: { sky: 0xcfe2ff, ground: 0xa58fc4, intensity: 1.35 },
  fog: { color: 0xbcd3fb, glow: 0xffd9e2, near: 16, far: 120, height: [-6, 9, 0.7] },
  rim: { color: 0xfff0f6, strength: 0.4 },
  wind: 0.4,
  clouds: { count: 10, color: 0xefeaff, bottom: 0xc3c0f0, yMin: 26, yMax: 62, rMin: 110, rMax: 200, size: 1.1, seed: 9 },
};

// ───────────────── 섬 만들기 ─────────────────
/** 떠 있는 섬. 윗면은 y=0 부근의 완만한 언덕, 가장자리엔 늘어진 잔디 입술 */
function floatIsland({ r, h = r * 0.9, top, lip = top, side = 0xc08a62, bottom = 0x8f72a2, seed = 1, n = 18, bump = 0.12 }) {
  const R = LP.rng(seed),
    rim = range(n, () => R.range(0.9, 1.08)),
    at = (i, k, y, w = 0) => {
      const q = ((i % n) + n) % n,
        a = (q / n) * TAU,
        j = lerp(1, rim[q], k) * (1 + LP.noise2(q * 1.9, k * 4 + y, seed) * w);
      return [Math.cos(a) * r * k * j, y, Math.sin(a) * r * k * j];
    };
  const hill = (p) => [
    p[0],
    p[1] + LP.noise2(p[0] * 0.6, p[2] * 0.6, seed) * bump * clamp((Math.hypot(p[0], p[2]) / r) * 2 - 0.5),
    p[2],
  ];
  const topV = [],
    lipV = [],
    sideV = [],
    quad = (V, a, b, c, d) => V.push(...a, ...b, ...c, ...a, ...c, ...d); // 바깥에서 볼 때 반시계
  const rows = [0, 0.3, 0.55, 0.78, 1],
    lv = [
      [0.97, -0.02],
      [0.95, -0.2],
      [0.72, -0.5],
      [0.4, -0.78],
      [0.06, -1],
    ];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < rows.length - 1; j++) {
      const a = hill(at(i, rows[j], 0)),
        b = hill(at(i + 1, rows[j], 0)),
        c = hill(at(i + 1, rows[j + 1], 0)),
        d = hill(at(i, rows[j + 1], 0));
      if (j) quad(topV, a, b, c, d);
      else topV.push(...a, ...c, ...d);
    }
    const e0 = hill(at(i, 1, 0)),
      e1 = hill(at(i + 1, 1, 0)),
      d0 = -0.09 * r ** 0.6 * (i % 2 ? 1.5 : 0.8),
      d1 = -0.09 * r ** 0.6 * (i % 2 ? 0.8 : 1.5);
    quad(lipV, e0, e1, at(i + 1, 1.015, d1), at(i, 1.015, d0));
    for (let j = 0; j < lv.length - 1; j++)
      quad(
        sideV,
        at(i, lv[j][0], lv[j][1] * h, 0.16),
        at(i + 1, lv[j][0], lv[j][1] * h, 0.16),
        at(i + 1, lv[j + 1][0], lv[j + 1][1] * h, 0.16),
        at(i, lv[j + 1][0], lv[j + 1][1] * h, 0.16),
      );
  }
  const mk = (v) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    return g;
  };
  return LP.merge([
    LP.paint(mk(topV), top, { jitter: 0.07, seed }),
    LP.paint(mk(lipV), lip, { jitter: 0.08, seed }),
    LP.paint(mk(sideV), bottom, { top: side, jitter: 0.1, seed }),
  ]);
}
/** 빨간 버섯 지붕과 표면에 붙은 흰 점 */
function mushroomRoof() {
  const prof = [
      [0, 1.5],
      [1.75, 1.42],
      [1.98, 1.58],
      [1.9, 2.05],
      [1.5, 2.62],
      [0.85, 3.02],
      [0, 3.14],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    out = [LP.paint(new THREE.LatheGeometry(prof, 14), 0xf0465e, { top: 0xff8a80, topMix: 0.7, jitter: 0.05 })];
  for (const [a, k, r] of [
    [0.1, 0.35, 0.3],
    [0.95, 0.6, 0.22],
    [1.75, 0.25, 0.26],
    [-0.7, 0.62, 0.26],
    [-1.4, 0.2, 0.22],
    [-2.3, 0.5, 0.3],
    [2.7, 0.55, 0.28],
    [0.45, 0.05, 0.2],
    [-0.35, 0.08, 0.16],
  ]) {
    const A = prof[3].clone().lerp(prof[5], k),
      up = new THREE.Vector3(Math.sin(a) * 0.8, 0.45 + k * 0.6, Math.cos(a) * 0.8).normalize(),
      rr = A.x * (1 + Math.sin(k * PI) * 0.12),
      yy = A.y + Math.sin(k * PI) * 0.16;
    out.push(
      LP.cyl(r * 0.8, r, 0.09, 8, 0xfff6e4, { jitter: 0.03 })
        .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), up))
        .translate(Math.sin(a) * rr, yy, Math.cos(a) * rr),
    );
  }
  return out;
}
/** 집으로 쓰는 커다란 버섯 */
function mushroomHouse() {
  const parts = [P(LP.cyl(0.92, 1.12, 1.55, 10, 0xfff0d6, { jitter: 0.04 }), {}), ...mushroomRoof()];
  parts.push(
    P(
      LP.extrude(
        [
          [-0.33, 0],
          [0.33, 0],
          [0.33, 0.6],
          [0.2, 0.84],
          [0, 0.92],
          [-0.2, 0.84],
          [-0.33, 0.6],
        ],
        0.16,
        0x8f5a3a,
        { bevel: 0.03 },
      ),
      { z: 1.05, y: 0.02 },
    ),
    P(
      LP.extrude(
        [
          [-0.23, 0],
          [0.23, 0],
          [0.23, 0.55],
          [0.12, 0.74],
          [-0.12, 0.74],
          [-0.23, 0.55],
        ],
        0.1,
        0xd98a4e,
      ),
      { z: 1.13, y: 0.04 },
    ),
    LP.ico(0.045, 0, 0xffd45c).translate(0.13, 0.42, 1.22),
  );
  for (const a of [-0.95, 0.95])
    parts.push(
      P(LP.cyl(0.24, 0.24, 0.1, 10, 0x8f5a3a).rotateX(PI / 2), { x: Math.sin(a) * 1.0, y: 0.95, z: Math.cos(a) * 1.0, ry: a }),
    );
  parts.push(
    P(LP.cyl(0.16, 0.18, 0.7, 6, 0xb97a5a), { x: 0.95, y: 2.4, z: -0.4 }),
    P(LP.cyl(0.22, 0.22, 0.12, 6, 0x8f5a3a), { x: 0.95, y: 3.05, z: -0.4 }),
  );
  const glow = LP.merge(
    [-0.95, 0.95].map((a) =>
      P(LP.cyl(0.18, 0.18, 0.12, 10, 0xffdf8a).rotateX(PI / 2), { x: Math.sin(a) * 1.0, y: 0.95, z: Math.cos(a) * 1.0, ry: a }),
    ),
  );
  return { body: LP.merge(parts), glow };
}

// ───────────────── 여덟 세상의 미니 섬 ─────────────────
const MINI = {
  meadow: () => {
    const mill = P(LP.cyl(0.42, 0.62, 1.7, 8, 0xfff0dc), { x: 0.2 });
    return {
      std: [
        floatIsland({ r: 2.4, top: 0x86d65c, seed: 11 }),
        mill,
        P(LP.cone(0.6, 0.65, 8, 0xe8604f), { x: 0.2, y: 1.7 }),
        P(LP.tree({ h: 2, r: 0.7, seed: 3 }), { x: -1.3, z: 0.3 }),
        P(LP.bush({ r: 0.4, seed: 2 }), { x: 1.4, z: 0.6 }),
      ],
      spin: {
        geo: LP.merge([
          LP.ico(0.12, 0, 0x8a5a3c),
          ...range(4, (i) => P(LP.box(0.26, 1.1, 0.05, 0xfff8ea).translate(0.08, 0.1, 0), { rz: (i * PI) / 2 })),
        ]),
        at: [0.2, 1.75, 0.66],
        axis: 'z',
        speed: 0.9,
      },
    };
  },
  desert: () => ({
    std: [
      floatIsland({ r: 2.5, top: 0xffd27a, side: 0xe0975a, bottom: 0xb87a94, seed: 12 }),
      P(LP.cone(1.25, 1.5, 4, 0xf6b553, { top: 0xffe39a }), { x: 0.5, z: -0.3, ry: 0.5 }),
      P(LP.cone(0.65, 0.8, 4, 0xf6b553, { top: 0xffe39a }), { x: -0.75, z: -0.9, ry: 0.2 }),
      P(LP.palm({ h: 2, len: 1, fronds: 7 }), { x: -1.3, z: 0.6 }),
    ],
  }),
  snow: () => ({
    std: [
      floatIsland({ r: 2.4, top: 0xf4fbff, side: 0x9fc4e8, bottom: 0x7a83c4, seed: 13 }),
      ...[
        [-1, 0.2, 2.3],
        [-0.2, -0.9, 2.9],
        [1.3, -0.5, 2],
      ].map(([x, z, h], i) => P(LP.pine({ h, r: 0.75, snow: 0xffffff, seed: i }), { x, z })),
      P(LP.paint(new THREE.SphereGeometry(0.72, 9, 5, 0, TAU, 0, PI / 2), 0xe6f4ff, { top: 0xffffff }), { x: 0.6, z: 0.7 }),
      P(LP.cyl(0.26, 0.26, 0.4, 8, 0xc4e2fa).rotateX(PI / 2), { x: 0.6, y: 0.2, z: 1.15 }),
    ],
  }),
  amazon: () => ({
    std: [
      floatIsland({ r: 2.5, top: 0x3fae5e, side: 0x9a8660, bottom: 0x7074b4, seed: 14 }),
      P(LP.tree({ h: 3.4, r: 1.35, leaf: 0x2f9f55, leafTop: 0x8fe06a, seed: 5 }), { x: -0.2, z: -0.3 }),
      P(LP.palm({ h: 2.4, len: 1.1, seed: 2 }), { x: 1.3, z: 0.3 }),
      P(LP.mushroom({ h: 0.5, r: 0.45, cap: 0xb06be8 }), { x: -1.3, z: 0.9 }),
    ],
  }),
  volcano: () => ({
    std: [
      floatIsland({ r: 2.5, top: 0x8a6474, lip: 0xa86a70, side: 0x86647e, bottom: 0x6d5f9c, seed: 15 }),
      P(LP.roughen(new THREE.CylinderGeometry(0.5, 1.7, 2.1, 9, 3).toNonIndexed(), 0.06, 3), { y: 1.05 }),
    ].map((g, i) => (i ? LP.paint(g, 0x7a5468, { top: 0xc86a58 }) : g)),
    glow: [
      P(LP.cyl(0.42, 0.42, 0.1, 9, 0xffa03a), { y: 2.05 }),
      ...[-0.15, 1.7, 4.0].map((a) =>
        P(LP.box(0.2, 1.25, 0.1, 0xff6a2b, { top: 0xffc04a }), {
          x: Math.sin(a) * 1.22,
          y: 0.82,
          z: Math.cos(a) * 1.22,
          ry: a,
          rx: -0.52,
        }),
      ),
    ],
    puff: [0, 2.6, 0, 0xb8a4c0],
  }),
  castle: () => {
    const tower = (x, z, h, r = 0.36) => [
      P(LP.cyl(r, r * 1.12, h, 8, 0xd9d2f2), { x, z }),
      P(LP.cone(r * 1.4, h * 0.42 + 0.25, 8, 0x6a5ad0, { top: 0x9a8cf5 }), { x, y: h, z }),
      P(LP.box(0.12, 0.24, 0.05, 0xffe08a), { x, y: h * 0.68, z: z + r * 0.98 }),
    ];
    return {
      std: [
        floatIsland({ r: 2.5, top: 0x7bb884, side: 0xa39acc, bottom: 0x7468b4, seed: 16 }),
        ...tower(0, -0.3, 2.5, 0.48),
        ...tower(-1, 0.2, 1.6),
        ...tower(1, 0.2, 1.7),
        P(LP.box(2, 0.85, 0.35, 0xcac1ea), { z: 0.3 }),
        P(LP.box(0.5, 0.6, 0.1, 0x6b4a3a), { z: 0.5 }),
      ],
    };
  },
  sky: () => ({
    std: [
      floatIsland({ r: 2.3, top: 0xffb8e2, side: 0xc79af2, bottom: 0x7a78e0, seed: 17 }),
      ...[
        [-1.2, 0.5, 0.9],
        [1.2, 0.2, 1.2],
      ].map(([x, z, h], i) => P(LP.crystal({ h, color: i ? 0x9fd8ff : 0xffa9dc, seed: i + 2 }), { x, z })),
    ],
    glow: [
      ...[0xff7d8e, 0xffd45c, 0x7fe08a, 0x6fc4ff, 0xc08bff].map((c, i) =>
        P(LP.paint(new THREE.TorusGeometry(1.25 - i * 0.13, 0.065, 4, 14, PI), c), {}),
      ),
    ],
    spin: { geo: starGeo(0.42), at: [0, 2.15, 0], axis: 'y', speed: 1.4, glow: true },
  }),
  park: miniPark,
};
/** 놀이공원 섬: 관람차, 회전목마, 줄무늬 천막, 깃발 */
function miniPark() {
  const WHEEL = { x: -0.75, y: 1.78, z: -0.45, r: 1.38 },
    CARO = { x: 1.2, z: 0.45 };
  const C = [0xff6f8f, 0xffb14d, 0xffe05c, 0x7fdc7a, 0x5cc8ff, 0x7f8dff, 0xc583ff, 0xff8fd0];
  /** 세로 줄무늬 천막 지붕 */
  const canopy = (r, h, n, a, b) =>
    LP.merge(
      range(n, (i) =>
        LP.paint(new THREE.ConeGeometry(r, h, 1, 1, true, (i / n) * TAU, TAU / n).translate(0, h / 2, 0), i % 2 ? a : b, {
          jitter: 0.03,
        }),
      ),
    );
  const legs = [-1, 1].flatMap((side) =>
    [-1, 1].map((front) => {
      const g = LP.cyl(0.05, 0.075, 1.95, 6, 0xfff3e2);
      return P(g, { x: WHEEL.x + side * 0.72, z: WHEEL.z + front * 0.24, rz: side * 0.38, rx: -front * 0.09 });
    }),
  );
  const std = [
    floatIsland({ r: 2.6, top: 0xffb9d6, lip: 0xff8fbc, side: 0xb98ae0, bottom: 0x7a6cc8, seed: 18 }),
    P(LP.cyl(0.62, 0.66, 0.05, 14, 0xffefcf, { jitter: 0.04 }), { x: 0.1, y: 0.0, z: 1.25 }),
    ...legs,
    // 매표소 천막
    P(LP.cyl(0.36, 0.36, 0.42, 8, 0xfff3e2), { x: -1.35, z: 1.05 }),
    P(canopy(0.52, 0.42, 10, 0xff6f8f, 0xffffff), { x: -1.35, y: 0.42, z: 1.05 }),
    // 회전목마 받침과 기둥
    P(LP.cyl(0.78, 0.84, 0.13, 14, 0xffdf8a, { top: 0xfff2c4 }), { ...CARO, y: 0 }),
    ...[
      [0.35, -1.55, 0.42],
      [-1.85, -0.1, 0.36],
      [2.0, -0.6, 0.38],
    ].map(([x, z, r], i) => P(LP.bush({ r, seed: i + 4, leaf: 0x5cc98a, leafTop: 0xc4f59a }), { x, z })),
  ];
  // 장대 깃발
  const poles = [
    [0.55, -1.3, 1.9, 0xffd34d],
    [2.05, 0.9, 1.35, 0x5cc8ff],
    [-2.0, 0.7, 1.35, 0xff6f8f],
  ];
  const flags = poles.map(([x, z, h, color], i) => ({
    geo: LP.extrude(
      [
        [0, 0],
        [0.62, -0.17],
        [0, -0.34],
      ].reverse(),
      0.03,
      color,
      { top: 0xffffff, topMix: 0.25 },
    ),
    at: [x, h, z],
    wave: i,
  }));
  poles.forEach(([x, z, h]) =>
    std.push(P(LP.cyl(0.03, 0.04, h, 5, 0xfff3e2), { x, z }), LP.ico(0.06, 0, 0xffd45c).translate(x, h + 0.03, z)),
  );

  const wheel = LP.merge([
    ...[-0.13, 0.13].flatMap((z) => [
      LP.torus(WHEEL.r, 0.045, 5, 24, 0xff7fb0, { jitter: 0.04 }).translate(0, 0, z),
      LP.torus(WHEEL.r * 0.52, 0.03, 4, 18, 0xffd6e8).translate(0, 0, z),
    ]),
    ...range(8, (i) => P(LP.box(0.04, WHEEL.r, 0.3, 0xffffff, { jitter: 0.03 }), { rz: (i / 8) * TAU })),
    P(LP.cyl(0.17, 0.17, 0.52, 10, 0xffd45c).translate(0, -0.26, 0), { rx: PI / 2 }),
    ...range(8, (i) => {
      const a = ((i + 0.5) / 8) * TAU;
      return LP.ico(0.23, 1, C[i], { top: 0xffffff, topMix: 0.3 }).translate(Math.cos(a) * WHEEL.r, Math.sin(a) * WHEEL.r, 0);
    }),
  ]);
  const horse = (i) => {
    const y = 0.42 + (i % 2) * 0.12,
      body = [0xffffff, 0xffd6e6, 0xfff0b8, 0xd6e8ff][i % 4];
    return LP.merge([
      LP.cyl(0.018, 0.018, 0.85, 5, 0xffd45c).translate(0, 0.12, 0),
      P(LP.ico(0.12, 1, body), { y, sx: 0.72, sz: 1.35 }),
      P(LP.ico(0.075, 1, body), { y: y + 0.14, z: 0.15, sx: 0.7, sz: 1.2 }),
      P(LP.box(0.03, 0.16, 0.12, C[i]), { y: y + 0.05, z: 0.06 }),
      P(LP.cone(0.05, 0.16, 5, C[(i + 3) % 8]).rotateX(PI), { y: y + 0.04, z: -0.14, rx: 0.7 }),
    ])
      .translate(0.56, 0, 0)
      .rotateY((i / 6) * TAU);
  };
  const carousel = LP.merge([
    LP.cyl(0.15, 0.19, 0.95, 8, 0xfff3e2, { top: 0xffc4dc }).translate(0, 0.1, 0),
    ...range(6, horse),
    LP.cyl(0.82, 0.82, 0.12, 14, 0xffe08a).translate(0, 0.95, 0),
    P(canopy(0.92, 0.5, 14, 0x5cc8ff, 0xffffff), { y: 1.06 }),
    LP.ico(0.09, 1, 0xffd45c).translate(0, 1.6, 0),
  ]);
  const bulbs = LP.merge([
    ...range(16, (i) =>
      LP.ico(0.045, 0, i % 2 ? 0xfff0a0 : 0xffffff).translate(
        Math.cos((i / 16) * TAU) * WHEEL.r,
        Math.sin((i / 16) * TAU) * WHEEL.r,
        0.2,
      ),
    ),
    LP.extrude(
      range(10, (i) => [
        Math.cos((i / 10) * TAU + PI / 2) * (i % 2 ? 0.13 : 0.27),
        Math.sin((i / 10) * TAU + PI / 2) * (i % 2 ? 0.13 : 0.27),
      ]),
      0.06,
      0xffe96a,
    ).translate(0, 0, 0.3),
  ]);
  const at = [WHEEL.x, WHEEL.y, WHEEL.z];
  return {
    std,
    glow: [
      ...range(14, (i) =>
        LP.ico(0.04, 0, i % 2 ? 0xffe98a : 0xffffff).translate(
          CARO.x + Math.cos((i / 14) * TAU) * 0.86,
          1.02,
          CARO.z + Math.sin((i / 14) * TAU) * 0.86,
        ),
      ),
      P(LP.box(0.2, 0.2, 0.04, 0xffe08a), { x: -1.35, y: 0.14, z: 1.4 }),
    ],
    spin: [
      { geo: wheel, at, axis: 'z', speed: 0.42 },
      { geo: bulbs, at, axis: 'z', speed: 0.42, glow: true },
      { geo: carousel, at: [CARO.x, 0.08, CARO.z], axis: 'y', speed: 0.9 },
    ],
    flags,
  };
}
function starGeo(r) {
  return LP.extrude(
    range(10, (i) => {
      const a = (i / 10) * TAU + PI / 2,
        k = i % 2 ? r * 0.52 : r;
      return [Math.cos(a) * k, Math.sin(a) * k];
    }),
    r * 0.4,
    0xffe45c,
    { bevel: r * 0.12 },
  );
}
/** [id, x, y, z, 크기] — 타이틀 화면 뒤쪽 하늘에 부채꼴로 */
const LAYOUT = [
  ['meadow', -15, 0.2, -13, 1.15],
  ['desert', -24, 5.2, -29, 1.8],
  ['snow', -11.5, 7.6, -36, 1.9],
  ['amazon', 26, 6.2, -30, 1.8],
  ['volcano', 12.5, 9.2, -40, 2],
  ['castle', 15, 0.4, -13, 1.2],
  ['sky', 0.5, 14, -46, 2.1],
  ['park', -1.6, 2.7, -31, 1.45],
];

// ───────────────── 하늘 소품 ─────────────────
function rainbow(r, w) {
  const m = new THREE.Mesh(
    new THREE.RingGeometry(r - w, r, 72, 1, 0, PI),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { uR: { value: new THREE.Vector2(r - w, r) } },
      vertexShader:
        'varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader:
        'varying vec2 p; uniform vec2 uR; void main(){ float t = (length(p) - uR.x) / (uR.y - uR.x); float k = floor(clamp(t, 0., .999) * 7.) / 6.; vec3 c = .62 + .38 * cos(6.2831 * (.78 - k * .8 + vec3(0., .67, .33))); float a = smoothstep(0., .06, t) * smoothstep(1., .94, t) * smoothstep(-2., 22., p.y) * .5; gl_FragColor = vec4(c * 1.05, a); }',
    }),
  );
  m.renderOrder = -5;
  return m;
}
/** 섬 끝에서 떨어지는 폭포 */
function waterfall(w, h) {
  const g = new THREE.PlaneGeometry(w, h, 6, 12).translate(0, -h / 2, 0),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = -p.getY(i) / h;
    p.setX(i, p.getX(i) * (1 + t * 0.5));
    p.setZ(i, Math.sqrt(t) * 0.55 - p.getX(i) ** 2 * 0.25);
  }
  return new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { ...U },
      vertexShader:
        'varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec2 vUv; varying vec3 vW; uniform float uTime; ${FOG_PARS}
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); vec4 h = fract(sin(vec4(dot(i, vec2(12.9,78.2)), dot(i+vec2(1,0), vec2(12.9,78.2)), dot(i+vec2(0,1), vec2(12.9,78.2)), dot(i+vec2(1,1), vec2(12.9,78.2)))) * 43758.5); return mix(mix(h.x,h.y,f.x), mix(h.z,h.w,f.x), f.y); }
      void main(){ float s = n(vec2(vUv.x * 9., vUv.y * 5. + uTime * 2.6)); float band = smoothstep(.52, .6, s); vec3 c = mix(vec3(.30,.72,.98), vec3(.93,1.,1.), band); float a = mix(.8, .95, band) * smoothstep(0., .4, vUv.y) * smoothstep(0., .08, vUv.x) * smoothstep(1., .92, vUv.x); gl_FragColor = vec4(applyWorldFog(c, vW), a); }`,
    }),
  );
}
/** 풀포기 인스턴스 (밟는 곳을 피해 눕는 공용 grass 재질) */
function grassTufts(points) {
  const R = LP.rng(5),
    v = [],
    col = [],
    c0 = new THREE.Color(0x5cb84a),
    c1 = new THREE.Color(0xd2f28a);
  for (let i = 0; i < 5; i++) {
    const a = R() * TAU,
      w = 0.035 + R() * 0.02,
      h = R.range(0.2, 0.36),
      dx = Math.cos(a),
      dz = Math.sin(a),
      ox = R.range(-0.12, 0.12),
      oz = R.range(-0.12, 0.12),
      l = R.range(0.03, 0.12);
    v.push(ox - dx * w, 0, oz - dz * w, ox + dx * w, 0, oz + dz * w, ox + dz * l, h, oz - dx * l);
    for (const c of [c0, c0, c1]) col.push(c.r, c.g, c.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setAttribute(
    'normal',
    new THREE.Float32BufferAttribute(
      v.map((_, i) => (i % 3 === 1 ? 1 : 0)),
      3,
    ),
  );
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return instanced(g, 'grass', points);
}
function instanced(geo, mat, pts) {
  const m = new THREE.InstancedMesh(geo, getMat(mat), pts.length),
    o = new THREE.Object3D();
  pts.forEach((p, i) => {
    o.position.set(p.x, p.y ?? 0, p.z);
    o.rotation.set(0, p.ry ?? 0, 0);
    o.scale.setScalar(p.s ?? 1);
    if (p.sy) o.scale.y *= p.sy;
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
  });
  return m;
}

// ───────────────── 카메라 구도 ─────────────────
/** 화면비별 구도. pos/look: 슬라임 기준 위치, fov: 세로 시야각, at: 슬라임이 놓일 화면 위치(가운데 기준 비율, +x 오른쪽 +y 아래) */
const SHOTS = {
  title: (a) =>
    a < 0.8
      ? { pos: [0, 2.7, 11.6], look: [0, 0.95, 0], fov: 40, at: [0, 0.06] }
      : { pos: [0.5, 1.95, 7.6], look: [0, 0.95, 0], fov: 38, at: [0, 0.1] },
  map: (a) =>
    a < 0.8
      ? { pos: [0, 7.5, 21], look: [0, 3.2, -8], fov: 52, at: [0, 0] }
      : { pos: [0, 6.6, 15], look: [0, 4.0, -8], fov: 48, at: [0, 0] },
  // 전신 + 모자 + 날개(가로 약 2.6m, 세로 약 2.3m)가 자기 칸 안에 다 들어오는 거리
  shop: (a) => {
    const wide = a >= 0.8,
      boxW = wide ? 0.4 : 1,
      boxH = wide ? 0.86 : 0.43,
      need = Math.max(2.35 / boxH, 2.6 / (boxW * a)),
      fov = 30,
      d = need / 2 / Math.tan((fov * PI) / 360);
    return { pos: [0, 0.85 + d * 0.13, d], look: [0, 0.85, 0], fov, at: wide ? [-0.29, 0.02] : [0, -0.265] };
  },
};

export class Stage {
  constructor(game) {
    this.game = game;
    this.mode = 'title';
    this.t = 0;
    this.spin = 0;
    this.yaw = 0;
    this.nextAct = 2.5;
    this.y = 0;
    this.vy = 0;
    this.lastEnter = -9;
    this.anim = [];
    this.grade = {
      exposure: 1.02,
      saturation: 1.06,
      contrast: 1.03,
      vignette: 0.24,
      bloom: 0.26,
      bloomThreshold: 1.08,
      lift: 0x000000,
    };
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.1, 900);
    this.camera.view = { enabled: true, fullWidth: 1, fullHeight: 1, offsetX: 0, offsetY: 0, width: 1, height: 1 };
    const { sun } = makeLights(THEME, this.scene, 2048, 8);
    sun.position
      .set(...THEME.sun.dir)
      .normalize()
      .multiplyScalar(60);
    this.sky = new Sky(THEME);
    this.scene.add(this.sky.group);
    this._island();
    this._miniWorlds();
    this._cloudSea();
    this._friends();
    this.model = new SlimeModel();
    this.scene.add(this.model.group);
    this.cam = null;
    const blob = new THREE.Mesh(
      new THREE.CircleGeometry(0.62, 20).rotateX(-PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x2f6a4a, transparent: true, opacity: 0.32, depthWrite: false }),
    );
    blob.position.y = 0.05;
    this.blob = blob;
    this.scene.add(blob);
  }
  /** 정적 지오메트리 묶음 → 메시 */
  _mesh(list, mat = 'std', parent = this.scene, cast = mat === 'std') {
    const m = new THREE.Mesh(LP.merge(list), getMat(mat));
    m.castShadow = cast;
    m.receiveShadow = mat === 'std';
    parent.add(m);
    return m;
  }

  // ── 가운데 섬 ─────────────────────────────────────────
  _island() {
    const R = LP.rng(31),
      H = { x: 3.35, z: -2.3 },
      tree = { x: -3.6, z: -2.0 },
      S = []; // 집 / 큰 나무 자리
    S.push(floatIsland({ r: 6.2, h: 5.2, top: 0x86d35a, lip: 0x6cc24a, seed: 8, n: 26, bump: 0.16 }));
    S.push(P(LP.cyl(1.5, 1.56, 0.07, 16, 0xf1dfb4, { jitter: 0.05 }), { y: -0.03 })); // 주인공이 서는 둥근 마당
    const stone = (x, z, s) =>
      S.push(
        P(LP.cyl(0.26 * s, 0.3 * s, 0.1, 7, R.pick([0xe9dcc4, 0xd8cbe0, 0xf4e8cc]), { jitter: 0.07, seed: (x * 99) | 0 }), {
          x,
          z,
          y: -0.02,
          ry: R() * 6,
        }),
      );
    range(5, (i) =>
      stone(lerp(1.4, 2.65, i / 4) + R.range(-0.1, 0.1), lerp(-0.75, -1.35, i / 4) + R.range(-0.1, 0.1), R.range(0.8, 1.15)),
    );
    range(5, (i) => stone(-0.3 + R.range(-0.25, 0.25) - i * 0.12, 1.75 + i * 0.62, R.range(0.9, 1.3)));
    S.push(
      P(LP.tree({ h: 3.9, r: 1.35, leaf: 0x4dbb5a, leafTop: 0xc8f277, trunk: 0x9a6a48, seed: 6 }), tree),
      P(LP.tree({ h: 2.1, r: 0.72, leaf: 0xf58fb8, leafTop: 0xffd9e8, seed: 9 }), { x: -5.0, z: 0.1 }),
      P(LP.tree({ h: 2.2, r: 0.75, leaf: 0x58c65a, leafTop: 0xd6f57f, seed: 12 }), { x: 1.1, z: -4.6 }),
      P(LP.pine({ h: 2.6, r: 0.8, seed: 3 }), { x: 5.3, z: -0.7 }),
    );
    const house = mushroomHouse(),
      at = { ...H, ry: -0.55, s: 0.8 };
    S.push(P(house.body, at));
    const win = new THREE.Mesh(P(house.glow, at), getMat('softglow'));
    this.scene.add(win);
    for (const [x, z, h, r, cap] of [
      [-2.0, 1.75, 0.34, 0.27, 0xff6b7d],
      [-2.35, 1.45, 0.52, 0.38, 0xff6b7d],
      [2.75, 1.7, 0.42, 0.34, 0xffb84d],
      [3.1, 1.95, 0.26, 0.22, 0xffb84d],
      [-4.0, 1.9, 0.6, 0.45, 0xa07bf0],
    ])
      S.push(P(LP.mushroom({ h, r, cap, seed: (h * 99) | 0 }), { x, z }));
    for (const [x, z, s, c] of [
      [-3.7, -0.7, 0.5, 0],
      [4.4, 0.9, 0.55, 1],
      [1.9, -2.9, 0.45, 2],
      [-1.6, -3.4, 0.6, 0],
    ])
      S.push(P(LP.bush({ r: s, seed: c + 3, berry: [0xff6b7d, null, 0xffd45c][c] }), { x, z }));
    for (const [x, z, s] of [
      [-2.5, 2.9, 0.32],
      [4.9, 1.9, 0.4],
      [-5.2, -0.9, 0.5],
      [2.1, 3.6, 0.26],
    ])
      S.push(P(LP.rock(s, 0xb9b4cc, { seed: (x * 10) | 0 }), { x, z }));
    range(6, (i) => {
      const x = 3.7 + Math.cos(0.4 + i * 0.22) * 1.2,
        z = 2.7 - i * 0.42;
      S.push(P(LP.bevelBox(0.13, 0.5, 0.09, 0.03, 0xfff4e2), { x, z, rz: R.range(-0.05, 0.05), ry: 1.2 }));
      if (i) S.push(P(LP.box(0.06, 0.07, 0.48, 0xfff4e2), { x: x + 0.02, y: 0.26, z: z + 0.2, ry: -0.2 }));
    });
    // 왼쪽 연못과 폭포
    S.push(P(LP.cyl(1.0, 1.0, 0.1, 12, 0xd9cfe6, { jitter: 0.1 }), { x: -4.25, y: -0.03, z: 1.15 + 1.6, sx: 0.9 }));
    const water = new THREE.Mesh(
      LP.paint(new THREE.CylinderGeometry(0.84, 0.84, 0.04, 14), 0x62cdf6, { jitter: 0.06 }),
      getMat('softglow'),
    );
    water.position.set(-4.25, 0.075, 2.75);
    water.scale.x = 0.9;
    this.scene.add(water);
    const fall = waterfall(1.05, 5.5);
    fall.position.set(-4.72, 0.09, 3.28);
    fall.rotation.y = -0.72;
    this.scene.add(fall);
    this._mesh(S);
    this._meadow(R, H, tree);
    this._life(H);
  }
  /** 풀과 꽃 */
  _meadow(R, H, tree) {
    const free = (x, z) =>
      Math.hypot(x, z) > 1.6 &&
      Math.hypot(x, z) < 5.5 &&
      Math.hypot(x - H.x, z - H.z) > 1.4 &&
      Math.hypot(x - tree.x, z - tree.z) > 0.4 &&
      Math.hypot(x + 4.25, z - 2.75) > 1.15 &&
      !(Math.abs(x + 0.4) < 0.4 && z > 0);
    const pts = (n) => {
      const out = [];
      for (let i = 0; i < n * 5 && out.length < n; i++) {
        const x = R.range(-5.6, 5.6),
          z = R.range(-5.6, 5.6);
        if (free(x, z)) out.push({ x, z, ry: R() * TAU, s: R.range(0.7, 1.35) });
      }
      return out;
    };
    this.scene.add(grassTufts(pts(620)));
    [
      [0xff8fb8, 0xffe066],
      [0xffffff, 0xffb52e],
      [0xffd45c, 0xff9a4d],
      [0xb493ff, 0xfff0b0],
      [0x7cc8ff, 0xffffff],
    ].forEach(([color, center], i) => {
      const m = instanced(LP.flower({ color, center, h: 0.24, r: 0.085 }), 'std', pts(20));
      m.receiveShadow = true;
      this.scene.add(m);
    });
  }
  /** 굴뚝 연기, 나비, 떠다니는 코인과 별 */
  _life(H) {
    const puffs = range(4, () => {
      const m = new THREE.Mesh((this._puffGeo ??= LP.ico(0.125, 1, 0xf2ebff, { jitter: 0.03 })), getMat('std'));
      this.scene.add(m);
      return m;
    });
    this.anim.push((dt, t) =>
      puffs.forEach((m, i) => {
        const k = (t * 0.22 + i / 4) % 1;
        m.position.set(H.x + 0.82 + k * k * 0.9, 2.6 + k * 1.6, H.z + 0.12);
        m.scale.setScalar(0.5 + Math.sin(k * PI) * 0.9 * (0.6 + k));
        if (k > 0.92) m.scale.multiplyScalar((1 - k) / 0.08);
      }),
    );
    const wing = LP.paint(
      new THREE.ExtrudeGeometry(
        new THREE.Shape(
          [
            [0, -0.06],
            [0.1, -0.13],
            [0.17, -0.05],
            [0.13, 0.02],
            [0.19, 0.12],
            [0.1, 0.18],
            [0, 0.05],
          ].map(([x, y]) => new THREE.Vector2(x, y)),
        ),
        { depth: 0.01, bevelEnabled: false },
      ),
      0xffffff,
      { jitter: 0 },
    ).rotateX(-PI / 2);
    for (const [color, r, h, sp, ph] of [
      [0xff9fd0, 2.1, 1.25, 0.5, 0],
      [0xffe27a, 2.7, 1.7, -0.42, 2],
      [0x9fd8ff, 3.4, 1.05, 0.36, 4],
    ]) {
      const g = wing.clone(),
        c = new THREE.Color(color),
        a = g.attributes.color;
      for (let i = 0; i < a.count; i++) a.setXYZ(i, c.r, c.g, c.b);
      const b = new THREE.Group();
      b.scale.setScalar(0.85);
      const w = [1, -1].map((s) => {
        const m = new THREE.Mesh(g, getMat('softglow')),
          side = new THREE.Group();
        side.scale.x = s;
        side.add(m);
        b.add(side);
        return m;
      });
      this.scene.add(b);
      this.anim.push((dt, t) => {
        const q = t * sp + ph;
        b.position.set(Math.cos(q) * r + Math.sin(q * 2.3) * 0.4, h + Math.sin(t * 2.1 + ph) * 0.28, Math.sin(q) * r * 0.75);
        b.rotation.set(0.75, -q - (sp > 0 ? PI : 0), 0, 'YXZ');
        for (const m of w) m.rotation.z = Math.sin(t * 15 + ph) * 0.95 + 0.25;
      });
    }
    for (const [x, y, z, s, c] of [
      [-2.35, 2.75, 1.0, 0.24, 0xffd9f0],
      [1.35, 2.35, -0.9, 0.22, 0xffe6a0],
      [-0.9, 3.6, -2.2, 0.2, 0xd4f0ff],
    ]) {
      const g = new THREE.Group(),
        m = new THREE.Mesh(starGeo(s), getMat('softglow'));
      g.add(m, glowSprite(c, s * 5.5, 0.4));
      this.scene.add(g);
      this.anim.push((dt, t) => {
        g.position.set(x, y + Math.sin(t * 1.3 + x) * 0.16, z);
        m.rotation.y = t * 1.1 + x;
      });
    }
  }

  // ── 원경 ─────────────────────────────────────────
  /**
   * 미니 섬들. this.islands[id] 는 섬 하나를 통째로 담은 Group(원점 기준 반지름 약 2.5)이라 다른 화면이 clone() 해서 쓸 수 있다.
   * 움직이는 메시에는 userData.spin = 회전축('y'|'z'), userData.speed = 초당 라디안, 깃발은 userData.wave, 연기는 userData.puff 가 있다.
   */
  _miniWorlds() {
    this.islands = {};
    LAYOUT.forEach(([id, x, y, z, s], i) => {
      const g = this._miniIsland(id),
        holder = id === 'park' ? new THREE.Group() : g; // 지도 화면이 예전 방식(장면에서 7개를 찾기)으로도 섬을 셀 수 있게 새 섬은 한 겹 싼다
      if (holder !== g) holder.add(g);
      holder.position.set(x, y, z);
      holder.scale.setScalar(s);
      holder.rotation.y = -Math.atan2(x, -z) * 0.6;
      this.scene.add(holder);
      this.islands[id] = g;
      this.anim.push((dt, t) => {
        holder.position.y = y + Math.sin(t * 0.55 + i * 1.7) * 0.35 * s ** 0.5;
      });
    });
    const rb = rainbow(47, 6.5);
    rb.position.set(3, -11, -62);
    this.scene.add(rb);
    // 섬 사이를 떠도는 작은 바위 조각
    for (const [x, y, z, s] of [
      [-7.6, -1.2, 0.6, 0.75],
      [7.9, 0.8, -1.6, 0.6],
      [-8.8, 3.4, -9, 0.9],
      [8.6, 4.8, -12, 1],
      [6.8, -2.6, 3.0, 0.5],
    ]) {
      const m = this._mesh(
        [
          floatIsland({ r: s, h: s * 1.1, top: 0x86d35a, seed: (x * 7) | 0, n: 9, bump: 0 }),
          P(LP.flower({ color: 0xff9fc4, h: 0.3 * s + 0.1 }), { x: 0.1 }),
        ],
        'std',
        this.scene,
        false,
      );
      this.anim.push((dt, t) => {
        m.position.set(x, y + Math.sin(t * 0.8 + x) * 0.22, z);
        m.rotation.y = t * 0.08 + x;
      });
    }
  }
  /** 섬 하나의 메시와 움직임 */
  _miniIsland(id) {
    const d = MINI[id](),
      g = new THREE.Group();
    this._mesh(d.std, 'std', g, false).receiveShadow = false;
    if (d.glow) this._mesh(d.glow, 'softglow', g);
    for (const q of [d.spin ?? []].flat()) {
      const m = new THREE.Mesh(q.geo, getMat(q.glow ? 'softglow' : 'std'));
      m.position.set(...q.at);
      m.userData.spin = q.axis;
      m.userData.speed = q.speed;
      g.add(m);
      this.anim.push((dt) => {
        m.rotation[q.axis] += dt * q.speed;
      });
    }
    for (const q of d.flags ?? []) {
      const m = new THREE.Mesh(q.geo, getMat('std'));
      m.position.set(...q.at);
      m.userData.wave = q.wave;
      g.add(m);
      this.anim.push((dt, t) => {
        m.rotation.y = -0.35 + Math.sin(t * 2.6 + q.wave * 2) * 0.32;
      });
    }
    if (d.puff) {
      const [px, py, pz] = d.puff,
        ms = range(3, () => {
          const m = new THREE.Mesh((this._smokeGeo ??= LP.ico(0.34, 1, 0xcdbcd4)), getMat('std'));
          m.userData.puff = true;
          g.add(m);
          return m;
        });
      this.anim.push((dt, t) =>
        ms.forEach((m, j) => {
          const k = (t * 0.16 + j / 3) % 1;
          m.position.set(px + k * 0.7, py + k * 1.6, pz);
          m.scale.setScalar(Math.sin(k * PI) * (0.8 + k));
        }),
      );
    }
    return g;
  }
  /** 섬 아래로 끝없이 펼쳐진 구름 바다 */
  _cloudSea() {
    const R = LP.rng(77),
      geos = [1, 2, 3].map((seed) => LP.cloud({ s: 1.6, seed, color: 0xf4efff, bottom: 0x9fa8e8, n: 6 })),
      sets = geos.map(() => []);
    for (let ring = 0; ring < 7; ring++) {
      const r = 13 + ring * 13,
        n = 9 + ring * 4;
      for (let i = 0; i < n; i++) {
        const a = -PI / 2 + ((i + R.range(0.1, 0.9)) / n - 0.5) * PI * 1.5;
        sets[i % 3].push({
          x: Math.cos(a) * r,
          z: Math.sin(a) * r + 4,
          y: -8.6 - R() * 1.6 + ring * 0.25,
          ry: R() * TAU,
          s: 1.7 + ring * 0.55 + R(),
          sy: 0.8,
        });
      }
    }
    this.sea = new THREE.Group();
    sets.forEach((pts, i) => {
      const m = instanced(geos[i], 'softglow', pts);
      m.frustumCulled = false;
      this.sea.add(m);
    });
    this.scene.add(this.sea);
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(260, 40).rotateX(-PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xb3bbf0 }),
    );
    floor.position.y = -11;
    this.scene.add(floor);
    this.floor = floor;
  }
  /** 구경 나온 꼬마 이웃들 */
  _friends() {
    this.friends = [
      { color: 'pink', hat: 'flower', x: 1.95, z: -0.55, s: 0.5 },
      { color: 'lemon', hat: 'sprout', x: -1.85, z: -0.35, s: 0.44 },
      { color: 'sky', hat: null, x: -2.45, z: 0.3, s: 0.36 },
    ].map((o, i) => {
      const m = new SlimeModel({ color: o.color, npc: true, outfit: { hat: o.hat } });
      m.group.scale.setScalar(o.s);
      m.group.position.set(o.x, 0.02, o.z);
      this.scene.add(m.group);
      return { m, o, wait: 1.2 + i * 1.3 };
    });
  }

  // ── 외부 API ─────────────────────────────────────────
  setMode(mode) {
    this.mode = mode;
    this.nextAct = 1.2;
    if (mode !== 'shop') this.yaw = 0;
    else {
      this.yaw = 0.32;
      this.model.emote('happy');
    }
  }
  setOutfit(o) {
    const had = this.outfit;
    this.outfit = { ...o };
    this.model.setOutfit(o);
    if (
      had &&
      this.mode === 'shop' &&
      ['color', 'hat', 'wings', 'face', 'back', 'trail'].some((k) => (o[k] ?? null) !== (had[k] ?? null) && o[k])
    ) {
      this.model.emote('love');
      this._hop(3.4);
    }
  }
  /** 드래그로 슬라임을 돌린다. dx: 픽셀 */
  rotate(dx) {
    this.spin = clamp(this.spin + dx * 0.35, -14, 14);
  }
  /** 무대가 화면에 나올 때마다 호출: 공유 유니폼을 무대 테마로 되돌리고, 다른 화면에서 왔으면 카메라를 즉시 맞춘다 */
  enter() {
    if (!this.warm) {
      this.warm = new THREE.Group();
      this.warm.visible = false;
      this.warm.add(...warmupMeshes());
      this.scene.add(this.warm);
      const gl = this.game.renderer?.gl;
      if (gl?.extensions.has('KHR_parallel_shader_compile')) gl.compileAsync(this.scene, this.camera).catch(() => {});
      else gl?.compile(this.scene, this.camera);
    }
    applyThemeUniforms(THEME);
    U.uPlayer.value.set(0, -999, 0);
    if (this.game.time - this.lastEnter > 0.5) this.cam = null;
    this._camera(0);
  }

  // ── 매 프레임 ─────────────────────────────────────────
  update(dt) {
    dt = Math.min(dt, 0.05);
    this.t += dt;
    this.lastEnter = this.game.time;
    for (const f of this.anim) f(dt, this.t);
    this.idleFrames = (this.idleFrames ?? 0) + 1;
    if (this.building !== false && this.idleFrames % 3 === 0) this.building = prebuildNext(); // 옷 모델을 조금씩 미리 만든다
    this._slime(dt);
    this._updateFriends(dt);
    this._camera(dt);
    this.sky.update(dt, this.camera.position);
    this.sea.rotation.y = Math.sin(this.t * 0.02) * 0.05;
  }
  _hop(v) {
    if (this.y > 0) return;
    this.vy = v;
    this.model.jump(1);
  }
  _slime(dt) {
    const m = this.model,
      g = m.group;
    this.spin *= Math.exp(-dt * 6);
    this.yaw += this.spin * dt;
    if (this.y > 0 || this.vy > 0) {
      this.vy -= 15 * dt;
      this.y += this.vy * dt;
      if (this.y <= 0) {
        m.land(clamp(-this.vy / 9, 0.2, 0.7));
        this.y = 0;
        this.vy = 0;
      }
    }
    if ((this.nextAct -= dt) < 0) {
      // 가끔 통통 뛰거나 인사한다
      const r = Math.random();
      this.nextAct = this.mode === 'shop' ? 4 + r * 3 : 2.6 + r * 2.6;
      if (r < 0.55) {
        this._hop(3.6 + r * 2);
        if (r < 0.2) m.emote('happy');
      } else if (r < 0.75) m.emote('wink');
      else if (r < 0.88) m.emote('star');
      else m.emote('surprised');
    }
    const face = Math.atan2(this.camera.position.x, this.camera.position.z),
      want = face + this.yaw + (this.mode === 'shop' ? 0 : Math.sin(this.t * 0.45) * 0.28);
    g.rotation.y = damp(g.rotation.y, want, this.mode === 'shop' ? 14 : 4, dt);
    g.position.set(0, 0.04 + this.y, 0);
    m.update(dt, {
      speed: 0,
      vy: this.vy,
      onGround: this.y <= 0,
      gliding: false,
      element: null,
      state: 'play',
      preview: this.mode === 'shop' || this.mode === 'title',
    });
    const k = clamp(1 - this.y * 0.45, 0.3, 1);
    this.blob.scale.setScalar(k * m.sx);
    this.blob.material.opacity = 0.34 * k;
  }
  _updateFriends(dt) {
    for (const f of this.friends) {
      f.m.group.visible = this.mode !== 'shop';
      if (!f.m.group.visible) continue; // 꾸미기 방에서는 주인공만
      if ((f.wait -= dt) < 0) {
        f.wait = 1.4 + Math.random() * 3;
        f.m.jump(1);
        if (Math.random() < 0.35) f.m.emote('happy');
      }
      f.m.group.rotation.y = Math.atan2(this.camera.position.x * 0.6 - f.o.x, this.camera.position.z * 0.6 - f.o.z);
      f.m.update(dt, { speed: 0, vy: 0, onGround: true, element: null, state: 'play' });
    }
  }
  /** 모드·화면비에 맞는 구도로 부드럽게 이동. 천천히 떠다니는 느낌을 더한다 */
  _camera(dt) {
    const s = SHOTS[this.mode]?.(this.camera.aspect) ?? SHOTS.title(this.camera.aspect),
      T = [...s.pos, ...s.look, s.fov, ...s.at],
      c = this.camera,
      first = !this.cam;
    this.cam ??= [...T];
    if (!first) for (let i = 0; i < T.length; i++) this.cam[i] = damp(this.cam[i], T[i], 3.2, dt);
    const [px, py, pz, lx, ly, lz, fov, ax, ay] = this.cam,
      calm = this.mode === 'shop' ? 0.15 : 1,
      a = Math.sin(this.t * 0.17) * 0.13 * calm;
    c.position.set(
      px * Math.cos(a) + pz * Math.sin(a),
      py + Math.sin(this.t * 0.31) * 0.16 * calm,
      pz * Math.cos(a) - px * Math.sin(a),
    );
    c.lookAt(lx, ly, lz);
    c.fov = fov;
    c.view.offsetX = -ax;
    c.view.offsetY = -ay;
    c.updateProjectionMatrix();
  }
}
