// 화산섬의 땅: 색, 길 칠하기, 바다·용암·온천물, 투명 울타리
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { LAVA, SPRING } from './palette.js';
import { Z, roadDist, TRACK, POOLS, PIT, VOL, LAKE_Y, CROSS_Y, lavaDist, onVol, volPolar } from './layout.js';
import { embers, lavaEdges, roundSea, shoreAt } from './sea.js';
import { DIKE, height, shoreDist, beachness } from './height.js';

const { smooth, noise2, fbm2 } = LP;
const col = (hex) => new THREE.Color(hex);

/** 구역마다 [평지, 평지 얼룩, 비탈, 비탈 윗띠]. 구역끼리 색상과 밝기가 확 달라야 어디인지 한눈에 안다 */
const TONES = {
  base: [0x8c7894, 0xa58a98, 0x5f5080, 0x9a86a8],
  beach: [0x4a5474, 0x5f6c8c, 0x474a72, 0x8492b0],
  village: [0xc08a7c, 0xd8a888, 0x7c5668, 0xc49a90],
  spring: [0xd8dcc8, 0x94ccb4, 0xb49a9c, 0xf0ead4],
  mine: [0x353c80, 0x454f9a, 0x292a62, 0x7468c4],
  nest: [0xd8a858, 0xe8c070, 0xa0644e, 0xe0b070],
  geyser: [0xe0d8c0, 0x98d4cc, 0xc49478, 0xf2e6d0],
  forest: [0x6a4458, 0xa84c40, 0x4c3850, 0x90606c],
  race: [0x343a60, 0x464e7c, 0x282a4c, 0x7880b4],
  volcano: [0x7c4864, 0x985a68, 0x5c3450, 0xb87c80],
};
const TONE = Object.fromEntries(Object.entries(TONES).map(([k, v]) => [k, v.map(col)]));
const HOT = col(0xb8443f);
const GLOWING = [col(0x7e2c34), col(0xd8562c), col(0xff9a48)];
const BAND = [col(0xe2a088), col(0x4a2c4c)];
const _c = new THREE.Color();
const _mix = new THREE.Color();

/** 이 자리의 구역별 비중 */
function weights(x, z) {
  const wob = fbm2(x * 0.05, z * 0.05, 31, 3) * 16;
  const near = (p, r) => smooth(r + 14, r - 8, Math.hypot(x - p.x, z - p.z) + wob);
  const { r } = volPolar(x, z);
  return [
    ['volcano', smooth(VOL.ring + 4, VOL.ring + 2, r)],
    ['beach', Math.max(beachness(x, z), smooth(16, 4, shoreDist(x, z) + wob * 0.4) * 0.8)],
    ['village', near(Z.village, 40)],
    ['spring', near(Z.spring, 46)],
    ['mine', near(Z.mine, 50)],
    ['nest', near(Z.nest, 54)],
    ['geyser', near(Z.geyser, 48)],
    ['forest', near(Z.forest, 48)],
    ['race', near(Z.race, 46)],
  ];
}
/** 이 자리를 가장 많이 차지한 구역 이름 */
export function zoneAt(x, z) {
  let [best, top] = ['base', 0.4];
  let left = 1;
  for (const [name, w] of weights(x, z)) {
    if (w * left > top) [best, top] = [name, w * left];
    left *= 1 - Math.min(1, w);
  }
  return best;
}
/** 용암에 가까울수록 땅이 달아오른다: c 를 제자리에서 물들인다 */
function warm(c, x, z, luck = 0.5) {
  const d = lavaDist(x, z) + noise2(x * 0.35, z * 0.35, 19) * 1.5 + (luck - 0.5) * 1.2;
  if (d > 7) return c;
  const k = smooth(7, 0, d);
  // 멀리는 검붉게, 가까이는 주황으로
  _hot.copy(GLOWING[0]).lerp(GLOWING[1], smooth(0.25, 0.7, k)).lerp(GLOWING[2], smooth(0.78, 1, k) * 0.7);
  return c.lerp(_hot, Math.min(0.92, k * 1.15));
}
const _hot = new THREE.Color();
/** 땅 바탕색 */
function color(x, y, z, slope, luck) {
  const steep = slope > 0.34;
  const patch = noise2(x * 0.075, z * 0.075, 14) + (luck - 0.5) * 0.5;
  const band = noise2(x * 0.05, y * 0.32 + z * 0.05, 7);
  const k = steep ? (band > 0.22 ? 3 : 2) : patch > 0.16 ? 1 : 0;
  _c.copy(TONE.base[k]);
  let left = 1;
  for (const [name, w] of weights(x, z)) {
    if (w <= 0 || left <= 0) continue;
    _mix.copy(TONE[name][k]);
    _c.lerp(_mix, w * left);
    if (w > 0.98) left = 0;
  }
  if (!steep) return warm(_c, x, z, luck);
  // 화산 절벽은 아래쪽이 용암빛으로 달아오르고, 위쪽은 밝은 재가 앉는다
  const { r, deg } = volPolar(x, z);
  if (r < VOL.ring + 6) {
    _c.lerp(HOT, smooth(12, 3, y) * 0.45);
    _c.lerp(_mix.set(0xd69aa6), smooth(28, 44, y) * 0.55);
    if (r < 33 && y < 35.6) _c.set(0xc8503c);
    if (Math.abs(deg) < 40) _c.lerp(_mix.set(0x8a4a64), 0.5);
    // 맨 벽이 밋밋하지 않게 바위 결이 밝고 어둡게 켜켜이 쌓인다
    const layer = Math.sin(y * 0.62 + noise2(x * 0.06, z * 0.06, 23) * 3.2);
    if (r > 34 && layer > 0.62) _c.lerp(BAND[0], 0.55);
    else if (layer < -0.72) _c.lerp(BAND[1], 0.5);
  }
  return warm(_c, x, z, luck);
}

