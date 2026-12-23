// 황금 사막의 땅 설계도: 구역 자리, 길, 높이, 색. 좌표의 뜻은 plan.md 를 볼 것
import * as THREE from 'three';
import { clamp, curve, distToPath, fbm2, lerp, noise2, smooth } from '../../gfx/lowpoly.js';

// ───────────────────────── 구역 ─────────────────────────
/** 이름 있는 구역. tint: 그 언저리 모래 색 */
export const ZONES = {
  hill: { name: '고래뼈 언덕', x: 0, z: 130, r: 32, y: 13, icon: 'flag', tint: 0xfbd28e },
  market: { name: '오아시스 시장', x: 0, z: 36, r: 52, y: 2, icon: 'ride', tint: 0xf2c37c },
  camp: { name: '별빛 야영지', x: -106, z: 110, r: 46, y: 4, icon: 'npc', tint: 0xb78ac4 },
  bones: { name: '화석 골짜기', x: -118, z: 14, r: 42, y: -3, icon: 'game', tint: 0xf3ece0 },
  canyon: { name: '붉은 협곡', x: -118, z: -106, r: 62, y: 3, icon: 'ride', tint: 0xe27f56 },
  harbor: { name: '모래 바다 항구', x: 108, z: 108, r: 54, y: 0.6, icon: 'car', tint: 0xffe6b4 },
  cactus: { name: '선인장 꽃동산', x: 118, z: 8, r: 42, y: 5, icon: 'game', tint: 0xbcc66e },
  dunes: { name: '하얀 모래 언덕', x: 114, z: -114, r: 60, y: 8, icon: 'ride', tint: 0xfff4e6 },
  temple: { name: '스핑크스 물길 사원', x: 0, z: -66, r: 38, y: 3, icon: 'game', tint: 0xe8cf94 },
  pyramid: { name: '태양 피라미드', x: 0, z: -140, r: 56, y: 12, icon: 'goal', tint: 0xf6d6a0 },
};

/** 오아시스 호수: 가운데 섬을 다리 두 개가 잇는다 */
export const LAKE = { x: 0, z: 22, rx: 33, rz: 16, y: 1.15, isle: 8.5 };
/** 담으로 둘러싸인 사원과 피라미드 터. 안쪽 |x| < half */
export const TEMPLE = { half: 45, front: -46, pool0: -76, pool1: -91, back: -214, court: 3.5, plaza: 12, water: 2.9 };
/** 모래 바다: 겹친 타원 둘 [x, z, 가로 반지름, 세로 반지름] */
export const SEA = [
  [146, 118, 31, 35],
  [112, 148, 34, 21],
];
/** 야영지 모닥불. 둘레 모래가 불빛에 물든다 */
export const FIRE = { x: -106, z: 110 };
/** 길처럼 밝게 다져진 둥근 마당 [x, z, 반지름] */
export const PLAZAS = [
  [0, 58, 19],
  [0, 134, 11],
  [0, -22, 15],
  [104, 100, 12],
  [0, 22, 6.6],
  [-117, -151, 8.5],
];
/** 하얀 사구 세 봉우리 [x, z, 높이, 퍼진 반지름] */
export const DUNES = [
  [128, -130, 25, 58],
  [88, -152, 12, 34],
  [98, -84, 8, 28],
];
/** 북쪽 두 귀퉁이의 큰 모래 미끄럼: 봉우리에서 둘레길까지 [x, z, 높이] */
export const CHUTES = [-1, 1].map((s) => [[s * 152, -224, 19], [s * 141, -212, 13.5], [s * 128, -205, 8], [s * 113, -203, 3.6]]); // prettier-ignore
/** 걸어 다닐 수 있는 땅의 끝 */
export const BOUND = { x: 172, z0: -246, z1: 168 };

