// 거인 꽃밭과 꿀벌 언덕: 꽃가루 배달, 꽃잎 트램펄린, 꽃 그네, 언덕을 감고 도는 애벌레 열차
import * as Things from '../model/creatures.js';
import * as Plants from '../model/plants.js';
import * as FX from '../fx.js';
import { pathDist } from '../layout.js';
import { pollenGame } from '../play/pollen.js';
import { hoppy } from '../play/seesaw.js';
import { vaneKing, windTrail } from '../play/trails.js';
import { blooms, boulders, reserve, reserveTrack, put, trees, tulipRows } from '../tools.js';

export function buildFlowers(b) {
  const T = b.toy;
  b.zone({ id: 'flowers', name: '거인 꽃밭', x: -92, z: 82, r: 46, icon: 'flower', color: 0xffc3cd });
  const hive = { x: -112, z: 84, ry: 0.9 };
  pollenGame(b, hive, [
    [-74, 88, 0xff9db0, 3.4],
    [-90, 62, 0xffd23e, 3],
    [-65.5, 59, 0xc9a8f5, 3.6],
    [-104, 66, 0xff8a6b, 3.2],
    [-84, 98, 0xffffff, 3.8],
    [-120, 52, 0x8fd3f0, 3],
    [-58, 90, 0xffb95c, 3.2],
  ]);
  reserve(hive.x, hive.z, 6.5);
  // 꽃 그네와 꽃잎 트램펄린
  b.ride.swingRide({
    id: 'flowerswing',
    label: '꽃잎 회전 그네',
    x: -64,
    z: 106,
    ry: Math.PI,
    colors: [0xffb0bd, 0xfff1d6],
    trim: 0xffd45c,
    quest: 'ride',
  });
  reserve(-64, 106, 11);
  const petals = [
    [-97, 96.5, 0xffb0bd, 1.9],
    [-102, 101, 0xffe07a, 1.8],
    [-96.5, 105, 0xc9b4f5, 2],
  ];
  petals.forEach(([x, z, color, r]) => {
    T.trampoline({ x, z, r, color, trim: 0xfff1d6, skin: color });
    reserve(x, z, r + 1);
    b.coinRing(x, b.heightAt(x, z) + 5.6, z, 1.1, 4);
  });
  T.pianoTiles({ x: -74, z: 71.5, ry: 0, song: 'arp' });
  reserve(-74, 71.5, 6);
  T.flowerBed({ x: -84, z: 88, any: true, flower: 'tulip' });
  T.flowerBed({ x: -56, z: 82, any: true, flower: 'daisy' });
  [
    [-84, 88],
    [-56, 82],
  ].forEach(([x, z]) => reserve(x, z, 3.4));
  T.many(
    'critter',
    [
      [-98, 88],
      [-70, 95],
      [-110, 72],
    ],
    { kind: 'ladybug' },
  );
  T.many('butterflies', [
    [-88, 70],
    [-62, 70],
    [-106, 92],
  ]);
  T.many(
    'bush',
    [
      [-79, 104],
      [-81, 106],
      [-52, 64],
      [-54, 62.4],
    ],
    { flowers: true },
  );
  T.baby({ x: -117, z: 90.5, hat: 2 });
  tulipRows(b, [-104, 54, -84, 60], { seed: 21, ry: 0.15 });
  tulipRows(b, [-82, 60, -72, 67], { seed: 22, colors: [0xffc22e, 0xf4ead8, 0xff7fa0] });
  tulipRows(b, [-96, 86, -86, 94], { seed: 23, colors: [0xa97cf0, 0xf4ead8, 0xff7fa0] });
  tulipRows(b, [-121, 72, -114, 78], { seed: 24, colors: [0xff5548, 0xffc22e] });
  tulipRows(b, [-62, 58, -48, 70], { seed: 25, ry: -0.3, colors: [0xff7fa0, 0xf4ead8, 0xa97cf0] });
  tulipRows(b, [-108, 58, -98, 66], { seed: 26, colors: [0xff6a5e, 0xffc22e, 0xf4ead8] });
  tulipRows(b, [-80, 86, -68, 93], { seed: 27, ry: 0.2, colors: [0xffc22e, 0xff7fa0, 0xff5548] });
  blooms(b, [
    [-99, 72, 6.6, 0, 0.8],
    [-101.5, 69.5, 5, 1, 1],
    [-96.6, 70.6, 3.6, 3, 0.5],
    [-79, 82.5, 5.6, 2, 0.2],
    [-76.6, 84.6, 4, 0, 0],
    [-60, 74.6, 6.2, 1, -0.7],
    [-57.4, 73, 4.4, 4, -0.9],
    [-88, 104, 6.8, 3, 2.6],
    [-91, 106.5, 5, 0, 2.8],
    [-113, 96, 5.4, 4, 1.6],
    [-133, 84, 6, 1, 1.4],
    [-47, 90, 4.6, 0, -1.2],
    [-49.5, 93, 3.4, 2, -1],
  ]);
  trees(b, [
    [-50, 58, 2, 1.7],
    [-136, 104, 2, 2],
    [-138, 92, 0, 1.8],
  ]);
  b.npc({
    x: -85.6,
    z: 82.6,
    ry: 0.6,
    name: '붕붕이',
    color: 'lemon',
    outfit: { hat: 'flower' },
    lines: [
      '큰 꽃에 폭 안기면 꽃가루가 묻어!',
      '색이 다른 다섯 송이를 벌집에 가져다줘.',
      '꿀단지가 차오르는 걸 보여 줄게.',
      '벌집 옆 꽃밭에서 삐약 소리가 나던데?',
    ],
  });
  b.sign({ x: -52, z: 69, ry: 1.2, text: '여기부터 거인 꽃밭! 큰 꽃에 폭 안겨 봐.' });
  b.checkpoint({ x: -97, z: 80.6, name: '거인 꽃밭', yaw: 1.2 });
  b.heart(-102, null, 58);
  b.coinRing(-90, null, 62, 2.6, 7);
  b.coinRing(-65.5, null, 59, 2.6, 7);
  b.coinLine([-56, 74], [-84, 78], 8);
  FX.bees(b, Things.bee(), [
    [-112, b.heightAt(-112, 84) + 4, 84],
    [-84, b.heightAt(-84, 74) + 3, 74],
    [-62, b.heightAt(-62, 74) + 5, 76],
  ]);
}

