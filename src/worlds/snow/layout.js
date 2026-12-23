// 반짝 설원의 땅: 구역 자리, 길, 높이. 모든 구역 파일이 이 좌표를 함께 쓴다.
import * as LP from '../../gfx/lowpoly.js';

const { smooth, lerp, clamp, fbm2, noise2 } = LP;

export const SPAWN = { x: 0, z: 150, y: 17 };
export const PLAZA = { x: 0, z: 70, r: 36, y: 6 };
export const LAKE = { x: 106, z: 92, r: 38, y: 2 };
export const SCOOTER = { x: 106, z: 14, r: 42, y: 5 };
export const FOREST = { x: -112, z: 112, r: 27, y: 7 };
export const PEAK = { x: -132, z: 4, r: 13, y: 42 };
export const GATE = { x: 0, z: -24 };
export const WHALE_Z = -70;
export const SEA = { y: 0, south: -98, north: -134 };
export const SPRING = { x: -112, z: -66, r: 34, y: 5 };
/** 온천 탕 [x, z, 반지름] */
export const POOLS = [[-114, -68, 9.5], [-129, -80, 6.5], [-99, -82, 5.5]]; // prettier-ignore
export const HARBOR = { x: 112, z: -66, r: 34, y: 3 };
export const CAVE = { x: -110, z: -160, r: 33, y: 4 };
export const AURORA = { x: 112, z: -160, r: 20, y: 22 };
export const PALACE = { z: -147, half: 44, y: 10.4, wall: -168 };
export const EDGE = { x: 160, south: 158, north: -190 };

// ───────────────── 길 ─────────────────
const curve = (pts) => LP.curve(pts, 5);
export const ROADS = {
  main: curve([[0, 156], [2, 128], [-3, 104], [0, 70], [1, 40], [0, 10], [0, -24], [0, -46], [0, -97]]), // prettier-ignore
  east: curve([
    [20, 72],
    [40, 74],
    [62, 80],
    [70, 82],
  ]),
  scooter: curve([
    [22, 52],
    [40, 38],
    [62, 24],
    [72, 16],
  ]),
  west: curve([
    [-20, 66],
    [-38, 52],
    [-56, 42],
  ]),
  forest: curve([
    [-22, 80],
    [-42, 94],
    [-62, 102],
    [-88, 108],
  ]),
  ski: curve([
    [-50, 34],
    [-28, 20],
    [0, 12],
  ]),
  south: curve([
    [-6, 134],
    [-34, 130],
    [-58, 116],
  ]),
  lakeside: curve([
    [4, 134],
    [32, 128],
    [56, 108],
  ]),
  springA: curve([
    [0, -42],
    [-32, -42],
    [-62, -46],
    [-86, -56],
  ]),
  springB: curve([
    [-84, -80],
    [-72, -92],
    [-40, -94],
  ]),
  harborA: curve([
    [0, -42],
    [32, -42],
    [62, -46],
    [86, -56],
  ]),
  shoreW: curve([
    [0, -140],
    [-34, -140],
    [-64, -144],
    [-84, -152],
  ]),
  shoreE: curve([
    [0, -140],
    [34, -140],
    [62, -144],
    [80, -150],
  ]),
};
/** 온천 뒷길 끝에서 고래 만까지 놓인 얼음 징검다리 [x, z, 반지름, 윗면 높이] */
export const FLOES = [[-71, -95.4, 3, 4.75], [-62, -98, 2.6, 3.5], [-53.5, -99.5, 3.2, 2.3], [-44.5, -98, 2.6, 1.3], [-36, -100, 3, 0.7], [-27, -98.5, 2.6, 1.8], [-18, -99.5, 3, 2.9], [-10, -96.9, 2.6, 3.8]]; // prettier-ignore
/** 활강로 [x, z, 높이] 꼭대기 → 아래 */
export const RUN = [[-124, 12, 42], [-114, 26, 35.5], [-100, 31, 28.5], [-88, 22, 21.5], [-75, 18, 14.5], [-62, 26, 8.5], [-54, 34, 7]]; // prettier-ignore
/** 점프대로 가는 길. 끝에서 얼음 기둥 위 별로 날아간다 */
export const JUMP = [[-122, 0, 42], [-112, -3, 37], [-101, -4, 31], [-92, -4, 27]]; // prettier-ignore
export const STAR_ROCK = { x: -64, z: -4, y: 25, r: 4 };
/** 오로라 언덕을 감아 오르는 길 */
export const AURORA_TRAIL = [[76, -147, 4.4], [90, -134, 8.5], [110, -128, 13], [130, -134, 17.5], [136, -148, 21], [128, -156, 22]]; // prettier-ignore
/** 고래 등으로 오르는 빙하 길 */
export const TRAIL = [[-8, -59, 3], [-19, -57, 7], [-34, -57, 11.5], [-45, -64, 15.5], [-39, -75, 18.5], [-28, -72.5, 20.6], [-19, -70, 23.4]]; // prettier-ignore

