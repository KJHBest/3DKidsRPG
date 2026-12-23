// 길가의 볼거리: 큰길과 큰길 사이 빈 들판마다 멈춰 놀 자리를 하나씩 놓는다
import * as P from './props.js';
import { arch, rubble } from './rocks.js';
import { palms, pokes, tent } from './util.js';

const { C, TAU } = P;

export function buildRelics(b) {
  buildSpring(b);
  buildHide(b);
  buildColumns(b);
  buildGiantPot(b);
  buildMemory(b);
  buildCaravan(b);
  buildSundial(b);
}

/** 작은 샘: 야자 그늘과 비눗방울 */
function buildSpring(b) {
  const T = b.toy;
  const x = 50;
  const z = 88;
  palms(b, [
    [x - 5, z - 4, 8, 1],
    [x - 6.5, z + 2, 6, 2],
    [x + 5, z + 4.5, 7, 4],
  ]);
  T.freezePond({ x, z, r: 4.2, shallow: 0x8ff4e4, deep: 0x2aa3c4 });
  T.fish({ x, z, y: b.heightAt(x, z) + 0.3, water: false, r: 2.2 });
  for (const [dx, dz, s] of [
    [-4.6, 2.4, 1],
    [4.4, 2.2, 2],
    [2.6, -4.6, 3],
  ])
    b.prop(P.reeds(s), { x: x + dx, z: z + dz, s: 1.2 }, { mat: 'foliage' });
  T.bubbleMaker({ x: x + 8, z: z - 5, h: 9 });
  T.many('bush', [[x - 8, z - 1.5]], { color: 0x4fae5a, top: 0xb7e06a, flowers: true });
  T.critter({ x: x + 4, z: z - 4, kind: 'frog' });
  b.elementCoin('ice', x + 6.5, null, z + 8);
}

/** 덤불 숨바꼭질: 살금살금 움직이는 덤불 속 친구 찾기 */
function buildHide(b) {
  b.toy.hideSeek({
    x: -47,
    z: 97,
    ry: 0,
    title: '덤불 숨바꼭질',
    how: '몰래 움직이는 덤불을 찾아 콩!',
    bush: 0x9aa85a,
    berry: C.rubyHi,
    friend: 0xffc93c,
    quest: 'play',
  });
  tent(b, -36, 91, -1.9, { r: 3, h: 4.6, a: C.teal, b: C.cream });
  b.prop(P.potCluster(4), { x: -57, z: 86, ry: 1, s: 1.2 });
}

/** 무너진 기둥 길: 점점 높아지는 기둥을 폴짝폴짝 */
function buildColumns(b) {
  const list = [
    [-49, 3, 1.4],
    [-53, 0.6, 2.7],
    [-57.6, 0.4, 4],
    [-62, 2.4, 5.3],
    [-65.4, 6, 6.6],
  ];
  const y = b.heightAt(-57, 5);
  const { LP } = b;
  list.forEach(([x, z, h], i) => {
    const drum = LP.merge([
      LP.cyl(1.5, 1.7, h + 1.6, 10, C.stone, { jitter: 0.07 }),
      LP.cyl(1.85, 1.6, 0.5, 10, i % 2 ? C.teal : C.ruby).translate(0, h + 0.7, 0),
      LP.cyl(1.85, 1.85, 0.42, 10, C.stoneHi).translate(0, h + 1.2, 0),
    ]);
    b.add(drum.translate(x, y - 1.6, z));
    b.coin(x, y + h + 1, z);
  });
  b.toy.bell({ x: -66.6, z: 7.6, y: y + 6.62, s: 0.5, ry: 0.9, coins: 8, color: C.gold });
  b.prop(P.column({ h: 6, r: 1, broken: true, seed: 3 }), { x: -52, z: 9, dy: 0.7, rz: Math.PI / 2, ry: 0.6 });
  b.prop(rubble({ r: 2.6, n: 6, seed: 5 }), { x: -58, z: 7 });
}

/** 거인의 항아리: 반쯤 묻힌 채 보물을 쏟아 낸다 */
function buildGiantPot(b) {
  const x = 78;
  const z = 38;
  const giant = P.pot({ h: 10, r: 4.6, a: 0xd97b4a, b: C.teal, c: C.gold });
  b.prop(giant, { x, z, dy: 1.6, ry: 0.5, rz: 1.15 });
  b.prop(P.treasure({ r: 2.2, seed: 2 }), { x: x - 10, z: z + 5, dy: -0.2 });
  b.toy.many(
    'pot',
    [
      [x - 9, z + 9],
      [x - 12.6, z + 3],
      [x - 7.4, z + 0.4],
    ],
    { coins: 3, color: C.gold },
  );
  b.toy.critter({ x: x - 5, z: z + 9, kind: 'mouse', color: 0xd9b48a });
}

