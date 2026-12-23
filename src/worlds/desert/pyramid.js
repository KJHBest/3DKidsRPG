// 태양 피라미드: 화로 셋 광장과 보물의 방
import * as THREE from 'three';
import * as P from './props.js';
import * as S from './fx.js';
import { TEMPLE } from './layout.js';
import { palms } from './util.js';

const { C } = P;
const Y = TEMPLE.plaza;
const ZC = -170; // 피라미드 중심
const DOOR = ZC + 36;
const DAIS = 8; // 무지개 문이 있는 단의 높이

export function buildPyramid(b) {
  buildPlaza(b);
  buildBraziers(b);
  buildMass(b);
  buildFront(b);
  buildHall(b);
  buildBackyard(b);
}

function buildPlaza(b) {
  const { LP } = b;
  // 넓은 돌길과 태양 무늬 바닥
  const flat = { collide: false, cast: false };
  b.add(LP.box(9, 0.06, 37, 0xffedc6, { jitter: 0.03 }).translate(0, Y, -114.6), flat);
  for (const s of [-1, 1]) b.add(LP.box(0.5, 0.08, 37, C.teal).translate(s * 4.7, Y, -114.6), flat);
  const sun = [
    LP.cyl(6.4, 6.4, 0.07, 26, C.gold),
    LP.cyl(5.7, 5.7, 0.1, 26, 0xffedc6),
    LP.cyl(2.2, 2.2, 0.13, 16, C.goldHi),
  ];
  for (let i = 0; i < 16; i++)
    sun.push(
      LP.place(LP.box(0.5, 0.12, i % 2 ? 1.6 : 2.4, i % 2 ? C.ruby : C.gold).translate(0, 0, 3.7), {
        ry: (i / 16) * Math.PI * 2,
      }),
    );
  b.add(LP.merge(sun).translate(0, Y, -114), flat);
  b.checkpoint({ x: -4, y: Y, z: -99.5, yaw: 0, name: '피라미드 광장' });

  for (const s of [-1, 1]) {
    for (const z of [-104, -112, -121]) b.prop(P.obelisk({ h: 8.5, seed: Math.abs(z) + s }), { x: s * 8.4, y: Y, z });
    b.prop(P.guardian({ seed: 7 + s, gold: true }), { x: s * 7.6, y: Y, z: -129.5, s: 1.35 });
    // 양옆 물 정원
    b.add(P.block(s * 29, s * 42, -101, -127, Y - 0.4, 1.1, { cell: 2.4, row: 1, seed: 9 }));
    b.add(LP.box(11.4, 0.12, 24.4, 0x66dbe0, { jitter: 0.06 }).translate(s * 35.5, Y + 0.68, -114), {
      collide: false,
      cast: false,
    });
    for (const z of [-105, -113, -122])
      b.add(LP.place(P.lotus(Math.abs(z) + s), { x: s * (34 + (z % 3)), y: Y + 0.8, z, s: 1.5 }), { collide: false });
  }
  palms(b, [
    [-26.5, -100, 7, 0.2, Y],
    [-27, -128, 8, 3, Y],
    [26.5, -101, 8, 1, Y],
    [27, -128, 7, 5, Y],
    [-43.2, -129, 9, 2, Y],
    [43.2, -129, 9, 4, Y],
  ]);
  b.toy.many(
    'pot',
    [
      [-20.4, -121.2],
      [21, -122],
      [22.2, -121.4],
      [24, -99.5],
      [-23, -100],
      [-24.2, -100.6],
    ],
    { y: Y },
  );
  b.toy.many(
    'lantern',
    [
      [-12, -99],
      [12, -99],
      [-12, -129],
      [12, -129],
    ],
    { y: Y, look: 'stone', group: 'plaza', link: 'plaza-fw', coins: 8 },
  );
  b.toy.many(
    'firework',
    [
      [-15, -104],
      [23, -118],
    ],
    { y: Y, id: 'plaza-fw' },
  );
  b.toy.bell({ x: -26, z: -113, y: Y, ry: Math.PI / 2, color: C.gold });
  b.chest({ x: -26, y: Y, z: -106.5, ry: 1.2, coins: 12 });
  b.heart(12, Y, -121);
  for (const e of [
    { x: 0, z: -119, range: 4 },
    { x: -13, z: -113, range: 3, axis: 'z' },
    { x: 15, z: -116, range: 4 },
  ])
    b.enemy({ color: 0xa8456e, y: Y, ...e });
  b.npc({
    x: -6.2,
    y: Y,
    z: -98.8,
    ry: 0.4,
    name: '둘둘이',
    color: 'white',
    outfit: { back: 'scarf' },
    lines: ['붕대가 아니라 목도리야. 사막은 밤에 춥거든.', '화로는 셋! 낮은 단, 높은 단, 덤불 뒤에 있어.'],
  });
}

