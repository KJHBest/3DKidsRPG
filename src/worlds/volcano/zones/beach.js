// 검은 모래 바닷가: 출발지. 게와 놀고, 모래성을 부수고, 덩굴을 태워 섬으로 들어간다
import * as LP from '../../../gfx/lowpoly.js';
import { columns, crystals, flags, lamps } from '../place.js';
import { conch, rowBoat, palmTree } from '../models/shore.js';

export function beach(b, T) {
  b.zone({ id: 'beach', name: '검은 모래 바닷가', x: 0, z: 158, r: 42, icon: 'flag' });
  b.checkpoint({ x: 4.6, z: 163, r: 8, yaw: 0 });
  b.sign({ x: -6, z: 160, ry: 0.4, text: '웃는 엄마 화산까지 모험을 떠나자! 분홍 길을 따라가면 돼.' });
  b.npc({
    x: 7,
    z: 152,
    ry: -0.5,
    name: '모래콩',
    color: 'yellow',
    lines: ['저기 웃는 산 보여? 꼭대기에 무지개 문이 있어!', '주황 불 코인을 먹고 덩굴을 활활 태워 봐!', '아기 슬라임 다섯이 숨어 있대. 삐약 소리를 따라가 봐!'],
  });

  // 관문 1: 덩굴 (불)
  b.elementCoin('fire', 0, null, 140);
  b.elementCoin('fire', -5, null, 137);
  b.vines({ x: 0, z: 127, w: 15, h: 2.5, d: 2, blockW: 30, blockH: 24 });
  lamps(b, [
    [-6, 134],
    [6, 134],
  ]);
  columns(b, [
    [-17, 131, 7, 1.3, 9],
    [17, 131, 8, 1.3, 9],
    [-24, 134, 4, 1.1],
    [25, 134, 5, 1.1],
  ]);

  // 모래 놀이터
  T.many(
    'crate',
    [
      [-20, 158],
      [-22.4, 160],
      [-18, 161],
      [-21, 163],
    ],
    { look: 'sandcastle' },
  );
  T.many(
    'crate',
    [
      [24, 160],
      [26, 162],
    ],
    { look: 'coral' },
  );
  T.many(
    'critter',
    [
      [-28, 152],
      [-14, 168],
      [18, 168],
      [32, 154],
    ],
    { kind: 'crab', range: 8 },
  );
  T.ball({ x: 18, z: 150, look: 'beach' });
  T.goalNet({ x: 34, z: 146, ry: -1.1, keeper: true });
  T.poke({ x: -30, z: 164, ry: 0.7, geo: conch(), react: 'hop', sfx: 'honk', coins: 3, collide: true, r: 1.6, h: 2.4 });
  T.poke({
    x: 40,
    z: 162,
    ry: -0.6,
    geo: rowBoat(),
    react: 'sway',
    sfx: 'splash',
    coins: 2,
    collide: true,
    r: 1.9,
    h: 1.2,
  });
  T.fish({ x: 0, y: 0, z: 186, water: false, r: 4 });
  T.campfire({ x: -36, z: 148 });
  T.drum({ x: -32, z: 145, n: 2 });
  T.drum({ x: -35.4, z: 143, n: 5, s: 0.8 });
  T.baby({ x: 47, z: 151, color: 0xffd76a });
  b.elementCoin('water', 30, null, 172);

  const palm = palmTree();
  const spots = [
    [-43, 156, 1.1],
    [-40, 160, 0.8],
    [38, 152, 1.2],
    [42, 156, 0.85],
    [-12, 152, 0.9],
    [44, 146, 1],
    [-44, 143, 1.15],
    [13, 158, 0.75],
    [-6.4, 167.5, 0.95],
    [7.4, 169, 0.85],
    [9.2, 165.4, 1.05],
  ];
  for (const [x, z, s] of spots)
    T.poke({ x, z, s, ry: x, geo: palm, react: 'sway', sfx: 'rustle', coins: 1, collide: true, r: 0.5, h: 4.5 });
  crystals(b, [
    [-50, 158, 3.4, 'mint'],
    [50, 160, 4.2, 'rose'],
    [30, 143, 1.6, 'mint'],
    [-27, 140, 2.2, 'violet'],
  ]);
  flags(b, [
    [-9, 150, 0xff8a66, 5.5],
    [10, 144, 0x35c4c4, 5.5],
  ]);
  const shells = b.randomPoints([-48, 142, 48, 180], 60, {
    seed: 3,
    minDist: 2.5,
    ok: (x, z, y) => y > 0.3 && y < 3.4 && Math.abs(x) > 5,
    scale: [0.6, 1.5],
  });
  b.scatter(LP.place(LP.ico(0.2, 0, 0xffd8d0), { y: 0.08, sy: 0.6 }), shells);
  // 출발하자마자 발치에 보이는 조가비와 산호, 물거품
  const shell = LP.merge([LP.place(LP.cone(0.42, 0.34, 7, 0xffc8b4, { top: 0xfff4e8 }), { rx: -0.5 }), LP.place(LP.ico(0.2, 0, 0xff9a9c), { x: 0.5, y: 0.06, z: 0.2 })]);
  for (const [x, z, s] of [
    [-3.6, 168.4, 1.2],
    [-4.4, 164.6, 0.9],
    [3.6, 167, 1],
    [4.6, 159.4, 1.3],
    [-3.8, 157.6, 1],
    [-5.4, 171.4, 1.4],
    [5.6, 172.4, 1.1],
  ])
    b.prop(shell, { x, z, s, ry: x * z, dy: 0.05 }, { collide: false });
  crystals(b, [
    [-8, 170.4, 1.8, 'rose', 4],
    [10.4, 170.6, 2, 'rose', 5],
    [-7.6, 163, 1.5, 'rose', 6],
  ]);
  b.coinLine([0, 158], [0, 131], 9);
  b.coinLine([-8, 166], [-24, 166], 5);

  // 첫 화면: 길 양쪽에 바위와 수정을 가까이 세워 앞·가운데·먼 풍경이 겹치게 한다
  columns(b, [
    [-12.4, 156, 3.4, 0.9, 8],
    [13, 150, 4.6, 1, 9],
    [-14.5, 141, 5, 1.1, 8],
    [12.6, 164, 1.6, 0.8, 6],
  ]);
  crystals(b, [
    [-9.8, 153.4, 2.4, 'mint'],
    [10, 153, 3, 'rose'],
    [15.6, 147, 2.4, 'mint'],
    [-11.4, 143.6, 3.2, 'violet'],
  ]);
  T.many(
    'bush',
    [
      [-9.5, 159],
      [10.4, 160],
      [-10.6, 138.6],
    ],
    { color: 0x2f9a94, top: 0x9ff0dc, berry: 0xffb25a },
  );
}
