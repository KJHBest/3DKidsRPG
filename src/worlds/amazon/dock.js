// 구역 1 통나무 나루: 시작점, 배 고리 경주, 모래성, 뿌리 아치
import * as LP from '../../gfx/lowpoly.js';
import { P, limb } from './shape.js';
import { raft } from './houses.js';
import { fern, flowerPatch } from './plants.js';
import { fallenLog, glowShrooms } from './blooms.js';
import { Snap } from './wildlife.js';
import { jumpingFish } from './life.js';
import { palm } from './forest.js';
import { LEAF, keep, plant, relic } from './kit.js';
import { BoatRace } from './stage.js';

/** 길 위로 걸친 거대한 뿌리. 액자처럼 하늘나무를 감싼다 */
function rootArch(b, x, z, ry, s = 1) {
  const o = { sides: 7, seg: 12, top: P.moss, jitter: 0.1 };
  const wood = LP.merge([
    limb(
      [
        [-7.5, -1, 0.6],
        [-6.6, 4, 0.2],
        [-3.4, 8.2, 0],
        [1.4, 9, 0.2],
        [5.6, 6.2, 0],
        [7.4, 1.6, -0.2],
        [8, -1, 0],
      ],
      1.25,
      1,
      P.bark,
      o,
    ),
    limb(
      [
        [-8.4, -1, 2],
        [-6.2, 3, 1.4],
        [-4.6, 7.4, 0.8],
        [0.4, 10.4, 0.2],
        [4.4, 8.4, -0.6],
      ],
      0.8,
      0.3,
      P.barkDeep,
      o,
    ),
    limb(
      [
        [9.4, -1, 1.6],
        [7.6, 3, 1],
        [4.6, 7.2, 0.4],
        [1.2, 8.6, 0.6],
      ],
      0.7,
      0.3,
      P.barkDeep,
      o,
    ),
  ]);
  const at = { x, z, ry, s, y: b.heightAt(x, z) };
  b.prop(wood, at);
  const c = Math.cos(ry) * s;
  const n = -Math.sin(ry) * s;
  for (const [u, y] of [
    [-5, 6.4],
    [-1.6, 8.4],
    [2.4, 8.9],
    [5, 6.8],
  ]) {
    b.prop(fern({ seed: u + 9, n: 6, len: 1.4 }), { x: x + c * u, z: z + n * u, y: at.y + (y + 0.7) * s }, LEAF);
  }
}

export function buildDock(b) {
  keep([0, 150, 9], [14, 136, 6], [-26, 148, 9], [30, 146, 8], [-12, 128, 7], [4, 112, 15]);
  b.zone({ id: 'dock', name: '통나무 나루', x: 0, z: 142, r: 34, icon: 'flag', color: 0xffc27a });
  b.checkpoint({ x: -4.6, z: 138, r: 11, yaw: 0, name: '나루' });
  pier(b);
  rootArch(b, 5.2, 112.4, 0.14, 1.42);
  // 시작 화면 앞쪽에 배 전체가 보이게
  b.prop(raft(), { x: -12.5, z: 128, y: b.heightAt(-12.5, 128) + 0.3, ry: 0.55, s: 1.15 }, {});
  b.prop(fallenLog({ len: 7, seed: 3 }), { x: 15, z: 122, ry: 0.5 }, {});
  relic(b, glowShrooms({ seed: 4 }), { x: 17, z: 119.5, s: 1.3 }, false);

  b.npc({
    x: 5.4,
    z: 139,
    ry: -0.8,
    name: '사공 두둥이',
    color: 'orange',
    lines: [
      '신비한 아마존에 온 걸 환영해!',
      '저기 우뚝 솟은 게 하늘나무야. 길을 따라가 봐.',
      '물 위의 배도 마음껏 몰아 봐!',
      '곳곳에 아기 슬라임이 숨어 있대. 삐약 소리를 따라가 봐!',
    ],
  });
  b.sign({ x: 6.2, z: 126, ry: -0.5, text: '앞으로: 나무집 마을 / 왼쪽 바닷길: 나비 온실' });

  boardwalk(b);
  // 물놀이
  const boat = b.ride.vehicle({
    id: 'boat',
    kind: 'boat',
    x: 5.6,
    y: 0,
    z: 170.6,
    ry: Math.PI / 2,
    quest: 'ride',
    zone: { x: 30, z: 150, r: 130 },
  });
  // 발판은 선착장 끝, 배 바로 옆. 시계는 배에 탄 순간부터 간다
  const race = b.toy.ringRace({
    x: -2.6,
    y: 1.06,
    z: 174.6,
    ry: 0.6,
    title: '뱃길 고리 경주',
    how: '배를 타고 고리를 통과해!',
    time: 60,
    quest: 'play',
    r: 3,
    rings: [
      [24, 1.4, 170],
      [38, 1.4, 173],
      [54, 1.4, 173],
      [66, 1.4, 166],
      [54, 1.4, 174],
      [34, 1.4, 174],
      [16, 1.4, 172],
    ],
  });
  new BoatRace(b, race, boat);
  b.toy.fish({ x: -14, z: 170, y: 0, water: false });
  jumpingFish(b, { x: -34, z: 171, dir: 1.3 });
  jumpingFish(b, { x: 44, z: 172, dir: 4, phase: 2 });
  new Snap(b, b.album, { kind: 'turtle', x: -46, z: 153, ry: 0.6 });

  // 모래밭
  const castles = [
    [-25, 151],
    [-27, 149.2],
    [-24, 148.6],
    [-22.6, 150.6],
  ];
  b.toy.many('crate', castles, { look: 'sandcastle' });
  b.toy.many(
    'crate',
    [
      [30, 148],
      [31.6, 147.2],
      [30.6, 145.8],
    ],
    { look: 'barrel' },
  );
  b.toy.many(
    'critter',
    [
      [-32, 150],
      [27, 152],
    ],
    { kind: 'crab' },
  );
  b.toy.ball({ x: -30, z: 144, look: 'beach', r: 0.8 });
  b.toy.goalNet({ x: -42, z: 144, ry: Math.PI / 2 });
  b.toy.baby({ x: 33.5, z: 144.2 });
  b.toy.many(
    'bush',
    [
      [34, 143],
      [-8, 122],
      [-16, 134],
      [18, 143],
    ],
    { flowers: true },
  );
  b.toy.bush({ x: 35, z: 145.4 });
  b.ride.cannon({ id: 'cannon', label: '코코넛 대포', x: 15, z: 136, ry: 0, to: [13, 82], coins: 8 });

  b.coinLine([0, null, 144], [2, null, 122], 9);
  b.coinArc([-1, 4, 160], [-1, 1.8, 172], 6, 1);
  const beds = [
    flowerPatch({ seed: 1, n: 14, rad: 2.2, color: P.magenta, top: P.magentaTop }),
    flowerPatch({ seed: 2, n: 14, rad: 2.2, color: 0xff8a3c, top: 0xffd08a }),
  ];
  for (const [x, z, k] of [
    [-8.4, 133, 0],
    [-9.6, 131, 0],
    [9, 131, 1],
    [10.6, 129, 1],
    [-7, 120, 1],
    [13, 116, 0],
    [-4, 111, 0],
  ])
    b.prop(beds[k], { x, z, ry: x }, LEAF);
}