/** 화로 1: 낮은 단 / 화로 2: 계단 단 위 / 화로 3: 덤불에 막힌 무덤 */
function buildBraziers(b) {
  const { LP } = b;
  const y = Y;
  b.elementCoin('fire', 0, y, -100);
  b.add(LP.bevelBox(4.6, 0.5, 4.6, 0.1, C.stone, { up: C.stoneHi }).translate(-17, y - 0.1, -108));
  b.brazier({ x: -17, y: y + 0.4, z: -108, link: 'pyramid', color: C.teal });

  const steps = [
    [13.5, -100.5, 1.5, 3.6],
    [18.4, -103.6, 2.9, 3.6],
    [18.6, -109.8, 4.2, 5],
  ];
  for (const [x, z, h, w] of steps) {
    b.add(P.block(x - w / 2, x + w / 2, z + w / 2, z - w / 2, y - 0.5, h + 0.5, { cell: 1.7, row: 0.9, seed: h * 10 }));
    b.add(LP.box(w + 0.16, 0.3, w + 0.16, C.teal).translate(x, y + h - 0.55, z), { collide: false });
  }
  b.brazier({ x: 18.8, y: y + 4.2, z: -110.4, link: 'pyramid', color: C.teal });

  const wall = (x0, x1, z0, z1, h, seed) => b.add(P.block(x0, x1, z0, z1, y - 0.5, h, { cell: 1.8, row: 1.1, seed }));
  wall(-24, -22.6, -118, -130.4, 7.4, 1);
  wall(-22.6, -14, -118, -119.6, 7.2, 2);
  wall(-22.6, -14, -128.8, -130.4, 7.2, 3);
  for (const z of [-119.2, -129.2]) b.prop(P.column({ h: 7.6, r: 0.75, seed: 12 }), { x: -13.6, y, z });
  b.add(LP.place(LP.bevelBox(1.2, 0.8, 12.6, 0.15, C.stoneHi), { x: -13.6, y: y + 7.6, z: -124.2 }), {
    collide: false,
  });
  const inner = b.brazier({ x: -19.4, y, z: -124.2, link: 'pyramid', color: C.teal });
  inner.reacts = []; // 덤불을 태우기 전에는 벽 너머 불꽃이 닿지 않게
  b.vines({
    x: -14.2,
    y,
    z: -124.2,
    ry: Math.PI / 2,
    w: 7.6,
    h: 5,
    blockW: 9.4,
    blockH: 20,
    onOpen: () => (inner.reacts = ['fire']),
  });

  b.add(
    LP.place(P.column({ h: 7, r: 0.9, broken: true, seed: 6 }), {
      x: 14,
      y: y + 0.8,
      z: -126.5,
      rz: Math.PI / 2 - 0.04,
      ry: 0.5,
    }),
  );
  b.prop(P.column({ h: 5, r: 0.9, broken: true, seed: 7 }), { x: 21, y, z: -129 });
  b.door({
    x: 0,
    y,
    z: DOOR,
    id: 'pyramid',
    needs: 3,
    w: 7,
    h: 7.4,
    blockW: 9,
    blockH: 40,
    color: 0x2a8f92,
    trim: C.gold,
    hint: '화로 셋에 불을 붙이면 문이 열릴 거야!',
  });
}

