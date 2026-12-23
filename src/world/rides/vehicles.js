// 직접 모는 탈것과 그 친구들: vehicle, bumperArena, boostPad, ramp
import { THREE, LP, V, TAU, clamp, lerp, damp, wrap, mesh, rod, ball, lathe, tube, bulb, bulbMat, starGeo, around, doll, Swarm, PASTEL, safeSpot, wet, DOWN } from './util.js';
import { hopTo, Ride } from './base.js';
import { wheel, eyes, side } from './cars.js';

const { place, merge, box, cyl, cone, ico, bevelBox, torus, extrude } = LP;
const _p = V();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const X = V(1, 0, 0);
const Y = V(0, 1, 0);

/** 네 바퀴 자리 */
const four = (x, z0, z1, r, r2 = r) => [
  { at: [x, r, z1], s: 1, steer: true, side: 1 },
  { at: [-x, r, z1], s: 1, steer: true, side: -1 },
  { at: [x, r2, z0], s: r2 / r, side: 1 },
  { at: [-x, r2, z0], s: r2 / r, side: -1 },
];
const beam = (x, y, z, r = 0.15) => [ball(r * 1.25, r * 1.25, r * 0.8, 0xffffff).translate(x, y, z - 0.03), ball(r, r, r * 0.8, 0xfff2a8).translate(x, y, z + 0.04)];
/** 네 다리(엉덩이 관절이 원점) */
const legSet = (x, y, z0, z1, amp = 0.55) => [
  { at: [x, y, z1], ph: 0, amp },
  { at: [-x, y, z1], ph: Math.PI, amp },
  { at: [x, y, z0], ph: Math.PI, amp },
  { at: [-x, y, z0], ph: 0, amp },
];
/**
 * 탈것 모양. {body, wheels?:{geo,at:[...],r}, legs?:{geo,at}, seatY, h(머리 위 화살표 높이), tune, sound, floats?, fly?, hover?, dust}
 * 슬라임은 항상 원점 위 seatY 에 앉는다. +Z가 앞, 바닥이 y=0.
 */
