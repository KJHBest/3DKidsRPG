// 아마존 땅의 색: 구역마다 다른 풀빛, 줄무늬 바위, 길과 물가
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { WELL, caveD, cliffD, gorgeD, highRoadD, roadD, waterD, wellD } from './layout.js';

const { clamp, noise2 } = LP;

// ───────────────── 색 ─────────────────
const C = (h) => new THREE.Color(h);
/** 구역 바탕색 [x, z, 퍼짐, 그늘진 풀, 볕 드는 풀] */
const TINTS = [
  [0, 56, 60, 0x2f8a48, 0x66b850],
  [0, 140, 40, 0x3d9a50, 0x82c25c],
  [108, 94, 58, 0x1f7470, 0x44a488],
  [-108, 96, 58, 0x3f9f5c, 0x86cc6c],
  [-114, 0, 50, 0x1d7446, 0x48aa52],
  [0, -34, 44, 0x2f8f70, 0x62bc7c],
  [100, -26, 40, 0xc4785a, 0xe0ac80],
  [-106, -118, 60, 0x1b665e, 0x359070],
  [106, -118, 60, 0x8e9a4c, 0xcf9c64],
  [0, -150, 46, 0xa9b06a, 0xd4be8c],
].map(([x, z, r, a, b]) => ({ x, z, r, a: C(a), b: C(b) }));
const ROCK = [C(0xc48b6a), C(0xd9a27a), C(0xb27862), C(0xe6b88e)];
const MOSS = C(0x7fc25e);
const DEEP = C(0xd8c088);
const c = new THREE.Color();
const q = new THREE.Color();
export function color(x, y, z, slope, r) {
  if (slope > 0.32) {
    const band = Math.floor((y + noise2(x * 0.08, z * 0.08, 6) * 2.2) / 2.3);
    c.copy(ROCK[((band % 4) + 4) % 4]);
    if (slope < 0.46 || r < 0.1) c.lerp(MOSS, 0.55);
    return c;
  }
  if (y < 0.2) return c.copy(DEEP);
  let sum = 0;
  c.setRGB(0, 0, 0);
  // 짙은 풀과 밝은 풀이 큰 얼룩으로 섞인다
  const n = LP.smooth(-0.45, 0.45, noise2(x * 0.05, z * 0.05, 2) + noise2(x * 0.16, z * 0.16, 3) * 0.3);
  for (const t of TINTS) {
    const w = Math.exp(-(((x - t.x) ** 2 + (z - t.z) ** 2) / (t.r * t.r)) * 2.2) + 1e-5;
    q.lerpColors(t.a, t.b, clamp(n * 0.86 + r * 0.14));
    c.r += q.r * w;
    c.g += q.g * w;
    c.b += q.b * w;
    sum += w;
  }
  return c.multiplyScalar(1 / sum);
}

const ROAD = { color: 0xe9d3ae, edge: 0xbf9870, edgeW: 0.9 };

/** 꽃잎 n장짜리 꽃 모양까지의 거리 */
const petal = (x, z, r, n, depth) => {
  const a = Math.abs(Math.cos((Math.atan2(x, z) * n) / 2));
  return Math.hypot(x, z) - r * (1 - depth + depth * Math.sqrt(a));
};
// ───────────────── 숲 바닥의 얼룩 ─────────────────
/** 풀이 자라는 땅인가: 절벽·협곡·동굴·우물에서 떨어진 정도(음수면 그쪽) */
const wild = (x, z) => Math.min(Math.abs(cliffD(x, z) - 3) - 5, gorgeD(x, z) - 3, caveD(x, z) - 3, wellD(x, z) - 3);
const path = (x, z) => (cliffD(x, z) > 2 ? highRoadD(x, z) : roadD(x, z));
/** 나무가 우거지는 정도. forest.js 의 나무 심기와 같은 무늬라 그늘 바닥이 숲과 겹친다 */
export const grove = (x, z) => noise2(x * 0.034, z * 0.034, 41);
/** 구역마다 다른 흙과 낙엽: [x, z, 짙은 흙, 낙엽 두 빛, 이끼] */
const SOILS = [
  [0, 80, 0x7a6c42, 0xb8823e, 0x8f8a44, 0x3f7d42],
  [108, 94, 0x34706a, 0x3f8a7c, 0x7a6f9a, 0x226a66],
  [-108, 96, 0x7a7048, 0xc87a86, 0xb0844a, 0x4a8e4e],
  [-114, 0, 0x54683a, 0x7d8a3c, 0x96783c, 0x246b44],
  [0, -34, 0x567056, 0x86864c, 0x679a66, 0x34806a],
  [-106, -118, 0x4a6656, 0x5e6e7e, 0x6f7650, 0x23705f],
  [106, -118, 0xa87850, 0xc8804a, 0xd89c54, 0x8f8a48],
  [0, -150, 0xb4a26c, 0xc6a668, 0xbaac70, 0x9ca468],
].map(([x, z, ...hex]) => ({ x, z, tone: hex.map(C) }));
const soilAt = (x, z) => {
  let best = SOILS[0];
  let bd = Infinity;
  for (const s of SOILS) {
    const d = (x - s.x) ** 2 + (z - s.z) ** 2;
    if (d < bd) [bd, best] = [d, s];
  }
  return best.tone;
};
/** 흙 사이사이에 낙엽과 이끼 조각이 섞인다 */
const litter = (x, y, z, slope, luck) => {
  const t = soilAt(x, z);
  const other = luck > 0.86 ? t[1] : luck > 0.7 ? t[2] : luck < 0.3 ? t[3] : t[0];
  return q.copy(t[0]).lerp(other, 0.38);
};
const mossy = (x, y, z, slope, luck) => {
  const t = soilAt(x, z);
  return q.copy(t[3]).lerp(t[0], luck * 0.35);
};
/** 길섶: 길가 풀은 밟히지 않아 짙다 */
const verge = (x, y, z) => c.copy(color(x, y, z, 0, 0.1)).multiplyScalar(0.62);
const sunny = (x, y, z) => c.copy(color(x, y, z, 0, 1)).lerp(SUN, 0.26);
const SUN = C(0xd6ea74);

