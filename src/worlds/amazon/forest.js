// 숲: 구역마다 다른 나무를 무리 지어 심는다. 모두 청크로 합쳐 드로우콜을 아낀다

import * as LP from '../../gfx/lowpoly.js';
import * as L from './layout.js';
import * as T from './trees.js';
import * as G from './plants.js';
import { parasol } from './blooms.js';
import { P, blob, limb, blade, TAU } from './shape.js';
import { free, plant, LEAF } from './kit.js';
import { buildJungle, survey } from './jungle.js';
import { grove as shade } from './paint.js';

const { noise2, lerp } = LP;

/** 납작한 우산 나무(공룡 들판) */
function umbrella(o) {
  const { h = 9, r = 4.5, seed = 1, leaf, top } = o;
  const R = LP.rng(seed);
  const wood = [
    limb(
      [
        [0, -1, 0],
        [0.5, h * 0.4, 0.2],
        [0, h * 0.72, 0],
      ],
      0.55,
      0.36,
      P.bark,
      { sides: 6, seg: 4, top: P.barkTop },
    ),
  ];
  const leaves = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + R();
    const [x, z] = [Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55];
    const y = h * R.range(0.92, 1.08);
    wood.push(
      limb(
        [
          [0, h * 0.66, 0],
          [x * 0.6, h * 0.82, z * 0.6],
          [x, y, z],
        ],
        0.26,
        0.12,
        P.bark,
        { sides: 5, seg: 3 },
      ),
    );
    leaves.push(blob(r * R.range(0.55, 0.72), x, y + 0.3, z, 0.3, leaf, top, seed + i));
  }
  return { wood: LP.merge(wood), leaves: LP.merge(leaves) };
}
/** 야자나무: 줄기 + 늘어진 잎 */
export function palm(o) {
  const { h = 8, seed = 1, n = 8, len = 4, leaf = 0x3fb86a, top = 0xb8ee74 } = o;
  const R = LP.rng(seed);
  const bend = R.range(0.8, 2);
  const wood = [
    limb(
      [
        [0, -0.6, 0],
        [bend * 0.3, h * 0.5, 0],
        [bend, h, 0],
      ],
      0.42,
      0.24,
      0xb98a5c,
      { sides: 6, seg: 6, top: 0xe0b680, jitter: 0.14 },
    ),
  ];
  const leaves = [];
  for (let i = 0; i < n; i++) {
    const g = blade({
      len: len * R.range(0.85, 1.1),
      w: 0.62,
      arch: 1.5,
      droop: 2.4,
      fold: -0.35,
      seg: 5,
      notch: 0.3,
      color: leaf,
      top,
      seed: i,
    });
    leaves.push(LP.place(g, { x: bend, y: h - 0.1, ry: (i / n) * TAU + R() * 0.4 }));
  }
  for (let i = 0; i < 3; i++)
    wood.push(LP.ico(0.32, 0, 0x8a5a34).translate(bend + Math.cos(i * 2.1) * 0.4, h - 0.35, Math.sin(i * 2.1) * 0.4));
  return { wood: LP.merge(wood), leaves: LP.merge(leaves) };
}
/** 키 큰 고사리 나무 */
function treeFern(o) {
  const { h = 5, seed = 1, n = 10, len = 3.2, leaf = 0x2fae74, top = 0xa6ea84 } = o;
  const R = LP.rng(seed);
  const wood = limb(
    [
      [0, -0.4, 0],
      [0.2, h * 0.5, 0],
      [0, h, 0],
    ],
    0.36,
    0.26,
    0x7a5a48,
    { sides: 6, seg: 4, top: 0xa07a5c, jitter: 0.16 },
  );
  const leaves = [];
  for (let i = 0; i < n; i++) {
    const g = blade({
      len: len * R.range(0.8, 1.1),
      w: 0.42,
      arch: 1.7,
      droop: 1.9,
      seg: 6,
      notch: 0.45,
      color: leaf,
      top,
      seed: i,
    });
    leaves.push(LP.place(g, { y: h - 0.1, ry: (i / n) * TAU }));
  }
  return { wood, leaves: LP.merge(leaves) };
}

