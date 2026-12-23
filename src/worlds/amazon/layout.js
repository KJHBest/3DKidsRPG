// 아마존의 땅 모양: 강, 절벽, 협곡, 동굴, 고원의 높이와 색. 모든 좌표의 기준이 되는 파일
import * as LP from '../../gfx/lowpoly.js';

const { smooth, clamp, lerp, noise2, fbm2 } = LP;

/** 길을 짧은 토막으로 나눠 상자를 씌운다. 먼 토막은 상자까지의 거리만 재서 빨리 끝낸다 */
const CAP = 14;
function pathOf(pts) {
  const parts = [];
  for (let i = 0; i < pts.length - 1; i += 5) {
    const seg = pts.slice(i, i + 6);
    const xs = seg.map((p) => p[0]);
    const zs = seg.map((p) => p[1]);
    parts.push({ seg, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) });
  }
  return parts;
}
const curve = (pts) => pathOf(LP.curve(pts));
/** 가까우면 정확한 거리, CAP보다 멀면 어림값(실제보다 크지 않다) */
function away(x, z, parts) {
  let best = Infinity;
  for (const { seg, x0, x1, z0, z1 } of parts) {
    const bx = Math.max(x0 - x, 0, x - x1);
    const bz = Math.max(z0 - z, 0, z - z1);
    const far = Math.sqrt(bx * bx + bz * bz);
    if (far >= best) continue;
    if (far > CAP) {
      best = far;
      continue;
    }
    for (let i = 0; i < seg.length - 1; i++) {
      const [ax, az] = seg[i];
      const dx = seg[i + 1][0] - ax;
      const dz = seg[i + 1][1] - az;
      const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
      const d = Math.hypot(ax + dx * t - x, az + dz * t - z);
      if (d < best) best = d;
    }
  }
  return best;
}

export const TOP = 20; // 고원
export const SUMMIT = 30; // 신전 터
export const CAVE = 8; // 동굴 바닥
export const EDGE = 163; // 걸어갈 수 있는 끝
export const WELL = { x: 0, z: -102, r: 14.5 }; // 하늘 우물
export const GATE_Z = -134.5; // 신전 문
export const LEDGE = { x: 87, z: -48, dx: -0.8, dz: -0.6 }; // 협곡의 높은 턱

// ───────────────── 물 ─────────────────
const EAST = curve([
  [14, -26],
  [32, -12],
  [48, 8],
  [51, 36],
  [58, 64],
  [82, 86],
]);
const OUT = curve([
  [96, 126],
  [82, 146],
  [66, 170],
]);
const WEST = curve([
  [-14, -26],
  [-34, -16],
  [-54, 0],
  [-60, 26],
  [-56, 60],
  [-51, 92],
  [-58, 124],
  [-62, 168],
]);
const STREAM = curve([
  [-56, 2],
  [-74, -4],
  [-94, -4],
]);
export const SWAMP = { x: 108, z: 94, r: 40 };
export const FROG = { x: -114, z: -2, r: 22 };
export const POOL = { x: 0, z: -38, rx: 22, rz: 20 };
/** 늪 안의 작은 섬 [x, z, 반지름] */
export const ISLETS = [
  [110, 94, 9],
  [134, 78, 6.5],
  [126, 114, 5.5],
];
export const shore = (x) => 159 + noise2(x * 0.03, 4, 7) * 5 + Math.max(0, Math.abs(x) - 40) * 0.05;
/** 물가까지의 거리. 음수면 물속 */
export function waterD(x, z) {
  const wob = noise2(x * 0.09, z * 0.09, 3) * 1.4;
  let d = shore(x) - z;
  d = Math.min(d, away(x, z, EAST) - 7, away(x, z, WEST) - 6.5, away(x, z, OUT) - 8);
  d = Math.min(d, away(x, z, STREAM) - 3.6, Math.hypot(x - FROG.x, z - FROG.z) - FROG.r);
  d = Math.min(d, (Math.hypot((x - POOL.x) / POOL.rx, (z - POOL.z) / POOL.rz) - 1) * 19);
  const swamp = Math.hypot(x - SWAMP.x, z - SWAMP.z) - SWAMP.r;
  d = Math.min(d, swamp);
  if (swamp < 0) for (const [ix, iz, r] of ISLETS) d = Math.max(d, r - Math.hypot(x - ix, z - iz));
  return d + wob;
}

