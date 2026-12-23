// 아마존 땅의 색: 구역마다 다른 풀빛, 줄무늬 바위, 길과 물가
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { WELL, caveD, cliffD, gorgeD, highRoadD, roadD, waterD, wellD } from './layout.js';

const { clamp, noise2 } = LP;

// ───────────────── 색 ─────────────────
const C = (h) => new THREE.Color(h);
/** 구역 바탕색 [x, z, 퍼짐, 풀색, 풀색2] */
const TINTS = [
  [0, 56, 60, 0x55b45c, 0x9ad868],
  [0, 140, 40, 0x72c268, 0xb6da86],
  [108, 94, 58, 0x3f9f92, 0x74c8a4],
  [-108, 96, 58, 0x6cc47c, 0xb8e69a],
  [-114, 0, 50, 0x369c5e, 0x72ca66],
  [0, -34, 44, 0x4db08c, 0x8ad692],
  [100, -26, 40, 0xd8906a, 0xf0c294],
  [-106, -118, 60, 0x2f9280, 0x62c08a],
  [106, -118, 60, 0x8fb866, 0xe8bc88],
  [0, -150, 46, 0xc8cc86, 0xf2e2ba],
].map(([x, z, r, a, b]) => ({ x, z, r, a: C(a), b: C(b) }));
const ROCK = [C(0xc48b6a), C(0xd9a27a), C(0xb27862), C(0xe6b88e)];
const MOSS = C(0x7fc25e);
const DEEP = C(0xe9d29a);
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

/** 꽃잎 n장짜리 꽃 모양까지의 거리 */
const petal = (x, z, r, n, depth) => {
  const a = Math.abs(Math.cos((Math.atan2(x, z) * n) / 2));
  return Math.hypot(x, z) - r * (1 - depth + depth * Math.sqrt(a));
};
/** 길·광장·물가 칠하기 */
export const PAINT = [
  { d: (x, z) => (cliffD(x, z) > 2 ? 9 : waterD(x, z) - 2.6), color: 0xf6e2ac, edge: 0xc9dc84, edgeW: 1.6, wob: 1 },
  {
    d: (x, z) => (cliffD(x, z) > 2 && gorgeD(x, z) > 0 ? 9 : roadD(x, z)),
    color: 0xf6e2c2,
    edge: 0xdcb690,
    edgeW: 0.9,
    wob: 0.8,
  },
  { x: 0, z: 56, r: 17, color: 0xf6e2c2, edge: 0xdcb690, edgeW: 1 },
  // 하늘나무 광장의 꽃무늬 바닥
  { d: (x, z) => petal(x, z - 56, 15.6, 8, 0.4), color: 0xffb6a0, edge: 0xffe9c8, edgeW: 0.7 },
  { d: (x, z) => petal(x, z - 56, 12.4, 8, 0.4), color: 0xffe08e, edge: 0xffffff, edgeW: 0.5 },
  {
    d: (x, z) => (cliffD(x, z) < 6 || gorgeD(x, z) < 6 || wellD(x, z) < 4 ? 9 : highRoadD(x, z)),
    color: 0xf4e2b8,
    edge: 0xcdb27c,
    edgeW: 0.9,
    wob: 0.8,
  },
  { d: (x, z) => Math.max(caveD(x, z), z + 60), color: 0xb9a0d8, edge: 0x9d86c4, edgeW: 1 },
  { x: WELL.x, z: WELL.z, r: WELL.r - 1.5, color: 0x8fd873, edge: 0x6fbf7a, edgeW: 1.5, wob: 1.2 },
];
