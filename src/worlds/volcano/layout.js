// 화산섬의 배치도: 구역 자리, 길, 화산 둘레 좌표. 숫자는 여기에만 둔다.
import * as LP from '../../gfx/lowpoly.js';

/** 구역 가운데와 크기 */
export const Z = {
  beach: { x: 0, z: 156, r: 30 },
  village: { x: 0, z: 84, r: 41, y: 5 },
  spring: { x: -130, z: 52, r: 46 },
  mine: { x: 132, z: 50, r: 44 },
  lake: { x: 0, z: 14, rx: 66, rz: 22 },
  nest: { x: -132, z: -80, r: 46 },
  geyser: { x: 132, z: -74, r: 42, y: 5.5 },
  race: { x: -118, z: 138, r: 42, y: 3.4 },
  forest: { x: 118, z: 138, r: 44 },
};
export const SEA_Y = 0;
export const LAKE_Y = 1.6;

// ── 화산 ─────────────────────────────────────────────
/** cx,cz 가운데 / ring 바깥 절벽 / core 안쪽 벽이 시작하는 곳 / top 분화구 바닥 높이 */
export const VOL = { cx: 0, cz: -110, ring: 83, core: 55, top: 36 };
/** 화산 가운데 기준 각도(도, 남쪽 0 · 동쪽 90 · 북쪽 180 · 서쪽 270)와 반지름 → [x, z] */
export function onVol(deg, r) {
  const a = (deg * Math.PI) / 180;
  return [VOL.cx + Math.sin(a) * r, VOL.cz + Math.cos(a) * r];
}
/** 월드 좌표 → { r, deg } (deg는 -60..300) */
export function volPolar(x, z) {
  const dx = x - VOL.cx;
  const dz = z - VOL.cz;
  let deg = (Math.atan2(dx, dz) * 180) / Math.PI;
  if (deg < -60) deg += 360;
  return { r: Math.hypot(dx, dz), deg };
}
/** 아래 고원(T1) 높이: 앞마당 11m에서 동쪽으로 돌며 22m까지 */
export const lowRoad = (deg) => 11 + 11 * LP.clamp((deg - 14) / 118);
/** 위 고원(T2) 높이: 북쪽 22m에서 서쪽으로 돌며 36m까지 */
export const highRoad = (deg) => 22 + 14 * LP.clamp((deg - 170) / 150);

/** 서쪽 고원을 가로지르는 용암 내의 높이 */
export const CROSS_Y = highRoad(270) - 2;
/** 가장 가까운 용암가까지의 거리(m). 용암 안은 음수, 멀면 30 */
export function lavaDist(x, z) {
  let d = 30;
  const [u, v] = [x - Z.lake.x, z - Z.lake.z];
  const lake = Math.hypot(u / Z.lake.rx, v / Z.lake.rz);
  if (lake < 1.6) d = ((lake - 0.955) * Math.max(0.2, lake)) / Math.max(1e-3, Math.hypot(u / Z.lake.rx ** 2, v / Z.lake.rz ** 2));
  const r = Math.hypot(x - VOL.cx, z - VOL.cz);
  if (r < 34) return Math.max(r - 14.2, 8.4 - r);
  if (x < 0 && r < 60) d = Math.min(d, Math.max(Math.abs(z - VOL.cz) - 6.4, -58 - x));
  // 화산 절벽에서 호숫가로 떨어지는 두 폭포의 웅덩이
  if (z > -40 && z < -20) d = Math.min(d, Math.hypot(Math.abs(x) - 32.5, z + 28.2) - 3.4);
  return d;
}

/** 화산을 오르는 길의 가운데 줄 */
const climb = [];
for (let d = 6; d <= 142; d += 8) climb.push(onVol(d, 69));
climb.push(onVol(154, 62), onVol(163, 52));
for (let d = 172; d <= 324; d += 8) climb.push(onVol(d, 44));
climb.push(onVol(331, 30), onVol(338, 20));

