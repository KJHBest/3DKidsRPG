// 초원마을의 땅 모양. 구역 자리, 길, 물길, 산줄기와 높이 함수. 좌표는 plan.md 참고
import * as LP from '../../gfx/lowpoly.js';

const { smooth, lerp, fbm2, noise2 } = LP;

/** 평평하게 다지는 자리: r 안은 높이 h, 그 밖 e 만큼에서 둘레 땅으로 이어진다 */
export const PADS = [
  { id: 'start', x: 0, z: 150, r: 13, h: 16.5, e: 40 },
  { id: 'picnic', x: 56, z: 138, r: 17, h: 12, e: 24 },
  { id: 'wind', x: -78, z: 146, r: 15, h: 23, e: 48 },
  { id: 'village', x: 0, z: 58, r: 35, h: 4, e: 22 },
  { id: 'flowers', x: -92, z: 74, r: 25, h: 3.4, e: 34 },
  { id: 'beehill', x: -106, z: 8, r: 8, h: 22, e: 39 },
  { id: 'farm', x: 92, z: 92, r: 34, h: 3.4, e: 18 },
  { id: 'race', x: 108, z: 26, r: 34, h: 3, e: 12 },
  { id: 'knoll', x: 108, z: 26, r: 5, h: 9.5, e: 11 },
  { id: 'forest', x: 0, z: -84, r: 24, h: 7, e: 14 },
  { id: 'ruins', x: -90, z: -98, r: 26, h: 11, e: 18 },
  { id: 'glow', x: 92, z: -98, r: 26, h: 5.5, e: 16 },
  // 기구와 놀이 마당 밑을 고르게
  { id: 'seesaw', x: -118, z: -26, r: 5.5, h: 7.4, e: 6 },
  { id: 'swingride', x: -64, z: 106, r: 11, h: 6, e: 9 },
  { id: 'catch', x: 128, z: 118, r: 11, h: 4, e: 9 },
  { id: 'teacups', x: -26, z: -97, r: 10, h: 7, e: 5 },
  { id: 'hide', x: 32, z: -96, r: 11, h: 7, e: 5 },
  { id: 'vault', x: -90, z: -122, r: 8, h: 11, e: 6 },
  { id: 'tree', x: 0, z: -246, r: 20, h: 30, e: 14 },
];
export const at = (id) => PADS.find((p) => p.id === id);

/** 산줄기: z 근처를 가로지르고 x=gap 에만 길목이 있다 */
export const RIDGES = [
  { z: -48, gap: 0, half: 6, h: 15, seed: 3 },
  { z: -148, gap: 24, half: 6, h: 13, seed: 8 },
];
export const ridgeZ = (r, x) => r.z + noise2(x * 0.035, r.seed, 7) * 5 * smooth(8, 30, Math.abs(x - r.gap));

/** 방울 연못과 서쪽으로 흐르는 개울 */
export const STREAM_Y = 1.3;
export const STREAM = [
  [60, -34],
  [57, -28],
  [46, -14],
  [22, -15],
  [0, -14],
  [-22, -17],
  [-44, -11],
  [-62, -18],
];
const POOLS = [
  { x: 46, z: -14, r: 21 },
  { x: -60, z: -17, r: 9 },
  { x: 60, z: -32, r: 5 },
];
/** 폭포 뒤에 숨은 굴 */
export const CAVE = { x: 60, z: -42.5, w: 8, d: 4, y: 2.7 };
/** 거울 연못 */
export const LAKE = { x: 0, z: -196, rx: 74, rz: 17, y: 16.5 };

