// 구역과 구역을 잇는 길가: 불씨 버섯 숲과 작은 쉼터. 어디를 걸어도 25m 안에 만질 것이 있게 한다
import { crystals, lamps } from '../place.js';
import { roadDist } from '../layout.js';
import { emberShroom } from '../models/shroom.js';

/** 버섯 무리 [x, z, 큰 버섯 높이, 색, 개수] — 큰 것 하나에 작은 것들이 모여 선다 */
const RINGS = [
  [-64, 88, 5.6, 1, 5],
  [-78, 62, 4.2, 0, 4],
  [62, 84, 4.6, 0, 4],
  [82, 74, 3.4, 1, 3],
  [104, 8, 6.4, 2, 6],
  [92, -20, 3.8, 1, 4],
  [-102, 0, 6, 0, 5],
  [-78, -22, 4.4, 2, 4],
  [130, 92, 5.4, 0, 5],
  [112, 100, 3.6, 1, 3],
  [-104, 98, 4.8, 2, 4],
  [-126, 108, 3.4, 0, 3],
  [54, 126, 4.4, 1, 4],
  [-56, 130, 4.2, 0, 4],
  [76, 2, 4.6, 0, 4],
  [-78, 28, 5.2, 1, 5],
  [80, 32, 4, 2, 4],
];

export function roads(b, T) {
  const cast = [0, 1, 2].map((tone) => [emberShroom(1, tone, tone + 2), emberShroom(1, tone, tone + 7)]);
  RINGS.forEach(([x, z, h, tone, n], k) => {
    for (let i = 0; i < n; i++) {
      const a = k * 1.7 + i * 2.2;
      const d = i ? h * 0.42 + i * 0.75 : 0;
      const s = i ? h * (0.62 - i * 0.07) : h;
      const at = { x: x + Math.sin(a) * d, z: z + Math.cos(a) * d, ry: a, s, dy: -0.12 };
      if (roadDist(at.x, at.z) < s * 0.3) continue;
      b.prop(cast[(tone + (i === 2 ? 1 : 0)) % 3][i % 2], at, {});
    }
  });
  crystals(b, [
    [-70, 84, 2.6, 'mint'],
    [98, 12, 3.2, 'violet'],
    [-92, -10, 3, 'mint'],
    [124, 96, 2.8, 'rose'],
    [-80, 34, 3, 'mint'],
    [60, 130, 2.6, 'mint'],
  ]);
  T.many(
    'trampoline',
    [
      [68, 88],
      [-72, 92],
      [96, 14],
    ],
    { color: 0xe0567a, trim: 0xffe6a0 },
  );
  T.many(
    'critter',
    [
      [-92, -14],
      [126, 100],
    ],
    { kind: 'frog', range: 8 },
  );
  T.many(
    'critter',
    [
      [-60, 124],
      [84, -4],
    ],
    { kind: 'ladybug', range: 7 },
  );
  T.many(
    'bush',
    [
      [-70, 82],
      [56, 86],
      [103, -4],
      [-111, -6],
      [132, 98],
      [-110, 102],
      [48, 122],
      [-50, 126],
      [-84, 20],
    ],
    {
      color: 0x8a4a90,
      top: 0xffa07a,
      berry: 0xffe6a0,
    },
  );
  T.many('pinwheel', [
    [-82, 13],
    [81, 15],
    [-46, 82],
    [46, 82],
    [115, 104],
  ]);
  T.many('pot', [
    [-94, 4],
    [-95.4, 5],
    [90, -14],
    [91.2, -15],
    [-120, 104],
  ]);
  lamps(b, [
    [-93, 20],
    [92, 16],
    [-96, -16],
    [128, 80],
    [-108, 90],
  ]);
}
