// 소품 모양. 모두 바닥 y=0, 앞은 +Z. LP 도구로 칠한 지오메트리를 돌려준다.
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';

const { place: P, merge, cyl, cone, ico, box, bevelBox, extrude, paint } = LP;
const TAU = Math.PI * 2;
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const _c = new THREE.Color();
/** 눈에 보이는 색(sRGB) 기준으로 섞는다. 선형으로 섞으면 너무 허옇게 뜬다 */
export const mix = (a, b, t) => {
  const p = new THREE.Color(a).convertLinearToSRGB();
  return p.lerp(new THREE.Color(b).convertLinearToSRGB(), t).convertSRGBToLinear();
};
const light = (c, t = 0.35) => mix(c, 0xffffff, t);
const dark = (c, t = 0.3) => mix(c, 0x2a1f4a, t);

/** 회전체. profile: [[반지름, 높이], ...] 아래에서 위로 */
export function lathe(profile, seg, color, o) {
  const pts = profile.map(([r, y]) => new THREE.Vector2(Math.max(0.0001, r), y));
  return paint(new THREE.LatheGeometry(pts, seg), color, o);
}
/** 면마다 색을 다시 정한다. fn(x,y,z: 면 중심, i) → 색 | null(그대로). quad: 네모 단위로 칠해 줄무늬가 톱니가 되지 않게 */
export function shade(geo, fn, jitter = 0.04, quad = false) {
  const p = geo.attributes.position;
  const c = geo.attributes.color;
  const r = LP.rng(5);
  const mean = (get, i, n) => {
    let s = 0;
    for (let k = 0; k < n; k++) s += get.call(p, i + k);
    return s / n;
  };
  for (let i = 0; i < p.count; i += 3) {
    const pair = quad && Math.floor(i / 6) * 6 + 6 <= p.count;
    const at = pair ? Math.floor(i / 6) * 6 : i;
    const n = pair ? 6 : 3;
    const x = mean(p.getX, at, n);
    const y = mean(p.getY, at, n);
    const z = mean(p.getZ, at, n);
    const col = fn(x, y, z, i / 3);
    const k = 1 + (r() * 2 - 1) * jitter;
    if (col == null) continue;
    _c.set(col).multiplyScalar(k);
    for (let j = 0; j < 3; j++) c.setXYZ(i + j, _c.r, _c.g, _c.b);
  }
  return geo;
}
const ball = (r, detail, color, o) => ico(r, detail, color, o);
export function star(r = 0.6, d = 0.24, color = 0xffe14a) {
  const p = range(10, (i) => {
    const a = (i / 10) * TAU + Math.PI / 2;
    const k = i % 2 ? r * 0.52 : r;
    return [Math.cos(a) * k, Math.sin(a) * k];
  });
  return extrude(p, d, color, { bevel: r * 0.12 });
}
/** 눈·볼터치가 있는 얼굴. 앞면 z에 붙인다 */
export function face({ y = 0.5, z = 0.5, gap = 0.2, r = 0.085, cheek = 0xff9ab8, smile = true } = {}) {
  const parts = [];
  for (const s of [-1, 1]) {
    parts.push(P(ball(r, 1, 0x2a2247, { jitter: 0 }), { x: s * gap, y, z, sy: 1.25, sz: 0.5 }));
    parts.push(P(ball(r * 0.36, 0, 0xffffff, { jitter: 0 }), { x: s * gap + r * 0.3, y: y + r * 0.5, z: z + r * 0.45 }));
    if (cheek != null)
      parts.push(
        P(ball(r * 0.85, 0, cheek, { jitter: 0 }), { x: s * gap * 1.75, y: y - r * 1.35, z: z - r * 0.75, sy: 0.6, sz: 0.35 }),
      );
  }
  if (smile)
    parts.push(
      P(paint(new THREE.TorusGeometry(r * 0.75, r * 0.2, 4, 6, Math.PI), 0x2a2247), {
        y: y - r * 0.55,
        z: z + r * 0.15,
        rz: Math.PI,
      }),
    );
  return merge(parts);
}

// ───────────────────────── 부수는 것 ─────────────────────────
export const BREAK = {
  crate: (c = 0xc98a4b) => {
    const parts = [box(0.98, 0.98, 0.98, dark(c, 0.16), { jitter: 0.03 }).translate(0, 0.06, 0)];
    for (let i = 0; i < 4; i++) {
      const g = [];
      for (let k = 0; k < 3; k++)
        g.push(
          box(0.29, 0.86, 0.07, light(c, k === 1 ? 0.12 : 0.02), { seed: k + i * 3, jitter: 0.07 }).translate(
            (k - 1) * 0.31,
            0.12,
            0.5,
          ),
        );
      g.push(P(box(0.14, 1.12, 0.07, light(c, 0.34)).translate(0, -0.56, 0), { y: 0.55, z: 0.545, rz: 0.72 }));
      parts.push(merge(g).rotateY((i * Math.PI) / 2));
    }
    for (const y of [0, 0.94])
      for (let i = 0; i < 4; i++)
        parts.push(
          bevelBox(1.16, 0.17, 0.16, 0.035, light(c, 0.28), { seed: i })
            .translate(0, y, 0.5)
            .rotateY((i * Math.PI) / 2),
        );
    for (let i = 0; i < 4; i++)
      parts.push(
        box(0.16, 1, 0.16, light(c, 0.24), { seed: i })
          .translate(0.5, 0.05, 0.5)
          .rotateY((i * Math.PI) / 2),
      );
    parts.push(box(0.9, 0.06, 0.9, light(c, 0.1)).translate(0, 1, 0));
    return merge(parts);
  },
  barrel: (c = 0xb06f3f) => {
    const body = lathe(
      [
        [0.4, 0],
        [0.5, 0.28],
        [0.55, 0.6],
        [0.5, 0.92],
        [0.41, 1.2],
      ],
      12,
      c,
    );
    shade(body, (x, y, z) => light(c, (Math.floor(((Math.atan2(z, x) / TAU + 1) * 12) % 12) % 2) * 0.16), 0.06, true);
    const hoops = [
      [0.47, 0.22],
      [0.55, 0.6],
      [0.47, 0.98],
    ].map(([r, y]) => cyl(r + 0.035, r + 0.035, 0.1, 12, 0xf0b93a).translate(0, y - 0.05, 0));
    return merge([body, ...hoops, cyl(0.4, 0.4, 0.06, 12, light(c, 0.3)).translate(0, 1.13, 0)]);
  },
  pot: (c = 0xe0764a) => {
    const g = lathe(
      [
        [0.0001, 0],
        [0.3, 0],
        [0.48, 0.24],
        [0.54, 0.5],
        [0.44, 0.78],
        [0.28, 0.92],
        [0.27, 1.02],
        [0.4, 1.12],
        [0.4, 1.2],
        [0.26, 1.2],
        [0.22, 0.95],
      ],
      10,
      c,
      { jitter: 0.04 },
    );
    return shade(g, (x, y, z) => {
      const k = Math.floor(((Math.atan2(z, x) / TAU + 1) * 10) % 10);
      if (y > 1.05) return light(c, 0.35);
      if (y > 0.3 && y < 0.46) return k % 2 ? 0xfff0cf : 0x3fb8b0;
      if (y > 0.55 && y < 0.7) return k % 2 ? 0xffd45c : light(c, 0.1);
      return y > 0.9 && Math.hypot(x, z) < 0.24 ? dark(c, 0.6) : null;
    });
  },
  gift: (c = 0xff6f9f) => {
    const ribbon = 0xfff2a8;
    const bow = range(2, (i) =>
      P(paint(new THREE.TorusGeometry(0.17, 0.065, 5, 9), ribbon), { x: i ? 0.19 : -0.19, y: 1.14, rz: i ? -0.5 : 0.5, sx: 1.2 }),
    );
    return merge([
      bevelBox(1, 0.78, 1, 0.05, c),
      bevelBox(1.1, 0.24, 1.1, 0.05, light(c, 0.22)).translate(0, 0.76, 0),
      box(0.2, 1.01, 1.12, ribbon),
      box(1.12, 1.01, 0.2, ribbon),
      ...bow,
      ball(0.09, 0, ribbon).translate(0, 1.08, 0),
    ]);
  },
  pumpkin: (c = 0xff9234) => {
    const g = new THREE.IcosahedronGeometry(0.58, 3);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i));
      const k = 1 + 0.1 * Math.abs(Math.sin(a * 4)) - 0.05;
      p.setXYZ(i, p.getX(i) * k, p.getY(i) * 0.8, p.getZ(i) * k);
    }
    return merge([
      paint(g.translate(0, 0.46, 0), dark(c, 0.12), { top: light(c, 0.18), jitter: 0.05 }),
      P(cyl(0.06, 0.11, 0.26, 5, 0x6f9a3c), { y: 0.86, rz: 0.25 }),
      P(ball(0.17, 0, 0x7fc34a), { x: 0.2, y: 0.93, sy: 0.3 }),
    ]);
  },
  sandcastle: (c = 0xf0cf86) => {
    const tower = (x, z, h, r) =>
      merge([
        cyl(r * 0.86, r, h, 8, c, { jitter: 0.05 }),
        cyl(r * 1.08, r * 0.9, 0.12, 8, light(c, 0.25)).translate(0, h, 0),
        ...range(4, (i) =>
          box(0.11, 0.12, 0.11, light(c, 0.3)).translate(Math.cos(i * 1.57) * r * 0.86, h + 0.12, Math.sin(i * 1.57) * r * 0.86),
        ),
      ]).translate(x, 0, z);
    return merge([
      cyl(0.72, 0.8, 0.22, 9, dark(c, 0.08)),
      tower(-0.32, 0.2, 0.62, 0.23),
      tower(0.36, 0.22, 0.52, 0.21),
      tower(0, -0.26, 0.92, 0.27),
      cyl(0.015, 0.015, 0.4, 4, 0xffffff).translate(0, 1.05, -0.26),
      extrude(
        [
          [0, 0],
          [0.26, -0.09],
          [0, -0.18],
        ],
        0.03,
        0xff6b8a,
      ).translate(0.01, 1.44, -0.26),
    ]);
  },
  snowpile: (c = 0xe9f7ff) =>
    merge([
      P(ball(0.62, 1, dark(c, 0.1), { top: 0xffffff }), { y: 0.3, sy: 0.75 }),
      P(ball(0.38, 1, dark(c, 0.06), { top: 0xffffff }), { x: 0.42, y: 0.2, z: 0.2, sy: 0.8 }),
      P(ball(0.34, 1, dark(c, 0.06), { top: 0xffffff }), { x: -0.36, y: 0.2, z: 0.28, sy: 0.8 }),
      P(ball(0.34, 1, dark(c, 0.02), { top: 0xffffff }), { y: 0.72 }),
    ]),
  crystal: (c = 0x9a7bff) =>
    merge([LP.crystal({ h: 1.3, color: c, top: light(c, 0.75), n: 6, seed: 4 }), LP.rock(0.42, 0x8a82a8, { flat: 0.4 })]),
  egg: (c = 0x9fe8d2) => {
    const g = new THREE.IcosahedronGeometry(0.5, 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, p.getY(i) * 1.45);
    return shade(paint(g.translate(0, 0.48, 0), c), (x, y, z) =>
      Math.sin(x * 9) + Math.sin(y * 8 + 1) + Math.sin(z * 9 + 2) > 1.25 ? 0xffd45c : light(c, y * 0.45),
    );
  },
  coral: (c = 0xff7f8f) =>
    merge([
      LP.rock(0.4, 0xb79ad0, { flat: 0.4 }),
      ...range(7, (i) => {
        const h = 0.7 + ((i * 37) % 10) / 16;
        return P(merge([cyl(0.09, 0.13, h, 6, c, { top: light(c, 0.45) }), ball(0.14, 0, light(c, 0.5)).translate(0, h, 0)]), {
          x: Math.cos(i * 0.9) * 0.22,
          z: Math.sin(i * 0.9) * 0.22,
          y: 0.1,
          rz: -Math.cos(i * 0.9) * 0.42,
          rx: Math.sin(i * 0.9) * 0.42,
        });
      }),
    ]),
  candy: (c = 0xff8fc8) =>
    merge([
      lathe(
        [
          [0.3, 0],
          [0.46, 0.12],
          [0.5, 0.5],
          [0.4, 0.8],
          [0.3, 0.86],
        ],
        10,
        0xdff6ff,
      ),
      ...range(11, (i) =>
        ball(0.15, 0, [c, 0xffe066, 0x8fe3ff, 0xa6f08a][i % 4]).translate(
          Math.cos(i * 2.4) * 0.3,
          0.72 + (i % 3) * 0.12,
          Math.sin(i * 2.4) * 0.3,
        ),
      ),
      cyl(0.51, 0.51, 0.1, 10, c).translate(0, 0.34, 0),
    ]),
};
export const CHUNK = {
  plank: (c) => box(0.13, 0.62, 0.07, light(c, 0.15)).translate(0, -0.31, 0),
  shard: (c) => paint(new THREE.TetrahedronGeometry(0.26), c, { jitter: 0.12 }),
  leaf: (c) => P(paint(new THREE.OctahedronGeometry(0.17), c), { sy: 0.18, sx: 0.65 }),
  puff: (c) => ball(0.19, 0, c),
  ribbon: (c) => box(0.09, 0.34, 0.03, c).translate(0, -0.17, 0),
};
/** 부서질 때 나오는 조각: [모양, 색...] */
export const CHUNKS_OF = {
  crate: (c) => [CHUNK.plank(c), CHUNK.plank(light(c, 0.3))],
  barrel: (c) => [CHUNK.plank(c), CHUNK.plank(0xf0b93a)],
  pot: (c) => [CHUNK.shard(c), CHUNK.shard(light(c, 0.35)), CHUNK.shard(0x3fb8b0)],
  gift: (c) => [CHUNK.ribbon(0xfff2a8), CHUNK.shard(c), CHUNK.ribbon(0x8fe3ff)],
  pumpkin: (c) => [CHUNK.shard(c), CHUNK.shard(light(c, 0.3)), CHUNK.leaf(0x7fc34a)],
  sandcastle: (c) => [CHUNK.puff(c), CHUNK.puff(light(c, 0.3))],
  snowpile: () => [CHUNK.puff(0xffffff), CHUNK.puff(0xd6eefc)],
  crystal: (c) => [CHUNK.shard(c), CHUNK.shard(light(c, 0.6))],
  egg: (c) => [CHUNK.shard(c), CHUNK.shard(0xffd45c)],
  coral: (c) => [CHUNK.shard(c), CHUNK.puff(light(c, 0.4))],
  candy: (c) => [CHUNK.puff(c), CHUNK.puff(0xffe066), CHUNK.puff(0x8fe3ff), CHUNK.puff(0xa6f08a)],
};

