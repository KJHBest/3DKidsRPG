// 여러 구역이 함께 쓰는 장식 도우미: 건물 놓기, 가로등 줄, 벤치, 나무 무리
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { bench, GOLD, lamp, planter } from './shapes.js';
import { cottonTree, flowerClump, lollipop, roundTree, spire, topiary } from './trees.js';
import { ellipse, LAKE, PEAK, RACE, roadGap } from './layout.js';

const { bevelBox, cyl, ico, merge, place } = LP;

/** 가장 가까운 레일까지 거리(머리 위 10m 넘는 레일은 무시). 나무와 가로등이 열차를 뚫지 않게 한다 */
export function railGap(b, x, z) {
  const g = b.heightAt(x, z) ?? 0;
  let best = 99;
  for (const r of Object.values(b.level.rides ?? {})) {
    const P = r.track?.P;
    if (!P) continue;
    r.flatPath ??= P.filter((_, i) => i % 2 === 0);
    for (const p of r.flatPath) {
      if (Math.abs(p.x - x) < best && p.y < g + 10) best = Math.min(best, Math.hypot(p.x - x, p.z - z));
    }
  }
  return best;
}

/** from 에 선 물건이 to 를 바라보게 하는 ry */
export const facing = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]);
/** 로컬 (x,z) → 월드 */
export const local = (o, x, z) => {
  const c = Math.cos(o.ry ?? 0);
  const s = Math.sin(o.ry ?? 0);
  return [o.x + x * c + z * s, o.z - x * s + z * c];
};

/** {std, glow, w, d, h} 모양을 놓는다. 부딪히는 몸은 네모 하나 */
export function building(b, shape, at, o = {}) {
  const box = LP.box(shape.w, shape.h ?? 6, shape.d, 0xffffff);
  const p = { ...at, y: at.y ?? b.heightAt(at.x, at.z) };
  b.add(LP.place(shape.std.clone(), p), { collider: LP.place(box, p), far: o.far });
  if (shape.glow) b.add(LP.place(shape.glow.clone(), p), { mat: 'softglow', collide: false, cast: false, far: o.far });
}
/** 얇은 기둥처럼 보이지 않는 충돌만 */
export function post(b, x, z, r = 0.3, h = 5, y = b.heightAt(x, z)) {
  b.level.physics.addWall(new THREE.CylinderGeometry(r, r, h, 6).translate(x, y + h / 2, z));
}

/** 색이 다른 가로등 한 벌을 여러 자리에. at: [{x,z,ry}]. 전구 둥근 알은 부드럽게 빛난다 */
export function lamps(b, at, color) {
  if (!at.length) return;
  const L = lamp(color);
  const pts = at.map((p) => ({ ...p, y: p.y ?? b.heightAt(p.x, p.z) }));
  b.scatter(L.std, pts, { cast: true });
  const [bx, by, bz] = L.bulb;
  b.scatter(LP.ico(0.34, 1, 0xffeeb8).translate(bx, by, bz), pts, { mat: 'softglow' });
  for (const p of pts) post(b, p.x, p.z, 0.28, 4.5, p.y);
}

/** 길 양옆에 가로등을 세우고 같은 쪽끼리 전구 줄로 잇는다 */
export function avenue(b, pts, { every = 13, off = 4.8, color, strings = true, from = 0, to = Infinity, skip } = {}) {
  const at = [];
  for (const side of [-1, 1]) {
    let acc = every * 0.5;
    let last = null;
    let run = 0;
    for (let i = 1; i < pts.length; i++) {
      const [x0, z0] = pts[i - 1];
      const [x1, z1] = pts[i];
      const L = Math.hypot(x1 - x0, z1 - z0);
      run += L;
      acc += L;
      if (acc < every || run < from || run > to) continue;
      acc = 0;
      const nx = -(z1 - z0) / L;
      const nz = (x1 - x0) / L;
      const p = { x: x1 + nx * off * side, z: z1 + nz * off * side };
      if (roadGap(p.x, p.z) < 0.5 || railGap(b, p.x, p.z) < 2.6 || skip?.(p.x, p.z)) {
        last = null;
        continue;
      }
      p.ry = Math.atan2(nz * side, -nx * side);
      p.y = b.heightAt(p.x, p.z);
      at.push(p);
      if (strings && last) b.lights.string([last.x, last.y + 4.6, last.z], [p.x, p.y + 4.6, p.z], { sag: 1.1 });
      last = p;
    }
  }
  lamps(b, at, color);
}

