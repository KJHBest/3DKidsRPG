// 마을과 놀이터 건물: 뾰족지붕 집, 천막, 마차, 나무 망루, 울타리, 기둥
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { C } from './masonry.js';

const { box, cyl, cone, ico, place, merge, extrude, bevelBox } = LP;

/** 뾰족지붕 나무집. o:{w,d,h, wall, roof, roofLt, seed} → {std, glow} */
export function house(o = {}) {
  const { w = 7, d = 6, h = 4.6, wall = 0xf4e2d8, roof = C.roof, roofLt = C.roofLt, seed = 1 } = o;
  const beam = 0x6d4a5c;
  const top = w * 0.78;
  const std = [
    box(w, h, d, wall, { jitter: 0.03, seed }),
    bevelBox(w + 0.5, 0.7, d + 0.5, 0.08, C.stoneLt, { jitter: 0.08 }).translate(0, -0.2, 0),
    extrude(
      [
        [-w / 2, 0],
        [w / 2, 0],
        [0, top],
      ],
      d - 0.1,
      wall,
    ).translate(0, h, -d / 2 + 0.05),
  ];
  // 지붕: 두 장의 판에 기와 줄
  const len = Math.hypot(w / 2 + 0.7, top + 0.5);
  const tilt = Math.atan2(top, w / 2);
  const rows = 5;
  for (const s of [-1, 1]) {
    for (let i = 0; i < rows; i++) {
      const t = (i + 0.5) / rows;
      const tile = box(len / rows + 0.18, 0.26, d + 1.2 + (i % 2) * 0.12, i % 2 ? roof : roofLt, {
        jitter: 0.07,
        seed: i,
      });
      const x = s * (w / 2 + 0.55) * (1 - t);
      std.push(place(tile, { x, y: h - 0.35 + (top + 0.5) * t, rz: -s * tilt }));
    }
  }
  std.push(box(0.4, 0.4, d + 1.4, C.gold).translate(0, h + top + 0.05, 0));
  for (const x of [-w / 2 + 0.1, 0, w / 2 - 0.1]) std.push(box(0.26, h, 0.18, beam).translate(x, 0, d / 2));
  for (const y of [h * 0.5, h - 0.2]) std.push(box(w, 0.24, 0.2, beam).translate(0, y, d / 2 + 0.02));
  for (const s of [-1, 1])
    std.push(place(box(0.2, h * 0.72, 0.16, beam), { x: s * w * 0.38, y: h * 0.52, z: d / 2, rz: s * 0.6 }));
  // 뒷벽도 비어 보이지 않게
  for (const x of [-w / 2 + 0.1, 0, w / 2 - 0.1]) std.push(box(0.26, h, 0.18, beam).translate(x, 0, -d / 2));
  std.push(
    box(w, 0.24, 0.2, beam).translate(0, h - 0.2, -d / 2),
    box(w, 0.24, 0.2, beam).translate(0, h * 0.5, -d / 2),
  );
  // 문과 화분
  std.push(bevelBox(1.5, 2.3, 0.3, 0.12, 0xb0567a).translate(-w * 0.24, 0.2, d / 2));
  std.push(ico(0.1, 0, C.gold).translate(-w * 0.24 + 0.5, 1.35, d / 2 + 0.2));
  std.push(box(1.9, 0.34, 0.5, C.wood).translate(w * 0.24, h * 0.17, d / 2 + 0.2));
  for (let i = 0; i < 4; i++)
    std.push(
      ico(0.26, 0, i % 2 ? C.rose : C.roseLt).translate(w * 0.24 - 0.7 + i * 0.46, h * 0.17 + 0.48, d / 2 + 0.25),
    );
  std.push(box(0.9, 2.2, 0.9, C.stone).translate(w * 0.28, h + top * 0.35, -d * 0.2));
  const pane = (x, y, z, ww, hh, ry = 0) =>
    place(box(ww, hh, 0.14, C.window, { top: C.windowLt, jitter: 0.02 }), { x, y, z, ry });
  const glow = [
    pane(w * 0.24, h * 0.28, d / 2 + 0.02, 1.5, 1.3),
    pane(0, h + top * 0.16, d / 2, 1.1, 1.3),
    pane(-w * 0.24, h * 0.58, -d / 2 - 0.02, 1.2, 1.2),
    pane(w * 0.24, h * 0.2, -d / 2 - 0.02, 1.2, 1.2),
    pane(w / 2, h * 0.3, 0, 1.3, 1.3, Math.PI / 2),
    pane(-w / 2, h * 0.3, 0, 1.3, 1.3, Math.PI / 2),
  ];
  return { std: merge(std), glow: merge(glow) };
}
/** 줄무늬 기사 천막 */
export function pavilion(r = 3.4, h = 6, a = 0xc8487e, b = 0xfff0e2) {
  const n = 12;
  const parts = [];
  const quad = (p, c) => {
    const g = new THREE.BufferGeometry();
    const v = [p[0], p[1], p[2], p[0], p[2], p[3], p[0], p[2], p[1], p[0], p[3], p[2]].flat();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    parts.push(LP.paint(g, c, { jitter: 0.03 }));
  };
  const P = (i, rr, y) => [Math.cos((i / n) * 6.283) * rr, y, Math.sin((i / n) * 6.283) * rr];
  for (let i = 0; i < n; i++) {
    const c = i % 2 ? a : b;
    if (i !== 2 && i !== 3)
      quad([P(i, r, 0), P(i, r * 0.92, h * 0.46), P(i + 1, r * 0.92, h * 0.46), P(i + 1, r, 0)], c);
    quad(
      [P(i, r * 1.1, h * 0.42), P(i, r * 0.42, h * 0.72), P(i + 1, r * 0.42, h * 0.72), P(i + 1, r * 1.1, h * 0.42)],
      c,
    );
    quad([P(i, r * 0.42, h * 0.72), [0, h, 0], [0, h, 0], P(i + 1, r * 0.42, h * 0.72)], c);
  }
  parts.push(cyl(0.08, 0.1, h + 1, 5, C.gold), ico(0.24, 1, C.goldLt).translate(0, h + 1, 0));
  return merge(parts);
}
/** 나무 말뚝 울타리 (길이 X) */
export function fence(len, h = 1.3, color = 0xf0e6f4) {
  const n = Math.max(2, Math.round(len / 2));
  const parts = [];
  for (let i = 0; i <= n; i++)
    parts.push(
      cone(0.2, h * 0.24, 4, color).translate((i / n - 0.5) * len, h, 0),
      box(0.28, h, 0.28, color, { jitter: 0.05, seed: i }).translate((i / n - 0.5) * len, 0, 0),
    );
  for (const y of [h * 0.36, h * 0.74]) parts.push(box(len, 0.18, 0.14, color, { jitter: 0.04 }).translate(0, y, 0));
  return merge(parts);
}
/** 말이 뛰어넘는 낮은 장애물 */
export function hurdle(w = 5) {
  const parts = [];
  for (const s of [-1, 1])
    parts.push(
      bevelBox(0.5, 1.9, 0.5, 0.08, C.gold).translate((s * w) / 2, 0, 0),
      ico(0.3, 1, C.rose).translate((s * w) / 2, 2.1, 0),
    );
  for (let i = 0; i < 8; i++)
    parts.push(
      cyl(0.11, 0.11, w / 8, 6, i % 2 ? 0xffffff : 0xe0567a)
        .rotateZ(Math.PI / 2)
        .translate((i / 8 - 0.5) * w + w / 8, 0.8, 0),
    );
  return merge(parts);
}
/** 나무 망루. 윗마루 y=h */
export function lookout(h = 8, r = 3) {
  const parts = [];
  for (let i = 0; i < 4; i++) {
    const a = (i + 0.5) * (Math.PI / 2);
    const x = Math.sin(a) * r;
    const z = Math.cos(a) * r;
    parts.push(cyl(0.24, 0.3, h + 3, 6, 0x9a6a5a).translate(x, 0, z));
    parts.push(
      place(box(r * 1.9, 0.2, 0.2, 0x7d5250), {
        y: h * 0.45,
        x: Math.sin(a + 0.785) * r * 0.72,
        z: Math.cos(a + 0.785) * r * 0.72,
        ry: a + 0.785,
        rz: 0.5,
      }),
    );
  }
  parts.push(bevelBox(r * 1.75, 0.4, r * 1.75, 0.08, 0xb98468, { jitter: 0.06 }).translate(0, h - 0.4, 0));
  parts.push(
    cone(r * 1.6, 2.6, 4, C.roofRose, { top: C.roofRoseLt })
      .rotateY(Math.PI / 4)
      .translate(0, h + 3, 0),
  );
  parts.push(ico(0.28, 1, C.gold).translate(0, h + 5.8, 0));
  return merge(parts);
}
/** 홈이 팬 대리석 기둥 */
export function column(h = 7, r = 0.6) {
  return merge([
    bevelBox(r * 3, 0.5, r * 3, 0.1, 0xf4e8f4),
    cyl(r * 0.88, r, h - 1.1, 10, 0xfff4fa, { jitter: 0.03, top: 0xf0d4ec }).translate(0, 0.5, 0),
    cyl(r * 1.25, r * 0.9, 0.3, 10, C.gold).translate(0, h - 0.8, 0),
    bevelBox(r * 3, 0.5, r * 3, 0.1, 0xf4e8f4).translate(0, h - 0.5, 0),
  ]);
}
/** 꿈꾸는 버섯 {std, glow} */
export function glowShroom(s = 1, cap = 0xb07cf0) {
  const std = [cyl(0.2 * s, 0.34 * s, 1.5 * s, 7, 0xf4e8ff, { jitter: 0.04 })];
  const dome = LP.paint(new THREE.SphereGeometry(1.1 * s, 10, 4, 0, 6.283, 0, 1.5), cap, {
    top: 0xffffff,
    topMix: 0.35,
  });
  const glow = [dome.scale(1, 0.72, 1).translate(0, 1.35 * s, 0)];
  for (let i = 0; i < 5; i++)
    glow.push(
      ico(0.16 * s, 0, 0xfff0c0).translate(Math.cos(i * 1.257) * 0.72 * s, 1.95 * s, Math.sin(i * 1.257) * 0.72 * s),
    );
  return { std: merge(std), glow: merge(glow) };
}
/** 마법 수정 무리 (glow 재질용) */
export function crystals(s = 1, a = 0x9a7cff, b = 0xe0d0ff) {
  const list = [
    [0, 0, 0, 2.6, 0],
    [0.7, 0, 0.2, 1.7, -0.35],
    [-0.6, 0, 0.3, 1.5, 0.4],
    [0.1, 0, 0.7, 1.1, 0.1],
    [-0.2, 0, -0.6, 1.8, 0.15],
  ];
  return merge(
    list.map(([x, y, z, h, rz], i) =>
      place(cone(0.42 * s, h * s, 5, a, { top: b, seed: i }), { x: x * s, y, z: z * s, rz }),
    ),
  );
}
