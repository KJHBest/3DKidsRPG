// 간헐천 들판: 올라서면 하늘로 쏘아 주는 간헐천을 이어 타고, 물기둥 로켓을 탄다
import { crystals, columns, lamps, flags } from '../place.js';
import { puffing } from '../fx.js';
import { limeStack, rocketTop } from '../models/lime.js';

/** 간헐천 [x, z, 힘] — 가까운 것끼리 이어 탈 수 있다 */
const JETS = [
  [108, -66, 26],
  [118, -81, 27],
  [114, -96, 29],
  [130, -112, 27],
  [146, -58, 26],
];

export function geyser(b, T, P) {
  b.zone({ id: 'geyser', name: '간헐천 들판', x: 132, z: -76, r: 50, icon: 'ride' });
  b.checkpoint({ x: 113, z: -44, r: 8 });
  b.npc({
    x: 128,
    z: -56,
    ry: -0.7,
    name: '푸슝이',
    color: 'blue',
    lines: [
      '하얀 구멍 위에 서 봐. 부글부글… 하늘로 푸슝!',
      '높이 떴을 때 옆 간헐천 쪽으로 가면 또 날 수 있어!',
      '저 커다란 물기둥 로켓도 타 봐!',
    ],
  });
  for (const [x, z, power] of JETS) {
    P.jet({ x, z, power });
    const y = b.heightAt(x, z) ?? 6;
    for (const k of [4, 7, 10]) b.coin(x, y + k, z);
  }
  // 날아야만 닿는 석회 기둥
  const stack = limeStack(9);
  for (const [x, z] of [
    [124, -89],
    [139, -66],
  ]) {
    b.prop(stack, { x, z, dy: -0.4 }, {});
    b.coinRing(x, b.heightAt(x, z) + 8.6, z, 1.6, 6);
  }
  b.heart(139, b.heightAt(139, -66) + 8.6, -66);
  b.chest({ x: 124, y: b.heightAt(124, -89) + 8.6, z: -89, ry: 0.4 });

  b.ride.dropTower({
    id: 'rocket',
    label: '간헐천 로켓',
    x: 150,
    z: -102,
    ry: -0.6,
    h: 26,
    colors: { main: 0x7fe6da, trim: 0xf2a65e, light: 0xffffff, seat: 0xff8a66 },
    top: rocketTop(),
    quest: 'ride',
  });
  puffing(b, 150, (b.heightAt(150, -102) ?? 6) + 2, -102, {
    n: 8,
    h: 26,
    r: 3,
    size: 1.5,
    speed: 0.12,
    lean: 6,
    color: 0xe4f6f4,
    top: 0xffffff,
    far: 190,
  });

  T.coinRush({ x: 146, z: -74, ry: 0.4, quest: 'game', title: '물보라 코인 비' });
  T.windmillFan({ x: 156, z: -84, up: true });
  T.many('pot', [
    [128, -68],
    [129.6, -68.8],
    [104, -84],
    [105.2, -85.4],
    [140, -94],
  ]);
  T.many(
    'crate',
    [
      [158, -70],
      [159.6, -71],
      [126, -100],
    ],
    { look: 'coral' },
  );
  T.many(
    'critter',
    [
      [126, -72],
      [138, -84],
    ],
    { kind: 'frog', range: 8 },
  );
  T.many(
    'flowerBed',
    [
      [103, -52],
      [124, -122],
    ],
    { r: 2.2, any: true, colors: [0x35c4c4, 0xffffff, 0xf2a65e] },
  );
  T.pinwheel({ x: 125, z: -53 });
  T.pinwheel({ x: 140, z: -100 });
  T.ball({ x: 134, z: -92, look: 'stripe' });
  T.trampoline({ x: 104, z: -74, color: 0x7fe6da, trim: 0xf2a65e });

  const small = limeStack(3.2);
  for (const [x, z, s] of [
    [100, -60, 1.2],
    [160, -92, 1.5],
    [152, -48, 1.1],
    [118, -106, 0.9],
    [142, -118, 1.4],
    [102, -92, 1.3],
  ])
    b.prop(small, { x, z, s, dy: -0.3 }, {});
  columns(
    b,
    [
      [100, -40, 5, 1.1, 8],
      [156, -36, 6, 1.2, 9],
    ],
    { color: 0xc99a86, top: 0xf2e6d0 },
  );
  crystals(b, [
    [162, -108, 7, 'mint'],
    [106, -112, 4, 'mint'],
    [160, -58, 4, 'rose'],
  ]);
  for (const [x, z] of [
    [100, -60],
    [160, -92],
    [142, -118],
  ])
    puffing(b, x, (b.heightAt(x, z) ?? 6) + 3.6, z, { n: 5, h: 8, size: 0.7, color: 0xe4f6f4, top: 0xffffff });
  lamps(b, [
    [108, -24],
    [120, -58],
    [131, -86],
  ]);
  flags(b, [
    [116, -40, 0x7fe6da, 6],
    [140, -108, 0xf2a65e, 7],
  ]);
  b.elementCoin('ice', 126, null, -50);
  b.coinLine([104, -16], [114, -40], 7);
  b.coinLine([120, -58], [136, -90], 9);
}
