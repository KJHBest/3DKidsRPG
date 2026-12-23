// 구역 2 나무집 마을(허브): 하늘나무, 나뭇잎 관람차, 버섯집, 북 광장, 아기 집
import * as LP from '../../gfx/lowpoly.js';
import { P, TAU, blade, lathe, limb } from './shape.js';
import { hut, hutGlow, hammock } from './houses.js';
import { flowerPatch } from './plants.js';
import { glowShrooms } from './blooms.js';
import { buildSkyTree, DECKS, rampAt } from './skytree.js';
import { Snap } from './wildlife.js';
import { lanterns, perchedToucan, sunBeams } from './life.js';
import { GLOW, LEAF, bridge, keep, relic } from './kit.js';

/** 관람차에 매다는 잎사귀 배: 매다는 점이 원점, 바닥 y -2.4 */
function leafCabin() {
  return LP.merge([
    limb(
      [
        [0, 0, 0],
        [0.8, -0.6, 0],
        [0.9, -1.7, 0],
      ],
      0.08,
      0.06,
      P.wood,
      { sides: 4, seg: 4 },
    ),
    limb(
      [
        [0, 0, 0],
        [-0.8, -0.6, 0],
        [-0.9, -1.7, 0],
      ],
      0.08,
      0.06,
      P.wood,
      { sides: 4, seg: 4 },
    ),
    lathe(
      [
        [0.5, -2.6],
        [1.1, -2.35],
        [1.3, -1.7],
        [1.2, -1.66],
        [1, -2.2],
        [0.01, -2.36],
      ],
      10,
      0x4bb862,
      { top: 0xc6f58a },
    ),
    ...[0, 1, 2, 3, 4].map((i) =>
      LP.place(blade({ len: 1.7, w: 0.62, arch: 0.35, droop: 0.7, color: 0x3fae56, top: 0xd0f58a }), {
        y: -0.1,
        ry: (i / 5) * TAU,
      }),
    ),
  ]);
}

export function buildVillage(b) {
  keep([-34, 92, 16], [0, 56, 26], [30, 84, 9], [27, 34, 9], [-28, 36, 8], [-18, 30, 6], [18, 82, 6], [31, 48, 6]);
  b.zone({ id: 'village', name: '나무집 마을', x: 0, z: 58, r: 42, icon: 'home', color: 0xa6e06a });
  b.checkpoint({ x: 5.6, z: 84, r: 10, yaw: 0, name: '나무집 마을' });
  buildSkyTree(b);

  // 갑판: 구경거리와 짚라인
  const [A, B, C] = DECKS;
  b.star(C.x, C.y + 1.2, C.z);
  b.coinRing(C.x, C.y + 0.9, C.z, 2.6, 8);
  for (let t = 0.1; t < 1.36; t += 0.075) {
    const [x, y, z] = rampAt(t);
    b.coin(x, y + 0.8, z);
  }
  b.ride.rail({
    id: 'zipGarden',
    label: '온실 짚라인',
    car: 'zip',
    mode: 'oneway',
    quest: 'ride',
    coins: 8,
    track: { post: P.bark, sign: P.magenta },
    path: [
      [A.x - 3.4, A.y + 2.5, A.z - 0.6, { stop: '하늘나무', pad: [A.x - 2.6, A.y, A.z - 0.6] }],
      [-60, 8.6, 69],
      [-74, 6.8, 76],
      [-86, null, 82, { stop: '나비 온실' }],
    ],
  });
  b.ride.rail({
    id: 'zipSwamp',
    label: '연꽃 짚라인',
    car: 'zip',
    mode: 'oneway',
    coins: 8,
    track: { post: P.bark, sign: 0xffc04d },
    path: [
      [B.x + 3.4, B.y + 2.5, B.z + 0.8, { stop: '하늘나무', pad: [B.x + 2.6, B.y, B.z + 0.8] }],
      [31, 16, 83.3],
      [54, 10, 93],
      [66, null, 98, { stop: '연꽃 늪' }],
    ],
  });
  b.toy.photoSpot({ x: C.x, y: C.y, z: C.z, ry: C.a });
  perchedToucan(b, { x: A.x + 4.2, y: A.y + 1.2, z: A.z - 2.2, ry: 0.5 });
  new Snap(b, b.album, { kind: 'sloth', x: B.x + 0.5, y: B.y + 0.9, z: B.z + 4.1, ry: B.a });

  b.ride.ferrisWheel({
    id: 'wheel',
    label: '나뭇잎 관람차',
    x: -34,
    z: 92,
    ry: 2.2,
    quest: 'ride',
    period: 20,
    // 꼭대기에서 2초 멈춰 숲을 둘러본다
    onTop: (game, ride) => {
      const w = ride.w;
      ride.w = 0;
      game.after(2, () => (ride.w = w));
    },
    color: 0x7fd06a,
    trim: P.magentaTop,
    frame: P.bark,
    cabin: leafCabin(),
  });
  homes(b);
  plaza(b);
  bridges(b);
  sunBeams(b, [
    { x: 10, y: 4, z: 78, h: 30, r: 3.4, tilt: 0.3 },
    { x: -16, y: 4, z: 70, h: 28, r: 2.8, tilt: 0.3, a: 0.8 },
    { x: 20, y: 4, z: 40, h: 28, r: 3, tilt: 0.3, a: 0.8 },
  ]);
}