/** 한 덩어리의 원 */
const spot = (x, z, r, c, o = {}) => ({ x, z, r, color: c, wob: 0.9, edgeW: 1.2, ...o });

function paints() {
  const out = [];
  // 온천 물가, 간헐천 색 고리
  for (const p of POOLS) out.push(spot(p.x, p.z, p.r + 1.4, 0xf6efdc, { edge: 0xe8b98a, slope: 0.9 }));
  out.push(
    spot(150, -100, 13, 0xf2a65e, { edge: 0xe07a5a, edgeW: 2 }),
    spot(150, -100, 9.4, 0xf6dc7c, { edge: 0x8fdca0, edgeW: 1.8 }),
  );
  for (const [x, z, r] of [
    [108, -66, 5],
    [114, -96, 5],
    [146, -58, 5],
    [130, -112, 4.4],
  ])
    out.push(spot(x, z, r, 0xf4c479, { edge: 0xe08a62 }), spot(x, z, r * 0.6, 0x9fe8da));
  // 비탈에 남은 식은 용암 자국
  for (const [d, r, s] of [
    [34, 72, 6],
    [58, 63, 8],
    [88, 76, 6],
    [206, 50, 5],
    [300, 42, 5],
  ]) {
    const [x, z] = onVol(d, r);
    out.push(spot(x, z, s, 0x6b4a78, { edge: 0xe0704a, edgeW: 0.5, wob: 2.4 }));
  }
  out.push(spot(PIT.x, PIT.z, 15, 0xb7a4ea, { edge: 0x8f7cd2 }));
  out.push(spot(Z.nest.x - 14, Z.nest.z - 20, 11, 0xf0d69a, { edge: 0xcf9a60 }));
  // 구역마다 밝은 웅덩이(얼룩): 광산의 노란 등불빛, 숲의 붉은 낙엽 더미, 바닷가의 청록 물빛
  for (const [x, z, r] of LAMP_POOLS) out.push(spot(x, z, r, 0x8a7a68, { edge: 0x5a5478, edgeW: 1.4 }), spot(x, z, r * 0.6, 0xd8b058, { wob: 0.6 }));
  for (const [x, z, r] of LEAF_BEDS) out.push(spot(x, z, r, 0xb8483a, { edge: 0x84404c, edgeW: 1.6, wob: 2.2 }), spot(x + 0.6, z - 0.4, r * 0.55, 0xd8703c, { wob: 1.6 }));
  out.push({ d: (x, z) => (z > 120 && Math.abs(x) < 72 ? Math.abs(shoreDist(x, z) - 5.5) - 2.6 + noise2(x * 0.12, z * 0.12, 6) * 2 : 9), color: 0x3f7486, slope: 0.6 });
  out.push({ d: (x, z) => (z > 120 && Math.abs(x) < 72 ? shoreDist(x, z) - 4 + noise2(x * 0.16, z * 0.16, 8) * 1.4 : 9), color: 0x57a8a8, slope: 0.6 });
  // 파도가 빚은 모래 물결: 바닷가를 따라 휘는 밝고 어두운 줄무늬
  out.push({
    d: (x, z) => {
      if (z < 128 || Math.abs(x) > 62) return 9;
      const s = shoreDist(x, z) + noise2(x * 0.07, z * 0.07, 41) * 4;
      return s < 8 || s > 40 ? 9 : 1 - Math.sin(s * 0.85) * 1.7 - noise2(x * 0.1, z * 0.1, 44) * 0.8;
    },
    color: 0x7f8db2,
    edge: 0x66739a,
    edgeW: 0.6,
    slope: 0.5,
  });
  // 길: 폭 4~4.5m, 가장자리는 들쭉날쭉. 색은 구역의 재질을 따르고 20m쯤마다 조금씩 바뀐다
  out.push({ d: pathEdge, color: (x, y, z) => roadTone(x, z, 0), edge: (x, y, z) => roadTone(x, z, 1), edgeW: 0.8, slope: 0.4 });
  out.push({ pts: TRACK, w: 9, color: (x, y, z) => _road.set(0x59628e).multiplyScalar(1 + noise2(x * 0.09, z * 0.09, 33) * 0.2), edge: 0xffa45a, edgeW: 0.9, wob: 0 });
  out.push(spot(0, Z.village.z, 23, 0xf0d2c4, { edge: 0xc78a86, edgeW: 1.5, wob: 0.4 }));
  out.push(spot(0, Z.village.z, 9, 0xf8e2cc, { edge: 0xe0a07a, wob: 0 }));
  // 용암가의 검은 껍질 띠
  out.push({ d: (x, z) => lavaDist(x, z) - 1.5 - noise2(x * 0.5, z * 0.5, 27) * 1.1, color: 0x3a2434, edge: 0xc04a2c, edgeW: 0.7, slope: 2 });
  return out;
}