export const VEHICLES = {
  /** 당근 자동차 */
  carrot(c) {
    const o = c.body ?? 0xff9440;
    const body = [
      lathe([[0, -1.55], [0.55, -1.5], [0.86, -1.15], [0.92, -0.5], [0.84, 0.2], [0.68, 0.95], [0.46, 1.6], [0.22, 2.05], [0, 2.2]], 10, o, { jitter: 0.06 }).rotateX(Math.PI / 2).scale(1, 0.82, 1).translate(0, 0.78, 0),
      ...[0.55, 1.1, 1.55].map((z, i) => place(torus(0.74 - i * 0.16, 0.035, 4, 12, 0xe87a28), { y: 0.78, z, sy: 0.82 })),
      place(torus(0.66, 0.13, 6, 14, 0xfff0d8).rotateX(Math.PI / 2), { y: 1.36, sz: 1.08 }),
      place(cyl(0.58, 0.58, 0.12, 12, 0x8a4f30), { y: 1.28 }),
      place(bevelBox(0.95, 0.62, 0.2, 0.09, 0xfff0d8), { y: 1.35, z: -0.68, rx: -0.2 }),
      ...eyes(0.34, 1.12, 1.28, 0.2),
      place(torus(0.17, 0.045, 4, 8, 0x8a3f30), { y: 0.82, z: 1.62, rz: Math.PI, rx: 0.3 }),
      ...[-0.45, 0, 0.45].flatMap((a, i) => [place(ball(0.17, 0.75, 0.2, i === 1 ? 0x7ed957 : 0x5cc04a), { x: a * 0.9, y: 1.5 - Math.abs(a) * 0.3, z: -1.75, rx: -0.75, rz: -a * 1.3 })]),
      ...[[1, 0.95], [-1, 0.95], [1, -0.85], [-1, -0.85]].map(([s, z]) => place(ball(0.24, 0.3, 0.52, 0x7ed957), { x: s * 0.86, y: 0.72, z })),
    ];
    return { body: merge(body), wheels: { geo: wheel(0.4, 0.34, 0x5a4a5e, 0xffe27a), at: four(0.94, -0.85, 0.95, 0.4, 0.46), r: 0.4 }, seatY: 1.18, h: 3.1, tune: { speed: 15 }, sound: 'engine', label: '당근 자동차' };
  },
  /** 범퍼카 */
  bumper(c) {
    const o = c.body ?? 0xff5f86;
    return {
      body: merge([
        place(lathe([[0.95, 0.12], [1.02, 0.28], [0.95, 0.6], [0.72, 0.86], [0.6, 0.9]], 12, o), { sz: 1.22 }),
        place(torus(1.04, 0.2, 7, 18, c.trim ?? 0x4a4460).rotateX(Math.PI / 2), { y: 0.36, sz: 1.2 }),
        place(cyl(0.72, 0.72, 0.1, 12, 0x5a3f6e), { y: 0.72, sz: 1.2 }),
        place(bevelBox(1.0, 0.85, 0.24, 0.1, 0xfff0d8), { y: 0.72, z: -0.72, rx: -0.16 }),
        ...[-1, 1].flatMap((s) => beam(s * 0.5, 0.66, 1.06, 0.15)),
        place(starGeo(0.3, 0.1, 0xffe35c), { y: 0.92, z: 0.82, rx: -0.9 }),
        rod([0, 0.75, 0.62], [0, 1.18, 0.42], 0.05, 0xd8d2ea, 5),
        place(torus(0.2, 0.05, 5, 10, 0x4a4460), { y: 1.2, z: 0.42, rx: -0.9 }),
        rod([0, 0.9, -0.95], [0, 2.7, -1.15], [0.06, 0.03], 0xd8d2ea, 5),
        ico(0.15, 1, 0xffe35c).translate(0, 2.78, -1.16),
      ]),
      seatY: 0.72,
      h: 3.1,
      tune: { speed: 11, accel: 20, turn: 5, jump: 7 },
      sound: 'engine',
      label: '범퍼카',
    };
  },
  /** 눈썰매 스쿠터 */
  snowmobile(c) {
    const o = c.body ?? 0x4fa8f0;
    const parts = [
      side([[-1.35, 0.42], [0.95, 0.42], [1.5, 0.62], [1.62, 0.92], [0.95, 1.2], [0.5, 1.3], [0.35, 0.86], [-0.9, 0.86], [-1.35, 0.98]], 1.0, o, { bevel: 0.12 }),
      place(bevelBox(0.82, 0.24, 1.35, 0.1, 0x4a4460), { y: 0.84, z: -0.3 }),
      place(bevelBox(1.02, 0.1, 0.9, 0.04, c.trim ?? 0xffd45c), { y: 1.05, z: 0.98, rx: 0.42 }),
      place(extrude([[-0.42, 0], [0.42, 0], [0.32, 0.42], [-0.32, 0.42]], 0.06, 0xd6f2ff), { y: 1.28, z: 0.68, rx: -0.5 }),
      rod([-0.52, 1.38, 0.4], [0.52, 1.38, 0.4], 0.06, 0x4a4460, 6),
      ...[-1, 1].flatMap((s) => [ico(0.1, 0, 0xffd45c).translate(s * 0.55, 1.38, 0.4), ...beam(s * 0.29, 0.9, 1.66, 0.17)]),
      bevelBox(0.72, 0.34, 2.0, 0.14, 0x4a4460).translate(0, 0.06, -0.4),
      ...[-1.1, -0.7, -0.3, 0.1, 0.4].map((z) => box(0.78, 0.07, 0.1, 0x7a7494).translate(0, 0.02, z)),
    ];
    for (const s of [-1, 1]) {
      parts.push(tube([[s * 0.68, 0.06, 0.2], [s * 0.68, 0.05, 1.3], [s * 0.68, 0.16, 1.75], [s * 0.68, 0.45, 1.98]], 0.09, 0xff6f7e, { n: 10, seg: 5 }), rod([s * 0.68, 0.1, 1.05], [s * 0.4, 0.6, 1.0], 0.06, 0xd8d2ea, 5));
    }
    return { body: merge(parts), seatY: 0.96, h: 2.9, tune: { speed: 17, accel: 20, turn: 4.6 }, sound: 'engine', grip: 3, dust: [0xffffff, 0xe4f6ff], label: '눈썰매 스쿠터' };
  },
  /** 통통배 */
  boat(c) {
    const o = c.body ?? 0xff6f7e;
    const rows = [];
    const top = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const z = lerp(-1.6, 2.0, t);
      const w = 0.98 * (1 - 0.95 * clamp((t - 0.35) / 0.65) ** 2.2);
      const h = 0.72 + 0.4 * clamp((t - 0.4) / 0.6) ** 2;
      const low = -0.35 + 0.35 * clamp((t - 0.55) / 0.45) ** 2;
      rows.push([[w * 1.04, h, z], [w, 0.3, z], [w * 0.62, low, z], [-w * 0.62, low, z], [-w, 0.3, z], [-w * 1.04, h, z]]);
      top.push([[w * 1.04, h, z], [w * 0.84, h, z], [w * 0.8, 0.42, z], [-w * 0.8, 0.42, z], [-w * 0.84, h, z], [-w * 1.04, h, z]]);
    }
    const strip = (rr, cols, f) => cols.map((k, e) => {
      const v = [];
      for (let i = 0; i < rr.length - 1; i++) {
        const [a, b, d, g] = [rr[i][e], rr[i][e + 1], rr[i + 1][e + 1], rr[i + 1][e]];
        v.push(...(f ? [a, d, b, a, g, d] : [a, b, d, a, d, g]).flat());
      }
      const q = new THREE.BufferGeometry();
      q.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      return LP.paint(q, k, { jitter: 0.04, seed: e });
    });
    const parts = [
      ...strip(rows, [0xfff4e4, o, 0xc9505e, o, 0xfff4e4], true),
      ...strip(top, [0xffd45c, 0xe8b27a, 0xd99a62, 0xe8b27a, 0xffd45c], false),
      place(box(1.9, 1.05, 0.12, o), { y: -0.33, z: -1.56 }),
      place(bevelBox(1.3, 0.2, 0.7, 0.06, 0xfff0d8), { y: 0.5, z: -0.1 }),
      place(bevelBox(1.25, 0.6, 0.55, 0.1, 0x6fc8ff), { y: 0.55, z: 0.95 }),
      place(torus(0.22, 0.05, 5, 10, 0x8a5a3c), { y: 1.18, z: 0.62, rx: -0.6 }),
      cyl(0.2, 0.24, 0.75, 9, 0xffd45c).translate(0, 0.6, -1.2),
      cyl(0.24, 0.24, 0.14, 9, 0xff6f7e).translate(0, 1.3, -1.2),
      place(torus(0.3, 0.1, 6, 12, 0xffffff), { x: 1.0, y: 0.48, z: -0.5, ry: Math.PI / 2 }),
      place(torus(0.3, 0.1, 6, 12, 0xffffff), { x: -1.0, y: 0.48, z: -0.5, ry: Math.PI / 2 }),
      ...eyes(0.36, 0.78, 1.5, 0.14),
    ];
    return { body: merge(parts), seatY: 0.62, h: 2.9, tune: { speed: 14, accel: 15, turn: 3.6, jump: 7 }, floats: ['water'], water: true, sound: 'engine', grip: 2.4, dust: [0xffffff, 0xaeeaff], label: '통통배' };
  },
  /** 오리 배 (느긋) */
  duck(c) {
    const o = c.body ?? 0xffd84f;
    return {
      body: merge([
        place(ball(0.98, 0.66, 1.4, o, 2, { top: 0xfff0a0, topMix: 0.6 }), { y: 0.35 }),
        place(torus(0.62, 0.13, 6, 14, 0xff8f6a).rotateX(Math.PI / 2), { y: 0.9 }),
        place(cyl(0.56, 0.56, 0.1, 12, 0xd98a4a), { y: 0.86 }),
        rod([0, 0.6, 0.85], [0, 1.35, 1.1], [0.42, 0.34], o, 8),
        place(ball(0.52, 0.52, 0.5, o, 2, { top: 0xfff0a0, topMix: 0.5 }), { y: 1.62, z: 1.18 }),
        place(ball(0.28, 0.1, 0.32, 0xff9a3c), { y: 1.52, z: 1.72 }),
        ...eyes(0.24, 1.78, 1.53, 0.12),
        ...[-1, 1].map((s) => place(ball(0.16, 0.36, 0.78, 0xffe98a), { x: s * 0.92, y: 0.55, z: -0.15, rx: -0.15 })),
        place(cone(0.36, 0.62, 5, o), { y: 0.6, z: -1.2, rx: -0.9 }),
      ]),
      seatY: 0.82, h: 2.9, tune: { speed: 12, accel: 13, turn: 3.6, jump: 7 }, floats: ['water'], water: true, sound: 'squeak', grip: 2.4, dust: [0xffffff, 0xaeeaff], label: '오리 배',
    };
  },
  /** 낙타 */
  camel(c) {
    const o = c.body ?? 0xeabb74;
    return {
      body: merge([
        place(ball(0.6, 0.52, 1.05, o, 2, { top: 0xf8dca0, topMix: 0.4 }), { y: 1.35 }),
        place(ball(0.42, 0.42, 0.36, o), { y: 1.82, z: -0.78 }),
        place(ball(0.36, 0.34, 0.3, o), { y: 1.78, z: 0.7 }),
        rod([0, 1.4, 0.8], [0, 1.2, 1.35], [0.32, 0.25], o, 8),
        rod([0, 1.2, 1.33], [0, 2.3, 1.6], [0.25, 0.19], o, 8),
        place(ball(0.26, 0.26, 0.46, o), { y: 2.4, z: 1.82 }),
        ball(0.22, 0.17, 0.2, 0xf8dfb0).translate(0, 2.3, 2.14),
        ...eyes(0.21, 2.54, 1.92, 0.1),
        ...[-1, 1].map((s) => place(ball(0.07, 0.15, 0.06, 0xc98f4f), { x: s * 0.26, y: 2.64, z: 1.6, rz: -s * 0.4 })),
        ball(0.2, 0.14, 0.16, 0xa8713c).translate(0, 2.66, 1.68),
        place(ball(0.66, 0.14, 0.58, c.trim ?? 0xe0567a), { y: 1.82 }),
        ...[-1, 1].map((s) => place(bevelBox(0.1, 0.72, 0.95, 0.04, c.trim ?? 0xe0567a), { x: s * 0.6, y: 1.12, rz: s * 0.06 })),
        ...[-1, 1].flatMap((s) => [-0.36, -0.12, 0.12, 0.36].map((z, i) => ico(0.08, 0, PASTEL[i + 1]).translate(s * 0.63, 1.08, z))),
        ...[-1, 1].map((s) => rod([s * 0.22, 2.3, 1.95], [s * 0.35, 1.95, 0.45], 0.025, 0xffd45c, 3)),
        rod([0, 1.5, -1.0], [0, 1.0, -1.3], [0.08, 0.05], o, 5),
        ico(0.13, 0, 0xa8713c).translate(0, 0.95, -1.32),
      ]),
      legs: { geo: merge([rod([0, 0.1, 0], [0, -0.62, 0.04], [0.19, 0.12], o, 7), rod([0, -0.6, 0.04], [0, -1.02, 0], [0.12, 0.1], o, 6), place(cyl(0.15, 0.18, 0.14, 8, 0xa8713c), { y: -1.12, z: 0.03 })]), at: legSet(0.36, 1.12, -0.68, 0.68) },
      seatY: 1.72, h: 3.7, tune: { speed: 13, turn: 6, jump: 11 }, sound: 'hoof', bob: 0.09, grip: 9, label: '낙타',
    };
  },
  /** 아기 공룡 */
  dino(c) {
    const o = c.body ?? 0x7fd86a;
    const b2 = c.trim ?? 0xfff0b0;
    return {
      body: merge([
        place(ball(0.68, 0.72, 0.88, o, 2, { top: 0xc4f59a, topMix: 0.45 }), { y: 1.25 }),
        place(ball(0.5, 0.56, 0.72, b2, 1), { y: 1.12, z: 0.26 }),
        rod([0, 1.5, 0.45], [0, 2.15, 0.95], [0.46, 0.36], o, 8),
        place(ball(0.52, 0.45, 0.56, o, 2, { top: 0xc4f59a, topMix: 0.4 }), { y: 2.4, z: 1.18 }),
        place(ball(0.42, 0.28, 0.42, 0xa4e888), { y: 2.24, z: 1.62 }),
        ...eyes(0.27, 2.62, 1.52, 0.15),
        ...[-1, 1].flatMap((s) => [ico(0.05, 0, 0x4a9a44).translate(s * 0.13, 2.36, 1.98), ball(0.11, 0.07, 0.06, 0xff9fb0).translate(s * 0.38, 2.28, 1.72), rod([s * 0.5, 1.6, 0.75], [s * 0.62, 1.3, 1.1], [0.12, 0.09], o, 5)]),
        rod([0, 1.1, -0.6], [0, 0.75, -1.3], [0.48, 0.28], o, 8),
        rod([0, 0.75, -1.28], [0, 0.95, -1.95], [0.28, 0.06], o, 7),
        ...[[1.78, 2.55, 0.62], [1.62, 2.05, 0.4], [0, 1.55, -0.85], [0, 1.12, -1.25]].map(([, y, z], i) => place(cone(0.17, 0.42, 4, 0xff9a5c), { y, z, rx: -0.6 - i * 0.1, sx: 0.5 })),
        place(ball(0.52, 0.12, 0.5, 0xff7a92), { y: 1.95, z: -0.08 }),
        place(bevelBox(0.8, 0.45, 0.14, 0.06, 0xff9fb0), { y: 1.92, z: -0.5, rx: -0.3 }),
      ]),
      legs: { geo: merge([ball(0.28, 0.42, 0.34, o).translate(0, -0.2, 0), rod([0, -0.4, 0], [0, -0.78, 0.04], [0.17, 0.14], o, 6), place(ball(0.22, 0.13, 0.34, 0xa4e888), { y: -0.82, z: 0.12 })]), at: [{ at: [0.46, 0.94, -0.1], ph: 0, amp: 0.7 }, { at: [-0.46, 0.94, -0.1], ph: Math.PI, amp: 0.7 }] },
      seatY: 1.98, h: 3.7, tune: { speed: 14, turn: 7, jump: 13 }, sound: 'hoof', bob: 0.12, grip: 9, label: '아기 공룡',
    };
  },
  /** 달 탐사차 */
  rover(c) {
    const o = c.body ?? 0xf4f2ff;
    const g = c.trim ?? 0xffc84a;
    return {
      body: merge([
        bevelBox(1.35, 0.3, 2.3, 0.08, o).translate(0, 0.62, 0),
        bevelBox(1.5, 0.12, 2.45, 0.04, g).translate(0, 0.6, 0),
        place(bevelBox(1.0, 0.24, 0.8, 0.08, 0x8f7ae0), { y: 0.9 }),
        place(bevelBox(1.0, 0.8, 0.2, 0.08, 0x8f7ae0), { y: 0.95, z: -0.5, rx: -0.2 }),
        place(bevelBox(0.95, 0.55, 0.4, 0.1, o), { y: 0.85, z: 0.95 }),
        ...[-1, 1].flatMap((s) => beam(s * 0.3, 1.12, 1.17, 0.13)),
        rod([0.55, 0.9, -1.0], [0.55, 2.0, -1.05], 0.045, 0xd8d2ea, 5),
        place(lathe([[0, 0], [0.32, 0.08], [0.55, 0.28], [0.5, 0.3], [0.28, 0.14], [0, 0.1]], 11, 0xffffff), { x: 0.55, y: 2.0, z: -1.05, rx: 0.7 }),
        place(ico(0.09, 0, 0xff6f7e), { x: 0.55, y: 2.32, z: -0.8 }),
        ...[-1, 1].map((s) => place(bevelBox(0.62, 0.06, 1.0, 0.02, 0x4a7fe0), { x: s * 1.02, y: 1.22, z: -0.75, rz: s * 0.3 })),
        ...[-1, 1].map((s) => rod([s * 0.6, 0.8, -0.75], [s * 0.95, 1.2, -0.75], 0.04, 0xd8d2ea, 4)),
        ...[[1, 1], [-1, 1], [1, -1], [-1, -1], [1, 0], [-1, 0]].map(([s, z]) => rod([s * 0.5, 0.72, z * 0.55], [s * 0.98, 0.46, z * 1.05], 0.07, 0xb8b2cc, 5)),
      ]),
      wheels: { geo: merge([cyl(0.46, 0.46, 0.4, 12, 0xb8b2cc, { jitter: 0.08 }).translate(0, -0.2, 0).rotateZ(Math.PI / 2), ...around(8, (a) => [place(box(0.42, 0.1, 0.12, 0x8a84a4), { y: Math.cos(a) * 0.44, z: Math.sin(a) * 0.44, rx: a })]), cyl(0.2, 0.2, 0.46, 8, g).translate(0, -0.23, 0).rotateZ(Math.PI / 2)]), at: [...four(1.05, -1.05, 1.05, 0.46), { at: [1.1, 0.46, 0], s: 1, side: 1 }, { at: [-1.1, 0.46, 0], s: 1, side: -1 }], r: 0.46 },
      seatY: 1.08, h: 3.2, tune: { speed: 14, accel: 18, gravity: 16, fall: 18, jump: 11, turn: 4.6 }, sound: 'engine', grip: 5, label: '달 탐사차',
    };
  },
  /** 마법 빗자루 */
  broom(c) {
    return {
      body: merge([
        tube([[0, 0.5, -1.0], [0, 0.42, 0], [0, 0.5, 1.1], [0, 0.78, 1.95]], 0.09, c.body ?? 0xa9713f, { n: 12, seg: 7 }),
        place(lathe([[0.1, 0], [0.34, 0.3], [0.46, 0.8], [0.32, 1.35], [0, 1.5]], 9, c.trim ?? 0xffcf6a, { jitter: 0.12 }).rotateX(-Math.PI / 2), { y: 0.5, z: -0.85 }),
        place(torus(0.2, 0.06, 5, 10, 0xff6f9e), { y: 0.5, z: -1.02 }),
        place(torus(0.3, 0.05, 5, 10, 0xff6f9e), { y: 0.5, z: -1.2 }),
        ...[-1, 1].map((s) => place(ball(0.26, 0.17, 0.08, 0xff6f9e), { x: s * 0.24, y: 0.72, z: -0.95, rz: s * 0.5 })),
        place(ball(0.4, 0.13, 0.46, 0x8f7ae0), { y: 0.56 }),
        place(starGeo(0.26, 0.1, 0xffe35c), { y: 0.86, z: 2.02 }),
      ]),
      seatY: 0.66, h: 2.6, tune: { speed: 14, accel: 22, turn: 5, jump: 8, fly: 6.5, gravity: 18, fall: 10, maxFall: 2.8 }, fly: true, hover: 0.3, sound: 'none', grip: 5, dust: [0xffe66d, 0xff9fd0, 0x9fe8ff], glow: 1.8, label: '마법 빗자루',
    };
  },
  /** 구름 */
  cloud(c) {
    return {
      body: merge([
        ...[[0, 0.42, 0, 0.85], [0.75, 0.36, 0.15, 0.6], [-0.75, 0.36, 0.1, 0.62], [0.28, 0.4, 0.75, 0.58], [-0.3, 0.38, 0.72, 0.52], [-0.32, 0.36, -0.78, 0.6], [0.42, 0.34, -0.7, 0.52]].map(([x, y, z, r], i) => place(LP.paint(new THREE.IcosahedronGeometry(r, 1).scale(1, 0.62, 1), 0xc6d9ff, { top: c.body ?? 0xffffff, jitter: 0.015, seed: i }), { x, y, z })),
        ...eyes(0.22, 0.46, 1.27, 0.1),
        ...[-1, 1].map((s) => ball(0.1, 0.06, 0.05, 0xffa3c0).translate(s * 0.42, 0.34, 1.24)),
      ]),
      seatY: 0.74, h: 2.6, tune: { speed: 12, accel: 16, turn: 5, jump: 8, fly: 6, gravity: 18, fall: 9, maxFall: 2.2 }, fly: true, hover: 0.25, sound: 'none', grip: 3, dust: [0xffffff, 0xdcebff], label: '뭉게구름',
    };
  },
  /** 무당벌레 */
  bug(c) {
    const o = c.body ?? 0xff5a5f;
    return {
      body: merge([
        place(LP.paint(new THREE.SphereGeometry(1.08, 12, 6, 0, TAU, 0, Math.PI / 2).scale(1, 0.82, 1.22), o, { jitter: 0.03 }), { y: 0.36, z: -0.12 }),
        cyl(1.06, 1.0, 0.2, 12, 0x4a4460).scale(1, 1, 1.22).translate(0, 0.26, -0.12),
        place(ball(0.58, 0.5, 0.45, 0x4a4460, 1), { y: 0.68, z: 1.18 }),
        ...eyes(0.27, 0.86, 1.5, 0.18),
        ...[-1, 1].flatMap((s) => [rod([s * 0.2, 1.1, 1.2], [s * 0.42, 1.65, 1.45], 0.035, 0x4a4460, 4), ico(0.1, 0, 0xffd45c).translate(s * 0.42, 1.68, 1.46)]),
        ...[[0.72, 0.62, 0.35], [-0.72, 0.62, 0.35], [0.78, 0.6, -0.55], [-0.78, 0.6, -0.55], [0.38, 0.92, -0.85], [-0.38, 0.92, -0.85]].map(([x, y, z]) => ball(0.21, 0.2, 0.22, 0x4a4460).translate(x, y + 0.08, z)),
        place(torus(0.6, 0.12, 6, 14, 0xfff0d8).rotateX(Math.PI / 2), { y: 1.18 }),
        place(cyl(0.55, 0.55, 0.1, 12, 0x7a3f4e), { y: 1.12 }),
      ]),
      wheels: { geo: wheel(0.36, 0.3, 0x4a4460, 0xffe27a), at: four(0.92, -0.95, 0.8, 0.36), r: 0.36 },
      seatY: 1.05, h: 3, tune: { speed: 15.5, accel: 26, turn: 7 }, sound: 'engine', label: '무당벌레 차',
    };
  },
};

