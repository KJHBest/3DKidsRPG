// 화산섬의 땅: 색, 길 칠하기, 바다·용암·온천물, 투명 울타리
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { C, LAVA, SPRING } from './palette.js';
import { Z, roadDist, TRACK, POOLS, PIT, VOL, LAKE_Y, SEA_Y, onVol, volPolar, highRoad } from './layout.js';
import { DIKE, height, shoreDist, beachness } from './height.js';

const { smooth, noise2, fbm2 } = LP;
const col = (hex) => new THREE.Color(hex);

/** 구역마다 [평지, 평지 얼룩, 비탈, 비탈 윗띠] */
const TONES = {
  base: [0x9583b4, 0xa996c0, 0x6d5a9c, 0xa58fc0],
  beach: [0x6b6892, 0x7d7aa2, 0x5a4d86, 0x9485b4],
  village: [0xc79a9c, 0xd9b0a4, 0x7c5a90, 0xc09aa8],
  spring: [0xe2dccb, 0xb9dcc4, 0xc2a4ae, 0xf4ecd8],
  mine: [0x7a6cc0, 0x8f80d2, 0x5a4aa0, 0xa594e0],
  nest: [0xd8b070, 0xe4c684, 0xa06c72, 0xe0b884],
  geyser: [0xe4dac8, 0xb4dcd8, 0xc99a86, 0xf2e6d0],
  forest: [0x7d6c98, 0x96749a, 0x5f4c84, 0xa88cb0],
  race: [0x5f6292, 0x7276a6, 0x4b4a7c, 0x8a8cba],
  volcano: [0x9a6490, 0xb0749a, 0x6e4274, 0xc088a4],
};
const TONE = Object.fromEntries(Object.entries(TONES).map(([k, v]) => [k, v.map(col)]));
const HOT = col(0xb8443f);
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
  if (!steep) return _c;
  // 화산 절벽은 아래쪽이 용암빛으로 달아오르고, 위쪽은 밝은 재가 앉는다
  const { r, deg } = volPolar(x, z);
  if (r < VOL.ring + 6) {
    _c.lerp(HOT, smooth(12, 3, y) * 0.45);
    _c.lerp(_mix.set(0xd69aa6), smooth(28, 44, y) * 0.55);
    if (r < 33 && y < 35.6) _c.set(0xc8503c);
    if (Math.abs(deg) < 40) _c.lerp(_mix.set(0x8a5484), 0.5);
  }
  return _c;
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
  out.push({ d: roadDist, color: C.path, edge: C.pathEdge, edgeW: 1.1, wob: 0.7, slope: 0.4 });
  out.push({ pts: TRACK, w: 8.5, color: 0x8f94c6, edge: 0xffb27a, edgeW: 0.9, wob: 0 });
  out.push(spot(0, Z.village.z, 23, 0xf0d2c4, { edge: 0xc78a86, edgeW: 1.5, wob: 0.4 }));
  out.push(spot(0, Z.village.z, 9, 0xf8e2cc, { edge: 0xe0a07a, wob: 0 }));
  return out;
}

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
  waters(b);
  fences(b);
}

function waters(b) {
  // 바다는 섬 둘레 네 조각(가운데는 용암이라 비워 둔다)
  const sea = {
    type: 'water',
    y: SEA_Y,
    shallow: 0x5fd8d8,
    deep: 0x2c4fa8,
    foam: 0xdff4ff,
    seg: 7,
    flow: [0.12, 0.06],
  };
  const inner = 150;
  const outer = 420;
  const mid = (inner + outer) / 2;
  const side = outer - inner;
  b.liquid({ ...sea, x: 0, z: mid, w: outer * 2, d: side });
  b.liquid({ ...sea, x: 0, z: -mid, w: outer * 2, d: side });
  b.liquid({ ...sea, x: mid, z: 0, w: side, d: inner * 2 });
  b.liquid({ ...sea, x: -mid, z: 0, w: side, d: inner * 2 });
  // 용암
  b.liquid({ ...LAVA, x: Z.lake.x, z: Z.lake.z, w: 144, d: 50, y: LAKE_Y, seg: 2, flow: [0.14, 0.03] });
  b.liquid({ ...LAVA, x: VOL.cx, z: VOL.cz, w: 30, d: 30, y: VOL.top - 1.1, seg: 1.6, flow: [0.1, 0.1] });
  const y = highRoad(270) - 1;
  b.liquid({ ...LAVA, x: -46.5, z: VOL.cz, w: 22, d: 16, y, seg: 1.4, flow: [0.5, 0] });
  for (const p of POOLS) b.liquid({ ...SPRING, x: p.x, z: p.z, w: p.r * 2, d: p.r * 2, y: p.y, seg: 1.4 });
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
