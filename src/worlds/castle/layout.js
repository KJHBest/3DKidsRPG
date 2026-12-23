// 성곽 왕국의 땅 모양과 길. 숫자의 뜻은 plan.md 의 배치도와 같다.
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';

const { smooth, clamp, lerp, fbm2, noise2 } = LP;

export const WATER = 0;
export const LOW = 3; // 장터가 있는 아래층
export const MID = 10; // 성 안마당
export const HIGH = 18; // 큰 성 뒤 위층
export const STAGE = { x: 0, z: -152, y: 26, r: 27 };
export const HUB = { x: 0, z: 104 };
export const MAZE = { x: -106, z: 112, half: 38, y: 4 };
export const DRILL = { x: 108, z: 116, y: 4.4 };
export const LAKE = { x: 98, z: 22, r: 34 };
export const YARD = { x: 0, z: -52 };
export const TOWER = { x: -128, z: -66 };
export const BALL = { x: 106, z: -54, y: 11.4, r: 27 };
export const HILL = { x: 106, z: -150, y: 29 };
export const RAMP = { x: -100, z: -150, y: 20 };
/** 성문 도개교(남쪽 끝 z, 북쪽 끝 z) */
export const GATE = { z: -10, bridge: 14, w: 9 };

/** 남쪽 물가 선. 동쪽에서 호수로 넓어진다 */
export const bank = (x) => 21 + Math.sin(x * 0.045) * 2.4 + 34 * Math.exp(-(((x - LAKE.x) / 38) ** 2));

/** 아래층 큰길 */
export const ROADS = {
  main: [
    [0, 170],
    [0, 130],
  ],
  south: [
    [0, 80],
    [0, 18],
  ],
  west: [
    [-22, 106],
    [-44, 104],
    [-66, 106],
  ],
  east: [
    [22, 106],
    [44, 108],
    [72, 110],
  ],
  stable: [
    [-8, 60],
    [-30, 64],
    [-56, 58],
    [-76, 50],
  ],
  lake: [
    [6, 62],
    [30, 68],
    [52, 76],
    [84, 78],
    [94, 72],
    [98, 60],
  ],
  yardW: [
    [-26, -52],
    [-48, -48],
    [-70, -52],
    [-92, -50],
  ],
  library: [
    [-92, -50],
    [-101, -60],
    [-105, -72],
  ],
  tower: [
    [-92, -50],
    [-106, -52],
    [-118, -58],
  ],
  yardE: [
    [26, -52],
    [50, -56],
    [74, -52],
  ],
  highW: [
    [-6, -118],
    [-32, -124],
    [-58, -136],
    [-78, -146],
  ],
  highE: [
    [6, -118],
    [32, -124],
    [58, -132],
    [76, -142],
    [92, -146],
  ],
};
/** 조랑말 경주로(타원) 중심선까지의 거리 */
export const OVAL = { x: -110, z: 46, a: 34, b: 15 };
export function ovalDist(x, z) {
  const dx = (x - OVAL.x) / OVAL.a;
  const dz = (z - OVAL.z) / OVAL.b;
  const r = Math.hypot(dx, dz) || 1e-3;
  return (Math.abs(r - 1) * Math.hypot(x - OVAL.x, z - OVAL.z)) / r;
}

