// 마을 살림: 오두막, 이글루, 눈사람, 등불. 각 함수는 바닥 y=0 기준의 지오메트리 또는 { std, soft?, glow?, hull? } 묶음을 돌려준다.
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { beam, icicles, C, PI } from './base.js';

const { box, cyl, cone, ico, bevelBox, extrude, paint, place, merge, roughen, rng } = LP;
/** 통나무 오두막 (정면 +Z). 폭 w, 깊이 d, 두꺼운 눈 지붕 */
export function cabin(o = {}) {
  const { w = 6, d = 5, h = 2.9, seed = 1, door = C.orange, wall = C.wood } = o,
    R = rng(seed),
    std = [],
    soft = [],
    rows = 6,
    lr = h / rows / 2;
  for (let i = 0; i < rows; i++) {
    // 통나무 쌓기
    const y = lr + i * lr * 2,
      c = i % 2 ? wall : 0x86544a;
    for (const s of [-1, 1]) {
      std.push(
        place(paint(new THREE.CylinderGeometry(lr * 1.08, lr * 1.08, w + 0.7, 6), c, { seed: i }), {
          y,
          z: (s * d) / 2,
          rz: PI / 2,
        }),
      );
      std.push(
        place(paint(new THREE.CylinderGeometry(lr * 1.08, lr * 1.08, d + 0.7, 6), c, { seed: i + 9 }), {
          y,
          x: (s * w) / 2,
          rx: PI / 2,
        }),
      );
    }
  }
  const rh = w * 0.44; // 박공 + 지붕널 + 눈 이불
  std.push(
    extrude(
      [
        [-w / 2, 0],
        [w / 2, 0],
        [0, rh],
      ],
      d - 0.1,
      0xb27a5c,
    ).translate(0, h, 0),
  );
  const lip = w / 2 + 0.75,
    ry = h - 0.3;
  std.push(
    extrude(
      [
        [-lip, ry],
        [-lip, ry + 0.22],
        [0, h + rh + 0.3],
        [lip, ry + 0.22],
        [lip, ry],
        [0, h + rh],
      ],
      d + 1.3,
      C.woodLo,
    ),
  );
  std.push(
    extrude(
      [
        [-lip - 0.16, ry + 0.16],
        [-lip - 0.22, ry + 0.62],
        [-w * 0.24, h + rh * 0.62 + 0.62],
        [-0.5, h + rh + 0.72],
        [0.35, h + rh + 0.82],
        [w * 0.27, h + rh * 0.55 + 0.72],
        [lip + 0.2, ry + 0.66],
        [lip + 0.12, ry + 0.16],
        [0, h + rh + 0.2],
      ],
      d + 1.2,
      C.snowLo,
      { bevel: 0.16, top: C.snow, topMix: 1, jitter: 0.03 },
    ),
  );
  for (const s of [-1, 1])
    std.push(place(icicles(d + 0.6, 9, 0.75, seed + s), { x: s * lip, y: ry + 0.05, ry: PI / 2 }));
  std.push(
    box(0.95, 1.9, 0.95, 0x8d86ad, { jitter: 0.14 }).translate(w * 0.27, h + rh * 0.45, -d * 0.18),
    bevelBox(1.25, 0.4, 1.25, 0.12, C.snow).translate(w * 0.27, h + rh * 0.45 + 1.8, -d * 0.18),
  ); // 굴뚝
  const fz = d / 2 + lr; // 문과 창
  std.push(
    bevelBox(1.35, 2.15, 0.2, 0.08, door).translate(0, 0, fz),
    box(1.65, 0.2, 0.35, C.snow).translate(0, 2.15, fz),
    ico(0.09, 0, C.warmHi).translate(0.42, 1.05, fz + 0.14),
  );
  std.push(
    place(paint(new THREE.TorusGeometry(0.3, 0.1, 5, 9), 0x4d9a7e), { y: 1.55, z: fz + 0.16 }),
    ico(0.1, 0, C.red).translate(0, 1.24, fz + 0.24),
  ); // 문 화환
  const win = (x, y, z, rot, ww = 1.05, wh = 1) => {
    soft.push(place(box(ww, wh, 0.1, C.warm, { top: C.warmHi, jitter: 0 }), { x, y, z, ry: rot }));
    std.push(
      ...[
        place(box(0.1, wh, 0.16, C.woodLo), { x, y, z, ry: rot }),
        place(box(ww, 0.1, 0.16, C.woodLo).translate(0, wh / 2, 0), { x, y, z, ry: rot }),
        place(box(ww + 0.35, 0.15, 0.4, C.snow).translate(0, -0.12, 0), { x, y, z, ry: rot }),
      ],
    );
  };
  for (const s of [-1, 1]) {
    win(s * w * 0.32, 0.95, fz, 0);
    win(s * (w / 2 + lr), 0.95, 0, PI / 2);
  }
  win(0, h + rh * 0.2, d / 2 - 0.02, 0, 0.8, 0.8);
  std.push(
    place(LP.rock(0.8, C.snow, { flat: 0.4, seed }), { x: -w / 2 - 0.3, z: d / 2 + 0.2 }),
    place(LP.rock(1, C.snow, { flat: 0.35, seed: seed + 1 }), { x: w / 2 + 0.4, z: d / 2 - 0.4 }),
    place(bevelBox(2, 0.18, 1, 0.05, 0xb98a72), { z: fz + 0.55 }),
  );
  return {
    std: merge(std),
    soft: merge(soft),
    hull: merge([
      box(w + 0.6, h, d + 0.6, 0),
      extrude(
        [
          [-lip, h - 0.3],
          [lip, h - 0.3],
          [0, h + rh + 0.7],
        ],
        d + 1.2,
        0,
      ),
    ]),
    chimney: [w * 0.27, h + rh * 0.45 + 2.2, -d * 0.18],
  };
}
/** 벽돌을 한 장씩 쌓은 이글루 (입구 +Z) */
export function igloo(r = 3.2, seed = 2) {
  const R = rng(seed),
    std = [],
    rings = 6;
  std.push(paint(new THREE.SphereGeometry(r * 0.95, 14, 6, 0, 2 * PI, 0, PI / 2), 0x9fb2e6));
  for (let j = 0; j < rings; j++) {
    const t0 = (j / rings) * PI * 0.47,
      t = t0 + 0.12,
      n = Math.max(4, Math.round(16 * Math.cos(t))),
      bw = (2 * PI * r * Math.cos(t)) / n,
      bh = r * 0.25;
    for (let i = 0; i < n; i++) {
      const a = ((i + (j % 2) * 0.5) / n) * 2 * PI;
      if (j < 3 && Math.abs(Math.atan2(Math.sin(a - PI / 2), Math.cos(a - PI / 2))) < 0.34) continue;
      const g = bevelBox(bw * 0.93, bh, 0.42, 0.07, R.pick([0xdcdcf8, 0xccd3f4, 0xe8e4fb]));
      std.push(
        place(place(g, { rx: -t }), {
          x: Math.cos(a) * r * Math.cos(t),
          y: r * Math.sin(t0),
          z: Math.sin(a) * r * Math.cos(t),
          ry: PI / 2 - a,
        }),
      );
    }
  }
  for (let k = 0; k < 3; k++)
    for (let i = 0; i < 7; i++) {
      const a = (i / 6) * PI;
      std.push(
        place(bevelBox(0.62, 0.5, 0.66, 0.07, k % 2 ? 0xdcdcf8 : 0xcdd4f5), {
          x: Math.cos(a) * 1.25,
          y: Math.sin(a) * 1.35,
          z: r * 0.86 + k * 0.68,
          rz: a - PI / 2,
        }),
      );
    }
  std.push(cone(0.5, 0.5, 6, C.snow).translate(0, r * 0.98, 0));
  return {
    std: merge(std),
    soft: place(paint(new THREE.CircleGeometry(1.12, 12), C.warm, { top: 0xc9603c, jitter: 0 }), {
      y: 0.35,
      z: r * 0.9,
    }),
    hull: merge([ico(r * 1.08, 1, 0), box(3, 1.8, 3, 0).translate(0, 0, r)]),
  };
}
/** 눈사람 모자: top(신사) | bucket(양동이) | cone(고깔). 눈사람 원점 기준 */
export function snowmanHat(kind, scarf = C.orange) {
  if (kind === 'top')
    return merge([
      cyl(0.58, 0.58, 0.07, 9, C.navy).translate(0, 2.88, 0),
      cyl(0.38, 0.35, 0.6, 9, C.navy).translate(0, 2.92, 0),
      cyl(0.385, 0.375, 0.14, 9, scarf).translate(0, 2.98, 0),
    ]);
  if (kind === 'bucket')
    return merge([
      place(cyl(0.28, 0.42, 0.52, 9, 0xe8955a), { y: 2.82, rz: 0.2 }),
      place(cyl(0.44, 0.44, 0.07, 9, 0xffc27a), { y: 2.82, rz: 0.2 }),
    ]);
  if (kind === 'cone')
    return merge([
      place(cone(0.42, 0.85, 8, C.red), { y: 2.82, rz: -0.18 }),
      ico(0.15, 1, C.snow).translate(0.16, 3.7, 0),
      place(paint(new THREE.TorusGeometry(0.36, 0.1, 5, 9), C.snow), { y: 2.88, rx: PI / 2 }),
    ]);
  return null;
}
/** 눈사람. hat: 'bucket'|'top'|'cone', s: 전체 크기 */
export function snowman(o = {}) {
  const { hat = 'top', scarf = C.orange, seed = 1, tilt = 0.06 } = o,
    std = [],
    ball = (r, y) =>
      paint(roughen(new THREE.IcosahedronGeometry(r, 2), r * 0.035, seed), C.snowLo, {
        top: C.snow,
        topMix: 1,
        jitter: 0.02,
      }).translate(0, y, 0);
  std.push(ball(0.85, 0.7), ball(0.62, 1.72), ball(0.47, 2.52));
  std.push(place(cone(0.09, 0.62, 5, 0xff8a3a), { y: 2.5, z: 0.4, rx: PI / 2 })); // 당근 코
  for (const s of [-1, 1]) {
    std.push(
      ico(0.065, 0, 0x2c2745).translate(s * 0.17, 2.66, 0.41),
      ico(0.08, 0, 0xffb0b8).translate(s * 0.29, 2.46, 0.35),
    );
    std.push(
      beam([s * 0.5, 1.8, 0], [s * 1.25, 2.25, 0.15], 0.045, C.woodLo),
      beam([s * 1.05, 2.13, 0.1], [s * 1.18, 2.48, 0.1], 0.035, C.woodLo),
    );
  }
  for (let i = 0; i < 4; i++)
    std.push(ico(0.04, 0, 0x2c2745).translate((i - 1.5) * 0.09, 2.31 - (i === 1 || i === 2 ? 0.03 : 0), 0.43));
  for (let i = 0; i < 3; i++)
    std.push(ico(0.065, 0, 0x54466e).translate(0, 1.5 + i * 0.22, 0.6 - Math.abs(i - 1) * 0.03));
  if (scarf != null)
    std.push(
      place(paint(new THREE.TorusGeometry(0.42, 0.13, 5, 10), scarf), { y: 2.16, rx: PI / 2 }),
      place(bevelBox(0.24, 0.8, 0.12, 0.04, scarf), { x: 0.28, y: 1.36, z: 0.52, rz: 0.15, rx: 0.1 }),
    );
  const top = snowmanHat(hat, scarf ?? C.orange);
  if (top) std.push(top);
  return { std: place(merge(std), { rz: tilt }), hull: cyl(0.6, 0.85, 2.6, 7, 0) };
}
/** 랜턴 줄: a→b([x,y,z]) 사이에 늘어진 줄과 등. 줄 중심 기준 로컬 지오메트리 */
export function lanternString(len, sag = 1.3, n = 7) {
  const at = (t) => [(t - 0.5) * len, -Math.sin(t * PI) * sag, 0],
    std = [],
    soft = [],
    cols = [0xff9a48, 0xffc56a, 0xff8478];
  for (let i = 0; i < 12; i++) std.push(beam(at(i / 12), at((i + 1) / 12), 0.03, 0x54406a, 4));
  for (let i = 0; i < n; i++) {
    const [x, y] = at((i + 0.7) / (n + 0.4));
    std.push(
      cyl(0.17, 0.1, 0.1, 6, 0x54406a).translate(x, y - 0.14, 0),
      cyl(0.06, 0.16, 0.08, 6, 0x54406a).translate(x, y - 0.68, 0),
    );
    soft.push(
      paint(new THREE.CylinderGeometry(0.17, 0.15, 0.46, 7, 1).translate(x, y - 0.37, 0), cols[i % 3], {
        jitter: 0.02,
      }),
    );
  }
  return { std: merge(std), soft: merge(soft) };
}
/** 가로등. side: 등이 달린 쪽(±1) */
export function lampPost(side = 1, h = 3.4) {
  const lx = side * 0.75;
  return {
    std: merge([
      cyl(0.1, 0.15, h, 6, C.woodLo),
      cyl(0.3, 0.42, 0.3, 7, C.snow),
      beam([0, h - 0.35, 0], [lx, h - 0.1, 0], 0.06, C.woodLo),
      place(cone(0.42, 0.36, 6, C.snow), { x: lx, y: h - 0.52 }),
      cyl(0.2, 0.16, 0.08, 6, C.woodLo).translate(lx, h - 1.12, 0),
      ico(0.2, 0, C.snow).translate(0, h, 0),
    ]),
    soft: cyl(0.23, 0.17, 0.52, 6, C.warm, { top: C.warmHi, jitter: 0 }).translate(lx, h - 1.04, 0),
    hull: cyl(0.16, 0.2, h, 5, 0),
    bulb: [lx, h - 0.8, 0],
  };
}
export function campfire() {
  const std = [];
  for (let i = 0; i < 9; i++)
    std.push(place(LP.rock(0.3, 0x8d86b4, { seed: i }), { x: Math.cos(i * 0.7) * 1.15, z: Math.sin(i * 0.7) * 1.15 }));
  for (let i = 0; i < 5; i++)
    std.push(
      place(cyl(0.12, 0.15, 1.5, 6, C.woodLo), {
        x: Math.cos(i * 1.257) * 0.55,
        z: Math.sin(i * 1.257) * 0.55,
        rx: -Math.sin(i * 1.257) * 0.75,
        rz: Math.cos(i * 1.257) * 0.75,
      }),
    );
  for (const a of [0.6, 2.7, 4.4])
    std.push(
      place(paint(new THREE.CylinderGeometry(0.32, 0.32, 2, 7), 0xa87660), {
        x: Math.cos(a) * 2.7,
        z: Math.sin(a) * 2.7,
        y: 0.3,
        ry: -a + PI / 2,
        rz: PI / 2,
      }),
    );
  return { std: merge(std) };
}
/** 선물을 가득 실은 썰매 */
export function sled() {
  const std = [];
  for (const s of [-1, 1])
    std.push(
      extrude(
        [
          [-1.5, 0],
          [1.2, 0],
          [1.6, 0.3],
          [1.65, 0.7],
          [1.5, 0.7],
          [1.42, 0.38],
          [1.1, 0.14],
          [-1.5, 0.14],
        ],
        0.12,
        C.red,
      ).translate(0, 0, s * 0.55),
      beam([-1, 0.1, s * 0.55], [-1, 0.5, s * 0.55], 0.05, C.woodLo),
      beam([0.8, 0.1, s * 0.55], [0.8, 0.5, s * 0.55], 0.05, C.woodLo),
    );
  for (let i = 0; i < 4; i++) std.push(bevelBox(2.8, 0.12, 0.3, 0.03, C.wood).translate(-0.1, 0.5, (i - 1.5) * 0.36));
  const gift = (x, z, s, c, r) =>
    std.push(
      place(
        merge([
          bevelBox(s, s, s, 0.05, c),
          box(s * 1.04, s * 1.02, s * 0.2, 0xffe6b8),
          box(s * 0.2, s * 1.02, s * 1.04, 0xffe6b8),
          place(ico(s * 0.16, 0, 0xffe6b8), { x: 0.1, y: s * 1.08 }),
          place(ico(s * 0.16, 0, 0xffe6b8), { x: -0.1, y: s * 1.08 }),
        ]),
        { x, y: 0.62, z, ry: r },
      ),
    );
  gift(-0.8, 0, 0.85, C.orange, 0.2);
  gift(0.15, 0.25, 0.62, C.violet, -0.3);
  gift(0.3, -0.4, 0.5, 0x5fb8c8, 0.5);
  return { std: merge(std), hull: box(3, 1.2, 1.3, 0) };
}
/** 나무 울타리 한 칸 (길이 2.4, x축) */
export const fence = () =>
  merge([
    ...[-1.05, 0, 1.05].map((x) =>
      merge([
        box(0.18, 1, 0.14, C.woodLo).translate(x, 0, 0),
        bevelBox(0.3, 0.14, 0.26, 0.04, C.snow).translate(x, 0.98, 0),
      ]),
    ),
    box(2.5, 0.14, 0.1, C.wood).translate(0, 0.35, 0.05),
    box(2.5, 0.14, 0.1, C.wood).translate(0, 0.7, 0.05),
  ]);
/** 랜턴 줄을 거는 높은 기둥 */
export const pole = (h = 8.6) => ({
  std: merge([
    cyl(0.13, 0.22, h, 6, C.woodLo),
    cyl(0.4, 0.6, 0.35, 7, C.snow),
    ico(0.26, 0, C.snow).translate(0, h, 0),
    extrude(
      [
        [0, 0],
        [1.1, -0.3],
        [0, -0.7],
      ],
      0.05,
      C.orange,
    ).translate(0.1, h - 0.1, 0),
  ]),
  hull: cyl(0.2, 0.25, h, 5, 0),
});
