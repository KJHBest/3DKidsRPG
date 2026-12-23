// 하늘나무 호수: 얼어붙지 않은 거울 연못을 건너 분수를 얼리고, 세계에서 가장 큰 나무 밑 무지개 문으로
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import * as Land from '../model/landmarks.js';
import * as Plants from '../model/plants.js';
import * as Things from '../model/creatures.js';
import * as FX from '../fx.js';
import { mistMat } from '../land.js';
import { LAKE } from '../layout.js';
import { PAL } from '../model/shape.js';
import { blooms, boulders, reserve, trees, tulipRows } from '../tools.js';

export const TREE = { x: 0, z: -264, s: 1.18 };
const W = LAKE.y;

export function buildSky(b) {
  b.zone({ id: 'sky', name: '하늘나무 호수', x: 0, z: -196, r: 60, icon: 'goal', color: 0xffd0e4 });
  bigTree(b);
  shore(b);
  geysers(b);
  hill(b);
}

/** 나무만은 안개 너머에서도 보인다. 줄기는 따로 부딪힌다 */
function bigTree(b) {
  const y = 29.4;
  const { trunk, leaves } = Land.skyTree();
  const at = { x: TREE.x, y, z: TREE.z, s: TREE.s };
  const tree = new THREE.Mesh(LP.place(LP.merge([trunk, leaves]), at), mistMat(0.46));
  tree.castShadow = true;
  tree.receiveShadow = true;
  b.object(tree);
  b.level.physics.addStatic(LP.place(LP.cyl(6.4, 10, 34, 10, 0), at));
  const roots = [
    [
      [
        [-3, 7, 2],
        [-8, 5, 7],
        [-12, 3, 12],
        [-15, 1, 19],
        [-19, -2.5, 24],
      ],
      2.2,
    ],
    [
      [
        [3, 7, 2],
        [8, 5, 7],
        [12, 3, 12],
        [15, 1, 19],
        [19, -2.5, 24],
      ],
      2.2,
    ],
    [
      [
        [-8, 3, 2],
        [-15, 1.5, 4],
        [-20, 0, 9],
        [-24, -3, 12],
      ],
      1.8,
    ],
    [
      [
        [8, 3, 2],
        [15, 1.4, 4],
        [20, 0, 8],
        [24, -3, 11],
      ],
      1.8,
    ],
  ];
  roots.forEach(([p, r], i) => b.add(LP.place(Land.root(p, r, 0.5, i + 1), at)));
  // 무지개 문 위로 휘어진 뿌리 아치와 초롱 열매
  b.add(
    LP.place(
      Land.root(
        [
          [-11.5, -3, 22],
          [-10, 5, 21.4],
          [-4.6, 9.4, 21],
          [3.6, 9.6, 21],
          [9.6, 5.4, 21.4],
          [11.4, -3, 22],
        ],
        1,
        0.8,
        9,
      ),
      at,
    ),
    { collide: false },
  );
  const fruits = [
    [-6.4, 8, 21, 1.8],
    [-2.4, 9.6, 21, 2.6],
    [3.4, 9.4, 21, 2.2],
    [7.4, 7, 21, 1.4],
    [-11, 33, 10, 13],
    [9, 33, 11, 11],
    [15, 35, 5, 15],
    [-17, 35, 7, 17],
    [4, 34, 16, 12],
  ];
  fruits.forEach(([x, h, z, len], i) => {
    const { cord, fruit } = Land.lanternFruit(len);
    const g = new THREE.Group();
    g.add(b.mesh(cord, 'std', false), b.mesh(fruit, 'glow', false));
    g.position.set(TREE.x + x * TREE.s, y + h * TREE.s, TREE.z + z * TREE.s);
    g.scale.setScalar(1.5);
    b.object(
      g,
      (dt, t) => {
        g.rotation.z = Math.sin(t * 0.9 + i * 1.3) * 0.07;
      },
      { cull: 120 },
    );
  });
}

