// 지형 채색: 구역마다 다른 풀빛을 노이즈로 섞고, 길과 광장은 paint 로 매끈하게 칠한다
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import {
  EDGE,
  FOREST,
  HAUNT,
  HILL,
  HUB,
  ISLE,
  LAKE,
  MARKET,
  PEAK,
  RACE,
  STAGE,
  VILLAGE,
  ellipse,
  height,
  roadGap,
  trailGap,
} from './layout.js';
import { buildInlays } from './inlay.js';

const { smooth, noise2 } = LP;
const PATH = 0xeccfae;
const TILE = 0xf29a9e;
const EDGE_C = 0xdc7f98;
/** 광장 무늬: 꽃잎 n장 (안쪽 반지름 a, 바깥 b) */
const petals = (o, n, a, b, w) => (x, z) => {
  const dx = x - o.x;
  const dz = z - o.z;
  const r = Math.hypot(dx, dz);
  const t = (r - a) / (b - a);
  const q = (Math.PI * 2) / n;
  const g = Math.atan2(dx, dz) / q;
  const side = Math.abs(g - Math.round(g)) * q * r;
  return Math.max(side - w * Math.sin(Math.PI * Math.min(1, Math.max(0, t)) ** 0.8), a - r, r - b);
};
const ring = (o, r, w) => (x, z) => Math.abs(Math.hypot(x - o.x, z - o.z) - r) - w;
/** 큰길 가운데의 마름모 타일 */
const diamonds = (x, z) => (z < 66 || z > 170 ? 9 : (Math.abs(x) + Math.abs(((z + 1000) % 11) - 5.5) - 3) * 0.7);
const c = (hex) => new THREE.Color(hex);
const GRASS = [c(0x86c98a), c(0x9bd38c), c(0x72bb93)];
const TONE = {
  forest: [c(0x6a5a9c), c(0x7a63a8), c(0x5b5796)],
  market: [c(0xb7d086), c(0xc9d98a), c(0xa4c98a)],
  village: [c(0x9fdcae), c(0xb4e3a8), c(0x8fd0b4)],
  stage: [c(0x9a86c8), c(0xa893d4), c(0x8b7bc0)],
};
const ROCK = [c(0xb492d4), c(0xc7a2dc), c(0x9f82c8)];
const CLIFF = c(0xc79ab0);
const SAND = c(0xffe3b0);
const DEEP = c(0x8fb8c8);
const PEAK_TOP = c(0xffd9ec);
const out = new THREE.Color();
const tmp = new THREE.Color();

/** 세 톤 중 하나를 노이즈로 골라 섞는다 */
function tone(list, x, z, luck) {
  const n = noise2(x * 0.045, z * 0.045, 12) + (luck - 0.5) * 0.5;
  tmp.copy(list[0]);
  return n > 0 ? tmp.lerp(list[1], Math.min(1, n * 1.5)) : tmp.lerp(list[2], Math.min(1, -n * 1.5));
}
const inside = (x, z, a, grow) => {
  const wob = noise2(x * 0.06, z * 0.06, 31) * 7;
  return smooth(a.r + grow + 10, a.r + grow - 6, Math.hypot(x - a.x, z - a.z) + wob);
};

function color(x, y, z, slope, luck) {
  out.copy(tone(GRASS, x, z, luck));
  out.lerp(tone(TONE.market, x, z, luck), inside(x, z, MARKET, 4));
  out.lerp(tone(TONE.village, x, z, luck), inside(x, z, VILLAGE, 4));
  out.lerp(tone(TONE.stage, x, z, luck), inside(x, z, STAGE, 6));
  out.lerp(tone(TONE.forest, x, z, luck), inside(x, z, FOREST, 14));
  const peak = Math.hypot(x - PEAK.x, z - PEAK.z);
  if (peak < PEAK.foot + 8) {
    const k = smooth(PEAK.foot + 6, PEAK.foot - 8, peak + noise2(x * 0.09, z * 0.09, 2) * 6);
    out.lerp(tone(ROCK, x, z, luck), k);
    out.lerp(PEAK_TOP, smooth(19, 26, y + noise2(x * 0.2, z * 0.2, 6) * 4) * k);
    return out;
  }
  const e = ellipse(x, z, LAKE);
  if (e < 1.3) {
    if (y < -1.6) return out.copy(SAND).lerp(DEEP, smooth(-1.4, -4, y));
    if (e < 1.13 && y < 1.1) return out.copy(SAND);
  }
  if (slope > 0.3 && Math.max(Math.abs(x), Math.abs(z)) < EDGE + 6) out.lerp(CLIFF, smooth(0.28, 0.42, slope));
  return out;
}

