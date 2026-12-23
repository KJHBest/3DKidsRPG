// 옛 돌 유적: 선돌, 돌문, 이끼 낀 슬라임 석상, 보물 방
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { TAU } from './shape.js';

const { bevelBox, box, cyl, ico, merge, paint, place, roughen, rng } = LP;
export const STONE = { hi: 0xf3e6cf, mid: 0xdccbb8, low: 0xb9a6b0, moss: 0x9ccf72, mossHi: 0xc9ea8a, gold: 0xffd06a };

const block = (w, h, d, c, seed, k = 0.12) =>
  paint(roughen(new THREE.BoxGeometry(w, h, d, 2, 2, 2), k, seed).translate(0, h / 2, 0), c, {
    jitter: 0.05,
    up: STONE.moss,
    seed,
  });

/** 선돌: 위가 이끼로 덮인 큰 돌. 소용돌이 무늬가 있다 */
export function menhir(h = 5, seed = 1) {
  const R = rng(seed);
  const w = 1.7 + R() * 0.7;
  const body = paint(
    roughen(new THREE.CylinderGeometry(w * 0.36, w * 0.56, h, 6, 4), 0.16, seed).translate(0, h / 2, 0),
    STONE.mid,
    { top: STONE.hi, jitter: 0.05, up: STONE.moss },
  );
  const mark = place(paint(new THREE.TorusGeometry(0.36, 0.07, 4, 10, 5), STONE.gold), {
    y: h * 0.56,
    z: w * 0.46,
    rx: -0.05,
  });
  return merge([
    body,
    mark,
    place(ico(0.7, 0, STONE.moss, { top: STONE.mossHi }), { y: h, sy: 0.35 }),
    place(ico(0.8, 0, STONE.moss, { top: STONE.mossHi }), { x: w * 0.4, y: 0.1, sy: 0.5 }),
  ]);
}
/** 돌문: 기둥 둘에 누운 돌 하나 */
export function trilithon(w = 5.4, h = 5.6, seed = 1) {
  return merge([
    place(block(1.4, h, 1.5, STONE.mid, seed), { x: -w / 2 }),
    place(block(1.5, h, 1.4, STONE.hi, seed + 1), { x: w / 2 }),
    place(block(w + 2.6, 1.2, 1.7, STONE.low, seed + 2), { y: h }),
    place(ico(0.8, 0, STONE.moss, { top: STONE.mossHi }), { x: w * 0.3, y: h + 1.2, sy: 0.4 }),
    place(ico(0.6, 0, 0xffb0bd), { x: w * 0.36, y: h + 1.6, sy: 0.5 }),
  ]);
}
/** 무너진 기둥 */
export function column(h = 3, seed = 1) {
  const parts = [bevelBox(1.8, 0.4, 1.8, 0.08, STONE.low)];
  const n = Math.ceil(h / 1.1);
  for (let i = 0; i < n; i++)
    parts.push(
      place(cyl(0.62, 0.66, 1.06, 9, i % 2 ? STONE.mid : STONE.hi, { jitter: 0.05, seed: seed + i }), {
        y: 0.4 + i * 1.08,
        ry: i,
        x: (i % 2) * 0.05,
      }),
    );
  parts.push(place(ico(0.6, 0, STONE.moss, { top: STONE.mossHi }), { y: 0.4 + n * 1.08, sy: 0.35 }));
  return merge(parts);
}
/** 이끼 낀 거대 슬라임 석상(바닥 y=0, 정면 +Z). 높이 약 7m */
export function slimeStatue() {
  const body = paint(
    roughen(new THREE.SphereGeometry(4.2, 12, 8).scale(1, 0.86, 1), 0.16, 4).translate(0, 3.1, 0),
    STONE.mid,
    { top: STONE.hi, jitter: 0.05, up: STONE.moss, upLimit: 0.75 },
  );
  const parts = [body, cyl(4.8, 5.3, 0.8, 12, STONE.low, { up: STONE.moss })];
  for (const s of [-1, 1]) {
    parts.push(
      place(ico(0.62, 1, 0x7d6f8c), { x: s * 1.35, y: 3.7, z: 3.75, sz: 0.5 }),
      place(ico(0.2, 0, STONE.hi), { x: s * 1.35 + 0.2, y: 3.95, z: 4.1 }),
      place(ico(0.55, 0, 0xe8b3a8), { x: s * 2.3, y: 2.8, z: 3.25, sy: 0.55, sz: 0.4 }),
    );
  }
  parts.push(
    place(paint(new THREE.TorusGeometry(0.55, 0.13, 5, 8, Math.PI), 0x7d6f8c), { y: 3.05, z: 4.05, rz: Math.PI }),
  );
  parts.push(
    place(ico(1.2, 0, STONE.moss, { top: STONE.mossHi }), { x: -1.8, y: 6, z: 0.6, sy: 0.4 }),
    place(ico(0.9, 0, STONE.moss, { top: STONE.mossHi }), { x: 2.2, y: 5.6, z: -0.6, sy: 0.4 }),
  );
  // 머리 위에 자란 꼬마 나무
  parts.push(
    cyl(0.14, 0.22, 1.6, 5, 0x93664a).translate(0, 6.5, 0),
    place(ico(1.1, 1, 0xffa9b8, { top: 0xffdcd2 }), { y: 8.6, sy: 0.85 }),
    place(ico(0.7, 0, 0xffa9b8, { top: 0xffdcd2 }), { x: 0.9, y: 8.1 }),
  );
  return merge(parts);
}
/** 보물 방: 안쪽 6.4 x 5.4. 문은 +Z 쪽(폭 4). 석상 받침이 된다 */
export function vault() {
  const wall = (w, h, d, x, z, s, c = STONE.mid) => place(block(w, h, d, c, s, 0.07), { x, z });
  const solid = [
    wall(1, 4.8, 7.4, -3.9, -0.2, 1),
    wall(1, 4.8, 7.4, 3.9, -0.2, 2),
    wall(8.6, 4.8, 1, 0, -3.6, 3, STONE.low),
    wall(1.9, 4.8, 1.1, -3.1, 3.1, 4, STONE.hi),
    wall(1.9, 4.8, 1.1, 3.1, 3.1, 5, STONE.hi),
    place(block(9.6, 1.1, 8.4, STONE.low, 6, 0.08), { y: 4.6 }),
  ];
  const deco = [place(bevelBox(5, 0.5, 0.5, 0.1, STONE.gold), { y: 4.15, z: 3.7 })];
  for (let i = 0; i < 7; i++)
    deco.push(place(box(0.34, 0.34, 0.14, STONE.gold), { x: -3.6 + i * 1.2, y: 4.95, z: 4.25, rz: Math.PI / 4 }));
  return { solid: merge(solid), deco: merge(deco) };
}
/** 둥근 바닥 돌판: 고리 모양으로 깐 조각들 */
export function mosaic(r = 9, seed = 1) {
  const R = rng(seed);
  const parts = [];
  for (let k = 0; k < 3; k++) {
    const n = 7 + k * 6;
    const rr = r * (0.34 + k * 0.27);
    for (let i = 0; i < n; i++) {
      if (R() < 0.14) continue;
      const a = (i / n) * TAU;
      parts.push(
        place(
          bevelBox(
            (TAU * rr) / n - 0.25,
            0.16,
            r * 0.23,
            0.05,
            [STONE.hi, STONE.mid, 0xf0c9b0, 0xd9cfe6][(i + k) % 4],
          ),
          { x: Math.sin(a) * rr, z: Math.cos(a) * rr, ry: a, y: R() * 0.04 },
        ),
      );
    }
  }
  return merge(parts);
}