function shore(b) {
  const T = b.toy;
  b.checkpoint({ x: 17, z: -170, name: '거울 연못', yaw: 0.4 });
  b.elementCoin('ice', 6, null, -173.4);
  b.npc({
    x: 11,
    z: -173.6,
    ry: 0.4,
    name: '사르르',
    color: 'peach',
    outfit: { back: 'scarf' },
    lines: ['얼음 코인을 먹으면 물 위를 사뿐사뿐 걸을 수 있어.', '솟아오르는 분수를 얼리면 발판이 된단다!'],
  });
  T.photoSpot({ x: -16, z: -174.4, ry: 0 });
  T.many(
    'critter',
    [
      [-34, -170],
      [40, -170],
    ],
    { kind: 'penguin' },
  );
  T.fish({ x: -20, z: -190, y: W, water: false });
  T.fish({ x: 24, z: -188, y: W, water: false });
  T.fish({ x: 52, z: -196, y: W, water: false });
  T.many(
    'bush',
    [
      [-50, -169],
      [-52.4, -170],
      [58, -170],
    ],
    { color: 0x8fd59a, top: 0xffd0dc, flowers: true },
  );
  T.bubbleMaker({ x: -46, z: -176.6, h: 8 });
  reserve(-46, -176.6, 3);
  T.xylophone({ x: -30, z: -176.6, ry: 0, n: 8, song: 'star', pitch: 2 });
  reserve(-30, -176.6, 6);
  T.many(
    'lantern',
    [
      [-8, -168.6],
      [-2, -174.8],
      [30, -173.6],
    ],
    { any: true },
  );
  b.heart(64, null, -174);
  b.chest({ x: -68, z: -174, ry: 1.2, coins: 12 });
  // 물 위에 뜬 연꽃 트램펄린과 나무 언덕 양쪽 놀이터
  T.trampoline({ x: -46, y: W + 0.15, z: -197, r: 2.2, color: 0xffb0c4, trim: 0x9fe08a, skin: 0xfff1d6 });
  T.trampoline({ x: 45, y: W + 0.15, z: -195, r: 2.2, color: 0xc0a4f5, trim: 0x9fe08a, skin: 0xfff1d6 });
  const pads = [];
  for (const [x, z, r, f] of [
    [-10, -186, 2, 1],
    [-14, -189, 1.4, 0],
    [10, -184, 1.6, 1],
    [36, -186, 2.2, 1],
    [40, -189, 1.3, 0],
    [-30, -196, 2.2, 1],
    [-36, -193, 1.4, 1],
    [-22, -203, 1.8, 1],
    [16, -203, 1.8, 1],
    [46, -202, 2, 1],
    [58, -190, 1.6, 0],
    [-54, -190, 2, 1],
    [-58, -198, 1.5, 1],
  ])
    pads.push(LP.place(Plants.lilyPad(r, !!f, x), { x, z, ry: x }));
  b.object(
    b.mesh(LP.merge(pads), 'std', false),
    (dt, t, g, o) => {
      o.position.y = W + 0.05 + Math.sin(t * 1.1) * 0.05;
    },
    { cull: 200 },
  );
  for (const [x, z, s] of [
    [-20, -178.6, 1.6],
    [-23, -179, 1.3],
    [16, -178.8, 1.5],
    [44, -178.6, 1.6],
    [-66.5, -185, 1.5],
    [47, -179.4, 1.2],
  ])
    b.prop(
      Plants.cattail((x * 3 + 90) | 0),
      { x, z, s, dy: -0.25 },
      { mat: 'foliage', cast: false, sway: 0.05, collide: false },
    );
  FX.fishes(b, Things.fish(), [
    [-6, W, -192, 0.6],
    [20, W, -198, 2.4],
    [-40, W, -200, 1.2],
    [44, W, -194, 4],
  ]);
  FX.waterfall(b, { x: -66, y: W - 0.2, z: -203, w: 9, h: 24, ry: 0.95, bulge: 3.4, speed: 1.2 });
  tulipRows(b, [34, -176, 46, -173], { seed: 41, colors: [0xff7fa0, 0xf4ead8, 0xa97cf0] });
  blooms(b, [
    [-54, -173, 5, 1, 0.5],
    [-57, -175.6, 3.6, 0, 0.8],
    [52, -174, 5.4, 0, -0.5],
    [55, -176, 3.8, 4, -0.8],
    [27, -172, 3.6, 1, 0],
  ]);
  trees(b, [
    [34, -167, 0, 1.6],
  ]);
  lilySteps(b);
  frogCannon(b);
  b.coinRing(6, null, -173.4, 2.6, 6);
}