/** 별빛 미끄럼틀이 지나는 자리(불꽃놀이 언덕에서 북쪽 풀밭까지). y가 null이면 땅에서 자동 */
export const STARSLIDE = [
  [HILL.x - 5.6, HILL.y + 0.5, HILL.z + 1],
  [HILL.x - 14, HILL.y - 0.4, HILL.z + 3],
  [HILL.x - 27, 26, HILL.z + 10],
  [HILL.x - 34, 24.6, HILL.z + 22],
  [HILL.x - 24, 23, HILL.z + 33],
  [HILL.x - 6, 21.6, HILL.z + 36],
  [HILL.x + 14, null, HILL.z + 37],
  [HILL.x + 19, null, HILL.z + 37],
];
/** 해자 물미끄럼틀이 내려앉는 자리 */
export const MOATSLIDE_END = [
  [27, 6],
  [30, 36],
  [30, 49],
];
/** 호박 마차 길: 장터역 → 마구간 → 장미 미로 문 앞 → 장터 분수 → 해자 다리 앞 → 다시 장터역 */
export const COACH = [
  [-46, 75],
  [-58, 70.5],
  [-65, 66],
  [-63, 80],
  [-60, 91],
  [-57, 100],
  [-46, 105],
  [-30, 101],
  [-14, 97],
  [0, 90.5],
  [5, 82],
  [4, 68],
  [1, 55],
  [-9, 53.5],
  [-20, 58.5],
  [-33, 66],
];
const COACH_LOOP = [...COACH, COACH[0]];
const SLIDE_XZ = [...STARSLIDE.map(([x, , z]) => [x, z]), [HILL.x + 32, HILL.z + 37]];
/** 미끄럼틀 선까지의 거리. 나무와 바위가 타는 길과 카메라를 가리지 않게 떼어 놓을 때 */
export const slideDist = (x, z) => Math.min(LP.distToPath(x, z, SLIDE_XZ).d, LP.distToPath(x, z, MOATSLIDE_END).d);
export const coachDist = (x, z) => LP.distToPath(x, z, COACH_LOOP).d;

const disc = (x, z, c, r0, r1) => smooth(r1, r0, Math.hypot(x - c.x, z - c.z));
const boxed = (x, z, c, half, soft) => smooth(half + soft, half, Math.max(Math.abs(x - c.x), Math.abs(z - c.z)));

/** 아래층: 장터·미로·훈련장·마구간·호수 */
function low(x, z) {
  let h = LOW + 1.4 + fbm2(x * 0.022, z * 0.022, 4) * 6;
  h = Math.max(h, 2);
  h += disc(x, z, { x: 0, z: 158 }, 8, 30) * 4.5; // 시작 전망 언덕
  h = lerp(h, LOW, disc(x, z, HUB, 40, 54));
  h = lerp(h, MAZE.y, boxed(x, z, MAZE, MAZE.half, 10));
  h = lerp(h, DRILL.y, boxed(x, z, DRILL, 32, 12));
  h = lerp(h, LOW, disc(x, z, { x: 66, z: 64 }, 18, 28)); // 대관람차 자리
  h = lerp(h, LOW + 0.6, smooth(12, 4, ovalDist(x, z)));
  h = lerp(h, LOW, smooth(16, 8, Math.abs(x)) * smooth(66, 56, z));
  h = lerp(h, LOW, smooth(12, 5, LP.distToPath(x, z, ROADS.stable).d) * 0.8);
  h = lerp(h, LOW, smooth(9, 3, Math.max(Math.abs(x + 30) - 16, Math.abs(z - 48) - 4))); // 용 롤러코스터 승강장
  const edge = Math.max(Math.abs(x) - 158, z - 171);
  h += smooth(0, 20, edge) * (13 + noise2(x * 0.06, z * 0.06, 8) * 5);
  const wet = z - bank(x);
  return lerp(-4.5, h, smooth(-10, 5, wet));
}

/** 가운데층: 안마당과 두 날개 */
function mid(x, z) {
  let h = MID;
  h += smooth(60, 84, -x) * (fbm2(x * 0.045, z * 0.045, 7) * 5 + 1.4);
  h = lerp(h, MID + 1, disc(x, z, { x: TOWER.x + 4, z: TOWER.z + 4 }, 14, 24));
  h = lerp(h, MID + 0.4, disc(x, z, { x: -92, z: -40 }, 14, 22));
  h = lerp(h, MID, disc(x, z, { x: -105, z: -80 }, 14, 21)); // 도서관
  h = lerp(h, MID, disc(x, z, { x: -82, z: -73 }, 6, 12)); // 그림 액자
  h = lerp(h, BALL.y, disc(x, z, BALL, BALL.r + 2, BALL.r + 9));
  h += smooth(156, 172, Math.abs(x)) * 14;
  // 성문 안쪽 오르막
  if (Math.abs(x) < 7.6 && z > -34) h = lerp(LOW, MID, clamp((-z - 13) / 19));
  return h;
}