export function bush({ color = 0x4fbf57, top, berry = 0xff6f8f, seed = 1, flowers = false } = {}) {
  const R = LP.rng(seed);
  const tip = top ?? light(color, 0.42);
  const parts = [
    [0, 0.52, 0, 0.62],
    [0.52, 0.36, 0.1, 0.46],
    [-0.5, 0.38, 0.06, 0.48],
    [0.1, 0.34, 0.46, 0.42],
    [-0.05, 0.36, -0.42, 0.44],
  ].map(([x, y, z, r], i) => {
    const g = LP.roughen(new THREE.IcosahedronGeometry(r, 1), r * 0.1, seed + i);
    return paint(g.translate(x, y, z), dark(color, 0.12), { top: tip, jitter: 0.07, seed: i });
  });
  if (berry != null) {
    for (let i = 0; i < 9; i++) {
      const a = R() * TAU;
      const e = R.range(0.25, 1.1);
      const at = { x: Math.cos(a) * Math.sin(e) * 0.8, y: 0.38 + Math.cos(e) * 0.72, z: Math.sin(a) * Math.sin(e) * 0.68 };
      if (flowers)
        parts.push(
          P(
            merge([
              ...range(5, (k) =>
                P(ball(0.07, 0, berry), { x: Math.cos(k * 1.257) * 0.09, y: Math.sin(k * 1.257) * 0.09, sz: 0.5 }),
              ),
              ball(0.055, 0, 0xfff0a0).translate(0, 0, 0.03),
            ]),
            { ...at, ry: Math.PI / 2 - a, rx: e - 1.2 },
          ),
        );
      else parts.push(ball(0.085, 0, berry).translate(at.x, at.y, at.z));
    }
  }
  return merge(parts);
}

// ───────────────────────── 공 ─────────────────────────
export const BALL = {
  soccer: (c = 0x3a3560) => {
    const v = new THREE.IcosahedronGeometry(1, 0).attributes.position;
    const g = ball(1, 4, 0xffffff, { jitter: 0.015 });
    return shade(
      g,
      (x, y, z) => {
        const l = Math.hypot(x, y, z);
        for (let i = 0; i < v.count; i++) if ((x * v.getX(i) + y * v.getY(i) + z * v.getZ(i)) / l > 0.935) return c;
        return 0xfdfbff;
      },
      0.02,
    );
  },
  beach: (c = 0xff5f7e) => {
    const cols = [c, 0xffffff, 0xffd84a, 0xffffff, 0x3fb7ff, 0xffffff];
    const g = paint(new THREE.SphereGeometry(1, 18, 11), 0xffffff);
    return shade(
      g,
      (x, y, z) => (Math.abs(y) > 0.94 ? 0xfff2b0 : cols[Math.floor(((Math.atan2(z, x) / TAU + 1) * 6) % 6)]),
      0.02,
    );
  },
  stripe: (c = 0x8a6bff) =>
    shade(ball(1, 3, c), (x, y) => (Math.abs(y) < 0.3 ? 0xfff2c0 : Math.abs(y) > 0.75 ? light(c, 0.35) : c), 0.03),
  pumpkin: (c) => BREAK.pumpkin(c).translate(0, -0.48, 0).scale(1.72, 1.72, 1.72),
  coconut: (c = 0x8a5a3a) =>
    merge([
      ball(1, 2, c, { top: light(c, 0.2), jitter: 0.12 }),
      ...range(3, (i) => ball(0.14, 0, 0x3a2418).translate(Math.cos(i * 2.1) * 0.28, 0.92, Math.sin(i * 2.1) * 0.28)),
    ]),
  snow: (c = 0xeaf6ff) =>
    paint(LP.roughen(new THREE.IcosahedronGeometry(1, 2), 0.05), dark(c, 0.06), { top: 0xffffff, jitter: 0.03 }),
  gem: (c = 0xff5f9e) => ball(1, 1, c, { top: light(c, 0.6), jitter: 0.12 }),
};
export function goalFrame(w, h, d, c = 0xffffff) {
  const r = 0.13;
  const post = (x) =>
    merge([
      cyl(r, r, h, 7, c),
      cyl(r * 1.7, r * 2, 0.16, 7, 0xff7a5c),
      ball(r * 1.5, 1, 0xffd34d).translate(0, h + 0.1, 0),
    ]).translate(x, 0, 0);
  const bar = P(cyl(r, r, w, 7, c).translate(0, -w / 2, 0), { y: h, rz: Math.PI / 2 });
  const back = range(2, (i) =>
    P(cyl(0.05, 0.05, Math.hypot(h, d), 5, 0xe8e2f8), { x: (i ? 1 : -1) * (w / 2), z: -d, rx: Math.atan2(d, h) }),
  );
  const flags = range(Math.max(3, Math.round(w / 0.8)), (i, n = Math.max(3, Math.round(w / 0.8))) =>
    extrude(
      [
        [-0.16, 0],
        [0.16, 0],
        [0, -0.34],
      ],
      0.04,
      [0xff6b8a, 0xffd34d, 0x5fd0ff, 0x8fe35c][i % 4],
    ).translate(((i + 0.5) / n - 0.5) * w, h - 0.1, 0.14),
  );
  return merge([post(-w / 2), post(w / 2), bar, ...back, ...flags]);
}
/** 그물 (골대 안쪽). 출렁이도록 따로 둔다 */
export function goalNet(w, h, d) {
  const parts = [];
  const n = Math.round(w / 0.42);
  const L = Math.hypot(h, d);
  const tilt = Math.atan2(d, h);
  const c = 0xf4f0ff;
  for (let i = 0; i <= n; i++) parts.push(P(box(0.035, L, 0.035, c), { x: (i / n - 0.5) * w, z: -d, rx: tilt }));
  const m = Math.round(L / 0.42);
  for (let i = 0; i <= m; i++) parts.push(box(w, 0.035, 0.035, c).translate(0, (i / m) * h, -d + (i / m) * d));
  for (const s of [-1, 1])
    for (let i = 1; i < 5; i++)
      parts.push(
        box(0.03, h * (1 - i / 5), 0.03, c).translate((s * w) / 2, 0, -(d * i) / 5),
        box(0.03, 0.03, d * (1 - i / 5), c).translate((s * w) / 2, (h * i) / 5, -d * 0.5 * (1 - i / 5)),
      );
  return merge(parts);
}

