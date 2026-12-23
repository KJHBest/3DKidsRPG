// 동화 마을: 순한 기구들과 찻주전자 집, 펼친 동화책
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { avenue, benches, facing, groves, lamps, planters } from './decor.js';
import { CREAM, GOLD, TAU, frame, lathe, pane, pennant, range, shade, star } from './shapes.js';
import { ROADS, VILLAGE } from './layout.js';

const { place, merge, cyl, cone, ico, box, bevelBox, torus, paint } = LP;
const [X, Z] = [VILLAGE.x, VILLAGE.z];

/** 찻주전자 집 (앞 +Z). 높이 13m */
function teapotHouse() {
  const body = lathe(
    [
      [4.2, 0],
      [5.6, 1.2],
      [6.6, 3.4],
      [6.3, 5.6],
      [4.8, 7.4],
      [3.4, 8.1],
    ],
    18,
    0xffb9ce,
  );
  shade(body, (x, y) => (y > 3.2 && y < 4.7 ? 0xfff1de : null), 0.03, true);
  const std = [
    body,
    cyl(3.9, 3.9, 0.5, 18, GOLD).translate(0, 8, 0),
    lathe(
      [
        [3.7, 8.4],
        [3.1, 9.6],
        [1.4, 10.6],
        [0.4, 10.8],
      ],
      18,
      0x8fd2ee,
    ),
    ico(0.95, 1, GOLD).translate(0, 11.4, 0),
    cyl(5, 5.4, 0.35, 18, CREAM),
    // 손잡이와 주둥이
    place(torus(2.6, 0.55, 8, 16, 0x8fd2ee), { x: -6.9, y: 4.6 }),
    ...range(6, (i) =>
      place(cyl(0.95 - i * 0.09, 1.1 - i * 0.09, 1.25, 10, 0x8fd2ee), { x: 5.6 + i * 0.75, y: 2.4 + i * 0.95, rz: -0.75 }),
    ),
    frame(2.1, 3.3, CREAM, { y: 0.35, z: 5.9 }),
    frame(1.4, 1.8, CREAM, { x: -3.4, y: 5.1, z: 4.95, ry: -0.6 }),
    frame(1.4, 1.8, CREAM, { x: 3.4, y: 5.1, z: 4.95, ry: 0.6 }),
    box(3, 0.3, 1.6, 0xd8a5e0).translate(0, 0, 6.6),
    place(pennant(2.4, 0xff7f9f, 1), { y: 12 }),
  ];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU + 0.3;
    std.push(ico(0.42, 0, i % 2 ? 0xffe06a : 0xff8fc0).translate(Math.sin(a) * 6.5, 3.9, Math.cos(a) * 6.5));
  }
  const glow = [
    pane(2.1, 3.3, 0xffc878, { y: 0.35, z: 6.06 }),
    pane(1.4, 1.8, 0xffe39a, { x: -3.49, y: 5.1, z: 5.08, ry: -0.6 }),
    pane(1.4, 1.8, 0xffe39a, { x: 3.49, y: 5.1, z: 5.08, ry: 0.6 }),
  ];
  return { std: merge(std), glow: merge(glow), w: 11, d: 10.5, h: 8 };
}

/** 집채만 한 동화책: 펼친 종이 위로 성과 숲이 솟는다 (앞 +Z) */
function popupBook() {
  const page = (s) => place(bevelBox(8.4, 0.7, 11, 0.15, 0xfff4e2), { x: s * 4.2, y: 0.35, rz: s * 0.1 });
  const parts = [page(-1), page(1), place(bevelBox(18, 0.4, 12, 0.1, 0x6f5fd0), { y: 0 })];
  const card = (pts, color, x, z, d = 0.35) => LP.extrude(pts, d, color, { bevel: 0.05 }).translate(x, 1, z);
  const spike = (w, h) => [
    [-w, 0],
    [w, 0],
    [w, h * 0.6],
    [0, h],
    [-w, h * 0.6],
  ];
  parts.push(
    card(spike(2, 9), 0xff9fc0, 0, -3),
    card(spike(1.4, 6.6), 0x8fd2ee, -3.2, -2.4),
    card(spike(1.4, 6.6), 0xffd76a, 3.2, -2.4),
  );
  parts.push(
    card(
      [
        [-7.4, 0],
        [7.4, 0],
        [6.6, 2.6],
        [4.8, 1.6],
        [3, 3],
        [1, 1.7],
        [-1.4, 2.9],
        [-3.6, 1.6],
        [-5.6, 3.1],
      ],
      0x72c79a,
      0,
      -0.6,
    ),
  );
  parts.push(
    card(
      [
        [-7.8, 0],
        [7.8, 0],
        [7, 1.3],
        [4, 0.8],
        [1.5, 1.6],
        [-2, 0.8],
        [-5.4, 1.7],
      ],
      0xa7e08f,
      0,
      1.4,
    ),
  );
  for (const x of [-5.6, 5.4])
    parts.push(
      card(
        [
          [-0.25, 0],
          [0.25, 0],
          [0.25, 1.6],
          [1.4, 1.6],
          [0, 4.6],
          [-1.4, 1.6],
          [-0.25, 1.6],
        ],
        0x4fae8c,
        x,
        0.4,
      ),
    );
  parts.push(place(star(0.8, 0.35, GOLD), { y: 10.6, z: -2.8 }));
  return merge(parts);
}

