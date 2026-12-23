// 스핑크스 물길 사원: 불의 문 → 물길 잇기 → 분수를 얼려 오르기
import * as P from './props.js';
import * as S from './fx.js';
import { TEMPLE } from './layout.js';
import { buildWaterway } from './templeWater.js';
import { palms, stone } from './util.js';

const { C } = P;
const T = TEMPLE;

export function buildTemple(b) {
  buildWalls(b);
  buildGate(b);
  buildCourt(b);
  const fountains = buildFountains(b);
  buildWaterway(b, fountains);
}

/** 사원과 피라미드를 한 바퀴 두르는 큰 담. 마디마다 높이와 장식이 다르다 */
function buildWalls(b) {
  const { LP } = b;
  const o = (seed) => ({ cell: 3.6, row: 1.9, seed });
  const span = 21;
  for (const s of [-1, 1]) {
    let i = 0;
    for (let z = T.front; z > T.back; z -= span, i++) {
      const z1 = Math.max(T.back - 2, z - span);
      const top = 13.4 + [0, 1.3, 0.5, 1.9][i % 4];
      stone(b, s * 45, s * 48.4, z, z1, -0.5, top + 0.5, o(i * 3 + s + 5), true);
      b.add(LP.box(3.7, 0.55, z - z1, i % 2 ? C.teal : C.tealLo).translate(s * 46.7, top - 1.1, (z + z1) / 2), {
        collide: false,
        far: true,
        cast: false,
      });
      // 버팀벽과 그 위의 황금 구슬
      b.add(P.block(s * 44.4, s * 50, z + 1.4, z - 1.4, -0.5, top + 1.9, o(i + 40)), { far: true });
      b.add(LP.ico(0.9, 1, C.gold).translate(s * 47.2, top + 2.2, z), { collide: false, far: true });
      if (i % 2 === 0) {
        const kind = [3, 0, 2, 4][(i / 2) % 4];
        b.add(LP.place(P.glyph(kind, 4.4, C.ruby), { x: s * 48.5, y: 6.6, z: (z + z1) / 2, ry: (s * Math.PI) / 2 }), {
          collide: false,
        });
      }
    }
    b.wall(s * 46.7, 0, (T.front + T.back) / 2, 3, 60, T.front - T.back + 6);
    // 앞벽: 가운데 문만 남긴다
    stone(b, s * 6.4, s * 45, T.front + 0.4, T.front - 3, 1, 9.4, o(60 + s), true);
    b.add(LP.box(38.6, 0.5, 3.8, C.teal).translate(s * 25.7, 9.2, T.front - 1.3), {
      collide: false,
      far: true,
      cast: false,
    });
    b.wall(s * 25.7, 9, T.front - 1.3, 38.6, 50, 3);
  }
  // 뒷벽
  for (let i = 0; i < 4; i++) {
    const x = -45 + i * 22.5;
    const top = 13.6 + (i % 2) * 1.6;
    stone(b, x, x + 22.5, T.back, T.back - 3.4, -0.5, top + 0.5, o(i + 80), true);
    b.add(LP.box(22.5, 0.55, 3.7, C.teal).translate(x + 11.25, top - 1.1, T.back - 1.7), {
      collide: false,
      far: true,
      cast: false,
    });
    b.add(LP.place(P.glyph([2, 0, 3, 4][i], 4.6, C.ruby), { x: x + 11.25, y: 6.6, z: T.back - 3.5, ry: Math.PI }), {
      collide: false,
    });
  }
  b.wall(0, 0, T.back - 1.7, 96, 60, 3);
}

/** 쌍둥이 스핑크스가 지키는 불의 문 */
function buildGate(b) {
  const { LP } = b;
  for (const s of [-1, 1]) {
    const geo = P.sphinx({ sleepy: s < 0, seed: s + 3 });
    b.add(LP.place(geo, { x: s * 16, y: 1.9, z: -24, ry: 0 }), {
      collider: P.sphinxCollider().translate(s * 16, 1.9, -24),
      far: true,
    });
    b.add(LP.place(P.column({ h: 11, r: 1.25, seed: 30 + s }), { x: s * 6.9, y: 1.9, z: T.front + 1.6 }));
    b.toy.torch({ x: s * 7.4, z: -36, look: 'stone', lit: true });
  }
  b.add(LP.place(LP.bevelBox(19, 2.2, 4, 0.3, C.stoneHi, { jitter: 0.05 }), { y: 12.6, z: T.front - 0.6 }), {
    far: true,
  });
  b.add(LP.box(19.2, 0.5, 4.2, C.teal).translate(0, 13.3, T.front - 0.6), { collide: false });
  b.add(LP.place(LP.cyl(1.9, 1.9, 0.7, 14, C.goldHi), { y: 15.6, z: T.front + 1.2, rx: Math.PI / 2 }), {
    collide: false,
  });
  b.add(LP.place(LP.ico(1, 0, C.ruby), { y: 15.6, z: T.front + 2, ry: 0.4 }), { mat: 'softglow' });
  b.wall(0, 12, T.front - 1.3, 14, 40, 3);
  b.elementCoin('water', 0, null, -26);
  b.fireWall({ x: 0, y: 2.3, z: T.front - 0.6, w: 11.6, h: 5.4, blockW: 16, blockH: 14 });
}