// ───────────────────────── 튀고 두드리는 것 ─────────────────────────
export function trampFrame(r, c = 0x3fa9f5, trim = 0xffd34d) {
  const n = 14;
  const rim = paint(new THREE.TorusGeometry(r, 0.2, 6, n * 2).rotateX(Math.PI / 2), c);
  shade(rim, (x, y, z) => (Math.floor(((Math.atan2(z, x) / TAU + 1) * n) % n) % 2 ? c : 0xffffff), 0.03, true);
  const legs = range(6, (i) =>
    cyl(0.09, 0.13, 0.5, 6, trim).translate(Math.cos((i / 6) * TAU) * r, 0, Math.sin((i / 6) * TAU) * r),
  );
  const springs = range(n, (i) =>
    P(cyl(0.035, 0.035, 0.3, 4, 0xe9e4ff).translate(0, -0.15, 0), { rz: Math.PI / 2 })
      .translate(r - 0.24, 0, 0)
      .rotateY((i / n) * TAU),
  );
  return merge([rim.translate(0, 0.5, 0), ...legs, ...springs.map((g) => g.translate(0, 0.5, 0))]);
}
/** 뜀판 천: 가운데가 눌리도록 y=-1..0 깔때기로 만들고 세로 크기로 출렁인다 */
export function trampSkin(r, c = 0x4a4380) {
  const g = new THREE.CircleGeometry(r * 0.88, 20).toNonIndexed();
  const rings = [0, 0.35, 0.68, 1];
  const v = [];
  const at = (k, i) => {
    const a = (i / 20) * TAU;
    const q = rings[k];
    return [Math.cos(a) * r * 0.88 * q, -((1 - q * q) ** 1.2), Math.sin(a) * r * 0.88 * q];
  };
  for (let k = 0; k < 3; k++)
    for (let i = 0; i < 20; i++) {
      const a = at(k, i);
      const b = at(k, i + 1);
      const d = at(k + 1, i);
      const e = at(k + 1, i + 1);
      if (k) v.push(...a, ...b, ...d);
      v.push(...b, ...e, ...d);
    }
  g.dispose();
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  const m = paint(out, c);
  // 가운데는 노란 원, 바깥은 두 색 조각이 번갈아
  return shade(
    m,
    (x, y, z) => {
      const q = Math.hypot(x, z) / r;
      if (q < 0.34) return 0xffe066;
      const odd = Math.floor(((Math.atan2(z, x) / TAU + 1) * 10) % 10) % 2;
      return q < 0.62 ? (odd ? light(c, 0.4) : c) : odd ? c : light(c, 0.2);
    },
    0.02,
  );
}
export function drumBody(c = 0xff6b6b, trim = 0xffd34d) {
  const n = 10;
  const body = lathe(
    [
      [0.86, 0],
      [1, 0.24],
      [1.04, 0.5],
      [1, 0.76],
      [0.92, 1],
    ],
    n * 2,
    c,
  );
  const zig = range(n, (i) => {
    const a0 = (i / n) * TAU;
    const L = [1.05, a0, 0.86];
    return range(2, (k) => {
      const a = L[1] + ((k ? 0.75 : 0.25) / n) * TAU;
      return P(box(0.05, 0.78, 0.05, 0xfff4d8).translate(0, -0.39, 0), {
        x: Math.cos(a) * 1.05,
        z: Math.sin(a) * 1.05,
        y: 0.5,
        ry: -a,
        rx: (k ? 1 : -1) * 0.39,
      });
    });
  }).flat();
  return merge([body, cyl(1.08, 1.08, 0.14, n * 2, trim), cyl(1.1, 1.1, 0.14, n * 2, trim).translate(0, 0.88, 0), ...zig]);
}
export const drumSkin = (c = 0xfff1d8) =>
  shade(
    lathe(
      [
        [0.99, 0],
        [0.96, 0.07],
        [0.6, 0.09],
        [0.0001, 0.1],
      ],
      20,
      c,
    ),
    (x, y, z) => (Math.hypot(x, z) < 0.42 ? dark(c, 0.12) : null),
  );
export function bellFrame(c = 0xb5723c, h = 2.7) {
  const leg = (s) =>
    merge([
      P(cyl(0.12, 0.16, h, 6, c), { x: s * 1.02, rz: s * 0.08 }),
      cyl(0.3, 0.36, 0.18, 7, 0xcfc6e4).translate(s * 1.02, 0, 0),
      P(cyl(0.07, 0.07, 0.75, 5, light(c, 0.15)), { x: s * 0.92, y: h - 0.75, rz: s * 0.75 }),
    ]);
  const roof = [1, -1].map((s) => P(bevelBox(2.9, 0.12, 0.72, 0.04, 0xff7a6b), { y: h + 0.14, z: s * 0.27, rx: s * 0.6 }));
  return merge([
    leg(-1),
    leg(1),
    P(cyl(0.11, 0.11, 2.5, 6, c).translate(0, -1.25, 0), { y: h - 0.1, rz: Math.PI / 2 }),
    ...roof,
    ball(0.14, 1, 0xffe066).translate(1.42, h + 0.32, 0),
    ball(0.14, 1, 0xffe066).translate(-1.42, h + 0.32, 0),
  ]);
}
/** 매다는 점이 원점(y=0), 아래로 달린다 */
export const bellBody = (c = 0xffc93c) => {
  const g = lathe(
    [
      [0.62, -1.18],
      [0.66, -1.08],
      [0.5, -0.92],
      [0.4, -0.6],
      [0.36, -0.34],
      [0.22, -0.16],
      [0.0001, -0.1],
    ],
    12,
    c,
  );
  shade(g, (x, y) => (y < -0.98 ? light(c, 0.55) : y > -0.78 && y < -0.5 ? 0xff8f5a : null), 0.03, true);
  return merge([
    g,
    cyl(0.5, 0.6, 0.02, 12, dark(c, 0.45)).translate(0, -1.14, 0),
    paint(new THREE.TorusGeometry(0.1, 0.035, 4, 8), dark(c, 0.15)),
    ball(0.14, 1, dark(c, 0.3)).translate(0, -1.24, 0),
  ]);
};

// ───────────────────────── 스위치 ─────────────────────────
export const buttonBase = (r = 0.9, c = 0x8f86c4) =>
  merge([cyl(r, r * 1.22, 0.16, 12, c), cyl(r * 0.86, r * 0.94, 0.08, 12, light(c, 0.35)).translate(0, 0.16, 0)]);
export const buttonCap = (r = 0.9, c = 0xff5f7e) =>
  merge([
    lathe(
      [
        [r * 0.74, 0],
        [r * 0.74, 0.2],
        [r * 0.6, 0.3],
        [0.0001, 0.33],
      ],
      14,
      c,
      { top: light(c, 0.2) },
    ),
    star(r * 0.3, 0.05, 0xfff2a8)
      .rotateX(-Math.PI / 2)
      .translate(0, 0.345, 0),
  ]);
export const plateCap = (r = 1.1, c = 0x5fd0c0) =>
  shade(bevelBox(r * 1.8, 0.2, r * 1.8, 0.07, c), (x, y, z) =>
    y > 0.17 && Math.max(Math.abs(x), Math.abs(z)) < r * 0.62 ? light(c, 0.45) : null,
  );
export const plateBase = (r = 1.1, c = 0xa79fc6) => bevelBox(r * 2.15, 0.12, r * 2.15, 0.05, c);
export const leverBase = (c = 0x8f86c4) =>
  merge([
    bevelBox(1.05, 0.34, 0.72, 0.08, c),
    bevelBox(0.8, 0.12, 0.5, 0.04, light(c, 0.3)).translate(0, 0.33, 0),
    box(0.56, 0.05, 0.14, 0x3a3358).translate(0, 0.44, 0),
  ]);
export const leverArm = (c = 0xff5f7e) =>
  merge([cyl(0.07, 0.085, 1.1, 6, 0xf0ecff), ball(0.23, 1, c, { top: light(c, 0.4) }).translate(0, 1.18, 0)]);

// ───────────────────────── 돌고 부는 것 ─────────────────────────
export const barPost = (h = 2.3, c = 0xff8fc8) => {
  const g = cyl(0.13, 0.15, h, 8, c);
  shade(g, (x, y, z) => (Math.floor(y * 2.4 + ((Math.atan2(z, x) / TAU + 1) % 1)) % 2 ? 0xffffff : c), 0.03, true);
  return merge([
    cyl(0.75, 0.95, 0.24, 10, 0x8f86c4),
    cyl(0.5, 0.6, 0.14, 10, 0xffd34d).translate(0, 0.24, 0),
    g,
    ball(0.27, 1, 0xffe066).translate(0, h + 0.28, 0),
  ]);
};
export const barArms = (L = 1.75, c = 0x3fa9f5) =>
  merge(
    range(4, (i) =>
      merge([
        P(cyl(0.075, 0.075, L, 6, c).translate(0, 0, 0), { rz: -Math.PI / 2 }),
        P(paint(new THREE.TorusGeometry(0.21, 0.055, 5, 10), 0xffd34d), { x: L + 0.12, y: -0.12 }),
        ball(0.12, 0, 0xffffff).translate(L, 0, 0),
      ]).rotateY((i * Math.PI) / 2),
    ),
  );
