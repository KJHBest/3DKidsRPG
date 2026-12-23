// 하늘나무, 떠 있는 섬, 산, 무지개
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { PAL, TAU, lathe, taper, puff } from './shape.js';
import { puffTree } from './plants.js';
const { paint, place, merge, cyl, ico, roughen, rng } = LP;

// ───────────────── 랜드마크 ─────────────────
const BARK = 0xa0705a,
  BARK_TOP = 0xd19a78;
/** 하늘나무. trunk는 충돌용으로 따로. 문처럼 열린 구멍은 +Z */
export function skyTree() {
  const H = 36,
    trunk = [
      paint(
        roughen(
          new THREE.LatheGeometry(
            [
              [11.5, -3],
              [9.6, 0],
              [7.6, 3.5],
              [6.4, 9],
              [5.8, 18],
              [6.4, 27],
              [8.6, 34],
              [10, H],
            ].map(([x, y]) => new THREE.Vector2(x, y)),
            14,
          ),
          0.45,
          5,
        ),
        BARK,
        { top: BARK_TOP, jitter: 0.09 },
      ),
    ];
  for (let i = 0; i < 7; i++) {
    const a = -0.35 + (i / 7) * TAU,
      l = 15 + ((i * 37) % 7);
    trunk.push(
      taper(
        [
          [Math.cos(a) * 5.5, 27, Math.sin(a) * 5.5],
          [Math.cos(a) * 11, 33, Math.sin(a) * 11],
          [Math.cos(a + 0.15) * l, 36 + (i % 3), Math.sin(a + 0.15) * l],
        ],
        2.4,
        0.8,
        6,
        6,
        BARK_TOP,
        { seed: i },
      ),
    );
  }
  const L = [
      [0, 47, 0, 17],
      [17, 41, 7, 11.5],
      [-18, 42, 5, 12],
      [6, 40, 17, 11],
      [-9, 39, 15, 9.5],
      [12, 43, -15, 12],
      [-12, 44, -15, 12],
      [26, 38, -2, 8.5],
      [-27, 38, -3, 8],
      [9, 57, 3, 12],
      [-9, 58, -2, 11.5],
      [0, 65, 0, 9],
      [20, 50, 0, 9],
      [-19, 51, 2, 9],
    ],
    pink = [
      [24, 35.5, 7, 5],
      [-23, 36, 10, 5.4],
      [1, 36, 24, 5.6],
      [14, 50, 14, 6],
      [-13, 52, 13, 6.4],
      [-29, 43, 4, 5],
      [29, 44, 2, 5],
      [3, 70, 5, 5],
    ];
  const leaves = L.map(([x, y, z, r], i) =>
    puff(r, x, y, z, 0x66c04f, 0xe0f98c, 40 + i, { detail: r > 11 ? 2 : 1, flat: 0.74 }),
  );
  leaves.push(...pink.map(([x, y, z, r], i) => puff(r, x, y, z, 0xff9aa6, 0xffdcd2, 70 + i, { flat: 0.8 })));
  return { trunk: merge(trunk), leaves: merge(leaves) };
}
/** 하늘나무 뿌리 (땅 위를 기는 굵은 뿌리). pts는 나무 중심 기준 */
export const root = (pts, r0 = 1.6, r1 = 0.4, seed = 1) =>
  merge([taper(pts, r0, r1, 12, 7, BARK, { top: BARK_TOP, topMix: 0.6, jitter: 0.1, seed })]);
/** 나무에 매달린 초롱 열매: 줄(std) + 열매(glow) */
export const lanternFruit = (len = 4) => ({
  cord: merge([
    place(cyl(0.035, 0.035, len, 4, 0x7fb858), { y: -len }),
    lathe(
      [
        [0.02, 0.34],
        [0.3, 0.2],
        [0.36, 0],
      ],
      6,
      PAL.leaf,
    ).translate(0, -len, 0),
  ]),
  fruit: place(ico(0.36, 1, 0xffd98a), { y: -len - 0.22, sy: 1.15 }),
});
/** 떠 있는 섬 (배경용, 충돌 없음) */
export function skyIsland(r = 8, seed = 1) {
  const R = rng(seed),
    side = paint(
      roughen(new THREE.ConeGeometry(r, r * 1.5, 9, 3), r * 0.09, seed)
        .rotateX(Math.PI)
        .translate(0, -r * 0.76, 0),
      0xb490a0,
      { top: 0xe2c199, jitter: 0.1 },
    ),
    p = [
      side,
      paint(roughen(new THREE.CylinderGeometry(r * 0.98, r * 1.04, r * 0.14, 9), r * 0.03, seed), 0x8ed35c, {
        jitter: 0.07,
      }),
    ];
  for (let i = 0; i < 6; i++) {
    const a = R() * TAU,
      d = R.range(0.1, 0.7) * r;
    p.push(
      place(puffTree(i % 4, seed + i), {
        x: Math.cos(a) * d,
        z: Math.sin(a) * d,
        y: r * 0.05,
        s: r * R.range(0.1, 0.17),
      }),
    );
  }
  return merge(p);
}
export function mountain(r = 30, h = 40, seed = 1) {
  return paint(roughen(new THREE.ConeGeometry(r, h, 8, 4), r * 0.09, seed).translate(0, h / 2, 0), 0x8fbfa0, {
    top: 0xf3ead6,
    jitter: 0.06,
    seed,
  });
}
/** 깨진 무지개: 군데군데 끊긴 아치 */
export function brokenRainbow(r = 60) {
  const cols = [0xff8f8f, 0xffbf7f, 0xffec9a, 0x9fe6a0, 0x8fcff5, 0xc3aef5],
    p = [],
    cuts = [
      [0.03, 0.27],
      [0.33, 0.45],
      [0.62, 0.7],
      [0.78, 0.97],
    ];
  cuts.forEach(([a, b], k) =>
    cols.forEach((c, i) => {
      const g = new THREE.TorusGeometry(
        r - i * r * 0.028,
        r * 0.0145,
        4,
        14,
        (b - a) * Math.PI + ((i * 7 + k * 3) % 4) * 0.012,
      );
      p.push(paint(g.rotateZ(a * Math.PI + ((i * 5 + k) % 3) * 0.01), c, { jitter: 0.03 }));
    }),
  );
  return merge(p);
}
