// 섬 전체의 잔풀·자갈·작은 수정과, 바다 건너 원경
import * as LP from '../../gfx/lowpoly.js';
import * as THREE from 'three';
import { C } from './palette.js';
import { POOLS, TRACK, TREE, Z, roadDist, volPolar } from './layout.js';
import { zoneAt } from './ground.js';
import { glowVeins } from './fx.js';
import { hexColumns, mintCrystal } from './models/nature.js';

/** 놀거리·기구·트랙이 차지한 자리 [x, z, 반지름]. 풀과 돌이 뚫고 나오지 않게 비운다 */
function taken(b) {
  const out = [[Z.village.x, Z.village.z, 25], [TREE.x, TREE.z, 4], ...POOLS.map((p) => [p.x, p.z, p.r + 1.4])];
  for (const e of b.level.entities) {
    if (!e.pos?.isVector3) continue;
    out.push([e.pos.x, e.pos.z, Math.min(5, (e.reach ?? 1.4) + 0.8)]);
    if (e.need0 !== undefined) out.push([e.mid.x, e.mid.z, Math.min(9, e.area * 0.6)]);
  }
  for (const r of b.level.rideList) for (const q of r.pads) out.push([q.p.x, q.p.z, 4.5]);
  return out;
}
/** 평평하고 비어 있는 자리인지 묻는 함수를 만든다 */
function openSpot(b) {
  const cells = new Map();
  const key = (x, z) => Math.floor(x / 10) * 1000 + Math.floor(z / 10);
  for (const t of taken(b))
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++) {
        if (Math.max(Math.abs(i), Math.abs(j)) * 10 > t[2] + 10) continue;
        const k = key(t[0] + i * 10, t[1] + j * 10);
        if (!cells.has(k)) cells.set(k, []);
        cells.get(k).push(t);
      }
  const free = (x, z) => !cells.get(key(x, z))?.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r);
  const flat = (x, z, y) =>
    [
      [1.4, 0],
      [-1.4, 0],
      [0, 1.4],
      [0, -1.4],
    ].every(([dx, dz]) => {
      const h = b.heightAt(x + dx, z + dz);
      return h != null && Math.abs(h - y) < 0.8;
    });
  return (road) => (x, z, y) => {
    if (y < 1.2 || !free(x, z)) return false;
    const lake = Math.hypot((x - Z.lake.x) / Z.lake.rx, (z - Z.lake.z) / Z.lake.rz);
    if (lake < 1.04 || volPolar(x, z).r < 27) return false;
    if (Math.hypot(x - Z.race.x, z - Z.race.z) < 46 && LP.distToPath(x, z, TRACK).d < 6) return false;
    return roadDist(x, z) > road && flat(x, z, y);
  };
}
/** 뭉치게 하는 무늬: 넓은 여백과 우거진 자리를 나눈다 */
const clump = (x, z, seed, cut) => LP.noise2(x * 0.045, z * 0.045, seed) > cut;

/** 구역마다 다른 풀 */
const GRASS = [
  { area: [-60, 40, 60, 126], count: 2200, color: 0xa05a5c, tip: 0xffb884, h: 0.5 },
  { area: [-178, 8, -86, 100], count: 2600, color: 0x3f9a8a, tip: 0xb8f0c0, h: 0.6 },
  { area: [-178, -150, -88, -22], count: 2800, color: 0xc08a4a, tip: 0xffe69a, h: 0.7 },
  { area: [78, 100, 176, 180], count: 2200, color: 0xa03c38, tip: 0xffa050, h: 0.55 },
  { area: [-176, 104, -62, 182], count: 1500, color: 0x34406e, tip: 0x7c90d8, h: 0.5 },
  { area: [84, -150, 176, -24], count: 1200, color: 0x6ab8a8, tip: 0xe8fff0, h: 0.45 },
  { area: [84, -10, 178, 96], count: 1500, color: 0x3c44a0, tip: 0xa8a0ff, h: 0.5 },
  { area: [-80, -190, 80, -36], count: 2000, color: 0x8a3f6c, tip: 0xffa070, h: 0.5 },
];