/** 위층: 대포 성벽, 불꽃놀이 언덕, 달빛 무대 */
function high(x, z) {
  let h = HIGH + (fbm2(x * 0.035, z * 0.035, 12) + 0.25) * 4 * smooth(18, 40, Math.abs(x));
  h = lerp(h, HILL.y, disc(x, z, HILL, 9, 38));
  h = lerp(h, RAMP.y, boxed(x, z, RAMP, 24, 12));
  h += smooth(156, 172, Math.abs(x)) * 12;
  const stage = Math.min(
    Math.hypot(x - STAGE.x, z - STAGE.z) - STAGE.r + 3,
    Math.max(Math.abs(x) - 12, Math.abs(z + 178) - 12),
  );
  h = lerp(h, STAGE.y, smooth(2.2, 0, stage));
  return lerp(h, -40, smooth(-196, -207, z));
}

/** 놀이판을 놓느라 고르게 다진 자리 [x, z, 반지름, 높이] */
const LEVELED = [
  [34, 147, 9, 3.4],
  [-86, 46, 4, 2.7],
  [-96, -20, 9, 10],
  [136, -122, 7, 20.8],
  [140, -140, 4, 20.4],
];
/** 땅 높이. 가장자리 밖은 구멍(null) */
export function height(x, z) {
  let h = rough(x, z);
  if (h === null) return h;
  for (const [px, pz, r, y] of LEVELED) {
    const d = Math.hypot(x - px, z - pz);
    if (d < r + 6) h = lerp(h, y, smooth(r + 6, r, d));
  }
  return h;
}
function rough(x, z) {
  if (z < -207) return null;
  const m = mid(x, z);
  if (z > -34 && Math.abs(x) < 7.6) return z > GATE.z ? low(x, z) : m;
  const wob = smooth(60, 80, Math.abs(x)) * noise2(x * 0.08, 3.1, 2) * 5;
  // 성벽이 서 있는 가운데는 벼랑을 벽 뒤로 물려 벽돌을 뚫지 않게 한다
  const back = smooth(74, 62, Math.abs(x)) * 5.5;
  if (z > -40) return lerp(low(x, z), m, smooth(-6 - wob * 0.6 - back, -10.5 - wob * 0.6 - back * 0.8, z));
  if (Math.abs(x) < 7.6 && z > -116) return lerp(MID, HIGH, clamp((-z - 91) / 22));
  return lerp(m, high(x, z), smooth(-99 + wob, -106 + wob, z));
}

const near = (x, z, name) => LP.distToPath(x, z, ROADS[name]).d;
const PAVED = [
  [BALL.x, BALL.z, BALL.r],
  [-105, -79, 10],
  [66, 64, 14],
  [-100, -158, 17],
  [HILL.x, HILL.z, 8],
  [-30, 48, 12],
  [-122, 44, 9],
];
/** 바닥을 깐 자리(풀이 뚫고 나오면 안 되는 곳) */
export const paved = (x, z) => PAVED.some(([px, pz, r]) => Math.hypot(x - px, z - pz) < r);
/** 길에서 떨어진 거리(소품과 나무를 길에서 떼어 놓을 때) */
export const roadDist = (x, z) => Math.min(...Object.keys(ROADS).map((k) => near(x, z, k)));