/** 길 재질의 바탕색 [바닥, 가장자리] */
const ROAD = {
  base: [0xd0ac98, 0x9c7c84],
  beach: [0x5d6880, 0x414a62],
  village: [0xd8b094, 0xa87c74],
  spring: [0xb4d8c4, 0x7cb4a8],
  mine: [0x6c5f7e, 0x45437a],
  nest: [0xcf9450, 0xa86c40],
  geyser: [0xf0dcae, 0xd0a478],
  forest: [0x54424e, 0x7c3c40],
  race: [0x4c5484, 0xe08848],
  volcano: [0x4c3a50, 0x6c3c4c],
};
const ROAD_TONE = Object.fromEntries(Object.entries(ROAD).map(([k, v]) => [k, v.map(col)]));
const _road = new THREE.Color();
function roadTone(x, z, k) {
  const inLake = z < 34 && z > -30 && Math.abs(x) < 92;
  _road.copy(ROAD_TONE.base[k]);
  let left = 1;
  for (const [name, w] of inLake ? [['volcano', 1]] : weights(x, z)) {
    if (w <= 0) continue;
    _road.lerp(ROAD_TONE[name][k], w * left);
    left *= 1 - w;
    if (left < 0.03) break;
  }
  _road.multiplyScalar(1 + noise2(x * 0.05, z * 0.05, 12) * 0.16);
  return warm(_road, x, z);
}
const pathEdge = (x, z) => {
  const d = roadDist(x, z);
  return d > 4 ? d : d + 1.25 + noise2(x * 0.32, z * 0.32, 15) * 0.75 + noise2(x * 0.9, z * 0.9, 16) * 0.35;
};
/** 광산 등불 아래의 노란 빛 웅덩이 [x, z, 반지름] */
const LAMP_POOLS = [
  [122, 40, 5],
  [146, 56, 5.4],
  [128, 66, 4.6],
  [106, 50, 4.4],
  [142, 34, 4.4],
];
/** 재의 숲 낙엽 더미 */
const LEAF_BEDS = [
  [104, 142, 8],
  [128, 152, 9],
  [112, 160, 7],
  [138, 134, 8],
  [96, 154, 7],
  [120, 126, 6],
  [148, 154, 6],
  [88, 140, 6],
  [116, 108, 5],
];