/** 층층이 줄어드는 여섯 단. 가운데는 하늘이 보이는 방 */
function buildMass(b) {
  const { LP } = b;
  const outer = [40, 36.6, 33.2, 29.8, 26.4, 23];
  const inX = [13, 14.6, 16.2, 17.8, 19.4, 20.6];
  const hs = [0, 7, 10.6, 14.2, 17.8, 21.4, 25];
  const slot = 3.5;
  for (let k = 0; k < 6; k++) {
    const o = outer[k];
    const ix = inX[k];
    const front = ZC + 20 + k * 1.1;
    const back = ZC - 20 - k * 1.1;
    const h = hs[k + 1] - hs[k];
    const y0 = Y + hs[k];
    const look = (seed) => ({
      cell: [2.8, 4, 5.4][Math.min(k, 2)],
      row: k > 1 ? 3.6 : k ? 1.8 : 1.4,
      seed: k * 10 + seed,
    });
    const col = { collide: k < 2, cast: k < 2, far: true };
    b.add(P.block(-o, -ix, ZC + o, ZC - o, y0, h, look(1)), col);
    b.add(P.block(ix, o, ZC + o, ZC - o, y0, h, look(2)), col);
    const deep = ZC + o > front;
    if (deep) for (const s of [-1, 1]) b.add(P.block(s * slot, s * ix, ZC + o, front, y0, h, look(4 + s)), col);
    if (back > ZC - o) b.add(P.block(-ix, ix, back, ZC - o, y0, h, look(6)), col);
    // 네 면을 도는 띠 장식
    const c = k % 2 ? C.gold : C.teal;
    const in0 = deep ? slot : ix;
    const band = { collide: false, cast: false, far: true };
    for (const s of [-1, 1]) {
      b.add(LP.box(o - in0, 0.5, 0.3, c).translate((s * (o + in0)) / 2, y0 + h - 0.7, ZC + o + 0.06), band);
      b.add(LP.box(0.3, 0.5, o * 2, c).translate(s * (o + 0.06), y0 + h - 0.7, ZC), band);
    }
    b.add(LP.box(o * 2, 0.5, 0.3, c).translate(0, y0 + h - 0.7, ZC - o - 0.06), band);
  }
  b.wall(0, Y + 14, ZC + 30, 90, 40, 3);
  S.capstone(b, { x: 0, y: Y + 32, z: ZC });
}

/** 정문: 거대한 기둥과 처마, 날개 달린 태양 */
function buildFront(b) {
  const { LP } = b;
  const z = ZC + 37.4;
  const y = Y;
  for (const s of [-1, 1]) b.add(LP.place(P.column({ h: 10, r: 1.15, seed: 14 + s }), { x: s * 5.4, y, z }));
  b.add(LP.place(LP.bevelBox(15, 2, 3.4, 0.3, C.stoneHi, { jitter: 0.06 }), { y: y + 10, z: z - 0.6 }), {
    collide: false,
  });
  b.add(LP.box(15.2, 0.5, 3.6, C.teal).translate(0, y + 10.7, z - 0.6), { collide: false });
  b.add(LP.place(LP.cyl(1.9, 1.9, 0.6, 14, C.goldHi), { y: y + 12, z: z + 1, rx: Math.PI / 2 }), { collide: false });
  b.add(LP.place(LP.ico(1, 0, C.ruby), { y: y + 12, z: z + 1.6, ry: 0.4 }), { mat: 'softglow' });
  const wing = [
    [2, 12.9],
    [7.6, 14.6],
    [6.4, 12.6],
    [2, 12.9],
    [6.4, 12.6],
    [2, 11.4],
  ];
  for (const s of [-1, 1]) {
    const v = wing.map(([wx, wy]) => [s * wx, y + wy, z + 0.8]);
    b.add(P.tris(s > 0 ? v : [2, 1, 0, 5, 4, 3].map((i) => v[i]), C.gold), { collide: false });
  }
}

