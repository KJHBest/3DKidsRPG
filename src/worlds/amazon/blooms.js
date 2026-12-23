// 버섯·꽃·연잎처럼 단단한 식물
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { P, PI, TAU, blade, gem, lathe, limb } from './shape.js';

/** 라플레시아: 침대만 한 꽃 [std] */
export function rafflesia(o = {}) {
  const { r = 1.5, color = P.magenta, top = P.magentaTop } = o,
    p = [];
  for (let i = 0; i < 5; i++) {
    const g = LP.paint(
      LP.roughen(new THREE.IcosahedronGeometry(r * 0.62, 1), 0.05)
        .scale(1, 0.26, 0.85)
        .translate(r * 0.8, 0.25, 0)
        .rotateZ(0.12),
      color,
      { top, topMix: 0.7, seed: i },
    );
    p.push(g.rotateY((i * TAU) / 5));
    for (let k = 0; k < 3; k++)
      p.push(
        LP.place(gem(0.15 + (k % 2) * 0.05, P.cream), {
          x: r * (0.6 + k * 0.17),
          y: r * 0.27 + 0.09 * k,
          z: (k % 2 ? 0.24 : -0.2) * r,
          sy: 0.35,
        }).rotateY((i * TAU) / 5),
      );
  }
  p.push(
    lathe(
      [
        [r * 0.52, 0.1],
        [r * 0.6, 0.55],
        [r * 0.42, 0.72],
        [r * 0.3, 0.6],
        [0.02, 0.35],
      ],
      9,
      0xb52f74,
      { top: 0xffc9a0 },
    ),
  );
  return LP.merge(p);
}
/** 초롱 버섯 무리 → {stem[std], cap[softglow]} */
export function glowShrooms(o = {}) {
  const { n = 5, s = 1, seed = 1, color = 0x3fae62, top = 0x9fe06a } = o,
    R = LP.rng(seed),
    stem = [],
    cap = [];
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + R(),
      d = i ? s * R.range(0.35, 0.8) : 0,
      h = s * (i ? R.range(0.4, 0.9) : 1.3),
      r = h * 0.42,
      x = Math.cos(a) * d,
      z = Math.sin(a) * d;
    stem.push(LP.place(LP.cyl(r * 0.2, r * 0.32, h, 5, 0xdff0c8, { top: 0xffffff }), { x, z }));
    cap.push(
      LP.place(
        lathe(
          [
            [r, 0],
            [r * 0.92, r * 0.32],
            [r * 0.5, r * 0.72],
            [0.01, r * 0.85],
          ],
          7,
          color,
          { top },
        ),
        { x, y: h - r * 0.12, z },
      ),
      LP.place(LP.cone(r * 0.96, r * 0.18, 7, top), { x, y: h - r * 0.12, z, rx: PI }),
    );
  }
  return { stem: LP.merge(stem), cap: LP.merge(cap) };
}
/** 선반 버섯: 윗면 y=0 인 넓은 발판 [std] */
export function shelfFungus(o = {}) {
  const { r = 2.9, seed = 1, color = 0xf0b56a, rim = 0xfff0cf, under = 0xd9629a } = o;
  return LP.merge([
    lathe(
      [
        [0.4, -r * 0.62],
        [r * 0.45, -r * 0.34],
        [r * 0.98, -0.22],
      ],
      12,
      0xa84a86,
      { top: under, wobble: 0.09, seed },
    ),
    lathe(
      [
        [r * 0.98, -0.22],
        [r * 1.03, -0.08],
        [r * 0.95, 0],
      ],
      12,
      rim,
      { wobble: 0.09, seed },
    ),
    lathe(
      [
        [r * 0.95, 0],
        [r * 0.62, 0.02],
      ],
      12,
      color,
      { wobble: 0.09, seed },
    ),
    lathe(
      [
        [r * 0.62, 0.02],
        [r * 0.32, 0.03],
      ],
      12,
      0xffd38c,
      { wobble: 0.09, seed },
    ),
    lathe(
      [
        [r * 0.32, 0.03],
        [0.01, 0.03],
      ],
      12,
      color,
      { wobble: 0.09, seed },
    ),
  ]);
}
/** 통통 버섯 갓(BouncePad geo): 바닥 y=0, 윗면 약 1.1 */
export function bounceCap(r = 2) {
  const p = [
    lathe(
      [
        [r * 0.25, 0],
        [r * 0.8, 0.12],
        [r, 0.42],
      ],
      10,
      0xffd9b8,
      { top: 0xfff2dc },
    ),
    lathe(
      [
        [r, 0.42],
        [r * 1.02, 0.6],
        [r * 0.78, 0.98],
        [r * 0.4, 1.14],
        [0.01, 1.18],
      ],
      10,
      0xe0468f,
      { top: 0xff8ac0 },
    ),
  ];
  for (let i = 0; i < 7; i++)
    p.push(
      LP.place(LP.ico(r * 0.15, 0, 0xfff4e0), {
        x: Math.cos(i * 0.9) * r * 0.72,
        z: Math.sin(i * 0.9) * r * 0.72,
        y: 0.98,
        sy: 0.4,
      }),
    );
  p.push(LP.place(LP.ico(r * 0.2, 0, 0xfff4e0), { y: 1.14, sy: 0.35 }));
  return LP.merge(p);
}
/** 바람꽃: 상승기류를 뿜는 거대한 나팔꽃 발판. 윗면 y=0 → {base[std], petals[foliage]} */
export function windFlower(r = 5) {
  const base = LP.merge([
      lathe(
        [
          [0.7, -6],
          [1, -3],
          [r * 0.6, -0.9],
          [r * 0.95, -0.12],
        ],
        12,
        0x3f9a6a,
        { top: 0x9fdc7a, wobble: 0.05 },
      ),
      lathe(
        [
          [r * 0.95, -0.12],
          [r * 0.95, 0],
          [r * 0.55, 0.02],
          [r * 0.3, 0.02],
          [0.01, 0.02],
        ],
        12,
        0xffa9cf,
        { jitter: 0.09 },
      ),
    ]),
    petals = [];
  for (let i = 0; i < 9; i++)
    petals.push(
      LP.place(
        blade({
          len: r * 0.62,
          w: r * 0.27,
          arch: 0.35,
          droop: 0.9,
          fold: 0.18,
          seg: 4,
          tipPow: 0.7,
          base: 0.25,
          color: P.magenta,
          top: P.magentaTop,
          seed: i,
        }).translate(0, -0.12, r * 0.72),
        { ry: (i / 9) * TAU },
      ),
    );
  return { base, petals: LP.merge(petals) };
}