function homes(b) {
  const list = [
    [30, 84, 2.3, 0xe0568f, 0xffb0cc, 3],
    [35.5, 78.5, 1.8, 0xf09a3c, 0xffe08a, 1],
    [27, 34, 2.5, 0x3f9fc8, 0xb0ecff, 2],
    [33, 38, 1.9, 0xe0568f, 0xffb0cc, 4],
    [-28, 36, 2.4, 0xf0b03c, 0xfff0a0, 5],
    [-34, 41, 1.8, 0x8a6fd8, 0xdcc8ff, 6],
    [-14, 100, 2.1, 0x3fae7c, 0xb8f0a0, 7],
  ];
  for (const [x, z, r, roof, roofTop, seed] of list) {
    const at = { x, z, ry: Math.atan2(-x, 56 - z), s: 1.15 };
    b.prop(hut({ r, h: r * 1.15, roof, roofTop, seed }), at, {});
    b.prop(hutGlow(r), at, GLOW);
  }
  b.prop(hammock(), { x: -23, z: 31, ry: 0.6, s: 1.2 }, { collide: false });
  b.prop(hammock(), { x: 36, z: 86, ry: 1.9, s: 1.2 }, { collide: false });
  const beds = [0xff8a3c, P.magenta, 0xffd23d].map((color, i) =>
    flowerPatch({ seed: i + 3, n: 13, rad: 2, color, top: [0xffd08a, P.magentaTop, 0xfff4b0][i] }),
  );
  const spots = [
    [25.6, 81, 1],
    [27, 88, 1],
    [-24.4, 40, 2],
    [-31, 33, 2],
    [30.4, 32, 0],
    [23, 37, 0],
    [-10, 97, 1],
    [-18, 98, 0],
    [38, 82, 2],
  ];
  for (const [x, z, k] of spots) b.prop(beds[k], { x, z, ry: x }, LEAF);
  const rope = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU + 0.31;
    const [x, z] = [Math.sin(a) * 25.5, 56 + Math.cos(a) * 25.5];
    const y = b.heightAt(x, z) ?? 4;
    b.prop(LP.cyl(0.13, 0.2, 4.4, 6, P.wood, { top: P.woodTop }), { x, z, y }, {});
    rope.push([x, y + 4.3, z, 1.5]);
  }
  lanterns(b, rope);
}