export const spinDisc = (r = 2.4, c = 0xff8fc8) => {
  const cols = [c, 0xfff2d8, 0x8fe3ff, 0xfff2d8];
  const top = cyl(r, r * 0.94, 0.26, 16, c);
  shade(top, (x, y, z) => (y > 0.24 ? cols[Math.floor(((Math.atan2(z, x) / TAU + 1) * 8) % 8) % 4] : light(c, 0.1)), 0.03);
  const rails = range(4, (i) =>
    merge([cyl(0.055, 0.055, 0.95, 5, 0xffd34d), ball(0.1, 0, 0xffffff).translate(0, 0.98, 0)])
      .translate(r * 0.86, 0.24, 0)
      .rotateY(i * 1.571),
  );
  return merge([
    top,
    ...rails,
    cyl(0.3, 0.42, 0.3, 8, 0xffd34d).translate(0, 0.26, 0),
    ball(0.3, 1, 0xff6b8a).translate(0, 0.68, 0),
  ]);
};
export const fanFrame = (r = 1.3, c = 0x5fb8ff) => {
  const ring = paint(new THREE.TorusGeometry(r, 0.15, 6, 20), c);
  const guard = range(6, (i) => P(box(0.05, r, 0.05, 0xf4f0ff), { rz: (i / 6) * TAU }).translate(0, 0, 0.3));
  return merge([
    ring.translate(0, r + 0.55, 0),
    paint(new THREE.TorusGeometry(r * 0.55, 0.035, 4, 16), 0xf4f0ff).translate(0, r + 0.55, 0.3),
    merge(guard).translate(0, r + 0.55, 0),
    cyl(0.7, 0.95, 0.22, 10, light(c, 0.1)),
    cyl(0.18, 0.26, 0.5, 8, light(c, 0.3)).translate(0, 0.2, 0),
    P(cyl(0.3, 0.36, 0.5, 8, light(c, 0.2)), { y: r + 0.55, z: -0.62, rx: Math.PI / 2 }),
  ]);
};
/** 원점 = 회전 중심, 앞 +Z */
export const fanBlades = (r = 1.2, c = 0xffd34d, n = 4) =>
  merge([
    ...range(n, (i) =>
      P(
        extrude(
          [
            [-0.1, 0],
            [0.34 * r, r * 0.35],
            [0.36 * r, r * 0.86],
            [0, r],
            [-0.16 * r, r * 0.7],
          ],
          0.05,
          i % 2 ? c : light(c, 0.45),
          { bevel: 0.015 },
        ).rotateY(0.45),
        { rz: (i / n) * TAU },
      ),
    ),
    P(ball(0.24, 1, 0xff6b8a), { sz: 0.8 }),
  ]);
export const pinStick = (h = 1.7) =>
  shade(cyl(0.045, 0.055, h, 6, 0xffffff), (x, y) => (Math.floor(y * 5) % 2 ? 0xff8fa8 : 0xffffff));
export const pinVanes = (r = 0.62, cols = [0xff6b8a, 0xffd34d, 0x5fd0ff, 0x8fe35c]) => {
  const v = range(4, (i) => {
    const g = new THREE.BufferGeometry();
    const a = [
      [0, 0, 0.03],
      [r, 0, 0.05],
      [r * 0.7, r * 0.7, 0],
      [0, 0, 0.03],
      [r * 0.7, r * 0.7, 0],
      [r * 0.12, r * 0.5, 0.2],
    ];
    const flip = [a[0], a[2], a[1], a[3], a[5], a[4]];
    g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...flip].flat(), 3));
    return P(paint(g, cols[i % cols.length], { jitter: 0.1 }), { rz: (i * Math.PI) / 2 });
  });
  return merge([...v, ball(0.1, 0, 0xffffff).translate(0, 0, 0.14)]);
};

// ───────────────────────── 불·물·얼음 놀이 ─────────────────────────
/** 등불류: { body, y: 불꽃 높이, size } */
export const LAMP = {
  torch: (c = 0x9a6a44) => ({
    geo: merge([
      cyl(0.07, 0.13, 1.35, 6, c),
      cyl(0.27, 0.13, 0.36, 8, 0xf0b93a).translate(0, 1.2, 0),
      cyl(0.2, 0.2, 0.06, 8, 0x3a2f3f).translate(0, 1.52, 0),
      ...range(3, (i) =>
        P(cyl(0.035, 0.05, 0.55, 5, c), {
          x: Math.cos(i * 2.1) * 0.24,
          z: Math.sin(i * 2.1) * 0.24,
          rz: Math.cos(i * 2.1) * 0.5,
          rx: -Math.sin(i * 2.1) * 0.5,
        }),
      ),
    ]),
    y: 1.55,
    size: 0.62,
  }),
  lantern: (c = 0x5a5490) => ({
    geo: merge([
      cyl(0.3, 0.36, 0.14, 6, c),
      ...range(6, (i) => box(0.05, 0.62, 0.05, c).translate(Math.cos(i * 1.047) * 0.27, 0.12, Math.sin(i * 1.047) * 0.27)),
      cyl(0.12, 0.4, 0.26, 6, light(c, 0.12)).translate(0, 0.72, 0),
      P(paint(new THREE.TorusGeometry(0.12, 0.03, 4, 8), 0xf0b93a), { y: 1.06 }),
      cyl(0.14, 0.17, 0.1, 6, 0xfff2d0).translate(0, 0.14, 0),
    ]),
    y: 0.24,
    size: 0.42,
    glass: cyl(0.25, 0.25, 0.56, 6, 0xffe9b0).translate(0, 0.14, 0),
  }),
  candle: (c = 0xfff2dc) => ({
    geo: merge([
      cyl(0.42, 0.5, 0.1, 10, 0xf0b93a),
      cyl(0.24, 0.27, 0.75, 8, c, { jitter: 0.03 }).translate(0, 0.1, 0),
      ball(0.1, 0, c).translate(0.2, 0.68, 0.1),
      ball(0.08, 0, c).translate(-0.16, 0.52, 0.18),
      cyl(0.02, 0.02, 0.14, 4, 0x3a2f3f).translate(0, 0.84, 0),
    ]),
    y: 0.92,
    size: 0.36,
  }),
  stone: (c = 0x9a94b4) => ({
    geo: merge([
      bevelBox(1, 0.24, 1, 0.06, dark(c, 0.1)),
      cyl(0.24, 0.32, 0.8, 6, c).translate(0, 0.24, 0),
      bevelBox(0.95, 0.14, 0.95, 0.04, c).translate(0, 1, 0),
      P(cone(0.86, 0.46, 4, dark(c, 0.12)), { y: 1.72, ry: 0.785 }),
      ...range(4, (i) =>
        box(0.12, 0.6, 0.12, c)
          .translate(0.33, 1.13, 0.33)
          .rotateY(i * 1.571),
      ),
      ball(0.11, 0, c).translate(0, 2.2, 0),
    ]),
    y: 1.16,
    size: 0.42,
  }),
};
export const bedRim = (r = 2.4, c = 0xc79a72) => {
  const n = Math.round(r * 6);
  const stones = range(n, (i) =>
    P(bevelBox((TAU * r) / n + 0.08, 0.3, 0.32, 0.07, i % 2 ? c : light(c, 0.22), { seed: i }), {
      ry: Math.PI / 2 - (i / n) * TAU,
      x: Math.cos((i / n) * TAU) * r,
      z: Math.sin((i / n) * TAU) * r,
    }),
  );
  return merge([...stones, cyl(r - 0.1, r - 0.1, 0.17, 18, 0x7a5140, { jitter: 0.09 })]);
};
export const seedling = () =>
  merge([
    cyl(0.02, 0.03, 0.16, 4, 0x6fae4a),
    P(ball(0.08, 0, 0x9dd86a), { x: 0.06, y: 0.17, sy: 0.4 }),
    P(ball(0.08, 0, 0x86c65a), { x: -0.06, y: 0.15, sy: 0.4 }),
  ]);
export const FLOWER = {
  daisy: (c) => LP.flower({ color: c, h: 0.6, r: 0.2, petals: 6 }),
  tulip: (c) =>
    merge([
      cyl(0.025, 0.035, 0.6, 4, 0x4caf50),
      P(ball(0.13, 0, 0x5fc35a), { x: 0.09, y: 0.24, sx: 0.4, sy: 1.5, rz: -0.4 }),
      lathe(
        [
          [0.03, 0.56],
          [0.15, 0.66],
          [0.16, 0.8],
          [0.11, 0.94],
        ],
        6,
        c,
        { top: light(c, 0.4) },
      ),
      cone(0.09, 0.2, 5, light(c, 0.2)).translate(0, 0.78, 0),
    ]),
  bell: (c) =>
    merge([
      cyl(0.022, 0.03, 0.7, 4, 0x4caf50),
      ...range(3, (i) =>
        P(
          lathe(
            [
              [0.12, -0.18],
              [0.09, -0.06],
              [0.02, 0],
            ],
            6,
            c,
          ),
          { x: (i % 2 ? 1 : -1) * 0.12, y: 0.7 - i * 0.15 },
        ),
      ),
    ]),
};
export const iceBlock = (s = 1.5) => {
  const g = LP.roughen(new THREE.BoxGeometry(s, s, s, 2, 2, 2), s * 0.05, 4);
  return merge([
    paint(g.translate(0, s / 2, 0), 0x7fd0fa, { top: 0xe2f8ff, jitter: 0.09 }),
    ...range(4, (i) =>
      P(cone(s * 0.13, s * 0.4, 5, 0xc4f0ff), {
        x: Math.cos(i * 1.7) * s * 0.52,
        z: Math.sin(i * 1.7) * s * 0.52,
        rz: -Math.cos(i * 1.7) * 0.3,
        rx: Math.sin(i * 1.7) * 0.3,
      }),
    ),
  ]);
};
export const snowCap = (s = 1.5) => P(ball(s * 0.55, 1, 0xf6fcff, { jitter: 0.02 }), { y: s * 0.98, sy: 0.24 });
export const miniChest = () =>
  merge([
    bevelBox(0.8, 0.44, 0.56, 0.05, 0xb5723c),
    bevelBox(0.84, 0.28, 0.6, 0.1, 0xd08a4c).translate(0, 0.42, 0),
    box(0.1, 0.72, 0.62, 0xffcf4d).translate(-0.25, 0, 0),
    box(0.1, 0.72, 0.62, 0xffcf4d).translate(0.25, 0, 0),
    box(0.18, 0.2, 0.08, 0xffe27a).translate(0, 0.34, 0.3),
  ]);
