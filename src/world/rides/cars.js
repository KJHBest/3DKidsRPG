// 레일 위를 달리는 칸 모양들. 로컬 좌표: +Z 앞, 바닥 y=0(레일 윗면), 폭 2 이하
import { LP, V, THREE, ball, rod, lathe, doll, starGeo, around, heart } from './util.js';

const { place, merge, bevelBox, box, cyl, cone, ico, torus, extrude } = LP;
const white = 0xfff8ee;

/** 옆모습(z,y) 다각형을 폭 w로 뽑은 차체 */
export function side(points, w, color, o = {}) {
  return extrude(points, w - (o.bevel ?? 0.08) * 2, color, { bevel: 0.08, ...o }).rotateY(-Math.PI / 2);
}
export function wheel(r, w, tire = 0x4a4460, hub = 0xffe9b8, n = 10) {
  return merge([
    cyl(r, r, w, n, tire, { jitter: 0.03 }).translate(0, -w / 2, 0).rotateZ(Math.PI / 2),
    cyl(r * 0.6, r * 0.6, w * 1.12, n, hub, { jitter: 0.03 }).translate(0, -w * 0.56, 0).rotateZ(Math.PI / 2),
    cyl(r * 0.2, r * 0.2, w * 1.3, 6, tire).translate(0, -w * 0.65, 0).rotateZ(Math.PI / 2),
  ]);
}
const smallWheels = (z, r = 0.24, x = 0.72, c = 0x5a5470) => z.flatMap((q) => [-1, 1].map((s) => place(wheel(r, 0.2, c, 0xd8d2ea, 8), { x: s * x, y: r * 0.72, z: q })));
const eyes = (x, y, z, r, o = {}) => [-1, 1].flatMap((s) => [
  ball(r, r * 1.12, r * 0.7, 0xffffff).translate(s * x, y, z),
  ball(r * 0.58, r * 0.7, r * 0.5, 0x2a2440).translate(s * x * (o.in ?? 0.94), y, z + r * 0.42),
  ico(r * 0.2, 0, 0xffffff).translate(s * x * 0.94 + r * 0.2, y + r * 0.3, z + r * 0.86),
]);

/**
 * 칸 모양. 각 함수는 {lead, car, gap(칸 간격), seat:[x,y,z](슬라임 바닥), upright?, sway?} 를 돌려준다.
 * c: {body, trim, accent} 색
 */
