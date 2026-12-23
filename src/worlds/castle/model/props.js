// 깃발과 살림살이: 현수막, 등불, 기사상, 천막, 의자, 종. 함수는 모두 '바닥 y=0, 정면 +Z' 지오메트리를 돌려준다.
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { C, Quads, brickWall } from './masonry.js';

const { box, cyl, cone, ico, place, merge, paint, extrude, bevelBox } = LP;
const TAU = Math.PI * 2;

const setSway = (g, fn) => {
  const p = g.attributes.position,
    a = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) a[i] = Math.max(0, fn(p.getX(i), p.getY(i)));
  g.setAttribute('aSway', new THREE.BufferAttribute(a, 1));
  return g;
};
/** 벽걸이 현수막: 위가 y=0, 아래로 h. 슬라임 왕관 문장 */
export function banner(w = 1.8, h = 4.5, color = C.cloth, trim = C.gold) {
  const q = new Quads(4),
    n = 6,
    c0 = new THREE.Color(color),
    c1 = c0.clone().multiplyScalar(0.72);
  for (let i = 0; i < n; i++) {
    const y0 = (-h * i) / n,
      y1 = (-h * (i + 1)) / n,
      z0 = Math.sin(i * 1.1) * 0.06,
      z1 = Math.sin((i + 1) * 1.1) * 0.06,
      c = c0.clone().lerp(c1, i / n);
    if (i < n - 1) q.quad([-w / 2, y1, z1], [w / 2, y1, z1], [w / 2, y0, z0], [-w / 2, y0, z0], c, 0.03);
    else {
      q.tri([-w / 2, y1, z1], [0, y0 - 0.1, z0], [-w / 2, y0, z0], c);
      q.tri([w / 2, y1, z1], [w / 2, y0, z0], [0, y0 - 0.1, z0], c);
      q.tri([-w / 2, y0, z0], [0, y0 - 0.1, z0], [w / 2, y0, z0], c);
    }
  }
  const e = 0.09;
  q.quad([-w * 0.3, -h * 0.5, e], [w * 0.3, -h * 0.5, e], [w * 0.24, -h * 0.34, e], [-w * 0.24, -h * 0.34, e], trim); // 슬라임
  q.tri([-w * 0.24, -h * 0.34, e], [w * 0.24, -h * 0.34, e], [0, -h * 0.27, e], trim);
  for (let k = -1; k <= 1; k++)
    q.tri(
      [k * w * 0.15 - w * 0.075, -h * 0.22, e],
      [k * w * 0.15 + w * 0.075, -h * 0.22, e],
      [k * w * 0.15, -h * 0.14, e],
      trim,
    ); // 왕관
  q.quad([-w / 2, -h * 0.07, e], [w / 2, -h * 0.07, e], [w / 2, 0, e], [-w / 2, 0, e], trim);
  return setSway(q.build(), (x, y) => Math.max(0, -y - 0.3) * 0.07).translate(0, 0, 0.2);
}
/** 깃대 끝에서 펄럭이는 긴 삼각기 (깃대 x=0) */
export function pennant(len = 3, h = 1.1, color = C.rose) {
  const q = new Quads(6),
    n = 6,
    c = new THREE.Color(color);
  for (let i = 0; i < n; i++) {
    const t0 = i / n,
      t1 = (i + 1) / n,
      h0 = (h * (1 - t0)) / 2,
      h1 = (h * (1 - t1)) / 2,
      z0 = Math.sin(t0 * 6) * 0.18,
      z1 = Math.sin(t1 * 6) * 0.18,
      k = c.clone().multiplyScalar(i % 2 ? 0.86 : 1.06);
    q.quad([len * t0, -h0, z0], [len * t1, -h1, z1], [len * t1, h1, z1], [len * t0, h0, z0], k, 0.02);
  }
  return setSway(q.build(), (x) => x * 0.5);
}
export const flagPole = (h = 5) =>
  merge([cyl(0.06, 0.1, h, 5, C.goldLt), ico(0.17, 0, C.gold).translate(0, h + 0.1, 0)]);

