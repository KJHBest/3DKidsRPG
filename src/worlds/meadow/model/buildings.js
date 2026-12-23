// 집, 풍차, 물레방앗간
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { PAL, TAU, lathe } from './shape.js';
const { paint, place, merge, box, cyl, cone, ico, bevelBox, extrude, roughen, rng } = LP;

// ───────────────── 창/문 같은 건물 부품 ─────────────────
function roundWindow(r = 0.45, frame = PAL.wood) {
  return merge([
    cyl(r, r, 0.12, 8, PAL.window).rotateX(Math.PI / 2),
    paint(new THREE.TorusGeometry(r, 0.09, 4, 8).translate(0, 0, 0.1), frame),
    place(box(r * 2, 0.07, 0.07, frame), { z: 0.13, y: -0.035 }),
    place(box(0.07, r * 2, 0.07, frame), { z: 0.13, y: -r }),
  ]);
}
function archDoor(w = 1.1, h = 1.8, color = PAL.wood, frame = PAL.cream) {
  const arch = (W, H) => {
    const p = [
      [-W / 2, 0],
      [W / 2, 0],
    ];
    for (let i = 0; i <= 6; i++) {
      const a = (i / 6) * Math.PI;
      p.push([(Math.cos(a) * W) / 2, H - W / 2 + (Math.sin(a) * W) / 2]);
    }
    return p;
  };
  return merge([
    extrude(arch(w + 0.36, h + 0.2), 0.16, frame),
    place(extrude(arch(w, h), 0.2, color, { jitter: 0.1 }), { z: 0.04 }),
    ico(0.08, 0, 0xffd34d).translate(w * 0.3, h * 0.45, 0.2),
    place(bevelBox(w + 0.9, 0.16, 0.8, 0.05, PAL.stone), { z: 0.4 }),
  ]);
}
function windowBox(w = 1, flowers = [PAL.coral, 0xffe07a, PAL.pink]) {
  const p = [
    box(w, w * 0.95, 0.1, PAL.window),
    place(box(w + 0.22, 0.12, 0.16, PAL.cream), { y: w * 0.92 }),
    place(box(0.08, w, 0.14, PAL.cream), {}),
    place(box(w, 0.08, 0.14, PAL.cream), { y: w * 0.45 }),
    place(box(w + 0.3, 0.26, 0.36, PAL.wood), { y: -0.26, z: 0.14 }),
  ];
  for (const s of [-1, 1])
    p.push(
      place(box(0.34, w * 1.02, 0.09, PAL.sky, { jitter: 0.08 }), { x: s * (w / 2 + 0.22), z: 0.07, ry: -s * 0.35 }),
    );
  for (let i = 0; i < 5; i++)
    p.push(ico(0.15, 0, i % 2 ? PAL.leaf : flowers[i % 3]).translate((i / 4 - 0.5) * w, 0.08 + (i % 2) * 0.03, 0.2));
  return merge(p);
}