// ───────────────── 놀이기구 궤도 ─────────────────
/** 눈썰매 열차: 승강장 → 큰 눈사람 뒤로 올라가 한 바퀴 → 고리 → 숲길 위를 넘어 돌아온다 */
export const COASTER = [
  [-76, null, 121],
  [-76, null, 137],
  [-82, 13, 149],
  [-98, 20, 153],
  [-120, 25, 150],
  [-141, 23, 140],
  [-151, 17, 121],
  [-149, 12, 101],
  [-139, 9.4, 86],
  [-122, 8.8, 80],
  [-102, 8.6, 80, { loop: 6.2, shift: 4 }],
  [-82, 11, 84],
  [-66, 14.5, 85],
  [-57, 15, 94],
  [-60, 13.4, 104],
  [-71, 9.2, 111],
];
export const GONDOLA = [[-66, 7, 46], [-78, 24, 40.7], [-91, 34, 35], [-108, 44, 26], [-130, 42, 14]]; // prettier-ignore
/** 얼음 미끄럼틀이 지나는 자리 [x, z]. 높이는 비탈을 따라 저절로 정해진다 */
export const SLIDE = [[-143, 0], [-151, 8], [-153, 22], [-144, 34], [-132, 40], [-122, 50], [-112, 60], [-100, 66], [-88, 66]]; // prettier-ignore
export const TRAIN = [
  [34, null, 88, { stop: '눈마을역' }],
  [52, null, 100],
  [64, null, 124],
  [88, null, 139],
  [116, null, 140, { stop: '호수역' }],
  [134, null, 130],
  [140, null, 115],
  [139.4, null, 92],
  [140, null, 70],
  [130, null, 55],
  [100, null, 49],
  [74, null, 52],
  [52, null, 64],
];
/** 나무를 심지 않을 자리: 궤도 옆(m)과 놀이 마당 [x, z, 반지름] */
const RAILS = [
  [COASTER.map((p) => [p[0], p[2]]), 6],
  [GONDOLA.map((p) => [p[0], p[2]]), 5],
  [SLIDE, 6],
  [TRAIN.map((p) => [p[0], p[2]]), 5],
];
const CLEAR = [
  [SPAWN.x, SPAWN.z, 12],
  [PLAZA.x, PLAZA.z, 41],
  [LAKE.x, LAKE.z, LAKE.r + 6],
  [SCOOTER.x, SCOOTER.z, 38],
  [FOREST.x, FOREST.z, 26],
  [PEAK.x, PEAK.z, 26],
  [-60, 118, 14],
  [-58, 42, 17],
  [-73, 52, 11],
  [-88, 66, 12],
  [STAR_ROCK.x, STAR_ROCK.z, 12],
  [0, -42, 14],
  [SPRING.x, SPRING.z, 33],
  [HARBOR.x, HARBOR.z, 33],
  [CAVE.x, CAVE.z, 40],
  [AURORA.x, AURORA.z, 23],
];
export function openGround(x, z) {
  if (CLEAR.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r)) return false;
  if (roadDist(x, z) < 6.5) return false;
  if (RAILS.some(([pts, r]) => LP.distToPath(x, z, pts).d < r)) return false;
  if (z < -132 && Math.abs(x) < 50) return false; // 궁전 뜰과 앞길
  if (probe(x, z, AURORA_TRAIL).d < 8 || probe(x, z, TRAIL).d < 7) return false;
  return probe(x, z, RUN).d > 13 && probe(x, z, JUMP).d > 10;
}
/** 높이가 있는 길에서 가장 가까운 곳: { d(거리), y, u(길 번호 + 진행), dir } */
export function probe(x, z, pts) {
  const p = LP.distToPath(x, z, pts);
  const a = pts[p.i];
  const b = pts[p.i + 1];
  return { d: p.d, y: lerp(a[2], b[2], p.t), u: p.i + p.t, x: p.x, z: p.z, dir: [b[0] - a[0], b[1] - a[1]] };
}
/** 길에서 m 안쪽일 때만 거리를 잰다(멀면 9). 넓은 땅을 칠할 때 빨라진다 */
export function nearPath(x, z, pts, m = 14) {
  const b = (pts.box ??= [0, 1].map((k) => [Math.min(...pts.map((p) => p[k])), Math.max(...pts.map((p) => p[k]))]));
  if (x < b[0][0] - m || x > b[0][1] + m || z < b[1][0] - m || z > b[1][1] + m) return 1e3;
  return LP.distToPath(x, z, pts).d;
}
/** 길 번호 u(소수)의 자리와 옆으로 side(m) 떨어진 점 */
export function along(pts, u, side = 0) {
  const i = Math.min(pts.length - 2, Math.floor(u));
  const t = u - i;
  const a = pts[i];
  const b = pts[i + 1];
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const dx = (b[0] - a[0]) / L;
  const dz = (b[1] - a[1]) / L;
  return { x: lerp(a[0], b[0], t) - dz * side, z: lerp(a[1], b[1], t) + dx * side, dx, dz, ry: Math.atan2(dx, dz) };
}
const ROAD_LIST = Object.values(ROADS);
/** 가장 가까운 길까지의 거리 */
export function roadDist(x, z) {
  let d = Infinity;
  for (const r of ROAD_LIST) {
    // 멀리 있는 길은 끝점만 보고 건너뛴다
    const mid = r[r.length >> 1];
    if (Math.hypot(x - mid[0], z - mid[1]) > 150) continue;
    d = Math.min(d, LP.distToPath(x, z, r).d);
  }
  return d;
}
export const dist = (x, z, o) => Math.hypot(x - o.x, z - o.z);