/** 초승달 가로등. {std, glow} — 빛은 (0, h, .55) 근처 */
export function moonLantern(h = 3.6) {
  const cres = [];
  for (let i = 0; i <= 10; i++) {
    const a = -1.9 + (i / 10) * 3.8;
    cres.push([Math.cos(a) * 0.62, Math.sin(a) * 0.62]);
  }
  for (let i = 10; i >= 0; i--) {
    const a = -1.75 + (i / 10) * 3.5;
    cres.push([Math.cos(a) * 0.47 - 0.2, Math.sin(a) * 0.5]);
  }
  return {
    std: merge([
      cyl(0.32, 0.45, 0.3, 6, C.stoneLt),
      cyl(0.07, 0.11, h, 6, 0x5a5490),
      extrude(cres, 0.14, C.gold).translate(0, h + 0.35, 0),
      cyl(0.015, 0.015, 0.3, 4, C.gold).translate(-0.02, h + 0.38, 0),
    ]),
    glow: ico(0.24, 0, 0xffd27a).translate(-0.02, h + 0.24, 0),
  };
}
/** 돌 슬라임 기사상 (투구+창) */
export function knightStatue(s = 1) {
  const st = (g, k, o) => paint(g, k, { jitter: 0.06, ...o }),
    parts = [
      bevelBox(1.9, 0.5, 1.9, 0.1, C.stoneDk),
      brickWall(1.5, 0.9, 1.5, { bw: 0.75, bh: 0.45 }).translate(0, 0.5, 0),
      bevelBox(1.8, 0.22, 1.8, 0.07, C.trim).translate(0, 1.4, 0),
    ];
  parts.push(
    st(new THREE.IcosahedronGeometry(0.78, 1).scale(1, 0.86, 1).translate(0, 2.25, 0), 0xa3a9d0, { top: 0xd2d6f0 }),
    st(new THREE.SphereGeometry(0.84, 9, 5, 0, TAU, 0, 1.45).translate(0, 2.32, 0), C.gold, { top: C.goldLt }),
    box(0.95, 0.15, 0.2, 0x343066).translate(0, 2.32, 0.7),
    place(paint(new THREE.IcosahedronGeometry(0.36, 1).scale(0.5, 1.2, 1.3), C.rose, { top: C.roseLt }), {
      y: 3.3,
      z: -0.15,
    }),
  );
  parts.push(
    cyl(0.06, 0.06, 3.4, 5, C.wood).translate(0.98, 1.6, 0.2),
    cone(0.2, 0.6, 4, C.goldLt).translate(0.98, 5, 0.2),
  );
  const m = merge(parts);
  return m.scale(s, s, s);
}
/** 줄무늬 시장 천막 */
export function stall(a = C.rose, b = C.cream) {
  const parts = [];
  for (const x of [-1.5, 1.5])
    for (const z of [-0.9, 0.9]) parts.push(cyl(0.07, 0.09, z > 0 ? 2.5 : 3, 5, C.wood).translate(x, 0, z));
  for (let i = 0; i < 7; i++)
    parts.push(
      place(box(0.5, 0.1, 2.5, i % 2 ? b : a), { x: (i - 3) * 0.5, y: 2.68, rx: 0.22 }),
      cone(0.25, 0.4, 4, i % 2 ? b : a)
        .rotateX(Math.PI)
        .translate((i - 3) * 0.5, 2.42, 1.2),
    );
  parts.push(bevelBox(3.2, 0.95, 0.9, 0.06, C.wood, { jitter: 0.1 }).translate(0, 0, 0.5));
  const R = LP.rng(4);
  for (let i = 0; i < 14; i++)
    parts.push(
      ico(0.17, 0, R.pick([0xff7a6a, 0xffc857, 0x9be07a, 0xff9fc8])).translate(
        -1.35 + (i % 7) * 0.45,
        1.08,
        0.35 + Math.floor(i / 7) * 0.34,
      ),
    );
  return merge(parts);
}
export function barrel(s = 1) {
  return merge([
    cyl(0.42, 0.36, 0.5, 9, C.wood, { jitter: 0.12 }).translate(0, 0.5, 0),
    cyl(0.36, 0.42, 0.5, 9, C.wood, { jitter: 0.12 }).rotateX(Math.PI).translate(0, 0.5, 0),
    cyl(0.44, 0.44, 0.09, 9, C.gold).translate(0, 0.74, 0),
    cyl(0.44, 0.44, 0.09, 9, C.gold).translate(0, 0.2, 0),
  ]).scale(s, s, s);
}
export function weaponRack() {
  const parts = [
    box(2.4, 0.12, 0.3, C.woodDk).translate(0, 0.9, 0),
    box(0.14, 1, 0.5, C.woodDk).translate(-1.1, 0, 0),
    box(0.14, 1, 0.5, C.woodDk).translate(1.1, 0, 0),
  ];
  for (let i = 0; i < 4; i++)
    parts.push(
      place(merge([box(0.17, 1.3, 0.07, 0xe3cfa2), box(0.5, 0.1, 0.12, C.gold).translate(0, 0.3, 0)]), {
        x: -0.75 + i * 0.5,
        y: 0.1,
        rx: -0.22,
        z: 0.22,
      }),
    );
  return merge(parts);
}
/** 분수대 받침(가운데는 간헐천 자리). plain=충돌용(디딤이 될 장식 없음) */
export function fountainBase(r = 3.4, plain = false) {
  const parts = [],
    n = 12;
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * TAU;
    parts.push(
      place(bevelBox(r * 0.54, 0.62, 0.55, 0.09, i % 2 ? C.stoneLt : C.trim, { seed: i }), {
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
        ry: Math.PI / 2 - a,
      }),
    );
    if (!plain && i % 3 === 0)
      parts.push(
        place(ico(0.36, 1, C.gold, { top: C.goldLt }), { x: Math.cos(a) * r, z: Math.sin(a) * r, y: 0.86, sy: 0.85 }),
      );
  }
  parts.push(cyl(1.95, 2.2, 0.6, 10, C.stone, { top: C.stoneLt }));
  return merge(parts);
}

