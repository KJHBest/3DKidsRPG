// 놀이공원의 땅: 좌표, 높이, 길. 모든 구역 파일이 여기 값을 쓴다.
import * as LP from '../../gfx/lowpoly.js';

const { smooth, lerp, noise2 } = LP;

// ── 구역 가운데와 평평한 반지름, 땅 높이 ──
export const HUB = { x: 0, z: 36, r: 36, y: 0, soft: 14 };
export const GATE = { x: 0, z: 126 };
export const HILL = { x: 0, z: -62, top: 21, foot: 50, y: 12 };
export const STAGE = { x: 0, z: -140, r: 27, y: 1, soft: 14 };
export const VILLAGE = { x: -98, z: 106, r: 40, y: 2, soft: 16 };
export const MARKET = { x: -98, z: 16, r: 38, y: 1, soft: 12 };
export const FOREST = { x: -112, z: -94, r: 40, y: 3.6, soft: 14 };
export const MANSION = { x: -126, z: -116, r: 15, y: 7, soft: 12 };
export const RACE = { x: 106, z: 112, rx: 54, rz: 38, y: 0.4, soft: 12 };
export const COVE = { x: 64, z: 42, r: 23, y: 0.6, soft: 10 };
export const LAKE = { x: 126, z: 4, rx: 38, rz: 42, level: -1.05 };
export const ISLE = { x: 126, z: 2, r: 17, y: 0.9 };
export const ISLETS = [
  { x: 150, z: -19, r: 6, y: 0.7 },
  { x: 148, z: 28, r: 6.5, y: 0.7 },
];
export const PEAK = { x: 118, z: -112, foot: 46, core: 8, y: 32 };
export const GULLY = { x0: -140, x1: -66, z: -37, depth: 7 };
export const EDGE = 160;

const FLATS = [STAGE, VILLAGE, MARKET, FOREST, MANSION, COVE, HUB];

// ── 길 ──
const curve = LP.curve;
export const ROADS = [
  {
    w: 15,
    pts: curve([
      [0, 172],
      [0, 66],
    ]),
  },
  {
    w: 10,
    pts: curve([
      [0, 8],
      [0, -50],
    ]),
  },
  {
    w: 7.5,
    pts: curve([
      [-20, 12],
      [-44, -8],
      [-54, -58],
      [-44, -104],
      [-14, -122],
    ]),
  },
  {
    w: 7.5,
    pts: curve([
      [20, 12],
      [44, -8],
      [54, -58],
      [44, -104],
      [14, -122],
    ]),
  },
  {
    w: 8,
    pts: curve([
      [-28, 36],
      [-46, 30],
      [-66, 18],
      [-86, 16],
    ]),
  },
  {
    w: 8,
    pts: curve([
      [28, 38],
      [42, 40],
      [52, 42],
    ]),
  },
  {
    w: 7.5,
    pts: curve([
      [-18, 56],
      [-42, 78],
      [-66, 98],
      [-88, 103],
    ]),
  },
  {
    w: 7,
    pts: curve([
      [-6, 124],
      [-30, 132],
      [-62, 120],
      [-86, 109],
    ]),
  },
  {
    w: 7.5,
    pts: curve([
      [18, 56],
      [38, 74],
      [58, 92],
      [66, 98],
    ]),
  },
  {
    w: 7,
    pts: curve([
      [6, 124],
      [30, 134],
      [56, 124],
    ]),
  },
  {
    w: 7,
    pts: curve([
      [-101, 94],
      [-104, 72],
      [-110, 60],
      [-104, 48],
      [-100, 28],
    ]),
  },
  {
    w: 7.5,
    pts: curve([
      [-98, 4],
      [-98, -14],
      [-100, -30],
      [-100, -62],
    ]),
  },
  {
    w: 7,
    pts: curve([
      [-103, -98],
      [-80, -108],
      [-54, -124],
      [-16, -128],
    ]),
  },
  {
    w: 7,
    pts: curve([
      [68, 30],
      [73, 14],
      [76, 2],
      [80.5, -3.3],
      [87, -3],
    ]),
  },
  {
    w: 7,
    pts: curve([
      [74, 58],
      [84, 68],
      [94, 78],
    ]),
  },
  {
    w: 7,
    pts: curve([
      [50, -34],
      [70, -36],
      [88, -48],
      [112, -49],
      [134, -53],
      [145, -65],
    ]),
  },
];

/** 유령 숲 대문에서 무도회장까지 굽이도는 돌길 */
export const HAUNT = curve([
  [-100, -58],
  [-95.6, -69],
  [-98.4, -78],
  [-106, -84],
  [-111, -92],
]);

/** 산을 한 바퀴 넘게 감아 오르는 길: [x, z, y] */
export const TRAIL = (() => {
  const out = [];
  const n = 84;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const a = (58 - 448 * t) * (Math.PI / 180);
    const r = lerp(50, 9, t ** 0.92);
    out.push([PEAK.x + Math.cos(a) * r, PEAK.z + Math.sin(a) * r, lerp(1.4, PEAK.y, smooth(0, 1, t) * 0.35 + t * 0.65)]);
  }
  return out;
})();