export const pondRim = (r, c = 0xb0a8c4) => {
  const n = Math.round(r * 5);
  const R = LP.rng(9);
  return merge(
    range(n, (i) => {
      const a = (i / n) * TAU;
      return P(LP.rock(R.range(0.32, 0.5), i % 3 ? c : light(c, 0.25), { seed: i, flat: 0.55 }), {
        x: Math.cos(a) * (r + 0.12),
        z: Math.sin(a) * (r + 0.12),
        y: -0.12,
        ry: i,
      });
    }),
  );
};
export const iceSheet = (r) => {
  const top = new THREE.RingGeometry(0.01, r, 18, 5).rotateX(-Math.PI / 2);
  const p = top.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    if (Math.hypot(x, z) > r - 0.01) continue;
    p.setX(i, x + Math.sin(z * 5 + x * 3) * r * 0.06);
    p.setZ(i, z + Math.cos(x * 5 - z * 2) * r * 0.06);
  }
  const ice = shade(
    paint(top.translate(0, 0.08, 0), 0xffffff, { jitter: 0 }),
    (x, y, z) => mix(0x86d4f8, 0xd4f3ff, 0.5 + 0.5 * Math.sin(x * 2.3 + Math.sin(z * 1.7) * 2)),
    0.05,
  );
  // 스케이트 날 자국 같은 하얀 줄
  const lines = range(9, (i) => {
    const a = i * 2.4;
    const q = r * (0.18 + (i % 4) * 0.17);
    return P(box(r * (0.22 + (i % 3) * 0.1), 0.012, 0.045, 0xffffff), {
      x: Math.cos(a) * q,
      z: Math.sin(a) * q,
      y: 0.082,
      ry: i * 1.1,
    });
  });
  const g = merge([ice, ...lines, cyl(r, r, 0.07, 22, 0xc4ecff)]);
  const spikes = range(9, (i) => {
    const a = i * 0.7;
    return P(cone(0.16, 0.5 + (i % 3) * 0.2, 5, 0xdaf6ff), {
      x: Math.cos(a) * (r - 0.1),
      z: Math.sin(a) * (r - 0.1),
      rz: -Math.cos(a) * 0.4,
      rx: Math.sin(a) * 0.4,
    });
  });
  return merge([g, ...spikes]);
};
export const fireLogs = (c = 0x8a5a3c) =>
  merge([
    ...range(9, (i) => {
      const a = (i / 9) * TAU;
      return P(LP.rock(0.24, 0xa39ab8, { seed: i }), { x: Math.cos(a) * 0.95, z: Math.sin(a) * 0.95, ry: i });
    }),
    ...range(5, (i) =>
      P(cyl(0.11, 0.14, 1.05, 6, i % 2 ? c : dark(c, 0.15), { seed: i }), {
        x: Math.cos(i * 1.257) * 0.58,
        z: Math.sin(i * 1.257) * 0.58,
        y: 0.05,
        rz: Math.cos(i * 1.257) * 0.85,
        rx: -Math.sin(i * 1.257) * 0.85,
      }),
    ),
    cyl(0.62, 0.7, 0.06, 9, 0x4a3a44),
  ]);
export const rocketBox = (c = 0xff6b8a) =>
  merge([
    bevelBox(1.5, 0.52, 0.9, 0.07, c),
    box(1.54, 0.14, 0.94, 0xffe066).translate(0, 0.2, 0),
    ...range(3, (i) => cyl(0.18, 0.2, 0.32, 8, 0x4a4380).translate((i - 1) * 0.46, 0.46, 0)),
  ]);
export const rocket = (c = 0x5fd0ff) =>
  merge([
    cyl(0.13, 0.13, 0.6, 8, c),
    cyl(0.135, 0.135, 0.12, 8, 0xffffff).translate(0, 0.24, 0),
    cone(0.18, 0.3, 8, 0xff5f7e).translate(0, 0.6, 0),
    ...range(3, (i) =>
      P(
        extrude(
          [
            [0.11, 0],
            [0.28, -0.1],
            [0.11, 0.26],
          ],
          0.03,
          0xffe066,
        ),
        { ry: i * 2.09 },
      ),
    ),
  ]);

// ───────────────────────── 신기한 것 ─────────────────────────
export const bubbleMachine = (c = 0x7ad6ff) =>
  merge([
    cyl(0.75, 0.9, 0.2, 12, light(c, 0.2)),
    lathe(
      [
        [0.62, 0.2],
        [0.7, 0.55],
        [0.5, 0.9],
        [0.3, 1],
      ],
      12,
      c,
      { top: light(c, 0.4) },
    ),
    lathe(
      [
        [0.26, 0.98],
        [0.3, 1.12],
        [0.52, 1.36],
        [0.56, 1.42],
        [0.4, 1.36],
        [0.2, 1.1],
      ],
      12,
      0xffd34d,
    ),
    ...range(6, (i) =>
      ball(0.1, 1, [0xff8fc8, 0xfff2a8][i % 2]).translate(Math.cos(i * 1.047) * 0.7, 0.52, Math.sin(i * 1.047) * 0.7),
    ),
    P(face({ y: 0.58, z: 0.66, gap: 0.2, r: 0.07 }), {}),
  ]);
export const bubble = () => paint(new THREE.IcosahedronGeometry(1, 3), 0xd6f4ff, { jitter: 0 });
export const WARP = {
  hole: (c = 0x8a6bff) =>
    merge([
      ...range(12, (i) => {
        const a = (i / 12) * TAU;
        return P(LP.rock(0.3, i % 2 ? c : light(c, 0.4), { seed: i, flat: 0.8 }), {
          x: Math.cos(a) * 1.18,
          z: Math.sin(a) * 1.18,
          y: -0.05,
          ry: i,
        });
      }),
    ]),
  pipe: (c = 0x4fc46a) =>
    merge([
      lathe(
        [
          [0.98, 0],
          [1, 0.5],
          [1.22, 0.5],
          [1.24, 0.9],
          [1.0, 0.92],
          [0.98, 0.5],
          [0.96, 0.05],
        ],
        14,
        c,
        { top: light(c, 0.2) },
      ),
      ...range(7, (i) => ball(0.12, 0, 0xffe066).translate(Math.cos(i * 0.898) * 1.22, 0.7, Math.sin(i * 0.898) * 1.22)),
    ]),
  pot: (c = 0xe0764a) =>
    shade(
      lathe(
        [
          [0.8, 0],
          [1.16, 0.32],
          [1.2, 0.6],
          [1.02, 0.84],
          [1.16, 1],
          [1.16, 1.1],
          [0.95, 1.08],
          [0.9, 0.8],
          [0.95, 0.05],
        ],
        14,
        c,
      ),
      (x, y, z) =>
        y > 0.38 && y < 0.6 && Math.hypot(x, z) > 1.1
          ? Math.floor(((Math.atan2(z, x) / TAU + 1) * 14) % 14) % 2
            ? 0xfff0cf
            : 0x3fb8b0
          : null,
    ),
  mushroom: (c = 0xff6f9f) =>
    merge([
      lathe(
        [
          [0.92, 0],
          [0.96, 0.25],
          [1.42, 0.3],
          [1.5, 0.5],
          [1.32, 0.78],
          [1.04, 0.88],
          [0.98, 0.8],
          [0.94, 0.05],
        ],
        14,
        c,
      ),
      ...range(7, (i) =>
        P(ball(0.17, 0, 0xfff4e0), { x: Math.cos(i * 0.898) * 1.3, z: Math.sin(i * 0.898) * 1.3, y: 0.7, sy: 0.6 }),
      ),
    ]),
};
/** 소용돌이 원판 (빛남). 반지름 1 */
export const swirl = (c = 0xa98bff) => {
  const g = paint(new THREE.RingGeometry(0.02, 1, 24, 5).rotateX(-Math.PI / 2), c);
  return shade(
    g,
    (x, y, z) => {
      const r = Math.hypot(x, z);
      const k = Math.sin(Math.atan2(z, x) * 3 + r * 7);
      return k > 0.35 ? light(c, 0.65) : k > -0.3 ? c : dark(c, 0.45);
    },
    0,
  );
};
export const danceTile = (s = 1.5) => bevelBox(s * 0.95, 0.12, s * 0.95, 0.05, 0xffffff, { jitter: 0.01 });
export const speaker = (c = 0x5a4fa8) =>
  merge([
    bevelBox(0.9, 1.7, 0.7, 0.08, c),
    ...[
      [0.5, 0.31],
      [1.15, 0.22],
    ].map(([y, r]) =>
      merge([
        P(cyl(r, r, 0.08, 12, 0x2a2247), { y, z: 0.34, rx: Math.PI / 2 }),
        P(cyl(r * 0.55, r * 0.3, 0.1, 10, 0xffd34d), { y, z: 0.36, rx: Math.PI / 2 }),
      ]),
    ),
    box(0.6, 0.08, 0.05, 0x7dff9f).translate(0, 1.5, 0.35),
  ]);