// ── 길 ───────────────────────────────────────────────
const road = (pts, w = 6.5) => ({ pts: LP.curve(pts, 5), w });
export const ROADS = {
  start: road(
    [
      [0, 178],
      [1, 156],
      [0, 128],
      [0, 100],
    ],
    7.5,
  ),
  west: road([
    [-20, 84],
    [-48, 78],
    [-76, 70],
    [-96, 60],
  ]),
  springUp: road(
    [
      [-96, 60],
      [-116, 58],
      [-134, 59],
      [-152, 60],
      [-158, 66],
    ],
    6,
  ),
  east: road([
    [20, 84],
    [48, 78],
    [74, 66],
    [96, 58],
    [120, 55],
  ]),
  north: road(
    [
      [0, 66],
      [0, 40],
    ],
    7,
  ),
  gate: road(
    [
      [0, -10],
      [0, -26],
    ],
    7,
  ),
  westLake: road([
    [-98, 56],
    [-92, 30],
    [-86, 8],
    [-70, -12],
    [-36, -16],
    [0, -15],
  ]),
  eastLake: road([
    [0, -15],
    [36, -16],
    [70, -12],
    [86, 8],
    [98, 24],
    [124, 32],
  ]),
  toNest: road([
    [-86, 6],
    [-106, -12],
    [-120, -36],
    [-124, -62],
    [-134, -80],
  ]),
  toGeyser: road([
    [86, 6],
    [104, -14],
    [116, -40],
    [122, -66],
    [138, -92],
  ]),
  toRace: road([
    [-14, 98],
    [-42, 116],
    [-74, 124],
    [-100, 130],
  ]),
  toForest: road([
    [14, 98],
    [42, 116],
    [74, 124],
    [104, 134],
  ]),
  springRace: road(
    [
      [-104, 64],
      [-108, 84],
      [-116, 104],
      [-118, 122],
    ],
    5.5,
  ),
  mineForest: road(
    [
      [122, 62],
      [124, 84],
      [120, 106],
      [118, 124],
    ],
    5.5,
  ),
  climb: { pts: climb, w: 7 },
};
/** 길마다 감싸는 네모. 먼 길은 자세히 재지 않아도 되게 한다 */
const BOXES = Object.values(ROADS).map(({ pts, w }) => {
  const xs = pts.map((p) => p[0]);
  const zs = pts.map((p) => p[1]);
  return { pts, half: w / 2, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
});
const FAR = 12;
/** 가장 가까운 길가까지의 거리(길 안은 음수). FAR 보다 멀면 그냥 FAR */
export function roadDist(x, z) {
  let best = FAR;
  for (const r of BOXES) {
    const reach = best + r.half;
    if (x < r.x0 - reach || x > r.x1 + reach || z < r.z0 - reach || z > r.z1 + reach) continue;
    best = Math.min(best, LP.distToPath(x, z, r.pts).d - r.half);
  }
  return best;
}

/** 경주장 트랙(닫힌 길) */
export const TRACK = LP.curve(
  [
    [-92, 128],
    [-86, 146],
    [-98, 164],
    [-124, 168],
    [-148, 158],
    [-150, 138],
    [-134, 126],
    [-120, 134],
    [-106, 124],
    [-92, 128],
  ],
  4,
);

/** 온천 웅덩이: y는 물 높이 */
export const POOLS = [
  { x: -111.5, z: 39, r: 7.5, y: 6.7 },
  { x: -135, z: 37, r: 8.6, y: 10.2 },
  { x: -159.5, z: 42, r: 9, y: 14.2 },
];
/** 광산 구덩이 바닥 */
export const PIT = { x: 132, z: 50, r: 25, y: 4 };
/** 별 1이 숨은 온천 동굴 */
export const GROTTO = { x: -160, z: 78, r: 11, y: 14.5 };
/** 재의 숲 한가운데 큰 나무 */
export const TREE = { x: 118, z: 144 };