/** 서쪽 길 끝: 연잎 징검다리로 호수를 건너 나무 언덕으로 퐁! */
function lilySteps(b) {
  const pads = [
    [-59, -186.6, 2],
    [-55.6, -190.4, 1.9],
    [-58, -194.6, 2],
    [-53.8, -198.2, 1.9],
    [-55.4, -202.4, 2.1],
  ];
  pads.forEach(([x, z, r], i) => {
    const y = W + 0.1;
    b.add(LP.place(Plants.lilyPad(r, i % 2 > 0, i + 3), { x, y, z }), {
      collider: LP.cyl(r * 0.94, r * 0.94, 0.7, 12, 0).translate(x, y - 0.6, z),
    });
    const next = pads[i + 1];
    if (next) b.coinArc([x, y + 1.2, z], [next[0], y + 1.2, next[1]], 2, 1.1);
  });
  b.bounce({ x: -51.6, z: -208.4, r: 1.7, power: 24.5, color: 0xff9fc4 });
  b.coinArc([-51.6, 25, -208.4], [-47, 26, -218], 4, 2.2);
  b.sign({ x: -64.4, z: -177.4, ry: 0.5, text: '연잎 징검다리! 통통 건너서 분홍 버섯에 폴짝!' });
  reserve(-59, -181, 3);
}

/** 동쪽 길 끝: 호수를 훌쩍 넘겨 주는 개구리 대포 */
function frogCannon(b) {
  const green = 0x74cf5e;
  const frog = LP.merge([
    LP.place(LP.ico(1.3, 2, green, { top: 0xb8f08a }), { sy: 0.86, sz: 1.15, z: -0.1 }),
    LP.place(LP.cyl(0.86, 0.98, 1.5, 14, green, { top: 0xffb3a0 }).rotateX(Math.PI / 2), { z: 0.6 }),
    LP.place(LP.torus(0.98, 0.16, 7, 18, 0xffd45c), { z: 2.05 }),
    ...[-1, 1].flatMap((s) => [
      LP.place(LP.ico(0.44, 1, green, { top: 0xb8f08a }), { x: s * 0.66, y: 1.08, z: 0.1 }),
      LP.place(LP.ico(0.34, 1, 0xffffff), { x: s * 0.7, y: 1.18, z: 0.34 }),
      LP.place(LP.ico(0.18, 1, 0x2c2a4c), { x: s * 0.72, y: 1.22, z: 0.6 }),
      LP.place(LP.ico(0.52, 1, 0x62bb50), { x: s * 1.2, y: -0.75, z: -0.4, sy: 0.6, sz: 1.5 }),
    ]),
  ]);
  b.ride.cannon({
    id: 'frogcannon',
    label: '개구리 대포',
    x: 61,
    z: -176.6,
    to: [30, b.heightAt(30, -222), -222],
    apex: 13,
    coins: 5,
    color: green,
    quest: 'ride',
    geo: { barrel: frog },
  });
  reserve(61, -176.6, 5);
  b.sign({ x: 64.4, z: -172.4, ry: -0.9, text: '개구리 대포! 앙 삼켰다가 하늘나무 언덕까지 퉤!' });
}