/** 노이즈로 번진 색 얼룩: 넓은 풀밭이 한 가지 색으로 비어 보이지 않게 한다 */
const patches = (seed, cut, f, color, where = () => 0) => ({
  d: (x, z) => Math.max((cut - noise2(x * f, z * f, seed)) * 9, where(x, z)),
  color,
  slope: 0.4,
});
/** 유령 숲 안으로 들어온 길은 보랏빛 돌길로 물든다 */
const haunted = (hex, dusk) => (x, y, z) => tint.set(hex).lerp(dusky.set(dusk), smooth(50, 38, Math.hypot(x - FOREST.x, z - FOREST.z)));
const tint = new THREE.Color();
const dusky = new THREE.Color();
const inForest = (x, z) => Math.hypot(x - FOREST.x, z - FOREST.z) - 47;
const outForest = (x, z) => 52 - Math.hypot(x - FOREST.x, z - FOREST.z);
/** 모래밭의 물결 자국 */
const ripples = (x, z) =>
  Math.max(Math.hypot(x - 64, z - 42) - 19, (Math.sin((x * 0.5 + z * 0.86) * 0.62 + noise2(x * 0.08, z * 0.08, 3) * 3) - 0.35) * -2.2);
/** 물가의 젖은 모래 띠 */
const wet = (x, z) => Math.abs(ellipse(x, z, LAKE) - 1.1) * 40 - 1.5;

/**
 * 먼 땅. 자세한 땅은 멀면 숨으므로, 그 바로 밑에 같은 색의 성긴 땅을 한 장 깔아 지평선까지 이어 보이게 한다.
 * 꼭짓점마다 둘레에서 가장 낮은 높이를 골라 자세한 땅 위로는 절대 솟지 않는다
 */
function farLand(b, paint) {
  const R = 183;
  const S = 6.1;
  const n = Math.round((R * 2) / S);
  const low = [];
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      let y = Infinity;
      for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) y = Math.min(y, height(-R + (i + u / 2) * S, -R + (j + v / 2) * S));
      low.push(y - 0.5);
    }
  const pos = [];
  const col = [];
  const c = new THREE.Color();
  const reach = (l, x, z) => (l.d ? l.d(x, z) : l.pts ? LP.distToPath(x, z, l.pts).d - l.w / 2 : Math.hypot(x - l.x, z - l.z) - l.r);
  const face = (...ids) => {
    const v = ids.map(([i, j]) => [-R + i * S, low[j * (n + 1) + i], -R + j * S]);
    const [x, y, z] = [0, 1, 2].map((k) => (v[0][k] + v[1][k] + v[2][k]) / 3);
    c.set(color(x, y + 0.5, z, 0, 0.5));
    for (const l of paint) if (reach(l, x, z) < 0) c.set(typeof l.color === 'function' ? l.color(x, y, z) : l.color);
    for (const p of v) {
      pos.push(...p);
      col.push(c.r, c.g, c.b);
    }
  };
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      face([i, j], [i, j + 1], [i + 1, j]);
      face([i + 1, j], [i, j + 1], [i + 1, j + 1]);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = b.mesh(g, 'std', false);
  m.receiveShadow = false;
  m.userData.whole = true;
  b.object(m);
}