/** 과일을 쌓아 둔 잎 지붕 가게 */
function stall(color, top, fruit) {
  const parts = [LP.bevelBox(3.4, 1, 1.3, 0.1, 0xd9a066, { top: 0xf0c48a })];
  for (const x of [-1.6, 1.6]) parts.push(LP.cyl(0.11, 0.14, 3.2, 6, P.wood, { top: P.woodTop }).translate(x, 0, -0.5));
  // 앞으로 기운 줄무늬 차양과 끝에 달린 동글동글 장식
  for (let i = 0; i < 6; i++) {
    const c = i % 2 ? 0xfff3dc : color;
    const x = -1.75 + i * 0.7;
    parts.push(LP.place(LP.box(0.7, 0.16, 2.7, c, { top }), { x, y: 3.1, z: 0.1, rx: 0.32 }));
    parts.push(LP.place(LP.ico(0.35, 1, c), { x, y: 2.68, z: 1.36, sy: 0.7, sz: 0.4 }));
  }
  fruit.forEach((c, i) => {
    for (let k = 0; k < 4; k++) {
      const at = [-1.15 + i * 1.12 + (k % 2) * 0.4 - 0.2, 1.18 + (k === 3 ? 0.3 : 0), (k >> 1) * 0.42 - 0.2];
      parts.push(LP.ico(0.27, 1, c, { top: 0xffffff, topMix: 0.35 }).translate(...at));
    }
  });
  return LP.merge(parts);
}
function market(b) {
  const list = [
    [15, 73.5, 0xe0568f, 0xffb0cc, [0xff5f5f, 0xffb03c, 0x8fdc5a]],
    [-15.5, 73, 0xf09a3c, 0xffe08a, [0xb06ae0, 0xffdc4d, 0xff7a9c]],
    [21.6, 50, 0x3f9fc8, 0xb0ecff, [0xffb03c, 0xff5f5f, 0xffdc4d]],
    [-21.4, 49, 0x4bb862, 0xd0f58a, [0xff7a9c, 0x8fdc5a, 0xffb03c]],
  ];
  for (const [x, z, c, top, fruit] of list)
    b.prop(stall(c, top, fruit), { x, z, ry: Math.atan2(-x, 56 - z), s: 1.1 }, {});
  // 줄기 밑동의 빛나는 버섯과 고사리
  const cap = [0, 1].map((i) => glowShrooms({ seed: i + 5 }));
  for (let i = 0; i < 6; i++) {
    const a = i * 0.72 + 1.9;
    relic(
      b,
      cap[i % 2],
      { x: Math.sin(a) * 9.4, z: 56 + Math.cos(a) * 9.4, y: 4, s: 1.5 + (i % 3) * 0.3, ry: i },
      false,
    );
  }
}
function plaza(b) {
  market(b);
  b.npc({
    x: -7.6,
    z: 80,
    ry: 0.4,
    name: '촌장 도토리',
    color: 'yellow',
    lines: [
      '우리 마을 하늘나무는 숲에서 제일 커! 빙글빙글 올라가 봐.',
      '잠든 신전에 가려면 오른쪽 다리를 건너 덩굴 협곡으로 가렴.',
      '덩굴은 불, 분수는 얼음, 콩나무는 물이야!',
    ],
  });
  b.npc({
    x: 19,
    z: 36.4,
    ry: -2.6,
    name: '탐험가 말랑',
    color: 'blue',
    outfit: { back: 'scarf' },
    lines: [
      '숨은 동물 여섯 마리를 사진에 담는 중이야.',
      '가까이 가면 찰칵! 하고 저절로 찍힐 거야.',
      '모래밭, 연꽃 늪, 폭포 옆, 하늘나무 갑판을 찾아봐!',
      '높은 고원의 새 둥지와 공룡 골짜기에도 있어.',
    ],
  });
  b.toy.nest({ x: 18, z: 82, ry: -2.6 });
  // 통나무 북 광장
  const drums = [
    [-17, 30, 0],
    [-19.6, 28.4, 2],
    [-15.4, 27.4, 4],
    [-18, 25.6, 6],
  ];
  for (const [x, z, n] of drums)
    b.toy.drum({ x, z, n, color: P.wood, trim: [0xe0568f, 0xf0b03c, 0x5fc8ff, 0x9fe06e][n / 2] });
  b.toy.many(
    'crate',
    [
      [31, 47],
      [32.4, 48.2],
      [31.2, 49.6],
      [-22, 76],
    ],
    { look: 'pot' },
  );
  b.toy.many(
    'crate',
    [
      [33.4, 50.4],
      [29.6, 50.2],
      [-23.4, 77.6],
    ],
    { look: 'barrel' },
  );
  b.toy.many(
    'pinwheel',
    [
      [12, 86],
      [-12, 84],
      [12, 28],
    ],
    { h: 2 },
  );
  b.toy.many(
    'critter',
    [
      [22, 74],
      [-26, 48],
    ],
    { kind: 'squirrel' },
  );
  b.toy.butterflies({ x: -20, z: 98 });
  b.toy.trampoline({ x: 45, z: 72, color: 0x7fd06a, trim: P.magenta });
  b.toy.many(
    'bush',
    [
      [24, 90],
      [-26, 70],
      [37, 45],
      [-38, 50],
      [-14, 22],
    ],
    { berry: 0xff5f7e },
  );
  b.coinLine([0, null, 32], [5, null, 8], 7);
  b.coinLine([12, null, 19], [42, null, 21], 8);
}

function bridges(b) {
  const y = (x, z) => Math.max(0.9, b.heightAt(x, z) ?? 1) + 0.06;
  const link = (x0, z0, x1, z1, o) => bridge(b, [x0, y(x0, z0), z0], [x1, y(x1, z1), z1], o);
  link(41, 21, 60.5, 23.5, { w: 5, arch: 1.3 });
  link(47, 60.5, 67, 66, { w: 4.8, arch: 1.4 });
  link(-46.5, 62.5, -66.5, 65.5, { w: 4.8, arch: 1.4 });
  link(-49, 18, -70, 18, { w: 4.8, arch: 1.3 });
  link(-48, 135, -70.5, 131.5, { w: 4.6, arch: 1.2 });
  link(26.5, -11.5, 34, -21.5, { w: 4.4, arch: 1.3 });
  link(-44, -18.5, -34, -7.5, { w: 4.4, arch: 1.3 });
}