// ───────────────────────── 길 ─────────────────────────
const road = (w, pts) => ({ w, pts: curve(pts, 6) });
export const ROADS = {
  main: road(8, [
    [0, 150],
    [1, 122],
    [-5, 98],
    [0, 74],
    [0, 40],
    [0, 4],
    [0, -20],
    [0, -47],
  ]),
  camp: road(6, [
    [-13, 58],
    [-28, 59],
    [-54, 66],
    [-80, 92],
    [-104, 104],
  ]),
  campBones: road(6, [
    [-116, 92],
    [-134, 66],
    [-128, 40],
    [-118, 18],
  ]),
  bones: road(6, [
    [-13, 50],
    [-27, 41],
    [-56, 24],
    [-84, 22],
    [-116, 14],
  ]),
  canyon: road(7, [
    [-120, 6],
    [-128, -22],
    [-116, -48],
    [-117, -80],
    [-114, -112],
    [-115, -130],
    [-117, -146],
  ]),
  gateCanyon: road(6, [
    [0, -5],
    [-14, -6],
    [-27, -11],
    [-42, -20],
    [-72, -34],
    [-98, -52],
    [-116, -64],
  ]),
  harbor: road(6, [
    [13, 58],
    [28, 59],
    [52, 66],
    [76, 88],
    [104, 100],
  ]),
  harborCactus: road(6, [
    [118, 92],
    [136, 68],
    [130, 42],
    [120, 18],
  ]),
  cactus: road(6, [
    [13, 50],
    [28, 41],
    [56, 26],
    [84, 18],
    [112, 10],
  ]),
  dunes: road(6, [
    [122, -4],
    [130, -28],
    [112, -52],
    [104, -76],
    [106, -104],
  ]),
  gateDunes: road(6, [
    [0, -5],
    [14, -6],
    [27, -11],
    [42, -20],
    [70, -36],
    [90, -60],
    [100, -80],
  ]),
  // 빛의 문 앞에서 갈라져 동쪽으로 돌아간다
  north: road(6, [
    [-114, -122],
    [-108, -140],
    [-101.5, -156],
    [-103, -172],
    [-105, -186],
    [-84, -212],
    [-40, -230],
    [0, -233],
    [42, -230],
    [80, -212],
    [98, -180],
    [100, -140],
  ]),
  south: road(6, [
    [-90, 118],
    [-60, 136],
    [-30, 138],
    [0, 134],
    [30, 138],
    [60, 134],
    [92, 116],
  ]),
};
const LIST = Object.values(ROADS);
// 땅의 꼭짓점마다 여러 번 재므로 선분을 미리 풀어 두고 제곱 거리로 견준다
for (const r of LIST) {
  r.segs = r.pts.slice(1).map(([x1, z1], i) => {
    const [x0, z0] = r.pts[i];
    const dx = x1 - x0;
    const dz = z1 - z0;
    return { x0, z0, dx, dz, inv: 1 / (dx * dx + dz * dz) };
  });
}
/** 길 r 의 가장자리까지(안쪽은 음수) */
function edgeDist(r, x, z) {
  let best = 1e9;
  for (const s of r.segs) {
    const px = x - s.x0;
    const pz = z - s.z0;
    const t = clamp((px * s.dx + pz * s.dz) * s.inv);
    const ex = px - s.dx * t;
    const ez = pz - s.dz * t;
    best = Math.min(best, ex * ex + ez * ez);
  }
  return Math.sqrt(best) - r.w / 2;
}
/** 가장 가까운 길 가장자리까지(안쪽은 음수) */
export function roadDist(x, z) {
  let d = 99;
  for (const r of LIST) d = Math.min(d, edgeDist(r, x, z));
  return d;
}