let arrowCache;
function arrowGeo() {
  arrowCache ??= LP.extrude([[0, -0.55], [0.5, 0.05], [0.2, 0.05], [0.2, 0.55], [-0.2, 0.55], [-0.2, 0.05], [-0.5, 0.05]], 0.2, 0xffd23d, { bevel: 0.05 });
  return arrowCache.clone();
}

/** 배가 물가에서 뭍으로 올라올 수 있는 거리(m) */
const SHORE = 1.4;

// ───────────────── 직접 모는 탈것 ─────────────────
export class Vehicle {
  /**
   * o:{x,z,y?,ry, kind(VEHICLES 이름 또는 {body,…}), colors:{body,trim}, label, tune(덮어쓰기), zone:{x,z,r}, quest(처음 몰면 진행), bonus, home:false(복귀 끔), ceil(나는 탈것 높이 제한 16), onDrive, onExit, mark:false}
   */
  constructor(b, o) {
    this.b = b;
    this.level = b.level;
    this.o = o = { bonus: 5, ceil: 16, kind: 'carrot', ...o };
    const make = typeof o.kind === 'string' ? VEHICLES[o.kind] : null;
    if (typeof o.kind === 'string' && !make) throw new Error('모르는 탈것: ' + o.kind);
    const d = (this.def = make ? make(o.colors ?? {}) : o.kind);
    this.label = o.label ?? d.label ?? '탈것';
    this.home = V(o.x, o.y ?? b.heightAt(o.x, o.z) ?? 0, o.z);
    this.homeRy = o.ry ?? 0;
    this.g = new THREE.Group();
    this.g.position.copy(this.home);
    this.g.rotation.y = this.homeRy;
    this.pos = this.g.position;
    this.size = 4;
    this.inner = new THREE.Group();
    this.g.add(this.inner);
    this.inner.add(mesh(d.body));
    if (d.wheels) this.wheels = new Swarm(this.inner, d.wheels.geo, d.wheels.at.length);
    if (d.legs) this.legs = new Swarm(this.inner, d.legs.geo, d.legs.at.length);
    this.arrow = mesh(arrowGeo(), 'softglow', false);
    this.g.add(this.arrow);
    this.level.scene.add(this.g);
    if (o.mark !== false) this.mark = { icon: 'car', label: this.label };
    this.roll = 0;
    this.pitch = 0;
    this.lean = 0;
    this.dist = 0;
    this.steer = 0;
    this.boost = 0;
    this.cool = 0;
    this.armed = true;
    this.vy = 0;
    this.settled = false;
    this.away = 0;
    this.squash = 0;
    this.drives = 0;
    this.lastVel = V();
    this.normal = V(0, 1, 0);
    const fly = d.fly;
    const tune = { speed: 15, accel: 24, airAccel: 14, turn: 5.5, jump: 8.5, jumps: 1, ...d.tune, ...o.tune };
    this.v = {
      label: this.label,
      tune,
      floats: o.floats ?? d.floats,
      seatY: d.seatY + (d.hover ?? 0),
      obj: this.g,
      zone: o.zone ?? (fly ? { x: o.x, z: o.z, r: 60 } : null),
      cam: { dist: fly ? 12 : 10.5, pitch: 0.38, follow: 1.9, ...o.cam },
      onDrive: (p, dt) => this._onDrive(p, dt),
      onExit: (p) => this._onExit(p),
    };
    const all = (this.level.vehicles ??= {});
    // 이름이 같은 탈것 두 대가 서로를 지우면 부스트 발판·밀치기가 한 대에만 듣는다
    const name = o.id ?? this.label;
    let key = name;
    for (let n = 2; all[key]; n++) key = `${name} ${n}`;
    this.key = key;
    all[key] = this;
  }
  get driving() {
    return !!this.driver;
  }
  // ── 타기/내리기 ─────────────────────────────────
  step(dt, game) {
    this.game = game;
    const p = game.player;
    this.cool -= dt;
    // 폴짝 올라타던 중에 순간이동·방울로 끊기면 다시 탈 수 있게 한다
    if (this.boarding && !p.mounted) this.boarding = false;
    if (this.driver) {
      if (p.vehicle !== this.v) this.driver = null;
      else return;
    }
    if (this.shore) {
      const s = this.shore;
      this.shore = null;
      if (s === 'none') {
        if (p.state === 'play' && !p.mounted) p.bubbleTo(p.safe[0] ?? p.checkpoint);
      } else hopTo(p, s, null, { h: 2.6 });
    }
    if (p.state === 'bubble' && this.cool > 1) {
      this.cool = 0.5;
      this._goHome(game);
    }
    this._park(dt, game, p);
    if (this.off) return;
    const dx = p.pos.x - this.pos.x;
    const dz = p.pos.z - this.pos.z;
    const dy = p.pos.y - p.radius - this.pos.y;
    const d = Math.hypot(dx, dz);
    const inside = dy > -1.6 && dy < (this.def.water ? 3.2 : 2);
    // 배는 물가에 서서도 폴짝 올라탈 수 있게 넉넉히
    const reach = this.o.boardR ?? (this.def.water ? 4.2 : 1.9);
    if (!this.armed) {
      if (this.cool <= 0 && (d > reach + 0.6 || !inside)) this.armed = true;
      return;
    }
    if (this.boarding || this.cool > 0 || d > reach || !inside || p.state !== 'play' || p.mounted || p.vehicle || game.state !== 'play' || (this.level._rideCool ?? 0) > this.level.time) return;
    if (this.o.when && !this.o.when(game)) {
      game.hint('ridelock' + this.label, this.o.lockedHint ?? `${this.label}, 아직은 탈 수 없어!`);
      return;
    }
    this.boarding = true;
    const seat = V(this.pos.x, this.pos.y + this.v.seatY + p.radius, this.pos.z);
    game.audio.sfx('ride_start');
    if (!hopTo(p, seat, () => this._drive(game), { h: 0.9, dur: 0.32, label: this.label })) this.boarding = false;
  }
  _drive(game) {
    const p = game.player;
    this.boarding = false;
    p.pos.set(this.pos.x, this.pos.y + p.radius + 0.03, this.pos.z);
    p.vel.set(0, 0, 0);
    p.facing = this.g.rotation.y;
    if (!p.drive(this.v)) return;
    this.driver = p;
    this.drives++;
    this.speed0 = this.v.T.speed;
    this.wetAt = null;
    this.boost = 0;
    this.lastVel.set(0, 0, 0);
    game.audio.sfx(this.def.sound === 'engine' ? 'honk' : 'jump');
    if (this.drives === 1) {
      for (let i = 0; i < this.o.bonus; i++) game.after(0.2 + i * 0.07, () => game.collectCoin(p.pos));
      if (this.o.quest) this.level.progress(this.o.quest);
    }
    game.hint('drive' + (this.def.fly ? 'fly' : ''), this.def.fly ? '점프를 꾹 누르면 날아올라! 내릴 때는 R키나 내리기 버튼!' : '달려 보자! 내릴 때는 R키나 내리기 버튼을 눌러.');
  }
  _onExit(p) {
    this.driver = null;
    this.cool = 1.5;
    this.armed = false;
    this.settled = false;
    this.vy = Math.min(0, p.vel.y);
    this.level._rideCool = this.level.time + 0.6;
    this.pos.set(p.pos.x, p.pos.y - p.radius, p.pos.z);
    this.o.onExit?.(p, this);
    if (p.state !== 'play') return;
    // 옆으로 폴짝: 바닥이 있는 쪽을 고른다. 물 위라면 가까운 물가로 뛴다
    const ph = this.level.physics;
    const f = p.facing;
    const floats = { water: ['water'], fire: ['lava'], ice: ['water', 'lava'] }[p.element] ?? [];
    for (const a of [Math.PI / 2, -Math.PI / 2, Math.PI, 0]) {
      const d = V(Math.sin(f + a), 0, Math.cos(f + a));
      if (ph.raycast(p.pos, d, 2.4, { staticOnly: true })) continue;
      const x = p.pos.x + d.x * 2;
      const z = p.pos.z + d.z * 2;
      const h = ph.raycast(_p.set(x, p.pos.y + 1.5, z), DOWN, this.def.fly ? 40 : 6, { staticOnly: true });
      if (!h || h.normal.y < 0.7 || wet(this.level, x, h.point.y, z, floats)) continue;
      p.ride.set(d.x * 6.5, 0, d.z * 6.5);
      p.vel.x = p.vel.z = 0;
      return;
    }
    if (floats.length && this.level.physics.liquids.some((l) => floats.includes(l.type) && l.contains(p.pos.x, p.pos.z))) return;
    // 투명 벽이나 닫힌 문 너머의 땅으로는 보내지 않는다
    const to = V();
    const ok = (x, z) => {
      to.set(x, p.pos.y + 0.4, z);
      return !ph.wallBetween(p.pos, to) && !ph.gateBetween(p.pos, to);
    };
    this.shore = safeSpot(this.level, p.pos, { maxR: 15, up: 5, down: 9, ok }) ?? 'none';
  }
  /** 세워 둔 동안: 바닥에 내려앉고, 멀리 두고 떠나면 제자리로 */
  _park(dt, game, p) {
    if (this.pos.distanceToSquared(this.home) > 9 && this.o.home !== false) {
      const far = p.pos.distanceTo(this.pos);
      this.away = far > 38 ? this.away + dt : far > 22 ? this.away + dt * 0.3 : 0;
      if (this.away > 6) this._goHome(game);
    } else this.away = 0;
    if (this.settled) return;
    this.vy -= 30 * dt;
    let y = this.pos.y + Math.max(-20, this.vy) * dt;
    const h = this.level.physics.raycast(_p.set(this.pos.x, this.pos.y + 1.2, this.pos.z), DOWN, 40, { staticOnly: true });
    let gy = h ? h.point.y : null;
    if (h) this.normal.copy(h.normal);
    const l = this.level.physics.liquids.find((q) => q.contains(this.pos.x, this.pos.z));
    if (l && (gy == null || gy < l.y)) {
      if (!this.v.floats?.includes(l.type) && this.pos.y < l.y) return this._goHome(game);
      gy = this.v.floats?.includes(l.type) ? l.y - 0.05 : null;
      this.normal.set(0, 1, 0);
    }
    if (gy == null && y < this.home.y - 30) return this._goHome(game);
    if (gy != null && y <= gy) {
      y = gy;
      this.vy = 0;
      this.settled = true;
    }
    this.pos.y = y;
  }
  _goHome(game) {
    const puff = (q) => !this.off && game.particles.burst({ pos: _p.copy(q).setY(q.y + 1), colors: [0xffffff, 0xffe9a8], count: 22, speed: 5, radius: 1, size: 0.24, gravity: 1, life: 0.7 });
    puff(this.pos);
    this.pos.copy(this.home);
    this.g.rotation.y = this.homeRy;
    this.away = 0;
    this.vy = 0;
    this.settled = false;
    this.armed = true;
    this.normal.set(0, 1, 0);
    puff(this.pos);
  }