// ───────────────── 높이 ─────────────────
// [x, z, 평평한 반지름, 둘레가 풀리는 거리, 높이]
const FLATS = [
  [SPAWN.x, SPAWN.z, 9, 44, SPAWN.y],
  [PLAZA.x, PLAZA.z, PLAZA.r, 20, PLAZA.y],
  [0, 0, 16, 26, 6],
  [-60, 118, 15, 14, 7], // 눈썰매 열차 승강장
  [FOREST.x, FOREST.z, FOREST.r, 18, FOREST.y],
  [SCOOTER.x, SCOOTER.z, SCOOTER.r, 14, SCOOTER.y],
  [-58, 42, 15, 12, 7], // 스키장 아래 정류장
  [-88, 66, 9, 12, 8], // 미끄럼틀 끝
];
const NORTH_FLATS = [
  [0, -42, 16, 20, 3],
  [0, -78, 14, 8, 3],
  [SPRING.x, SPRING.z, SPRING.r, 12, SPRING.y],
  [HARBOR.x, HARBOR.z, HARBOR.r, 12, HARBOR.y],
  [CAVE.x, CAVE.z, CAVE.r, 10, CAVE.y],
];
const flat = (y, x, z, list) => {
  for (const [fx, fz, r, f, fy] of list) y = lerp(y, fy, smooth(r + f, r, Math.hypot(x - fx, z - fz)));
  return y;
};
/** 산줄기 꼭대기의 z. 스키산 뒤에서는 뾰족한 바위산이 된다 */
export const ridgeZ = (x) => GATE.z + noise2(x * 0.045, 3, 6) * 5 * smooth(14, 40, Math.abs(x));
const ridgeTop = (x) => 21 + 36 * smooth(-74, -108, x) + noise2(x * 0.09, 9, 2) * 5;