/** 땅 위 점에서 가장 가까운 길 가장자리까지 거리(안쪽이 음수) */
export function roadGap(x, z) {
  let d = Infinity;
  for (const r of ROADS) {
    const q = r.box;
    if (x < q[0] - 12 || x > q[1] + 12 || z < q[2] - 12 || z > q[3] + 12) continue;
    d = Math.min(d, LP.distToPath(x, z, r.pts).d - r.w / 2);
  }
  return d === Infinity ? 12 : d;
}
for (const r of ROADS) {
  const xs = r.pts.map((p) => p[0]);
  const zs = r.pts.map((p) => p[1]);
  r.box = [Math.min(...xs) - 8, Math.max(...xs) + 8, Math.min(...zs) - 8, Math.max(...zs) + 8];
}

const near = (x, z, c) => Math.hypot(x - c.x, z - c.z);
export const ellipse = (x, z, e) => Math.hypot((x - e.x) / e.rx, (z - e.z) / e.rz);

/** 섬 하나의 볼록한 땅: 가운데는 평평하고 물가로 완만하게 내려간다 */
const isle = (h, d, o) => lerp(h, o.y, smooth(o.r + 5, o.r - 1.5, d));

export function height(x, z) {
  // 완만하게 굽이치는 풀밭
  let h = 1.6 + noise2(x * 0.021, z * 0.021, 3) * 2.2 + noise2(x * 0.055, z * 0.055, 8) * 0.7;
  h = lerp(h, 0, smooth(38, 25, Math.abs(x)) * smooth(56, 66, z));
  for (const f of FLATS) h = lerp(h, f.y, smooth(f.r + f.soft, f.r, near(x, z, f)));
  h = lerp(h, RACE.y, smooth(1.25, 1.02, ellipse(x, z, RACE)));
  // 대관람차 언덕
  const dh = near(x, z, HILL);
  h = lerp(h, HILL.y, smooth(HILL.foot, HILL.top, dh));
  // 안개 골짜기: 동쪽 끝은 완만해서 걸어 나온다
  const along = smooth(GULLY.x0 - 8, GULLY.x0 + 6, x) * smooth(GULLY.x1 + 14, GULLY.x1 - 14, x);
  const wind = Math.sin(x * 0.07) * 3;
  h -= GULLY.depth * along * smooth(11.5, 4.5, Math.abs(z - GULLY.z - wind));
  h = lake(x, z, h);
  h = mountain(x, z, h);
  // 별똥별 열차 승강장: 길게 평평한 띠
  h = lerp(h, 1.1, smooth(9, 2, Math.max(0, Math.abs(x - 93) - 22) + Math.max(0, Math.abs(z + 57.5) - 5)));
  // 비석 놀이 시작 발판: 비탈에 발판이 뜨지 않게 편평하게
  h = lerp(h, 5.5, smooth(7.5, 3.6, Math.hypot(x + 122.5, z + 96)));
  // 공원 둘레의 숲 언덕
  const m = Math.max(Math.abs(x), Math.abs(z)) + noise2(x * 0.03, z * 0.03, 21) * 5;
  const open = z > 0 ? smooth(9, 30, Math.abs(x)) : 1;
  h += smooth(EDGE + 1, EDGE + 24, m) * (13 + noise2(x * 0.024, z * 0.024, 5) * 9) * Math.max(0.12, open);
  return h;
}
const SHELF = [
  [85, -3.1],
  [94, -2.4],
];
function lake(x, z, h) {
  const e = ellipse(x, z, LAKE);
  if (e > 1.4) return h;
  h = lerp(h, 0.5, smooth(1.32, 1.1, e));
  h = lerp(h, -5.2, smooth(1.08, 0.86, e));
  h = isle(h, near(x, z, ISLE), ISLE);
  for (const s of ISLETS) h = isle(h, near(x, z, s), s);
  // 서쪽 다리 둘레의 얕은 모래톱: 발을 헛디뎌도 곧바로 깊은 물이 아니다
  const shelf = LP.distToPath(x, z, SHELF).d;
  if (shelf < 8) h = Math.max(h, lerp(-5, -0.45, smooth(7.5, 4.5, shelf)));
  return h;
}
function mountain(x, z, h) {
  const d = near(x, z, PEAK);
  if (d > PEAK.foot + 14) return h;
  const s = smooth(PEAK.foot, PEAK.core, d);
  let y = lerp(h, PEAK.y, s);
  const rough = smooth(PEAK.foot, PEAK.foot - 8, d) * smooth(9, 14, d);
  y += (noise2(x * 0.16, z * 0.16, 4) * 2.4 + noise2(x * 0.07, z * 0.07, 9) * 2) * rough;
  const p = LP.distToPath(x, z, TRAIL);
  const k = Math.min(TRAIL.length - 1, p.i + 1);
  const ty = lerp(TRAIL[p.i][2], TRAIL[k][2], p.t);
  return lerp(y, ty, smooth(7, 3.4, p.d));
}
/** 산길에서 떨어진 거리 */
export const trailGap = (x, z) => LP.distToPath(x, z, TRAIL).d;
