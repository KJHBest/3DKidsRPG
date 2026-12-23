// 구역 8 앵무새 꼭대기 숲: 나무 위 갑판 셋, 앵무새 비행, 과일 받기, 별
import * as LP from '../../gfx/lowpoly.js';
import { P } from './shape.js';
import { kapok } from './trees.js';
import { deck } from './houses.js';
import { toucanBody, toucanWing } from './beasts.js';
import { bounceCap } from './blooms.js';
import { hangingVines } from './plants.js';
import { Snap } from './wildlife.js';
import { flyingToucan, lanterns, perchedToucan } from './life.js';
import { LEAF, SOFT, bridge, keep, plant } from './kit.js';
import { pace, spray } from './stage.js';

/** 나무 위 갑판 [x, z, 윗면 높이] */
export const NESTS = [
  [-122, -124, 26],
  [-98, -140, 29],
  [-80, -122, 32],
];

/** 큰 앵무새에 올라타고 숲 위를 한 바퀴 */
function macaw() {
  const paint = (g) => {
    const c = g.attributes.color;
    for (let i = 0; i < c.count; i++) {
      // 어두운 몸빛만 빨간 깃털로 바꾼다
      if (c.getX(i) + c.getY(i) + c.getZ(i) < 1.5 && c.getZ(i) > c.getX(i))
        c.setXYZ(i, 0.86, 0.12 + (i % 3) * 0.03, 0.16);
    }
    return g;
  };
  const S = 2.6;
  const body = LP.merge([
    LP.place(paint(toucanBody()), { s: S, y: 0.4 }),
    LP.place(LP.bevelBox(1.2, 0.24, 1, 0.08, P.gold), { y: 1.5, z: -0.3 }),
  ]);
  const wing = (s) => ({
    geo: LP.place(paint(toucanWing(s)), { s: S }),
    at: [s * 0.75, 0.9, 0],
    axis: 'z',
    amp: s * 0.5,
    base: s * 0.1,
  });
  return { lead: body, car: null, gap: 0, seat: [0, 1.7, -0.3], upright: true, sway: 0.5, limbs: [wing(-1), wing(1)] };
}

/** 숲 위로 솟았다가 신전을 천천히 돌고, 폭포를 타고 내리꽂아 무지개 고리를 지난다. v: 그 구간의 빠르기 */
const FLIGHT = [
  [-106, 21.2, -108, { stop: '앵무새 둥지', v: 13 }],
  [-120, 27.5, -99],
  [-137, 36, -112, { v: 16 }],
  [-139, 45, -136],
  [-122, 50, -157, { v: 18 }],
  [-84, 51, -165],
  [-40, 48, -168, { v: 13 }],
  [-6, 46, -181, { v: 10.5 }],
  [25, 45, -166, { v: 10.5 }],
  [30, 45, -138, { v: 12 }],
  [16, 42, -108, { v: 16 }],
  [4, 35, -80, { v: 19 }],
  [0, 23.5, -57, { v: 21 }],
  [0, 11, -43, { v: 22, on: (g) => spray(g, g.player.pos) }],
  [-2, 7, -27, { v: 21, on: (g) => spray(g, g.player.pos, [0xff9fd0, 0xffe066, 0x9fe8ff, 0xb8ff8a, 0xffffff], 70) }],
  [-16, 11, -8, { v: 18 }],
  [-44, 21, -10, { v: 16 }],
  [-68, 32, -34],
  [-80, 37, -64, { v: 16 }],
  [-84, 31, -90],
  [-96, 23.5, -103, { v: 10.5 }],
];

