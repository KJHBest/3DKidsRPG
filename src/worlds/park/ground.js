// 지형 채색: 구역마다 다른 풀빛을 노이즈로 섞고, 길과 광장은 paint 로 매끈하게 칠한다
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import {
  EDGE,
  FOREST,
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

const { smooth, noise2 } = LP;
const PATH = 0xfae6cb;
const TILE = 0xf8bdac;
const EDGE_C = 0xe57f98;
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

export function buildGround(b) {
  const disc = (a, r, extra = {}) => ({ x: a.x, z: a.z, r, ...extra });
  const track = (x, z) => Math.abs(ellipse(x, z, { x: RACE.x, z: RACE.z, rx: 42, rz: 27 }) - 1) * 33 - 6;
  b.terrain({
    x: 0,
    z: 0,
    w: 372,
    d: 372,
    seg: 3,
    height,
    color,
    jitter: 0.03,
    paint: [
      { d: (x, z) => Math.max(ellipse(x, z, RACE) - 1.02, 0.02 - ellipse(x, z, RACE)) * 40, color: 0xa9dc84 },
      { d: roadGap, color: PATH, edge: EDGE_C, edgeW: 0.9, wob: 0.35, slope: 0.4 },
      {
        d: (x, z) => (Math.hypot(x - PEAK.x, z - PEAK.z) > PEAK.foot + 12 ? 9 : trailGap(x, z) - 3),
        color: 0xffe2c4,
        edge: 0xe7a9cf,
        edgeW: 0.7,
        slope: 0.5,
      },
      { d: diamonds, color: TILE },
      disc(HUB, 33, { color: PATH, edge: EDGE_C, edgeW: 1.6 }),
      { d: ring(HUB, 28, 1.6), color: 0xf6c388 },
      { d: petals(HUB, 12, 10.5, 25.5, 2.7), color: TILE },
      disc(HILL, 17, { color: PATH, edge: EDGE_C, edgeW: 1.2 }),
      disc(STAGE, 25, { color: 0xf3def6, edge: 0xa884dc, edgeW: 1.6 }),
      { d: petals(STAGE, 5, 1, 22, 5.4), color: 0xcfb0f0 },
      disc(MARKET, 17, { color: 0xffe6b8, edge: 0xf2936c, edgeW: 1.2 }),
      { d: ring(MARKET, 12.5, 1.5), color: 0xffb98a },
      disc({ x: VILLAGE.x, z: VILLAGE.z - 2 }, 15, { color: 0xfff0e0, edge: 0xf09abf, edgeW: 1.2 }),
      { d: ring({ x: VILLAGE.x, z: VILLAGE.z - 2 }, 11.6, 1.5), color: 0xf9c3dc },
      disc({ x: 64, z: 42 }, 21, { color: 0xffe3b4, edge: 0xf3b98c, edgeW: 1.2, wob: 2.4 }),
      disc(FOREST, 13, { color: 0xcbb4e6, edge: 0x8f78c4, edgeW: 1.2, wob: 1.6 }),
      disc(ISLE, 13, { color: 0xffedc4, wob: 1 }),
      { d: track, color: 0x8a83b0, edge: 0xfff2e2, edgeW: 1.1 },
      disc({ x: PEAK.x, z: PEAK.z }, 6.5, { color: 0xffe2c4, edge: 0xe7a9cf }),
    ],
  });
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
