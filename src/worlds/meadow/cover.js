// 구역을 다 놓은 뒤 빈 땅을 덮는 것: 가장자리 숲, 들꽃과 풀
import * as LP from '../../gfx/lowpoly.js';
import { steep } from './cliffs.js';
import * as L from './layout.js';
import { TRACK, YARDS } from './land.js';
import * as Plants from './model/plants.js';
import { farTreeGeo, isFree, offPath, treeGeo } from './tools.js';

const { place, noise2 } = LP;
/** 바람 기둥으로 떠오르는 곳. 뒤따르는 카메라까지 트여 있어야 한다 */
const openAir = (x, z) => LP.distToPath(x, z, [[-149, 43], ...L.WIND_LIFTS]).d > 10;

/** 가장자리 산비탈 숲. 놀이터 안쪽 빈터에는 무리 지어 몇 그루만 */
export function plantForest(b) {
  const kinds = (z, r) => {
    if (z < -160) return r < 0.42 ? 2 : r < 0.8 ? 0 : 3;
    if (z < -56) return r < 0.72 ? 1 : 0;
    return r < 0.46 ? 0 : r < 0.66 ? 1 : r < 0.84 ? 2 : 3;
  };
  const rim = b.randomPoints([-188, -300, 188, 206], 560, {
    seed: 31,
    minDist: 6,
    scale: [1.7, 3.1],
    ok: (x, z) => {
      const out = L.outside(x, z);
      return out > 5 && out < 38 && steep(b, x, z) < 1.3 && openAir(x, z);
    },
  });
  const inner = b.randomPoints([-146, -262, 146, 166], 150, {
    seed: 57,
    minDist: 5.5,
    scale: [1.3, 2.3],
    ok: (x, z, y) =>
      noise2(x * 0.035, z * 0.035, 77) > 0.3 &&
      L.outside(x, z) < 0 &&
      offPath(x, z, 6) &&
      isFree(x, z, 5) &&
      openAir(x, z) &&
      steep(b, x, z) < 0.6 &&
      dry(x, z, y),
  });
  const crest = L.RIDGES.flatMap((r) =>
    b.randomPoints([-150, r.z - 5, 150, r.z + 5], 46, {
      seed: 12 + r.seed,
      minDist: 5,
      scale: [1.2, 2],
      ok: (x, z) => Math.abs(x - r.gap) > 12 && isFree(x, z, 2) && steep(b, x, z) < 0.9,
    }),
  );
  rim.forEach((p, i) => b.add(place(farTreeGeo(kinds(p.z, p.r), i), { ...p, y: p.y - 0.3 }), { collide: false }));
  crest.forEach((p, i) => b.add(place(farTreeGeo(kinds(p.z, p.r), i), { ...p, y: p.y - 0.3 }), { collide: false }));
  inner.forEach((p, i) => {
    const collider = LP.cyl(0.36 * p.s, 0.42 * p.s, 2.4 * p.s, 6, 0).translate(p.x, p.y - 0.2, p.z);
    b.add(place(treeGeo(kinds(p.z, p.r), i), { ...p, y: p.y - 0.2 }), { collider });
  });
}
const dry = (x, z, y) => y > (z < -165 ? L.LAKE.y : L.STREAM_Y) + 0.5 || (z > -165 && z < -60);

/** 흙 마당과 경주로에는 풀이 나지 않는다 */
const bare = (x, z) =>
  YARDS.some(([a, c, r]) => (x - a) ** 2 + (z - c) ** 2 < (r + 0.8) ** 2) ||
  (x > 68 && z > -12 && z < 62 && LP.distToPath(x, z, TRACK).d < 6.6);

/** 들꽃 군락과 풀. 풀은 뭉쳐 나고, 놀이 마당과 길은 비운다 */
export function carpet(b) {
  // 1m 칸마다 한 번만 따져 두고 풀 수천 포기가 나눠 쓴다
  const memo = new Map();
  const open = (x, z) => {
    const key = Math.round(x) * 1000 + Math.round(z);
    if (!memo.has(key)) {
      const u = Math.round(x);
      const v = Math.round(z);
      memo.set(key, L.outside(u, v) < 6 && !bare(u, v) && steep(b, u, v) < 0.8 ? L.pathDist(u, v, 6) : -1);
    }
    return memo.get(key);
  };
  const ok = (gap, free) => (x, z, y) => open(x, z) > gap && isFree(x, z, free) && dry(x, z, y);
  const cols = [0xf6f0e2, 0xff9d95, 0xffdf74, 0xffc3cd, 0xc7b2f2];
  cols.forEach((c, i) => {
    const g = Plants.daisyPatch(c, i + 1);
    const pts = b.randomPoints([-150, -265, 150, 168], 115, {
      seed: 90 + i,
      scale: [1.2, 2.3],
      minDist: 1.1,
      ok: (x, z, y) => noise2(x * 0.07 + i * 7, z * 0.07, 40 + i) > 0.5 && ok(3.4, 0.4)(x, z, y),
    });
    for (const p of pts) b.add(place(g.clone(), p), { mat: 'foliage', cast: false, sway: 0.35, collide: false });
  });
  const lush = (x, z) => noise2(x * 0.09, z * 0.09, 15) > 0.12;
  const areas = [
    [[-150, -46, 150, 168], 8000, 0x93cc62, 0xe6f3a0, 0.5, 5],
    [[-136, -146, 136, -56], 4500, 0x62b27c, 0xb8e896, 0.6, 6],
    [[-90, -264, 90, -166], 3000, 0x86cc78, 0xe4f8a4, 0.46, 7],
  ];
  for (const [area, count, color, tip, h, seed] of areas) {
    b.grass({ area, count, color, tip, h, seed, ok: (x, z, y) => lush(x, z) && ok(3, 0)(x, z, y) });
  }
}