// ───────────────── 집들 ─────────────────
/** 버섯 지붕 집. r=지붕 반지름 */
export function mushroomHouse(o = {}) {
  const { r = 3.2, h = 2.9, cap = PAL.coral, capTop = 0xffa38f, seed = 1, chimney = true } = o,
    R = rng(seed),
    w = r * 0.62;
  const parts = [
    lathe(
      [
        [w * 1.12, 0],
        [w * 1.08, 0.3],
        [w * 0.94, h * 0.5],
        [w * 0.98, h * 0.82],
        [w * 1.1, h],
      ],
      12,
      PAL.plaster,
      { top: 0xfff8e6 },
    ),
    lathe(
      [
        [w * 1.24, 0],
        [w * 1.2, 0.34],
        [w * 1, 0.42],
      ],
      12,
      PAL.stone,
      { jitter: 0.12 },
    ),
  ];
  parts.push(
    lathe(
      [
        [w * 1.02, h - 0.1],
        [r * 0.93, h + 0.1],
        [r, h + 0.36],
        [r * 0.97, h + r * 0.26],
        [r * 0.82, h + r * 0.5],
        [r * 0.55, h + r * 0.7],
        [r * 0.24, h + r * 0.8],
        [0.01, h + r * 0.83],
      ],
      14,
      cap,
      { top: capTop, jitter: 0.06, seed },
    ),
  );
  parts.push(
    lathe(
      [
        [w, h - 0.12],
        [r * 0.95, h + 0.06],
      ],
      14,
      0xffe2c4,
    ),
  );
  const prof = (t) => [r * LP.lerp(0.92, 0.3, t), h + r * LP.lerp(0.38, 0.79, Math.sin(t * 1.57))];
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4 + R(),
      t = (i / 11) * 0.95,
      [pr, py] = prof(t),
      q = r * R.range(0.1, 0.17);
    parts.push(
      place(ico(q, 1, 0xfff6e2), { x: Math.cos(a) * pr, y: py, z: Math.sin(a) * pr, sy: 0.55, sx: 0.9, sz: 0.9 }),
    );
  }
  parts.push(place(archDoor(1.15, 1.85, 0xb87a4e), { z: w * 1.02 }));
  for (const a of [0.95, -0.95, 2.6])
    parts.push(
      place(roundWindow(0.42), { x: Math.sin(a) * w * 0.96, y: h * 0.56, z: Math.cos(a) * w * 0.96, ry: a }),
    );
  if (chimney)
    parts.push(
      place(
        merge([
          cyl(0.28, 0.34, 1.5, 7, PAL.stone, { jitter: 0.12 }),
          place(cyl(0.42, 0.36, 0.2, 7, PAL.coralDeep), { y: 1.45 }),
        ]),
        { x: r * 0.42, y: h + r * 0.52, z: -r * 0.3, rz: -0.12 },
      ),
    );
  return merge(parts);
}
/** 초가집: 층층이 얹은 두툼한 이엉 지붕 */
export function cottage(o = {}) {
  const { w = 5, d = 4.2, h = 2.4, seed = 1, wall = PAL.plaster } = o,
    rh = w * 0.46,
    parts = [
      place(box(w * 1.04, 0.5, d * 1.04, PAL.stone, { jitter: 0.1 }), {}),
      box(w, h, d, wall, { top: 0xfff7e2 }),
    ];
  for (const x of [-1, 1])
    for (const z of [-1, 1]) parts.push(place(box(0.26, h, 0.26, PAL.wood), { x: (x * w) / 2, z: (z * d) / 2 }));
  parts.push(
    place(box(w + 0.1, 0.2, d + 0.12, PAL.wood), { y: h * 0.96 }),
    place(
      extrude(
        [
          [-w / 2, 0],
          [w / 2, 0],
          [0, rh],
        ],
        d - 0.05,
        wall,
      ),
      { y: h },
    ),
  );
  // 이엉: 계단진 옆모습을 길게 뽑는다
  const N = 4,
    over = 0.75,
    prof = [],
    half = (i) => {
      const t = i / N;
      return [(w / 2 + over) * (1 - t), h - 0.42 + (rh + 0.62) * t];
    };
  for (let i = 0; i < N; i++) {
    const [x0, y0] = half(i),
      [x1, y1] = half(i + 1);
    prof.push([x0, y0], [x0 - 0.04, y0 + 0.34], [x1 + 0.13, y1 + 0.14]);
  }
  const top = h + rh + 0.55,
    right = prof,
    left = prof.map(([x, y]) => [-x, y]).reverse(),
    inner = [
      [-(w / 2 + over) + 0.3, h - 0.44],
      [0, h + rh - 0.02],
      [w / 2 + over - 0.3, h - 0.44],
    ];
  parts.push(
    paint(
      roughen(
        new THREE.ExtrudeGeometry(
          new THREE.Shape([...right, [0, top], ...left, ...inner].map(([x, y]) => new THREE.Vector2(x, y))),
          { depth: d + 1.3, bevelEnabled: false, steps: 3 },
        ).translate(0, 0, -(d + 1.3) / 2),
        0.05,
        seed,
      ),
      PAL.straw,
      { top: PAL.strawTop, jitter: 0.1, seed },
    ),
  );
  parts.push(
    place(
      cyl(0.26, 0.26, d + 1.7, 6, 0xd9a54c, { jitter: 0.1 })
        .translate(0, -(d + 1.7) / 2, 0)
        .rotateX(Math.PI / 2),
      { y: top - 0.05 },
    ),
  );
  for (const z of [-0.36, 0, 0.36])
    parts.push(place(paint(new THREE.TorusGeometry(0.29, 0.07, 4, 7), PAL.coralDeep), { y: top - 0.05, z: z * d }));
  parts.push(
    place(archDoor(1.1, 1.75, o.door ?? 0x6fb6cf), { x: -w * 0.16, z: d / 2 + 0.02 }),
    place(windowBox(0.85), { x: w * 0.27, y: 0.95, z: d / 2 + 0.04 }),
    place(windowBox(0.9), { x: w / 2 + 0.04, y: 0.95, ry: Math.PI / 2 }),
    place(windowBox(0.9), { x: -w / 2 - 0.04, y: 0.95, ry: -Math.PI / 2 }),
    place(roundWindow(0.32), { y: h + rh * 0.36, z: d / 2 + 0.02 }),
  );
  parts.push(
    place(
      merge([box(0.7, 2.2, 0.7, PAL.stone, { jitter: 0.14 }), place(box(0.9, 0.2, 0.9, PAL.stoneDark), { y: 2.15 })]),
      { x: w * 0.27, y: h + rh * 0.35, z: -d * 0.22 },
    ),
  );
  return merge(parts);
}
/** 풍차 몸통 (날개는 millBlades로 따로 돌린다. 축 높이 = 8.1, z=2) */
export function windmill() {
  const parts = [
    cyl(2.75, 3, 0.7, 10, PAL.stone, { jitter: 0.12 }),
    place(cyl(1.75, 2.6, 7.2, 10, PAL.plaster, { top: 0xfffaee, jitter: 0.04 }), { y: 0.6 }),
    place(cyl(2.25, 2.05, 0.35, 10, PAL.wood), { y: 7.6 }),
    place(cyl(2.12, 2.12, 0.2, 10, PAL.coral), { y: 3.6 }),
  ];
  parts.push(
    place(cone(2.5, 2.9, 10, PAL.coral, { top: 0xffa58f, jitter: 0.07 }), { y: 7.9 }),
    ico(0.28, 0, 0xffd34d).translate(0, 10.95, 0),
    place(
      cyl(0.3, 0.3, 2, 7, PAL.woodDark)
        .translate(0, 0, 0)
        .rotateX(Math.PI / 2),
      { y: 8.1, z: 0.1 },
    ),
  );
  parts.push(
    place(archDoor(1.3, 2.1, PAL.wood), { y: 0.55, z: 2.42, rx: -0.1 }),
    place(roundWindow(0.5), { y: 5.6, z: 1.92, rx: -0.12 }),
    place(roundWindow(0.42), { x: 2.2, y: 3.0, ry: Math.PI / 2 }),
  );
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    parts.push(place(box(0.1, 0.8, 0.1, PAL.cream), { x: Math.cos(a) * 2.2, y: 7.9, z: Math.sin(a) * 2.2 }));
  }
  return merge(parts);
}
export function millBlades(len = 5.4) {
  const parts = [
    cyl(0.42, 0.42, 0.5, 8, PAL.woodDark)
      .translate(0, -0.25, 0)
      .rotateX(Math.PI / 2),
    ico(0.3, 0, PAL.coral).translate(0, 0, 0.35),
  ];
  for (let i = 0; i < 4; i++) {
    const b = [place(box(0.17, len, 0.14, PAL.wood), {})];
    for (let k = 0; k < 7; k++)
      b.push(place(box(1.15, 0.08, 0.08, PAL.woodLight), { x: 0.5, y: 1.1 + (k * (len - 1.2)) / 6 }));
    b.push(
      place(box(0.08, len - 1.1, 0.08, PAL.woodLight), { x: 1.05, y: 1.05 }),
      place(box(0.95, (len - 1.2) * 0.98, 0.04, i % 2 ? PAL.cream : PAL.pink, { jitter: 0.08 }), {
        x: 0.56,
        y: 1.12,
        z: -0.03,
      }),
    );
    parts.push(place(merge(b), { rz: (i * Math.PI) / 2 }));
  }
  return merge(parts);
}

