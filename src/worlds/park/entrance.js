// 별빛 거리: 무지개 성문, 파스텔 가게, 매표소, 열기구
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { bulbMat } from '../../world/rides/util.js';
import { building, benches, facing, groves, lamps, planters } from './decor.js';
import { CREAM, GOLD, frame, pane, pennant, range, shop, star, stripedRoof } from './shapes.js';

const { place, merge, cyl, cone, box, ico, bevelBox, torus, paint } = LP;
const TAU = Math.PI * 2;
const GZ = 121;
const RAINBOW = [0xff6f8a, 0xffa05c, 0xffd85e, 0x7fd88a, 0x66c0f5, 0xa88bf0];

/** 성문 탑 하나. {std, glow} */
function tower(r, h, wall, roof, windows = 3) {
  const std = [
    cyl(r * 0.94, r * 1.02, h, 14, wall, { top: 0xffeef2 }),
    cyl(r * 1.16, r * 1.24, 1.5, 14, 0xc7a2dc),
    cyl(r * 1.16, r * 0.98, 1.2, 14, CREAM).translate(0, h - 1.2, 0),
    cyl(r * 1.02, r * 1.02, 0.5, 14, CREAM).translate(0, h * 0.5, 0),
    cone(r * 1.42, r * 2.7, 14, roof, { top: 0xffd0e4 }).translate(0, h + 0.7, 0),
    cone(r * 0.7, r * 1.3, 12, roof).translate(0, h + r * 2.1, 0),
  ];
  const glow = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    std.push(
      box(0.9, 1, 0.5, CREAM)
        .rotateY(a)
        .translate(Math.sin(a) * r * 1.12, h, Math.cos(a) * r * 1.12),
    );
  }
  for (let i = 0; i < windows; i++) {
    const y = 3 + (i * (h - 6)) / Math.max(1, windows - 1);
    std.push(frame(1.3, 2.3, CREAM, { y, z: r * 0.97 }));
    glow.push(pane(1.3, 2.3, 0xffdf94, { y, z: r * 0.97 + 0.16 }));
  }
  std.push(place(pennant(4, 0xffd45c, 1.4), { y: h + r * 3.1 }));
  return { std: merge(std), glow: merge(glow) };
}