/** 길·광장·물가 칠하기 */
export const PAINT = [
  // 숲 그늘: 이끼 → 그 안쪽은 낙엽 쌓인 흙
  { d: (x, z) => Math.max((0.02 - grove(x, z)) * 24 + noise2(x * 0.14, z * 0.14, 91) * 3, -wild(x, z)), color: mossy },
  {
    d: (x, z) => Math.max((0.2 - grove(x, z)) * 24 + noise2(x * 0.17, z * 0.17, 92) * 5, 1.5 - path(x, z), -wild(x, z)),
    color: litter,
  },
  // 트인 풀밭에도 4~10m 짜리 이끼 얼룩
  { d: (x, z) => Math.max((0.3 - noise2(x * 0.1, z * 0.1, 93)) * 11, -wild(x, z)), color: mossy },
  // 볕이 떨어지는 빈터
  {
    d: (x, z) => Math.max((0.42 - noise2(x * 0.075, z * 0.075, 94)) * 14, 5 - path(x, z), (grove(x, z) - 0.05) * 20, -wild(x, z)),
    color: sunny,
  },
  // 길섶 3m 는 어둡게: 길이 또렷해지고 양옆이 숲처럼 깊어진다
  { d: (x, z) => Math.max(path(x, z) - 3.2 + noise2(x * 0.2, z * 0.2, 95) * 1.5, -wild(x, z)), color: verge },
  { d: (x, z) => (cliffD(x, z) > 2 ? 9 : waterD(x, z) - 2.6), color: 0xecd6a2, edge: 0x9cbc62, edgeW: 1.6, wob: 1 },
  { d: (x, z) => (cliffD(x, z) > 2 && gorgeD(x, z) > 0 ? 9 : roadD(x, z)), ...ROAD, wob: 0.8 },
  { x: 0, z: 56, r: 17, ...ROAD, edgeW: 1 },
  // 하늘나무 광장의 꽃무늬 바닥
  { d: (x, z) => petal(x, z - 56, 15.6, 8, 0.4), color: 0xe8937c, edge: 0xf4dcb0, edgeW: 0.7 },
  { d: (x, z) => petal(x, z - 56, 12.4, 8, 0.4), color: 0xf0c868, edge: 0xf8f0dc, edgeW: 0.5 },
  {
    d: (x, z) => (cliffD(x, z) < 6 || gorgeD(x, z) < 6 || wellD(x, z) < 4 ? 9 : highRoadD(x, z)),
    color: 0xe4d0a2,
    edge: 0xb89c68,
    edgeW: 0.9,
    wob: 0.8,
  },
  { d: (x, z) => Math.max(caveD(x, z), z + 60), color: 0xb9a0d8, edge: 0x9d86c4, edgeW: 1 },
  { x: WELL.x, z: WELL.z, r: WELL.r - 1.5, color: 0x74c463, edge: 0x4f9f64, edgeW: 1.5, wob: 1.2 },
];
/** 동굴 지붕 위 땅에도 이어 칠하는 숲 바닥 */
export const FLOOR = PAINT.slice(0, 4);