/** 집만 한 버섯 */
function giantMushroom(h, r, cap, seed) {
  const std = [
    lathe(
      [
        [r * 0.42, 0],
        [r * 0.32, h * 0.3],
        [r * 0.28, h * 0.62],
        [r * 0.4, h * 0.72],
      ],
      12,
      0xfff1de,
    ),
    lathe(
      [
        [r * 0.35, h * 0.68],
        [r * 0.96, h * 0.6],
        [r, h * 0.68],
        [r * 0.86, h * 0.84],
        [r * 0.5, h * 0.96],
        [0, h],
      ],
      16,
      cap,
    ),
  ];
  const R = LP.rng(seed);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + R();
    const k = R.range(0.35, 0.8);
    const y = h * (0.99 - k * k * 0.28);
    std.push(
      ico(r * 0.13 * R.range(0.7, 1.3), 1, 0xfff6ea)
        .scale(1, 0.5, 1)
        .translate(Math.sin(a) * r * k, y, Math.cos(a) * r * k),
    );
  }
  return {
    cap: merge(std),
    collider: merge([cyl(r * 0.33, r * 0.42, h * 0.7, 8, 0), cyl(r * 0.6, r * 0.95, h * 0.25, 12, 0).translate(0, h * 0.68, 0)]),
  };
}

