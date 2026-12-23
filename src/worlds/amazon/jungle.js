// 정글다운 빽빽함: 길 양옆의 초록 벽, 길 위로 맞닿은 나무 문, 바닥의 낙엽.
// 모두 청크로 합쳐지므로 드로우콜은 거의 늘지 않는다. 놀이·코인·놀이기구 길은 알아서 비켜 간다
import * as LP from '../../gfx/lowpoly.js';
import * as L from './layout.js';
import { hangingVines } from './plants.js';
import { grove } from './paint.js';
import { P, TAU, blade, blob, geoFrom, limb } from './shape.js';
import { LEAF, free, plant, post } from './kit.js';
import { banana } from './trees.js';
import { parasol } from './blooms.js';

/** 칸으로 나눈 점 목록: near(x, z) 가 가까운 것만 돌려준다 */
class Dots {
  constructor(size = 12) {
    this.size = size;
    this.map = new Map();
  }
  add(x, z, r, y = 0) {
    const k = Math.floor(x / this.size) + '|' + Math.floor(z / this.size);
    if (!this.map.has(k)) this.map.set(k, []);
    this.map.get(k).push([x, z, r, y]);
  }
  some(x, z, test) {
    const [i, j] = [Math.floor(x / this.size), Math.floor(z / this.size)];
    for (let u = i - 1; u <= i + 1; u++) for (let v = j - 1; v <= j + 1; v++) if (this.map.get(u + '|' + v)?.some(test)) return true;
    return false;
  }
}
/** 비워 둘 자리: 만질 것, 코인, 놀이기구가 지나는 길 */
export function survey(b) {
  const toys = new Dots();
  const air = new Dots();
  for (const e of b.level.entities) if (e.pos?.isVector3) {
    toys.add(e.pos.x, e.pos.z, 3.4);
    if (e.need0 && e.mid) toys.add(e.mid.x, e.mid.z, Math.min(e.area ?? 8, 12)); // 미니게임 마당
  }
  // 공룡이 발판을 밟고 점프대로 달리는 길
  for (let x = 98; x < 136; x += 5) toys.add(x, -116, 4);
  // 길에서 공룡 뼈대가 훤히 보이게
  for (const [x, z] of [[122, -132], [129, -137], [135, -127]]) toys.add(x, z, 7);
  for (const [x, , z] of b.coinPts) toys.add(x, z, 1.3);
  for (const r of b.level.rideList ?? []) {
    const pts = r.track?.P ?? [];
    for (let i = 0; i < pts.length; i += 3) air.add(pts[i].x, pts[i].z, 0, pts[i].y);
  }
  return {
    block: (x, z, r) => toys.add(x, z, r),
    /** 바닥에 pad 만큼 두고 심어도 되는가 */
    open: (x, z, pad = 0) => !toys.some(x, z, ([ex, ez, r]) => (ex - x) ** 2 + (ez - z) ** 2 < (r + pad) ** 2),
    /** 높이 y0~y1, 반지름 r 짜리 나무가 놀이기구 길에 걸리는가 */
    flies: (x, z, r, y0, y1) =>
      air.some(x, z, ([ax, az, , ay]) => ay > y0 - r && ay < y1 + r && (ax - x) ** 2 + (az - z) ** 2 < r * r),
  };
}