function buildHall(b) {
  const { LP } = b;
  const y = Y;
  const soft = { collide: false, cast: false };
  b.add(LP.box(4.2, 0.08, 32, C.ruby, { jitter: 0.02 }).translate(0, y + 0.02, ZC + 20), soft);
  for (const s of [-1, 1]) b.add(LP.box(0.3, 0.1, 32, C.gold).translate(s * 1.8, y + 0.03, ZC + 20), soft);

  // 계단: 보이는 것은 단, 밟는 것은 경사면
  const z0 = ZC + 4;
  const z1 = ZC - 8;
  const n = 14;
  const steps = [];
  for (let i = 0; i < n; i++) {
    const d = (z0 - z1) / n;
    const mid = LP.lerp(z0, z1, i / n) - d / 2;
    const q = (DAIS * (i + 1)) / n;
    steps.push(LP.box(9, q, d + 0.02, i % 2 ? C.stoneHi : 0xeebd84).translate(0, y, mid));
    steps.push(LP.box(3.4, 0.05, d, C.ruby).translate(0, y + q, mid));
  }
  const run = z0 - z1;
  const side = [
    [0, 0],
    [run + 0.3, 0],
    [run + 0.3, DAIS],
    [run, DAIS],
    [0, 0.35],
  ];
  const ramp = LP.extrude(side, 9, 0)
    .rotateY(Math.PI / 2)
    .translate(0, y, z0);
  b.add(LP.merge(steps), { collider: ramp });
  b.add(P.block(-10.5, 10.5, z1, ZC - 20.4, y, DAIS, { cell: 2.2, row: 1.3, seed: 9 }));
  b.add(LP.box(21.2, 0.45, 0.3, C.teal).translate(0, y + DAIS - 0.8, z1 + 0.06), { collide: false });
  for (const s of [-1, 1]) {
    b.add(P.block(s * 4.5, s * 5.7, z0 + 0.4, z1, y, 1.5, { cell: 1.6, row: 0.8, seed: 12 }));
    b.add(
      LP.place(P.guardian({ seed: 3, gold: true }), { x: s * 7.6, y: y + DAIS, z: ZC - 17, ry: -s * 0.4, s: 1.25 }),
    );
    b.add(LP.place(P.guardian({ seed: 5 }), { x: s * 10.6, y, z: ZC + 16.5, ry: -s * 0.8, s: 1.2 }));
    b.add(LP.place(P.column({ h: 7.4, r: 0.85, seed: 40 + s }), { x: s * 11.4, y, z: ZC + 10.5 }));
    b.add(
      LP.merge([
        LP.cyl(0.14, 0.3, 1.5, 6, C.gold),
        LP.cyl(0.55, 0.3, 0.45, 8, C.goldHi).translate(0, 1.45, 0),
      ]).translate(s * 5, y, ZC + 18.6),
    );
  }
  const piles = [
    [-9, 5.5, 3.1],
    [9.2, 4.5, 3.4],
    [-9.6, -1.5, 2.8],
    [9.6, -3, 2.7],
    [-8.4, 12.2, 1.7],
    [8.2, 12.8, 1.5],
    [-7.4, -10.4, 1.6],
    [7.6, -10.6, 1.4],
  ];
  piles.forEach(([x, z, r], i) =>
    b.add(LP.place(P.treasure({ r, seed: i + 1 }), { x, y: z < -9 ? y + DAIS : y, z: ZC + z, ry: i })),
  );
  hallWalls(b);
  S.flames(b, [
    [-5, y + 1.9, ZC + 18.6, 1],
    [5, y + 1.9, ZC + 18.6, 1],
    [-5.1, y + 2, ZC + 3.6, 0.9],
    [5.1, y + 2, ZC + 3.6, 0.9],
    [-4.6, y + 8.4, ZC - 9.6, 1.1],
    [4.6, y + 8.4, ZC - 9.6, 1.1],
  ]);
  b.toy.many(
    'pot',
    [
      [-7, 14.5],
      [6.6, 15.2],
      [7.8, 14.6],
    ].map(([x, z]) => ({ x, z: ZC + z, y })),
    { color: C.gold, coins: 4 },
  );
  b.goal({ x: 0, y: y + DAIS, z: ZC - 14 });
}

