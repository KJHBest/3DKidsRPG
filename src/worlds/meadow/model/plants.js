// 나무, 꽃, 버섯, 물풀
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { PAL, TAU, lathe, tube, taper, puff } from './shape.js';
const { paint, place, merge, cyl, cone, ico, roughen, rng } = LP;

// ───────────────── 식물/자연 ─────────────────
/** 막대사탕처럼 동그란 나무(비탈용 저폴리). kind: 0 연두, 1 진초록, 2 분홍 꽃나무, 3 키다리 */
export function puffTree(kind = 0, seed = 1) {
  const C = [
      [0x6cc653, 0xc7f07a],
      [0x4faa5e, 0x9bdc72],
      [0xf58fa0, 0xffd6d2],
      [0x7ccb4e, 0xe2f58a],
    ][kind],
    R = rng(seed);
  if (kind === 3)
    return merge([
      cyl(0.18, 0.3, 2, 5, 0x93664a),
      puff(1.25, 0, 3.4, 0, ...C, seed, { flat: 1.7 }),
      puff(0.95, 0.15, 5.6, 0, C[0], C[1], seed + 1, { flat: 1.6, detail: 0 }),
    ]);
  const h = R.range(2, 2.8);
  return merge([
    place(cyl(0.2, 0.36, h + 0.4, 5, 0x93664a), { rz: R.range(-0.08, 0.08) }),
    puff(1.75, 0, h + 1.1, 0, ...C, seed),
    puff(1.15, R.range(0.9, 1.3), h + 0.5, 0.4, ...C, seed + 1, { detail: 0 }),
    puff(1.15, -1, h + 1.8, -0.3, ...C, seed + 2, { detail: 0 }),
  ]);
}
/** 먼 비탈을 채우는 가벼운 나무(면 70개쯤) */
export function farTree(kind = 0, seed = 1) {
  const C = [
    [0x6cc653, 0xc7f07a],
    [0x4faa5e, 0x9bdc72],
    [0xf58fa0, 0xffd6d2],
    [0x7ccb4e, 0xe2f58a],
  ][kind];
  const R = rng(seed);
  const h = R.range(1.9, 2.6);
  const tall = kind === 3 ? 1.5 : 1;
  const ball = (r, x, y, z, k) =>
    paint(
      roughen(new THREE.IcosahedronGeometry(r, 0), r * 0.12, seed + k)
        .scale(1, 0.86 * tall, 1)
        .translate(x, y, z),
      C[0],
      { top: C[1], topMix: 0.9, jitter: 0.07, seed: seed + k },
    );
  return merge([
    cyl(0.22, 0.36, h, 4, 0x93664a),
    ball(1.95, 0, h + 1.1, 0, 0),
    ball(1.25, 1.15, h + 0.5, 0.4, 1),
    ball(1.2, -1, h + 1.7, -0.3, 2),
  ]);
}
/** 숲의 거목: 줄기 r, 높은 곳에 잎 지붕 */
export function elderTree(o = {}) {
  const { r = 1.7, h = 15, seed = 1, leaf = 0x4fae66, top = 0xb4e97c } = o,
    R = rng(seed),
    parts = [
      paint(
        roughen(new THREE.CylinderGeometry(r * 0.62, r, h, 9, 5), r * 0.08, seed).translate(0, h / 2, 0),
        0x8c614f,
        { top: 0xb98463, jitter: 0.1 },
      ),
    ];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + R() * 0.6,
      l = r * R.range(1.8, 2.7);
    parts.push(
      taper(
        [
          [Math.cos(a) * r * 0.5, r * 1.3, Math.sin(a) * r * 0.5],
          [Math.cos(a) * r * 1.15, r * 0.6, Math.sin(a) * r * 1.15],
          [Math.cos(a + 0.2) * l, -0.25, Math.sin(a + 0.2) * l],
        ],
        r * 0.36,
        0.1,
        5,
        5,
        0x8c614f,
        { seed: i },
      ),
    );
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + R(),
      k = i ? 1 : 0;
    parts.push(
      puff(
        r * R.range(1.7, 2.4),
        Math.cos(a) * r * 2.1 * k,
        h + R.range(-1.2, 1.8),
        Math.sin(a) * r * 2.1 * k,
        leaf,
        top,
        seed + i,
      ),
    );
  }
  for (let i = 0; i < 4; i++) {
    const a = R() * TAU;
    parts.push(
      place(
        lathe(
          [
            [0.02, 0],
            [0.62, 0.02],
            [0.5, 0.2],
            [0.02, 0.28],
          ],
          7,
          [PAL.coral, 0xffc46b][i % 2],
        ),
        { x: Math.cos(a) * r * 0.92, y: 1.6 + i * 1.1, z: Math.sin(a) * r * 0.92 },
      ),
    );
  }
  return merge(parts);
}
/** 거대한 데이지/튤립: 전경 프레이밍용 */
export function giantFlower(o = {}) {
  const { h = 4, r = 1.3, color = PAL.petal, center = 0xffcf4d, tilt = 0.5, n = 10 } = o,
    parts = [
      tube(
        [
          [0, 0, 0],
          [0.12, h * 0.45, 0],
          [0, h, 0],
        ],
        0.1,
        5,
        4,
        0x5fae4f,
        { top: 0x9ad766 },
      ),
    ],
    head = [];
  for (let i = 0; i < n; i++)
    head.push(
      place(
        paint(new THREE.IcosahedronGeometry(r * 0.42, 0).scale(1.15, 0.16, 0.5).translate(r * 0.7, 0, 0), color, {
          seed: i,
        }),
        { ry: (i / n) * TAU, rz: 0 },
      ),
    );
  head.push(place(ico(r * 0.4, 0, center), { sy: 0.5 }));
  parts.push(petalLight(place(merge(head), { y: h, rx: tilt, x: 0 }), 0.5));
  for (const [y, a, s] of [
    [h * 0.22, 0.4, 1],
    [h * 0.42, 3.4, 0.8],
  ])
    parts.push(
      place(
        paint(new THREE.IcosahedronGeometry(1, 0).scale(0.95, 0.09, 0.34).translate(0.9, 0, 0), PAL.leaf, {
          top: PAL.leafTop,
        }),
        { y, ry: a, rz: 0.5, s: s * Math.min(0.95, h * 0.26) },
      ),
    );
  return merge(parts);
}
/**
 * 꽃잎이 해를 등져도 제 색을 내게 한다: 얇은 꽃잎은 빛이 비쳐서 그늘진 쪽도 밝다.
 * 법선을 하늘 쪽으로 눕혀 그 느낌을 흉내 낸다. k: 0 그대로 ~ 1 늘 하늘을 본다
 */