export function buildParrots(b) {
  keep(
    [-117, -64, 4.5],
    [-113, -58, 4.5],
    [-107, -51, 4.5],
    [-101, -45, 4.5],
    [-94, -40, 4.5],
    [-85, -36, 4.5],
    [-76, -35, 4.5],
  ); // 미끄럼틀 길
  keep([-104, -120, 22], [-136, -86, 10], [-122, -124, 8], [-98, -140, 8], [-80, -122, 8], [-60, -118, 8]);
  b.zone({ id: 'parrots', name: '앵무새 꼭대기 숲', x: -106, z: -118, r: 46, icon: 'bird', color: 0x7fe0c0 });
  b.checkpoint({ x: -84, z: -112, r: 10, yaw: 1.2, name: '앵무새 숲' });
  const trees = [
    kapok({ h: 38, r: 1.9, crown: 9, seed: 21, leaf: 0x2a9a80, top: 0x9ff0cc }),
    kapok({ h: 42, r: 1.9, crown: 9, seed: 22, leaf: 0x2f9f5c, top: 0xc0f07a }),
  ];
  const vines = hangingVines({ w: 6, len: 4, n: 6, seed: 9, flower: P.magenta });
  NESTS.forEach(([x, z, y], i) => {
    plant(b, trees[i % 2], { x, z, y: b.heightAt(x, z) - 0.6, ry: i * 2 }, { solid: true, cast: false });
    const next = NESTS[i + 1] ?? NESTS[i - 1];
    const prev = NESTS[i - 1] ?? next;
    const to = [next, prev].map(([nx, nz]) => Math.atan2(nz - z, nx - x));
    b.prop(deck(5.4, i + 4, [[to[0], 0.42], [to[1], 0.42], ...(i ? [] : [[2.2, 0.5]])]), { x, y, z }, {});
    b.prop(vines, { x, y: y - 0.3, z: z + 5.2 }, LEAF);
  });
  const span = ([x0, z0, y0], [x1, z1, y1]) => {
    const d = Math.hypot(x1 - x0, z1 - z0);
    const k = 4.9 / d;
    const at = (t, y) => [x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t];
    bridge(b, at(k, y0 + 0.03), at(1 - k, y1 + 0.03), { w: 3.2, arch: -0.9 });
  };
  span(NESTS[0], NESTS[1]);
  span(NESTS[1], NESTS[2]);

  // 첫 갑판에는 통통 버섯으로 뛰어오른다
  b.bounce({ x: -127.6, z: -116.3, r: 2, power: 27, geo: bounceCap(2.1) });
  b.star(NESTS[2][0] - 1.4, NESTS[2][2] + 1.2, NESTS[2][1] + 3);
  b.coinRing(NESTS[1][0], NESTS[1][2] + 0.8, NESTS[1][1], 3.6, 8);
  b.chest({ x: NESTS[1][0] - 2, y: NESTS[1][2], z: NESTS[1][1] - 3, coins: 12 });
  new Snap(b, b.album, { kind: 'toucan', x: NESTS[0][0] - 2.6, y: NESTS[0][2], z: NESTS[0][1] - 2.4, ry: 0.7 });

  const [nx, nz, ny] = NESTS[2];
  b.ride.rail({
    id: 'zipNest',
    label: '둥지 짚라인',
    car: 'zip',
    mode: 'oneway',
    coins: 8,
    track: { post: P.bark, sign: 0x5fc8ff },
    path: [
      [nx + 4, ny + 2.5, nz + 0.6, { stop: '높은 둥지', pad: [nx + 3.2, ny, nz + 0.6] }],
      [-20, null, -118, { stop: '고원 광장' }],
    ],
  });
  const bird = b.ride.rail({
    id: 'macaw',
    label: '앵무새 비행',
    car: macaw(),
    mode: 'loop',
    line: 'none',
    ground: false,
    speed: 13,
    coins: 22,
    quest: 'ride',
    cam: { dist: 14, pitch: 0.34 },
    path: FLIGHT,
  });
  pace(b, bird, FLIGHT);
  b.ride.slide({
    id: 'slide',
    label: '폭포 미끄럼틀',
    style: 'water',
    color: 0x5fc8ff,
    trim: 0xffe27a,
    coins: 14,
    path: [
      [-118, null, -72],
      [-117, 21, -64],
      [-113, 20.6, -58.4],
      [-107.4, 14.4, -51],
      [-102, 10, -46],
      [-94, 6, -40],
      [-84, 3.6, -36],
      [-74, 2.9, -35],
    ],
  });

  b.toy.catchFalling({ x: -104, z: -124, ry: 0, quest: 'play', items: ['orange', 'apple', 'coconut'], r: 6.5 });
  b.npc({
    x: -92,
    z: -106,
    ry: -0.6,
    name: '앵무새 조련사 깃이',
    color: 'red',
    lines: [
      '버섯을 밟고 나무 위로 뛰어올라 봐!',
      '제일 높은 둥지에는 반짝이는 게 있대.',
      '앵무새 등에 타면 숲이 한눈에 보여.',
    ],
  });
  b.toy.baby({ x: -147, z: -84.4 });
  b.toy.many(
    'bush',
    [
      [-146, -85],
      [-134, -98],
      [-116, -92],
      [-72, -134],
      [-128, -148],
    ],
    { berry: 0xffa94d, color: 0x2f9f80, top: 0x9ff0cc },
  );
  b.toy.bell({ x: -136, z: -88, n: 5 });
  b.toy.many(
    'crate',
    [
      [-110, -96],
      [-111.6, -95],
      [-140, -80],
      [-138.6, -79],
      [-114, -158],
    ],
    { look: 'gift' },
  );
  b.toy.ball({ x: -128, z: -84, look: 'coconut' });
  b.toy.windmillFan({ x: -70, z: -146, up: true });
  b.toy.butterflies({ x: -90, z: -156 });
  b.enemy({ x: -128, z: -96, range: 3, axis: 'x', color: 0x3f8f7a });
  b.coinLine([-112, null, -98], [-134, null, -88], 7);
  flyingToucan(b, { x: -100, y: 40, z: -124, r: 24, s: 1.6 });
  flyingToucan(b, { x: -84, y: 36, z: -112, r: 17, s: 1.4, phase: 2.6, speed: 0.45 });
  perchedToucan(b, { x: NESTS[1][0] + 3.8, y: NESTS[1][2] + 1.1, z: NESTS[1][1] - 3.4 });
  lanterns(
    b,
    NESTS.flatMap(([x, z, y]) => [
      [x + 4.4, y + 3.2, z + 2.2, 1.3],
      [x - 4.4, y + 3.2, z + 2.2, 1.3],
    ]),
  );
  const perch = LP.merge([LP.cyl(0.16, 0.22, 3, 6, P.wood), LP.box(2.2, 0.18, 0.18, P.wood).translate(0, 2.6, 0)]);
  for (const [x, z] of [
    [-96, -104],
    [-110, -103],
  ]) {
    b.prop(perch, { x, z, ry: x }, SOFT);
    perchedToucan(b, { x, y: b.heightAt(x, z) + 2.8, z, ry: 0.4 });
  }
}