export const photoCam = (c = 0xff7ab8) =>
  merge([
    ...range(3, (i) =>
      P(cyl(0.05, 0.06, 1.45, 5, 0xd9a066).translate(0, -1.4, 0), {
        y: 1.42,
        rz: Math.cos(i * 2.09 + 0.5) * 0.36,
        rx: Math.sin(i * 2.09 + 0.5) * 0.36,
      }),
    ),
    bevelBox(0.95, 0.64, 0.46, 0.08, c).translate(0, 1.4, 0),
    P(cyl(0.24, 0.24, 0.22, 12, 0x4a4380), { y: 1.7, z: 0.22, rx: Math.PI / 2 }),
    P(cyl(0.16, 0.16, 0.06, 12, 0x9fe8ff), { y: 1.7, z: 0.42, rx: Math.PI / 2 }),
    box(0.28, 0.14, 0.24, 0xffffff).translate(-0.24, 2.02, 0),
    ball(0.08, 0, 0xffe066).translate(0.32, 2.05, 0),
  ]);
export const photoSpot = (r = 1.3, c = 0xffb3d6) =>
  merge([
    cyl(r, r * 1.1, 0.12, 18, c),
    cyl(r * 0.82, r * 0.82, 0.05, 18, 0xffffff).translate(0, 0.12, 0),
    star(r * 0.5, 0.05, 0xffd34d)
      .rotateX(-Math.PI / 2)
      .translate(0, 0.2, 0),
  ]);

// ───────────────────────── 동물 ─────────────────────────
const blob = (r, c, at, o = {}) => P(ball(r, 1, c, { top: light(c, 0.3), ...o }), at);
export const CRITTER = {
  bunny: (c = 0xfff0e2) =>
    merge([
      blob(0.32, c, { y: 0.3, sz: 1.2 }),
      blob(0.25, c, { y: 0.56, z: 0.26 }),
      ...[-1, 1].map((s) =>
        P(merge([ball(0.09, 1, c), P(ball(0.055, 0, 0xffa8c0), { z: 0.05 })]), {
          x: s * 0.1,
          y: 0.92,
          z: 0.18,
          sy: 2.6,
          rz: -s * 0.14,
        }),
      ),
      blob(0.13, 0xffffff, { y: 0.36, z: -0.4 }),
      face({ y: 0.6, z: 0.46, gap: 0.11, r: 0.05 }),
      ...[-1, 1].map((s) => blob(0.1, c, { x: s * 0.2, y: 0.07, z: 0.16, sz: 1.5 })),
    ]),
  chick: (c = 0xffdb4d) =>
    merge([
      blob(0.32, c, { y: 0.33 }),
      blob(0.23, c, { y: 0.66, z: 0.08 }),
      P(cone(0.08, 0.18, 4, 0xff8f3a), { y: 0.63, z: 0.28, rx: Math.PI / 2 }),
      ...[-1, 1].map((s) => P(ball(0.17, 0, light(c, 0.2)), { x: s * 0.3, y: 0.36, sx: 0.4, sy: 0.7 })),
      face({ y: 0.72, z: 0.27, gap: 0.1, r: 0.045, smile: false }),
      ...[-1, 1].map((s) => box(0.09, 0.05, 0.17, 0xff8f3a).translate(s * 0.12, 0, 0.06)),
      P(cone(0.05, 0.16, 4, c), { y: 0.86, z: 0.02, rx: -0.4 }),
    ]),
  crab: (c = 0xff6f5e) =>
    merge([
      P(ball(0.34, 1, c, { top: light(c, 0.3) }), { y: 0.3, sx: 1.25, sy: 0.65 }),
      ...[-1, 1].flatMap((s) => [
        P(cyl(0.03, 0.03, 0.2, 4, c), { x: s * 0.13, y: 0.45, z: 0.1 }),
        P(ball(0.085, 1, 0xffffff), { x: s * 0.13, y: 0.7, z: 0.1 }),
        P(ball(0.05, 0, 0x2a2247), { x: s * 0.13, y: 0.71, z: 0.17 }),
        P(ball(0.17, 0, light(c, 0.12)), { x: s * 0.5, y: 0.42, z: 0.26, sz: 1.3 }),
        P(cone(0.08, 0.2, 4, light(c, 0.12)), { x: s * 0.46, y: 0.48, z: 0.42, rx: 1.2 }),
        ...range(3, (i) => P(cyl(0.03, 0.04, 0.34, 4, dark(c, 0.12)), { x: s * 0.52, y: 0.0, z: (i - 1) * 0.18, rz: s * 0.75 })),
      ]),
      P(face({ y: 0.34, z: 0.34, gap: 0.1, r: 0.001, cheek: null }), {}),
    ]),
  squirrel: (c = 0xd9824a) =>
    merge([
      blob(0.27, c, { y: 0.32, sy: 1.2 }),
      blob(0.17, 0xffe6cc, { y: 0.3, z: 0.16, sy: 1.2 }),
      blob(0.23, c, { y: 0.7, z: 0.08 }),
      ...[-1, 1].map((s) => cone(0.07, 0.17, 4, c).translate(s * 0.12, 0.85, 0.04)),
      ...range(4, (i) => blob(0.19 + i * 0.02, light(c, i * 0.09), { y: 0.25 + i * 0.2, z: -0.3 - Math.sin(i * 0.9) * 0.1 })),
      face({ y: 0.72, z: 0.27, gap: 0.1, r: 0.05 }),
      P(ball(0.08, 0, 0x8a5a3c), { y: 0.42, z: 0.32 }),
    ]),
  frog: (c = 0x5fc96a) =>
    merge([
      P(ball(0.36, 1, c, { top: light(c, 0.35) }), { y: 0.28, sy: 0.72, sz: 1.1 }),
      P(ball(0.24, 1, 0xf2ffd8), { y: 0.24, z: 0.2, sy: 0.7 }),
      ...[-1, 1].flatMap((s) => [
        P(ball(0.13, 1, c), { x: s * 0.17, y: 0.55, z: 0.14 }),
        P(ball(0.075, 1, 0x2a2247), { x: s * 0.17, y: 0.57, z: 0.23, sz: 0.6 }),
        P(ball(0.026, 0, 0xffffff), { x: s * 0.19, y: 0.61, z: 0.28 }),
        P(ball(0.17, 0, dark(c, 0.08)), { x: s * 0.33, y: 0.13, z: -0.08, sz: 1.5, sy: 0.7 }),
        P(ball(0.05, 0, 0xffa8c0), { x: s * 0.24, y: 0.36, z: 0.31, sy: 0.6 }),
      ]),
    ]),
  ladybug: (c = 0xff5a5a) => {
    const g = shade(P(ball(0.36, 2, c), { y: 0.22, sy: 0.72 }), (x, y, z) => {
      if (Math.abs(x) < 0.02) return 0x2a2247;
      for (const [a, b] of [
        [0.17, 0.08],
        [-0.17, 0.08],
        [0.2, -0.16],
        [-0.2, -0.16],
      ])
        if (Math.hypot(x - a, z - b) < 0.09 && y > 0.25) return 0x2a2247;
      return y < 0.06 ? 0x2a2247 : null;
    });
    return merge([
      g,
      P(ball(0.2, 1, 0x3a3358), { y: 0.24, z: 0.32 }),
      ...[-1, 1].flatMap((s) => [
        P(ball(0.065, 1, 0xffffff), { x: s * 0.1, y: 0.3, z: 0.47 }),
        P(ball(0.035, 0, 0x2a2247), { x: s * 0.1, y: 0.3, z: 0.53 }),
        P(cyl(0.012, 0.012, 0.2, 3, 0x3a3358), { x: s * 0.06, y: 0.4, z: 0.36, rz: -s * 0.4 }),
        ball(0.035, 0, 0xffd34d).translate(s * 0.14, 0.6, 0.36),
      ]),
    ]);
  },
  penguin: (c = 0x4a5fa8) =>
    merge([
      blob(0.32, c, { y: 0.38, sy: 1.25 }),
      P(ball(0.25, 1, 0xffffff), { y: 0.36, z: 0.12, sy: 1.25 }),
      P(cone(0.07, 0.16, 4, 0xffa53a), { y: 0.58, z: 0.28, rx: Math.PI / 2 }),
      ...[-1, 1].flatMap((s) => [
        P(ball(0.15, 0, c), { x: s * 0.33, y: 0.4, sx: 0.35, sy: 1.4, rz: s * 0.3 }),
        box(0.14, 0.05, 0.2, 0xffa53a).translate(s * 0.13, 0, 0.1),
      ]),
      face({ y: 0.66, z: 0.27, gap: 0.1, r: 0.045, smile: false }),
    ]),
  mouse: (c = 0xb8a6d8) =>
    merge([
      blob(0.26, c, { y: 0.24, sz: 1.35 }),
      P(ball(0.05, 0, 0xff8fae), { y: 0.26, z: 0.38 }),
      ...[-1, 1].map((s) =>
        P(merge([P(ball(0.13, 1, c), { sz: 0.4 }), P(ball(0.08, 1, 0xffb8cc), { z: 0.04, sz: 0.4 })]), {
          x: s * 0.17,
          y: 0.5,
          z: 0.08,
        }),
      ),
      face({ y: 0.34, z: 0.29, gap: 0.1, r: 0.045, smile: false }),
      P(cyl(0.02, 0.035, 0.45, 4, 0xff9ab8), { y: 0.16, z: -0.3, rx: -1.1 }),
    ]),
};
export const fish = (c = 0xff9a4a) =>
  merge([
    P(ball(0.34, 1, c, { top: light(c, 0.3) }), { sx: 0.55, sy: 0.75, sz: 1.35 }),
    P(
      extrude(
        [
          [0, 0],
          [0.3, 0.26],
          [0.22, 0],
          [0.3, -0.26],
        ],
        0.06,
        light(c, 0.35),
      ),
      { ry: Math.PI / 2, z: -0.36 },
    ),
    P(
      extrude(
        [
          [-0.16, 0],
          [0.16, 0],
          [-0.1, 0.2],
        ],
        0.05,
        light(c, 0.35),
      ),
      { ry: Math.PI / 2, y: 0.22 },
    ),
    ...[-1, 1].flatMap((s) => [
      P(ball(0.075, 1, 0xffffff), { x: s * 0.14, y: 0.08, z: 0.26 }),
      P(ball(0.04, 0, 0x2a2247), { x: s * 0.19, y: 0.08, z: 0.29 }),
    ]),
  ]);