/** 화산이 들어가는 네모(멀리서도 보여야 하므로 따로 만든다) */
const inVolcano = (x, z) => Math.abs(x) < 96 && z < -21;
const onVolcano = (x, z) => Math.abs(x) <= 96 && z <= -21;

export function buildGround(b) {
  const paint = paints();
  const o = { x: 0, z: 0, w: 396, d: 396, seg: 3, color, jitter: 0.05, paint };
  b.terrain({ ...o, height: (x, z) => (inVolcano(x, z) || shoreDist(x, z) < -15 ? null : height(x, z)) });
  b.terrain({
    ...o,
    z: -109.5,
    w: 192,
    d: 177,
    far: true,
    height: (x, z) => (onVolcano(x, z) && shoreDist(x, z) > -15 ? height(x, z) : null),
  });
  underlay(b);
  waters(b);
  fences(b);
}

/** 멀어서 숨은 땅 자리를 메우는 성근 밑땅(드로우콜 1). 용을 타고 높이 올라도 섬이 끊겨 보이지 않는다 */
function underlay(b) {
  const seg = 9;
  const n = 44;
  const at = (i) => -198 + i * seg;
  const pos = [];
  const cols = [];
  const Y = [];
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      // 둘레의 가장 낮은 땅보다도 낮게 두어 가까이에서는 절대 뚫고 나오지 않게 한다
      let y = Infinity;
      for (const [u, v] of [[0, 0], [-6, 0], [6, 0], [0, -6], [0, 6], [-6, -6], [6, 6], [-6, 6], [6, -6]]) y = Math.min(y, b.heightAt(at(i) + u, at(j) + v) ?? -9);
      Y.push(y - 0.9);
    }
  const put = (i, j) => pos.push(at(i), Y[j * (n + 1) + i], at(j));
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const [x, z] = [at(i + 0.5), at(j + 0.5)];
      if (inVolcano(x, z) || [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]].some(([a, c]) => Y[c * (n + 1) + a] < -1.2)) continue;
      put(i, j), put(i, j + 1), put(i + 1, j + 1), put(i, j), put(i + 1, j + 1), put(i + 1, j);
      // 색은 꼭짓점마다 달리해 칸 무늬가 보이지 않게 한다
      for (const [u, v] of [[i, j], [i, j + 1], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i + 1, j]]) {
        const [px, pz] = [at(u), at(v)];
        const c = lavaDist(px, pz) < 0 ? _mix.set(0xd8502a) : color(px, Math.max(0.8, b.heightAt(px, pz) ?? 0), pz, 0, 0.5);
        cols.push(c.r, c.g, c.b);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  g.computeVertexNormals();
  const m = b.mesh(g, 'std', false);
  m.frustumCulled = false;
  b.object(m);
}

function waters(b) {
  roundSea(b, b.level.def.theme.sky);
  // 용암
  b.liquid({ ...LAVA, x: Z.lake.x, z: Z.lake.z, w: 144, d: 50, y: LAKE_Y, seg: 2, flow: [0.14, 0.03] });
  b.liquid({ ...LAVA, x: VOL.cx, z: VOL.cz, w: 30, d: 30, y: VOL.top - 1.1, seg: 1.6, flow: [0.1, 0.1] });
  const y = CROSS_Y;
  b.liquid({ ...LAVA, shallow: 0xb8461f, x: -46.5, z: VOL.cz, w: 22, d: 16, y, seg: 1.4, flow: [0.3, 0] });
  for (const p of POOLS) b.liquid({ ...SPRING, x: p.x, z: p.z, w: p.r * 2, d: p.r * 2, y: p.y, seg: 1.4 });
  glowingShores(b);
}

