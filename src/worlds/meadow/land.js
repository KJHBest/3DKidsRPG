// 땅, 길, 물, 가장자리 투명벽, 먼 풍경
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { getMat } from '../../gfx/materials.js';
import * as L from './layout.js';
import * as Land from './model/landmarks.js';

const { smooth, fbm2, noise2, clamp } = LP;
const _c = new THREE.Color();
const _d = new THREE.Color();

/** 구역마다 다른 풀빛 [x, z, 반지름, 밝은 풀, 짙은 풀] */
const TINTS = [
  [0, 148, 60, 0xbfdd86, 0x9acb74],
  [0, 58, 62, 0xb8dc84, 0x94c973],
  [-92, 80, 62, 0xd2e28c, 0xaed07a],
  [-106, 8, 62, 0xdfe08a, 0xbfd076],
  [92, 92, 60, 0xe0dc92, 0xbccd7c],
  [106, 26, 52, 0xd2de8c, 0xafcf7a],
  [-78, 146, 60, 0xb4e0a4, 0x8ccd98],
  [46, -14, 50, 0xa8dca2, 0x82c696],
  [0, -84, 66, 0x8cc796, 0x6cae94],
  [-90, -98, 58, 0xbccb94, 0x98b58a],
  [92, -98, 60, 0x84bfb2, 0x6ca4ae],
  [0, -186, 84, 0xb2dfa8, 0x8dcda4],
  [0, -246, 56, 0xe0e898, 0xbcdc90],
];
const ROCK = [0xf4dfb8, 0xeccba4, 0xe2b79e, 0xd0aaae];
const mixed = TINTS.map(([x, z, r, a, b]) => ({ x, z, r, a: new THREE.Color(a), b: new THREE.Color(b) }));

/** 풀빛: 가까운 구역들의 색을 거리로 섞는다 */
export function grassColor(x, z, out = _c) {
  let sum = 0;
  const k = clamp(fbm2(x * 0.045, z * 0.045, 21, 2) * 0.9 + 0.5);
  out.setRGB(0, 0, 0);
  for (const t of mixed) {
    const w = 1 / (0.04 + ((x - t.x) ** 2 + (z - t.z) ** 2) / (t.r * t.r)) ** 2.4;
    _d.copy(t.a).lerp(t.b, k);
    out.r += _d.r * w;
    out.g += _d.g * w;
    out.b += _d.b * w;
    sum += w;
  }
  return out.multiplyScalar(1 / sum);
}
/** 벼랑 색: 높이마다 크림 → 살구 → 라일락 띠 */
const rockColor = (x, y, z) => ROCK[((Math.floor((y + noise2(x * 0.1, z * 0.1, 3) * 1.6) / 2.4) % 4) + 4) % 4];

function groundColor(x, y, z, slope) {
  if (slope > 0.42) return rockColor(x, y, z);
  const wet = L.streamCut(x, z) > 0.3 || (z < -170 && L.lakeCut(x, z) > 0.3);
  const top = z < -160 ? L.LAKE.y : L.STREAM_Y;
  if (wet && y < top + 0.5) return y < top - 1 ? 0x9fd8c4 : 0xf6e3b0;
  const c = grassColor(x, z);
  if (slope > 0.24) c.lerp(_d.set(0xd8c07a), smooth(0.24, 0.44, slope) * 0.6);
  return c;
}

/** 네모난 광장 대신 둥근 마당들 [x, z, r, 색, 테두리] */
export const YARDS = [
  [0, 58, 15.5, 0xf9dfb4, 0xe9bf90],
  [-24, 58, 10, 0xffd9c2, 0xeab49a],
  [92, 92, 9, 0xf0cf96, 0xd9ad72],
  [2, -80, 9, 0xe8d3b4, 0xc4a894],
  [-90, -98, 15, 0xe6dcc6, 0xc0b2ae],
  [92, -98, 8, 0xc9d6d8, 0x92a8c0],
  [0, -246, 9, 0xffe9c0, 0xf2c49a],
  [-78, 146, 9, 0xf7e2b8, 0xe2c08c],
];
/** 당근 경주장 고리 */
export const TRACK = LP.curve(
  [
    [134, 26],
    [130, 44],
    [112, 50],
    [94, 46],
    [82, 30],
    [84, 12],
    [100, 2],
    [122, 6],
    [134, 26],
  ],
  5,
);

function paths() {
  const layers = [];
  layers.push({
    d: (x, z) => (x > 66 ? LP.distToPath(x, z, TRACK).d - 5 : 99),
    color: 0xd99a72,
    edge: 0xfff0d0,
    edgeW: 1.1,
    seed: 4,
  });
  // 길끼리 만나는 곳에 테두리가 남지 않게 한 층으로 합친다
  const wide = Object.fromEntries(Object.keys(L.PATHS).map((id) => [id, L.pathWidth(id) / 2]));
  const near = L.pathField(wide);
  layers.push({ d: near(true), color: 0xfbe7bf, edge: 0xe8c592, edgeW: 0.7, wob: 0.9, seed: 5, slope: 0.4 });
  layers.push({ d: near(false), color: 0xeedcc2, edge: 0xcbb29c, edgeW: 0.7, wob: 0.9, seed: 6, slope: 0.4 });
  for (const [x, z, r, color, edge] of YARDS) layers.push({ x, z, r, color, edge, edgeW: 0.9, wob: 0.8, seed: 7 });
  return layers;
}