  // ── 달리기 ─────────────────────────────────────
  _onDrive(p, dt) {
    const game = this.game;
    const T = this.v.T;
    const d = this.def;
    this.boost = Math.max(0, this.boost - dt);
    let k = this.boost > 0 ? 1.7 : 1;
    if (d.water && p.onGround && !p.floating) {
      k *= 0.35;
      game.hint('boatland', `${this.label}는 물 위에서 쌩쌩 달려!`);
    }
    if (d.water) this._ashore(p, game);
    T.speed = this.speed0 * k;
    T.accel = (this.v.tune.accel ?? 24) * (this.boost > 0 ? 2 : 1);
    // 바퀴는 앞으로만 구른다: 옆으로 미끄러지는 속도를 앞쪽으로 돌려 준다
    const fx = Math.sin(p.facing);
    const fz = Math.cos(p.facing);
    const f = p.vel.x * fx + p.vel.z * fz;
    const sx = p.vel.x - fx * f;
    const sz = p.vel.z - fz * f;
    const slip = Math.hypot(sx, sz);
    const g = damp(p.onGround ? d.grip ?? 6 : 1.5, dt);
    const keep = slip * g * 0.55 * Math.sign(f || 1);
    p.vel.x += fx * keep - sx * g;
    p.vel.z += fz * keep - sz * g;
    this.slip = slip;
    this.fwd = f;
    if (d.fly && p.pos.y > this.home.y + this.o.ceil) p.vel.y = Math.min(p.vel.y, 0);
    if (p.attackCd > 0.33 && d.sound === 'engine') game.audio.sfx('honk');
    if (p.onGround) this.normal.lerp(p.normal, damp(9, dt)).normalize();
    else this.normal.lerp(Y, damp(2, dt)).normalize();
    if (f > 5) this._shove(p, game);
    this.o.onDrive?.(p, dt, this);
  }
  /** 배는 물가에 뱃머리만 걸친다. 뭍 위로 달리면 관문과 울타리를 돌아갈 수 있고 보기에도 이상하다 */
  _ashore(p, game) {
    const floats = this.v.floats ?? [];
    const { x, y, z } = p.pos;
    const ph = this.level.physics;
    const sea = ph.liquids.find((l) => floats.includes(l.type) && l.contains(x, z) && y > l.y - 2);
    const bed = sea && ph.raycast(_p.set(x, Math.max(y, sea.y + 0.5), z), DOWN, 60, { staticOnly: true });
    if (sea && (!bed || bed.point.y < sea.y - 0.05)) {
      this.wetAt = (this.wetAt ?? V()).copy(p.pos);
      return;
    }
    if (!this.wetAt) return;
    const dx = x - this.wetAt.x;
    const dz = z - this.wetAt.z;
    const far = Math.hypot(dx, dz);
    if (far <= SHORE) return;
    const nx = dx / far;
    const nz = dz / far;
    p.pos.x = this.wetAt.x + nx * SHORE;
    p.pos.z = this.wetAt.z + nz * SHORE;
    const out = p.vel.x * nx + p.vel.z * nz;
    if (out > 0) {
      p.vel.x -= nx * out * 1.3;
      p.vel.z -= nz * out * 1.3;
    }
    game.hint('boatland', `${this.label}는 물 위에서 쌩쌩 달려! 내리려면 R키나 내리기 버튼!`);
  }
  /** 세워 둔 다른 탈것을 받으면 통 밀려난다 */
  _shove(p, game) {
    for (const v of Object.values(this.level.vehicles)) {
      if (v === this || v.driver || v.off) continue;
      const dx = v.pos.x - p.pos.x;
      const dz = v.pos.z - p.pos.z;
      const d = Math.hypot(dx, dz);
      if (d > 2.3 || d < 0.01 || Math.abs(v.pos.y - p.pos.y) > 2) continue;
      const dir = V(dx / d, 0, dz / d);
      const from = _p.copy(v.pos).setY(v.pos.y + 0.8);
      const free = !this.level.physics.raycast(from, dir, 3.4, { staticOnly: true });
      if (free) {
        v.pos.addScaledVector(dir, 2.6 - d + 0.5);
        v.settled = false;
        v.vy = 4;
        v.pos.y += 0.1;
      }
      if (v.squash > 0) continue;
      v.squash = 1;
      this.squash = 1;
      p.vel.multiplyScalar(0.7);
      game.audio.sfx('bump');
      game.particles.burst({ pos: from, colors: [0xffe066, 0xffffff], count: 12, speed: 6, glow: 1.6, size: 0.14, life: 0.5 });
    }
  }
  kick(sec = 1.5) {
    this.boost = Math.max(this.boost, sec);
  }
  update(dt, t, game) {
    const d = this.def;
    const p = game.player;
    const on = !!this.driver;
    this.arrow.visible = !on && !this.boarding && this.cool <= 0;
    this.arrow.position.y = d.h - 0.2 + Math.abs(Math.sin(t * 2.6)) * 0.2;
    this.arrow.rotation.y = t * 1.4;
    const f = on ? this.fwd ?? 0 : 0;
    const ry = on ? p.facing : this.g.rotation.y;
    const turn = on ? clamp(wrap(ry - (this.oldRy ?? ry)) / Math.max(dt, 1e-3), -4, 4) : 0;
    this.oldRy = ry;
    // 바닥 기울기 + 가속·회전에 쏠리는 차체
    const s = Math.sin(ry);
    const c = Math.cos(ry);
    const n = this.normal;
    const slopeP = Math.atan2(n.x * s + n.z * c, n.y);
    const slopeR = -Math.atan2(n.x * c - n.z * s, n.y);
    const acc = on ? clamp((f - (this.oldF ?? 0)) / Math.max(dt, 1e-3), -30, 30) : 0;
    this.oldF = f;
    const air = on && !p.onGround;
    const k = damp(8, dt);
    this.pitch += (slopeP - acc * 0.005 + (air ? clamp(-p.vel.y * 0.025, -0.35, 0.35) : 0) - this.pitch) * k;
    this.lean += (clamp(turn * Math.min(1, Math.abs(f) / 9) * (d.legs || d.fly || d.water ? 0.11 : -0.055), -0.4, 0.4) - this.lean) * k;
    this.roll += (slopeR - this.roll) * k;
    this.steer += (clamp(turn * 0.22, -0.5, 0.5) - this.steer) * k;
    if (air) this.wasAir = true;
    else if (this.wasAir) {
      this.wasAir = false;
      this.squash = 1;
    }
    this.squash = Math.max(0, this.squash - dt * 4);
    const sq = Math.sin(this.squash * Math.PI) * 0.16;
    this.dist += f * dt;
    const pace = Math.min(1, Math.abs(f) / 10);
    let y = 0;
    if (d.hover) y = d.hover + Math.sin(t * 2.2) * 0.08;
    if (d.water) y = Math.sin(t * 1.8) * 0.05;
    if (d.bob) y = Math.abs(Math.sin(this.dist * 1.05)) * d.bob * pace;
    if (!d.legs && !d.fly && on) y += Math.sin(t * 38) * 0.012 * (0.4 + pace);
    this.inner.position.y = y;
    this.inner.rotation.set(this.pitch + (d.bob ? Math.sin(this.dist * 1.05 * 2) * 0.05 * pace : 0) + (d.water ? -0.09 * pace + Math.sin(t * 1.4) * 0.02 : 0), 0, this.roll + this.lean, 'YXZ');
    this.inner.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.5);
    if (this.wheels) this._wheels(d.wheels);
    if (this.legs) this._legs(d.legs, pace, t);
    if (on) this._fx(dt, game, p, f);
  }
  _wheels(w) {
    w.at.forEach((q, i) => {
      _q.setFromEuler(_e.set(this.dist / (w.r * q.s), q.steer ? this.steer : 0, 0, 'YXZ'));
      this.wheels.set(i, _p.set(...q.at), _q, q.s);
    });
    this.wheels.done();
  }
  _legs(l, pace, t) {
    l.at.forEach((q, i) => {
      const a = Math.sin(this.dist * 1.05 + q.ph) * q.amp * pace + (pace < 0.05 ? Math.sin(t * 1.3 + i) * 0.03 : 0);
      this.legs.set(i, _p.set(...q.at), _q.setFromAxisAngle(X, -a));
    });
    this.legs.done();
  }
  _fx(dt, game, p, f) {
    const d = this.def;
    const sp = Math.abs(f);
    const low = p.onGround || d.fly;
    this.fxT = (this.fxT ?? 0) - dt;
    if (sp > 4 && low && this.fxT <= 0) {
      this.fxT = this.slip > 3.5 || this.boost > 0 ? 0.03 : 0.075;
      const s = Math.sin(p.facing);
      const c = Math.cos(p.facing);
      const k = Math.sin(this.level.time * 90) > 0 ? 0.7 : -0.7;
      _p.set(p.pos.x - s * 1.4 + c * k, p.pos.y - p.radius + (d.fly ? 0.6 : 0.12), p.pos.z - c * 1.4 - s * k);
      const boost = this.boost > 0;
      game.particles.burst({ pos: _p, colors: boost ? [0xffe066, 0xff9a3c, 0xffffff] : d.dust ?? [0xfff0d0, 0xe8d8b8], count: boost ? 3 : 1, speed: d.water ? 3.4 : 1.8, up: 0.6, radius: 0.25, size: boost ? 0.2 : 0.22, grow: d.fly ? 0 : 0.8, gravity: d.water ? -9 : d.fly ? -1 : 1.2, glow: boost ? 2 : d.glow ?? 1.1, life: 0.6 });
    }
    this.sfxT = (this.sfxT ?? 0) - dt;
    if (this.sfxT > 0 || !low) return;
    if (d.sound === 'engine') {
      this.sfxT = lerp(0.34, 0.12, clamp(sp / 16));
      game.audio.sfx('engine', { v: clamp(0.25 + sp / 26), k: clamp(sp / 16) });
    } else if (d.sound === 'hoof' && sp > 1.5) {
      this.sfxT = lerp(0.42, 0.17, clamp(sp / 13));
      game.audio.sfx('land', { v: 0.12 });
    } else if (d.sound === 'squeak' && sp > 2) {
      this.sfxT = 1.4;
      game.audio.sfx('squeak', { v: 0.4 });
    } else this.sfxT = 0.2;
  }
}