/** 안뜰: 양쪽에 정원, 가운데에 물길 */
function buildCourt(b) {
  const { LP } = b;
  const y = T.court;
  palms(b, [
    [-39, -53, 7.5, 0.4],
    [-35.5, -71, 6.4, 2],
    [38, -55, 8, 1.2],
    [34, -71, 6.2, 3],
    [26, -52, 5.6, 5],
  ]);
  for (const [x, z, h] of [
    [-24, -52, 6.5],
    [18, -54, 7.2],
    [30, -64, 4],
  ])
    b.prop(P.column({ h, r: 0.9, broken: h < 7, seed: h * 3 }), { x, z });
  for (const [x, z, s] of [
    [22, -66, 1],
    [-21, -72, 2],
    [41, -63, 3],
    [-40, -62, 4],
  ])
    b.prop(P.reeds(s), { x, z, s: 1.2 }, { mat: 'foliage' });
  b.toy.many(
    'flowerBed',
    [
      [31, -58],
      [16, -68],
    ],
    { flower: 'tulip', colors: [0xff8fb8, 0xffd34d, 0x8fd8ff] },
  );
  b.toy.many(
    'pot',
    [
      [9.5, -51],
      [11, -51.6],
      [10, -53],
      [-10, -50.6],
      [-8.6, -51.4],
      [38, -68],
    ],
    { color: C.teal },
  );
  b.toy.critter({ x: 25, z: -60, kind: 'frog' });
  b.toy.butterflies({ x: 33, z: -62 });
  b.chest({ x: 41, z: -58, ry: -1.4, coins: 12 });
  b.enemy({ x: 22, z: -57, range: 4, color: 0xa8456e });
  b.npc({
    x: 5.6,
    z: -53.5,
    ry: -0.7,
    name: '시원이',
    color: 'mint',
    outfit: { hat: 'flower' },
    lines: [
      '물길이 끊어져서 분수가 잠들었어.',
      '동그란 돌판을 콩콩 쳐서 홈을 이어 줘!',
      '분수가 솟으면 얼려서 계단을 만들어!',
    ],
  });
  paveCourt(b, y);
  b.checkpoint({ x: -3.6, z: -52, yaw: 0, name: '사원 안뜰' });
  // 연못 가장자리 돌턱
  for (const s of [-1, 1])
    b.add(
      P.block(s * 5, s * 45, T.pool0 + 1.2, T.pool0 + 0.2, y - 0.6, 0.95, {
        cell: 3,
        row: 1,
        seed: 7,
        colors: [C.stoneHi, C.stone],
      }),
    );
  for (const [x, z, s] of [
    [-14, -82, 1],
    [12, -81, 2],
    [-24, -86, 3],
    [18, -87, 4],
    [-36, -81, 6],
    [38, -84, 5],
  ])
    b.add(LP.place(P.lotus(s), { x, y: T.water + 0.14, z, s: 1.3 }), { collide: false });
}

