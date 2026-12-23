// 바닥에 박아 넣은 타일 그림: 하트, 별, 고리, 부채꼴, 구역 앞의 화살표. 땅과 같은 재질로 한데 합쳐 드로우콜이 늘지 않는다
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { CREAM, TAU, range } from './shapes.js';
import { HILL, HUB, MARKET, STAGE, VILLAGE } from './layout.js';

const flat = (shape, color) => LP.paint(new THREE.ShapeGeometry(shape, 6).rotateX(-Math.PI / 2), color, { jitter: 0.02 });
const poly = (pts) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));

export function heart(s) {
  const h = new THREE.Shape();
  h.moveTo(0, -s);
  h.bezierCurveTo(-s * 1.6, s * 0.1, -s * 0.9, s * 1.1, 0, s * 0.42);
  h.bezierCurveTo(s * 0.9, s * 1.1, s * 1.6, s * 0.1, 0, -s);
  return h;
}
export const starTile = (r, k = 0.5) =>
  poly(
    range(10, (i) => {
      const a = (i / 10) * TAU;
      const q = i % 2 ? r * k : r;
      return [Math.sin(a) * q, Math.cos(a) * q];
    }),
  );
const ring = (r0, r1, color, n = 48) => LP.paint(new THREE.RingGeometry(r0, r1, n).rotateX(-Math.PI / 2), color, { jitter: 0.02 });
const wedge = (r0, r1, a, w, color) =>
  LP.paint(new THREE.RingGeometry(r0, r1, 4, 1, a - w / 2, w).rotateX(-Math.PI / 2), color, { jitter: 0.02 });
/** 가운데에서 바깥을 보게 둥글게 늘어놓는다 */
const round = (n, r, make, off = 0) =>
  range(n, (i) => {
    const a = ((i + off) / n) * TAU;
    return LP.place(make(i), { x: Math.sin(a) * r, z: Math.cos(a) * r, ry: a + Math.PI });
  });

function put(b, o, y, parts) {
  b.add(LP.merge(parts).translate(o.x, y, o.z), { collide: false, cast: false });
}

/** 길을 따라 구역 쪽을 가리키는 갈매기 화살표 셋. ry: 나아가는 방향(+Z 가 0) */
function arrows(b, x, z, ry, color, s = 1) {
  const w = 1.5 * s;
  const t = 0.62 * s;
  const chev = poly([
    [-w, 0],
    [0, -w * 0.8],
    [w, 0],
    [w, -t],
    [0, -w * 0.8 - t],
    [-w, -t],
  ]);
  const parts = range(3, (i) => LP.place(flat(chev, i === 2 ? CREAM : color), { x, z, ry }).translate(Math.sin(ry) * i * 1.7 * s, 0, Math.cos(ry) * i * 1.7 * s));
  const g = LP.merge(parts);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, b.heightAt(p.getX(i), p.getZ(i)) + 0.09);
  b.add(g, { collide: false, cast: false });
}

export function buildInlays(b) {
  const pink = [0xff7f9f, 0xb48cf0, 0xffb34d, 0x5fb8ea];
  put(b, HUB, 0.045, [
    ring(10.9, 11.4, CREAM, 56),
    ring(25.9, 26.4, CREAM, 72),
    ring(30.9, 31.4, 0xd9668a, 72),
    ...round(24, 28.6, (i) => flat(i % 2 ? starTile(0.95) : heart(1.15), i % 2 ? CREAM : pink[(i / 2) % 4])),
    ...round(12, 21.6, (i) => flat(starTile(1.5), i % 2 ? 0xffd34d : 0xfff3d0), 0.5),
    ...round(12, 15.4, () => flat(heart(0.72), 0xffd9b8), 0.5),
  ]);
  const V = { x: VILLAGE.x, z: VILLAGE.z - 2 };
  put(b, V, VILLAGE.y + 0.045, [
    ring(9.7, 10, CREAM, 48),
    ring(13.2, 13.6, 0xffffff, 56),
    ...round(16, 11.6, (i) => flat(heart(0.95), i % 2 ? CREAM : 0xff6f9a)),
  ]);
  put(b, MARKET, MARKET.y + 0.045, [
    ...range(18, (i) => wedge(11.2, 15.6, (i / 18) * TAU, TAU / 36, i % 3 ? 0xffe6b0 : 0xff6a5e)),
    ring(10.7, 11.1, 0xc9563f, 48),
    ring(15.7, 16.1, 0xc9563f, 56),
  ]);
  put(b, HILL, HILL.y + 0.045, [0xff6f8a, 0xffa05c, 0xffd85e, 0x7fd88a, 0x66c0f5, 0xa88bf0].map((c, i) => ring(15.9 - i * 0.55, 16.4 - i * 0.55, c, 56)));
  put(b, STAGE, STAGE.y + 0.045, [
    ring(22.6, 23, 0xffe27a, 64),
    ...round(16, 21, (i) => flat(starTile(i % 2 ? 0.7 : 1.1), i % 2 ? CREAM : 0xffd34d), 0.5),
  ]);
  // 별빛 거리의 마름모마다 별 하나, 성문 아래에는 무지개 띠
  put(b, { x: 0, z: 0 }, 0.045, [
    ...range(8, (i) => LP.place(flat(starTile(0.95), i % 2 ? 0xfff3d0 : 0xffd34d), { z: 71.5 + i * 11 + (i > 3 ? 0 : 0) })),
    ...[0xff6f8a, 0xffa05c, 0xffd85e, 0x7fd88a, 0x66c0f5, 0xa88bf0].map((c, i) =>
      LP.paint(new THREE.PlaneGeometry(14.6, 0.62).rotateX(-Math.PI / 2), c, { jitter: 0.02 }).translate(0, 0, 122.6 - i * 0.66),
    ),
  ]);
  for (const [x, z, tx, tz, c] of [
    [-34, 34, -46, 30, 0xe5533d],
    [-66, 18, -80, 17, 0xe5533d],
    [-28, 65, -42, 78, 0xe0508c],
    [-70, 100.4, -80, 102.6, 0xe0508c],
    [34, 38.4, 42, 40, 0x1f9fc4],
    [29, 66, 38, 74, 0x3f86e0],
    [-100, -9, -100, -20, 0x7350d8],
    [-100, -55, -100, -62, 0x7350d8],
    [71.6, 19, 73, 14, 0x1f9fc4],
    [74.6, 7.4, 76, 2, 0x1f9fc4],
    [-22, 124 + 5, -30, 132, 0xe0508c],
    [62, -35, 70, -36, 0x9a5fe8],
  ])
    arrows(b, x, z, Math.atan2(tx - x, tz - z), c, 1.2);
}