const wing = (c) => {
  const pts = [
    [0, 0],
    [0.12, 0.26],
    [0.36, 0.3],
    [0.38, 0.08],
    [0.2, -0.02],
    [0.28, -0.2],
    [0.1, -0.24],
  ];
  return P(extrude(pts, 0.02, c), { rx: -Math.PI / 2 });
};
/** 나비 날개 한쪽(+X). 반대쪽은 sx=-1 대신 z축으로 뒤집어 쓴다 */
export const butterflyWing = (c = 0xff9fd6) =>
  shade(wing(c), (x, y, z) => (Math.hypot(x - 0.25, z + 0.17) < 0.1 ? 0xfff2a8 : null));

// ───────────────────────── 아기 슬라임 ─────────────────────────
export function babyBody(c = 0x5fe0b8) {
  const g = new THREE.IcosahedronGeometry(0.36, 3);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / 0.36;
    const flat = y < 0 ? 0.62 : 1.02;
    const wide = 1 + 0.12 * (1 - Math.max(0, y)) - 0.16 * Math.max(0, y) ** 2;
    p.setXYZ(i, p.getX(i) * wide, y * 0.36 * flat + (y > 0.8 ? (y - 0.8) * 0.45 : 0) + 0.23, p.getZ(i) * wide);
  }
  const body = paint(g, c, { top: light(c, 0.5), topMix: 0.9, jitter: 0.02 });
  const shine = P(ball(0.07, 1, 0xffffff, { jitter: 0 }), { x: -0.14, y: 0.47, z: 0.2, sx: 1.3, sz: 0.4, ry: -0.6 });
  return merge([body, shine]);
}
export const babyFace = () => face({ y: 0.27, z: 0.36, gap: 0.13, r: 0.062 });
export const BABY_HAT = [
  () =>
    merge([
      cyl(0.018, 0.025, 0.14, 4, 0x5fae4a),
      P(ball(0.09, 0, 0x8fe35c), { x: 0.08, y: 0.16, sy: 0.35, rz: 0.4 }),
      P(ball(0.09, 0, 0x7ad04e), { x: -0.08, y: 0.16, sy: 0.35, rz: -0.4 }),
    ]),
  () =>
    merge([
      P(cone(0.1, 0.17, 4, 0xff6f9f), { x: 0.09, rz: 1.57 }),
      P(cone(0.1, 0.17, 4, 0xff6f9f), { x: -0.09, rz: -1.57 }),
      ball(0.055, 0, 0xffe066),
    ]).translate(0, 0.05, 0),
  () =>
    merge([cone(0.13, 0.28, 7, 0x5fa8ff), ball(0.055, 0, 0xffe066).translate(0, 0.29, 0), cyl(0.14, 0.14, 0.04, 8, 0xffffff)]),
  () =>
    merge([
      ...range(5, (i) => ball(0.055, 0, 0xffffff).translate(Math.cos(i * 1.257) * 0.08, 0.05, Math.sin(i * 1.257) * 0.08)),
      ball(0.05, 0, 0xffd34d).translate(0, 0.08, 0),
    ]),
  () =>
    merge([
      cyl(0.11, 0.11, 0.07, 6, 0xffd34d),
      ...range(3, (i) => cone(0.045, 0.12, 4, 0xffe680).translate(Math.cos(i * 2.09) * 0.08, 0.06, Math.sin(i * 2.09) * 0.08)),
    ]),
];
export const nest = (c = 0xd9a066) => {
  const n = 22;
  const twigs = range(n * 3, (i) => {
    const a = (i / n) * TAU + (i % 3) * 0.1;
    const k = Math.floor(i / n);
    return P(cyl(0.07, 0.09, 1.05, 5, [c, light(c, 0.2), dark(c, 0.12)][i % 3], { seed: i }).translate(0, -0.52, 0), {
      x: Math.cos(a) * (1.75 + k * 0.1),
      z: Math.sin(a) * (1.75 + k * 0.1),
      y: 0.12 + k * 0.2,
      ry: -a,
      rx: Math.PI / 2 + (i % 5) * 0.06 - 0.12,
    });
  });
  const post = merge([cyl(0.08, 0.1, 2.3, 6, 0x9a6a44), P(bevelBox(1.5, 0.8, 0.14, 0.05, 0xfff1d0), { y: 2.05 })]).translate(
    0,
    0,
    -2.1,
  );
  const sign = P(merge([P(babyBody(0xff9fc8), { sz: 0.25 }), P(face({ y: 0.27, z: 0.1, gap: 0.13, r: 0.055 }), {})]), {
    y: 2.14,
    z: -2.02,
  });
  return merge([
    ...twigs,
    cyl(1.7, 1.8, 0.12, 14, 0xffe9b8),
    ...range(5, (i) =>
      P(ball(0.5, 1, [0xffd6e6, 0xd6f0ff, 0xfff4c4][i % 3]), {
        x: Math.cos(i * 1.257) * 0.95,
        z: Math.sin(i * 1.257) * 0.95,
        y: 0.16,
        sy: 0.32,
      }),
    ),
    post,
    sign,
  ]);
};

// ───────────────────────── 미니게임 ─────────────────────────
export const startPad = (c = 0xffc93c) =>
  shade(merge([cyl(1.5, 1.7, 0.12, 20, c), cyl(1.18, 1.18, 0.05, 20, 0xfffaf0).translate(0, 0.12, 0)]), (x, y, z) => {
    const r = Math.hypot(x, z);
    return r > 1.2 && y > 0.1 ? (Math.floor(((Math.atan2(z, x) / TAU + 1) * 10) % 10) % 2 ? 0xffffff : c) : null;
  });
export const ICON = {
  ring: () => P(paint(new THREE.TorusGeometry(0.5, 0.14, 6, 14), 0xffd34d), {}),
  target: () =>
    merge(
      [0xff5f7e, 0xffffff, 0xff5f7e].map((c, i) =>
        P(cyl(0.6 - i * 0.2, 0.6 - i * 0.2, 0.12 + i * 0.05, 14, c), { rx: Math.PI / 2, z: -0.06 }),
      ),
    ),
  whack: () =>
    P(
      merge([
        cyl(0.09, 0.09, 0.8, 6, 0xd9a066),
        P(cyl(0.28, 0.28, 0.75, 8, 0xff6b8a).translate(0, -0.37, 0), { y: 0.85, rz: Math.PI / 2 }),
      ]),
      { y: -0.55, rz: -0.5 },
    ),
  catch: () =>
    merge([
      P(ball(0.45, 1, 0xff5a5a, { top: 0xff9a8a }), { sy: 0.92 }),
      cyl(0.03, 0.04, 0.25, 4, 0x7a5140).translate(0, 0.38, 0),
      P(ball(0.15, 0, 0x7ad04e), { x: 0.16, y: 0.52, sy: 0.4 }),
    ]),
  memory: () =>
    merge([
      P(ball(0.2, 1, 0xffffff), { x: -0.24, y: -0.4, sx: 1.25 }),
      P(ball(0.2, 1, 0xffffff), { x: 0.34, y: -0.28, sx: 1.25 }),
      box(0.07, 0.9, 0.07, 0xffffff).translate(-0.06, -0.38, 0),
      box(0.07, 0.9, 0.07, 0xffffff).translate(0.52, -0.26, 0),
      P(box(0.68, 0.18, 0.09, 0xffffff), { x: 0.23, y: 0.42, rz: 0.2 }),
    ]),
  hide: () =>
    merge([
      P(bush({ berry: null }), { s: 0.7, y: -0.45 }),
      P(face({ y: 0.05, z: 0.45, gap: 0.16, r: 0.09, cheek: null, smile: false }), {}),
    ]),
  bowling: () => P(pin(), { s: 0.95, y: -0.65 }),
  coins: () =>
    merge([
      cyl(0.5, 0.5, 0.14, 12, 0xffb52e)
        .translate(0, -0.07, 0)
        .rotateX(Math.PI / 2),
      star(0.28, 0.2, 0xffe680),
    ]),
  ball: () => BALL.soccer().scale(0.5, 0.5, 0.5),
};
export const iconPost = (c = 0xffc93c) =>
  merge([cyl(0.08, 0.1, 1.7, 6, 0xffffff), cyl(0.24, 0.3, 0.14, 8, c), cyl(0.2, 0.08, 0.14, 8, c).translate(0, 1.66, 0)]);
export const raceRing = (r = 2.1) =>
  shade(
    paint(new THREE.TorusGeometry(r, 0.17, 6, 26), 0xffffff),
    (x, y) => (Math.floor(((Math.atan2(y, x) / TAU + 1) * 13) % 13) % 2 ? 0xffffff : 0xbfb4e8),
    0,
  );
export const arrow = (c = 0xffe066) =>
  extrude(
    [
      [0, -0.6],
      [0.5, 0],
      [0.2, 0],
      [0.2, 0.55],
      [-0.2, 0.55],
      [-0.2, 0],
      [-0.5, 0],
    ],
    0.2,
    c,
    { bevel: 0.05 },
  );
/** 과녁. 원점 = 과녁 중심 */
export const target = (r = 0.8) =>
  merge(
    [
      [r, 0xff5f7e],
      [r * 0.76, 0xffffff],
      [r * 0.52, 0x5fb8ff],
      [r * 0.28, 0xffe066],
    ].map(([q, c], i) => P(cyl(q, q, 0.14 + i * 0.05, 16, c), { rx: Math.PI / 2, z: -0.07 })),
  );
