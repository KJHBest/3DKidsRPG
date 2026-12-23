// 고대 신전 조각
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { P, PI, TAU, lathe } from './shape.js';

const slimeProfile = (r, h) => [
  [r * 1.0, 0],
  [r * 1.06, h * 0.14],
  [r * 0.98, h * 0.42],
  [r * 0.76, h * 0.72],
  [r * 0.4, h * 0.93],
  [0.01, h],
];
/** 돌 슬라임 석상. 얼굴 +Z. {stone[std], eyes[softglow]} */
export function slimeStatue(o = {}) {
  const { r = 2, h = 2.6, seg = 12, crown = true, seed = 1, mouth = 'smile' } = o,
    k = r / 2;
  const at = (a, y) => {
    const t = y / h,
      R = r * (t < 0.14 ? 1.03 : LP.lerp(1.06, 0.4, Math.pow((t - 0.14) / 0.86, 1.7)));
    return { x: Math.sin(a) * R, y, z: Math.cos(a) * R, ry: a };
  };
  const p = [
      lathe(slimeProfile(r, h), seg, P.stoneDeep, { top: P.stoneTop, up: P.moss, upLimit: 0.78, jitter: 0.09, seed }),
    ],
    eyes = [];
  for (const s of [-1, 1]) {
    const e = at(s * 0.42, h * 0.52);
    p.push(
      LP.place(
        LP.cyl(0.4 * k, 0.4 * k, 0.24 * k, 8, P.stoneDeep)
          .translate(0, -0.12 * k, 0)
          .rotateX(PI / 2),
        e,
      ),
    );
    eyes.push(
      LP.place(
        LP.cyl(0.25 * k, 0.25 * k, 0.32 * k, 6, 0xd6ff7a)
          .translate(0, -0.16 * k, 0)
          .rotateX(PI / 2),
        e,
      ),
    );
    p.push(LP.place(LP.ico(0.2 * k, 0, 0xd98a9a), { ...at(s * 0.85, h * 0.36), sz: 0.5 }));
  }
  if (mouth === 'smile')
    for (let i = -2; i <= 2; i++)
      p.push(
        LP.place(LP.box(0.24 * k, 0.12 * k, 0.24 * k, 0x3f545c), {
          ...at(i * 0.11, h * (0.29 + Math.abs(i) * 0.018)),
          rz: 0,
        }),
      );
  if (crown) {
    p.push(LP.cyl(0.62 * r, 0.66 * r, h * 0.1, 10, P.gold).translate(0, h * 0.76, 0));
    for (let i = 0; i < 8; i++)
      p.push(
        LP.place(LP.cone(0.13 * r, h * 0.2, 4, P.gold, { top: 0xffe9a0 }), {
          x: Math.cos((i * TAU) / 8) * r * 0.58,
          z: Math.sin((i * TAU) / 8) * r * 0.58,
          y: h * 0.85,
        }),
      );
  }
  return { stone: LP.merge(p), eyes: LP.merge(eyes) };
}
/** 슬라임 토템 기둥: 얼굴 셋이 층층이 → {stone, eyes} */
export function totem(o = {}) {
  const st = [],
    ey = [];
  let y = 0;
  [
    [1.15, 1.5, false],
    [1, 1.35, false],
    [0.85, 1.35, true],
  ].forEach(([r, h, crown], i) => {
    const s = slimeStatue({ r, h, crown, seed: i + (o.seed ?? 0), seg: 9 });
    st.push(s.stone.translate(0, y, 0));
    ey.push(s.eyes.translate(0, y, 0));
    y += h * 0.82;
  });
  return { stone: LP.merge(st), eyes: LP.merge(ey) };
}
/** 이끼 낀 돌벽 조각(폭 w, 높이 h). 윗면이 들쭉날쭉 */
export function ruinWall(w = 6, h = 6, o = {}) {
  const { d = 1.6, seed = 1, broken = 0.25 } = o,
    R = LP.rng(seed),
    p = [],
    rows = Math.round(h / 1.25),
    bh = h / rows;
  for (let j = 0; j < rows; j++) {
    let x = -w / 2;
    const off = j % 2 ? 0.7 : 0;
    while (x < w / 2 - 0.1) {
      let bw = Math.min(w / 2 - x, x === -w / 2 ? 1.5 - off * 0.8 : R.range(1.5, 2.4));
      if (w / 2 - x - bw < 0.6) bw = w / 2 - x;
      if (!(j >= rows - 2 && R() < broken * (j === rows - 1 ? 1.6 : 0.6)))
        p.push(
          LP.box(bw - 0.07, bh - 0.05, d * R.range(0.9, 1.06), R.pick([P.stone, 0xe6c896, 0xf8e8c4]), {
            up: j >= rows - 2 ? P.moss : 0xfff0cc,
            jitter: 0.08,
            seed: seed + j * 9 + Math.round(x * 5),
          }).translate(x + bw / 2, j * bh, 0),
        );
      x += bw;
    }
  }
  return LP.merge(p);
}
/** 돌기둥. broken이면 부러진 모양 */
export function pillar(h = 5, broken = false, seed = 1) {
  const p = [
    LP.bevelBox(1.7, 0.5, 1.7, 0.1, P.stoneDeep, { up: P.moss }),
    LP.place(LP.cyl(0.55, 0.65, h - 0.5, 8, P.stone, { top: P.stoneTop, jitter: 0.1, seed }), { y: 0.5 }),
  ];
  for (let i = 1; i < h - 1; i += 1.6) p.push(LP.cyl(0.7, 0.7, 0.16, 8, P.stoneDeep).translate(0, i, 0));
  if (broken) p.push(LP.place(LP.rock(0.6, P.stone, { up: P.moss, seed }), { y: h - 0.4 }));
  else
    p.push(
      LP.bevelBox(1.7, 0.45, 1.7, 0.1, P.stoneTop, { up: P.moss }).translate(0, h, 0),
      LP.place(LP.ico(0.5, 1, P.gold), { y: h + 0.75, sy: 0.8 }),
    );
  return LP.merge(p);
}
/** 룬이 새겨진 이정표 돌 → {stone, rune[softglow]} */
export function runeStone(seed = 1) {
  const R = LP.rng(seed),
    s = LP.place(
      LP.paint(
        LP.roughen(new THREE.CylinderGeometry(0.55, 0.85, 2.6, 6, 2), 0.1, seed).translate(0, 1.1, 0),
        P.stoneDeep,
        { top: P.stoneTop, up: P.moss },
      ),
      { sz: 0.6, rz: R.range(-0.1, 0.1) },
    );
  const r = [LP.place(LP.torus(0.24, 0.05, 4, 10, P.lime), { y: 1.55, z: 0.48 })];
  for (let i = 0; i < 3; i++)
    r.push(LP.box(0.08, 0.3, 0.08, P.lime).translate((i - 1) * 0.22, 0.75 + (i % 2) * 0.12, 0.52));
  return { stone: s, rune: LP.merge(r) };
}
