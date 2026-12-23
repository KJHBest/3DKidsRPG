// 반짝 설원의 땅 색: 구역마다 다른 눈빛, 얼음 절벽의 지층, 매끈하게 칠한 길과 광장
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import * as L from './layout.js';

const { smooth, noise2, clamp } = LP;
const hex = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, new THREE.Color(v)]));
const K = hex({
  snow: 0xd3dcf6,
  snowHi: 0xedf1fd,
  shade: 0xb0baee,
  rock: 0x7a74b6,
  rockHi: 0xb6b0e6,
  ice: 0x568fdc,
  iceHi: 0xa9dcf8,
  warm: 0x9c7a92,
  warmHi: 0xe0b7b0,
  violet: 0x7668c8,
  violetHi: 0xbcaef6,
  bed: 0x5f86d2,
  wet: 0xa4b4e4,
});
/** 구역마다 눈에 살짝 물드는 색 [x, z, 반지름, 색, 세기] */
const TINTS = [
  [L.PLAZA.x, L.PLAZA.z, 52, 0xffe2cf, 0.6],
  [L.FOREST.x, L.FOREST.z, 58, 0xc4dcf4, 0.75],
  [L.LAKE.x, L.LAKE.z, 62, 0xbfeaf6, 0.6],
  [L.SCOOTER.x, L.SCOOTER.z, 52, 0xe6e2ff, 0.6],
  [L.PEAK.x, L.PEAK.z, 76, 0xf2f7ff, 0.7],
  [L.SPRING.x, L.SPRING.z, 48, 0xf6c9b4, 0.85],
  [L.HARBOR.x, L.HARBOR.z, 48, 0xd3e6ff, 0.5],
  [L.CAVE.x, L.CAVE.z, 44, 0xb9a4f0, 0.9],
  [L.AURORA.x, L.AURORA.z, 56, 0xa9ead8, 0.75],
  [0, -170, 52, 0xd9ccff, 0.7],
].map(([x, z, r, c, k]) => ({ x, z, r, k, c: new THREE.Color(c) }));

const out = new THREE.Color();
const lo = new THREE.Color();
const hi = new THREE.Color();
/** 절벽 색: 지역마다 바위·얼음 종류가 다르고, 지층이 가로로 흐른다 */
function cliff(x, y, z, slope) {
  const band = clamp(0.5 + 0.55 * noise2(y * 0.5 + x * 0.04, z * 0.04, 8));
  lo.copy(K.ice);
  hi.copy(K.iceHi);
  if (z > L.GATE.z + 6) {
    lo.copy(K.rock);
    hi.copy(K.rockHi);
  }
  const spring = smooth(58, 30, L.dist(x, z, L.SPRING));
  lo.lerp(K.warm, spring);
  hi.lerp(K.warmHi, spring);
  const violet = z < -126 ? smooth(30, 60, Math.abs(x - 108)) * 0.85 : 0;
  lo.lerp(K.violet, violet);
  hi.lerp(K.violetHi, violet);
  return out
    .copy(lo)
    .lerp(hi, band)
    .lerp(K.snow, smooth(0.52, 0.3, slope) * 0.55);
}
export function color(x, y, z, slope, r) {
  if (z < -88 && y < 0.3) return out.copy(K.wet).lerp(K.bed, clamp(-y / 2.4));
  if (z < -50 && y < 0.2) return out.copy(K.wet).lerp(K.bed, clamp(-y / 2.4));
  if (slope > 0.34) return cliff(x, y, z, slope);
  const n = 0.5 + noise2(x * 0.09, z * 0.09, 5) * 0.4 + noise2(x * 0.31, z * 0.31, 6) * 0.2;
  out.copy(K.snow).lerp(K.snowHi, clamp(n));
  for (const t of TINTS) {
    const d = Math.hypot(x - t.x, z - t.z) + noise2(x * 0.07, z * 0.07, 11) * 9;
    if (d < t.r) out.lerp(t.c, smooth(t.r, t.r * 0.45, d) * t.k * (0.75 + r * 0.25));
  }
  return out.lerp(K.shade, clamp(slope * 1.1) + (n < 0.2 ? 0.18 : 0));
}

