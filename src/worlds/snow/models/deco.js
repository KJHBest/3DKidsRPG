// 울타리·문·깃발·점프대·열기구·돛배. 각 함수는 바닥 y=0 기준의 지오메트리 또는 { std, soft?, glow?, hull? } 묶음을 돌려준다.
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { beam, icicles, C, PI } from './base.js';

const { box, cyl, cone, ico, bevelBox, extrude, paint, place, merge, rng } = LP;
/** 뾰족하게 깎은 통나무 울타리 (길이 len, x축) */
export function palisade(len, seed = 1) {
  const R = rng(seed),
    out = [],
    n = Math.round(len / 0.72);
  for (let i = 0; i < n; i++) {
    const h = R.range(3.4, 4.4),
      x = ((i + 0.5) / n - 0.5) * len;
    out.push(
      cyl(0.36, 0.4, h, 6, i % 2 ? C.wood : 0x86544a).translate(x, 0, 0),
      cone(0.42, 0.75, 6, C.snow).translate(x, h - 0.05, 0),
    );
  }
  out.push(box(len, 0.24, 0.2, C.woodLo).translate(0, 2.4, 0.42));
  return { std: merge(out), hull: box(len, 4.4, 0.8, 0) };
}
/** 바닥에 새긴 눈꽃 무늬 (두께 거의 없음) */
export function floorFlake(r = 4, color = 0xa9d8f6) {
  const arm = [box(0.42, 0.05, r, color).translate(0, 0, r / 2)];
  for (const [k, L] of [
    [0.45, 0.42],
    [0.72, 0.3],
  ])
    for (const s of [-1, 1])
      arm.push(place(box(0.3, 0.05, r * L, color).translate(0, 0, (r * L) / 2), { z: r * k, ry: s * 0.9 }));
  const a = merge(arm);
  return merge([
    cyl(r * 0.16, r * 0.16, 0.06, 6, color),
    ...[0, 1, 2, 3, 4, 5].map((i) => a.clone().rotateY((i * PI) / 3)),
  ]);
}
/** 눈 위 발자국 한 개 */
export const pawPrint = () =>
  merge([
    paint(new THREE.CircleGeometry(0.17, 6).rotateX(-PI / 2), 0xaaa4d6),
    ...[-1, 0, 1].map((i) =>
      paint(
        new THREE.CircleGeometry(0.07, 5).rotateX(-PI / 2).translate(i * 0.13, 0, -0.23 + Math.abs(i) * 0.05),
        0xaaa4d6,
      ),
    ),
  ]);
/** 마을 문: 큰 통나무 두 개와 눈 덮인 현판 (통로 폭 w) */
export function villageGate(w = 9) {
  const std = [],
    x = w / 2;
  for (const s of [-1, 1])
    std.push(
      cyl(0.5, 0.68, 9.8, 8, C.wood, { top: 0xb27a5c }).translate(s * x, 0, 0),
      cone(0.75, 0.9, 8, C.snow).translate(s * x, 9.7, 0),
      cyl(0.9, 1.3, 0.5, 8, C.snow).translate(s * x, 0, 0),
      beam([s * x, 7.3, 0], [s * (x - 1.4), 8.7, 0], 0.16, C.woodLo),
    );
  std.push(
    place(paint(new THREE.CylinderGeometry(0.42, 0.42, w + 2.4, 8), C.wood), { y: 8.9, rz: PI / 2 }),
    bevelBox(w + 2, 0.45, 1.1, 0.18, C.snow).translate(0, 9.2, 0),
    bevelBox(3.6, 1.5, 0.35, 0.1, 0xb98a72).translate(0, 7.9, 0.5),
    place(icicles(w - 2, 12, 0.8, 4), { y: 8.6 }),
  );
  const flake = [];
  for (let i = 0; i < 3; i++)
    flake.push(place(box(0.14, 1.15, 0.2, C.iceHi).translate(0, -0.575, 0), { rz: (i * PI) / 3 }));
  return {
    std: merge(std),
    soft: merge([
      merge(flake).translate(0, 8.65, 0.75),
      ico(0.12, 0, C.warm).translate(-1.4, 8.65, 0.75),
      ico(0.12, 0, C.warm).translate(1.4, 8.65, 0.75),
    ]),
    hull: merge([-1, 1].map((s) => cyl(0.6, 0.8, 9.8, 6, 0).translate(s * x, 0, 0))),
  };
}
/** 스키 점프대: 진입(z=0)에서 -Z로 길이 len, 끝 높이 rise */
export function skiJump(len = 10, rise = 1.2, w = 3.4) {
  const std = [],
    prof = (k) => rise * k * k,
    n = 6,
    deck = [];
  for (let i = 0; i < n; i++) {
    const a = i / n,
      b = (i + 1) / n,
      y0 = prof(a),
      y1 = prof(b),
      L = len / n,
      ang = Math.atan2(y1 - y0, L);
    deck.push(
      place(
        box(w, 0.3, Math.hypot(L, y1 - y0) + 0.05, i % 2 ? 0xa6dcf7 : 0xc6ecff, { jitter: 0.02 }).translate(0, -0.3, 0),
        { y: (y0 + y1) / 2, z: (-(a + b) / 2) * len, rx: ang },
      ),
    );
  }
  for (const s of [-1, 1])
    for (let i = 1; i <= n; i++) {
      const k = i / n;
      std.push(
        beam([s * w * 0.46, prof(k) - 0.3, -k * len], [s * w * 0.56, prof(k) - 6, -k * len + 0.5], 0.14, C.wood),
      );
      if (i > 1)
        std.push(
          beam(
            [s * w * 0.46, prof(k) - 0.4, -k * len],
            [s * w * 0.55, prof(k - 1 / n) - 3, -(k - 1 / n) * len],
            0.08,
            C.woodLo,
          ),
        );
      std.push(
        place(bevelBox(0.26, 0.34, len / n, 0.06, i % 2 ? C.orange : C.snow), {
          x: s * (w / 2 + 0.05),
          y: prof(k - 0.5 / n) - 0.1,
          z: -(k - 0.5 / n) * len,
          rx: Math.atan2(prof(k) - prof(k - 1 / n), len / n),
        }),
      );
    }
  const d = merge(deck);
  return { std: merge([...std, d]), hull: d };
}
/** 활강 깃발 */
export const slalomFlag = (c) =>
  merge([
    cyl(0.05, 0.06, 2, 5, C.snow),
    extrude(
      [
        [0, 0],
        [1, -0.28],
        [0, -0.62],
      ],
      0.05,
      c,
    ).translate(0.04, 1.95, 0),
    cyl(0.2, 0.34, 0.16, 6, C.snow),
  ]);