/** 석호로 뻗은 통나무 선착장 */
function pier(b) {
  const parts = [];
  const y = 1.05;
  for (let i = 0; i < 17; i++) {
    parts.push(
      LP.box(4.4 + (i % 3) * 0.15, 0.24, 0.9, [0xd9a066, 0xc98d55, 0xe6b27a][i % 3], { seed: i }).translate(
        -1,
        y - 0.24,
        157 + i,
      ),
    );
  }
  parts.push(LP.box(9, 0.26, 6, 0xd9a066, { top: 0xf0c48a }).translate(-1, y - 0.25, 175));
  const posts = [
    [-3.4, 160],
    [1.4, 160],
    [-3.4, 166],
    [1.4, 166],
    [-5.4, 172.4],
    [3.4, 172.4],
    [-5.4, 177.6],
    [3.4, 177.6],
  ];
  posts.forEach(([x, z], i) => {
    parts.push(LP.cyl(0.26, 0.32, 5.2, 7, P.bark, { top: P.woodTop }).translate(x, y - 3.8, z));
    parts.push(LP.ico(0.34, 0, i % 2 ? 0xffc04d : P.magenta).translate(x, y + 1.55, z));
  });
  b.add(LP.merge(parts), { collide: true });
}

/** 시작 발밑의 널빤지 길과 양옆 야자·짐 더미 */
function boardwalk(b) {
  const planks = [];
  for (let i = 0; i < 13; i++) {
    const g = LP.box(4.2 + (i % 3) * 0.3, 0.14, 0.86, [0xe6b27a, 0xd9a066, 0xf0c48a][i % 3], { seed: i });
    planks.push(
      LP.place(g, {
        x: (i % 2) * 0.12,
        y: (b.heightAt(0, 144.6 + i) ?? 1.7) - 0.05,
        z: 144.6 + i,
        ry: ((i * 7) % 5) * 0.012,
      }),
    );
  }
  b.add(LP.merge(planks), { collide: false });
  const palms = [palm({ seed: 4, h: 7 }), palm({ seed: 5, h: 9.5, len: 4.6 })];
  for (const [x, z, k] of [
    [-9.5, 146, 1],
    [-12, 143.4, 0],
    [-10, 152.6, 0],
    [10.4, 150.4, 1],
    [13.6, 147.6, 0],
    [22, 154, 1],
    [-20, 144, 1],
  ]) {
    plant(b, palms[k], { x, z, ry: x * 2 }, { solid: true });
  }
  const pack = LP.merge([
    LP.bevelBox(1.4, 1.2, 1.3, 0.08, 0xd9a066),
    LP.place(LP.bevelBox(1, 0.9, 1, 0.08, 0xf0c48a), { x: 0.2, y: 1.2, ry: 0.5 }),
    LP.cyl(0.5, 0.44, 1, 8, 0x9a6238, { top: 0xc98d55 }).translate(1.4, 0, 0.3),
    LP.place(LP.torus(0.5, 0.16, 6, 12, 0xff7a5c), { x: -1, y: 0.5, z: 0.5, rx: 0.3, ry: 0.7 }),
  ]);
  b.prop(pack, { x: 7.8, z: 146.6, ry: -0.5 }, {});
  b.prop(pack.clone(), { x: -7.2, z: 141.4, ry: 1.2 }, {});
}