// ───────────────────────── 높이 ─────────────────────────
const hyp = Math.hypot;
/** 평평한 자리: [x, z, 완전히 평평한 반지름, 풀리는 반지름, 높이] */
const FLATS = [
  [0, 40, 46, 64, 2],
  [0, -18, 26, 42, 2],
  [-106, 110, 38, 56, 4],
  [108, 108, 48, 66, 0.6],
  [-120, -64, 34, 54, 3],
  [-118, -112, 38, 56, 3],
  [-116, -152, 30, 48, 3.4],
  [0, 134, 17, 50, 13],
  [134, 116, 20, 34, 0.6], // 모래 바다
  [116, 144, 13, 26, 0.6],
  [140, -50, 11, 22, 4], // 코인 소나기 마당
  [-91, 33, 10, 17, -1.4], // 볼링 마당
  [50, 88, 13, 22, 2.6], // 작은 샘
  [-47, 91, 10, 18, 3.2], // 덤불 숨바꼭질
  [68, -88, 12, 19, 3], // 기억의 돌판
  [-62, -90, 10.5, 15, 2.8], // 해시계
];
export const inTemple = (x, z, pad = 0) =>
  Math.abs(x) < 46.5 + pad && z < TEMPLE.front - 1 + pad && z > TEMPLE.back - 1.5 - pad;

function templeHeight(z) {
  if (z > TEMPLE.pool0 - 0.5) return TEMPLE.court;
  if (z > TEMPLE.pool1 - 0.5) return 0;
  return TEMPLE.plaza;
}
/** 능선이 살아 있는 사구 물결 */
function ripple(x, z) {
  const bend = noise2(x * 0.018, z * 0.018, 4) * 2.4;
  const ridge = 1 - Math.abs(Math.sin(x * 0.034 - z * 0.022 + bend));
  return ridge * ridge * 6.5 + fbm2(x * 0.05, z * 0.05, 2, 2) * 1.2;
}
function whiteDune(x, z) {
  let h = 0;
  for (const [cx, cz, top, r] of DUNES) {
    // 바람이 깎은 초승달: 북동쪽은 가파르고 남서쪽은 길게 늘어진다
    const dx = x - cx;
    const dz = z - cz;
    const lee = clamp((dx - dz) / (hyp(dx, dz) + 6), -1, 1);
    const d = hyp(dx, dz) * (1 + lee * 0.16);
    h = Math.max(h, top * smooth(r, 0, d));
  }
  return h;
}
function cactusHill(x, z) {
  const d = hyp(x - 118, z - 8) + noise2(x * 0.08, z * 0.08, 9) * 2;
  return 3 + 1.9 * smooth(36, 30, d) + 1.9 * smooth(24, 18, d);
}