/** 안뜰 바닥: 청록 띠를 두른 돌바닥과 큰 물결 모자이크 */
function paveCourt(b, y) {
  const { LP } = b;
  const parts = [];
  const strip = (x0, x1, z0, z1, h, color) =>
    parts.push(LP.box(x1 - x0, 0.06, z1 - z0, color, { jitter: 0.03 }).translate((x0 + x1) / 2, y + h, (z0 + z1) / 2));
  const R = LP.rng(6);
  // 서로 다른 크기의 돌판을 깔되 가장자리는 모래에 덮인 듯 이가 빠졌다
  for (let x = -40; x < 40; x += 4) {
    for (let z = -73; z < -52; z += 4) {
      const edge = Math.max(Math.abs(x + 2) - 22, 0) / 18;
      if (R() < 0.12 + edge * 0.75) continue;
      const w = R.range(1.75, 1.9);
      strip(
        x + 2 - w,
        x + 2 + w,
        z + 2 - w,
        z + 2 + w,
        -0.035,
        [0xf3d6a2, 0xebc690, 0xf9e2b6, 0xe6bb8c][Math.floor(R() * 4)],
      );
    }
  }
  for (const s of [-1, 1]) strip(s * 5.2 - 0.3, s * 5.2 + 0.3, -64, -50, 0.0, C.teal);
  // 물결무늬 원판: 아이가 한가운데 서 보고 싶은 자리
  const rings = [
    [4.6, C.gold],
    [4.1, 0xffeec8],
    [3.1, C.teal],
    [2.5, 0xffeec8],
    [1.2, C.tealHi],
  ];
  rings.forEach(([r, c], i) =>
    parts.push(LP.cyl(r, r, 0.05, 24, c, { jitter: 0.02 }).translate(0, y - 0.01 + i * 0.012, -57)),
  );
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    parts.push(
      LP.place(LP.box(0.36, 0.05, 1.1, i % 2 ? C.ruby : C.gold), {
        x: Math.sin(a) * 1.85,
        y: y + 0.045,
        z: -57 + Math.cos(a) * 1.85,
        ry: a,
      }),
    );
  }
  b.add(LP.merge(parts), { collide: false, cast: false });
}

/** 북쪽 물의 벽과 분수 셋. 물길을 이을 때까지 분수는 잠들어 있다 */
function buildFountains(b) {
  const { LP } = b;
  const wallZ = -90.6;
  const base = 0;
  stone(b, -45, 45, wallZ, -96, base, T.plaza + 0.05, { cell: 3, row: 1.6, seed: 3 }, true);
  b.add(
    P.block(-45, 45, wallZ + 0.45, wallZ + 0.1, 10.5, 0.75, {
      cell: 1.8,
      row: 0.8,
      colors: [C.teal, C.tealLo],
      top: C.teal,
      seed: 5,
    }),
    { collide: false },
  );
  b.add(P.block(-45, 45, wallZ + 0.3, wallZ + 0.1, 9.95, 0.3, { colors: [C.gold, C.goldHi], seed: 6 }), {
    collide: false,
  });
  for (const x of [-34, -24, -16, -7.2, 7.2, 16, 25, 35])
    b.add(LP.place(P.column({ h: 12.2, r: 0.95, seed: x + 40 }), { x, y: base, z: wallZ + 0.7 }));
  const spouts = [-29, -11.6, 11.6, 30];
  for (const x of spouts) {
    // 선반을 딛고 분수 없이 올라가지 못하게 부딪히는 몸은 두지 않는다
    b.add(LP.place(P.guardian({ seed: 4 }), { x, y: 6.2, z: wallZ + 0.5, s: 0.95 }), { collide: false });
    b.add(LP.place(LP.bevelBox(3.4, 0.6, 2, 0.1, C.stoneLo), { x, y: 5.65, z: wallZ + 0.7 }), { collide: false });
  }
  S.falls(
    b,
    spouts.map((x) => ({ x, z: wallZ + 1.75, y0: 6.2, y1: T.water - 0.1, w: 1.9, bow: 0.8 })),
    { a: 0xf4ffff, b: 0x5fd8e0, speed: 2.2 },
  );
  [3, 2, 1].forEach((k, i) =>
    b.add(LP.place(P.glyph(k, 1.9), { x: (i - 1) * 3.1, y: 7.6, z: wallZ + 0.02 }), { collide: false }),
  );

  const list = [
    [-4.6, -79.4, 2.2],
    [0, -83, 4.5],
    [3.7, -87, 6.8],
    [22.4, -84, 3.7],
  ];
  const geysers = list.map(([x, z, h]) => {
    b.add(LP.cyl(1.9, 2.2, 2.8, 9, C.stone, { up: C.tealHi }).translate(x, 0.2, z));
    const g = b.geyser({ x, y: T.water, z, h, r: 1.3, color: C.stoneHi });
    g.active = false;
    g.w.visible = false;
    return g;
  });
  // 별이 있는 옆길: 분수 → 돌 단
  b.add(P.block(26.6, 32, -80, -88.5, 0, 9.1, { cell: 2, row: 1.3, seed: 8 }));
  b.add(LP.box(5.6, 0.4, 8.7, C.teal).translate(29.3, 8.2, -84.25), { collide: false });
  b.star(29.6, 10.5, -84.2);
  for (const s of [-1, 1])
    b.add(LP.place(P.column({ h: 4.7, r: 0.6, seed: 5 + s }), { x: 16.5, y: 1.4, z: -84 + s * 4.4 }));
  b.elementCoin('ice', 8, null, -72);
  return geysers;
}