// ───────────────── 초록 벽 ─────────────────
/** 구역마다 다른 잎 빛깔: [짙은 잎, 밝은 끝, 짙은 잎2, 밝은 끝2, 꽃] */
const HUES = [
  [0x1f7a48, 0x7fd062, 0x2c8f4c, 0xa8e070, 0xff5f9e],
  [0x2b8a3e, 0xa4dc5c, 0x1f7a52, 0x74cc74, 0xff9a3c],
  [0x176a6c, 0x5fc8a8, 0x2a7f88, 0x86dcc4, 0xb487f0],
  [0x7a8a34, 0xd8d468, 0x9a7c30, 0xf0c060, 0xff7a4a],
];
const hueAt = (x, z) => {
  if (L.cliffD(x, z) > 4) return x > 30 ? 3 : 2;
  if (x > 58 && z > 38) return 2;
  return LP.noise2(x * 0.04, z * 0.04, 77) > 0 ? 0 : 1;
};
/** 무릎~어깨 높이의 잎 무더기 넷: 넓은 잎, 고사리, 덤불, 큰 부채잎 */
function clumps([dark, tip, dark2, tip2, bloom], seed) {
  const R = LP.rng(seed);
  const fan = (n, o) =>
    Array.from({ length: n }, (_, i) =>
      LP.place(blade({ seg: 3, seed: i, ...o, len: o.len * R.range(0.8, 1.15) }), { ry: (i / n) * TAU + R() * 0.7, y: o.y ?? 0 }),
    );
  const lump = (r, x, z, sy, hex, top) =>
    LP.paint(LP.roughen(LP.ico(r, 0, hex).scale(1, sy, 1), r * 0.12, seed).translate(x, r * sy * 0.6, z), hex, { top, topMix: 0.8, jitter: 0.1, seed });
  return [
    LP.merge(fan(6, { len: 1.7, w: 0.52, arch: 1.9, droop: 0.9, tipPow: 0.6, base: 0.2, color: dark, top: tip })),
    LP.merge([...fan(6, { len: 1.9, w: 0.3, arch: 1.3, droop: 1.1, color: dark2, top: tip2 }), lump(0.7, 0.3, -0.2, 0.7, dark, dark2)]),
    LP.merge([
      lump(1.15, -0.4, 0, 0.85, dark, tip),
      lump(0.85, 0.9, 0.3, 0.8, dark2, tip2),
      ...[0, 1, 2, 3].map((i) => LP.place(LP.cone(0.16, 0.3, 4, bloom, { top: 0xfff0c8 }), { x: Math.cos(i * 1.9) * 0.8 - 0.1, y: 1.2 - i * 0.14, z: Math.sin(i * 1.9) * 0.7, rx: i })),
    ]),
    LP.merge([
      ...fan(4, { len: 1.5, w: 0.62, arch: 2.9, droop: 0.7, tipPow: 0.5, base: 0.24, color: dark2, top: tip }),
      ...fan(3, { len: 1.3, w: 0.4, arch: 0.9, droop: 0.8, color: dark, top: tip2 }),
    ]),
  ];
}
/** 길을 따라 일정한 걸음으로 자리를 낸다: fn(x, z, 길 방향의 옆 벡터) */
function stroll(path, step, fn) {
  let left = step / 2;
  for (let i = 1; i < path.length; i++) {
    const [ax, az] = path[i - 1];
    const [dx, dz] = [path[i][0] - ax, path[i][1] - az];
    const d = Math.hypot(dx, dz);
    if (d < 1e-3) continue;
    for (; left < d; left += step) fn(ax + (dx * left) / d, az + (dz * left) / d, -dz / d, dx / d);
    left -= d;
  }
}
const roadsAll = () => [...Object.values(L.ROADS), ...L.HIGHROADS].map((parts) => parts.flatMap((p) => p.seg));
const pathD = (x, z) => Math.min(L.roadD(x, z), L.cliffD(x, z) > 2 ? L.highRoadD(x, z) : 99);

function walls(b, site) {
  const looks = HUES.map((h, i) => clumps(h, i + 21));
  const R = LP.rng(2024);
  for (const road of roadsAll()) {
    stroll(road, 2.55, (x, z, sx, sz) => {
      for (const side of [-1, 1]) {
        // 25m쯤마다 벽이 트여 안쪽 풍경이 보인다
        const thick = LP.noise2((x + side * 40) * 0.075, (z - side * 40) * 0.075, 33);
        if (thick < -0.34) continue;
        for (const row of thick > 0.05 ? [0, 1] : [0]) {
          const off = side * (2.7 + 1.5 + row * 2 + R() * 1.3);
          const px = x + sx * off + R.range(-0.7, 0.7);
          const pz = z + sz * off + R.range(-0.7, 0.7);
          const [k, s, ry] = [R(), R.range(0.8, 1.15) * (row ? 1.25 : 0.95), R() * TAU];
          if (Math.abs(px) > 158 || pz < -176 || pathD(px, pz) < 1.15 || !free(px, pz, 1) || !site.open(px, pz)) continue;
          const set = looks[hueAt(px, pz)];
          // 뒷줄일수록 키 큰 잎, 앞줄에는 고사리와 덤불
          const kind = row ? (k < 0.45 ? 3 : k < 0.75 ? 0 : 2) : k < 0.4 ? 1 : k < 0.72 ? 0 : 2;
          b.prop(set[kind], { x: px, z: pz, ry, s }, LEAF);
        }
      }
    });
  }
}