/** 둥글게 솟은 다리. from,to: [x,z], 아치 높이 h */
export function bridge(b, from, to, { w = 5, h = 1.5, colors = [0xffc6d6, 0xfff1de], rail = 0x7a68d0 } = {}) {
  const L = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const ry = Math.atan2(to[0] - from[0], to[1] - from[1]);
  const y0 = b.heightAt(...from);
  const y1 = b.heightAt(...to);
  const n = Math.max(8, Math.round(L / 1.6));
  const at = (t) => y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * h;
  const parts = [];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const slope = Math.atan2(at((i + 1) / n) - at(i / n), L / n);
    const p = { x: 0, y: at(t) - 0.34, z: t * L, rx: -slope };
    parts.push(place(bevelBox(w, 0.42, L / n + 0.06, 0.05, colors[i % 2]), p));
    for (const s of [-1, 1]) {
      parts.push(place(bevelBox(0.2, 0.2, L / n + 0.1, 0.04, GOLD), { ...p, x: (s * w) / 2, y: at(t) + 0.95 }));
      if (i % 2 === 0) parts.push(cyl(0.13, 0.16, 1.2, 5, rail).translate((s * w) / 2, at(t) - 0.1, t * L));
    }
  }
  for (const s of [-1, 1])
    for (const t of [0, 1])
      parts.push(
        cyl(0.36, 0.44, 2, 8, rail).translate((s * w) / 2, at(t) - 0.2, t * L),
        ico(0.5, 1, 0xffe27a).translate((s * w) / 2, at(t) + 2, t * L),
      );
  for (const t of [0.3, 0.7]) parts.push(cyl(0.5, 0.7, 6, 8, 0xd9c7ea).translate(0, at(t) - 6.3, t * L));
  b.add(place(merge(parts), { x: from[0], z: from[1], y: 0, ry }));
  return (t) => [from[0] + (to[0] - from[0]) * t, at(t) + 1, from[1] + (to[1] - from[1]) * t];
}

export function benches(b, list, color) {
  for (const [x, z, ry] of list) b.prop(bench(color), { x, z, ry });
}
export function planters(b, list, color) {
  list.forEach(([x, z, s = 1], i) => b.prop(planter(color, i + 1), { x, z, s }));
}

const free = (x, z) =>
  roadGap(x, z) > 2.6 &&
  Math.hypot(x - PEAK.x, z - PEAK.z) > PEAK.foot &&
  ellipse(x, z, LAKE) > 1.16 &&
  ellipse(x, z, RACE) > 1.13;
const KINDS = {
  cotton: () => cottonTree({ h: 7, r: 2.6, puffs: 3, seed: 3 }),
  lilac: () => cottonTree({ h: 6.4, r: 2.4, color: 0xc4a4f2, top: 0xf0deff, puffs: 3, seed: 5 }),
  round: () => roundTree({ h: 8, r: 3, seed: 6 }),
  peach: () => roundTree({ h: 7, r: 2.7, color: 0xf7a584, top: 0xffdf9e, seed: 8 }),
  spire: () => spire({ h: 9.5, r: 1.35, seed: 4 }),
  topiary: () => topiary({ seed: 3 }),
  lolly: () => lollipop({ h: 5, r: 1.5, seed: 1 }),
  lolly2: () => lollipop({ h: 4, r: 1.2, colors: [0x7fcff5, 0xfff4e6], seed: 2 }),
  flower: () => flowerClump({ seed: 2 }),
  flower2: () => flowerClump({ colors: [0xb89bff, 0xffffff], seed: 4 }),
};
const made = {};
const trunk = { cotton: 0.4, lilac: 0.4, round: 0.55, peach: 0.5, spire: 0.7, topiary: 1, lolly: 0.3, lolly2: 0.3 };

/** 나무 무리: groves(b, 'cotton', [[x, z, 반지름, 몇 그루], ...]). 길과 물은 저절로 피한다 */
export function groves(b, kind, list, o = {}) {
  const geo = (made[kind] ??= KINDS[kind]());
  const pts = [];
  list.forEach(([x, z, r, n], i) => {
    const R = LP.rng((o.seed ?? 11) + i * 17);
    for (let k = 0, tries = 0; k < n && tries < n * 9; tries++) {
      const a = R() * Math.PI * 2;
      const q = Math.sqrt(R()) * r;
      const p = { x: x + Math.cos(a) * q, z: z + Math.sin(a) * q, ry: R() * 6.28, s: R.range(...(o.scale ?? [0.7, 1.35])) };
      if (!free(p.x, p.z) || o.ok?.(p.x, p.z) === false) continue;
      if (railGap(b, p.x, p.z) < (trunk[kind] ? 4.2 : 1.8)) continue;
      if (pts.some((e) => Math.hypot(e.x - p.x, e.z - p.z) < (o.gap ?? 3.4))) continue;
      p.y = b.heightAt(p.x, p.z) - 0.08;
      pts.push(p);
      k++;
    }
  });
  b.scatter(geo, pts, { cast: true, far: o.far });
  if (trunk[kind]) for (const p of pts) post(b, p.x, p.z, trunk[kind] * p.s, 4, p.y);
  return pts;
}