export const targetPost = (h) => merge([cyl(0.07, 0.09, h, 6, 0xd9a066), cyl(0.4, 0.5, 0.12, 8, 0x8f86c4)]);
export const mound = (c = 0xa9764f) =>
  merge([
    lathe(
      [
        [1.02, 0],
        [0.86, 0.2],
        [0.64, 0.24],
        [0.58, 0.1],
        [0.0001, 0.06],
      ],
      12,
      c,
      { jitter: 0.1 },
    ),
    ...range(6, (i) => P(LP.rock(0.12, dark(c, 0.15), { seed: i }), { x: Math.cos(i) * 0.9, z: Math.sin(i) * 0.9, y: 0.02 })),
  ]);
export const mole = (c = 0xb07ce0) =>
  merge([
    P(ball(0.48, 2, c, { top: light(c, 0.35), jitter: 0.03 }), { y: 0.45, sy: 1.15 }),
    P(ball(0.27, 1, light(c, 0.65)), { y: 0.42, z: 0.28, sy: 0.8, sz: 0.7 }),
    P(ball(0.09, 1, 0xff7a9a), { y: 0.56, z: 0.5 }),
    face({ y: 0.7, z: 0.41, gap: 0.17, r: 0.07, cheek: 0xff9ab8, smile: false }),
    box(0.09, 0.11, 0.04, 0xffffff).translate(-0.05, 0.29, 0.48),
    box(0.09, 0.11, 0.04, 0xffffff).translate(0.05, 0.29, 0.48),
    ...[-1, 1].map((s) => P(ball(0.13, 0, light(c, 0.4)), { x: s * 0.46, y: 0.3, z: 0.2 })),
  ]);
export const helmet = (c = 0xffd34d) =>
  merge([
    P(paint(new THREE.SphereGeometry(0.46, 10, 5, 0, TAU, 0, Math.PI / 2), c), { y: 0.8, sy: 0.8 }),
    cyl(0.54, 0.54, 0.06, 12, light(c, 0.3)).translate(0, 0.78, 0),
    P(cyl(0.12, 0.12, 0.1, 8, 0xffffff), { y: 0.96, z: 0.38, rx: 1.2 }),
  ]);
export const FALL = {
  star: (c) => star(0.5, 0.2, c ?? 0xffe14a),
  apple: () => ICON.catch(),
  orange: () => merge([ball(0.44, 1, 0xffa53a, { top: 0xffd27a }), P(ball(0.13, 0, 0x7ad04e), { y: 0.46, x: 0.1, sy: 0.4 })]),
  acorn: () =>
    merge([
      P(ball(0.36, 1, 0xd99a5a, { top: 0xf0bf86 }), { sy: 1.2, y: -0.08 }),
      P(ball(0.4, 1, 0x8a5a3c), { y: 0.22, sy: 0.55 }),
      cyl(0.04, 0.05, 0.18, 4, 0x6b4a3a).translate(0, 0.4, 0),
    ]),
  candy: () =>
    merge([
      shade(ball(0.34, 2, 0xff8fc8), (x) => (Math.sin(x * 14) > 0 ? 0xffffff : 0xff7ab8)),
      P(cone(0.24, 0.3, 5, 0xffe066), { x: 0.52, rz: 1.57 }),
      P(cone(0.24, 0.3, 5, 0xffe066), { x: -0.52, rz: -1.57 }),
    ]),
  snow: () => merge([ball(0.42, 1, 0xdff4ff, { top: 0xffffff })]),
  gem: (c = 0x5fd0ff) => P(paint(new THREE.OctahedronGeometry(0.5), c, { top: light(c, 0.7), jitter: 0.14 }), { sy: 1.15 }),
  coconut: () => BALL.coconut().scale(0.42, 0.42, 0.42),
};
export const drumPad = (r = 1.2) =>
  shade(
    cyl(r, r * 1.08, 0.2, 18, 0xffffff, { jitter: 0.01 }),
    (x, y, z) => (y < 0.19 ? 0xd8d0ee : Math.hypot(x, z) > r * 0.6 ? 0xe9e6ff : 0xffffff),
    0,
  );
export function pin(c = 0xff5f7e) {
  const g = lathe(
    [
      [0.17, 0],
      [0.24, 0.12],
      [0.3, 0.42],
      [0.24, 0.72],
      [0.14, 0.92],
      [0.13, 1.02],
      [0.19, 1.16],
      [0.19, 1.3],
      [0.1, 1.42],
      [0.0001, 1.45],
    ],
    10,
    0xfffaf2,
    { jitter: 0.02 },
  );
  shade(g, (x, y) => (y > 0.76 && y < 0.95 ? c : null), 0.02, true);
  return merge([g, face({ y: 1.24, z: 0.17, gap: 0.07, r: 0.03, cheek: 0xff9ab8 })]);
}
export const lane = (w, l, c = 0xe9c48a) => {
  const n = Math.max(4, Math.round(w / 0.55));
  const boards = range(n, (i) =>
    box(w / n - 0.03, 0.1, l, i % 2 ? c : light(c, 0.2), { seed: i }).translate(((i + 0.5) / n - 0.5) * w, 0, 0),
  );
  return merge([...boards, ...[-1, 1].map((s) => bevelBox(0.26, 0.34, l, 0.07, 0xff8fa8).translate(s * (w / 2 + 0.16), 0, 0))]);
};
export const snowman = () =>
  merge([
    ball(0.95, 2, 0xe4f3ff, { top: 0xffffff }).translate(0, 0.8, 0),
    ball(0.68, 2, 0xe4f3ff, { top: 0xffffff }).translate(0, 2.05, 0),
    P(face({ y: 2.15, z: 0.62, gap: 0.24, r: 0.09 }), {}),
    P(cone(0.11, 0.5, 6, 0xff8f3a), { y: 2.05, z: 0.62, rx: Math.PI / 2 }),
    cyl(0.58, 0.58, 0.06, 12, 0x4a4380).translate(0, 2.55, 0),
    cyl(0.36, 0.4, 0.5, 12, 0x4a4380).translate(0, 2.58, 0),
    cyl(0.41, 0.41, 0.12, 12, 0xff6b8a).translate(0, 2.62, 0),
    P(paint(new THREE.TorusGeometry(0.6, 0.13, 5, 14), 0xff6b8a), { y: 1.55, rx: Math.PI / 2 }),
    bevelBox(0.22, 0.6, 0.12, 0.03, 0xff6b8a).translate(0.3, 0.98, 0.72),
    ...range(3, (i) => ball(0.075, 0, 0x4a4380).translate(0, 0.5 + i * 0.3, 0.93 - Math.abs(i - 1) * 0.05)),
    ...[-1, 1].map((s) => P(cyl(0.035, 0.05, 1, 4, 0x8a5a3c), { x: s * 0.82, y: 1.15, rz: -s * 0.95 })),
  ]);
/** 음표 */
export const noteMark = (c = 0xffffff) =>
  merge([
    P(ball(0.17, 1, c, { jitter: 0 }), { x: -0.1, sx: 1.2, sy: 0.85 }),
    box(0.06, 0.62, 0.06, c).translate(0.08, 0, 0),
    P(box(0.26, 0.1, 0.06, c), { x: 0.18, y: 0.5, rz: -0.5 }),
  ]);
/** 위로 부는 바닥 송풍기 */
export const fanFloor = (r = 1.3, c = 0x5fb8ff) => {
  const bars = range(4, (i) =>
    box(0.06, 0.06, r * 1.9, 0xf4f0ff)
      .rotateY((i * Math.PI) / 4)
      .translate(0, 0.5, 0),
  );
  return merge([
    lathe(
      [
        [r * 1.28, 0],
        [r * 1.2, 0.42],
        [r * 1.06, 0.56],
        [r * 0.96, 0.5],
        [r * 0.96, 0.1],
      ],
      18,
      c,
      { top: light(c, 0.35) },
    ),
    cyl(r * 0.96, r * 0.96, 0.05, 18, 0x3a3560),
    ...bars,
    ...range(6, (i) => ball(0.12, 0, 0xffe066).translate(Math.cos(i * 1.047) * r * 1.22, 0.28, Math.sin(i * 1.047) * r * 1.22)),
  ]);
};
export const fallRing = () => paint(new THREE.RingGeometry(0.78, 1, 20).rotateX(-Math.PI / 2), 0xffffff, { jitter: 0 });
export const miniFlag = (c = 0xff6b8a) =>
  merge([
    cyl(0.035, 0.05, 1.3, 5, 0xffffff),
    extrude(
      [
        [0, 0],
        [0.62, -0.2],
        [0, -0.42],
      ],
      0.05,
      c,
    ).translate(0.03, 1.26, 0),
    ball(0.07, 0, 0xffe066).translate(0, 1.32, 0),
  ]);
export const backStop = (w, c = 0x8a6bff) =>
  merge([
    bevelBox(w + 0.6, 1.5, 0.4, 0.1, c),
    ...range(5, (i) => star(0.28, 0.08, i % 2 ? 0xffe066 : 0xffffff).translate(((i + 0.5) / 5 - 0.5) * w, 0.9, 0.24)),
  ]);
export const coinJet = (c = 0xffc93c) =>
  merge([
    lathe(
      [
        [0.95, 0],
        [0.8, 0.3],
        [0.5, 0.55],
        [0.62, 0.95],
        [0.72, 1.1],
        [0.5, 1.05],
        [0.4, 0.6],
      ],
      12,
      0x8a6bff,
      { top: 0xb79bf5 },
    ),
    ...range(6, (i) =>
      star(0.17, 0.07, c)
        .rotateY(Math.PI / 2 - i * 1.047)
        .translate(Math.cos(i * 1.047) * 0.78, 0.38, Math.sin(i * 1.047) * 0.78),
    ),
    paint(new THREE.TorusGeometry(0.66, 0.08, 5, 14).rotateX(Math.PI / 2).translate(0, 1.06, 0), c),
  ]);