/** 별 3: 분수를 얼려야 오를 수 있는 두루미 둥지 바위. 가운데 큰 분수는 나무 언덕으로 */
function geysers(b) {
  b.coinLine([3, W + 1.1, -180], [0, W + 1.1, -204], 9);
  b.geyser({ x: -3.6, y: W - 0.15, z: -206, h: 3, r: 1.7 });
  b.geyser({ x: 0.6, y: W - 0.15, z: -209.8, h: 5.6, r: 1.7 });
  b.coinArc([0.6, W + 6.9, -209.8], [0, 25.6, -217], 4, 1.2);
  const px = 31;
  const pz = -196;
  b.add(
    LP.place(
      LP.paint(LP.roughen(new THREE.CylinderGeometry(2.1, 3.4, 9.2, 9, 5), 0.24, 7).translate(0, 4.6, 0), 0xe0bfa4, {
        up: 0x8ed35c,
        top: 0xf4e0ba,
        jitter: 0.07,
      }),
      { x: px, y: W - 3.6, z: pz },
    ),
  );
  const R = LP.rng(9);
  const twigs = Array.from({ length: 40 }, (_, i) => {
    const a = (i / 40) * Math.PI * 4;
    const r = 1.3 + R.range(-0.12, 0.14);
    return LP.place(LP.cyl(0.05, 0.05, 1.6, 4, i % 2 ? PAL.wood : PAL.straw).translate(0, -0.8, 0), {
      x: Math.cos(a) * r,
      y: 0.12 + i * 0.01,
      z: Math.sin(a) * r,
      rx: Math.PI / 2,
      ry: -a + R.range(-0.3, 0.3),
    });
  });
  b.add(LP.place(LP.merge(twigs), { x: px, y: W + 5.55, z: pz }), { collide: false });
  b.star(px, W + 7.2, pz);
  b.geyser({ x: px - 5.4, y: W - 0.15, z: pz + 1.6, h: 3.2, r: 1.6 });
  b.coinLine([12, W + 1.1, -186], [22, W + 1.1, -192.6], 4);
}

function hill(b) {
  const T = b.toy;
  b.checkpoint({ x: 5.4, z: -221, name: '하늘나무', yaw: 0 });
  b.goal({ x: 0, z: -240.5 });
  b.coinLine([3, -221], [6.4, -227], 4);
  b.coinLine([5.4, -230], [0, -236], 4);
  blooms(b, [
    [-8, -221, 4.6, 1, 0.5],
    [-10.6, -223.6, 3.2, 0, 0.7],
    [13, -223, 5, 0, -0.6],
    [15.4, -226, 3.4, 2, -0.8],
    [-9.6, -236, 4, 3, 0.7],
    [10, -237, 4.4, 1, -0.7],
  ]);
  trees(b, [
    [-22, -226, 2, 1.7],
    [22, -233, 2, 1.8],
    [-28, -238, 0, 1.8],
    [30, -242, 0, 1.7],
  ]);
  T.many(
    'bush',
    [
      [-15, -228],
      [17, -233],
      [-14, -240],
    ],
    { color: 0xff9fb8, top: 0xffdcd2 },
  );
  T.many('pinwheel', [
    [-4.4, -226],
    [9.6, -231.6],
  ]);
  T.trampoline({ x: -42, z: -224, r: 2, color: 0xffb0bd, trim: 0xfff1d6, skin: 0xffe07a });
  T.many('pinwheel', [
    [-36, -221],
    [-46, -229],
    [36, -222],
  ]);
  T.critter({ x: -38, z: -229, kind: 'squirrel' });
  T.flowerBed({ x: 39, z: -226, any: true, flower: 'tulip' });
  reserve(39, -226, 3.4);
  T.bell({ x: -12, z: -231, ry: 0.6 });
  T.butterflies({ x: 12, z: -230 });
  T.critter({ x: -18, z: -233, kind: 'bunny' });
  tulipRows(b, [-20, -222, -13, -219], { seed: 51 });
}
