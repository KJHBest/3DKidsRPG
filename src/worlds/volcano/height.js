// 화산섬의 땅 높이. height(x, z) 하나로 바닷가부터 분화구까지 모두 정한다.
import * as LP from '../../gfx/lowpoly.js';
import { Z, VOL, POOLS, PIT, GROTTO, ROADS, volPolar, lowRoad, highRoad } from './layout.js';

const { smooth, clamp, lerp, fbm2, noise2, distToPath } = LP;

/** 바닷가까지의 거리(m). 바다 쪽은 음수 */
export function shoreDist(x, z) {
  const k = ((Math.abs(x) / 180) ** 5 + (Math.abs(z) / 187) ** 5) ** 0.2;
  return (1 - k) * 182 + fbm2(x * 0.03, z * 0.03, 9, 3) * 9;
}
/** 바닷가(출발지) 안쪽인 정도 0..1 */
export const beachness = (x, z) => smooth(70, 52, Math.abs(x)) * smooth(108, 134, z);

const flatten = (h, x, z, p) => lerp(h, p.y, smooth(p.r + p.blend, p.r, Math.hypot(x - p.x, z - p.z)));

/** 낮은 언덕들: 구역과 구역 사이를 가리고, 올라가면 전망대가 된다 */
const HILLS = [
  { x: -64, z: 98, r: 22, h: 9 },
  { x: -60, z: 48, r: 17, h: 6 },
  { x: 46, z: 46, r: 12, h: 4 },
  { x: -148, z: -6, r: 26, h: 12 },
  { x: 150, z: -14, r: 26, h: 13 },
  { x: -160, z: 104, r: 22, h: 9 },
  { x: 154, z: 102, r: 22, h: 9 },
  { x: -160, z: -140, r: 26, h: 10 },
  { x: 100, z: -146, r: 20, h: 8 },
  { x: 168, z: -120, r: 20, h: 9 },
];

/** 출발 바닷가를 감싸는 바위 담. 가운데 틈으로만 섬에 들어간다 */
export const DIKE = [
  [
    [-66, 210],
    [-60, 156],
    [-46, 132],
    [-16, 127],
  ],
  [
    [13, 127],
    [46, 132],
    [60, 156],
    [66, 210],
  ],
];

/** 온천: 서쪽으로 갈수록 높아지는 네 층 */
function springTerrace(h, x, z) {
  const inside = smooth(12, 24, z) * smooth(98, 88, z) * smooth(-92, -100, x);
  if (inside <= 0) return h;
  const wx = x + noise2(z * 0.09, 3.3, 4) * 2;
  let t = 4 + 3 * smooth(-99, -103, wx) + 3.5 * smooth(-121, -124.5, wx) + 4 * smooth(-145.5, -149, wx);
  const road = distToPath(x, z, ROADS.springUp.pts);
  const along = 4 + 10.5 * clamp((-97 - x) / 53);
  t = lerp(t, along, smooth(7, 3.8, road.d));
  // 별이 있는 동굴 터
  const g = Math.hypot(x - GROTTO.x, z - GROTTO.z);
  if (g < GROTTO.r + 7) {
    const gap = smooth(4.5, 7, Math.abs(x - GROTTO.x - 1)) + (z > GROTTO.z ? 1 : 0);
    const wall = smooth(GROTTO.r - 3.5, GROTTO.r - 0.5, g) * smooth(GROTTO.r + 7, GROTTO.r + 3, g);
    t = lerp(t, GROTTO.y, smooth(GROTTO.r + 6, GROTTO.r, g)) + wall * clamp(gap) * 9;
  }
  for (const p of POOLS) {
    const d = Math.hypot(x - p.x, z - p.z);
    t = lerp(t, p.y - 1.5, smooth(p.r, p.r - 3.2, d));
  }
  return lerp(h, t, inside);
}

/** 광산: 언덕 한가운데를 파낸 구덩이. 서쪽과 북쪽 골짜기로 드나든다 */
function mineHill(h, x, z) {
  const d = Math.hypot(x - 134, z - 50);
  let t = lerp(h, 13 + noise2(x * 0.08, z * 0.08, 2) * 1.6, smooth(54, 40, d));
  const pit = Math.hypot(x - PIT.x, z - PIT.z);
  t = lerp(t, PIT.y, smooth(PIT.r + 3.5, PIT.r, pit + noise2(x * 0.15, z * 0.15, 8) * 1.4));
  if (d < 62) {
    const cut = Math.min(distToPath(x, z, ROADS.east.pts).d, distToPath(x, z, ROADS.eastLake.pts).d);
    const south = distToPath(x, z, ROADS.mineForest.pts).d;
    t = lerp(t, Math.min(t, PIT.y), smooth(9, 5.5, Math.min(cut, south)));
  }
  return t;
}