const tree = (seed, leaf, top, h = 9, r = 3.4, lite = false) => T.jungleTree({ seed, leaf, top, h, r, lite });
function species() {
  const green = [
    tree(1, 0x2f9f5c, 0xa6e06a, 10, 3.6),
    tree(2, 0x3fae5a, 0xc6ec74, 8, 3.4),
    tree(3, 0x249068, 0x8fdc84, 13, 4),
  ];
  const pink = [tree(4, 0xe0689a, 0xffc0d8, 8, 3.4), tree(5, 0xd65c8c, 0xffb0c4, 10, 3.6)];
  const gold = [tree(6, 0xf0a53c, 0xffe27a, 9, 3.6), tree(7, 0xf4b83e, 0xfff09a, 11, 3.8)];
  const teal = [tree(8, 0x1f8a80, 0x7fe0c0, 14, 4), tree(9, 0x2a7f8f, 0x8fd8d8, 11, 3.8)];
  const palms = [palm({ seed: 1, h: 8 }), palm({ seed: 2, h: 11, len: 4.6 }), palm({ seed: 3, h: 6 })];
  const ferns = [treeFern({ seed: 1 }), treeFern({ seed: 2, h: 7, len: 3.8 })];
  const flat = [
    umbrella({ seed: 1, leaf: 0xa9b04a, top: 0xe6e07a }),
    umbrella({ seed: 2, h: 12, r: 5.5, leaf: 0xd98a4a, top: 0xffc878 }),
  ];
  const caps = [
    parasol({ seed: 1, h: 5, r: 2.4, color: 0x3fa0b8, top: 0xb0f0e4 }),
    parasol({ seed: 2, h: 7.5, r: 3.2, color: 0x9a6fd0, top: 0xe4c4ff }),
  ];
  const bananas = [T.banana({ seed: 1, h: 3.4 }), T.banana({ seed: 2, h: 4.4, len: 3.8 })];
  return { green, pink, gold, teal, palms, ferns, flat, caps, bananas };
}
/** 이 자리에 어울리는 나무 묶음들 (앞에 적을수록 자주) */
function pickKinds(S, x, z) {
  if (z > 128) return [S.palms, S.palms, S.bananas, S.green];
  if (L.cliffD(x, z) > 4) {
    if (x > 44) return [S.flat, S.flat, S.gold, S.palms];
    if (x < -34) return [S.teal, S.green, S.ferns, S.teal, S.pink];
    return [S.gold, S.green, S.palms];
  }
  if (x > 58 && z > 38) return [S.caps, S.teal, S.palms, S.ferns];
  if (x < -58 && z > 42) return [S.pink, S.green, S.gold, S.pink];
  if (x < -58) return [S.ferns, S.green, S.caps, S.green];
  return [S.green, S.green, S.bananas, S.gold];
}

export function buildForest(b) {
  const site = survey(b);
  // 하늘을 나는 놀이기구가 나뭇잎을 뚫고 지나가지 않게
  const clear = (p, h, r) => {
    const y = b.heightAt(p.x, p.z) ?? 0;
    return !site.flies(p.x, p.z, r * p.s + 6, y, y + h * p.s);
  };
  const S = species();
  const lite = [
    tree(11, 0x2f9f5c, 0xa6e06a, 13, 5, true),
    tree(12, 0x249068, 0x8fdc84, 16, 5.6, true),
    tree(13, 0x46b060, 0xd0ee7a, 11, 4.8, true),
    tree(14, 0xe0689a, 0xffc0d8, 12, 4.6, true),
  ];
  // 숲 끝: 언덕을 빽빽하게 덮는다
  const rim = (x, z) => {
    const e = Math.max(Math.abs(x) - 158, -176 - z, z - 184);
    return e > 0 && e < 26;
  };
  const edge = b.randomPoints([-184, -194, 184, 208], 330, { ok: rim, minDist: 7, seed: 3, scale: [0.85, 1.4] });
  for (const p of edge) if (clear(p, 17, 5)) plant(b, lite[Math.min(3, Math.floor(p.r * 3.3))], { ...p, y: p.y - 0.6 }, { cast: false });
  // 안쪽: 무리 지어 심고 사이는 비운다
  const grove = (x, z) => shade(x, z) > 0.12 && free(x, z, 4.5) && Math.abs(x) < 160 && z > -178;
  const inner = b.randomPoints([-160, -178, 160, 158], 175, { ok: grove, minDist: 6.2, seed: 9, scale: [0.8, 1.35] });
  for (const p of inner) {
    if (!clear(p, 12, 4)) continue;
    const sets = pickKinds(S, p.x, p.z);
    const set = sets[Math.floor(p.r * 97) % sets.length];
    plant(b, set[Math.floor(p.r * 991) % set.length], { ...p, y: p.y - 0.15 });
  }
  giants(b);
  undergrowth(b);
  buildJungle(b, site);
}