function gate(b) {
  const spots = [
    [15.5, 0, 4, 19, 0xffb9cd, 0x8d7be0, 3],
    [27, 2, 3, 13, 0xffd9b8, 0xf07f9f, 2],
    [36, 5, 2.4, 9.5, 0xe6c6f2, 0x7cc4e8, 2],
  ];
  for (const s of [-1, 1]) {
    for (const [x, dz, r, h, wall, roof, n] of spots) {
      const t = tower(r, h, wall, roof, n);
      const at = { x: s * x, y: -0.2, z: GZ + dz };
      b.add(place(t.std, at), { far: true, collider: place(cyl(r * 1.1, r * 1.15, h, 10, 0), at) });
      b.add(place(t.glow, at), { mat: 'softglow', collide: false, cast: false, far: true });
    }
    // 탑 사이 담과 총안
    for (const [x0, x1, z0, z1, h] of [
      [18.5, 25, GZ + 0.6, GZ + 1.6, 7],
      [29, 34.5, GZ + 2.6, GZ + 4.4, 5.4],
    ]) {
      const len = Math.hypot(x1 - x0, z1 - z0);
      const ry = Math.atan2(-(z1 - z0) * s, x1 - x0) * 1;
      const parts = [bevelBox(len, h, 1.6, 0.1, 0xffcfd6, { top: 0xffeadf }), box(len + 0.2, 0.5, 2.1, CREAM).translate(0, h, 0)];
      range(Math.floor(len / 1.5), (i) => parts.push(box(0.8, 0.9, 1.8, CREAM).translate((i + 0.5) * 1.5 - len / 2, h + 0.5, 0)));
      b.prop(merge(parts), { x: (s * (x0 + x1)) / 2, y: -0.2, z: (z0 + z1) / 2, ry: s > 0 ? ry : ry });
    }
  }
  // 두 탑을 잇는 무지개. 밑동은 구름
  const arc = RAINBOW.map((c, i) =>
    paint(new THREE.TorusGeometry(15.4 - i * 0.62, 0.36, 6, 40, Math.PI).scale(1, 1.02, 1), c, { jitter: 0.02 }),
  );
  b.add(merge(arc).translate(0, 4.6, GZ), { mat: 'softglow', collide: false, cast: false, far: true });
  const bulbs = range(38, (i) => {
    const a = (i / 37) * Math.PI;
    return ico(0.3, 0, i % 2 ? 0xfff2b8 : 0xffffff).translate(Math.cos(a) * 16.1, 4.6 + Math.sin(a) * 16.4, GZ + 0.1);
  });
  b.object(new THREE.Mesh(merge(bulbs), bulbMat()), null, { cull: 190 });
  const crest = b.mesh(merge([star(2.1, 0.9, 0xffdc55), place(star(1.2, 1.3, 0xfff3b0), {})]), 'softglow', false);
  b.object(
    crest,
    (dt, t) => {
      crest.position.set(0, 22.4 + Math.sin(t * 1.4) * 0.25, GZ);
      crest.rotation.y = Math.sin(t * 0.7) * 0.6;
    },
    { cull: 220 },
  );
  for (const s of [-1, 1]) {
    const puff = merge([
      ico(1.9, 1, 0xfff3f6).translate(0, 1.2, 0),
      ico(1.4, 1, 0xffe3ee).translate(1.5, 0.7, 0.5),
      ico(1.3, 1, 0xfff3f6).translate(-1.4, 0.6, 0.3),
    ]);
    b.prop(puff, { x: s * 13.4, y: 3.4, z: GZ + 0.6 }, { mat: 'cloud', collide: false });
  }
}

/** 둥근 매표소 */
function booth(b, x, z, ry, colors) {
  const std = merge([
    cyl(1.9, 2, 1.3, 10, colors[0]),
    cyl(2.2, 2.2, 0.2, 10, CREAM).translate(0, 1.3, 0),
    ...range(5, (i) =>
      cyl(0.12, 0.12, 2, 5, CREAM).translate(Math.sin(i * 1.256 + 0.63) * 1.75, 1.4, Math.cos(i * 1.256 + 0.63) * 1.75),
    ),
    cyl(1.5, 1.5, 2, 8, 0x8f6fc4).translate(0, 1.3, 0),
    stripedRoof(2.7, 1.9, colors, 12, 3.5, 0.45),
    ico(0.32, 1, GOLD).translate(0, 5.5, 0),
    place(
      LP.extrude(
        [
          [-1.1, -0.45],
          [1.1, -0.45],
          [1.1, 0.45],
          [-1.1, 0.45],
        ],
        0.14,
        0xffe08a,
      ),
      { y: 2.5, z: 1.9 },
    ),
    place(star(0.32, 0.2, 0xff7f9f), { y: 2.5, z: 2 }),
  ]);
  building(b, { std, w: 3.6, d: 3.6, h: 5 }, { x, z, ry });
}

const SHOPS = [
  [104, { w: 9, h: 6.4, wall: 0xffbccd, roof: 0x8a78dc, stripe: [0xff7f9f, CREAM], kind: 'gable', sign: 'icecream' }],
  [93.6, { w: 8, h: 7.4, wall: 0xb9def2, roof: 0xf58fae, stripe: [0x5fb4e8, CREAM], kind: 'tower', sign: 'balloon' }],
  [83.6, { w: 9, h: 5.8, wall: 0xffe0a6, roof: 0x62bfae, stripe: [0xffa05c, CREAM], kind: 'round', sign: 'gift' }],
  [104, { w: 8.4, h: 7.2, wall: 0xc9e8c4, roof: 0xef8f8f, stripe: [0x66c08a, CREAM], kind: 'tower', sign: 'hat' }],
  [93.8, { w: 9, h: 5.8, wall: 0xe2c4f4, roof: 0x6f8fe4, stripe: [0xa27be0, CREAM], kind: 'round', sign: 'star' }],
  [83.6, { w: 8.4, h: 6.4, wall: 0xffcbb0, roof: 0xa678d8, stripe: [0xf27f6f, CREAM], kind: 'gable', sign: 'note' }],
];