// ───────────────── 부스트 발판 ─────────────────
export class BoostPad {
  /** o:{x,z,y?,ry(미는 방향: 0이면 +Z), w(3), len(4), speed(26), color} 걸어서 밟아도 슝 */
  constructor(b, o) {
    this.o = o = { w: 3, len: 4, speed: 26, color: 0xffc83d, ry: 0, ...o };
    this.level = b.level;
    this.pos = V(o.x, o.y ?? b.heightAt(o.x, o.z) ?? 0, o.z);
    this.g = new THREE.Group();
    this.g.position.copy(this.pos);
    this.g.rotation.y = o.ry;
    this.size = 3;
    const { w, len } = o;
    const h0 = b.heightAt(o.x + (Math.sin(o.ry) * len) / 2, o.z + (Math.cos(o.ry) * len) / 2);
    const h1 = b.heightAt(o.x - (Math.sin(o.ry) * len) / 2, o.z - (Math.cos(o.ry) * len) / 2);
    const tilt = h0 != null && h1 != null && o.y == null ? -Math.atan2(h0 - h1, len) : 0;
    if (tilt) this.pos.y = Math.max(this.pos.y, (h0 + h1) / 2);
    this.g.position.y = this.pos.y;
    const arrows = [];
    for (let i = 0; i < 3; i++) arrows.push(extrude([[-w * 0.38, -0.5], [0, 0.12], [w * 0.38, -0.5], [w * 0.38, 0], [0, 0.62], [-w * 0.38, 0]], 0.06, i === 1 ? 0xffffff : o.color).rotateX(Math.PI / 2).translate(0, 0.17, (i - 1) * len * 0.28));
    const tray = new THREE.Group();
    tray.rotation.x = tilt;
    this.g.add(tray);
    tray.add(mesh(merge([bevelBox(w, 0.14, len, 0.05, 0x6a5aa8), box(w + 0.2, 0.08, len + 0.2, 0xffffff)])), mesh(merge(arrows), bulbMat(), false));
    this.level.scene.add(this.g);
    this.cool = 0;
  }
  step(dt, game) {
    this.cool -= dt;
    if (this.off || this.cool > 0) return;
    const p = game.player;
    if (p.state !== 'play' || p.mounted || !p.onGround) return;
    const o = this.o;
    const dx = p.pos.x - this.pos.x;
    const dz = p.pos.z - this.pos.z;
    if (Math.abs(p.pos.y - p.radius - this.pos.y) > 1.3) return;
    const s = Math.sin(o.ry);
    const c = Math.cos(o.ry);
    if (Math.abs(dx * c - dz * s) > o.w / 2 + 0.3 || Math.abs(dx * s + dz * c) > o.len / 2 + 0.3) return;
    this.cool = 0.7;
    const car = p.vehicle;
    const sp = car ? o.speed : o.speed * 0.65;
    p.vel.x = s * sp;
    p.vel.z = c * sp;
    if (car) {
      p.facing = o.ry;
      Object.values(this.level.vehicles ?? {}).find((v) => v.v === car)?.kick(o.time ?? 1.5);
    } else {
      // 걸어온 슬라임은 통 튀어 멀리 미끄러진다
      p.ride.set(s * sp * 0.7, 0, c * sp * 0.7);
      p.vel.y = 7;
      p.launched = true;
      p.onGround = false;
      p.jumps = 1;
    }
    game.audio.sfx('whoosh');
    game.particles.burst({ pos: p.pos, colors: [0xffe066, 0xffffff, 0xff9a3c], count: 24, speed: 7, up: 0.3, glow: 1.8, size: 0.16, life: 0.6 });
    if (o.quest) this.level.progress(o.quest);
  }
}