// ───────────────── 고원과 협곡 ─────────────────
const CLIFF = [
  [-200, -70],
  [-140, -60],
  [-110, -50],
  [-84, -56],
  [-52, -60],
  [-26, -51],
  [26, -51],
  [42, -46],
  [54, -30],
  [62, -6],
  [74, 8],
  [96, 12],
  [130, 6],
  [160, 14],
  [200, 12],
];
const CLIFF_PATH = pathOf(CLIFF);
function cliffZ(x) {
  let i = 0;
  while (i < CLIFF.length - 2 && CLIFF[i + 1][0] < x) i++;
  const [a, b] = [CLIFF[i], CLIFF[i + 1]];
  return lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0])));
}
/** 절벽 안쪽(고원)으로 들어온 거리. 음수면 아랫마을 */
export function cliffD(x, z) {
  const d = away(x, z, CLIFF_PATH);
  const n = noise2(x * 0.07, z * 0.07, 12) * 3.4 * smooth(22, 36, Math.abs(x));
  return (z < cliffZ(x) ? d : -d) + n;
}
const GORGE_IN = pathOf([
  [84, 26],
  [86, 8],
  [92, -8],
]);
const GORGE_UP = pathOf([
  [90, -45],
  [74, -58],
  [52, -69],
  [30, -73],
]);
const HALL = pathOf([
  [34, -73],
  [-6, -73],
]);
export const BOWL = { x: 101, z: -25, r: 26 };
/** 협곡: 들어오는 길목 + 둥근 분지 + 위쪽 골목 */
export function gorgeD(x, z) {
  const wob = noise2(x * 0.1, z * 0.1, 21) * 2;
  const bowl = Math.hypot(x - BOWL.x, (z - BOWL.z) * 1.05) - BOWL.r + wob;
  return Math.min(away(x, z, GORGE_IN) - 7, bowl, away(x, z, GORGE_UP) - 8.5);
}
export const wellD = (x, z) => Math.hypot(x - WELL.x, z - WELL.z) - WELL.r;
/** 지붕이 덮인 동굴 */
export function caveD(x, z) {
  const mouth = Math.max(Math.abs(x) - 12, z + 56, -66 - z);
  const neck = Math.max(Math.abs(x) - 8, z + 64, -92 - z);
  return Math.min(away(x, z, HALL) - 9, mouth, neck);
}
/** 턱 위로 올라간 거리(음수면 턱 아래) */
export const ledgeT = (x, z) => (x - LEDGE.x) * LEDGE.dx + (z - LEDGE.z) * LEDGE.dz;
function gorgeFloor(x, z) {
  if (z < -40 && ledgeT(x, z) > 0) return lerp(CAVE, 9.4, clamp((x - 30) / 40));
  const wild = fbm2(x * 0.08, z * 0.08, 31, 2) * 0.7;
  return lerp(2, 3.2, smooth(16, -4, z)) + wild;
}

// ───────────────── 평평한 놀이터 자리 [x, z, 반지름, 높이] ─────────────────
export const PADS = [
  [0, 56, 24, 4], // 하늘나무 광장
  [-34, 92, 13, 3], // 관람차
  [0, 140, 16, 1.7], // 나루
  [-112, 100, 24, 3.2], // 온실
  [-140, 128, 9, 8], // 꽃 언덕
  [-111, 70, 13, 3], // 숨바꼭질 풀밭
  [76, 116, 8, 2], // 늪가
  [148, 118, 10, 2.4], // 찻잔
  [-140, -26, 14, 3], // 개구리 임금님
  [-84, 26, 10, 2.6],
  [40, -30, 9, 2.4], // 폭포 동쪽
  [-40, -38, 13, 2.6], // 폭포 서쪽
  [-104, -120, 22, 20],
  [106, -112, 24, 20],
  [136, -146, 12, 21],
  [-136, -86, 11, 21],
  [0, -128, 16, 20],
];

const lowland = (x, z) => 2.4 + fbm2(x * 0.021, z * 0.021, 5, 3) * 6 + noise2(x * 0.11, z * 0.11, 8) * 0.35;
/** 폭포 위 연못 */
export const springD = (x, z) => Math.max(Math.abs(x) - 6.5, z + 54, -78 - z) + noise2(x * 0.3, z * 0.3, 4) * 0.6;
function highland(x, z) {
  let y = TOP + fbm2(x * 0.024, z * 0.024, 15, 3) * 4.5;
  y = lerp(TOP, y, smooth(26, 44, Math.abs(x)));
  y -= smooth(1.5, -2, springD(x, z)) * 1.7;
  return y;
}
/** 신전 터: 앞(z -135)에서 비탈길이 파고든 높은 바위 */
function mesaTop(x, z, y) {
  const in_ = Math.min(26 - Math.abs(x), -135 - z);
  if (in_ < -3) return y;
  return lerp(y, SUMMIT, Math.abs(x) < 7.5 ? clamp((-135 - z) / 16) : smooth(-1, 3, in_));
}
/** 파내기 전의 높이 (동굴 지붕도 이 높이를 쓴다) */
export function rough(x, z) {
  const w = waterD(x, z);
  let y = lowland(x, z);
  for (const [px, pz, r, h] of PADS) if (h < 15) y = lerp(h, y, smooth(r, r + 9, Math.hypot(x - px, z - pz)));
  y = lerp(-2.8, Math.max(y, 0.9), smooth(-5.5, 4.5, w));
  const up = smooth(0, 6, cliffD(x, z));
  if (up <= 0) return y;
  let hi = highland(x, z);
  for (const [px, pz, r, h] of PADS) if (h >= 15) hi = lerp(h, hi, smooth(r, r + 9, Math.hypot(x - px, z - pz)));
  return lerp(y, mesaTop(x, z, hi), up);
}
const rim = (x, z) => Math.max(Math.abs(x) - 156, -178 - z, z - 186);
export function height(x, z) {
  const up = smooth(0, 6, cliffD(x, z));
  let y = rough(x, z);
  const base = lowland(x, z);
  if (up > 0) {
    const dig = (floor, d, w) => {
      const f = lerp(Math.min(base, floor), floor, up);
      y = Math.min(y, lerp(f, y, smooth(0, w, d)));
    };
    dig(gorgeFloor(x, z), gorgeD(x, z), 5.5);
    dig(CAVE, caveD(x, z), 4);
    dig(CAVE, wellD(x, z), 4);
  } else if (gorgeD(x, z) < 6) y = lerp(2, y, smooth(0, 6, gorgeD(x, z)));
  const e = rim(x, z);
  if (e > 0) y += smooth(0, 24, e) * (15 + noise2(x * 0.06, z * 0.06, 9) * 6);
  return y;
}
/** 동굴 지붕을 덮을 칸인가 */
export const roofed = (x, z) => z <= -57 && z >= -84 && x <= 33 && x >= -21 && caveD(x, z) < 4.6 && wellD(x, z) > 2.5;