const DARK = { cliff: 0x5a5796, cliffLt: 0x6b67a8 };
const tones = (list) => (x, y, z, slope, r) => (slope > 0.4 ? (r < 0.5 ? DARK.cliff : DARK.cliffLt) : list[r < 0.3 ? 0 : r < 0.8 ? 1 : 2]);
const hillTone = tones([0x5f78cc, 0x6d88d8, 0x82a0e6]); // 별꽃 언덕
const mossTone = tones([0x7a63cc, 0x8a72da, 0x9d86ea]); // 마법 이끼
const roseTone = tones([0xa35f9c, 0xb16ca8, 0xc07db4]); // 장밋빛 잔디
/** 구역마다 다른 풀빛 */
export function ground(x, y, z, slope, r) {
  if (slope > 0.4) return r < 0.5 ? DARK.cliff : DARK.cliffLt;
  if (y < -0.4) return 0x6f7fb8;
  if (y < 0.9 && z > -8) return r < 0.5 ? 0xc9bde0 : 0xbdb0d8; // 물가 모래
  const pick = (a, b, c) => (r < 0.3 ? a : r < 0.8 ? b : c);
  if (z < -102) {
    if (x > 50) return hillTone(x, y, z, slope, r);
    if (x < -50) return pick(0x7d86ba, 0x8c95c6, 0x9ba4d2); // 대포 성벽
    return pick(0x6a63ae, 0x776fbc, 0x857ec8);
  }
  if (z < -8) {
    if (x < -58) return mossTone(x, y, z, slope, r);
    if (x > 62) return roseTone(x, y, z, slope, r);
    return pick(0x4d8f96, 0x59a0a2, 0x68b0ac);
  }
  if (x < -60 && z > 70) return pick(0x2f8a72, 0x3a9a7c, 0x4cac86);
  if (x < -52) return pick(0x4f9f8c, 0x5cb094, 0x72c29a);
  if (x > 64 && z > 78) return pick(0x7a8f7e, 0x88a084, 0x98b08c);
  return pick(0x3f8f86, 0x4a9e90, 0x5caf98);
}

