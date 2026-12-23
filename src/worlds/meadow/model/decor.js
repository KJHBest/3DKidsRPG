// 마을과 농장 소품
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { PAL, TAU, lathe, tube } from './shape.js';
const { paint, place, merge, box, cyl, cone, ico, bevelBox, roughen, rng } = LP;

// ───────────────── 마을 소품 ─────────────────
export function well() {
  const parts = [],
    n = 10;
  for (let k = 0; k < 2; k++)
    for (let i = 0; i < n; i++) {
      const a = ((i + k * 0.5) / n) * TAU;
      parts.push(
        place(bevelBox(0.8, 0.52, 0.42, 0.07, i % 3 ? PAL.stone : PAL.stoneDark, { jitter: 0.1, seed: i + k * 9 }), {
          x: Math.cos(a) * 1.2,
          y: k * 0.5,
          z: Math.sin(a) * 1.2,
          ry: -a + Math.PI / 2,
        }),
      );
    }
  parts.push(
    place(cyl(1.05, 1.05, 0.1, 10, 0x58bfe0), { y: 0.5 }),
    place(paint(new THREE.TorusGeometry(1.24, 0.13, 4, 10).rotateX(Math.PI / 2), PAL.cream), { y: 1.05 }),
  );
  for (const s of [-1, 1]) parts.push(place(box(0.2, 2.9, 0.2, PAL.wood), { x: s * 1.25 }));
  parts.push(
    place(
      cyl(0.12, 0.12, 2.9, 6, PAL.woodDark)
        .translate(0, -1.45, 0)
        .rotateZ(Math.PI / 2),
      { y: 2.35 },
    ),
  );
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++)
      parts.push(
        place(box(3.4 - i * 0.12, 0.13, 0.85, i % 2 ? PAL.coral : PAL.coralDeep, { jitter: 0.08 }), {
          y: 2.78 + i * 0.36,
          z: s * (1.12 - i * 0.46),
          rx: s * 0.66,
        }),
      );
  parts.push(place(box(3.5, 0.2, 0.3, PAL.cream), { y: 3.82 }));
  return merge(parts);
}
export const bucket = () =>
  merge([
    place(cyl(0.02, 0.02, 1, 4, PAL.cream), { y: -1 }),
    place(cyl(0.3, 0.22, 0.42, 8, PAL.woodLight, { jitter: 0.1 }), { y: -1.5 }),
    place(cyl(0.31, 0.29, 0.07, 8, 0x8d93a6), { y: -1.2 }),
  ]);
/** 빨랫줄. 천은 aSway가 달린 foliage 지오메트리로 따로 돌려준다 */
export function laundry(len = 6) {
  const posts = [];
  for (const s of [-1, 1])
    posts.push(
      place(
        merge([
          cyl(0.09, 0.13, 2.7, 6, PAL.wood),
          place(box(1, 0.12, 0.12, PAL.wood), { y: 2.45 }),
          ico(0.15, 0, PAL.coral).translate(0, 2.78, 0),
        ]),
        { x: (s * len) / 2, ry: Math.PI / 2 },
      ),
    );
  posts.push(
    tube(
      [
        [-len / 2, 2.5, 0],
        [0, 2.28, 0],
        [len / 2, 2.5, 0],
      ],
      0.025,
      8,
      4,
      PAL.cream,
    ),
  );
  const cloth = [],
    cols = [PAL.coral, 0xffffff, PAL.sky, 0xffe28a, PAL.pink],
    shapes = [
      [1, 1.25],
      [0.8, 0.8],
      [1.15, 1.4],
      [0.6, 0.6],
      [0.95, 1.1],
    ];
  let x = -len / 2 + 0.5;
  shapes.forEach(([w, h], i) => {
    const g = paint(new THREE.PlaneGeometry(w, h, 2, 3).translate(x + w / 2, 2.4 - h / 2 - 0.05, 0), cols[i], {
        jitter: 0.03,
      }),
      p = g.attributes.position,
      a = new Float32Array(p.count);
    for (let k = 0; k < p.count; k++) a[k] = (2.4 - p.getY(k)) * 0.75;
    g.setAttribute('aSway', new THREE.BufferAttribute(a, 1));
    cloth.push(g);
    x += w + 0.16;
  });
  return { posts: merge(posts), cloth: merge(cloth) };
}
export function hayBale() {
  const g = [cyl(0.9, 0.9, 1.35, 10, PAL.straw, { jitter: 0.12 })];
  for (const y of [0.3, 0.95]) g.push(place(cyl(0.93, 0.93, 0.12, 10, PAL.coral), { y }));
  for (const y of [-0.01, 1.32]) g.push(place(cyl(0.6, 0.6, 0.05, 10, PAL.strawTop), { y }));
  return merge(g)
    .translate(0, -0.67, 0)
    .rotateZ(Math.PI / 2)
    .translate(0, 0.86, 0);
}
export const hayBox = (w = 2, h = 1.3, d = 1.6) =>
  merge([
    paint(roughen(new THREE.BoxGeometry(w, h, d, 3, 2, 2), 0.05, 4).translate(0, h / 2, 0), PAL.straw, {
      top: PAL.strawTop,
      jitter: 0.12,
    }),
    place(box(0.12, h + 0.06, d + 0.08, PAL.coral), { x: -w * 0.27 }),
    place(box(0.12, h + 0.06, d + 0.08, PAL.coral), { x: w * 0.27 }),
  ]);