// ───────────────── 길 ─────────────────
export const ROADS = {
  main: curve([
    [0, 152],
    [2, 126],
    [8, 104],
    [2, 84],
  ]),
  ring: curve(
    Array.from({ length: 13 }, (_, i) => [Math.sin((i / 12) * 6.283) * 21, 56 + Math.cos((i / 12) * 6.283) * 21]),
  ),
  north: curve([
    [0, 34],
    [6, 14],
    [2, -6],
    [0, -12],
  ]),
  east: curve([
    [6, 18],
    [28, 20],
    [50, 22],
    [70, 26],
    [84, 22],
    [86, 10],
    [92, -6],
    [97, -24],
    [92, -44],
  ]),
  swamp: curve([
    [21, 58],
    [40, 60],
    [50, 70],
    [60, 82],
    [66, 92],
    [70, 108],
    [78, 118],
  ]),
  link: curve([
    [44, 61],
    [56, 63],
    [68, 65],
    [73, 48],
    [72, 30],
  ]),
  swampN: curve([
    [72, 28],
    [96, 34],
    [122, 42],
    [150, 62],
    [154, 92],
    [150, 116],
    [130, 142],
    [100, 142],
  ]),
  garden: curve([
    [-21, 58],
    [-40, 62],
    [-58, 64],
    [-78, 74],
    [-90, 90],
    [-97.5, 96.4],
    [-103, 98.4],
  ]),
  gardenN: curve([
    [-109, 109],
    [-108, 115],
    [-104, 122],
    [-126, 124],
    [-146, 104],
    [-138, 70],
    [-116, 50],
    [-92, 34],
    [-84, 22],
  ]),
  frogs: curve([
    [2, 14],
    [-26, 18],
    [-58, 18],
    [-78, 18],
    [-88, 14],
  ]),
  pond: curve([
    [-86, 20],
    [-100, 28],
    [-124, 26],
    [-142, 10],
    [-142, -12],
    [-130, -28],
    [-108, -32],
    [-90, -20],
  ]),
  bank: curve([
    [-90, -20],
    [-68, -30],
    [-52, -36],
    [-38, -34],
    [-24, -14],
    [-8, -10],
  ]),
  bankE: curve([
    [4, -10],
    [18, -10],
    [32, -14],
    [40, -28],
  ]),
  coast: curve([
    [-4, 142],
    [-30, 138],
    [-58, 134],
    [-84, 128],
    [-100, 118],
  ]),
};
export const HIGHROADS = [
  curve([
    [0, -122],
    [-20, -112],
    [-40, -104],
    [-62, -108],
    [-84, -118],
  ]),
  curve([
    [0, -122],
    [20, -112],
    [40, -106],
    [62, -108],
    [84, -114],
  ]),
  curve([
    [-24, -111],
    [-30, -100],
    [-30, -90],
  ]),
  curve([
    [-110, -100],
    [-124, -92],
    [-138, -86],
  ]),
  curve([
    [112, -132],
    [124, -142],
    [138, -148],
  ]),
];
const LOWROADS = Object.values(ROADS);
export const roadD = (x, z) => Math.min(...LOWROADS.map((p) => away(x, z, p))) - 2.7;
export const highRoadD = (x, z) =>
  Math.min(...HIGHROADS.map((p) => away(x, z, p) - 2.6), Math.max(Math.abs(x) - 5, z + 120, -178 - z));
/** 동굴 천장의 높이(지붕 바위의 아랫면) */
export const ceiling = (x, z) => rough(x, z) - 3.4 - noise2(x * 0.35, z * 0.35, 3) * 0.9;