/** 빅토리아 연잎: 테두리가 솟은 원판. 윗면 y=0 [std] */
export function lilyPad(o = {}) {
  const { r = 2.4, seed = 1, flower = true } = o,
    p = [
      lathe(
        [
          [r * 0.7, -0.25],
          [r * 1.02, -0.05],
          [r * 1.05, 0.26],
        ],
        14,
        0xc2557e,
        { top: 0xe88aa0, wobble: 0.05, seed },
      ),
      lathe(
        [
          [r * 1.05, 0.26],
          [r * 0.95, 0],
          [r * 0.55, 0.01],
          [0.01, 0.01],
        ],
        14,
        0x58b85a,
        { jitter: 0.1, wobble: 0.05, seed },
      ),
    ];
  for (let i = 0; i < 7; i++)
    p.push(
      LP.place(LP.box(0.07, 0.03, r * 0.9, 0xa8e07a), { ry: (i / 7) * TAU }).translate(
        Math.sin((i / 7) * TAU) * r * 0.46,
        0.005,
        Math.cos((i / 7) * TAU) * r * 0.46,
      ),
    );
  if (flower) p.push(LP.place(lotus(0.55), { x: r * 0.62, z: -r * 0.55, y: 0.02 }));
  return LP.merge(p);
}
export function lotus(r = 0.6, color = 0xee5f9e) {
  const p = [];
  for (let l = 0; l < 2; l++)
    for (let i = 0; i < 6; i++)
      p.push(
        LP.place(gem(r * 0.52, color, { top: 0xffd0e4 }), { sx: 0.45, sz: 0.3, sy: 1 })
          .translate(0, r * 0.42, 0)
          .rotateX(0.95 - l * 0.55)
          .rotateY((i * TAU) / 6 + l * 0.5),
      );
  p.push(gem(r * 0.24, 0xffe066).translate(0, r * 0.3, 0));
  return LP.merge(p);
}
/** 쓰러진 통나무: 속이 비고 이끼와 버섯이 자란다 [std] */
export function fallenLog(o = {}) {
  const { len = 7, r = 0.95, seed = 1 } = o,
    p = [
      LP.place(
        lathe(
          [
            [r, 0],
            [r * 1.05, len * 0.3],
            [r * 0.95, len * 0.7],
            [r * 0.9, len],
          ],
          9,
          P.barkDeep,
          { wobble: 0.12, seed },
        ).translate(0, -len / 2, 0),
        { rz: PI / 2 },
      ),
    ];
  const moss = LP.place(
    lathe(
      [
        [r * 1.06, 0],
        [r * 1.12, len * 0.35],
        [r * 1.02, len * 0.62],
      ],
      9,
      P.moss,
      { wobble: 0.12, seed },
    ).translate(0, -len / 2, 0),
    { rz: PI / 2 },
  );
  p.push(moss.scale(1, 1, 0.8).translate(0, 0.08, 0));
  for (const s of [-1, 1])
    p.push(
      LP.place(LP.cyl(r * 0.62, r * 0.62, 0.05, 9, 0x2e2830), { x: (s * len) / 2, rz: PI / 2 }),
      LP.place(LP.torus(r * 0.8, r * 0.17, 4, 9, 0xc99560), { x: (s * len) / 2, ry: PI / 2 }),
    );
  for (let i = 0; i < 4; i++)
    p.push(
      LP.place(
        LP.mushroom({ h: 0.45 + (i % 2) * 0.2, r: 0.3 + (i % 3) * 0.09, cap: i % 2 ? 0xff7a8a : 0xffb35c, seed: i }),
        { x: -len * 0.32 + i * len * 0.2, y: r * 0.92, z: i % 2 ? 0.25 : -0.2, rx: i % 2 ? 0.25 : -0.2 },
      ),
    );
  p.push(
    limb(
      [
        [len * 0.2, r * 0.6, 0],
        [len * 0.26, r * 1.7, 0.3],
        [len * 0.34, r * 2.1, 0.35],
      ],
      0.26,
      0.1,
      P.barkDeep,
      { sides: 5 },
    ),
  );
  return LP.merge(p.map((g) => g.translate(0, r * 0.82, 0)));
}
/** 양산 버섯: 청록빛 키다리 → {wood(줄기) , leaves(갓, foliage)} */
export function parasol(o = {}) {
  const { h = 4, r = 1.7, color = 0x2f8fa8, top = 0x9fe8dc, seed = 1 } = o,
    R = LP.rng(seed),
    bend = R.range(-0.5, 0.5);
  const cap = [
    lathe(
      [
        [r * 0.96, -r * 0.12],
        [r, 0],
        [r * 0.8, r * 0.34],
        [r * 0.42, r * 0.62],
        [0.01, r * 0.78],
      ],
      11,
      color,
      { top, wobble: 0.08, seed },
    ),
    lathe(
      [
        [0.14, r * 0.12],
        [r * 0.96, -r * 0.12],
      ],
      11,
      0xe8c8dc,
      { top: 0xfff0f4, wobble: 0.08, seed },
    ),
  ];
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + R(),
      k = R.range(0.35, 0.8);
    cap.push(
      LP.place(LP.ico(r * R.range(0.07, 0.13), 0, 0xf4fff8), {
        x: Math.cos(a) * r * k,
        z: Math.sin(a) * r * k,
        y: r * (0.72 - k * k * 0.62),
        sy: 0.45,
      }),
    );
  }
  return {
    wood: LP.merge([
      limb(
        [
          [0, -0.3, 0],
          [bend, h * 0.5, 0],
          [bend * 0.4, h + r * 0.1, 0],
        ],
        0.3,
        0.17,
        0xe6dccb,
        { sides: 6, seg: 5, top: 0xffffff },
      ),
      lathe(
        [
          [0.2, h * 0.7],
          [0.52, h * 0.62],
        ],
        8,
        0xf4e6e0,
      ).translate(bend * 0.8, 0, 0),
    ]),
    leaves: LP.merge(cap).translate(bend * 0.4, h, 0),
  };
}