/** 만찬 테이블: 케이크, 젤리, 촛대 */
export function banquetTable(len = 7, seed = 1) {
  const R = LP.rng(seed),
    parts = [
      bevelBox(len, 0.22, 1.9, 0.06, C.cream).translate(0, 1.0, 0),
      box(len * 0.98, 0.5, 1.94, C.cloth).translate(0, 0.62, 0),
    ];
  for (const x of [-1, 1]) parts.push(cyl(0.22, 0.3, 1, 6, C.woodDk).translate(x * len * 0.42, 0, 0));
  for (let i = 0; i < Math.round(len / 0.6); i++)
    parts.push(
      cone(0.3, 0.34, 3, C.gold)
        .rotateX(Math.PI)
        .translate(-len / 2 + 0.3 + i * 0.6, 0.66, 0.98),
      cone(0.3, 0.34, 3, C.gold)
        .rotateX(Math.PI)
        .translate(-len / 2 + 0.3 + i * 0.6, 0.66, -0.98),
    );
  const cake = [
    cyl(0.75, 0.8, 0.45, 10, 0xfff2f4),
    cyl(0.54, 0.56, 0.4, 10, C.roseLt).translate(0, 0.45, 0),
    cyl(0.32, 0.34, 0.34, 9, 0xfff2f4).translate(0, 0.85, 0),
    ico(0.17, 1, 0xff4f6e).translate(0, 1.3, 0),
  ];
  for (let i = 0; i < 8; i++)
    cake.push(ico(0.13, 0, 0xffffff).translate(Math.cos(i * 0.785) * 0.68, 0.47, Math.sin(i * 0.785) * 0.68));
  parts.push(merge(cake).translate(0, 1.22, 0));
  for (const s of [-1, 1]) {
    const x = s * len * 0.27;
    parts.push(
      paint(new THREE.IcosahedronGeometry(0.42, 1).scale(1, 0.8, 1), R.pick([0x8fe08a, 0xffb14f, 0x86c8ff]), {
        top: 0xffffff,
        topMix: 0.4,
      }).translate(x, 1.5, 0.1),
      cyl(0.55, 0.4, 0.08, 9, C.goldLt).translate(x, 1.22, 0.1),
    );
    for (let k = 0; k < 2; k++)
      parts.push(
        merge([cyl(0.04, 0.12, 0.25, 6, C.gold), cyl(0.16, 0.08, 0.26, 7, C.gold).translate(0, 0.24, 0)]).translate(
          s * len * (0.12 + k * 0.27),
          1.22,
          0.55,
        ),
      );
  }
  return merge(parts);
}
export function chair(color = C.cloth) {
  return merge([
    bevelBox(0.95, 0.5, 0.9, 0.06, C.woodDk),
    bevelBox(0.85, 0.2, 0.8, 0.07, color).translate(0, 0.5, 0),
    bevelBox(0.95, 1.5, 0.18, 0.06, C.woodDk).translate(0, 0.5, -0.42),
    bevelBox(0.7, 1, 0.12, 0.04, color).translate(0, 0.85, -0.32),
    ico(0.13, 0, C.gold).translate(-0.4, 2.08, -0.42),
    ico(0.13, 0, C.gold).translate(0.4, 2.08, -0.42),
  ]);
}
/** 먹구름 왕좌 */
export function throne() {
  const parts = [
    bevelBox(4.4, 0.6, 3.6, 0.12, C.roofRose),
    bevelBox(3.4, 0.9, 2.4, 0.12, C.gold).translate(0, 0.6, -0.2),
    bevelBox(3, 0.4, 2, 0.14, 0x8a3f70).translate(0, 1.5, 0),
    bevelBox(3.6, 4.6, 0.6, 0.18, C.gold).translate(0, 1.4, -1.5),
    bevelBox(2.8, 3.6, 0.4, 0.14, 0x8a3f70).translate(0, 1.9, -1.2),
  ];
  for (const s of [-1, 1])
    parts.push(
      bevelBox(0.6, 1.5, 2.2, 0.12, C.gold).translate(s * 1.75, 1.2, -0.1),
      ico(0.45, 1, C.goldLt).translate(s * 1.75, 2.95, 0.9),
    );
  for (let i = 0; i < 5; i++)
    parts.push(
      ico(0.75 - Math.abs(i - 2) * 0.12, 1, 0x7c79b4, { top: 0xb8b4e6 }).translate(
        (i - 2) * 0.72,
        6.2 + (2 - Math.abs(i - 2)) * 0.22,
        -1.5,
      ),
    );
  return merge(parts);
}
/** 떠다니는 촛불. {std, glow} */
export function candle() {
  return {
    std: merge([cyl(0.13, 0.15, 0.75, 6, C.cream), cyl(0.26, 0.16, 0.12, 7, C.gold).translate(0, -0.06, 0)]),
    glow: merge([ico(0.13, 0, 0xffc45a).scale(0.8, 1.7, 0.8).translate(0, 0.98, 0)]),
  };
}
/** 커다란 종 */
export function bell(r = 1.2) {
  return merge([
    paint(
      new THREE.LatheGeometry(
        [
          [0.12, 1.5],
          [0.5, 1.42],
          [0.66, 1],
          [0.74, 0.5],
          [1, 0.1],
          [1.08, 0],
        ].map(([x, y]) => new THREE.Vector2(x * r, (y - 1.5) * r)),
        12,
      ),
      C.gold,
      { top: C.goldLt },
    ),
    ico(0.2 * r, 1, 0x9a6a2a).translate(0, -1.55 * r, 0),
  ]);
}