export function pumpkin(seed = 1, color = 0xff9a52) {
  const p = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU;
    p.push(
      place(ico(0.47, 0, color, { jitter: 0.06, seed: seed + i }), {
        x: Math.cos(a) * 0.3,
        y: 0.42,
        z: Math.sin(a) * 0.3,
        sy: 1.05,
        ry: -a,
        sz: 0.72,
      }),
    );
  }
  p.push(place(cyl(0.06, 0.1, 0.34, 5, 0x6a9a48), { y: 0.8, rz: 0.25 }));
  for (const a of [0.6, 2.9])
    p.push(place(ico(0.36, 0, PAL.leaf), { x: Math.cos(a) * 0.75, y: 0.14, z: Math.sin(a) * 0.75, sy: 0.25 }));
  return merge(p);
}
/** 슬라임을 닮은 허수아비 */
export function scarecrow() {
  const p = [
    cyl(0.09, 0.12, 2.2, 6, PAL.wood),
    place(
      cyl(0.07, 0.07, 2.4, 6, PAL.wood)
        .translate(0, -1.2, 0)
        .rotateZ(Math.PI / 2),
      { y: 1.55 },
    ),
    place(cone(0.72, 1.1, 8, PAL.sky, { jitter: 0.08 }), { y: 0.75 }),
    place(ico(0.62, 1, PAL.strawTop, { jitter: 0.05 }), { y: 2.25, sy: 0.85 }),
    place(cyl(0.95, 1, 0.09, 10, PAL.straw, { jitter: 0.1 }), { y: 2.56 }),
    place(cyl(0.38, 0.56, 0.5, 9, PAL.straw, { jitter: 0.1 }), { y: 2.62 }),
    place(cyl(0.57, 0.59, 0.14, 9, PAL.coral), { y: 2.63 }),
  ];
  for (const s of [-1, 1])
    p.push(
      ico(0.08, 0, 0x33253f).translate(s * 0.22, 2.28, 0.56),
      place(ico(0.1, 0, PAL.coral), { x: s * 0.36, y: 2.12, z: 0.5, sy: 0.6 }),
      place(cone(0.17, 0.42, 5, PAL.straw), { x: s * 1.15, y: 1.55, rz: -s * 1.57 }),
      place(box(0.5, 0.42, 0.34, PAL.coral), { x: s * 0.62, y: 1.36 }),
    );
  p.push(
    place(ico(0.17, 0, 0x54405a), { x: 0.95, y: 1.78 }),
    place(cone(0.07, 0.16, 4, 0xffb14d).rotateX(Math.PI / 2), { x: 0.95, y: 1.93, z: 0.2 }),
    ico(0.12, 0, 0x54405a).translate(0.95, 1.94, 0.08),
  );
  return merge(p);
}
/** 꽃수레 */
export function flowerCart(seed = 2) {
  const R = rng(seed),
    parts = [place(box(2.6, 0.14, 1.5, PAL.wood, { jitter: 0.1 }), { y: 0.75 })];
  for (const z of [-0.72, 0.72])
    parts.push(place(box(2.7, 0.5, 0.1, PAL.woodLight, { jitter: 0.1 }), { y: 0.82, z }));
  for (const x of [-1.3, 1.3]) parts.push(place(box(0.1, 0.5, 1.5, PAL.woodLight), { x, y: 0.82 }));
  for (const z of [-0.88, 0.88]) {
    parts.push(place(paint(new THREE.TorusGeometry(0.62, 0.09, 5, 12), PAL.coral), { x: -0.35, y: 0.64, z }));
    for (let i = 0; i < 4; i++)
      parts.push(
        place(box(0.08, 1.2, 0.08, PAL.cream).translate(0, -0.6, 0), { x: -0.35, y: 0.64, z, rz: (i * Math.PI) / 4 }),
      );
  }
  for (const z of [-0.45, 0.45]) parts.push(place(box(1.7, 0.1, 0.1, PAL.wood), { x: 2, y: 0.55, z, rz: -0.12 }));
  const cs = [PAL.coral, 0xffd86b, PAL.pink, 0xffffff, 0xb9a2f2];
  for (let i = 0; i < 22; i++) {
    const x = R.range(-1.1, 1.1),
      z = R.range(-0.55, 0.55);
    parts.push(ico(0.2, 0, i % 3 ? cs[i % 5] : PAL.leaf).translate(x, 1.22 + R() * 0.32 - Math.abs(z) * 0.2, z));
  }
  return merge(parts);
}
/** 울타리: 월드 좌표 점들을 잇는다. hAt(x,z)=바닥 */
export function fence(pts, hAt, o = {}) {
  const parts = [],
    step = o.step ?? 2.1,
    col = o.color ?? PAL.cream;
  let prev = null;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i],
      [bx, bz] = pts[i + 1],
      n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / step));
    for (let k = i ? 1 : 0; k <= n; k++) {
      const x = LP.lerp(ax, bx, k / n),
        z = LP.lerp(az, bz, k / n),
        y = hAt(x, z);
      if (y == null) {
        prev = null;
        continue;
      }
      parts.push(
        place(
          merge([cyl(0.1, 0.13, 1.35, 6, col, { seed: k }), cone(0.15, 0.2, 6, PAL.coral).translate(0, 1.35, 0)]),
          { x, y: y - 0.2, z },
        ),
      );
      if (prev) {
        const L = Math.hypot(x - prev[0], z - prev[2]),
          a = Math.atan2(x - prev[0], z - prev[2]),
          pit = Math.atan2(prev[1] - y, L);
        for (const h of [0.42, 0.86])
          parts.push(
            place(box(0.08, 0.15, L, col, { jitter: 0.07, seed: k }), {
              x: (x + prev[0]) / 2,
              y: (y + prev[1]) / 2 + h - 0.1,
              z: (z + prev[2]) / 2,
              ry: a,
              rx: pit,
            }),
          );
      }
      prev = [x, y, z];
    }
  }
  return merge(parts);
}
/** 방울꽃 가로등: {post, bell(glow)} */
export function bellLamp(h = 3.4, color = PAL.coral) {
  const post = [
    tube(
      [
        [0, 0, 0],
        [0.05, h * 0.5, 0],
        [0.25, h * 0.92, 0],
        [0.8, h, 0],
        [1.1, h * 0.86, 0],
      ],
      0.08,
      10,
      5,
      0x6aa84f,
      { top: 0x9fd86a },
    ),
    place(ico(0.5, 0, PAL.leaf), { x: 0.25, y: h * 0.35, sy: 0.14, sz: 0.5, rz: 0.5 }),
    place(ico(0.42, 0, PAL.leaf), { x: -0.2, y: h * 0.52, sy: 0.14, sz: 0.5, rz: -0.6 }),
  ];
  post.push(
    lathe(
      [
        [0.02, 0],
        [0.24, -0.08],
        [0.32, -0.36],
        [0.5, -0.62],
      ],
      7,
      color,
      { top: 0xffb7a5 },
    ).translate(1.1, h * 0.87, 0),
    cyl(0.7, 0.8, 0.14, 8, PAL.stone),
  );
  return { post: merge(post), bell: ico(0.19, 1, 0xffe9a0).translate(1.1, h * 0.87 - 0.45, 0) };
}
/** 가로로 누운 속 빈 통나무 (축 X) */
export function hollowLog(len = 5, r = 0.75) {
  const parts = [
    paint(
      roughen(new THREE.CylinderGeometry(r, r * 1.08, len, 10, 3, true), 0.05, 3).rotateZ(Math.PI / 2),
      PAL.wood,
      { jitter: 0.12 },
    ),
    paint(
      new THREE.CylinderGeometry(r * 0.78, r * 0.78, len, 10, 1, true).rotateZ(Math.PI / 2).scale(1, 1, -1),
      0x5f3f33,
    ),
  ];
  for (const s of [-1, 1])
    parts.push(
      paint(
        new THREE.RingGeometry(r * 0.76, r * 1.05, 10).rotateY((s * Math.PI) / 2).translate((s * len) / 2, 0, 0),
        PAL.woodLight,
      ),
    );
  for (let i = 0; i < 4; i++)
    parts.push(
      place(ico(0.55, 0, 0x7ccf57, { top: 0xc5ec7c }), {
        x: (i / 3 - 0.5) * len * 0.8,
        y: r * 0.9,
        z: ((i % 2) - 0.5) * 0.3,
        sy: 0.3,
      }),
    );
  parts.push(place(LP.mushroom({ h: 0.4, r: 0.28, cap: PAL.coral }), { x: len * 0.3, y: r * 0.95 }));
  return merge(parts).translate(0, r * 0.94, 0);
}
/** 아치 나무다리. 길이 방향 Z. 반환 {geo, deck(충돌체)} */
export function bridge(len = 14, w = 3.4, rise = 1.3) {
  const parts = [],
    deck = [],
    n = 18,
    at = (t) => Math.sin(t * Math.PI) * rise;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n,
      z = (t - 0.5) * len,
      a = -Math.atan((Math.cos(t * Math.PI) * Math.PI * rise) / len);
    parts.push(
      place(
        box(w * (i % 3 ? 1 : 1.06), 0.18, (len / n) * 0.93, i % 2 ? PAL.woodLight : 0xc48d5a, {
          jitter: 0.08,
          seed: i,
        }),
        { y: at(t) - 0.18, z, rx: a },
      ),
    );
    deck.push(place(box(w, 0.3, (len / n) * 1.25, 0xffffff), { y: at(t) - 0.3, z, rx: a }));
  }
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.05);
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      parts.push(
        place(merge([box(0.2, 1.25, 0.2, PAL.wood), ico(0.17, 0, PAL.coral).translate(0, 1.32, 0)]), {
          x,
          y: at(t) - 0.2,
          z: (t - 0.5) * len,
        }),
      );
    }
    const c = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      c.push([x, at(t) + 0.95 - Math.abs(Math.sin(t * 6 * Math.PI)) * 0.14, (t - 0.5) * len]);
    }
    parts.push(tube(c, 0.05, 24, 4, PAL.cream));
    parts.push(
      tube(
        [0, 0.25, 0.5, 0.75, 1].map((t) => [x, at(t) - 0.35, (t - 0.5) * len]),
        0.16,
        10,
        5,
        PAL.wood,
      ),
    );
  }
  return { geo: merge(parts), deck: merge(deck) };
}