const road = (name, w, color, edge) => ({ pts: ROADS[name], w, color, edge, edgeW: 1, wob: 0.8 });
const STONE = 0xcfc4e8;
const RIM = 0x9d92c8;
/** 두 날개의 풀밭. 안마당과 맞닿는 곳에 크림색 돌 테두리를 둘러 경계를 매끈하게 */
const wing = (z) => 57 + Math.sin(z * 0.11) * 1.6;
const west = (x, z, k = 0) => Math.max(x + wing(z) - k, z + 5, -103 - z);
const east = (x, z, k = 0) => Math.max(wing(z) + 3 - x - k, z + 5, -103 - z);
const wings = [
  { d: (x, z) => west(x, z, 1.5), color: 0xe9dcc8, slope: 0.35 },
  { d: (x, z) => east(x, z, 1.5), color: 0xe9dcc8, slope: 0.35 },
  { d: (x, z) => west(x, z), color: mossTone },
  { d: (x, z) => east(x, z), color: roseTone },
];
/** 가장자리가 구불구불한 얼룩 */
const blot = (x0, z0, r, k = 0) => (x, z) => {
  const a = Math.atan2(z - z0, x - x0);
  return Math.hypot(x - x0, z - z0) - r * (1 + 0.2 * Math.sin(a * 3 + k) + 0.1 * Math.sin(a * 5 + k * 2));
};
/** 마법 숲 바닥: 청록과 분홍 이끼 웅덩이 */
export const MOSS = [
  [-130, -46, 13, 1, 0x4fc4c0, 0x7fe0d4],
  [-127, -46, 7, 2, 0x86e0d0],
  [-146, -56, 9, 3, 0xd888d8, 0xeaa8e4],
  [-128, -88, 12, 0, 0xd888d8, 0xeaa8e4],
  [-126, -88, 6.4, 1.6, 0xf0b0e4],
  [-88, -26, 9, 2.4, 0x4fc4c0, 0x7fe0d4],
  [-76, -90, 9, 4, 0x4fc4c0, 0x7fe0d4],
];
const moss = MOSS.map(([x, z, r, k, color, edge]) => ({ d: blot(x, z, r, k), color, ...(edge && { edge, edgeW: 1 }) }));
/** 버섯 길: 탑에서 남쪽 웅덩이와 북쪽 웅덩이로 */
export const TRAILS = [
  [
    [-118, -58],
    [-124, -53],
    [-131, -47],
    [-141, -44],
  ],
  [
    [-113, -74],
    [-119, -81],
    [-127, -87],
    [-137, -89],
  ],
];
const trails = TRAILS.map((pts) => ({ pts, w: 3.6, color: 0xe6d6fa, edge: 0xb49cec, edgeW: 0.9, slope: 0.7 }));
/** 언덕 비탈을 감아 도는 은하수 꽃띠: 언덕 꼭대기에서의 거리 [반지름, 반너비, 색] */
export const GALAXY = [
  [15.5, 2, 0x9fd0ff],
  [24, 2.4, 0xb4dcff],
  [33.5, 2.8, 0x8fc4fa],
];
export const galaxyR = (r, a) => r + Math.sin(a * 2 + r) * 1.8;
const galaxy = GALAXY.map(([r, w, color]) => ({
  d: (x, z) => {
    const a = Math.atan2(z - HILL.z, x - HILL.x);
    return Math.max(Math.abs(Math.hypot(x - HILL.x, z - HILL.z) - galaxyR(r, a)) - w, z + 104);
  },
  color: tones([color, new THREE.Color(color).offsetHSL(0, 0, 0.03).getHex(), new THREE.Color(color).offsetHSL(0, 0, 0.06).getHex()]),
  slope: 0.75,
}));
/** 길과 광장 칠하기 */
export const PAINT = [
  ...wings,
  ...moss,
  ...trails,
  ...galaxy,
  ...['main', 'south', 'west', 'east', 'stable', 'lake'].map((n) =>
    road(n, n === 'main' || n === 'south' ? 9 : 7, STONE, RIM),
  ),
  { x: HUB.x, z: HUB.z, r: 27, color: 0xd9cdf0, edge: RIM, edgeW: 1.6 },
  { x: HUB.x, z: HUB.z, r: 13, color: 0xf0dfe8, edge: 0xb79ad0, edgeW: 1 },
  { x: 0, z: 36, r: 12, color: STONE, edge: RIM },
  { d: (x, z) => ovalDist(x, z) - 4.6, color: 0xd8b48c, edge: 0xb48c78, edgeW: 1 },
  {
    d: (x, z) => Math.max(Math.abs(x - MAZE.x), Math.abs(z - MAZE.z)) - MAZE.half + 1,
    color: 0xa9d0b4,
    edge: 0x2f7d6c,
  },
  { d: (x, z) => Math.max(Math.abs(x - DRILL.x), Math.abs(z - DRILL.z)) - 31, color: 0xdcbb92, edge: 0xa98a80, wob: 2 },
  { x: 108, z: 130, r: 13, color: 0xf0d8b0, edge: 0xc8487e, edgeW: 0.8 },
  { x: 106, z: 108, r: 6, color: 0xf0d8b0, edge: 0x6f7fd0, edgeW: 0.8 },
  { x: 66, z: 64, r: 16, color: STONE, edge: RIM },
  { d: (x, z) => Math.max(Math.abs(x) - 34, Math.abs(z + 56) - 27), color: 0xb9b0dc, edge: 0x7d76b4 },
  { x: YARD.x, z: YARD.z, r: 15, color: 0xded2f0, edge: 0x9a8ccc },
  { d: (x, z) => Math.max(Math.abs(x) - 7, Math.abs(z + 60) - 58), color: 0xd6cbee, edge: 0x9a8ccc, slope: 0.6 },
  road('yardW', 7, 0xc7b8f0, 0x8a78cc),
  road('library', 6, 0xc7b8f0, 0x8a78cc),
  road('tower', 6, 0xc7b8f0, 0x8a78cc),
  { x: TOWER.x, z: TOWER.z, r: 11, color: 0xb8a6ec, edge: 0x8a78cc, edgeW: 1 },
  road('yardE', 7, 0xe6c6e4, 0xb48cc4),
  { x: BALL.x, z: BALL.z, r: BALL.r, color: 0xf0dcec, edge: 0xc9a0cc, edgeW: 1.6 },
  road('highW', 7, 0xb9bce0, 0x8288ba),
  road('highE', 7, 0xb4c0ec, 0x7c8cca),
  { d: (x, z) => Math.max(Math.abs(x + 100) - 23.5, Math.abs(z + 152) - 20.5), color: 0xc3c8ea, edge: 0x7f86b6 },
  { x: HILL.x, z: HILL.z, r: 8.5, color: 0xc6d0f4, edge: 0x8a9ada },
  { x: STAGE.x, z: STAGE.z, r: STAGE.r - 0.5, color: 0x8f86c8, edge: 0x6d66ac, edgeW: 0.8 },
  { d: (x, z) => Math.max(Math.abs(x) - 6, Math.abs(z + 183) - 8), color: 0xb7a9e6, edge: 0xf2c14e, edgeW: 0.5 },
];
