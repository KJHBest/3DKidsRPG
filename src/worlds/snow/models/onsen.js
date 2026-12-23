// 온천 마을: 목욕집, 붉은 문, 대나무 물길, 눈원숭이. 바닥 y=0 기준의 { std, soft?, hull? }
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { C, PI } from './base.js';

const { box, cyl, cone, ico, bevelBox, paint, place, merge, roughen } = LP;
const RED = 0xd9566a;
const WOOD = 0xa9705a;

/** 눈 지붕을 인 목욕집. 정면 +Z */
export function bathhouse() {
  const std = [
    bevelBox(11, 0.7, 8, 0.15, 0x9a8fb4),
    box(9.4, 3.4, 6.2, 0xf3dcc8).translate(0, 0.7, 0),
    box(9.8, 0.3, 6.6, WOOD).translate(0, 3.9, 0),
  ];
  for (const x of [-4.7, -1.7, 1.7, 4.7]) {
    for (const z of [-3.1, 3.1]) std.push(box(0.35, 3.4, 0.35, C.woodLo).translate(x, 0.7, z));
  }
  for (const k of [-1, 1]) {
    for (const z of [-1.6, 1.6]) std.push(box(0.14, 1.5, 0.12, C.woodLo).translate(k * 4.74, 1.7, z), box(0.14, 0.12, 1.7, C.woodLo).translate(k * 4.74, 2.4, z)); // prettier-ignore
    std.push(
      box(0.3, 3.2, 0.3, C.woodLo).translate(k * 4.7, 0.7, 0),
      box(0.12, 0.7, 6, 0xc98a76).translate(k * 4.71, 0.7, 0),
    );
  }
  const roof = (w, d, h, y) => {
    const g = new THREE.CylinderGeometry(0.42, 1, h, 4, 1).rotateY(PI / 4).scale(w * 0.72, 1, d * 0.72);
    return paint(g.translate(0, y + h / 2, 0), 0x7a6fae, { top: C.snow, topMix: 1 });
  };
  std.push(
    roof(12.6, 9.6, 1.5, 4.1),
    bevelBox(12.2, 0.4, 9.2, 0.18, C.snow).translate(0, 4.0, 0),
    box(5.4, 1.7, 3.6, 0xf3dcc8).translate(0, 5.5, 0),
    roof(8.2, 6.4, 1.8, 7),
    bevelBox(7.8, 0.4, 6, 0.18, C.snow).translate(0, 6.95, 0),
    ico(0.45, 1, 0xffc65a).translate(0, 9.1, 0),
  );
  // 문 앞에 걸린 천 네 장
  for (let i = 0; i < 4; i++)
    std.push(box(0.68, 1.2, 0.08, i % 2 ? RED : 0xe8697a).translate(-1.12 + i * 0.75, 2.6, 3.35));
  const soft = [
    box(3, 2.4, 0.06, 0xffc27a).translate(0, 0.9, 3.13),
    ...[-3.2, 3.2].map((x) => box(1.7, 1.4, 0.1, 0xffd08a).translate(x, 1.8, 3.13)),
    ...[-1.4, 1.4].map((x) => box(0.9, 0.7, 0.1, 0xffd08a).translate(x, 6.1, 1.82)),
    // 옆벽의 둥근 창과 긴 창
    ...[-1, 1].flatMap((k) => [-1.6, 1.6].map((z) => box(0.1, 1.5, 1.7, 0xffd08a).translate(k * 4.72, 1.7, z))),
    ...[-5.4, 5.4].map((x) => ico(0.42, 1, 0xff9a5a).translate(x, 3.1, 4.1)),
  ];
  return { std: merge(std), soft: merge(soft), hull: merge([box(11, 0.7, 8, 0), box(9.4, 6, 6.2, 0)]) };
}
/** 붉은 문 */
export function redGate(w = 8, h = 7) {
  const x = w / 2;
  const std = [];
  for (const s of [-1, 1])
    std.push(
      cyl(0.34, 0.42, h, 9, RED).translate(s * x, 0, 0),
      cyl(0.55, 0.65, 0.5, 9, 0x6a5a94).translate(s * x, 0, 0),
    );
  std.push(
    bevelBox(w + 3.4, 0.55, 0.8, 0.12, RED).translate(0, h, 0),
    bevelBox(w + 3.8, 0.3, 1.1, 0.12, C.snow).translate(0, h + 0.5, 0),
    bevelBox(w + 1.2, 0.4, 0.5, 0.1, 0xe8697a).translate(0, h - 1.4, 0),
    bevelBox(1.1, 1.1, 0.4, 0.08, 0xffd08a).translate(0, h - 1.05, 0.05),
  );
  return { std: merge(std), hull: merge([-1, 1].map((s) => cyl(0.45, 0.5, h, 6, 0).translate(s * x, 0, 0))) };
}
/** 탕 둘레의 둥근 돌 */
export function poolRim(r, seed = 1) {
  const n = Math.round(r * 4.2);
  const std = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2;
    const k = 0.62 + ((i * 7 + seed) % 5) * 0.09;
    const c = i % 3 ? 0x9a86b0 : 0xb79ab4;
    const g = roughen(new THREE.IcosahedronGeometry(k, 1), 0.08, i + seed).scale(1.25, 0.6, 1);
    std.push(
      place(paint(g, c, { top: i % 4 ? 0xdcc6d2 : C.snow }), {
        x: Math.cos(a) * (r + 0.5),
        z: Math.sin(a) * (r + 0.5),
        y: 0.08,
        ry: i,
      }),
    );
  }
  return merge(std);
}
/** 대나무 물길과 떨어지는 물줄기 */
export function bamboo() {
  const tube = (l) => cyl(0.24, 0.24, l, 8, 0x9fc46a, { top: 0xcfe08a });
  return {
    std: merge([
      place(tube(4.4), { y: 2.4, z: -2.2, rx: PI / 2 + 0.12 }),
      cyl(0.2, 0.24, 2.4, 7, WOOD).translate(-0.5, 0, 0.4),
      cyl(0.2, 0.24, 2.4, 7, WOOD).translate(0.5, 0, 0.4),
      place(cyl(0.12, 0.12, 1.3, 6, WOOD), { x: -0.65, y: 1.9, z: 0.4, rz: -PI / 2 }),
    ]),
    soft: cyl(0.16, 0.22, 2, 7, 0xe8fbff, { top: 0xbfeeff }).translate(0, 0, 2.1),
  };
}
/** 눈원숭이. towel: 머리 위 수건 색. 앉은키 1.5m */
export function monkey(towel = 0xffffff) {
  const fur = 0xd8c2c0;
  const ball = (r, c, x, y, z, sx = 1, sy = 1, sz = 1) =>
    place(ico(r, 1, c, { top: 0xf4e6e0 }), { x, y, z, sx, sy, sz });
  const std = [
    ball(0.55, fur, 0, 0.5, 0, 1.05, 1.1, 0.9),
    ball(0.46, fur, 0, 1.3, 0, 1.08, 0.95, 0.95),
    place(ico(0.34, 1, 0xf08a86), { y: 1.26, z: 0.24, sx: 1, sy: 0.9, sz: 0.62 }),
  ];
  for (const s of [-1, 1]) {
    std.push(
      place(ico(0.17, 1, 0xf08a86), { x: s * 0.48, y: 1.34, sz: 0.5 }),
      ball(0.2, fur, s * 0.5, 0.55, 0.28, 0.9, 1.6, 0.9),
      box(0.13, 0.035, 0.05, 0x3a2440).translate(s * 0.14, 1.33, 0.45),
    );
  }
  std.push(
    ico(0.05, 0, 0x7a3a4a).translate(0, 1.2, 0.47),
    place(bevelBox(0.62, 0.16, 0.46, 0.05, towel), { y: 1.68, ry: 0.2 }),
  );
  return merge(std);
}
/** 유자 */
export const yuzu = () =>
  merge([ico(0.5, 1, 0xffb03a, { top: 0xffd86a }), place(cone(0.16, 0.2, 4, 0x6cb45a), { y: 0.44 })]);
