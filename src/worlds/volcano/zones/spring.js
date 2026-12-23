// 부글부글 온천: 세 층 물웅덩이, 오리 승강기, 물 미끄럼틀, 불벽 뒤의 별
import { POOLS, GROTTO } from '../layout.js';
import { SPRING } from '../palette.js';
import { put, crystals, columns, lamps, flags } from '../place.js';
import { placeFall, puffing } from '../fx.js';
import { bathhouse, parasolSet, steppingStone } from '../models/spa.js';
import { palmTree } from '../models/shore.js';

export function spring(b, T, P) {
  b.zone({ id: 'spring', name: '부글부글 온천', x: -128, z: 52, r: 50, icon: 'game' });
  b.checkpoint({ x: -101, z: 60, r: 8 });
  b.sign({ x: -99, z: 66, ry: 1.3, text: '불벽 쪽으로 가려면 물 코인! 빨간 손잡이를 돌리면 오리가 떠올라.' });
  b.npc({
    x: -124,
    z: 65,
    ry: 0.2,
    name: '뽀글이',
    color: 'blue',
    lines: ['아이 따뜻해! 물 슬라임이면 물에 둥둥 뜰 수 있어.', '활활 타는 불벽은 물로 꺼야 해!', '오리를 타고 오르면 높은 바위 위에 아기 슬라임이 있어.'],
  });
  waterworks(b);

  // 별 1: 물로 불벽을 끈다
  const g = GROTTO;
  b.elementCoin('water', -146, null, 62);
  b.elementCoin('water', -153, null, 64);
  b.elementCoin('water', -106, null, 54);
  b.fireWall({ x: g.x + 1, z: g.z - 10, w: 9, h: 7, d: 2, blockW: 20, blockH: 24 });
  b.star(g.x, null, g.z + 2);
  crystals(b, [
    [g.x - 5.4, g.z + 2, 5.4, 'mint'],
    [g.x + 5.6, g.z + 1, 4.2, 'violet'],
    [g.x + 2.5, g.z + 6, 3.4, 'mint'],
    [g.x - 3, g.z + 6, 2.6, 'rose'],
  ]);
  b.coinRing(g.x, g.y, g.z + 1, 3.2, 8);

  // 오리 승강기로 전망 바위에
  const c = POOLS[2];
  const cliff = { x: c.x - 8.5, z: c.z - 13 };
  columns(b, [[cliff.x, cliff.z, 7.4, 1.7, 7]], { color: 0xc2a4ae, top: 0xe6d2cc });
  const y = b.heightAt(cliff.x, cliff.z) + 6.9;
  P.duckLift({
    x: c.x + 3,
    z: c.z + 11.6,
    water: c.y,
    face: Math.PI,
    ducks: [
      [c.x + 2, c.z + 3, 1.6],
      [c.x - 1, c.z - 1.4, 3.6],
      [c.x - 4.2, c.z - 5.6, 5.4],
    ],
  });
  T.baby({ x: cliff.x, y, z: cliff.z, color: 0x9fe8ff });
  b.coinRing(cliff.x, y, cliff.z, 1.6, 5);

  // 물 미끄럼틀
  const end = b.heightAt(-97, 12) ?? 4;
  b.ride.slide({
    id: 'spa',
    label: '온천 미끄럼틀',
    style: 'water',
    color: 0x35c4c4,
    trim: 0xffd23c,
    lift: [-99, 24],
    coins: 14,
    quest: 'ride',
    path: [
      [-166, 25, 18],
      [-156, 23.5, 20],
      [-143, 20, 10],
      [-130, 16.5, 5],
      [-118, 12, 13],
      [-108, end + 3.4, 19],
      [-98, end + 0.8, 14],
      [-97, end + 0.5, 4],
    ],
  });

  // 놀거리
  T.bubbleMaker({ x: -112, z: 74, h: 10 });
  T.bubbleMaker({ x: -122, z: 24, h: 8 });
  T.many(
    'flowerBed',
    [
      [-131, 78],
      [-120, 84],
      [-104, 46],
    ],
    { r: 2.2 },
  );
  T.many(
    'critter',
    [
      [-116, 70],
      [-138, 70],
      [-128, 26],
    ],
    { kind: 'frog', range: 7 },
  );
  T.butterflies({ x: -126, z: 78 });
  T.butterflies({ x: -106, z: 28 });
  T.many(
    'bush',
    [
      [-117, 84],
      [-135, 86],
      [-141, 82],
      [-98, 76],
      [-112, 26],
    ],
    { color: 0x3fae92, top: 0xa8f0c8, flowers: true },
  );
  T.many('pot', [
    [-138, 66],
    [-139.4, 65],
    [-127, 67.4],
  ]);
  T.ball({ x: -118, z: 78, look: 'beach' });
  T.pinwheel({ x: -108, z: 74 });
  T.torch({ x: -103, z: 52, look: 'stone', any: true });
  T.torch({ x: -146, z: 54, look: 'stone', any: true });

  put(b, bathhouse(), { x: -141, z: 73, ry: Math.PI });
  const set = parasolSet();
  for (const [x, z, ry] of [
    [-122, 48.5, 0.4],
    [-146, 28, 1.2],
    [-101, 34, -0.6],
  ])
    T.poke({ x, z, ry, geo: set, react: 'sway', sfx: 'rustle', coins: 1, r: 1.3, h: 2.4 });
  lamps(b, [
    [-110, 63],
    [-130, 55.4],
    [-150, 56],
  ]);
  flags(b, [
    [-96, 53, 0x35c4c4, 6],
    [-147, 68, 0xff8fb0, 6],
  ]);
  const palm = palmTree();
  for (const [x, z, s] of [
    [-103, 32, 0.9],
    [-126, 47, 1],
    [-124.5, 28, 1.15],
    [-148, 34, 1],
    [-170, 52, 1.1],
    [-168, 60, 0.85],
    [-122, 72, 0.9],
  ])
    T.poke({ x, z, s, ry: x, geo: palm, react: 'sway', sfx: 'rustle', coins: 1, collide: true, r: 0.45, h: 4.5 });
  crystals(b, [
    [-172, 46, 6, 'mint'],
    [-150, 24, 3.6, 'mint'],
    [-119, 90, 3, 'rose'],
  ]);
  b.coinLine([-101, 59], [-150, 60], 14);
}