/** 줄무늬 열기구 */
export function balloon(a = C.orange, b = 0xffe2c4) {
  const std = [],
    R = 4,
    n = 12;
  for (let i = 0; i < n; i++)
    std.push(
      paint(
        new THREE.SphereGeometry(R, 1, 8, (i / n) * 2 * PI, (2 * PI) / n, 0, PI * 0.82)
          .scale(1, 1.12, 1)
          .translate(0, 8, 0),
        i % 2 ? a : b,
        { jitter: 0.03 },
      ),
    );
  for (let i = 0; i < 4; i++) {
    const q = (i * PI) / 2 + PI / 4;
    std.push(
      beam([Math.cos(q) * 2, 4.4, Math.sin(q) * 2], [Math.cos(q) * 0.8, 1.3, Math.sin(q) * 0.8], 0.05, C.woodLo, 4),
    );
  }
  std.push(bevelBox(1.7, 1.3, 1.7, 0.15, 0xb27a5c), bevelBox(1.9, 0.25, 1.9, 0.08, C.woodLo).translate(0, 1.15, 0));
  return { std: merge(std), soft: cone(0.35, 1, 6, C.warm).translate(0, 1.7, 0) };
}
/** 얼음 바다에 갇힌 꼬마 돛배 */
export function ship() {
  const sec = [
      [-5.4, 1.5, 3.2],
      [-3, 2, 2.6],
      [0, 2.2, 2.4],
      [3, 1.7, 2.7],
      [5.8, 0.15, 3.9],
    ],
    v = []; // [x, 반폭, 갑판 높이]
  for (let i = 0; i < 4; i++)
    for (const s of [1, -1]) {
      const [x0, w0, h0] = sec[i],
        [x1, w1, h1] = sec[i + 1],
        A = [x0, h0, s * w0],
        B = [x1, h1, s * w1],
        D = [x0 * 0.9, 0, s * w0 * 0.45],
        E = [x1 * 0.86, 0, s * w1 * 0.4],
        q = s > 0 ? [A, D, E, A, E, B] : [A, E, D, A, B, E];
      v.push(
        ...q.flat(),
        ...(s > 0
          ? [[x0, h0 - 0.4, 0], A, B, [x0, h0 - 0.4, 0], B, [x1, h1 - 0.4, 0]]
          : [[x0, h0 - 0.4, 0], B, A, [x0, h0 - 0.4, 0], [x1, h1 - 0.4, 0], B]
        ).flat(),
      );
    }
  v.push(-5.4, 3.2, 1.5, -5.4, 3.2, -1.5, -4.86, 0, -0.7, -5.4, 3.2, 1.5, -4.86, 0, -0.7, -4.86, 0, 0.7);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  const std = [paint(g, 0x7a4a4c, { top: 0xb27a5c, jitter: 0.1 })];
  for (let i = 0; i < 4; i++)
    for (const s of [1, -1])
      std.push(
        beam([sec[i][0], sec[i][2], s * sec[i][1]], [sec[i + 1][0], sec[i + 1][2], s * sec[i + 1][1]], 0.16, C.snow),
      );
  std.push(
    cyl(0.16, 0.24, 9.5, 6, C.woodLo).translate(0.4, 2, 0),
    beam([0.4, 9.6, -2.6], [0.4, 9.6, 2.6], 0.1, C.woodLo),
    bevelBox(2.8, 1.7, 2.6, 0.12, 0xa86f58).translate(-3.6, 2.6, 0),
    bevelBox(3.2, 0.4, 3, 0.15, C.snow).translate(-3.6, 4.25, 0),
  );
  std.push(
    place(
      extrude(
        [
          [-2.5, 0],
          [-2.7, -2.4],
          [-2, -4.6],
          [-0.6, -3.7],
          [0.5, -5.1],
          [1.6, -4],
          [2.5, -4.8],
          [2.6, -2],
          [2.5, 0],
        ],
        0.12,
        0xf3e4ee,
      ),
      { x: 0.55, y: 9.5, ry: PI / 2, rz: 0 },
    ),
    place(icicles(4.8, 10, 0.9, 3), { x: 0.4, y: 9.5, ry: PI / 2 }),
    extrude(
      [
        [0, 0],
        [1.6, -0.4],
        [0, -0.9],
      ],
      0.06,
      C.orange,
    ).translate(0.4, 11.4, 0),
  );
  const soft = [
    box(0.08, 0.7, 0.7, C.warm).translate(-2.18, 3.1, 0.6),
    box(0.7, 0.7, 0.08, C.warm).translate(-3.6, 3.1, 1.3),
    cyl(0.2, 0.16, 0.45, 6, C.warmHi).translate(5, 4.4, 0),
  ];
  return { std: merge(std), soft: merge(soft) };
}