/** 용 둥지: 완만한 두 단 언덕 */
function nestHill(h, x, z) {
  let t = flatten(h, x, z, { x: -130, z: -78, r: 34, blend: 18, y: 9 });
  t = flatten(t, x, z, { x: -146, z: -100, r: 13, blend: 22, y: 19 });
  return t;
}

/** 간헐천 들판: 접시를 쌓은 듯한 석회 계단 */
function geyserField(h, x, z) {
  const d = Math.hypot(x - Z.geyser.x, z - Z.geyser.z);
  h = flatten(h, x, z, { x: 150, z: -102, r: 9, blend: 5, y: 6.6 });
  if (Math.hypot(x - 150, z + 102) < 13) return h;
  const steps = 5.5 + 1.1 * smooth(33, 31, d) + 1.1 * smooth(21, 19, d);
  return lerp(h, steps, smooth(56, 42, d));
}

// ── 화산 ─────────────────────────────────────────────
/** 분화구 테두리 높이: 들쭉날쭉하고 남쪽만 낮다 */
function rimHeight(deg) {
  const a = deg * 0.0174533;
  const jag = Math.abs(noise2(Math.cos(a) * 3.2 + 9, Math.sin(a) * 3.2, 5)) * 10;
  const south = smooth(44, 14, Math.abs(deg));
  return lerp(45 + jag, 38, south);
}
/** 화산 가운데 쪽(분화구와 테두리). r < 34 */
function crater(r, deg) {
  const inside = r < 8.5 ? 36.6 : lerp(32.5, VOL.top, smooth(13, 15, r));
  const lip = smooth(26.5, 30.5, r);
  // 서남쪽 입구만 바닥 높이로 트여 있다
  const door = smooth(17, 11, Math.abs(deg + 29));
  return lerp(lerp(inside, rimHeight(deg), lip), Math.max(inside, VOL.top), door);
}
/** 화산 안의 높이 */
function volcano(x, z, r, deg) {
  const dz = z - VOL.cz;
  // 얼굴이 붙는 남쪽 벽은 평평한 비탈로 만든다
  const flat = smooth(42, 26, Math.abs(deg)) * (dz > 0 ? 1 : 0);
  const pr = lerp(r, dz, flat);
  const rim = rimHeight(deg);
  const wallUp = (y0) => y0 + 8 * smooth(55, 52, pr) + (rim - y0 - 8) * clamp((52 - pr) / 14);
  if (r < 34) {
    const c = crater(r, deg);
    const outer = deg > 164 && deg < 300 ? rim : c;
    return lerp(c, outer, smooth(29, 32, r));
  }
  const landing = smooth(130, 136, deg) * smooth(172, 166, deg);
  // 위 고원(T2)
  const high = highRoad(deg < 0 ? deg + 360 : deg);
  const onHigh = deg > 150 || deg < -30;
  if (onHigh || landing > 0.5) {
    const shelf = deg < 0 ? lowRoad(deg) : lerp(high - 8, 13, clamp((r - 58) / 25));
    let t = lerp(high, shelf, smooth(55, 58.5, r) * (1 - landing));
    // 용암 내가 가로지르는 골
    if (r > 36 && r < 62) t -= 3.6 * smooth(7.5, 5, Math.abs(z - VOL.cz)) * (x < 0 ? 1 : 0);
    if (landing > 0.5) return lerp(t, 22, landing);
    return lerp(rim, t, smooth(33, 36, r));
  }
  // 아래 고원(T1)
  return Math.max(wallUp(lowRoad(deg)), lowRoad(deg));
}
/** 문 뒤에서 앞마당으로 오르는 비탈길 */
function entryRamp(h, x, z) {
  if (z < -48 || z > -14 || Math.abs(x) > 14) return h;
  const y = 4 + 7 * clamp((-27 - z) / 16);
  return lerp(h, Math.min(h, y), smooth(9.5, 6.2, Math.abs(x)));
}

