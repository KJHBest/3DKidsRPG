// 구역 파일들이 같이 쓰는 배치 도구: 자리 맡기, 나무·꽃·바위 무리
import * as LP from '../../gfx/lowpoly.js';
import * as Plants from './model/plants.js';
import { PAL } from './model/shape.js';
import { pathDist } from './layout.js';

/**
 * 풀·나무·들꽃이 들어오면 안 되는 자리 [x, z, r]. build 할 때마다 새로 채운다.
 * 수만 번 묻기 때문에 16m 칸에 나눠 담고, 그 칸에 닿는 자리만 살핀다.
 */
const CELL = 16;
const MAX_GAP = 4;
let taken = [];
let cells = new Map();
const cellKey = (x, z) => Math.floor(x / CELL) * 1000 + Math.floor(z / CELL);
export function resetPlaces() {
  taken = [];
  cells = new Map();
}
export function reserve(x, z, r) {
  const spot = [x, z, r];
  taken.push(spot);
  const reach = r + MAX_GAP;
  for (let i = Math.floor((x - reach) / CELL); i <= Math.floor((x + reach) / CELL); i++) {
    for (let j = Math.floor((z - reach) / CELL); j <= Math.floor((z + reach) / CELL); j++) {
      const key = i * 1000 + j;
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(spot);
    }
  }
}
export function isFree(x, z, gap = 0) {
  const near = gap > MAX_GAP ? taken : cells.get(cellKey(x, z));
  if (!near) return true;
  for (const [a, b, r] of near) {
    if ((x - a) ** 2 + (z - b) ** 2 < (r + gap) ** 2) return false;
  }
  return true;
}
export const offPath = (x, z, gap = 3.4) => pathDist(x, z, gap + 2) > gap;

/**
 * 카메라는 길 위를 9m 뒤에서 따라온다. 키 큰 것이 길 가까이 있으면 화면을 가리므로 길에서 gap 만큼 밀어낸다
 */
export function besidePath(x, z, gap) {
  for (let i = 0; i < 24; i++) {
    const d = pathDist(x, z, gap + 2);
    if (d >= gap) break;
    const gx = pathDist(x + 0.5, z, gap + 3) - pathDist(x - 0.5, z, gap + 3);
    const gz = pathDist(x, z + 0.5, gap + 3) - pathDist(x, z - 0.5, gap + 3);
    const l = Math.hypot(gx, gz) || 1;
    x += (gx / l) * 0.4;
    z += (gz / l) * 0.4;
  }
  return [x, z];
}
const TALL = 6;