/** 기억의 돌판: 무너진 아치 아래에서 반짝인 차례대로 밟기 */
function buildMemory(b) {
  const { LP } = b;
  const x = 68;
  const z = -88;
  b.toy.memory({ x, z: z + 6, ry: 0, title: '기억의 돌판', how: '반짝인 차례대로 돌판을 밟아!', quest: 'play' });
  b.add(LP.place(arch({ w: 15, h: 8, t: 1.5, seed: 5 }), { x, z: z - 9, y: b.heightAt(x, z - 9), ry: 0.1 }));
  for (const s of [-1, 1]) b.prop(P.obelisk({ h: 6.5, seed: 9 + s }), { x: x + s * 7.5, z: z + 4 });
  b.prop(P.potCluster(2), { x: x + 8.4, z: z - 3 });
}

/** 낙타 행렬: 짐을 진 낙타 셋이 쉬고 있다. 건드리면 꾸벅 */
function buildCaravan(b) {
  const { LP } = b;
  const looks = [{ rug: C.ruby }, { rug: C.teal, color: 0xf0d2a8, hi: 0xfff0cf }, { rug: C.violet }];
  looks.forEach((look, i) => {
    const { body, head } = P.camel(look);
    const load = [-1, 1].map((s) =>
      LP.bevelBox(0.7, 0.8, 1, 0.12, [C.gold, C.ruby, C.teal][i]).translate(s * 0.75, 1.1, 0),
    );
    const geo = LP.merge([body.clone(), head.clone().translate(0, 1.35, 1.15), ...load]);
    b.toy.poke({
      x: -60 - i * 3.6,
      z: -47 + i * 4.4,
      ry: 2.2,
      s: 1.35 - i * 0.12,
      geo,
      react: 'squash',
      sfx: 'honk',
      collide: true,
      r: 1,
      coins: 2,
    });
  });
  b.toy.many(
    'crate',
    [
      [-56, -44],
      [-55.4, -45.6],
      [-64, -43],
    ],
    { look: 'gift' },
  );
  b.prop(P.carpet(3, 4.4, C.violet, C.gold, C.cream), { x: -58, z: -39, ry: 0.4, dy: 0.05 }, { collide: false });
}

/** 노래하는 해시계: 둘레의 돌을 차례로 치면 도레미 */
function buildSundial(b) {
  const { LP } = b;
  const x = -62;
  const z = -90;
  const y = b.heightAt(x, z);
  const face = [
    LP.cyl(7.4, 7.8, 0.5, 24, C.stoneLo, { up: C.stoneHi }),
    LP.cyl(6, 6, 0.56, 24, C.teal),
    LP.cyl(5.5, 5.5, 0.6, 24, 0xffeec8),
    LP.cyl(1.2, 1.2, 0.7, 12, C.gold),
  ];
  for (let i = 0; i < 12; i++)
    face.push(
      LP.place(LP.box(0.3, 0.06, 1.3, C.ruby), {
        x: Math.sin((i / 12) * TAU) * 4.6,
        z: Math.cos((i / 12) * TAU) * 4.6,
        y: 0.6,
        ry: (i / 12) * TAU,
      }),
    );
  b.add(LP.merge(face).translate(x, y - 0.35, z));
  b.add(
    LP.place(
      LP.extrude(
        [
          [0, 0],
          [4, 0],
          [0, 4.6],
        ],
        0.5,
        C.gold,
        { bevel: 0.1 },
      ),
      { x, z, y: y + 0.2, ry: 2.2 },
    ),
  );
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    const color = [0xff6f7d, 0xffa45c, 0xffd34d, 0x8fd66a, 0x4fc8b8, 0x5fa8f0, 0x9a86ee, 0xff8fc8][i];
    const geo = LP.merge([
      LP.bevelBox(1.1, 1.5 + (i % 2) * 0.35, 0.8, 0.2, C.stone),
      LP.place(LP.ico(0.42, 1, color), { y: 2 + (i % 2) * 0.35 }),
    ]);
    b.toy.poke({
      x: x + Math.sin(a) * 9.6,
      z: z + Math.cos(a) * 9.6,
      ry: a,
      geo,
      react: 'hop',
      sfx: 'note',
      n: [0, 2, 4, 5, 7, 9, 11, 12][i],
      colors: [color, 0xffffff],
      collide: true,
      coins: 1,
      r: 0.7,
    });
  }
}