/** 큰 바위 담(길목): 고원을 가로막고 가운데만 튼다 */
const RIDGES = [
  { deg: 122, r0: 52, r1: 84, gap: 69, half: 5, h: 9 },
  { deg: -56, r0: 52, r1: 86, gap: null, half: 0, h: 9 },
];
function ridge(h, r, deg) {
  for (const w of RIDGES) {
    if (r < w.r0 || r > w.r1) continue;
    const along = Math.abs(deg - w.deg) * 0.0174533 * r;
    let k = smooth(4.6, 2, along);
    if (w.gap) k *= smooth(w.half - 1, w.half + 1.6, Math.abs(r - w.gap));
    h += w.h * k;
  }
  return h;
}

/** 놀거리 아래를 평평하게 다지는 자리 [x, z, 반지름] */
const YARDS = [
  [-122, 24, 3.5],
  [134, 67, 7],
  [19, 41, 3],
  [-152, -80, 3.2],
  [-126, -116, 3.2],
  [146, -58, 3],
  [128, 121, 11],
  [116, 126, 3],
  [150, 150, 3],
  [-158, -52, 3],
  [-74, 110, 4.5],
  [-99, 24, 3],
  [134, 152, 4],
  [92, 146, 5],
  [146, 139.5, 3.5],
  [32.6, -28.2, 3.8],
  [-32.6, -28.2, 3.8],
];
let yards = null;
/** 땅 높이 */
export function height(x, z) {
  yards ??= YARDS.map(([cx, cz, r]) => ({ x: cx, z: cz, r, blend: 4, y: land(cx, cz) }));
  let h = land(x, z);
  for (const p of yards) if (Math.abs(x - p.x) < p.r + 4 && Math.abs(z - p.z) < p.r + 4) h = flatten(h, x, z, p);
  return h;
}
function land(x, z) {
  const shore = shoreDist(x, z);
  const rough = fbm2(x * 0.02, z * 0.02, 5, 3);
  let h = 4 + rough * 1.6;
  const d0 = Math.hypot(x, z - 84);
  for (const p of HILLS) h += p.h * smooth(p.r, p.r * 0.12, Math.hypot(x - p.x, z - p.z));
  if (shore < 22) h += (2.4 + rough * 3) * smooth(0, 9, shore) * smooth(22, 12, shore) * (1 - beachness(x, z));
  if (d0 < 60) h = flatten(h, x, z, { ...Z.village, blend: 14 });
  h = flatten(h, x, z, { ...Z.race, blend: 14 });
  h = flatten(h, x, z, { x: 118, z: 144, r: 12, blend: 26, y: 8 });
  if (x < -88 && z > 8 && z < 102) h = springTerrace(h, x, z);
  if (x > 70 && z > -20) h = mineHill(h, x, z);
  if (x < -70 && z < -16) h = nestHill(h, x, z);
  if (x > 70 && z < -10) h = geyserField(h, x, z);
  // 용암 호수
  const lake = Math.hypot((x - Z.lake.x) / Z.lake.rx, (z - Z.lake.z) / Z.lake.rz);
  if (lake < 1.4) h = lerp(lerp(h, 3.6, smooth(1.4, 1.1, lake)), -3, smooth(1.02, 0.84, lake + rough * 0.05));
  // 바위 담
  const dike = Math.min(...DIKE.map((p) => distToPath(x, z, p).d));
  if (beachness(x, z) > 0) h = lerp(h, Math.min(h, (shore - 5) * 0.085), beachness(x, z));
  h = lerp(
    h,
    Math.max(h, 10 + rough * 4 - 1.4 * smooth(34, 14, Math.abs(x))),
    smooth(9.5, 5, dike) * smooth(-8, 2, shore + 6),
  );
  // 화산
  const { r, deg } = volPolar(x, z);
  const jag = noise2(x * 0.11, z * 0.11, 3) * 1.6 * smooth(12, 24, Math.abs(deg));
  const isle = smooth(VOL.ring + 4, VOL.ring + 0.5, r + jag);
  if (isle > 0) {
    h = lerp(h, ridge(volcano(x, z, r, deg), r, deg), isle);
    h = entryRamp(h, x, z);
  }
  // 섬 가장자리는 바다로 떨어진다. 화산 뒤쪽은 높은 절벽
  if (shore < 14) {
    const edge = shore + (isle > 0 ? 6 : 0);
    const beach = beachness(x, z);
    h = lerp(-5, h, lerp(smooth(-3, 9, edge), smooth(-14, 5, edge), beach));
  }
  return h;
}