/** 넓은 빈터 바닥에 군데군데 번진 무늬: 바닥이 민무늬로 비어 보이지 않게 한다 */
const patch = (at, r, color, seed, size = 0.12) => ({
  d: (x, z) => {
    const d = L.dist(x, z, at) - r;
    return d > 6 ? 9 : Math.max(d, noise2(x * size, z * size, seed) * -9 + 1.9);
  },
  color,
});
const PATH = 0xfff3e2;
const PATH_EDGE = 0xccc4ee;
const road = (pts, w) => ({
  d: (x, z) => L.nearPath(x, z, pts) - w / 2,
  color: PATH,
  edge: PATH_EDGE,
  edgeW: 0.8,
  wob: 0.9,
});
export const PAINT = [
  ...Object.entries(L.ROADS).map(([k, pts]) => road(pts, k === 'main' ? 9 : 6.5)),
  // 광장: 따뜻한 돌바닥과 눈꽃 고리
  { x: L.PLAZA.x, z: L.PLAZA.z, r: 25, color: 0xffe9d0, edge: 0xe0b9c4, edgeW: 1.2, wob: 0.5 },
  // 호수: 하얀 눈둑 안에 얼음
  { x: L.LAKE.x, z: L.LAKE.z, r: L.LAKE.r, color: 0x9cdcf6, edge: 0xfafcff, edgeW: 2.4 },
  { d: (x, z) => Math.max(noise2(x * 0.11, z * 0.05, 21) * -9 + 3.2, L.dist(x, z, L.LAKE) - 33), color: 0xb9ebfb },
  // 활강로와 점프대 길: 파란 얼음 줄이 있는 하얀 눈
  { d: (x, z) => L.nearPath(x, z, L.RUN) - 8, color: 0xf8fbff, edge: 0x9dc4f6, edgeW: 1.1, slope: 0.62 },
  {
    d: (x, z) => (x > -124 ? L.nearPath(x, z, L.JUMP) - 4.6 : 9),
    color: 0xbfe6ff,
    edge: 0xff9f86,
    edgeW: 0.9,
    slope: 0.62,
  },
  // 스쿠터 눈밭의 달리기 길
  { d: (x, z) => Math.abs(L.dist(x, z, L.SCOOTER) - 27) - 5, color: 0xf7f2ff, edge: 0xb9a9ee, edgeW: 1.2, wob: 0.8 },
  // 눈사람 숲 빈터, 온천 돌바닥, 펭귄 광장, 동굴 바닥, 궁전 뜰, 오로라 꼭대기
  { x: L.FOREST.x, z: L.FOREST.z, r: 22, color: 0xf6f2ff, edge: 0xc2c8f2, edgeW: 1.4, wob: 1.6 },
  { x: L.SPRING.x, z: L.SPRING.z, r: 27, color: 0xf0d2c0, edge: 0xc99a98, edgeW: 1.4, wob: 1.8 },
  patch(L.SPRING, 24, 0xfbe6da, 51),
  patch(L.SPRING, 24, 0xe2b8ac, 52, 0.15),
  { x: L.HARBOR.x, z: L.HARBOR.z, r: 23, color: 0xfff2d8, edge: 0xa9c3f2, edgeW: 1.3, wob: 1.4 },
  patch(L.HARBOR, 21, 0xffe3bf, 53),
  patch(L.HARBOR, 21, 0xe6efff, 54, 0.14),
  patch(L.FOREST, 20, 0xdfeafc, 55),
  { x: L.CAVE.x, z: L.CAVE.z, r: 25, color: 0x8f7fdc, edge: 0x6a5cc0, edgeW: 1.4, wob: 1.2 },
  patch(L.CAVE, 23, 0x7a6ad2, 56),
  { x: 0, z: -158, r: 13, color: 0xefe6ff, edge: 0xb4a4ee, edgeW: 1, wob: 0.4 },
  { d: (x, z) => Math.max(Math.abs(x) - 4.2, z + 146, -190 - z), color: 0xefe6ff, edge: 0xb4a4ee, edgeW: 1 },
  { x: L.AURORA.x, z: L.AURORA.z, r: 13.5, color: 0xd8fff0, edge: 0x6fcfc4, edgeW: 1.2, wob: 0.6 },
  {
    d: (x, z) => L.nearPath(x, z, L.AURORA_TRAIL) - 3,
    color: 0xe2fff4,
    edge: 0x8fd8cc,
    edgeW: 0.8,
    slope: 0.6,
  },
  { d: (x, z) => L.nearPath(x, z, L.TRAIL) - 2.6, color: PATH, slope: 0.6 },
];
