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
  [0, 148, 60, 0xb4de84, 0x8fcb74],
  [0, 58, 62, 0xb0dc84, 0x8cc874],
  [-92, 80, 62, 0xc0e288, 0x98cf7a],
  [-106, 8, 62, 0xc2e07a, 0x94cc6c],
  [92, 92, 60, 0xc2e08a, 0x9bcd78],
  [106, 26, 52, 0xa8dc88, 0x82c876],
  [-78, 146, 60, 0xaee2a6, 0x84cc98],
  [46, -14, 50, 0xa2dca4, 0x7ac696],
  [0, -84, 66, 0x86c796, 0x64ac92],
  [-90, -98, 58, 0xaccd98, 0x86b48a],
  [92, -98, 60, 0x78c4b8, 0x5ea0b0],
  [0, -186, 84, 0xaadfaa, 0x82cda4],
  [0, -246, 56, 0xd4e898, 0xaedc90],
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
const BAND = 3.2;
const strata = (x, y, z) => (y + noise2(x * 0.1, z * 0.1, 3) * 1.6) / BAND;
const rockColor = (x, y, z) => ROCK[((Math.floor(strata(x, y, z)) % 4) + 4) % 4];

/** 3m 격자의 땅 높이. 지형과 벼랑 무늬가 같은 표를 나눠 쓴다 */
const GRID = 3;
let heights = new Map();
function ground(x, z) {
  const key = Math.round(x / GRID) * 4096 + Math.round(z / GRID);
  let y = heights.get(key);
  if (y === undefined) heights.set(key, (y = L.outside(x, z) > 45 ? null : L.height(x, z)));
  return y;
}
const slopeAt = (x, z) => {
  const [a, c, d, e] = [ground(x + GRID, z), ground(x - GRID, z), ground(x, z + GRID), ground(x, z - GRID)];
  if (a == null || c == null || d == null || e == null) return 0;
  const g = Math.hypot(a - c, d - e) / (GRID * 2);
  return 1 - 1 / Math.sqrt(1 + g * g);
};