/** 하늘을 받치는 거목. 구역 사이의 큰 이정표 */
const GIANTS = [
  [-30, 118, 1],
  [36, 112, 1],
  [-80, 48, 1.05],
  [38, -2, 0.9],
  [-92, 60, 0.9],
  [92, 40, 1],
  [-150, 40, 1.1],
  [152, 40, 1.1],
  [-66, 146, 0.9],
  [128, 150, 1],
  [-28, 4, 0.85],
  [-150, -50, 1],
  [-64, -132, 1.1],
  [-158, -158, 1.1],
  [58, -146, 1],
  [152, -80, 1.1],
  [44, -90, 0.8],
  [-150, 150, 1.1],
  [30, 134, 0.8],
];
function giants(b) {
  const looks = [
    T.kapok({ h: 34, r: 2, crown: 11, seed: 11, leaf: 0x2f9f5c, top: 0xb4e66e }),
    T.kapok({ h: 40, r: 2.4, crown: 12, seed: 12, leaf: 0x249068, top: 0x94e08a }),
    T.kapok({ h: 36, r: 2.2, crown: 12, seed: 13, leaf: 0x3aa65c, top: 0xd2ee78 }),
  ];
  GIANTS.forEach(([x, z, s], i) => {
    plant(b, looks[i % 3], { x, z, y: (b.heightAt(x, z) ?? 0) - 0.8, ry: i * 1.7, s }, { solid: true, cast: false });
  });
}
export const nearGiant = (x, z, r) => GIANTS.some(([gx, gz]) => (x - gx) ** 2 + (z - gz) ** 2 < r * r);