function south(x, z) {
  let y = 6 + fbm2(x * 0.022, z * 0.022, 4, 3) * 8 + fbm2(x * 0.08, z * 0.08, 9, 2) * 1.2;
  y = flat(y, x, z, FLATS);
  const lake = dist(x, z, LAKE);
  y = lerp(y, LAKE.y, smooth(LAKE.r + 13, LAKE.r + 1, lake));
  // 스키산
  y = lerp(y, PEAK.y, smooth(70, PEAK.r, dist(x, z, PEAK)));
  if (x < -36 && x > -142 && z < 60) {
    const run = probe(x, z, RUN);
    const rw = smooth(17, 9.5, run.d);
    y = lerp(y, run.y + (run.d / 9.5) ** 2 * 1.1, rw);
  }
  if (z < 14 && x < -90) {
    const j = probe(x, z, JUMP);
    if (j.d < 12) y = lerp(y, j.y + (Math.min(j.d, 7) / 7) ** 2 * 2.4, smooth(12, 7, j.d)); // 가운데로 모이는 홈
    y = lerp(y, 43, smooth(6.5, 4.2, Math.hypot(x + 124.6, z - 5.6))); // 경주 출발선은 판판하게
  }
  return y;
}
const ell = (x, z, cx, cz, rx, rz) => Math.hypot((x - cx) / rx, (z - cz) / rz);
function north(x, z) {
  let y = 4.4 + fbm2(x * 0.03, z * 0.03, 14, 3) * 5;
  y = lerp(y, 3.4 + fbm2(x * 0.05, z * 0.05, 5, 2) * 1.4, smooth(-126, -138, z) * 0.8);
  y = flat(y, x, z, NORTH_FLATS);
  // 바다와 두 만
  const wob = noise2(x * 0.06, z * 0.06, 7) * 3;
  let wet = smooth(-94, -101, z + wob) * smooth(-138, -131, z + wob);
  wet = Math.max(wet, smooth(1.06, 0.86, ell(x, z, -40, -76, 27, 23) + wob * 0.02));
  wet = Math.max(wet, smooth(1.06, 0.86, ell(x, z, 40, -76, 24, 22) + wob * 0.02));
  if (Math.abs(x) < 9 && z > -97) wet = 0;
  y = lerp(y, -4.2, wet);
  for (const [px, pz, r] of POOLS) y = lerp(y, SPRING.y - 1.15, smooth(r + 1.4, r - 1.6, Math.hypot(x - px, z - pz)));
  // 고래를 품은 빙하
  if (x < -2 && x > -72 && z > -100 && z < -40) {
    const t = probe(x, z, TRAIL);
    const rough = noise2(x * 0.3, z * 0.3, 3) * 0.8;
    y = Math.max(y, t.y - Math.max(0, t.d - 3.8) * 1.75 + (t.d > 3.8 ? rough : 0));
    y = Math.max(y, 17 - Math.max(0, Math.hypot(x + 32, z + 67) - 6) * 1.5);
  }
  // 궁전 대지
  const mesa = Math.max(Math.abs(x) - PALACE.half, z - PALACE.z);
  y = lerp(y, PALACE.y, smooth(2.6, 0, mesa));
  // 오로라 언덕
  const hill = dist(x, z, AURORA);
  y = lerp(y, AURORA.y, smooth(48, AURORA.r, hill));
  y += noise2(x * 0.21, z * 0.21, 43) * 3 * smooth(21, 27, hill) * smooth(48, 40, hill);
  if (x > 60 && z < -115) {
    const t = probe(x, z, AURORA_TRAIL);
    y = lerp(y, t.y, smooth(9, 4.5, t.d));
  }
  return y;
}
/** 두 단으로 꺾인 절벽: 중간에 눈 쌓인 선반이 생겨 벽이 밋밋하지 않다 */
const ledge = (from, to, v) => {
  const t = clamp((v - from) / (to - from));
  return 0.52 * smooth(0, 0.4, t) + 0.48 * smooth(0.6, 1, t);
};
export function height(x, z) {
  let y = z > GATE.z ? south(x, z) : north(x, z);
  // 남북을 가르는 산줄기. 길목 하나만 뚫려 있다
  const crag = noise2(x * 0.17, z * 0.17, 41) * 2.6 + noise2(x * 0.42, z * 0.42, 42) * 1.3;
  const d = Math.abs(z - ridgeZ(x)) + crag * smooth(11, 18, Math.abs(x));
  if (d < 13) {
    const other = z > GATE.z ? 3.5 : 6;
    if (Math.abs(z - GATE.z) < 6) y = lerp(y, lerp(y, other, 0.5), 1 - Math.abs(z - GATE.z) / 6);
    y = lerp(
      y,
      Math.max(y, ridgeTop(x)),
      ledge(12, 2, d) * smooth(6.5, 10, Math.abs(x)) * smooth(32.5, 37.5, dist(x, z, SCOOTER)),
    );
  }
  // 둘레 설산
  const e = Math.max(Math.abs(x) - EDGE.x, z - EDGE.south, EDGE.north - z);
  // 궁전 뒤는 낮게 터서 성이 하늘을 배경으로 우뚝 서게 한다
  const open = z < PALACE.z ? smooth(27, 50, Math.abs(x)) : 1;
  if (e > -4) y += open * ledge(-2, 15, e - Math.abs(crag) * 0.7) * (30 + noise2(x * 0.06, z * 0.06, 12) * 12);
  return y;
}
export const onLake = (x, z) => dist(x, z, LAKE) < LAKE.r;
/** 비탈을 따라 내려가는 미끄럼틀 궤도: 땅에서 lift 만큼 띄우고, 너무 가파르지 않게, 늘 앞 점보다 낮아지게 한다 */
export function downhill(pts, top, lift, drop = 0.5, steep = 0.62) {
  const line = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const [p, q] = [pts[i - 1], pts[i]];
    const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 7));
    for (let k = 1; k <= n; k++) line.push([p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]);
  }
  const floor = line.map(([x, z]) => {
    let g = height(x, z);
    for (let a = 0; a < 16; a++)
      g = Math.max(
        g,
        height(x + Math.cos(a * 0.785) * (a < 8 ? 1.8 : 3.2), z + Math.sin(a * 0.785) * (a < 8 ? 1.8 : 3.2)),
      );
    return g + lift;
  });
  const y = [top];
  for (let i = 1; i < line.length; i++) {
    const len = Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
    y[i] = Math.max(floor[i], y[i - 1] - len * steep);
  }
  for (let i = line.length - 2; i > 0; i--) y[i] = Math.max(y[i], y[i + 1] + drop);
  return line.map(([x, z], i) => [x, y[i], z]);
}
/** 물·절벽이 아니고 길에서 떨어진 빈터인가 (나무 심기용) */
export const inside = (x, z, m = 0) => Math.abs(x) < EDGE.x - m && z < EDGE.south - m && z > EDGE.north + m;
export { clamp };