export function buildGround(b) {
  const disc = (a, r, extra = {}) => ({ x: a.x, z: a.z, r, ...extra });
  const track = (x, z) => Math.abs(ellipse(x, z, { x: RACE.x, z: RACE.z, rx: 42, rz: 27 }) - 1) * 33 - 6;
  const paint = [
    patches(51, 0.26, 0.035, 0x74c08c, outForest),
    patches(77, 0.34, 0.05, 0xb6e29a, outForest),
    patches(19, 0.5, 0.06, 0xf0b8d8, outForest),
    patches(33, 0.12, 0.055, 0x5a4898, inForest),
    patches(41, 0.3, 0.07, 0x9474cc, inForest),
    patches(63, 0.38, 0.06, 0x5c93b0, inForest),
    { d: wet, color: 0xdcae7c, slope: 0.6 },
    { d: (x, z) => Math.max(ellipse(x, z, RACE) - 1.02, 0.02 - ellipse(x, z, RACE)) * 40, color: 0xa9dc84 },
    { d: roadGap, color: haunted(PATH, 0xb596dc), edge: haunted(EDGE_C, 0x6f58ae), edgeW: 0.9, wob: 0.35, slope: 0.4 },
    {
      d: (x, z) => (Math.hypot(x - PEAK.x, z - PEAK.z) > PEAK.foot + 12 ? 9 : trailGap(x, z) - 3),
      color: 0xf3cda6,
      edge: 0xd98fbd,
      edgeW: 0.7,
      slope: 0.5,
    },
    { pts: HAUNT, w: 4.4, color: 0xb596dc, edge: 0x6f58ae, edgeW: 0.7, wob: 0.5 },
    { d: diamonds, color: TILE },
    disc(HUB, 33, { color: PATH, edge: EDGE_C, edgeW: 1.6 }),
    { d: ring(HUB, 28.6, 2.2), color: 0xf6a5ae },
    { d: petals(HUB, 12, 10.5, 25.5, 2.7), color: TILE },
    disc(HILL, 17, { color: PATH, edge: EDGE_C, edgeW: 1.2 }),
    disc(STAGE, 25, { color: 0xcfaee8, edge: 0x8a63cc, edgeW: 1.6 }),
    { d: petals(STAGE, 5, 1, 22, 5.4), color: 0xb487e4 },
    disc(MARKET, 17, { color: 0xf5c67e, edge: 0xe0714c, edgeW: 1.2 }),
    { d: ring(MARKET, 13.4, 2.2), color: 0xf7995c },
    disc({ x: VILLAGE.x, z: VILLAGE.z - 2 }, 15, { color: 0xf4c8ac, edge: 0xe0719f, edgeW: 1.2 }),
    { d: ring({ x: VILLAGE.x, z: VILLAGE.z - 2 }, 11.6, 1.5), color: 0xf39cc0 },
    disc({ x: 64, z: 42 }, 21, { color: 0xf3cd8c, edge: 0xdda066, edgeW: 1.2, wob: 2.4 }),
    { d: ripples, color: 0xe6b974 },
    disc(FOREST, 13, { color: 0xa98bd8, edge: 0x6f58ae, edgeW: 1.2, wob: 1.6 }),
    disc(ISLE, 13, { color: 0xf6d698, wob: 1 }),
    { d: track, color: 0x8a83b0, edge: 0xfff2e2, edgeW: 1.1 },
    disc({ x: PEAK.x, z: PEAK.z }, 6.5, { color: 0xf3cda6, edge: 0xd98fbd }),
  ];
  b.terrain({
    x: 0,
    z: 0,
    w: 372,
    d: 372,
    seg: 3,
    cast: false, // 언덕의 어두움은 빛의 각도로 충분하다
    height,
    color,
    jitter: 0.03,
    paint,
  });
  farLand(b, paint);
  buildInlays(b);
  b.liquid({
    type: 'water',
    x: LAKE.x,
    z: LAKE.z,
    w: 84,
    d: 92,
    y: LAKE.level,
    seg: 2.6,
    shallow: 0x8ff0e4,
    deep: 0x4a8fe0,
    flow: [0.12, 0.08],
  });
  fence(b);
}
/** 발밑의 풀포기: 길과 광장, 물가, 유령 숲을 비켜 심는다 */
export function buildGrass(b) {
  const off = [
    HUB,
    STAGE,
    { ...MARKET, r: 19 },
    { ...VILLAGE, r: 17 },
    { ...HILL, r: 18 },
    { x: 64, z: 42, r: 25 },
    { ...FOREST, r: 58 },
  ];
  const ok = (x, z) =>
    noise2(x * 0.05, z * 0.05, 40) > -0.2 &&
    roadGap(x, z) > 1.6 &&
    ellipse(x, z, LAKE) > 1.18 &&
    ellipse(x, z, RACE) > 1.14 &&
    Math.hypot(x - PEAK.x, z - PEAK.z) > PEAK.foot + 5 &&
    off.every((o) => Math.hypot(x - o.x, z - o.z) > o.r);
  b.grass({ area: [-158, -158, 158, 158], count: 5200, color: 0x58b478, tip: 0xc4f0a0, h: 0.62, ok, seed: 9 });
}
/** 숲 언덕 너머로는 못 나간다 */
function fence(b) {
  const at = EDGE + 15;
  for (const s of [-1, 1]) {
    b.wall(0, -5, s * at, at * 2, 60, 2);
    b.wall(s * at, -5, 0, 2, 60, at * 2);
  }
}