export function groundCover(b) {
  const spot = openSpot(b);
  const ok = spot(2.4);
  GRASS.forEach((g, i) => b.grass({ ...g, seed: 5 + i, ok: (x, z, y) => clump(x, z, 6 + i, 0.02) && ok(x, z, y) }));

  const all = [-184, -184, 184, 180];
  const far = spot(4);
  const pts = b.randomPoints(all, 420, {
    ok: (x, z, y) => clump(x, z, 41, 0.18) && far(x, z, y),
    minDist: 3,
    seed: 4,
    scale: [0.5, 1.5],
  });
  // 돌무더기도 구역마다 다르다: 수정은 광산·온천, 주상절리는 바닷가·화산
  const kinds = { rock: [], hex: [], mint: [], violet: [], ochre: [], glass: [], ash: [] };
  for (const p of pts) {
    const zone = zoneAt(p.x, p.z);
    const k = p.r < 0.5 ? null : { beach: 'hex', volcano: 'hex', mine: p.r > 0.75 ? 'mint' : 'violet', spring: 'mint', nest: 'ochre', geyser: 'ochre', race: 'glass', forest: 'ash' }[zone];
    kinds[k ?? (zone === 'race' ? 'glass' : zone === 'forest' ? 'ash' : zone === 'nest' ? 'ochre' : 'rock')].push(p);
  }
  const near = { cast: true, far: 74 };
  b.scatter(LP.rock(0.7, C.basalt, { seed: 2, top: 0xc4a4cc }), kinds.rock, near);
  b.scatter(hexColumns({ h: 1.3, r: 0.42, n: 7, seed: 12, color: 0x453a58, top: 0x7c6a88 }), kinds.hex, near);
  b.scatter(LP.rock(0.7, 0xc08444, { seed: 5, top: 0xf6dca0 }), kinds.ochre, near);
  b.scatter(LP.rock(0.7, 0x2c3052, { seed: 9, top: 0x8f9ae0 }), kinds.glass, near);
  b.scatter(LP.rock(0.6, 0x4a3448, { seed: 8, top: 0xb85c44 }), kinds.ash, near);
  b.scatter(mintCrystal({ h: 0.95, n: 4, seed: 9 }), kinds.mint, { mat: 'softglow', far: 80 });
  b.scatter(mintCrystal({ h: 1.1, n: 4, seed: 5, color: C.violet, top: C.violetTop, dark: C.violetDark }), kinds.violet, {
    mat: 'softglow',
    far: 80,
  });
  const bloom = b.randomPoints(all, 260, {
    ok: (x, z, y) => clump(x, z, 77, 0.3) && ok(x, z, y),
    minDist: 1.3,
    seed: 14,
  });
  const flower = (color, center) => LP.flower({ color, center, stem: 0x5a4a86, h: 0.6, r: 0.22 });
  b.scatter(
    flower(0xff9a5a, 0xffe8a0),
    bloom.filter((p) => p.r < 0.5),
    { far: 64 },
  );
  b.scatter(
    flower(0x7fe6da, 0xffffff),
    bloom.filter((p) => p.r >= 0.5),
    { far: 64 },
  );
}

/** 엄마 화산 얼굴 둘레의 벽을 타고 내려오는 용암 금. 얼굴(가운데 폭 34m)은 비켜 간다 */
function faceCracks(b) {
  const R = LP.rng(31);
  const onWall = (x, y) => {
    let [lo, hi] = [-44, -84];
    if ((b.heightAt(x, hi) ?? 0) < y) return null;
    for (let i = 0; i < 10; i++) {
      const m = (lo + hi) / 2;
      if ((b.heightAt(x, m) ?? 0) > y) hi = m;
      else lo = m;
    }
    return [x, y, hi];
  };
  const out = [];
  const run = (x, y, down, lean, w) => {
    const pts = [];
    for (let k = 0; k <= down; k += 1.1) {
      const p = onWall(x, y - k);
      if (p) pts.push(p);
      x += lean + R.range(-0.8, 0.8);
      if (w > 0.3 && k > 3 && R() < 0.22) run(x, y - k, down * 0.35, lean + (R() < 0.5 ? 0.8 : -0.8), w * 0.55);
    }
    if (pts.length > 3) out.push({ pts, w });
  };
  for (const [x, y, down, lean] of [
    [-19, 33, 20, -0.12],
    [19.5, 34, 21, 0.1],
    [-27, 28, 14, -0.1],
    [28, 29, 15, 0.12],
    [-8, 19, 7, -0.25],
    [9, 19.5, 7.5, 0.2],
    [0.5, 18, 6, 0.05],
  ])
    run(x, y, down, lean, 0.46);
  return out;
}

