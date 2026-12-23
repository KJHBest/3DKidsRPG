// 얼음 궁전과 성벽. 각 함수는 바닥 y=0 기준의 지오메트리 또는 { std, soft?, glow?, hull? } 묶음을 돌려준다.
import * as LP from '../../../gfx/lowpoly.js';
import { C, PI } from './base.js';
import { shard } from './ice.js';

const { box, cyl, cone, ico, bevelBox, extrude, place, merge } = LP;
/** 육각 탑: 창문 띠, 총안, 뾰족 지붕 */
function tower(h, r, std, soft, x, z, seed, roof = 0x6a55d0) {
  const add = (g, y = 0) => std.push(g.translate(x, y, z));
  add(cyl(r, r * 1.25, h * 0.22, 8, 0x8f9ff0, { top: 0xc4d2ff, jitter: 0.08, seed }));
  add(cyl(r * 0.92, r, h * 0.78, 8, 0xc4d2ff, { top: 0xf4f6ff, jitter: 0.06, seed }), h * 0.22);
  add(cyl(r * 1.22, r * 0.95, h * 0.06, 8, 0xe9ecff), h * 0.97);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 2 * PI;
    std.push(
      place(cone(r * 0.2, r * 0.9, 4, 0xe9ecff), {
        x: x + Math.cos(a) * r * 1.12,
        y: h * 1.02,
        z: z + Math.sin(a) * r * 1.12,
      }),
    );
  }
  add(cone(r * 1.08, r * 3.6, 8, roof, { top: 0xb9a4ff, topMix: 0.7, jitter: 0.07, seed }), h * 1.03);
  soft.push(ico(r * 0.2, 0, C.warmHi).translate(x, h * 1.03 + r * 3.7, z));
  for (let k = 0; k < Math.floor(h / 6); k++)
    for (const a of [PI / 2, PI / 2 + 0.785 * 2, PI / 2 - 0.785 * 2]) {
      const y = h * 0.3 + k * 5.2,
        rr = r * 0.95;
      soft.push(
        place(
          extrude(
            [
              [-0.42, 0],
              [0.42, 0],
              [0.42, 1.3],
              [0, 2.1],
              [-0.42, 1.3],
            ],
            0.14,
            C.warm,
            { top: C.warmHi, jitter: 0 },
          ),
          { x: x + Math.cos(a) * rr, y, z: z + Math.sin(a) * rr, ry: PI / 2 - a },
        ),
      );
    }
}
/** 얼음 궁전 (정면 +Z, 폭 약 52, 높이 약 58) */
export function palace() {
  const std = [],
    soft = [];
  std.push(
    bevelBox(46, 2, 20, 0.6, 0x9aa6ea, { up: C.snow }),
    bevelBox(26, 13, 13, 0.8, 0xaab8f8, { top: 0xe6ecff, jitter: 0.06 }).translate(0, 1.5, -1),
  );
  tower(34, 4.6, std, soft, 0, -4, 1);
  tower(24, 3, std, soft, -10, 0, 2, 0x4f74d8);
  tower(26, 3, std, soft, 10, -1, 3, 0x4f74d8);
  tower(17, 2.3, std, soft, -18, 3, 4);
  tower(15, 2.3, std, soft, 18, 3.4, 5);
  tower(20, 1.8, std, soft, -5.4, -8, 6, 0x4f74d8);
  tower(22, 1.9, std, soft, 6, -9, 7);
  std.push(
    extrude(
      [
        [-7, 0],
        [7, 0],
        [7, 8],
        [0, 15],
        [-7, 8],
      ],
      3,
      0xb4c3fb,
      { bevel: 0.35, top: 0xe6ecff, jitter: 0.05 },
    ).translate(0, 1.6, 6),
  ); // 정면 박공
  std.push(
    extrude(
      [
        [-3.6, 0],
        [3.6, 0],
        [3.6, 5],
        [0, 8.8],
        [-3.6, 5],
      ],
      0.6,
      0x6a78d6,
      { bevel: 0.2 },
    ).translate(0, 1.6, 7.7),
  );
  soft.push(
    extrude(
      [
        [-2.7, 0],
        [2.7, 0],
        [2.7, 4.7],
        [0, 7.4],
        [-2.7, 4.7],
      ],
      0.3,
      C.warm,
      { top: 0xfff0c4, jitter: 0 },
    ).translate(0, 1.6, 8.1),
  );
  std.push(
    box(0.22, 6.6, 0.3, 0x5b66c0).translate(0, 1.6, 8.35),
    box(5.4, 0.22, 0.3, 0x5b66c0).translate(0, 5.3, 8.35),
  );
  for (let i = 0; i < 3; i++)
    soft.push(place(box(0.4, 3.2, 0.3, C.iceHi).translate(0, -1.6, 0), { y: 13, z: 7.9, rz: (i * PI) / 3 })); // 눈꽃 장식
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++)
      std.push(
        place(shard(6 + i * 2.2, 1.1 + i * 0.12, i + 3, 0x7f8fe0, 0xe6f2ff), {
          x: s * (20 + i * 2.4),
          z: 4 - i * 2.2,
          rz: -s * (0.12 + i * 0.09),
        }),
      );
  for (let i = 0; i < 5; i++)
    std.push(bevelBox(12 - i * 1.1, 0.42, 6 - i * 1.1, 0.08, i % 2 ? 0xcdd6ff : 0xe4e6ff).translate(0, i * 0.4, 9.6));
  return { std: merge(std), soft: merge(soft) };
}
/** 궁전 바깥 성벽 한쪽 (길이 len, x축). 가운데 문은 비워 둔다 */
export function palaceWall(len, h = 7, seed = 1) {
  const std = [
      bevelBox(len, h, 1.8, 0.2, 0x8f9fe8, { top: 0xc9d5ff, jitter: 0.07, seed }),
      bevelBox(len + 0.4, 0.6, 2.3, 0.15, C.snow).translate(0, h, 0),
    ],
    n = Math.round(len / 2.2);
  for (let i = 0; i < n; i++)
    std.push(place(cone(0.5, 1.7, 5, 0xd9e6ff), { x: ((i + 0.5) / n - 0.5) * len, y: h + 0.5 }));
  return merge(std);
}