/** 웅덩이 사이로 떨어지는 폭포, 김, 디딤돌 */
function waterworks(b) {
  const [a, m, c] = POOLS;
  placeFall(b, { x: -147.2, y: c.y + 0.1, z: 39, ry: Math.PI / 2 }, 5, 4, 'spring', { lip: 5.5 });
  placeFall(b, { x: -123.2, y: m.y + 0.1, z: 38, ry: Math.PI / 2 }, 4.6, 3.5, 'spring', { lip: 5 });
  placeFall(b, { x: -101.6, y: a.y + 0.05, z: 39, ry: Math.PI / 2 }, 4, 2.6, 'spring', { lip: 4 });
  // 폭포 밑 작은 물받이
  b.liquid({ ...SPRING, x: -98.6, z: 39, w: 5, d: 6, y: (b.heightAt(-98.6, 39) ?? 4) + 0.12, seg: 1.2 });
  for (const p of POOLS)
    puffing(b, p.x, p.y, p.z, { n: 7, h: 7, r: 5, size: 0.9, speed: 0.07, lean: 1, color: 0xd8f4f4, top: 0xffffff });
  const stone = steppingStone();
  for (const [x, z, y] of [
    [a.x - 2.5, a.z + 3, a.y],
    [a.x + 1, a.z - 1, a.y],
    [m.x + 3, m.z + 3, m.y],
    [m.x - 1.5, m.z - 0.5, m.y],
    [m.x - 4.6, m.z - 3.6, m.y],
  ])
    b.prop(stone, { x, z, y: y - 1.3 }, {});
  b.coin(a.x + 1, a.y + 1.2, a.z - 1);
  b.coin(m.x - 1.5, m.y + 1.2, m.z - 0.5);
  b.coin(m.x - 4.6, m.y + 1.2, m.z - 3.6);
}