// ───────────────── 들판의 작은 숲섬 ─────────────────
/** 트인 들판 [x, z, 반지름, 개수]. 놀이 사이사이에 키 작은 숲이 무리 지어 앉는다 */
const FIELDS = [
  [-108, -122, 34, 15],
  [110, -120, 36, 14],
  [2, 132, 26, 8],
  [0, -150, 24, 6],
  [-112, 96, 40, 9],
];
function thickets(b, site) {
  const looks = HUES.map((h, i) => clumps(h, i + 61));
  const heroes = [
    banana({ seed: 3, h: 3.2, n: 6 }),
    banana({ seed: 4, h: 4, len: 3.6, n: 6 }),
    parasol({ seed: 5, h: 4.4, r: 2.1, color: 0x9a6fd0, top: 0xe4c4ff }),
    banana({ seed: 6, h: 2.8, n: 6 }),
  ];
  FIELDS.forEach(([fx, fz, r, n], f) => {
    const ok = (x, z) => {
      const y = b.heightAt(x, z) ?? 0;
      return (
        Math.hypot(x - fx, z - fz) < r &&
        pathD(x, z) > 3.4 &&
        free(x, z, 3, false) &&
        Math.hypot(x + 112, z - 100) > 17 && // 온실
        site.open(x, z, 1.6) &&
        !site.flies(x, z, 3.5, y, y + 5)
      );
    };
    const R = LP.rng(f + 300);
    const spots = b.randomPoints([fx - r, fz - r, fx + r, fz + r], n, { ok, minDist: 8.5, seed: f + 90, scale: [0.85, 1.25] });
    for (const p of spots) {
      const hue = hueAt(p.x, p.z);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU + R();
        const d = i ? R.range(1.5, 2.7) : 0;
        const s = p.s * (i ? R.range(0.65, 0.95) : 1.35);
        const at = { x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d, ry: R() * TAU, s };
        if (pathD(at.x, at.z) > 1.4 && site.open(at.x, at.z)) b.prop(looks[hue][i % 4], at, LEAF);
      }
      if (R() < 0.6) plant(b, heroes[hue], { x: p.x + 0.6, z: p.z - 0.5, ry: R() * TAU, s: p.s });
    }
  });
}

// ───────────────── 낙엽 ─────────────────
function litter(b, site) {
  const tones = [
    [0xc8803a, 0xe0b04a, 0x9a6a34],
    [0xb06a9a, 0x6fa86a, 0x8a7ac0],
    [0xe0803a, 0xf0b85a, 0xb86a34],
  ];
  const heaps = tones.map((set, k) => {
    const R = LP.rng(k + 5);
    return LP.merge(
      Array.from({ length: 9 }, (_, i) => {
        const [a, d, r, s] = [R() * TAU, Math.sqrt(R()) * 2, R() * TAU, R.range(0.16, 0.3)];
        const [x, z] = [Math.cos(a) * d, Math.sin(a) * d];
        const [u, v] = [Math.cos(r) * s, Math.sin(r) * s];
        const y = 0.05 + R() * 0.05;
        return LP.paint(
          geoFrom([x - u * 1.6, y, z - v * 1.6, x - v * 0.7, y + 0.05, z + u * 0.7, x + u * 1.6, y + 0.02, z + v * 1.6, x - u * 1.6, y, z - v * 1.6, x + u * 1.6, y + 0.02, z + v * 1.6, x + v * 0.7, y + 0.06, z - u * 0.7]),
          set[i % 3],
          { jitter: 0.1, seed: i },
        );
      }),
    );
  });
  const ok = (x, z) => grove(x, z) > 0.1 && free(x, z, 0.4);
  for (const p of b.randomPoints([-158, -176, 158, 156], 240, { ok, minDist: 4, seed: 71, scale: [0.9, 1.4] })) {
    b.prop(heaps[L.cliffD(p.x, p.z) > 4 ? (p.x > 30 ? 2 : 1) : p.x > 58 && p.z > 38 ? 1 : 0], p, LEAF);
  }
}