/** 한 색 꽃이 강물처럼 흐르는 큰 꽃밭. 구역마다 한두 줄기만 두고 나머지 풀밭은 비워 둔다 */
function drifts(b) {
  const list = [
    [-92, 104, -76, 122, 0xff7ab0, 0xffd0e4],
    [-140, 80, -128, 92, 0xff9a3c, 0xffe08a],
    [-34, 100, -20, 118, 0xffc23c, 0xfff0a0],
    [38, 108, 54, 122, 0xff7a5c, 0xffc8a0],
    [-128, -98, -114, -88, 0xa66ae8, 0xe0c4ff],
    [94, -146, 116, -150, 0xff8a5c, 0xffd8a0],
  ];
  list.forEach(([x0, z0, x1, z1, color, top], k) => {
    const R = LP.rng(k + 140);
    const patch = G.flowerPatch({ seed: k + 30, n: 12, rad: 1.7, color, top });
    const len = Math.hypot(x1 - x0, z1 - z0);
    for (let i = 0; i < 15; i++) {
      const t = i / 14;
      const off = Math.sin(t * 5 + k) * 2.4 + R.range(-2, 2);
      const x = lerp(x0, x1, t) - ((z1 - z0) / len) * off;
      const z = lerp(z0, z1, t) + ((x1 - x0) / len) * off;
      if (free(x, z, 0.8)) b.prop(patch, { x, z, ry: R() * TAU, s: R.range(0.85, 1.35) }, LEAF);
    }
  });
}
/** 길섶 무더기: 고사리·큰 잎·꽃·버섯·돌을 한 덩어리로 묶은 작은 풍경 */
function vignettes() {
  const looks = [
    { fern: 0x2fae6a, tip: 0xb8f07a, ear: 0x2c9a66, earTop: 0x9fe88a, bloom: P.magenta, bloomTop: P.magentaTop },
    { fern: 0x3fb85a, tip: 0xd4f57a, ear: 0x3f9f4a, earTop: 0xc6f08a, bloom: 0xff8a3c, bloomTop: 0xffd08a },
    { fern: 0x249a8c, tip: 0x9ff0cc, ear: 0x1f8f8a, earTop: 0x8fe8d8, bloom: 0xa66ae8, bloomTop: 0xe0c4ff },
    { fern: 0x7fae3c, tip: 0xf0f07a, ear: 0x8fa83a, earTop: 0xe8e88a, bloom: 0xff6a3c, bloomTop: 0xffc07a },
  ];
  return looks.map((o, i) => {
    const R = LP.rng(i + 70);
    const parts = [];
    const put = (g, x, z, s = 1) => parts.push(LP.place(g, { x, z, ry: R() * TAU, s }));
    put(G.elephantEar({ seed: i + 1, s: 1.5, color: o.ear, top: o.earTop, heart: i % 2 ? null : o.bloom }), 0, 0);
    put(G.fern({ seed: i + 2, n: 7, len: 2, color: o.fern, top: o.tip }), 1.9, 0.6);
    put(G.fern({ seed: i + 5, n: 5, len: 1.4, color: o.fern, top: o.tip }), -1.7, 1.1);
    put(G.flowerPatch({ seed: i, n: 9, rad: 1.3, color: o.bloom, top: o.bloomTop }), -0.4, 2.2);
    for (const [x, z, s] of [
      [-1.8, -0.7, 0.8],
      [2.4, -0.9, 0.55],
      [0.9, 1.9, 0.35],
    ]) {
      const rock = blob(s, x, 0, z, 0.8, 0xc8a890, 0x9fd06a, i + 3);
      parts.push(rock);
    }
    return LP.merge(parts);
  });
}
const lookAt = (x, z) => {
  if (L.cliffD(x, z) > 4) return x > 30 ? 3 : 2;
  if (x > 58 && z > 38) return 2;
  return noise2(x * 0.04, z * 0.04, 77) > 0 ? 0 : 1;
};
/** 길에서 조금 떨어져 무리 지은 낮은 식물 */
function undergrowth(b) {
  const sets = [
    {
      n: 125,
      min: 2.4,
      cut: 0.1,
      seed: 51,
      kinds: [1, 2, 3].map((i) =>
        G.fern({ seed: i, n: 5 + i, len: 1.4 + i * 0.3, color: [0x2fae6a, 0x4bbf62, 0x249a7c][i - 1], top: 0xb4ee84 }),
      ),
    },
    {
      n: 90,
      min: 3.4,
      cut: 0.25,
      seed: 52,
      kinds: [1, 2, 3].map((i) =>
        G.elephantEar({
          seed: i,
          s: 1 + i * 0.3,
          heart: i === 3 ? P.magenta : null,
          color: [0x2c9a66, 0x1f8f8a, 0x2f8f68][i - 1],
          top: [0x8fe08a, 0x7fe0cc, 0xa8e08a][i - 1],
        }),
      ),
    },
    {
      n: 70,
      min: 3,
      cut: 0.2,
      seed: 53,
      kinds: [1, 2].map((i) => G.heliconia({ seed: i, h: 1.9 + i * 0.5, color: i > 1 ? 0xff7a4a : P.magenta })),
    },
    {
      n: 150,
      min: 2.2,
      cut: 0.05,
      seed: 54,
      kinds: [
        [P.magenta, P.magentaTop],
        [0xff8a3c, 0xffc27a],
        [0xb06ae0, 0xdcb4ff],
        [0xffd23d, 0xfff0a0],
      ].map(([color, top], i) => G.flowerPatch({ seed: i, n: 9, rad: 1.2, color, top })),
    },
  ];
  for (const s of sets) {
    const ok = (x, z) => noise2(x * 0.05, z * 0.05, s.seed) > s.cut && free(x, z, 1.6) && Math.abs(x) < 158;
    const pts = b.randomPoints([-158, -176, 158, 156], s.n, { ok, minDist: s.min, seed: s.seed, scale: [0.8, 1.4] });
    // 무리마다 한 가지 색: 자리의 노이즈로 종류를 고른다
    for (const p of pts) {
      const k = Math.floor((noise2(p.x * 0.03, p.z * 0.03, s.seed + 7) * 0.5 + 0.5) * s.kinds.length * 0.999);
      b.prop(s.kinds[k], p, LEAF);
    }
  }
  const looks = vignettes();
  const verge = (x, z) => {
    const d = L.cliffD(x, z) > 3 ? L.highRoadD(x, z) : L.roadD(x, z);
    return d > 2.6 && d < 9 && Math.abs(x) < 156 && z > -176 && free(x, z, 2.6);
  };
  for (const p of b.randomPoints([-156, -176, 156, 156], 62, {
    ok: verge,
    minDist: 9,
    seed: 58,
    scale: [0.8, 1.25],
  })) {
    b.prop(looks[lookAt(p.x, p.z)], p, LEAF);
  }
  drifts(b);
  const lawn = (x, z) => free(x, z, 0.6) && noise2(x * 0.09, z * 0.09, 61) > -0.05;
  b.grass({ area: [-158, -176, 158, 156], count: 8000, ok: lawn, color: 0x55b84e, tip: 0xd6f47e, h: 0.62 });
}

/** 덩굴 커튼을 절벽·지붕 끝에 건다. list: [x, y, z, ry, 폭, 길이] */
export function curtains(b, list) {
  const looks = [0, 1, 2].map((i) =>
    G.hangingVines({ w: 5, len: 5 + i, n: 6, seed: i + 1, flower: i ? P.magenta : null }),
  );
  list.forEach(([x, y, z, ry, w = 5, len = 6], i) => {
    b.prop(looks[i % 3], { x, y, z, ry, sx: w / 5, sy: len / 6 }, LEAF);
  });
}
