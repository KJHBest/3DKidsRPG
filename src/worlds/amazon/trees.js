// 나무들. 반환 {wood[std], leaves[foliage]}
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { P, TAU, blade, blob, lathe, limb, surface } from './shape.js';

/** 판뿌리 거목(케이폭). 반환 {wood[std], leaves[foliage], collider(골이 없는 매끈한 기둥: 틈새 타고 오르기 방지)} */
export function kapok(o = {}) {
  const {
      h = 26,
      r = 1.6,
      crown = 8,
      seed = 1,
      ribs = 5,
      leaf = P.leaf,
      top = P.leafTop,
      layers = 2,
      flare = 1.4,
      branches = 5,
    } = o,
    R = LP.rng(seed),
    wood = [],
    leaves = [],
    ph = R() * 6;
  const rad = (y) => r * (0.62 + 0.38 * (1 - y / h) + flare * Math.exp(-y / (r * 1.5)));
  wood.push(
    surface(
      ribs * 2,
      9,
      (u, v) => {
        const y = h * v * v * 0.98 + v * h * 0.02,
          a = (u % 1) * TAU + ph + v * 0.5,
          rib = Math.round((u % 1) * ribs * 2) % 2 ? 1 : 0.62 + 0.3 * v;
        return [Math.cos(a) * rad(y) * rib, y - 0.6, Math.sin(a) * rad(y) * rib];
      },
      P.barkDeep,
      { top: P.barkTop, jitter: 0.09, seed },
    ),
  );
  for (let i = 0; i < branches; i++) {
    // 우산처럼 벌어진 가지 + 구름 같은 잎층
    const a = (i / branches) * TAU + ph,
      y0 = h * R.range(0.72, 0.9),
      l = crown * R.range(0.55, 0.85),
      y1 = y0 + h * 0.12 + R() * 2,
      x = Math.cos(a) * l,
      z = Math.sin(a) * l;
    wood.push(
      limb(
        [
          [0, y0, 0],
          [x * 0.5, y0 + (y1 - y0) * 0.35, z * 0.5],
          [x, y1, z],
        ],
        r * 0.42,
        r * 0.14,
        P.bark,
        { sides: 5, seg: 4 },
      ),
    );
    leaves.push(blob(crown * R.range(0.42, 0.56), x, y1 + crown * 0.1, z, 0.42, leaf, top, seed + i));
  }
  for (let i = 0; i < layers; i++)
    leaves.push(
      blob(
        crown * (0.72 - i * 0.18),
        R.range(-0.1, 0.1) * crown,
        h * 1.02 + i * crown * 0.24,
        R.range(-0.1, 0.1) * crown,
        0.42,
        leaf,
        top,
        seed + 20 + i,
      ),
    );
  const prof = [-1, 0, 2, 4, 7, 11, h * 0.6, h].map((y) => [rad(Math.max(0, y)), y]);
  return { wood: LP.merge(wood), leaves: LP.merge(leaves), collider: lathe(prof, 16, P.bark) };
}
/** 언덕을 채우는 중간 정글 나무(가볍게) */
export function jungleTree(o = {}) {
  const { lite = false, h = 10, r = 3, seed = 1, leaf = P.leaf, top = P.leafTop } = o,
    R = LP.rng(seed),
    leaves = [],
    a0 = R() * 6;
  const wood = limb(
    [
      [0, -1, 0],
      [R.range(-0.4, 0.4), h * 0.5, R.range(-0.4, 0.4)],
      [0, h * 0.95, 0],
    ],
    r * 0.17,
    r * 0.09,
    P.bark,
    { sides: 5, seg: 3, top: P.barkTop },
  );
  const n = lite ? 1 : 3;
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * TAU,
      k = R.range(0.55, 0.8);
    leaves.push(
      blob(r * k, Math.cos(a) * r * 0.55, h * R.range(0.74, 0.92), Math.sin(a) * r * 0.55, 0.62, leaf, top, seed + i),
    );
  }
  leaves.push(blob(r * (lite ? 1.1 : 0.78), 0, h * (lite ? 0.98 : 1.06), 0, 0.62, leaf, top, seed + 9));
  return { wood, leaves: LP.merge(leaves) };
}
/** 바나나 나무: 큰 잎이 분수처럼 [std 줄기 + foliage 잎] */
export function banana(o = {}) {
  const { h = 3, n = 7, len = 3.2, seed = 1, fruit = true } = o,
    R = LP.rng(seed),
    leaves = [];
  const wood = [
    limb(
      [
        [0, -0.2, 0],
        [0.12, h * 0.5, 0],
        [0, h, 0.08],
      ],
      0.34,
      0.2,
      0x8a9a55,
      { sides: 6, seg: 4, top: 0xb7c46a },
    ),
  ];
  for (let i = 0; i < n; i++)
    leaves.push(
      LP.place(
        blade({
          len: len * R.range(0.8, 1.1),
          w: 0.55,
          arch: 1.7,
          droop: 1.9,
          fold: 0.35,
          seg: 6,
          tipPow: 0.55,
          color: i % 2 ? P.leafMid : 0x3bb673,
          top: P.leafTop,
          topMix: 0.6,
          seed: i,
        }),
        { y: h - 0.1, ry: (i / n) * TAU + R() * 0.5 },
      ),
    );
  if (fruit) {
    for (let i = 0; i < 7; i++)
      wood.push(
        LP.place(
          limb(
            [
              [0, 0, 0],
              [0.12, 0.18, 0],
              [0.08, 0.42, 0],
            ],
            0.07,
            0.04,
            0xffd84d,
            { sides: 4, seg: 2 },
          ),
          { x: 0.45, y: h - 0.75, z: 0, ry: i * 0.9 },
        ),
      );
    wood.push(
      limb(
        [
          [0, h - 0.1, 0],
          [0.4, h - 0.1, 0],
          [0.48, h - 1.1, 0],
        ],
        0.06,
        0.05,
        0x8a9a55,
        { sides: 4 },
      ),
      LP.place(LP.ico(0.17, 0, P.magenta), { x: 0.48, y: h - 1.2, sy: 1.6 }),
    );
  }
  return { wood: LP.merge(wood), leaves: LP.merge(leaves) };
}