/** 꿀벌 언덕 둘레를 도는 각도(라디안, 동쪽 0, 북쪽 +)와 반지름으로 레일 점을 만든다 */
const HILL = { x: -106, z: 8 };
const polar = (deg, r, y) => [
  HILL.x + Math.cos((deg * Math.PI) / 180) * r,
  y,
  HILL.z - Math.sin((deg * Math.PI) / 180) * r,
];
const RAILS = [
  [-48, null, 8],
  [-64, null, 8],
  [-80, 17, 7],
  [-94, 27.5, 1],
  polar(90, 13, 30),
  polar(150, 14.5, 28.6),
  polar(205, 17, 27),
  polar(260, 20, 25.4),
  polar(315, 22.5, 24.4),
  polar(360, 25, 23.6),
  polar(48, 27.5, 20),
  polar(92, 30, 16.8),
  polar(136, 32.5, 14.8),
  polar(180, 35, 13),
  polar(222, 37.5, 11),
  polar(262, 41, 8.6),
  [-92, 7, 51],
  [-70, 6.4, 50],
  [-50, 5.8, 42],
  [-39, 5.2, 28],
  [-39.5, 4.6, 15],
];

export function buildBeeHill(b) {
  reserveTrack(
    RAILS.map(([x, y, z]) => [x, y, z]),
    4.4,
  );
  const T = b.toy;
  b.zone({ id: 'beehill', name: '꿀벌 언덕', x: HILL.x + 6, z: HILL.z + 4, r: 44, icon: 'ride', color: 0xffd45c });
  b.ride.coaster({
    id: 'caterpillar',
    label: '애벌레 열차',
    car: 'caterpillar',
    cars: 5,
    side: 'right',
    coins: 26,
    vMax: 15,
    lift: 9,
    quest: 'ride',
    track: { style: 'wood', rail: 0xff8fa8, spine: 0xfff1d6, tie: 0xffd98a, post: 0xf6e3c4 },
    pillarEvery: 16,
    stationColors: { deck: 0xffe3b8, trim: 0xff8fa8, side: 0xc98b5c, ramp: 0xffd9a0 },
    path: RAILS,
    pillarOk: (x, z) => pathDist(x, z) > 4,
  });
  for (const [x, z, r] of [
    [-56, 8, 12],
    [-40, 24, 7],
    [-52, 42, 7],
    [-80, 50, 6],
  ])
    reserve(x, z, r);
  // 꼭대기: 커다란 벌집과 전망
  put(b, Things.skep(1.6), { x: -106, z: 8, dy: -0.2 }, { keep: 5 });
  b.chest({ x: -101.5, z: 12, ry: 0.8, coins: 12 });
  T.photoSpot({ x: -108, z: 14.5, ry: 0.3 });
  b.coinRing(-106, null, 8, 6.4, 8);
  // 비탈을 감아 오르는 해바라기 행렬과 줄무늬 꽃밭
  const sun = [0xffc93c, 0xffd966, 0xffb03a];
  for (let i = 0; i < 22; i++) {
    const [x, , z] = polar(236 + i * 13, 34 - i * 0.95, 0);
    if (pathDist(x, z) < 4) continue;
    const h = 2.6 + ((i * 5) % 4) * 0.7;
    const geo = Plants.giantFlower({
      h,
      r: 1 + ((i * 3) % 3) * 0.2,
      color: sun[i % 3],
      center: 0x9a6238,
      seed: i,
      n: 9,
      tilt: 0.6,
    });
    put(b, geo, { x, z, ry: Math.atan2(x - HILL.x, z - HILL.z) }, { collide: false, keep: 0.8 });
  }
  const bands = [
    [-118, 34, -96, 41, 0],
    [-90, 20, -78, 25, 0.9],
    [-128, -4, -119, 3, 1.4],
    [-116, 20, -98, 24, 0],
  ];
  bands.forEach(([x0, z0, x1, z1, ry], i) =>
    tulipRows(b, [x0, z0, x1, z1], { seed: 60 + i, ry, step: 0.95, colors: [0xffc22e, 0xf4ead8, 0xff7a3c] }),
  );
  for (const [x, z, s] of [
    [-122, 32, 0.9],
    [-126, 28, 0.7],
    [-88, -20, 1],
    [-84, -16.4, 0.7],
  ])
    put(b, Things.skep(s), { x, z, ry: x }, { keep: 2.6 * s });
  T.many(
    'pot',
    [
      [-120, 36],
      [-118.6, 36.6],
      [-86, -23.4],
    ],
    { look: 'pot', color: 0xffc24d },
  );
  T.many(
    'critter',
    [
      [-136, 22],
      [-100, -30],
    ],
    { kind: 'ladybug' },
  );
  T.bubbleMaker({ x: -132, z: -12, h: 8 });
  reserve(-132, -12, 4);
  hoppy(b.ride.seesaw({ id: 'beeseesaw', label: '꿀벌 시소', x: -118, z: -26, ry: -0.9, coins: 5, quest: 'ride', cam: { dist: 11, pitch: 0.16 } }));
  reserve(-118, -26, 6);
  T.many(
    'bush',
    [
      [-128, 46],
      [-131, 45],
      [-98, -31],
      [-110, 36],
    ],
    { color: 0xb9d355, top: 0xf0ee90, flowers: true },
  );
  windTrail(b);
  vaneKing(b, { x: -139.5, z: -45.6, h: 11, r: 5.6, ry: -0.1 });
  T.many('pinwheel', [
    [-70, 14.6],
    [-70, 1.2],
    [-124, 58],
  ]);
  T.butterflies({ x: -118, z: -20 });
  b.enemy({ x: -140, z: 30, range: 3, axis: 'z', color: 0x9a77d6 });
  b.enemy({ x: -96, z: -36, range: 3, color: 0x7c9be0 });
  blooms(b, [
    [-78, 26, 4.6, 3, 0.4],
    [-81, 29, 3.2, 0, 0.6],
    [-128, 10, 4.8, 3, 1.5],
    [-131, 13, 3.4, 1, 1.4],
    [-112, -20, 4, 0, 2.6],
  ]);
  boulders(b, [
    [-92, 38, 1.2],
    [-130, -18, 1.4],
    [-78, -14, 1.1],
  ]);
  trees(b, [
    [-142, 58, 0, 1.8],
    [-134, 52, 3, 1.7],
    [-78, 34, 2, 1.5],
    [-112, -30, 1, 1.6],
  ]);
  b.npc({
    x: -58.4,
    z: -5,
    ry: 0.3,
    name: '꿈틀이',
    color: 'mint',
    outfit: { hat: 'sprout' },
    lines: ['애벌레 열차 타 볼래? 언덕을 빙글빙글 두 바퀴!', '타는 곳은 저 비탈 위야. 노란 고리에 서 봐.'],
  });
  b.sign({ x: -118, z: 60, ry: 0.8, text: '꿀벌 언덕. 꼭대기에 올라가면 보물이 있대!' });
  b.coinLine([-144.6, -4], [-134, -25], 7);
  b.heart(-106, null, 44);
  FX.bees(b, Things.bee(), [
    [-106, b.heightAt(-106, 8) + 5, 8],
    [-86, b.heightAt(-86, -18) + 2.5, -18],
  ]);
}