export function height(x, z) {
  if (inTemple(x, z)) return templeHeight(z);
  const road = roadDist(x, z);
  const wild = smooth(1, 20, road);
  let h = 2.6 + ripple(x, z) * wild;

  // 화석 골짜기: 둥근 구덩이
  const pit = hyp(x + 118, (z - 14) * 1.08);
  h = lerp(h, 3.6 + ripple(x, z) * 0.35 * wild, smooth(66, 50, pit));
  h = lerp(h, -3 + noise2(x * 0.1, z * 0.1, 7) * 0.35, smooth(46, 27, pit));

  h = lerp(h, cactusHill(x, z), smooth(50, 38, hyp(x - 118, z - 8)));
  for (const [cx, cz, r0, r1, y] of FLATS) h = lerp(h, y, smooth(r1, r0, hyp(x - cx, z - cz)));

  // 호수
  const e = hyp((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz);
  h -= 4 * smooth(1.05, 0.72, e);
  const isle = hyp(x - LAKE.x, z - LAKE.z);
  h = Math.max(h, 2.2 - Math.max(0, isle - LAKE.isle) * 0.9);

  const white = whiteDune(x, z);
  h = lerp(h, 2.6, smooth(0, 5, white)) + white;

  // 사원 담 바깥은 평평한 둘레길
  const ax = Math.max(0, Math.abs(x) - 47);
  const az = Math.max(0, z - TEMPLE.front, TEMPLE.back - 2 - z);
  h = lerp(h, 2.4, smooth(22, 6, hyp(ax, az)));

  // 귀퉁이의 긴 모래 미끄럼: 둥근 봉우리에 얕은 홈이 흘러내린다
  if (z < -170 && Math.abs(x) > 100) {
    const pts = CHUTES[x < 0 ? 0 : 1];
    const top = hyp(x - pts[0][0], z - pts[0][1]);
    h = Math.max(h, lerp(h, pts[0][2], smooth(36, 6, top)));
    const q = distToPath(x, z, pts);
    const y = lerp(pts[q.i][2], pts[q.i + 1][2], q.t);
    h = lerp(h, y + (Math.min(q.d, 6) / 6) ** 2 * 1.3, smooth(10, 5.5, q.d));
  }

  // 세상의 가장자리: 높은 사구가 둘러싼다
  const out = Math.max(Math.abs(x) - BOUND.x, z - BOUND.z1, BOUND.z0 - z);
  const rim = smooth(-14, 24, out);
  return h + rim * (15 + noise2(x * 0.03, z * 0.03, 12) * 7);
}

// ───────────────────────── 색 ─────────────────────────
const _a = new THREE.Color();
const _b = new THREE.Color();
const TINTS = Object.values(ZONES).map((q) => ({ ...q, c: new THREE.Color(q.tint) }));
const BASE = new THREE.Color(0xf9cd7e);
const ROCK = new THREE.Color(0xcf7f68);
const PALE = new THREE.Color(0xffe8b4);
const SHADE = new THREE.Color(0xe08f6e);

export function color(x, y, z, slope, luck) {
  _a.copy(BASE);
  const n = noise2(x * 0.05, z * 0.05, 3);
  for (const q of TINTS) {
    const k = smooth(q.r * 1.35, q.r * 0.6, hyp(x - q.x, z - q.z) + n * 12);
    if (k > 0) _a.lerp(q.c, k);
  }
  const white = smooth(2, 9, whiteDune(x, z));
  _a.lerp(_b.set(0xfff2e2), white);
  // 사구의 그늘진 골과 바위벽
  _a.lerp(SHADE, smooth(0.06, 0.24, slope) * 0.42 * (1 - white * 0.75));
  if (slope > 0.46 && white < 0.5) _a.lerp(ROCK, 0.6);
  // 바람이 그린 줄무늬: 높이와 잡음으로 밝고 어두운 띠가 번갈아 나타난다
  const band = Math.sin(y * 2.6 + n * 5 + x * 0.05);
  if (band > 0.55) _a.lerp(PALE, 0.4);
  else if (band < -0.7) _a.lerp(SHADE, 0.16 * (1 - white));
  // 둘레 사구의 마루는 저녁 하늘에 식어 분홍에서 보라로
  const out = Math.max(Math.abs(x) - BOUND.x, z - BOUND.z1, BOUND.z0 - z) + 12 + n * 4;
  if (out > 0) _a.lerp(_b.set(0xf0a8b4), smooth(0, 14, out) * 0.8).lerp(_b.set(0xa98ae0), smooth(10, 34, out) * 0.85);
  if (luck > 0.86) _a.multiplyScalar(1.05);
  return _a;
}

/** 타원 호수의 물가까지 거리(대략) */
const lakeEdge = (grow) => (x, z) => (hyp((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz) - 1) * LAKE.rz - grow;

/** 길·마당은 셰이더가 부드럽게 그린다(ground.js). 여기서는 호숫가 풀밭만 칠한다 */
export const PAINT = [{ d: lakeEdge(5.5), color: 0x9ec45e, edge: 0xc9cf74, edgeW: 2.2, wob: 1.8 }];

/** 소품을 아무 데나 뿌릴 때 피해야 하는 자리 */
export function open(x, z, pad = 3) {
  if (inTemple(x, z, 5) || roadDist(x, z) < pad) return false;
  if (hyp((x - LAKE.x) / (LAKE.rx + 4), (z - LAKE.z) / (LAKE.rz + 4)) < 1) return false;
  if (z < -190 && CHUTES.some((c) => distToPath(x, z, c).d < 5.5)) return false;
  return Math.abs(x) < 190 && z < 180 && z > -262;
}