const ROUTES = {
  main: [
    [0, 156],
    [0, 128],
    [-5, 108],
    [0, 90],
    [0, 58],
    [0, 34],
    [2, 12],
    [0, -2],
    [0, -26],
    [0, -48],
    [0, -64],
    [2, -80],
  ],
  west: [
    [0, 62],
    [-34, 66],
    [-62, 76],
    [-92, 78],
    [-124, 64],
    [-141, 40],
    [-146, 6],
    [-134, -26],
    [-108, -34],
    [-84, -29],
    [-74, -8],
    [-56, -1],
    [-28, 4],
    [2, 12],
  ],
  wind: [
    [-2, 124],
    [-26, 122],
    [-46, 128],
    [-78, 146],
    [-108, 134],
    [-118, 112],
    [-104, 92],
    [-92, 78],
  ],
  east: [
    [0, 60],
    [34, 64],
    [62, 84],
    [92, 92],
    [134, 70],
    [146, 26],
    [120, -8],
    [82, 6],
    [70, 18],
    [44, 14],
    [2, 12],
  ],
  picnic: [
    [2, 134],
    [28, 138],
    [56, 138],
    [78, 123],
    [91, 113],
    [94, 101],
    [92, 92],
  ],
  forestWest: [
    [2, -80],
    [-36, -80],
    [-62, -92],
    [-90, -98],
    [-75, -107],
    [-72, -122],
    [-56, -127],
    [-24, -128],
    [10, -130],
  ],
  forestEast: [
    [2, -80],
    [40, -82],
    [66, -92],
    [92, -98],
    [94, -124],
    [60, -127],
    [22, -132],
  ],
  pass: [
    [0, -124],
    [10, -130],
    [22, -132],
    [24, -148],
    [22, -157],
  ],
  shore: [
    [-70, -181],
    [-62, -176],
    [-40, -172],
    [0, -171],
    [22, -168],
    [48, -172],
    [68, -176],
  ],
  tree: [
    [0, -216],
    [7, -226],
    [0, -238],
    [0, -248],
  ],
};
/** 부드럽게 휜 길. 이름 → 점 목록 */
export const PATHS = Object.fromEntries(Object.entries(ROUTES).map(([k, pts]) => [k, LP.curve(pts, 7)]));
const NARROW = new Set(['wind', 'picnic', 'forestWest', 'forestEast', 'shore']);
export const pathWidth = (id) => (NARROW.has(id) ? 4.2 : 5.4);

const boxes = Object.entries(PATHS).map(([id, pts]) => {
  const xs = pts.map((p) => p[0]);
  const zs = pts.map((p) => p[1]);
  return { id, pts, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
});
/** 가장 가까운 길 한가운데까지의 거리(멀면 99) */
export function pathDist(x, z, far = 14) {
  let d = 99;
  for (const b of boxes) {
    if (x < b.x0 - far || x > b.x1 + far || z < b.z0 - far || z > b.z1 + far) continue;
    d = Math.min(d, LP.distToPath(x, z, b.pts).d);
  }
  return d;
}

/** 길 칠하기용 거리표: 남쪽 길과 북쪽 길을 따로 합친다. half: 길마다 반폭 */
export const pathField = (half) => (south) => (x, z) => {
  let d = 9;
  for (const b of boxes) {
    if (b.pts[0][1] > -60 !== south) continue;
    if (x < b.x0 - 9 || x > b.x1 + 9 || z < b.z0 - 9 || z > b.z1 + 9) continue;
    d = Math.min(d, LP.distToPath(x, z, b.pts).d - half[b.id]);
  }
  return d;
};

/** 놀이터 가장자리의 반폭. 북쪽으로 갈수록 좁아진다 */
const EDGE = [
  [200, 96],
  [168, 128],
  [140, 148],
  [100, 152],
  [-40, 152],
  [-100, 134],
  [-140, 128],
  [-170, 92],
  [-205, 86],
  [-222, 56],
  [-260, 44],
  [-300, 40],
];
export function halfWidth(z) {
  for (let i = 0; i < EDGE.length - 1; i++) {
    const [a, wa] = EDGE[i];
    const [b, wb] = EDGE[i + 1];
    if (z <= a && z >= b) return lerp(wa, wb, (a - z) / (a - b));
  }
  return z > 0 ? EDGE[0][1] : EDGE[EDGE.length - 1][1];
}
export const Z_NEAR = 170;
export const Z_FAR = -272;
/** 놀이터 밖으로 나간 거리(안쪽이면 음수) */
export function outside(x, z) {
  return Math.max(Math.abs(x) - halfWidth(z) - noise2(z * 0.03, x > 0 ? 3 : 8, 4) * 5, z - Z_NEAR, Z_FAR - z);
}

/** 벼랑 한 턱. 격자 한 칸(3m)에 꺾여 걸어 오를 수 없다 */
const step = (z, at_) => (z < at_ ? 1 : 0);
export const CLIFFS = {
  forest: -112, // 숲 윗길
  sprout: -165,
  tree: -213,
};
const cliffZ = (z0, x, seed) => z0 + Math.round(noise2(x * 0.06, seed, 2) * 1.6) * 3 - 1.5;
function base(x, z) {
  let y = lerp(4, 7, smooth(-36, -62, z));
  // 숲 윗길: 가운데는 벼랑, 양옆은 비탈
  const ramp = smooth(48, 64, Math.abs(x));
  y += lerp(step(z, cliffZ(CLIFFS.forest, x, 1)) * 5.8, smooth(-104, -132, z) * 5.8, ramp);
  y -= 2.3 * smooth(-146, -152, z);
  y += step(z, cliffZ(CLIFFS.sprout, 0, 5)) * 7;
  y += step(z, CLIFFS.tree - 1.5) * 7;
  return y;
}
/** 물이 고인 곳(둑 안쪽 1 → 밖 0) */
export function streamCut(x, z) {
  if (x < -76 || x > 76 || z < -46 || z > 12) return 0;
  let d = LP.distToPath(x, z, STREAM).d - 5.6 + noise2(x * 0.1, z * 0.1, 6) * 1.2;
  for (const p of POOLS) d = Math.min(d, Math.hypot(x - p.x, z - p.z) - p.r + noise2(x * 0.12, z * 0.12, 2) * 2);
  return smooth(3, -3.5, d);
}
export function lakeCut(x, z) {
  const d = Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz);
  return smooth(1.03, 0.8, d + noise2(x * 0.08, z * 0.08, 3) * 0.06);
}