// ───────────────── 점프대 ─────────────────
export class Ramp {
  /** o:{x,z,y?,ry(올라가는 방향: 0이면 +Z), w(4.5), len(7), h(2.2), power(13), colors:[2], quest} */
  constructor(b, o) {
    this.o = o = { w: 4.5, len: 7, h: 2.2, power: 13, ry: 0, colors: [0xff7a92, 0xfff3e0], ...o };
    this.level = b.level;
    const y = o.y ?? b.heightAt(o.x, o.z) ?? 0;
    this.pos = V(o.x, y, o.z);
    const { w, len, h } = o;
    const parts = [];
    const n = 7;
    // 매끈한 오목 곡선 경사
    const Yk = (k) => h * k ** 1.35;
    const poly = [[-len / 2, -0.6]];
    for (let i = 0; i <= n; i++) poly.push([lerp(-len / 2, len / 2, i / n), Yk(i / n)]);
    poly.push([len / 2, -0.6]);
    const body = extrude(poly, w, 0x8f7ae0).rotateY(-Math.PI / 2);
    parts.push(body);
    for (let i = 0; i < n; i++) {
      const z0 = lerp(-len / 2, len / 2, i / n);
      const z1 = lerp(-len / 2, len / 2, (i + 1) / n);
      const a = Yk(i / n);
      const q = Yk((i + 1) / n);
      parts.push(place(box(w + 0.15, 0.1, Math.hypot(z1 - z0, q - a) + 0.02, o.colors[i % 2]), { y: (a + q) / 2 + 0.0, z: (z0 + z1) / 2, rx: -Math.atan2(q - a, z1 - z0) }));
    }
    const geo = merge(parts);
    b.add(place(geo, { x: o.x, y, z: o.z, ry: o.ry }), { far: o.far });
    const tip = [];
    for (const s of [-1, 1]) tip.push(rod([s * (w / 2 + 0.1), h - 0.1, len / 2 - 0.1], [s * (w / 2 + 0.1), h + 1.7, len / 2 - 0.1], 0.07, 0xffffff, 5), place(starGeo(0.34, 0.12, 0xffe04a), { x: s * (w / 2 + 0.1), y: h + 1.9, z: len / 2 - 0.1 }));
    b.add(place(merge(tip), { x: o.x, y, z: o.z, ry: o.ry }), { collide: false });
    this.cool = 0;
  }
  step(dt, game) {
    this.cool -= dt;
    if (this.cool > 0) return;
    const p = game.player;
    if (p.state !== 'play' || p.mounted) return;
    const o = this.o;
    const dx = p.pos.x - this.pos.x;
    const dz = p.pos.z - this.pos.z;
    if (Math.abs(dx) > 9 || Math.abs(dz) > 9) return;
    const s = Math.sin(o.ry);
    const c = Math.cos(o.ry);
    const side = dx * c - dz * s;
    const f = dx * s + dz * c;
    const v = p.vel.x * s + p.vel.z * c;
    const y = p.pos.y - p.radius - this.pos.y;
    if (Math.abs(side) > o.w / 2 + 0.4 || f < o.len / 2 - 1.1 || f > o.len / 2 + 0.7 || v < 3 || y < o.h * 0.6 || y > o.h + 1) return;
    this.cool = 1;
    const k = clamp(v / 15, 0.5, 1.5);
    p.launch(o.power * (0.7 + 0.3 * k));
    p.ride.set(s * v * 0.35, 0, c * v * 0.35);
    game.audio.sfx('bounce');
    game.audio.sfx('whoosh');
    game.particles.burst({ pos: p.pos, colors: PASTEL, count: 26, speed: 6, up: 0.6, glow: 1.5, size: 0.16, life: 0.8 });
    p.model.emote?.('wheee');
    if (o.quest) this.level.progress(o.quest);
    o.onJump?.(game, this);
  }
}

