// 아기 용 둥지: 용 알 다섯을 데워 깨우고, 큰 용을 타고 화산을 한 바퀴 돈다
import { crystals, columns, lamps, flags } from '../place.js';
import { dragonFlight } from '../rides.js';
import { ribArch, dragonStatue, clawRock } from '../models/lair.js';
import { flyingDragons } from '../life.js';

export function nest(b, T, P) {
  b.zone({ id: 'nest', name: '아기 용 둥지', x: -134, z: -84, r: 54, icon: 'baby' });
  b.checkpoint({ x: -122, z: -48, r: 8 });
  b.sign({ x: -117, z: -50, ry: 0.9, text: '알 다섯 개가 오들오들… 불로 따뜻하게 데워 주자!' });
  b.npc({
    x: -128,
    z: -56,
    ry: 0.6,
    name: '용용이',
    color: 'green',
    lines: ['불 슬라임이 알 옆에 있으면 따끈따끈해져!', '꼭대기에서 큰 용을 타면 화산을 한 바퀴 돌 수 있어.'],
  });
  b.elementCoin('fire', -118, null, -56);
  b.elementCoin('fire', -138, null, -78);
  b.elementCoin('fire', -106, null, -88);

  const eggs = [
    [-112, -66],
    [-146, -64],
    [-108, -98],
    [-152, -80],
    [-126, -116],
  ];
  eggs.forEach(([x, z], i) => P.egg({ x, z, look: i, quest: 'egg', ry: i }));
  dragonFlight(b);

  // 큰 뼈 아치 길과 용 석상
  for (const [x, z, ry, s] of [
    [-124.6, -66, 0.4, 1.15],
    [-129, -73.4, 0.6, 1],
    [-136, -84, 0.62, 0.9],
  ])
    b.prop(ribArch(), { x, z, ry, s }, {});
  b.prop(dragonStatue(), { x: -160, z: -106, ry: 1.0, s: 1.5 }, { far: true });
  for (const [x, z, ry, s] of [
    [-164, -72, 0.4, 2.2],
    [-104, -118, 1.4, 1.7],
    [-168, -90, 2, 1.6],
    [-96, -72, 0.2, 1.3],
    [-150, -46, 2.6, 1.6],
    [-138, -132, 0.9, 2.1],
  ])
    b.prop(clawRock(), { x, z, ry, s, dy: -0.6 }, { far: s > 2 });
  columns(
    b,
    [
      [-100, -50, 5, 1.1, 8],
      [-152, -124, 6, 1.2, 9],
      [-172, -60, 5, 1.1],
    ],
    { color: 0xa06c72, top: 0xe0b884 },
  );
  crystals(b, [
    [-116, -112, 4.6, 'rose'],
    [-158, -60, 5.4, 'mint'],
    [-140, -118, 3, 'mint'],
    [-98, -92, 3, 'rose'],
  ]);

  // 놀거리
  b.ride.vehicle({
    id: 'dino',
    kind: 'dino',
    x: -110,
    z: -44,
    ry: -1.2,
    zone: { x: -130, z: -82, r: 44 },
    colors: { body: 0x4fc9b0, trim: 0xffb25a },
  });
  T.whack({ x: -142, z: -48, ry: 0.4, quest: 'game', title: '꼬마 도마뱀 콩콩', moleColor: 0x4fc9b0, dirt: 0xa06c72 });
  T.photoSpot({ x: -138, z: -108, ry: -2.2, color: 0xffd76a });
  T.many(
    'campfire',
    [
      [-118, -78],
      [-134, -94],
    ],
    { lit: false },
  );
  T.many(
    'crate',
    [
      [-104, -80],
      [-102.6, -81],
      [-160, -86],
      [-158.4, -87],
    ],
    { look: 'egg' },
  );
  T.many(
    'bush',
    [
      [-120, -90],
      [-140, -60],
      [-100, -106],
      [-156, -112],
      [-116, -124],
    ],
    { color: 0xd88a4a, top: 0xffe08a, berry: 0xff6b8b },
  );
  T.drum({ x: -134, z: -66, n: 1, color: 0xa06c72, trim: 0xffe6cc });
  T.many('pinwheel', [
    [-117, -62],
    [-132, -84],
  ]);
  T.critter({ x: -128, z: -104, kind: 'chick', range: 8 });
  T.critter({ x: -110, z: -76, kind: 'chick', range: 8 });
  T.torch({ x: -141, z: -95, look: 'torch' });
  T.torch({ x: -150, z: -94, look: 'torch' });
  lamps(b, [
    [-112, -28],
    [-116, -44],
  ]);
  flags(b, [
    [-120, -58, 0x4fc9b0, 6],
    [-156, -98, 0xf0763e, 7],
  ]);
  flyingDragons(b, [
    { x: -140, y: 34, z: -96, r: 20, s: 1.3, speed: 0.34, color: 0xb77ad8, belly: 0xffdfe6 },
    { x: -128, y: 27, z: -76, r: 28, s: 1, speed: -0.3, phase: 2, color: 0xff8fb0, belly: 0xffe6cc },
  ]);
  b.chest({ x: -164, z: -98, ry: 1.2 });
  b.heart(-100, null, -64);
  b.coinLine([-107, -14], [-123, -52], 9);
  b.coinLine([-126, -66], [-138, -88], 7);
}