/** 용암가를 따라 검은 껍질·노란 테두리·불티 */
function glowingShores(b) {
  const lake = [];
  for (let i = 0; i < 100; i++) {
    const a = (i / 100) * Math.PI * 2;
    const at = (k) => [Z.lake.x + Math.cos(a) * Z.lake.rx * k, Z.lake.z + Math.sin(a) * Z.lake.rz * k];
    lake.push(shoreAt(b, at(0.7), at(1.25), LAKE_Y));
  }
  const circle = (x, z, r, n) =>
    Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * Math.PI * 2) * r, z + Math.sin((i / n) * Math.PI * 2) * r]);
  // 섬 둘레는 용암이 바깥쪽이므로 거꾸로 돈다
  const isle = (x, z, r) => ({ y: LAKE_Y, pts: circle(x, z, r, 26).reverse(), closed: true, flat: LAKE_Y + 0.3 });
  const top = VOL.top - 1.1;
  const pit = Array.from({ length: 40 }, (_, i) => {
    const a = (i / 40) * Math.PI * 2;
    const at = (r) => [VOL.cx + Math.cos(a) * r, VOL.cz + Math.sin(a) * r];
    return shoreAt(b, at(11), at(17), top);
  });
  const bank = (s) =>
    Array.from({ length: 9 }, (_, i) => {
      const x = -56.6 + i * 2.6;
      return shoreAt(b, [x, VOL.cz], [x, VOL.cz + s * 9], CROSS_Y);
    });
  lavaEdges(b, [
    { y: LAKE_Y, pts: lake, closed: true },
    isle(0, 13, 10),
    isle(-40, 12, 6),
    isle(42, 14, 6),
    { y: top, pts: pit, closed: true },
    { y: CROSS_Y, pts: bank(-1), closed: false },
    { y: CROSS_Y, pts: bank(1).reverse(), closed: false },
  ]);
  embers(b, [
    { x: Z.lake.x, z: Z.lake.z + 2, y: LAKE_Y, r: 58, rz: 18, n: 46, h: 13 },
    { x: 0, z: 33, y: LAKE_Y, r: 22, rz: 3, n: 14, h: 8 },
    { x: -46, z: VOL.cz, y: CROSS_Y, r: 9, rz: 6, n: 24, h: 8 },
    { x: VOL.cx, z: VOL.cz, y: top, r: 13, n: 26, h: 11 },
    { x: 0, z: -52, y: 11, r: 22, rz: 9, n: 20, h: 16 },
  ]);
}

/** 화산 둘레와 위 고원 가장자리의 투명 울타리. 떨어지지도, 몰래 들어오지도 못한다 */
function fences(b) {
  const arc = (r, d0, d1, y, h) => {
    const step = 5;
    const w = (2 * Math.PI * r * step) / 360 + 0.6;
    for (let d = d0; d < d1; d += step) {
      const [x, z] = onVol(d + step / 2, r);
      b.wall(x, y, z, w, h, 0.8, ((d + step / 2) * Math.PI) / 180);
    }
  };
  arc(VOL.ring - 1.2, 5, 355, 3, 90);
  arc(56, 168, 300, 14, 40);
  // 가로막는 담: 고원 끝, 그리고 다닐 수 없는 서쪽 바위 선반의 양 끝
  const across = (d, r, y, len) => {
    const [x, z] = onVol(d, r);
    b.wall(x, y, z, 0.8, 34, len, (d * Math.PI) / 180);
  };
  across(-27, 44, 30, 24);
  across(-56, 70, 8, 34);
  across(171, 70, 12, 30);
  // 바닷가 바위 담: 덩굴을 태우지 않고는 넘어갈 수 없다
  for (const line of DIKE)
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1];
      const [bx, bz] = line[i];
      const len = Math.hypot(bx - ax, bz - az) + 1;
      b.wall((ax + bx) / 2, 0, (az + bz) / 2, 0.8, 50, len, Math.atan2(bx - ax, bz - az));
    }
  // 분화구 테두리 바깥. 짚라인을 타는 남쪽만 튼다
  arc(33, -20, 5, 34, 30);
  arc(33, 20, 320, 34, 30);
}