function groundColor(x, y, z, slope) {
  if (slope > 0.42) return rockColor(x, y, z);
  const wet = L.streamCut(x, z) > 0.3 || (z < -170 && L.lakeCut(x, z) > 0.3);
  const top = z < -160 ? L.LAKE.y : L.STREAM_Y;
  if (wet && y < top + 0.5) return y < top - 1 ? 0x9fd8c4 : 0xf6e3b0;
  const c = grassColor(x, z);
  if (slope > 0.24) c.lerp(_d.set(0xb9cf7c), smooth(0.24, 0.44, slope) * 0.55);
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

/** 벼랑 띠: 삼각형마다 다른 색 대신 등고선을 따라 켜켜이 끊긴다. 걸어 다니는 곳에서 보이는 벼랑에만 */
function cliffBands() {
  return ROCK.map((color, j) => ({
    d: (x, z) => {
      if (L.outside(x, z) > 15 || slopeAt(x, z) < 0.26) return 2;
      const s = strata(x, ground(x, z) ?? 0, z) - j;
      const k = s - Math.floor(s / 4) * 4; // 0..4, 이 띠는 0..1
      return (k < 2.5 ? Math.abs(k - 0.5) - 0.5 : 4.5 - k - 0.5) * BAND;
    },
    color: (x, y, z, slope) => (slope > 0.42 ? color : groundColor(x, y, z, slope)),
    slope: 2,
  }));
}
/** 넓은 풀밭이 한 색으로 비지 않게: 구름 그림자 같은 짙은 얼룩, 햇살 받은 밝은 얼룩, 꽃물 든 자리 */
function meadows() {
  const shade = (k, to, mix) => (x, y, z, slope) => {
    const base = _c.set(groundColor(x, y, z, slope));
    return base.lerp(_d.set(to), mix).multiplyScalar(k);
  };
  const blob = (f, seed, cut, m) => (x, z) =>
    L.outside(x, z) > 6 ? 9 : (cut - noise2(x * f, z * f, seed) - noise2(x * f * 2.3, z * f * 2.3, seed + 3) * 0.35) * m;
  const flower = (list) => (x, z) => {
    let d = 30;
    for (const [a, c, r] of list) d = Math.min(d, Math.hypot(x - a, z - c) - r);
    return d + noise2(x * 0.16, z * 0.16, 9) * 2.4;
  };
  return [
    { d: blob(0.026, 61, 0.22, 26), color: shade(0.93, 0x5fb884, 0.3), slope: 0.3 },
    { d: blob(0.034, 83, 0.34, 22), color: shade(1.02, 0xe6f0a0, 0.38), slope: 0.3 },
    { d: flower(PINKS), color: shade(1, 0xffb8c4, 0.42), slope: 0.36 },
    { d: flower(GOLDS), color: shade(1, 0xffe07a, 0.5), slope: 0.36 },
  ];
}
/** 꽃물 든 땅 [x, z, r]: 분홍과 노랑 */
const PINKS = [
  [-70, 82, 8],
  [-100, 104, 8],
  [-22, 118, 7],
  [18, 126, 6],
  [-60, 116, 6],
  [-150, 24, 7],
  [-128, 0, 7],
  [138, 92, 7],
  [40, -176, 6],
  [-34, -178, 6],
];
const GOLDS = [
  [-92, 58, 8],
  [-114, 72, 6],
  [12, 116, 6],
  [-122, 34, 8],
  [-140, -10, 6],
  [142, 48, 9],
  [138, 6, 7],
  [60, 128, 6],
  [108, 26, 9],
];
/** 두 톤 잔디 줄무늬: 마당 둘레를 갓 깎은 잔디밭처럼 [x0, z0, x1, z1, 방향] */
const LAWNS = [
  [66, 62, 132, 118, 0],
  [90, 8, 126, 44, 1],
  [-40, 26, 40, 90, 1],
];
function lawns() {
  const dist = (x, z) => {
    let d = 9;
    for (const [x0, z0, x1, z1, dir] of LAWNS) {
      const box = Math.max(x0 - x, x - x1, z0 - z, z - z1) + noise2(x * 0.09, z * 0.09, 4) * 4;
      const u = dir ? x : z;
      const wave = Math.abs((((u / 6) % 2) + 2) % 2 - 1) * 6 - 3; // 6m 너비 줄
      d = Math.min(d, Math.max(box, wave));
    }
    return d;
  };
  const color = (x, y, z, slope) => _c.set(groundColor(x, y, z, slope)).lerp(_d.set(0x74c47c), 0.42);
  return [{ d: dist, color, slope: 0.2 }];
}

function paths() {
  const layers = [...cliffBands(), ...meadows(), ...lawns()];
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
  heights = new Map();
  b.terrain({
    x: 0,
    z: -51,
    w: 402,
    d: 534,
    seg: 3,
    seed: 4,
    jitter: 0.03,
    height: ground,
    far: true,
    // 땅 그림자는 끈다: 비탈의 어두움은 빛의 각도로 충분하고, 벼랑에는 바위 옷이 따로 그림자를 낸다
    cast: false,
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
  b.object(mist(LP.merge(hills), 0.26));
  b.object(mist(farHills(), 0.36));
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

/** 지형이 끝나는 곳 바깥을 두르는 야트막한 언덕. 열기구에서 내려다봐도 땅이 하늘에서 뚝 끊기지 않는다 */
function farHills() {
  const N = 72;
  const rows = [
    [0, 8],
    [44, 34],
    [84, 22],
    [150, 40],
    [230, 0],
  ];
  // 지형 테두리 바로 안쪽에서 시작하는 고리: 가운데에서 바깥으로 걸어 나가며 테두리를 찾는다
  const edge = Array.from({ length: N }, (_, i) => {
    const a = (i / N) * Math.PI * 2;
    let r = 40;
    while (r < 400 && L.outside(Math.cos(a) * r, -51 + Math.sin(a) * r) < 32) r += 4;
    return [Math.cos(a), Math.sin(a), r];
  });
  const at = (k, i) => {
    const [x, z, r] = edge[i % N];
    const [out, h] = rows[k];
    const wave = noise2(x * 3 + k * 5, z * 3, 41) * 14 + noise2(x * 8, z * 8 + k * 3, 42) * 6;
    return [x * (r + out), h + (k ? wave : 0), z * (r + out) - 51];
  };
  const pos = [];
  for (let k = 0; k < rows.length - 1; k++) {
    for (let i = 0; i < N; i++) {
      const [a, c, d, e] = [at(k, i), at(k, i + 1), at(k + 1, i), at(k + 1, i + 1)];
      pos.push(...a, ...c, ...d, ...c, ...e, ...d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return LP.paint(g, 0x8fcf9a, { top: 0xbfe39a, jitter: 0.07, seed: 6 });
}