export const CARS = {
  /** 놀이공원 기본 열차: 앞칸은 로켓 코 */
  classic(c = {}) {
    const body = c.body ?? 0xff5f7e;
    const trim = c.trim ?? 0xffd45c;
    const inner = 0x5a3f6e;
    const shell = (front) => [
      side([[-1.15, 0.22], [1.0, 0.22], [1.2, 0.5], [1.15, 0.86], [0.2, 0.95], [-0.5, 1.28], [-1.1, 1.62], [-1.28, 1.5], [-1.25, 0.5]], 1.78, body, { bevel: 0.1 }),
      place(bevelBox(1.36, 0.3, 1.0, 0.06, inner), { y: 0.93, z: -0.12 }),
      place(bevelBox(1.3, 0.16, 0.8, 0.06, 0xfff0d8), { y: 1.02, z: -0.2 }),
      place(bevelBox(1.4, 0.75, 0.2, 0.08, 0xfff0d8), { y: 1.0, z: -0.78, rx: -0.22 }),
      box(1.86, 0.13, 2.1, trim).translate(0, 0.42, -0.02),
      place(cyl(0.05, 0.05, 1.3, 6, 0xd8d2ea).translate(0, -0.65, 0), { y: 1.42, z: 0.42, rz: Math.PI / 2 }),
      ...smallWheels([-0.75, 0.7]),
      ...(front ? [] : [place(cyl(0.12, 0.12, 0.6, 6, 0x6a6480).rotateX(Math.PI / 2), { y: 0.42, z: 1.1 })]),
    ];
    const nose = [
      place(lathe([[0, 0], [0.42, 0.06], [0.72, 0.4], [0.86, 0.9]].map(([r, y]) => [r, 0.95 - y]).reverse(), 10, body).rotateX(Math.PI / 2), { y: 0.62, z: 1.02, sx: 1, sy: 0.62 }),
      place(starGeo(0.34, 0.16, 0xffe35c), { y: 0.9, z: 1.62, rx: -0.5 }),
      ...[-1, 1].map((s) => ball(0.17, 0.17, 0.1, 0xfff6c8).translate(s * 0.5, 0.56, 1.72)),
      ...[-1, 1].map((s) => place(extrude([[0, 0], [-0.75, 0.62], [-0.95, 0.6], [-0.7, 0]], 0.09, trim).rotateY(-Math.PI / 2), { x: s * 0.86, y: 0.95, z: -0.25 })),
    ];
    return { lead: merge([...shell(true), ...nose]), car: merge([...shell(false), place(doll(0x9be36a, 0.95), { x: -0.36, y: 1.12, z: -0.25 }), place(doll(0x8fd0ff, 0.95), { x: 0.36, y: 1.12, z: -0.25 })]), gap: 2.75, seat: [0, 1.13, -0.22] };
  },
  /** 광산 수레 */
  mine(c = {}) {
    const wood = c.body ?? 0xb07a4a;
    const iron = c.trim ?? 0x6f6a80;
    const tub = (load) => {
      const parts = [];
      const h = 0.95;
      for (const [x, z, w, ry] of [[-0.78, 0, 2.1, Math.PI / 2], [0.78, 0, 2.1, Math.PI / 2], [0, -1.05, 1.6, 0], [0, 1.05, 1.6, 0]]) {
        for (let i = 0; i < 3; i++) parts.push(place(box(w, h / 3 - 0.03, 0.12, i % 2 ? wood : 0xc48e58, { seed: i }), { x: x * (1 + i * 0.05), y: 0.42 + (i * h) / 3, z: z * (1 + i * 0.04), ry }));
      }
      parts.push(box(1.5, 0.1, 2, 0x7a5236).translate(0, 0.38, 0));
      for (const x of [-0.88, 0.88]) for (const z of [-1.12, 1.12]) parts.push(box(0.16, 1.05, 0.16, iron).translate(x, 0.36, z));
      parts.push(box(1.95, 0.12, 0.16, iron).translate(0, 1.36, 1.15), box(1.95, 0.12, 0.16, iron).translate(0, 1.36, -1.15), box(0.16, 0.12, 2.3, iron).translate(0.9, 1.36, 0), box(0.16, 0.12, 2.3, iron).translate(-0.9, 1.36, 0));
      parts.push(box(1.2, 0.2, 2.2, iron).translate(0, 0.2, 0), ...smallWheels([-0.72, 0.72], 0.32, 0.72, 0x55506a));
      if (load) {
        const R = LP.rng(9);
        for (let i = 0; i < 9; i++) parts.push(place(ico(R.range(0.26, 0.42), 0, [0x6fd8ff, 0xffd45c, 0xb79bff, 0xff8fc0][i % 4]), { x: R.range(-0.5, 0.5), y: 1.15 + R() * 0.3, z: R.range(-0.7, 0.7), rx: R() * 3 }));
      } else {
        parts.push(rod([0.95, 1.4, 1.1], [0.95, 2.1, 1.1], 0.05, iron), place(bevelBox(0.34, 0.42, 0.34, 0.08, 0xffd76a), { x: 0.95, y: 1.66, z: 1.35 }), place(cone(0.28, 0.2, 6, iron), { x: 0.95, y: 2.06, z: 1.35 }));
      }
      return merge(parts);
    };
    return { lead: tub(false), car: tub(true), gap: 2.75, seat: [0, 0.62, 0] };
  },
  /** 통나무 배 */
  log(c = {}) {
    const bark = c.body ?? 0x9a6238;
    const make = (front) => {
      const parts = [];
      const outer = around(9, (a, i) => [[Math.cos(a) * 0.95, 0.72 + Math.sin(a) * 0.62, i]]).filter(([, y]) => y < 1.15);
      for (const [x, y, i] of outer) parts.push(place(bevelBox(0.52, 0.2, 3, 0.06, i % 2 ? bark : 0xad7244, { seed: i }).translate(0, -0.1, 0), { x, y, rz: Math.atan2(y - 0.72, x) + Math.PI / 2 }));
      parts.push(box(1.5, 0.3, 2.7, 0xe6b878).translate(0, 0.3, 0));
      parts.push(place(cyl(0.98, 0.98, 0.18, 10, 0xf0cc92), { z: -1.42, y: 0.72, rx: Math.PI / 2, sy: 0.8 }));
      parts.push(place(cyl(0.8, 0.98, 0.34, 10, 0xf0cc92), { z: 1.42, y: 0.72, rx: Math.PI / 2 }), place(cyl(0.45, 0.45, 0.05, 9, 0xc98d52), { z: 1.76, y: 0.72, rx: Math.PI / 2 }));
      if (front) {
        parts.push(...eyes(0.34, 1.3, 1.45, 0.24), place(ball(0.22, 0.16, 0.12, 0x7bd35a), { x: 0.62, y: 1.72, z: 1.2, rz: -0.6 }), rod([0.4, 1.35, 1.2], [0.6, 1.75, 1.2], 0.05, 0x5aa84a));
        parts.push(place(torus(0.2, 0.05, 5, 8, 0xd9576a), { y: 0.62, z: 1.8, rx: 0.1 }));
      }
      return merge(parts);
    };
    return { lead: make(true), car: make(false), gap: 3.4, seat: [0, 0.6, -0.3] };
  },
  /** 썰매 */
  sled(c = {}) {
    const red = c.body ?? 0xe8506a;
    const gold = c.trim ?? 0xffcf5c;
    const make = (front) => {
      const parts = [
        side([[-1.1, 0.42], [0.85, 0.42], [1.35, 0.72], [1.55, 1.25], [1.35, 1.3], [0.95, 0.92], [-0.35, 0.86], [-0.9, 1.6], [-1.3, 1.66], [-1.35, 0.7]], 1.6, red, { bevel: 0.08 }),
        place(bevelBox(1.3, 0.22, 1.1, 0.08, 0xfff4e4), { y: 0.86, z: -0.2 }),
        box(1.68, 0.1, 1.9, gold).translate(0, 0.52, -0.1),
      ];
      for (const s of [-1, 1]) {
        parts.push(LP.paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(s * 0.7, 0.08, -1.4), V(s * 0.7, 0.05, 0.9), V(s * 0.7, 0.2, 1.6), V(s * 0.7, 0.72, 1.85), V(s * 0.7, 0.95, 1.6)]), 12, 0.07, 5), gold));
        parts.push(rod([s * 0.7, 0.08, -0.8], [s * 0.62, 0.5, -0.8], 0.05, gold), rod([s * 0.7, 0.08, 0.6], [s * 0.62, 0.5, 0.6], 0.05, gold));
      }
      if (front) parts.push(place(ball(0.26, 0.26, 0.26, 0xff7a5c), { y: 1.42, z: 1.5 }), ...[-1, 1].map((s) => rod([s * 0.2, 1.3, 1.25], [s * 0.55, 2, 1.1], [0.06, 0.03], 0x9a6238)));
      else parts.push(...[[-0.4, -0.3, 0x7fdc8a], [0.35, -0.4, 0x6fc8ff], [0, 0.3, 0xffd45c]].flatMap(([x, z, k]) => [bevelBox(0.62, 0.55, 0.6, 0.05, k).translate(x, 1.05, z), box(0.64, 0.57, 0.12, white).translate(x, 1.05, z)]));
      return merge(parts);
    };
    return { lead: make(true), car: make(false), gap: 3.1, seat: [0, 1.02, -0.3] };
  },
  /** 아기 용: 머리 + 비늘 몸통 */
  dragon(c = {}) {
    const g = c.body ?? 0x4fc98a;
    const belly = c.trim ?? 0xffe9a8;
    const fin = c.accent ?? 0xff8a5c;
    const seg = () => [
      place(ball(0.95, 0.82, 1.45, g, 2, { top: 0x9df0b0, topMix: 0.5 }), { y: 0.86 }),
      place(ball(0.72, 0.6, 1.3, belly, 1), { y: 0.62 }),
      place(bevelBox(1.1, 0.24, 1.0, 0.1, 0xb8485e), { y: 1.36, z: -0.05 }),
      place(bevelBox(1.0, 0.6, 0.2, 0.08, 0xd9607a), { y: 1.45, z: -0.58, rx: -0.2 }),
      ...[-1, 1].map((s) => place(ball(0.26, 0.2, 0.4, g), { x: s * 0.86, y: 0.3, z: 0.4 })),
    ];
    const lead = [
      ...seg(),
      place(ball(0.85, 0.75, 0.9, g, 2, { top: 0x9df0b0, topMix: 0.5 }), { y: 1.5, z: 1.7 }),
      place(ball(0.62, 0.42, 0.62, 0x8fe0a8, 1), { y: 1.28, z: 2.4 }),
      ...eyes(0.4, 1.95, 2.18, 0.26),
      ...[-1, 1].flatMap((s) => [
        ico(0.09, 0, 0x2f7d5a).translate(s * 0.24, 1.46, 2.95),
        place(cone(0.17, 0.75, 6, 0xfff0c0), { x: s * 0.42, y: 2.05, z: 1.4, rx: -0.6, rz: -s * 0.25 }),
        place(extrude([[0, 0], [0.75, 0.5], [0.8, 0.15], [0.55, 0], [0.7, -0.2], [0, -0.3]], 0.08, fin), { x: s * 0.72, y: 1.55, z: 1.35, ry: s > 0 ? 0.5 : Math.PI - 0.5 }),
        place(cone(0.07, 0.18, 4, 0xffffff).rotateX(Math.PI), { x: s * 0.3, y: 1.12, z: 2.72 }),
      ]),
      ...[0.9, 1.3].map((z, i) => place(cone(0.2, 0.5, 4, fin), { y: 1.95 + i * 0.28, z: z + 0.05, rx: -0.3, sx: 0.5 })),
    ];
    const car = [...seg(), place(doll(0xffb0d0), { y: 1.5, z: 0 }), ...[0.75, -0.95].map((z) => place(cone(0.24, 0.55, 4, fin), { y: 1.45, z, rx: -0.3, sx: 0.5 }))];
    return { lead: merge(lead), car: merge(car), gap: 2.7, seat: [0, 1.52, -0.02] };
  },
  /** 알록달록 애벌레 */
  caterpillar(c = {}) {
    const g = c.body ?? 0x8fdc5c;
    const seg = (k) => [
      place(ball(1.0, 0.86, 1.32, k, 2, { top: 0xe8ff9a, topMix: 0.45 }), { y: 0.9 }),
      place(torus(0.9, 0.12, 5, 14, 0xffd45c), { y: 0.92, z: -1.0, sy: 0.88 }),
      place(bevelBox(1.05, 0.22, 0.9, 0.1, 0xff8fb0), { y: 1.42 }),
      place(bevelBox(0.95, 0.5, 0.18, 0.08, 0xffa9c4), { y: 1.5, z: -0.5, rx: -0.2 }),
      ...[-1, 1].flatMap((s) => [-0.5, 0.5].map((z) => ball(0.2, 0.24, 0.26, 0xff9f4a).translate(s * 0.72, 0.2, z))),
    ];
    const lead = [
      ...seg(g),
      place(ball(1.02, 0.98, 0.95, g, 2, { top: 0xe8ff9a, topMix: 0.5 }), { y: 1.3, z: 1.75 }),
      ...eyes(0.4, 1.62, 2.5, 0.27),
      ...[-1, 1].flatMap((s) => [ball(0.17, 0.12, 0.08, 0xff8fa8).translate(s * 0.62, 1.2, 2.5), rod([s * 0.3, 2.1, 1.7], [s * 0.62, 2.95, 1.9], 0.05, 0x5a8a3a), ico(0.17, 1, 0xffd45c).translate(s * 0.62, 3.0, 1.9)]),
      place(torus(0.24, 0.05, 4, 8, 0x5a3f4e), { y: 1.18, z: 2.62, rz: Math.PI, sy: 0.6 }),
    ];
    return { lead: merge(lead), car: merge([...seg(c.trim ?? 0x6fcfe0), place(doll(0xffe066), { y: 1.52 })]), gap: 2.55, seat: [0, 1.55, 0] };
  },
  /** 칙칙폭폭 꼬마 기차 */
  train(c = {}) {
    const red = c.body ?? 0xe8505a;
    const blue = c.trim ?? 0x3f8fe0;
    const gold = 0xffcf5c;
    const lead = merge([
      box(1.6, 0.26, 3.1, 0x4a4460).translate(0, 0.34, 0),
      place(cyl(0.66, 0.66, 1.7, 12, red).rotateX(Math.PI / 2), { y: 1.2, z: -0.15 }),
      ...[0.15, 0.85, 1.45].map((z) => place(torus(0.67, 0.05, 4, 14, gold), { y: 1.2, z })),
      place(cyl(0.6, 0.6, 0.1, 12, gold).rotateX(Math.PI / 2), { y: 1.2, z: 1.53 }),
      ...eyes(0.24, 1.34, 1.62, 0.17),
      place(ball(0.12, 0.1, 0.12, 0xff8f6a), { y: 1.12, z: 1.68 }),
      place(lathe([[0.18, 0], [0.18, 0.45], [0.34, 0.8], [0.3, 0.86], [0, 0.82]], 9, 0x4a4460), { y: 1.75, z: 1.05 }),
      place(ball(0.26, 0.24, 0.26, gold), { y: 1.9, z: 0.35 }),
      box(1.5, 0.75, 1.1, red).translate(0, 0.55, -0.9),
      place(bevelBox(1.0, 0.2, 0.7, 0.06, 0xfff0d8), { y: 1.28, z: -0.95 }),
      ...[-1, 1].map((s) => box(0.14, 1.2, 0.14, gold).translate(s * 0.68, 1.25, -1.4)),
      place(side([[0.62, 0.2], [0.95, 0.2], [0.62, 0.75]], 1.4, gold, { bevel: 0.03 }), { z: 0.95 }),
      ...[-0.95, 0.05, 0.95].flatMap((z) => [-1, 1].map((s) => place(wheel(0.36, 0.18, 0x4a4460, gold), { x: s * 0.82, y: 0.34, z }))),
    ]);
    const car = merge([
      box(1.5, 0.22, 2.3, 0x4a4460).translate(0, 0.34, 0),
      ...[[0, 1.12, 1.6, 0.14], [0, -1.12, 1.6, 0.14]].map(([x, z, w, d]) => box(w, 0.75, d, blue).translate(x, 0.55, z)),
      ...[-1, 1].map((s) => box(0.14, 0.75, 2.3, blue).translate(s * 0.75, 0.55, 0)),
      box(1.72, 0.12, 2.5, gold).translate(0, 1.28, 0),
      ...[-0.5, 0.45].map((z) => bevelBox(1.2, 0.3, 0.5, 0.06, 0xfff0d8).translate(0, 0.55, z)),
      place(doll(0xffa3c8, 0.9), { x: -0.3, y: 0.86, z: 0.45 }),
      place(doll(0xb8f07a, 0.9), { x: 0.3, y: 0.86, z: -0.5 }),
      ...smallWheels([-0.7, 0.7], 0.3, 0.75),
    ]);
    return { lead, car, gap: 2.95, seat: [0, 1.48, -0.95] };
  },
  /** 오리 배 */
  duck(c = {}) {
    const y = c.body ?? 0xffd84f;
    const lead = merge([
      place(ball(1.05, 0.72, 1.5, y, 2, { top: 0xfff0a0, topMix: 0.6 }), { y: 0.75 }),
      place(bevelBox(1.15, 0.25, 1.1, 0.1, 0xff8f6a), { y: 1.22, z: -0.25 }),
      place(ball(0.6, 0.6, 0.58, y, 2, { top: 0xfff0a0, topMix: 0.5 }), { y: 1.95, z: 1.15 }),
      rod([0, 1.1, 0.95], [0, 1.7, 1.1], [0.46, 0.36], y, 8),
      place(ball(0.3, 0.11, 0.34, 0xff9a3c), { y: 1.84, z: 1.75 }),
      ...eyes(0.27, 2.12, 1.55, 0.13),
      ...[-1, 1].map((s) => place(ball(0.18, 0.4, 0.85, 0xffe98a), { x: s * 0.98, y: 0.98, z: -0.2, rx: -0.15 })),
      place(cone(0.42, 0.7, 5, y), { y: 1.0, z: -1.3, rx: -0.9 }),
    ]);
    return { lead, car: lead.clone(), gap: 3.3, seat: [0, 1.36, -0.3] };
  },
  // ── 매달리거나 나는 것 (rail 용) ──
  /** 짚라인 손잡이. 줄 아래로 매달린다 */
  zip(c = {}) {
    const lead = merge([
      place(bevelBox(0.3, 0.42, 0.62, 0.08, c.body ?? 0xff6f91), { y: -0.36 }),
      ...[-0.2, 0.2].map((z) => place(wheel(0.17, 0.14, 0x5a5470, 0xffe066, 8), { y: 0.1, z })),
      rod([0, -0.3, 0], [0, -1.02, 0], 0.045, 0xd8d2ea),
      rod([-0.55, -1.08, 0], [0.55, -1.08, 0], 0.07, c.trim ?? 0xffd45c, 7),
      ...[-1, 1].map((s) => ico(0.11, 0, c.body ?? 0xff6f91).translate(s * 0.58, -1.08, 0)),
    ]);
    return { lead, car: null, gap: 0, seat: [0, -2.12, 0], upright: true, sway: 1, hang: 2.2 };
  },
  /** 케이블카 */
  gondola(c = {}) {
    const body = c.body ?? 0x57c4e8;
    const lead = merge([
      place(bevelBox(0.3, 0.24, 1.0, 0.06, 0x6a6480), { y: -0.2 }),
      rod([0, -0.2, 0], [0, -0.95, 0], 0.07, 0x6a6480),
      place(lathe([[1.28, 0], [1.2, 0.2], [0.7, 0.42], [0, 0.5]], 10, c.trim ?? 0xff7fae), { y: -1.3 }),
      ...around(6, (a) => [rod([Math.cos(a) * 1.02, -2.4, Math.sin(a) * 1.02], [Math.cos(a) * 1.05, -1.3, Math.sin(a) * 1.05], 0.05, white)], 0.3),
      place(lathe([[0.72, 0], [1.05, 0.16], [1.16, 0.72], [1.2, 0.8], [1.06, 0.8], [0.98, 0.25], [0, 0.22]], 10, body), { y: -3.15 }),
      place(torus(1.14, 0.07, 5, 14, 0xffe066).rotateX(Math.PI / 2), { y: -2.36 }),
      place(heart(0.34, 0.1, 0xffffff), { y: -2.72, z: 1.13 }),
    ]);
    return { lead, car: null, gap: 0, seat: [0, -2.9, 0], upright: true, sway: 0.6, hang: 3.2 };
  },
  /** 하늘 고래 */
  whale(c = {}) {
    const blue = c.body ?? 0x4f9fe8;
    const lead = merge([
      place(ball(1.7, 1.25, 2.7, blue, 2, { top: 0x8fd0ff, topMix: 0.5 }), { y: 1.0 }),
      place(ball(1.45, 0.95, 2.35, 0xeaf6ff, 2), { y: 0.62, z: 0.22 }),
      place(lathe([[0.95, 0], [0.62, 0.9], [0.3, 1.7]], 9, blue).rotateX(-Math.PI / 2), { y: 1.15, z: -1.9 }),
      ...eyes(1.22, 1.15, 1.75, 0.24, { in: 1.04 }),
      ...[-1, 1].map((s) => ball(0.2, 0.13, 0.12, 0xff9fb8).translate(s * 1.05, 0.78, 2.05)),
      place(torus(0.4, 0.07, 4, 10, 0xffe066).rotateX(Math.PI / 2), { y: 2.2, z: 0.9 }),
      place(bevelBox(1.3, 0.22, 1.2, 0.1, 0xff8fb0), { y: 2.12, z: -0.25 }),
      ...[-1, 1].map((s) => rod([s * 0.62, 2.2, -0.75], [s * 0.62, 2.75, -0.8], 0.06, 0xffd45c)),
      rod([-0.62, 2.75, -0.8], [0.62, 2.75, -0.8], 0.06, 0xffd45c),
    ]);
    const tail = merge([-1, 1].map((s) => place(ball(0.95, 0.12, 0.5, blue, 1, { top: 0x8fd0ff }), { x: s * 0.72, z: -0.35, ry: s * 0.5 })));
    const fin = merge([place(ball(1.05, 0.12, 0.5, blue, 1, { top: 0x8fd0ff }), { x: 0.85 })]);
    return { lead, car: null, gap: 0, seat: [0, 2.32, -0.2], upright: true, sway: 0.25, limbs: [{ geo: tail, at: [0, 1.15, -3.4], amp: 0.4, axis: 'x' }, { geo: fin, at: [1.35, 0.7, 0.5], amp: 0.45, axis: 'z', base: -0.35, ry: 0.35 }, { geo: fin.clone().rotateY(Math.PI), at: [-1.35, 0.7, 0.5], amp: -0.45, axis: 'z', base: 0.35, ry: -0.35 }] };
  },
  /** 하늘 양탄자 */
  carpet(c = {}) {
    const body = c.body ?? 0xa04fc8;
    const gold = c.trim ?? 0xffcf5c;
    const parts = [];
    const N = 8;
    for (let i = 0; i < N; i++) {
      const z = -1.6 + (i + 0.5) * 0.4;
      const y = (k) => Math.sin(k * 1.9) * 0.09;
      const rx = -Math.atan2(y(z + 0.2) - y(z - 0.2), 0.4);
      parts.push(place(box(2.1, 0.09, 0.43, i === 0 || i === N - 1 ? gold : i % 2 ? body : 0xb866dc), { y: y(z) + 0.1, z, rx }));
      if (i > 0 && i < N - 1) parts.push(...[-1, 1].map((s) => place(box(0.16, 0.1, 0.43, gold), { x: s * 0.97, y: y(z) + 0.105, z, rx })));
    }
    parts.push(place(starGeo(0.42, 0.05, 0xffe88a).rotateX(-Math.PI / 2), { y: 0.24 }));
    for (const x of [-1, 1]) for (const z of [-1.72, 1.72]) parts.push(place(cone(0.13, 0.4, 5, 0xff7fae).rotateX(Math.PI), { x, y: 0.1, z }), ico(0.11, 0, gold).translate(x, 0.12, z));
    return { lead: merge(parts), car: null, gap: 0, seat: [0, 0.24, 0], upright: true, sway: 0.5, wave: true };
  },
  /** 뭉게구름 */
  cloud(c = {}) {
    const w = c.body ?? 0xffffff;
    const lead = merge([
      ...[[0, 0.4, 0, 1.05], [0.95, 0.35, 0.2, 0.75], [-0.95, 0.35, 0.1, 0.78], [0.35, 0.4, 0.95, 0.7], [-0.4, 0.35, -0.95, 0.75], [0.5, 0.3, -0.85, 0.62], [-0.5, 0.38, 0.9, 0.62]].map(([x, y, z, r], i) => place(LP.paint(new THREE.IcosahedronGeometry(r, 1).scale(1, 0.66, 1), 0xcfe0ff, { top: w, jitter: 0.015, seed: i }), { x, y, z })),
      ...eyes(0.24, 0.42, 1.6, 0.11),
      ...[-1, 1].map((s) => ball(0.12, 0.07, 0.06, 0xffa3c0).translate(s * 0.46, 0.28, 1.56)),
    ]);
    return { lead, car: null, gap: 0, seat: [0, 0.86, 0], upright: true, sway: 0.25 };
  },
};
export { eyes, smallWheels, white };
export const carKeys = Object.keys(CARS);
