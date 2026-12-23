// 회전목마에 태울 동물들. {geo(발바닥 y=0, +Z를 본다), seat(안장 높이), pole(봉의 z 위치)}
import { LP, ball, rod, tube, starGeo, around, PASTEL } from './util.js';
import { eyes } from './cars.js';

const { place, merge, cone, cyl, ico, torus, bevelBox, extrude } = LP;

/** 안장 + 꽃 장식 */
const saddle = (y, z, c = 0xff7fae, w = 0.62) => [
  place(ball(w, 0.16, 0.52, c), { y, z }),
  place(ball(w * 0.72, 0.13, 0.36, 0xffe9a8), { y: y + 0.09, z }),
  place(cyl(w * 0.94, w * 0.98, 0.16, 10, 0xffd45c).rotateX(Math.PI / 2), { y: y - 0.42, z: z + 0.08 }),
  ...[-1, 1].map((s) => ico(0.12, 0, 0xffd45c).translate(s * w * 0.95, y - 0.35, z)),
];
/** 네발 동물 뼈대: 달리는 자세의 다리 */
function legs(c, hoof, o = {}) {
  const { w = 0.3, z = 0.6, h = 0.8, r = [0.15, 0.1] } = o;
  return [
    [w, z, 0.5, -0.15],
    [-w, z, 0.85, -0.35],
    [w, -z, -0.35, -0.1],
    [-w, -z, -0.7, 0.05],
  ].flatMap(([x, zz, k, b]) => {
    const knee = [x * 1.05, h * 0.5, zz + k * 0.35];
    const foot = [x * 1.05, 0.08, zz + k * 0.35 + b];
    return [rod([x * 0.9, h, zz * 0.9], knee, r, c, 6), rod(knee, foot, [r[1], r[1] * 0.9], c, 6), place(cyl(r[1] * 1.25, r[1] * 1.45, 0.14, 7, hoof), { x: foot[0], y: 0, z: foot[2] })];
  });
}
function horse(o = {}) {
  const c = o.body ?? 0xfff4e6;
  const mane = o.mane ?? 0xffb454;
  const parts = [
    place(ball(0.5, 0.48, 0.86, c, 2), { y: 1.05 }),
    rod([0, 1.2, 0.55], [0, 1.95, 0.98], [0.36, 0.22], c, 8),
    place(ball(0.25, 0.27, 0.42, c, 1), { y: 2.02, z: 1.18, rx: 0.35 }),
    place(ball(0.18, 0.18, 0.18, 0xffd9c8), { y: 1.86, z: 1.48 }),
    ...eyes(0.2, 2.1, 1.28, 0.085),
    ...[-1, 1].map((s) => place(cone(0.08, 0.26, 4, c), { x: s * 0.13, y: 2.22, z: 0.98, rz: -s * 0.2 })),
    ...legs(c, 0xffd45c),
    ...[0, 1, 2, 3, 4].map((i) => place(ball(0.12, 0.2, 0.2, i % 2 && o.mane2 ? o.mane2 : mane), { y: 2.22 - i * 0.22, z: 0.86 - i * 0.12, rx: 0.4 })),
    ...[0, 1, 2].map((i) => place(ball(0.14 + i * 0.03, 0.2, 0.18, i % 2 && o.mane2 ? o.mane2 : mane), { y: 1.25 - i * 0.24, z: -0.92 - i * 0.12 })),
    ...saddle(1.52, -0.05, o.saddle ?? 0xff7fae, 0.5),
    ...[-1, 1].map((s) => rod([s * 0.2, 1.9, 1.35], [s * 0.3, 1.6, 0.3], 0.025, 0xffd45c, 3)),
  ];
  return parts;
}
export const ANIMALS = {
  horse: () => ({ geo: merge(horse()), seat: 1.62, pole: 0.42 }),
  unicorn: () => ({
    geo: merge([
      ...horse({ body: 0xf6ecff, mane: 0xff9fd0, mane2: 0x9fd8ff, saddle: 0x9b86ff }),
      place(cone(0.09, 0.55, 6, 0xffd45c), { y: 2.25, z: 1.22, rx: 0.5 }),
      ...[-1, 1].flatMap((s) => [0, 1, 2].map((i) => place(ball(0.09, 0.42 - i * 0.07, 0.17, 0xffffff), { x: s * (0.55 + i * 0.1), y: 1.5 - i * 0.12, z: 0.05 - i * 0.22, rx: -0.7, rz: -s * 0.55 }))),
    ]),
    seat: 1.62,
    pole: 0.42,
  }),
  swan: () => ({
    geo: merge([
      place(ball(0.68, 0.5, 1.0, 0xffffff, 2, { top: 0xfff0f6 }), { y: 0.62 }),
      tube([[0, 0.8, 0.75], [0, 1.4, 1.15], [0, 1.95, 0.95], [0, 2.2, 1.2]], 0.15, 0xffffff, { n: 12, seg: 7 }),
      ball(0.22, 0.2, 0.26, 0xffffff).translate(0, 2.2, 1.28),
      place(cone(0.1, 0.32, 5, 0xffa03c), { y: 2.16, z: 1.45, rx: Math.PI / 2 }),
      ...eyes(0.16, 2.27, 1.36, 0.06),
      ...[-1, 1].flatMap((s) => [0, 1, 2].map((i) => place(ball(0.12, 0.34, 0.62 - i * 0.1, i ? 0xf4ecff : 0xffffff), { x: s * (0.66 + i * 0.05), y: 0.85 + i * 0.14, z: -0.15 - i * 0.2, rx: 0.35, rz: s * 0.25 }))),
      place(cone(0.3, 0.6, 5, 0xffffff), { y: 0.75, z: -0.85, rx: -0.9 }),
      ...saddle(1.08, -0.1, 0x8fd0ff, 0.5),
      place(torus(0.2, 0.05, 4, 8, 0xffd45c).rotateX(Math.PI / 2), { y: 2.42, z: 1.24 }),
    ]),
    seat: 1.2,
    pole: 0.4,
  }),
  bunny: () => ({
    geo: merge([
      place(ball(0.58, 0.56, 0.78, 0xffd9e6, 2), { y: 0.85 }),
      place(ball(0.46, 0.44, 0.44, 0xffd9e6, 2), { y: 1.55, z: 0.72 }),
      ...[-1, 1].flatMap((s) => [place(ball(0.13, 0.5, 0.09, 0xffd9e6), { x: s * 0.2, y: 2.25, z: 0.55, rz: -s * 0.18, rx: -0.25 }), place(ball(0.07, 0.36, 0.05, 0xff9dbd), { x: s * 0.2, y: 2.25, z: 0.62, rz: -s * 0.18, rx: -0.25 }), ball(0.2, 0.17, 0.38, 0xfff0f5).translate(s * 0.36, 0.2, -0.3), ball(0.15, 0.15, 0.3, 0xfff0f5).translate(s * 0.3, 0.3, 0.6), ball(0.09, 0.06, 0.05, 0xff8fa8).translate(s * 0.31, 1.45, 1.08)]),
      ...eyes(0.19, 1.62, 1.08, 0.085),
      ico(0.07, 0, 0xff7a9c).translate(0, 1.5, 1.16),
      ico(0.24, 1, 0xffffff).translate(0, 0.95, -0.8),
      ...saddle(1.42, -0.12, 0x7fdc9a, 0.48),
    ]),
    seat: 1.5,
    pole: 0.3,
  }),
  camel: () => ({
    geo: merge([
      place(ball(0.52, 0.45, 0.88, 0xe8b872, 2), { y: 1.1 }),
      place(ball(0.36, 0.4, 0.34, 0xe8b872), { y: 1.5, z: -0.52 }),
      rod([0, 1.15, 0.6], [0, 1.0, 1.1], [0.26, 0.2], 0xe8b872, 7),
      rod([0, 1.0, 1.08], [0, 1.95, 1.3], [0.2, 0.16], 0xe8b872, 7),
      place(ball(0.22, 0.22, 0.4, 0xe8b872), { y: 2.02, z: 1.48 }),
      ball(0.19, 0.15, 0.16, 0xf6d9a8).translate(0, 1.94, 1.75),
      ...eyes(0.18, 2.14, 1.55, 0.075),
      ...[-1, 1].map((s) => ball(0.07, 0.12, 0.06, 0xc98f4f).translate(s * 0.22, 2.2, 1.3)),
      ...legs(0xe8b872, 0xa8713c, { h: 0.95 }),
      ...saddle(1.52, 0.02, 0xe0567a, 0.52),
      ...around(8, (a, i) => [ico(0.07, 0, PASTEL[i % 6]).translate(Math.sin(a) * 0.52, 1.2, 0.02 + Math.cos(a) * 0.5)]),
    ]),
    seat: 1.62,
    pole: 0.42,
  }),
  reindeer: () => ({
    geo: merge([
      ...horse({ body: 0xc98a5a, mane: 0xfff4e6, saddle: 0x4fa86a }),
      ...[-1, 1].flatMap((s) => [rod([s * 0.12, 2.22, 1.0], [s * 0.42, 2.85, 0.85], 0.045, 0xfff0d0, 5), rod([s * 0.28, 2.55, 0.92], [s * 0.3, 2.9, 1.15], 0.035, 0xfff0d0, 4), rod([s * 0.38, 2.75, 0.87], [s * 0.66, 2.9, 0.95], 0.035, 0xfff0d0, 4)]),
      ico(0.11, 1, 0xff4f5e).translate(0, 1.92, 1.68),
    ]),
    seat: 1.62,
    pole: 0.42,
  }),
  bear: () => ({
    geo: merge([
      place(ball(0.62, 0.56, 0.9, 0xf4f8ff, 2), { y: 0.95 }),
      place(ball(0.44, 0.42, 0.42, 0xf4f8ff, 2), { y: 1.55, z: 0.95 }),
      ball(0.2, 0.16, 0.18, 0xffffff).translate(0, 1.46, 1.34),
      ico(0.08, 0, 0x3a3450).translate(0, 1.54, 1.5),
      ...eyes(0.19, 1.66, 1.28, 0.075),
      ...[-1, 1].map((s) => ball(0.13, 0.13, 0.08, 0xdce8fa).translate(s * 0.32, 1.92, 0.88)),
      ...legs(0xf4f8ff, 0xb8cce8, { w: 0.4, h: 0.7, r: [0.22, 0.18] }),
      ...saddle(1.46, -0.1, 0x6fa8ff, 0.54),
      place(torus(0.4, 0.09, 5, 12, 0xff6a7a), { y: 1.28, z: 0.75, rx: 0.5 }),
    ]),
    seat: 1.56,
    pole: 0.35,
  }),
  dolphin: () => ({
    geo: merge([
      place(ball(0.46, 0.46, 1.05, 0x5fb8f0, 2, { top: 0xa8e0ff, topMix: 0.4 }), { y: 1.0, rx: -0.15 }),
      place(ball(0.38, 0.34, 0.85, 0xeaf8ff, 1), { y: 0.86, z: 0.12, rx: -0.15 }),
      place(ball(0.14, 0.1, 0.34, 0x5fb8f0), { y: 1.12, z: 1.2, rx: -0.15 }),
      ...eyes(0.36, 1.28, 0.72, 0.085, { in: 1.05 }),
      place(extrude([[0, 0], [0.5, 0], [0.05, 0.62]], 0.1, 0x4aa0dc).rotateY(Math.PI / 2), { y: 1.38, z: -0.3 }),
      ...[-1, 1].flatMap((s) => [place(ball(0.42, 0.07, 0.2, 0x4aa0dc), { x: s * 0.55, y: 0.78, z: 0.4, rz: -s * 0.4, ry: s * 0.4 }), place(ball(0.36, 0.07, 0.2, 0x4aa0dc), { x: s * 0.26, y: 0.7, z: -1.15, ry: s * 0.6 })]),
      rod([0, 0.95, -0.7], [0, 0.72, -1.15], [0.3, 0.1], 0x5fb8f0, 7),
      ...saddle(1.42, 0.12, 0xffb454, 0.42),
    ]),
    seat: 1.5,
    pole: 0.55,
  }),
  star: () => ({
    geo: merge([place(starGeo(1.05, 0.62, 0xffdf5c), { y: 1.1 }), ...eyes(0.24, 1.28, 0.34, 0.12), ...[-1, 1].map((s) => ball(0.12, 0.08, 0.06, 0xff8fa8).translate(s * 0.45, 1.05, 0.36)), place(bevelBox(1.0, 0.16, 0.9, 0.06, 0xff8fb4), { y: 1.42, z: -0.45 })]),
    seat: 1.52,
    pole: -0.5,
  }),
};