export function height(x, z) {
  let y = base(x, z);
  // 잔잔한 언덕
  const calm = smooth(3, 12, pathDist(x, z));
  y += fbm2(x * 0.022, z * 0.022, 4, 2) * 5 * smooth(-150, -120, z) + fbm2(x * 0.08, z * 0.08, 9, 2) * 0.8 * calm;
  for (const p of PADS) {
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < p.r + p.e) y = lerp(y, p.h, smooth(p.r + p.e, p.r, d));
  }
  // 산줄기
  for (const r of RIDGES) {
    const dz = Math.abs(z - ridgeZ(r, x));
    if (dz > 15) continue;
    const gap = smooth(r.half, r.half + 4, Math.abs(x - r.gap));
    const top = r.h + noise2(x * 0.07, r.seed, 11) * 3.5;
    y += top * gap * (smooth(12, 6, dz) * 0.62 + smooth(6.5, 1.5, dz) * 0.38);
  }
  const cut = streamCut(x, z);
  if (cut) y = lerp(y, STREAM_Y - 2.6, cut);
  if (z < -168 && z > -216) y = lerp(y, LAKE.y - 3.4, lakeCut(x, z) * step(-z, 211.4 + 1.2));
  // 폭포 뒤 비밀 굴
  const cave = Math.max(Math.abs(x - CAVE.x) / CAVE.w, Math.abs(z - CAVE.z) / CAVE.d);
  if (cave < 1.35) y = lerp(y, CAVE.y, smooth(1.35, 1, cave));
  // 가장자리 산비탈
  const out = outside(x, z);
  if (out > 0) {
    const bump = fbm2(x * 0.03, z * 0.03, 12, 3);
    y += smooth(0, 11, out) * (8 + bump * 5) + smooth(9, 46, out) * (15 + bump * 16);
  }
  return y;
}

/** 바람개비 언덕길의 바람 기둥 [x, z]. 둥실 떠오를 때 카메라가 뒤에서 따라오므로 둘레에 나무를 심지 않는다 */
export const WIND_LIFTS = [
  [-149, 33],
  [-151.5, 18],
  [-150, 3],
];