/** 물레방앗간 몸통 + 물레 */
export function waterMill() {
  const a = cottage({ w: 4.6, d: 4, h: 3, seed: 8, wall: 0xf6dcc0, door: 0xe9836f });
  return merge([a, place(cyl(0.22, 0.22, 2, 7, PAL.woodDark).rotateZ(Math.PI / 2), { x: -2.2, y: 1.5 })]);
}
export function millWheel(r = 2.1, w = 1) {
  const parts = [
    cyl(0.4, 0.4, w + 0.3, 8, PAL.woodDark)
      .translate(0, -(w + 0.3) / 2, 0)
      .rotateZ(Math.PI / 2),
  ];
  for (const s of [-1, 1])
    parts.push(
      paint(
        new THREE.TorusGeometry(r * 0.86, 0.12, 4, 14).rotateY(Math.PI / 2).translate((s * w) / 2, 0, 0),
        PAL.wood,
      ),
    );
  for (let i = 0; i < 10; i++)
    parts.push(
      place(
        merge([
          place(box(w + 0.1, 0.1, 0.62, i % 2 ? PAL.woodLight : PAL.wood, { jitter: 0.1 }), { y: r * 0.94 }),
          ...[-1, 1].map((s) => place(box(0.1, r * 0.9, 0.1, PAL.wood), { x: (s * w) / 2 })),
        ]),
        { rx: (i / 10) * TAU },
      ),
    );
  return merge(parts);
}