/** 땅에 난 빛나는 금: 구역마다 색이 다르다 [x, z, 길이, 방향] */
export function veins(b, roads) {
  const lava = [
    [-40, 146, 16, 0.4],
    [-28, 134, 12, 2],
    [30, 160, 14, 1.2],
    [44, 138, 16, 3.6],
    [22, 138, 10, 5],
    [-52, 160, 12, 2.6],
    [96, 150, 16, 0.6],
    [128, 134, 14, 2.4],
    [110, 118, 14, 4.2],
    [140, 160, 14, 1],
    [104, 166, 14, 2.9],
    [150, 124, 12, 5.4],
    [-122, 154, 12, 0.3],
    [-112, 138, 8, 4],
    [-164, 146, 14, 1.4],
    [-94, 172, 14, 2.2],
    [-70, 140, 14, 5.6],
    [-140, 118, 12, 0.9],
    [-60, 48, 14, 1],
    [58, 44, 12, 4],
    [-52, 92, 14, 2.6],
    [52, 100, 14, 0.4],
    [-50, -24, 10, 1.6],
    [50, -28, 10, 4.6],
    [-24, -48, 12, 2.2],
    [46, -58, 12, 0.6],
    [66, -90, 12, 0],
    [40, -166, 12, 2],
    [6, -168, 12, 1.2],
    [-30, -146, 10, 3],
  ];
  const crystal = [
    [124, 58, 10, 0.4],
    [146, 62, 12, 2],
    [150, 80, 14, 4],
    [100, 40, 10, 5],
    [160, 20, 12, 1.4],
    [112, 84, 12, 3.1],
  ];
  const spring = [
    [-124, 74, 12, 1],
    [-142, 96, 12, 3],
    [-104, 40, 10, 5],
    [104, -58, 10, 1.4],
    [128, -78, 12, 0.2],
    [150, -88, 10, 4],
    [120, -108, 12, 2.6],
  ];
  glowVeins(b, [
    { list: lava, tones: [0xffc05a, 0xff6a2a], rim: 0x55304a, roads, walls: faceCracks(b) },
    { list: crystal, tones: [0xe0c0ff, 0xa06af0], rim: 0x3f3a8c },
    { list: spring, tones: [0xd0fff4, 0x4fd8c8], rim: 0xc99a72 },
  ]);
}

/** 바다 건너의 뾰족섬과 작은 화산들. 안개에 잠긴 실루엣 */
export function horizon(b) {
  const R = LP.rng(77);
  const parts = [];
  const spire = (x, z, r, h, seed) => {
    const shape = [
      [1.3, 0],
      [0.92, 0.2],
      [0.64, 0.5],
      [0.4, 0.8],
      [0.26, 1],
      [0.01, 0.94],
    ].map(([a, k]) => new THREE.Vector2(a * r, k * h));
    const g = LP.roughen(new THREE.LatheGeometry(shape, 9), r * 0.09, seed);
    parts.push(LP.place(LP.paint(g, 0x5f55a8, { top: 0xc79ad0, jitter: 0.05 }), { x, y: -3, z }));
  };
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + R.range(-0.08, 0.08);
    const d = R.range(255, 320);
    const h = R.range(16, 46) * (i % 4 ? 1 : 1.5);
    spire(Math.sin(a) * d, Math.cos(a) * d, h * R.range(0.42, 0.7), h, i);
    if (i % 3 === 0) spire(Math.sin(a + 0.09) * (d - 22), Math.cos(a + 0.09) * (d - 22), 7, h * 0.4, i + 40);
  }
  // 바닷가 가까이 솟은 주상절리 섬
  for (const [x, z, h, r] of [
    [-206, 150, 14, 2.4],
    [-214, 20, 18, 2.6],
    [208, 90, 16, 2.4],
    [206, -40, 20, 2.8],
    [-60, 214, 12, 2.2],
    [78, 212, 15, 2.4],
    [-120, -206, 18, 2.6],
    [96, -210, 16, 2.4],
  ])
    parts.push(LP.place(hexColumns({ h, r, n: 13, seed: Math.round(h) }), { x, y: -4, z }));
  // 작은 이웃 화산: 꼭대기가 빨갛게 빛난다
  const lavaTops = [];
  for (const [x, z, s] of [
    [-250, -200, 1],
    [240, -230, 1.3],
    [270, 60, 0.9],
  ]) {
    const cone = LP.roughen(new THREE.CylinderGeometry(9 * s, 44 * s, 52 * s, 12, 3).translate(0, 26 * s, 0), 2 * s, 5);
    const lava = LP.cyl(8 * s, 6 * s, 1, 10, 0xff8a4a).translate(0, 52 * s, 0);
    parts.push(LP.place(LP.paint(cone, 0x6a5ab0, { top: 0xd68aa0 }), { x, y: -4, z }));
    lavaTops.push(LP.place(lava, { x, y: -4, z }));
  }
  const m = b.mesh(LP.merge(parts), 'std', false);
  m.receiveShadow = false;
  b.object(m);
  b.object(b.mesh(LP.merge(lavaTops), 'softglow', false));
}
