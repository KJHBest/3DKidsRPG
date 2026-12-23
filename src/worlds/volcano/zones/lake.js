// 용암 호수: 검은 바위 섬, 밟으면 튀는 용암 방울, 거북 발판, 용암 배로 고리 경주
import * as LP from '../../../gfx/lowpoly.js';
import { LAKE_Y } from '../layout.js';
import { crystals, columns, lamps, flags } from '../place.js';
import { placeFall } from '../fx.js';
import { turtle, jumpingFish, lavaRaft } from '../life.js';
import { BoatRace } from '../../amazon/stage.js';
import { basaltIsle } from '../models/island.js';

export function lake(b, T, P) {
  b.zone({ id: 'lake', name: '용암 호수', x: 0, z: 12, r: 60, icon: 'car' });
  const y = LAKE_Y;
  // 가운데 섬과 바위들
  b.prop(basaltIsle(8.5, 5), { x: 0, y: -2.6, z: 13 }, {});
  b.prop(basaltIsle(5, 4.6), { x: -40, y: -2.8, z: 12 }, {});
  b.prop(basaltIsle(5, 4.6), { x: 42, y: -2.8, z: 14 }, {});
  const top = 2.4;
  crystals(
    b,
    [
      [-3.6, 16.6, 3.4, 'mint'],
      [4.4, 9.4, 2.4, 'violet'],
    ],
    { y: top },
  );
  crystals(
    b,
    [
      [-42, 9.6, 3, 'violet'],
      [44, 16.4, 3.4, 'mint'],
    ],
    { y: 1.8 },
  );
  T.fish({ x: 14, y, z: 14, water: false, r: 4 });
  T.many('pot', [
    { x: -2, z: 9, y: top },
    { x: 4, z: 16, y: top },
  ]);
  T.torch({ x: 5.4, z: 12.4, y: top, look: 'stone', any: true });
  T.spinner({ x: 0.4, z: 13, y: top, r: 1.9 });
  b.chest({ x: -40, y: 1.8, z: 13, ry: 0.5 });

  // 속성이 없어도 건널 수 있는 방울 징검다리
  const hop = [
    [-9, 32],
    [-9.6, 26],
    [-8, 20.4],
  ];
  const hop2 = [
    [9, 6.6],
    [9.4, 0.6],
    [8, -5],
  ];
  [...hop, ...hop2].forEach(([x, z], i) => P.bubble({ x, y: y - 0.2, z, n: i * 2 }));
  for (const [x, z] of [
    [-26, 16],
    [-20.6, 13],
    [-32, 15],
    [22, 17],
    [28, 15],
    [34, 15.6],
  ])
    P.bubble({ x, y: y - 0.2, z, n: 6 });
  hop.forEach(([x, z]) => b.coin(x, y + 4.2, z));
  hop2.forEach(([x, z]) => b.coin(x, y + 4.2, z));
  turtle(
    b,
    [
      [22, 2.6, 30],
      [22, 2.6, -3],
    ],
    { speed: 4 },
  );

  // 불·얼음 코인: 호수 앞뒤
  b.elementCoin('fire', 4, null, 43);
  b.elementCoin('ice', -4, null, 43);
  b.elementCoin('fire', -34, null, -13);
  b.elementCoin('ice', 36, null, -13);
  lavaRaft(b);

  // 용암 배
  const zone = { x: 0, z: 14, r: 66 };
  const o = { kind: 'boat', y: y - 0.05, floats: ['lava'], zone, tune: { speed: 13 }, label: '용암 배' };
  const boat = b.ride.vehicle({ ...o, id: 'lavaboat', x: 14, z: 33, ry: Math.PI, colors: { body: 0xd8483c, trim: 0xffc850 } });
  b.ride.vehicle({ ...o, id: 'lavaboat2', x: -20, z: 33, ry: Math.PI, colors: { body: 0x4a8ad8, trim: 0xffe6cc } });
  const race = T.ringRace({
    x: 19,
    z: 41,
    ry: 0,
    r: 2.6,
    quest: 'game',
    title: '용암 배 고리 경주',
    how: '빨간 용암 배를 타고 고리를 지나가!',
    time: 60,
    rings: [
      [14, 25],
      [22, 14],
      [32, 5],
      [48, 6],
      [56, 14],
      [46, 24],
      [30, 26],
    ].map(([x, z]) => [x, y + 1.5, z]),
  });
  new BoatRace(b, race, boat);

  jumpingFish(b, [
    [-22, y, 26, 1],
    [32, y, 22, 1.2, 6, 4],
    [-52, y, 14, 1.1],
    [52, y, 6, 1, 4],
    [-14, y, 2, 1.2, 6, 3.6],
  ]);
  shore(b, T);
}

function shore(b, T) {
  columns(b, [
    [-64, 30, 6, 1.3, 9],
    [-70, 18, 4, 1.1],
    [66, 30, 5, 1.2, 8],
    [72, 16, 4, 1],
    [-30, 40, 3.4, 1],
    [30, 42, 3, 0.9],
    [-50, -8, 3.6, 1],
    [54, -8, 3.4, 1],
  ]);
  lamps(b, [
    [-5.5, 40],
    [5.5, 40],
    [-9, -11],
    [9, -11],
    [-46, -20.5],
    [46, -20.5],
  ]);
  flags(b, [
    [12, 44, 0xf0763e, 5.5],
    [-16, 44, 0x35c4c4, 5.5],
  ]);
  // 화산 바깥 절벽에서 호숫가로 쏟아지는 용암 폭포
  for (const [x, w] of [
    [-31, 4.4],
    [31, 4.4],
  ]) {
    const z = -110 + Math.sqrt(83 * 83 - x * x) + 1.4;
    placeFall(b, { x, y: 10.6, z, ry: (x / 83) * 1.05 }, w, 7.2, 'lava', { lip: 3 });
    b.prop(
      LP.cyl(4, 4.4, 0.5, 9, 0x4b3f78, { jitter: 0.1 }),
      { x: x * 1.05, z: z + 3.4, dy: -0.2 },
      { collide: false },
    );
    b.prop(LP.cyl(3.1, 3.1, 0.12, 9, 0xff9a3c), { x: x * 1.05, z: z + 3.4, dy: 0.28 }, { mat: 'softglow' });
  }
  b.enemy({ x: -58, z: -15, range: 5, axis: 'x' });
  b.enemy({ x: 60, z: -14, range: 5, axis: 'x' });
  T.many(
    'bush',
    [
      [-24, 42],
      [38, 40],
      [-74, -2],
      [76, -2],
    ],
    { color: 0xa8407c, top: 0xffa24e },
  );
  T.many('pinwheel', [
    [-14, -9.6],
    [14, -9.6],
  ]);
  T.bell({ x: -22, z: -12, ry: 0 });
  T.many(
    'crate',
    [
      [24, -12],
      [25.4, -13],
      [26.4, -11.4],
    ],
    { look: 'barrel' },
  );
  b.coinLine([0, 46], [0, 38], 4);
  b.coinLine([-84, 4], [-14, -15], 11);
  b.coinLine([14, -15], [84, 4], 11);
  b.coinRing(0, 2.4, 13, 5.4, 8);
}