// ───────────────── 범퍼카 경기장 ─────────────────
export class BumperArena extends Ride {
  /** o:{r(11), n(혼자 도는 차 5), cars(탈 수 있는 차 2), colors, kind(차 모양), quest(need 만큼 부딪히면 진행), need(10), label} */
  constructor(b, o) {
    super(b, o, { label: '범퍼카 경기장', r: 11, n: 5, cars: 2, need: 10, bonus: 10, landmark: false, colors: { floor: 0xcfc4f4, floor2: 0xe6def8, rim: 0xff7a92, trim: 0xffd45c } });
    o = this.o;
    const { r } = o;
    const c = { floor: 0xcfc4f4, floor2: 0xe6def8, rim: 0xff7a92, trim: 0xffd45c, ...o.colors };
    const N = 24;
    const st = [cyl(r + 0.6, r + 0.8, 0.18, N, c.floor2)];
    for (const [q, k] of [[r - 0.4, c.floor], [r * 0.66, c.floor2], [r * 0.34, c.floor]]) st.push(cyl(q, q, 0.03, N, k, { jitter: 0.02 }).translate(0, 0.17 + (r - q) * 0.004, 0));
    st.push(place(starGeo(r * 0.24, 0.03, 0xffe88a).rotateX(-Math.PI / 2), { y: 0.27 }));
    const bulbs = [];
    // 둘레: 앞뒤 두 곳은 사람이 드나드는 문
    for (let i = 0; i < N; i++) {
      const a = ((i + 0.5) / N) * TAU;
      const gate = Math.abs(Math.sin(a)) < 0.2;
      const w = ((r + 0.35) * TAU) / N;
      const at = (g, y = 0, q = r + 0.3) => place(g, { x: Math.sin(a) * q, z: Math.cos(a) * q, y, ry: a });
      if (gate) continue;
      st.push(at(bevelBox(w * 0.99, 0.62, 0.62, 0.2, i % 2 ? c.rim : 0xffffff), 0.12));
      if (i % 2) {
        st.push(at(cyl(0.08, 0.1, 1.7, 6, 0xffffff), 0.6), at(ball(0.2, 0.2, 0.2, c.trim), 2.35));
        bulbs.push(bulb(Math.sin(a) * (r + 0.3), 2.62, Math.cos(a) * (r + 0.3), PASTEL[i % 6], 0.17));
      }
    }
    this.body(st);
    this.body(bulbs, { mat: bulbMat(), cast: false });
    this.solid(cyl(r + 0.6, r + 0.8, 0.18, N, 0));
    for (let i = 0; i < N; i++) {
      const a = ((i + 0.5) / N) * TAU;
      if (Math.abs(Math.sin(a)) < 0.2) continue;
      this.solid(place(box(((r + 0.35) * TAU) / N, 0.72, 0.6, 0), { x: Math.sin(a) * (r + 0.3), z: Math.cos(a) * (r + 0.3), ry: a }));
    }
    // 혼자 도는 차
    const make = VEHICLES[o.kind ?? 'bumper']({ body: 0xffffff });
    const R = LP.rng(o.seed ?? 31);
    this.R = R;
    this.bots = new Swarm(this.g, merge([make.body, place(doll(0xfff2f8, 1.05), { y: make.seatY, z: -0.05 })]), o.n);
    this.bots.tint(o.carColors ?? [0xff8fb0, 0x8fd0ff, 0xffd670, 0xa6ec9a, 0xc9b0ff, 0xffb48a]);
    this.ai = Array.from({ length: o.n }, (_, i) => {
      const a = (i / o.n) * TAU + 0.6;
      return { p: V(Math.sin(a) * r * 0.62, 0.22, Math.cos(a) * r * 0.62), v: V(), h: a + Math.PI, t: 0, to: V(), hit: 0 };
    });
    // 직접 모는 차
    this.cars = [];
    for (let i = 0; i < o.cars; i++) {
      const w = this.world((i - (o.cars - 1) / 2) * 3.4, 0.19, r * 0.52);
      const car = new Vehicle(b, { x: w.x, y: w.y, z: w.z, ry: this.ry + Math.PI, kind: o.kind ?? 'bumper', colors: { body: [0xff5f86, 0x4fa8f0, 0xffb43c][i % 3] }, label: '범퍼카', id: `${o.id ?? this.label}-car${i}`, bonus: 0, mark: false, tune: o.tune });
      this.cars.push(car);
      b._e(car);
    }
    this.reach(r + 2);
    this.hits = 0;
    this.duration = 40;
    this._draw();
  }
  // 경기장 자체에는 타지 않는다
  _tryBoard() {}
  _draw() {
    this.ai.forEach((c, i) => this.bots.set(i, c.p, _q.setFromAxisAngle(Y, c.h)));
    this.bots.done();
  }
  _bounds(p, v, lim) {
    const d = Math.hypot(p.x, p.z);
    if (d < lim) return 0;
    const nx = p.x / d;
    const nz = p.z / d;
    p.x = nx * lim;
    p.z = nz * lim;
    const k = v.x * nx + v.z * nz;
    if (k <= 0) return 0;
    v.x -= nx * k * 1.7;
    v.z -= nz * k * 1.7;
    return k;
  }
  move(dt, game) {
    const p = game.player;
    const near = p.pos.distanceTo(this.pos) < this.o.r + 26;
    if (!near) return;
    const lim = this.o.r - 1.15;
    const me = this.cars.find((c) => c.driver);
    const lp = this.g.worldToLocal(_p.copy(p.pos)).clone();
    const lv = V(p.vel.x, 0, p.vel.z).applyAxisAngle(Y, -this.ry);
    const inside = Math.hypot(lp.x, lp.z) < this.o.r && Math.abs(lp.y) < 3;
    for (const c of this.ai) {
      c.t -= dt;
      c.hit -= dt;
      if (c.t <= 0) {
        c.t = this.R.range(1.2, 3);
        const a = this.R() * TAU;
        const q = this.R() * lim * 0.9;
        c.to.set(Math.sin(a) * q, 0, Math.cos(a) * q);
        c.chase = me && this.R() < 0.55;
      }
      const tx = (c.chase && inside ? lp.x : c.to.x) - c.p.x;
      const tz = (c.chase && inside ? lp.z : c.to.z) - c.p.z;
      const want = Math.atan2(tx, tz);
      c.h += clamp(wrap(want - c.h), -2.6 * dt, 2.6 * dt);
      const sp = c.hit > 0 ? 0 : 6.5;
      const k = damp(c.hit > 0 ? 1.6 : 2.6, dt);
      c.v.x += (Math.sin(c.h) * sp - c.v.x) * k;
      c.v.z += (Math.cos(c.h) * sp - c.v.z) * k;
      c.p.x += c.v.x * dt;
      c.p.z += c.v.z * dt;
      this._bounds(c.p, c.v, lim);
    }
    for (let i = 0; i < this.ai.length; i++) for (let j = i + 1; j < this.ai.length; j++) this._bump(this.ai[i], this.ai[j]);
    if (p.state === 'play' && !p.mounted && inside) this._player(game, p, lp, lv, me);
    this._draw();
  }
  _bump(a, b) {
    const dx = b.p.x - a.p.x;
    const dz = b.p.z - a.p.z;
    const d = Math.hypot(dx, dz) || 0.01;
    if (d > 2.3) return;
    const nx = dx / d;
    const nz = dz / d;
    const push = (2.3 - d) / 2;
    a.p.x -= nx * push;
    a.p.z -= nz * push;
    b.p.x += nx * push;
    b.p.z += nz * push;
    const k = (a.v.x - b.v.x) * nx + (a.v.z - b.v.z) * nz;
    if (k <= 0) return;
    a.v.x -= nx * (k + 2);
    a.v.z -= nz * (k + 2);
    b.v.x += nx * (k + 2);
    b.v.z += nz * (k + 2);
    a.hit = b.hit = 0.3;
  }
  _player(game, p, lp, lv, me) {
    let changed = false;
    const R = me ? 2.2 : 1.6;
    if (me) {
      const k = this._bounds(lp, lv, this.o.r - 1.15);
      if (k) {
        changed = true;
        if (k > 4) game.audio.sfx('bump');
      }
    }
    for (const c of this.ai) {
      const dx = c.p.x - lp.x;
      const dz = c.p.z - lp.z;
      const d = Math.hypot(dx, dz) || 0.01;
      if (d > R) continue;
      const nx = dx / d;
      const nz = dz / d;
      const rel = (lv.x - c.v.x) * nx + (lv.z - c.v.z) * nz;
      c.p.x += nx * (R - d);
      c.p.z += nz * (R - d);
      if (rel < 1.2) continue;
      changed = true;
      const hard = Math.min(12, rel + 4);
      lv.x -= nx * hard * (me ? 0.95 : 1.1);
      lv.z -= nz * hard * (me ? 0.95 : 1.1);
      c.v.x += nx * hard * 1.25;
      c.v.z += nz * hard * 1.25;
      c.hit = 0.55;
      if (!me) {
        p.vel.y = 7;
        p.launched = true;
        p.onGround = false;
        game.audio.sfx('squeak');
        continue;
      }
      if (this.cool > 0) continue;
      this.cool = 0.35;
      this.hits++;
      me.squash = 1;
      game.audio.sfx('bump');
      game.camera.shake = 0.35;
      const w = this.world(c.p.x - nx, 0.9, c.p.z - nz);
      game.particles.burst({ pos: w, colors: [0xffe066, 0xffffff, 0xff9fd0], count: 18, speed: 8, glow: 1.8, size: 0.15, life: 0.6 });
      game.addScore(10);
      if (this.hits <= this.o.need && this.hits % 5 === 0) game.toast(`쿵쿵! ${this.hits}번 부딪혔어!`);
      if (this.hits === this.o.need) this.complete(game);
    }
    if (!changed) return;
    lv.applyAxisAngle(Y, this.ry);
    p.vel.x = lv.x;
    p.vel.z = lv.z;
    this.world(lp.x, lp.y, lp.z, _p);
    p.pos.x = _p.x;
    p.pos.z = _p.z;
  }
}