// ───────────────── 길 위로 맞닿은 나무 문 ─────────────────
const SPAN = 7.4;
/** 두 거목이 길 양쪽에서 기울어 머리 위에서 만난다. 가운데 아래 9m 는 비어 있다 */
function treeGate(hue, seed) {
  const R = LP.rng(seed);
  const [dark, tip, dark2, tip2, bloom] = HUES[hue];
  const bark = { sides: 6, seg: 8, top: P.moss, topMix: 0.7, jitter: 0.1 };
  const wood = [-1, 1].flatMap((s) => {
    const h = 11.6 + (s > 0 ? 1.2 : 0) + R();
    return [
      limb([[s * SPAN, -1.2, 0], [s * (SPAN - 0.3), 3.4, 0.2], [s * (SPAN - 1.7), 7.6, 0], [s * 2.6, h, s * 0.5], [-s * 1.8, h + 1.7, s * 0.9]], 1.05, 0.34, P.bark, bark),
      limb([[s * (SPAN + 1.7), -0.8, 0.7], [s * (SPAN + 0.5), 1.6, 0.4], [s * (SPAN - 0.4), 4.2, 0.1]], 0.42, 0.16, P.barkDeep, { ...bark, seg: 4, sides: 5 }),
      limb([[s * (SPAN - 0.8), 6, 0], [s * (SPAN + 1.4), 8.6, -1], [s * (SPAN + 2.6), 10.4, -1.6]], 0.4, 0.18, P.bark, { ...bark, seg: 3, sides: 5 }),
    ];
  });
  const crown = [
    blob(3.6, -3.6, 13.6, 0.4, 0.5, dark, tip, seed),
    blob(3.9, 2.6, 14.6, -0.6, 0.48, dark2, tip2, seed + 1),
    blob(2.7, SPAN + 2.6, 11.4, -1.6, 0.55, dark, tip, seed + 2),
    blob(2.5, -SPAN - 2.6, 11.2, -1.6, 0.55, dark2, tip, seed + 3),
  ];
  const vines = [
    LP.place(hangingVines({ w: 4.4, len: 3.4, n: 4, seed, flower: bloom }), { x: -4.4, y: 10.6, z: 0.3 }),
    LP.place(hangingVines({ w: 4.4, len: 3.8, n: 4, seed: seed + 1, flower: bloom }), { x: 4.2, y: 11, z: -0.2 }),
  ];
  return { wood: LP.merge(wood), crown: LP.merge(crown), vines: LP.merge(vines) };
}
/** 두 다리와 지붕이 모두 빈자리에 드는 곳을 길에서 찾아 45m 쯤 띄워 세운다 */
function gates(b, site) {
  const looks = HUES.map((_, i) => treeGate(i, i * 7 + 3));
  const put = [];
  const far = (x, z, r) => put.every(([px, pz]) => Math.hypot(px - x, pz - z) > r);
  for (const road of roadsAll()) {
    stroll(road, 3, (x, z, sx, sz) => {
      if (Math.hypot(x, z - 56) < 32 || Math.hypot(x - 4, z - 113) < 30 || !far(x, z, 40)) return;
      const y = b.heightAt(x, z);
      const legs = [-1, 1].map((s) => [x + sx * SPAN * s, z + sz * SPAN * s]);
      for (const [lx, lz] of legs) {
        if (pathD(lx, lz) < 2.4 || !free(lx, lz, 2.4) || !site.open(lx, lz, 0.4)) return;
        if (Math.abs(b.heightAt(lx, lz) - y) > 1.8 || site.flies(lx, lz, 4.5, y, y + 14)) return;
      }
      if (site.flies(x, z, 8, y + 5, y + 19)) return;
      put.push([x, z, Math.atan2(-sz, sx), y, legs]);
    });
  }
  put.forEach(([x, z, ry, y, legs]) => {
    const g = looks[hueAt(x, z)];
    const at = { x, z, y, ry };
    b.prop(g.wood, at, { collide: false });
    b.prop(g.crown, at, { mat: 'foliage', cast: true, sway: 0.05 });
    b.prop(g.vines, at, LEAF);
    for (const [lx, lz] of legs) post(b, lx, y - 1, lz, 1.15, 5.5);
  });
  return put;
}

export function buildJungle(b, site) {
  const list = gates(b, site);
  for (const [, , , , legs] of list) for (const [x, z] of legs) site.block(x, z, 1.6);
  walls(b, site);
  thickets(b, site);
  litter(b, site);
  return list;
}
