// 여러 구역이 함께 쓰는 배치 도우미
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { C } from './palette.js';
import { hexColumns, emberTree, mintCrystal } from './models/nature.js';
import { crystalLamp, banner } from './models/village.js';
import { SPIKE, zoneLamp } from './models/zoneprops.js';
import { zoneAt } from './ground.js';

/** 이 자리의 구역. 화산 위는 어디든 화산이다 */
const zoneOf = (x, z) => zoneAt(x, z);
/** 수정은 광산과 온천에만, 주상절리는 바닷가와 화산 길에만 난다. 다른 구역에는 그 구역만의 것이 솟는다 */
function spike(b, zone, x, y, z, h, seed, o) {
  const geo = (SPIKE[zone] ?? SPIKE.base)(h, seed);
  b.prop(geo, { x, y, z, ry: seed * 1.7 }, { far: o.far, collider: LP.place(LP.cyl(h * 0.18, h * 0.24, h * 0.8, 6, 0), { x, y, z }) });
}

/** { body, glow } 모델을 같은 자리에 놓는다 */
export function put(b, model, at, o = {}) {
  b.prop(model.body, at, { collide: o.collide ?? true, far: o.far });
  if (model.glow) b.prop(model.glow, at, { mat: o.glow ?? 'softglow', far: o.far });
}

/** 수정 다발. list: [x, z, 높이, 색 이름, 씨앗]. 색: 'mint' | 'violet' */
export function crystals(b, list, o = {}) {
  const tone = {
    mint: { color: C.mint, top: C.mintTop, dark: C.mintDark },
    violet: { color: C.violet, top: C.violetTop, dark: C.violetDark },
    rose: { color: 0xff8ab8, top: 0xffe0ec, dark: 0xb8447e },
  };
  list.forEach(([x, z, h, t = 'mint', seed], i) => {
    const s = seed ?? i + 1;
    const zone = zoneOf(x, z);
    if (zone !== 'mine' && zone !== 'spring') return spike(b, zone, x, o.y ?? b.heightAt(x, z) ?? 0, z, h, s, o);
    const geo = mintCrystal({ h, n: h > 4 ? 7 : 5, seed: s, ...tone[t] });
    const stem = h > 1.6 ? LP.cyl(h * 0.17, h * 0.24, h * 0.8, 6, 0) : null;
    const y = o.y ?? b.heightAt(x, z) ?? 0;
    b.prop(geo, { x, y, z, ry: s * 1.7 }, { mat: 'softglow', cast: h > 2, far: o.far });
    if (stem) b.level.physics.addStatic(LP.place(stem, { x, y, z }));
  });
}
/** 주상절리 무리. list: [x, z, 높이, 기둥 반지름, 개수] */
export function columns(b, list, o = {}) {
  list.forEach(([x, z, h, r = 0.9, n = 7], i) => {
    const zone = zoneOf(x, z);
    if (zone !== 'beach' && zone !== 'volcano' && !(zone === 'base' && z < 60 && z > -40))
      return spike(b, zone, x, (o.y ?? b.heightAt(x, z) ?? 0) - 0.3, z, zone === 'village' ? h * 0.55 : h * 0.95, i + 3 + Math.round(h), o);
    const geo = hexColumns({ h, r, n, seed: i + 3 + Math.round(h), color: o.color, top: o.top });
    b.prop(geo, { x, z, y: o.y, dy: -0.6, ry: i * 1.3 }, { far: o.far });
  });
}
const LEAVES = [
  [0xc8425e, 0xffa24e],
  [0xa8407c, 0xff9a82],
  [0xd86a4a, 0xffd06a],
];
/** 불꽃나무. list: [x, z, 키, 색 번호] */
export function trees(b, list) {
  list.forEach(([x, z, h, k = 0], i) => {
    const [leaf, leafTop] = LEAVES[k % 3];
    const t = emberTree({ h, seed: i + 1, leaf, leafTop });
    const at = { x, z, ry: i * 1.9 };
    b.prop(t.wood, at, { collider: trunk(b, x, z, h) });
    b.prop(t.leaves, at, { mat: 'foliage', sway: 0.05 });
  });
}
export const trunk = (b, x, z, h, r = 0.35) =>
  LP.place(LP.cyl(r, r * 1.2, h * 0.7, 6, 0), { x, z, y: b.heightAt(x, z) ?? 0 });

let lamp;
/** 수정 가로등(길에서 조금 비켜 세운다) */
export function lamps(b, list) {
  for (const [x, z, y] of list) {
    put(b, zoneLamp(zoneOf(x, z)) ?? (lamp ??= crystalLamp()), { x, z, y }, { collide: false });
    b.level.physics.addStatic(LP.place(LP.cyl(0.25, 0.4, 3, 6, 0), { x, z, y: y ?? b.heightAt(x, z) ?? 0 }));
  }
}
/** 펄럭이는 깃발 */
export function flags(b, list) {
  for (const [x, z, color, h = 5, ry = 0, y] of list) {
    const f = banner(h, color);
    const y0 = y ?? b.heightAt(x, z) ?? 0;
    b.add(LP.place(f.pole, { x, y: y0, z, ry }), { collide: false });
    const m = b.mesh(f.flag);
    m.position.set(x, y0, z);
    b.object(m, (dt, t) => (m.rotation.y = ry + Math.sin(t * 1.9 + x) * 0.22), { cull: 110 });
  }
}
/** 움직이는 물체 묶음: parts = [geo, 재질, 그림자] */
export function group(b, ...parts) {
  const g = new THREE.Group();
  for (const [geo, mat = 'std', cast = mat === 'std'] of parts) if (geo) g.add(b.mesh(geo, mat, cast));
  return g;
}
/** 플레이어가 d 안에 있나 */
export const close = (game, p, d) => p.distanceToSquared(game.player.pos) < d * d;
/** 길에서 벗어난 자리만 고르는 함수 */
export const ring = (cx, cz, r, n, phase = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = phase + (i / n) * Math.PI * 2;
    return [cx + Math.cos(a) * r, cz + Math.sin(a) * r];
  });