export function petalLight(g, k = 0.75) {
  const n = g.attributes.normal;
  const v = new THREE.Vector3();
  for (let i = 0; i < n.count; i++) {
    v.fromBufferAttribute(n, i).multiplyScalar(1 - k);
    v.y += k;
    v.normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}
/** 통통한 튤립: 꽃잎 셋이 위로 벌어지고 안쪽은 밝다 */
export function tulip(color = PAL.coral) {
  const pos = [];
  const N = 5;
  const p = (i, r, y) => {
    const a = (i / N) * TAU;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  };
  const tip = (i) => p(i, i % 5 % 2 ? 0.15 : 0.23, i % 5 % 2 ? 0.86 : 1.02);
  for (let i = 0; i < N; i++) {
    const a = [0, 0.5, 0];
    const [c, d] = [p(i, 0.22, 0.7), p(i + 1, 0.22, 0.7)];
    const [e, f] = [tip(i), tip(i + 1)];
    pos.push(...a, ...c, ...d, ...c, ...e, ...d, ...d, ...e, ...f);
  }
  const cup = new THREE.BufferGeometry();
  cup.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const light = new THREE.Color(color).lerp(new THREE.Color(0xffe9a0), 0.3);
  const heart = new THREE.CircleGeometry(0.19, 4).rotateX(-Math.PI / 2).translate(0, 0.84, 0);
  return merge([
    paint(new THREE.ConeGeometry(0.05, 0.62, 3, 1, true).translate(0, 0.31, 0), 0x5fae4f),
    petalLight(paint(cup, color, { top: light, topMix: 0.5, jitter: 0.12 }), 0.55),
    paint(heart, light),
    petalLight(place(paint(new THREE.CircleGeometry(0.3, 3).scale(1, 0.34, 1).translate(0.3, 0, 0), 0x7cc95f), { x: 0.02, y: 0.06, rz: 0.75 }), 0.5),
  ]);
}
/** 키 작은 풀꽃 무더기 */
export function daisyPatch(color = 0xffffff, seed = 1) {
  const R = rng(seed);
  const parts = [];
  for (let i = 0; i < 4; i++) {
    const at = { x: R.range(-0.45, 0.45), z: R.range(-0.45, 0.45) };
    const h = R.range(0.2, 0.4);
    const rx = R.range(-0.3, 0.3);
    parts.push(
      place(paint(new THREE.ConeGeometry(0.035, h, 3, 1, true).translate(0, h / 2, 0), 0x6cbf52), at),
      petalLight(
        place(paint(new THREE.ConeGeometry(0.2, 0.07, 6, 1, true), color, { jitter: 0.1, seed: i }), {
          ...at,
          y: h,
          rx,
        }),
      ),
      place(paint(new THREE.ConeGeometry(0.075, 0.08, 4, 1, true), 0xffcf4d), { ...at, y: h + 0.05, rx }),
    );
  }
  return merge(parts);
}
/** 절벽 턱에서 늘어진 담쟁이 (정면 +Z) */
export function ivy(w = 3, h = 3, seed = 1, flower = PAL.pink) {
  const R = rng(seed),
    p = [],
    n = Math.round(w * 2.6),
    leaf = (x, y, z, r, i) =>
      p.push(
        place(paint(new THREE.OctahedronGeometry(r, 0), i % 3 ? 0x6cbf55 : 0x93da62, { jitter: 0.14, seed: i }), {
          x,
          y,
          z,
          sz: 0.45,
          sx: 1.15,
          rz: R.range(-0.5, 0.5),
          rx: -0.35,
        }),
      );
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1) - 0.5,
      x = u * w + R.range(-0.1, 0.1),
      l = h * (0.45 + 0.55 * Math.cos(u * 2.6)) * R.range(0.55, 1.05);
    for (let k = 0; k * 0.3 < l; k++)
      leaf(
        x + Math.sin(k * 0.9 + i) * 0.12,
        0.2 - k * 0.3,
        0.12 + R() * 0.14,
        0.36 * (1 - ((k * 0.3) / l) * 0.55),
        i * 9 + k,
      );
    if (R() < 0.5) p.push(place(ico(0.15, 0, flower), { x, y: -l * R.range(0.1, 0.85), z: 0.36, sz: 0.6 }));
  }
  return merge(p);
}
export function fern(seed = 1, color = 0x56b45f) {
  const p = [],
    n = 7;
  for (let i = 0; i < n; i++) {
    const v = [],
      L = 1.5,
      at = (t) => [t * L, Math.sin(t * 2.3) * 0.85, 0.24 * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.15))];
    for (let k = 0; k < 4; k++) {
      const a = at(k / 4),
        b = at((k + 1) / 4);
      for (const s of [1, -1]) {
        const A = [a[0], a[1], 0],
          B = [b[0], b[1], 0],
          C = [a[0], a[1] - 0.08, s * a[2]],
          D = [b[0], b[1] - 0.08, s * b[2]];
        v.push(...(s > 0 ? [A, C, B, B, C, D] : [A, B, C, B, D, C]).flat());
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    p.push(place(paint(g, color, { top: 0xb5ea7a, jitter: 0.1, seed: i }), { ry: (i / n) * TAU + seed }));
  }
  return merge(p);
}
/** 스스로 빛나는 꼬마 버섯 무리: {stem(std), cap(glow)} */
export function glowShrooms(color = 0x8ff0d0, seed = 1) {
  const R = rng(seed),
    a = [],
    b = [];
  for (let i = 0; i < 5; i++) {
    const x = R.range(-0.6, 0.6),
      z = R.range(-0.5, 0.5),
      h = R.range(0.3, 0.85),
      r = h * 0.38;
    a.push(place(cyl(0.05, 0.08, h, 5, 0xe8f6e4), { x, z }));
    b.push(
      lathe(
        [
          [r, 0],
          [r * 0.85, r * 0.45],
          [0.01, r * 0.8],
        ],
        7,
        color,
        { top: 0xf2fff2 },
      ).translate(x, h - 0.03, z),
    );
  }
  return { stem: merge(a), cap: merge(b) };
}
export function lilyPad(r = 1.4, flower = true, seed = 1) {
  const s = new THREE.Shape();
  for (let i = 0; i <= 12; i++) {
    const a = 0.22 + (i / 12) * (TAU - 0.44);
    s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.lineTo(r * 0.15, 0);
  const p = [
    paint(new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false }).rotateX(-Math.PI / 2), 0x5cbf6a, {
      up: 0x86d977,
      jitter: 0.06,
    }),
  ];
  if (flower)
    for (let k = 0; k < 2; k++)
      for (let i = 0; i < 7; i++)
        p.push(
          place(
            paint(
              new THREE.IcosahedronGeometry(0.42 - k * 0.1, 0).scale(1, 0.24, 0.5).translate(0.34, 0, 0),
              k ? 0xffe3e6 : PAL.pink,
            ),
            { x: -r * 0.2, y: 0.2 + k * 0.12, ry: (i / 7) * TAU + k * 0.4, rz: 0.35 + k * 0.4 },
          ),
        );
  if (flower) p.push(ico(0.15, 0, 0xffd34d).translate(-r * 0.2, 0.42, 0));
  return place(merge(p), { ry: seed * 1.7 });
}
export function cattail(seed = 1) {
  const R = rng(seed),
    p = [];
  for (let i = 0; i < 6; i++) {
    const x = R.range(-0.5, 0.5),
      z = R.range(-0.4, 0.4),
      h = R.range(1.2, 2.2),
      t = R.range(-0.12, 0.12);
    p.push(
      place(
        merge([
          cyl(0.025, 0.035, h, 4, 0x6fae52),
          place(cyl(0.09, 0.09, 0.42, 6, 0x9a6040), { y: h - 0.35 }),
          place(cone(0.07, h * 0.8, 3, 0x86c95c), { x: 0.14, rz: -0.15 }),
        ]),
        { x, z, rz: t },
      ),
    );
  }
  return merge(p);
}
/** 납작하고 넓은 버섯 선반(발판) */
export function shelfMushroom(r = 2.4, h = 4, cap = 0xffb765, seed = 1) {
  const p = [
    lathe(
      [
        [r * 0.34, -0.4],
        [r * 0.24, h * 0.4],
        [r * 0.3, h - 0.3],
      ],
      8,
      PAL.cream,
    ),
    lathe(
      [
        [r * 0.27, h - 0.5],
        [r * 0.93, h - 0.72],
      ],
      12,
      0xffe6cc,
    ),
    lathe(
      [
        [r * 0.93, h - 0.72],
        [r, h - 0.5],
        [r * 0.94, h - 0.22],
        [r * 0.72, h - 0.04],
        [0.01, h + 0.04],
      ],
      12,
      cap,
      { top: new THREE.Color(cap).lerp(new THREE.Color(0xfff0d0), 0.35), jitter: 0.06 },
    ),
  ];
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + seed;
    p.push(
      place(ico(r * 0.12, 0, 0xfff4e0), {
        x: Math.cos(a) * r * 0.62,
        y: h - 0.03,
        z: Math.sin(a) * r * 0.62,
        sy: 0.28,
      }),
    );
  }
  return merge(p);
}