const open = { collide: false };
/** 소품 하나: 땅에 살짝 묻고 자리를 맡는다 */
export function put(b, geo, at, o = {}) {
  if (o.keep) reserve(at.x, at.z, o.keep);
  return b.prop(geo, { dy: -0.12, ...at }, o);
}
/** 줄기에만 부딪히는 나무 [x, z, 종류, 크기] */
const TREE_GEO = new Map();
export function treeGeo(kind, seed) {
  const k = kind * 10 + (seed % 3);
  if (!TREE_GEO.has(k)) TREE_GEO.set(k, Plants.puffTree(kind, k * 3 + 1));
  return TREE_GEO.get(k).clone();
}
const FAR_GEO = new Map();
export function farTreeGeo(kind, seed) {
  const k = kind * 10 + (seed % 3);
  if (!FAR_GEO.has(k)) FAR_GEO.set(k, Plants.farTree(kind, k * 5 + 2));
  return FAR_GEO.get(k).clone();
}
/** 레일이 지나는 길 밑에는 나무를 심지 않는다 */
export function reserveTrack(path, r = 5) {
  path.forEach(([x, , z], i) => {
    const [x2, , z2] = path[(i + 1) % path.length];
    reserve(x, z, r);
    if (Math.hypot(x2 - x, z2 - z) < 45) reserve((x + x2) / 2, (z + z2) / 2, r);
  });
}
export function trees(b, list) {
  list.forEach(([x0, z0, kind = 0, s = 1.4], i) => {
    const [x, z] = besidePath(x0, z0, TALL);
    const y = b.heightAt(x, z) - 0.2;
    reserve(x, z, 1.6 * s);
    b.add(LP.place(treeGeo(kind, i), { x, y, z, s, ry: i * 1.9 }), {
      collider: LP.cyl(0.36 * s, 0.42 * s, 2.4 * s, 6, 0).translate(x, y, z),
    });
  });
}
const BLOOMS = [
  [PAL.petal, 0xffcf4d],
  [PAL.pink, 0xffcf4d],
  [PAL.coral, 0xffe28a],
  [0xffdf74, PAL.coral],
  [0xc9b4f5, 0xffe28a],
];
/** 거인 꽃 무리 [x, z, 키, 색 번호, 방향] */
export function blooms(b, list) {
  list.forEach(([x0, z0, h, c = 0, ry = 0], i) => {
    const [x, z] = h > 3 ? besidePath(x0, z0, TALL) : [x0, z0];
    const [color, center] = BLOOMS[c % 5];
    reserve(x, z, 1.2);
    b.prop(
      Plants.giantFlower({ h, r: h * 0.34, color, center, seed: i + ((x * x) | 0), n: 8 + (i % 4) }),
      { x, z, ry, dy: -0.1 },
      open,
    );
  });
}
/** 바위 무리: 큰 것 하나에 작은 것 둘 */
export function boulders(b, list, tone = [0xf0dcb8, 0xfff3d4]) {
  list.forEach(([x0, z0, s = 1], i) => {
    const [x, z] = besidePath(x0, z0, 3 + s * 1.6);
    reserve(x, z, s * 1.3);
    [
      [0, 0, 1],
      [s * 1.2, s * 0.5, 0.5],
      [-s * 0.9, s * 0.9, 0.34],
    ].forEach(([dx, dz, k], j) => {
      const at = { x: x + dx, z: z + dz, y: b.heightAt(x + dx, z + dz) - 0.3 * s * k, ry: i * 2 + j };
      b.add(LP.place(LP.rock(s * k, tone[0], { seed: i * 3 + j + 2, top: tone[1] }), at), { collide: j === 0 });
    });
  });
}
/** 줄 맞춰 심은 튤립밭: 네모 [x0, z0, x1, z1] 을 색 띠로 채운다 */
export function tulipRows(
  b,
  [x0, z0, x1, z1],
  { gap = 1.4, step = 0.95, colors = [0xff5548, 0xffc22e, 0xff7fa0, 0xf4ead8, 0xa97cf0], seed = 5, ry = 0 } = {},
) {
  const R = LP.rng(seed);
  const geos = colors.map((c) => Plants.tulip(c));
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  let row = 0;
  for (let z = z0; z <= z1; z += gap, row++) {
    const pts = [];
    for (let x = x0; x <= x1; x += step) {
      const u = x - cx + R.range(-0.12, 0.12);
      const v = z - cz + R.range(-0.12, 0.12);
      const px = cx + u * Math.cos(ry) + v * Math.sin(ry);
      const pz = cz - u * Math.sin(ry) + v * Math.cos(ry);
      if (offPath(px, pz, 3.2) && isFree(px, pz))
        pts.push({ x: px, z: pz, y: b.heightAt(px, pz) - 0.05, ry: R() * 6, s: R.range(1.25, 1.75) });
    }
    for (const p of pts)
      b.add(LP.place(geos[row % geos.length].clone(), p), { mat: 'foliage', sway: 0.2, collide: false, cast: false });
  }
  reserve(cx, cz, Math.min(x1 - x0, z1 - z0) / 2);
}
/** 길가 가로등 [x, z, ry] */
export { bellLamp } from './model/decor.js';