function hallWalls(b) {
  const { LP } = b;
  const y = Y;
  const flat = { collide: false };
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      b.add(
        LP.place(P.glyph([3, 0, 4, 1][i], 1.7, i % 2 ? C.tealLo : C.teal), {
          x: s * 3.46,
          y: y + 3.6,
          z: ZC + 31.4 - i * 3.1,
          ry: (-s * Math.PI) / 2,
        }),
        flat,
      );
    }
    b.add(LP.box(0.12, 0.35, 15.4, C.gold).translate(s * 3.46, y + 5.2, ZC + 27.8), flat);
    b.add(LP.box(0.12, 0.6, 15.4, C.teal).translate(s * 3.46, y + 1.3, ZC + 27.8), flat);
    b.add(LP.box(0.16, 0.6, 40, C.teal).translate(s * 12.95, y + 5.9, ZC), flat);
    b.add(LP.box(0.2, 0.22, 40, C.gold).translate(s * 12.95, y + 5.5, ZC), flat);
    [14, 7, 0].forEach((z, i) => {
      b.add(
        LP.place(P.banner(2.2, 6.2, i % 2 ? C.teal : C.ruby, C.gold), {
          x: s * 14.3,
          y: y + 12.6,
          z: ZC + z,
          ry: (-s * Math.PI) / 2,
        }),
        { mat: 'foliage' },
      );
    });
  }
  // 뒷벽의 웃는 황금 태양
  const sun = [LP.place(LP.cyl(3, 3, 0.5, 18, C.goldHi), { rx: Math.PI / 2 })];
  for (let i = 0; i < 14; i++) {
    const ray = LP.cone(0.62, i % 2 ? 2.6 : 1.7, 4, i % 2 ? C.gold : C.ruby).translate(0, 3.2, 0);
    sun.push(LP.place(ray, { rz: (i / 14) * Math.PI * 2, sz: 0.5 }));
  }
  for (const s of [-1, 1]) sun.push(LP.place(LP.ico(0.4, 1, C.dark), { x: s, y: 0.3, z: 0.5, sy: 1.3, sz: 0.4 }));
  sun.push(
    LP.place(LP.paint(new THREE.TorusGeometry(0.5, 0.12, 4, 8, Math.PI), C.dark), { y: -0.35, z: 0.52, rz: Math.PI }),
  );
  b.add(LP.place(LP.merge(sun), { y: y + DAIS + 10.4, z: ZC - 19.3 }), flat);
}

/** 피라미드 옆과 뒤의 좁은 뜰: 돌아가 본 사람만 아는 보물 */
function buildBackyard(b) {
  const y = Y;
  b.coinLine([42.5, y + 0.9, -134], [42.5, y + 0.9, -196], 12);
  b.chest({ x: 0, y, z: -212, ry: 0, coins: 15 });
  b.toy.spinner({ x: -30, z: -211.6, y, s: 0.55 });
  b.toy.many(
    'pot',
    [
      [4, -212],
      [5.4, -212],
      [-4, -212.2],
    ],
    { y, color: C.gold },
  );
  b.heart(-42.5, y, -170);
}