export function buildVillage(b) {
  const T = b.toy;
  b.ride.carousel({
    id: 'carousel',
    landmark: false,
    label: '꿈나라 회전목마',
    x: X,
    z: Z - 2,
    ry: Math.PI / 2,
    animals: ['unicorn', 'swan', 'bunny', 'horse'],
    r: 5.4,
    quest: 'ride',
    colors: [0xff8fb8, CREAM],
    trim: GOLD,
  });
  const cup = { x: X - 25, z: Z - 18 };
  b.ride.teacups({
    id: 'teacups',
    landmark: false,
    label: '빙글 찻잔',
    ...cup,
    ry: facing([cup.x, cup.z], [X, Z]),
    quest: 'ride',
  });
  b.ride.coaster({
    id: 'caterpillar',
    landmark: false,
    label: '애벌레 꼬마 열차',
    car: 'caterpillar',
    cars: 4,
    side: 'left',
    vMax: 12,
    coins: 14,
    pillarEvery: 15,
    quest: 'ride',
    path: [
      [-121, 3, 117],
      [-121, 3, 131],
      [-125, 6, 142],
      [-135, 8, 143],
      [-143, 5, 134],
      [-141, 4, 122],
      [-134, 7, 112],
      [-140, 8.5, 101],
      [-148, 5, 93],
      [-146, 3.6, 83],
      [-137, 3.4, 81],
      [-131, 4.4, 91],
      [-127, 3.4, 103],
    ],
    stationColors: { deck: 0xffe6c8, trim: 0xf08fb4, side: 0xc79be6, ramp: 0xffd9a8 },
  });
  const pot = { x: X + 4, z: Z + 29 };
  const house = teapotHouse();
  const at = { ...pot, y: b.heightAt(pot.x, pot.z), ry: Math.PI - 0.15 };
  b.add(place(house.std, at), {
    collider: place(merge([cyl(5.8, 5.8, 8, 14, 0), cone(3.6, 3, 10, 0).translate(0, 8, 0)]), at),
    far: true,
  });
  b.add(place(house.glow, at), { mat: 'softglow', collide: false, cast: false });
  b.animate((dt, t, g) => {
    if (Math.random() > dt * 5 || g.player.pos.distanceTo(new THREE.Vector3(pot.x, 3, pot.z)) > 80) return;
    g.particles.burst({
      puff: true,
      pos: new THREE.Vector3(pot.x - 9.6, 10.4, pot.z + 1),
      colors: [0xffffff, 0xffe0ec],
      count: 1,
      radius: 0.3,
      speed: 0.6,
      up: 1,
      gravity: 2.4,
      size: 0.5,
      grow: 1.6,
      glow: 1,
      life: 2.6,
    });
  });

  b.prop(popupBook(), { x: X + 27, z: Z + 26, ry: Math.PI + 0.62 }, { far: true });
  for (const [x, z, h, r, c, i] of [
    [X - 26, Z + 9, 9, 5, 0xff7f8f, 1],
    [X - 31, Z + 3, 5.4, 3, 0xb48cf0, 2],
    [X + 14, Z - 27, 7, 4, 0x6fc2ee, 3],
    [X + 19.5, Z - 29, 4, 2.4, 0xffb45c, 4],
  ]) {
    const m = giantMushroom(h, r, c, i);
    const q = { x, z, y: b.heightAt(x, z) - 0.1 };
    b.add(place(m.cap, q), { collider: place(m.collider, q) });
  }
  T.xylophone({ x: X + 17, z: Z + 10, ry: -Math.PI / 2 + 0.3, song: 'up', coins: 8 });
  b.ride.swing({ id: 'swing', quest: 'ride', label: '사탕 그네', x: X - 9, z: Z - 23, ry: 0.4, color: 0xff8fb8, trim: GOLD });
  T.hideSeek({ x: X + 6, z: Z - 21, ry: 0.05, quest: 'game', bush: 0x6fc79a, berry: 0xff8fb8, title: '덤불 숨바꼭질' });
  T.flowerBed({ x: X + 24, z: Z - 8, flower: 'tulip', any: true });
  T.many('trampoline', [[X - 13, Z + 24]], { color: 0xb79bff });
  T.many(
    'critter',
    [
      [X + 30, Z + 6],
      [X - 14, Z + 36],
    ],
    { kind: 'bunny' },
  );
  T.critter({ x: X - 38, z: Z - 6, kind: 'chick' });
  T.butterflies({ x: X + 20, z: Z - 18 });
  T.many(
    'bush',
    [
      [X + 11, Z + 34],
      [X + 13, Z + 32],
      [X - 20, Z + 14],
      [X - 5, Z - 32],
      [X + 35, Z + 20],
      [X + 34, Z - 14],
    ],
    { flowers: true },
  );
  T.many(
    'crate',
    [
      [X + 9, Z + 15],
      [X + 10.3, Z + 14.4],
      [X - 12, Z - 15],
    ],
    { look: 'candy' },
  );
  T.baby({ x: X - 30, z: Z + 13.5, color: 0xff8fb8, hat: 1 });
  b.npc({
    x: X + 11,
    z: Z + 21,
    ry: 2.6,
    name: '찻잔 요정',
    color: 'pink',
    lines: ['우리 집은 커다란 찻주전자야!', '버섯 뒤에서 삐약 소리가 났어!'],
  });
  b.chest({ x: X - 37, z: Z + 24, ry: 2, coins: 10 });
  b.heart(X + 27, null, Z + 13);

  avenue(b, ROADS[6].pts, { every: 12, off: 5, color: 0xe88fb4, from: 12, to: 62 });
  lamps(
    b,
    [
      [14, -14],
      [15, 8],
      [-6, 16],
      [-16, 4],
      [-10, -15],
    ].map(([x, z]) => ({ x: X + x, z: Z - 2 + z, ry: Math.atan2(-z, x) + Math.PI })),
    0xe88fb4,
  );
  benches(
    b,
    [
      [X + 15.5, Z - 6, -Math.PI / 2 - 0.3],
      [X - 2, Z + 15, Math.PI],
    ],
    0x8fd2ee,
  );
  planters(
    b,
    [
      [X - 14.5, Z + 9],
      [X + 12, Z - 13.5],
      [X + 1, Z + 22, 1.2],
      [X + 9, Z + 21.5, 1.2],
    ],
    0x8fd2ee,
  );
  groves(
    b,
    'lolly',
    [
      [X + 34, Z - 22, 6, 4],
      [X - 18, Z + 20, 5, 3],
      [X + 36, Z + 34, 6, 3],
    ],
    { gap: 3 },
  );
  groves(
    b,
    'lolly2',
    [
      [X + 38, Z - 18, 6, 4],
      [X - 10, Z - 32, 6, 3],
      [X + 20, Z + 36, 5, 3],
    ],
    { gap: 2.6 },
  );
  groves(b, 'cotton', [
    [X + 38, Z + 12, 8, 4],
    [X - 18, Z + 40, 8, 4],
    [X - 42, Z + 14, 5, 2],
  ]);
  groves(b, 'lilac', [
    [X + 4, Z + 42, 9, 4],
    [X - 40, Z - 34, 8, 4],
  ]);
  groves(
    b,
    'flower',
    [
      [X + 24, Z - 18, 8, 10],
      [X - 6, Z + 24, 8, 8],
      [X + 32, Z + 16, 7, 7],
    ],
    { gap: 1.5, scale: [0.8, 1.5] },
  );
}