export function buildEntrance(b) {
  const T = b.toy;
  gate(b);
  booth(b, -11.5, 134, 0.5, [0xff7f9f, CREAM]);
  booth(b, 11.5, 134, -0.5, [0x7ab8f0, CREAM]);
  SHOPS.forEach(([z, o], i) => {
    const s = i < 3 ? -1 : 1;
    building(b, shop(o), { x: s * 17, z, ry: -s * (Math.PI / 2) });
  });
  // 거리를 가로지르는 전구 줄: 가게 지붕에서 지붕으로
  for (const z of [107, 99, 91, 83, 75]) b.lights.string([-12.8, 9.4, z], [12.8, 9.4, z - 3], { sag: 1.4, gap: 1.5 });
  const L = [];
  for (const z of [140.5, 111, 88.5, 72]) for (const s of [-1, 1]) L.push({ x: s * 9.2, z, ry: s < 0 ? 0 : Math.PI });
  lamps(b, L);
  planters(
    b,
    [
      [-9.6, 127, 1.2],
      [9.6, 127, 1.2],
      [-10, 98.8],
      [10, 99],
      [-10, 78],
      [10, 78],
    ],
    0xc79be6,
  );
  benches(b, [
    [-10.4, 109, Math.PI / 2],
    [10.4, 109, -Math.PI / 2],
  ]);
  groves(
    b,
    'lolly',
    [
      [-20, 148, 6, 4],
      [27, 134, 6, 4],
    ],
    { gap: 3 },
  );
  groves(
    b,
    'topiary',
    [
      [-24, 112, 4, 2],
      [24, 113, 4, 2],
      [-13, 150, 3, 2],
    ],
    { gap: 3 },
  );
  groves(b, 'cotton', [
    [-42, 146, 10, 5],
    [48, 150, 9, 4],
    [-34, 100, 9, 5],
    [34, 98, 8, 5],
  ]);
  groves(b, 'round', [
    [-36, 84, 7, 3],
    [36, 82, 6, 3],
  ]);

  b.sign({ x: -5.6, z: 149, text: '앞으로 쭉 가면 꽃시계 광장이야!', icon: 'star' });
  b.npc({
    x: 5.4,
    z: 146,
    ry: -0.6,
    name: '매표원 반짝이',
    color: 'yellow',
    lines: ['반짝 놀이공원에 온 걸 환영해!', '별 전등 셋을 켜면 큰 불꽃놀이가 시작돼!'],
  });
  T.many('pinwheel', [
    [-8.6, 141],
    [8.6, 141],
    [-8.6, 117],
    [8.6, 117],
  ]);
  T.many(
    'crate',
    [
      [-10.2, 88.6],
      [-11, 90],
      [10.6, 88.8],
    ],
    { look: 'gift' },
  );
  T.crate({ x: 11.2, z: 98.8, look: 'candy' });
  T.bell({ x: -15.5, z: 141, ry: 0.6 });
  T.nest({ x: 21, z: 126.5, ry: facing([21, 126.5], [8, 134]) });
  b.ride.balloon({
    id: 'balloon',
    landmark: false,
    label: '노을 열기구',
    x: -27,
    z: 134,
    ry: facing([-27, 134], [-10, 138]),
    h: 30,
    quest: 'ride',
    colors: [0xff8fb4, 0xfff1de, 0xb79bff, 0xffe27a],
  });
  b.chest({ x: 25, z: 88, ry: 2.6, coins: 10 });
}