export function buildLand(b) {
  b.terrain({
    x: 0,
    z: -51,
    w: 402,
    d: 534,
    seg: 3,
    seed: 4,
    jitter: 0.03,
    height: (x, z) => (L.outside(x, z) > 58 ? null : L.height(x, z)),
    color: groundColor,
    paint: paths(),
  });
  b.liquid({
    type: 'water',
    x: 0,
    z: -16,
    w: 156,
    d: 62,
    y: L.STREAM_Y,
    shallow: 0x86f0e0,
    deep: 0x35a6dd,
    flow: [-0.45, 0.04],
  });
  b.liquid({
    type: 'water',
    x: 0,
    z: -195.5,
    w: 170,
    d: 36,
    y: L.LAKE.y,
    shallow: 0xa6f7e4,
    deep: 0x45a9e4,
    flow: [0.05, 0.05],
    wave: 0.06,
  });
  walls(b);
  backdrop(b);
}

/** 가장자리와 두 산줄기의 투명벽. 카메라는 지나간다 */
function walls(b) {
  const chain = (pts) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i];
      const [bx, bz] = pts[i + 1];
      const len = Math.hypot(bx - ax, bz - az) + 1.4;
      b.wall((ax + bx) / 2, -10, (az + bz) / 2, len, 130, 1, -Math.atan2(bz - az, bx - ax));
    }
  };
  for (const side of [-1, 1]) {
    const pts = [];
    for (let z = L.Z_NEAR + 5; z > L.Z_FAR - 8; z -= 9) {
      let x = L.halfWidth(z);
      while (L.outside(side * x, z) < 5 && x < 190 && z < L.Z_NEAR && z > L.Z_FAR) x += 0.5;
      pts.push([side * x, z]);
    }
    chain(pts);
  }
  chain([
    [-120, L.Z_NEAR + 4],
    [120, L.Z_NEAR + 4],
  ]);
  chain([
    [-70, L.Z_FAR - 4],
    [70, L.Z_FAR - 4],
  ]);
  for (const r of L.RIDGES) {
    for (const s of [-1, 1]) {
      const pts = [];
      for (let k = r.half + 3.6; k < 175; k += 11) pts.push([r.gap + s * k, L.ridgeZ(r, r.gap + s * k)]);
      chain(pts);
      // 새싹 골 쪽 비탈을 타고 벼랑을 넘지 못하게 발치도 막는다
      if (r === L.RIDGES[1]) chain(pts.map(([x, z]) => [x, z - 8]));
    }
  }
}

/** 안개에 다 묻히지 않는 원경 재질: 멀어도 파스텔 실루엣이 남는다 */
export function mistMat(keep = 0.3, name = 'std') {
  const base = getMat(name);
  const m = base.clone();
  const patch = base.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    patch(sh, r);
    sh.fragmentShader = sh.fragmentShader.replace(
      'f = clamp(max(f, hf), 0.0, 1.0);',
      `f = min(max(f, hf), ${(1 - keep).toFixed(2)});`,
    );
  };
  m.customProgramCacheKey = () => `meadow-mist-${name}-${keep}`;
  return m;
}
const mist = (geo, keep, name) => {
  const m = new THREE.Mesh(geo, mistMat(keep, name));
  m.castShadow = false;
  return m;
};

function backdrop(b) {
  const peaks = [
    [-250, -330, 74, 96, 1],
    [-150, -400, 62, 84, 2],
    [150, -400, 70, 104, 3],
    [262, -300, 74, 80, 4],
    [-300, -150, 70, 70, 5],
    [310, -110, 66, 62, 6],
    [-300, 60, 74, 58, 7],
    [300, 90, 70, 60, 8],
    [-210, 260, 70, 50, 9],
    [200, 270, 74, 56, 10],
    [20, 300, 80, 44, 11],
    [60, -440, 60, 78, 12],
  ];
  const hills = peaks.map(([x, z, r, h, s]) => LP.place(Land.mountain(r, h, s), { x, y: 8, z }));
  b.object(mist(LP.merge(hills), 0.22));
  b.object(mist(LP.place(Land.brokenRainbow(150), { x: 24, y: 2, z: -350 }), 0.5, 'softglow'));
  const islands = [
    [176, 62, 40, 11, 2],
    [-182, 74, -40, 13, 3],
    [150, 80, -190, 12, 4],
    [-150, 92, -230, 14, 5],
    [70, 96, -330, 10, 6],
  ];
  islands.forEach(([x, y, z, r, s], i) => {
    b.object(mist(Land.skyIsland(r, s), 0.42), (dt, t, g, o) => {
      o.position.set(x, y + Math.sin(t * 0.35 + i * 2) * 1.6, z);
      o.rotation.y = t * 0.02 + i;
    });
  });
}