/** 초승달 등받이 벤치 */
export function bench() {
  const parts = [
    bevelBox(2.4, 0.16, 0.8, 0.05, C.wood).translate(0, 0.5, 0),
    bevelBox(2.4, 0.5, 0.12, 0.04, C.wood).translate(0, 0.85, -0.38),
  ];
  for (const s of [-1, 1])
    parts.push(
      bevelBox(0.2, 0.55, 0.8, 0.05, C.gold).translate(s * 0.95, 0, 0),
      ico(0.12, 0, C.gold).translate(s * 1.1, 1.42, -0.38),
    );
  return merge(parts);
}
/** 반원으로 늘어진 꼬마전구 줄. {std: 줄, glow: 전구} (월드 좌표 a→b) */
export function garland(a, b, sag = 1.6, n = 12) {
  const std = [],
    glow = [],
    P = (t) => [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag,
      a[2] + (b[2] - a[2]) * t,
    ],
    v = (p) => new THREE.Vector3(...p);
  std.push(
    paint(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => v(P(t)))), 12, 0.03, 3),
      0x4a4478,
    ),
  );
  for (let i = 1; i < n; i++) {
    const p = P(i / n);
    glow.push(ico(0.13, 0, [0xffc65a, 0xff9ab8, 0x9fd6ff][i % 3]).translate(p[0], p[1] - 0.16, p[2]));
  }
  return { std: merge(std), glow: merge(glow) };
}
