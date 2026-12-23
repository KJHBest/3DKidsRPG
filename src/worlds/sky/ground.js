// 섬마다의 땅 색과 길 그림. 지배색을 섬마다 다르게 해서 멀리서도 어느 섬인지 알아본다.
import { buildIsle, blend } from './land.js';
import { memoryGround } from './memoryground.js';
import { ISLES, COURT, CRATER, LAGOON, ROCK } from './map.js';
import { road, plaza, band, patches, clearRoads } from './paint.js';

const hyp = Math.hypot;
/** 달의 구덩이 무늬 [x, z, 반지름]: 앞의 다섯은 진짜로 파인 곳, 나머지는 무늬만 */
const CRATERS = [
  [104, 48, 4.6],
  [150, 74, 5.5],
  [98, 74, 3.4],
  [134, 100, 4.2],
  [146, 58, 3],
  [130, 84, 5],
  [141, 90, 3.6],
  [125, 97, 3],
  [136, 74, 2.8],
  [122, 80, 2.4],
  [152, 96, 3.2],
  [92, 84, 3],
  [118, 104, 2.6],
];

export function buildGround(b) {
  clearRoads();
  buildIsle(b, ISLES.ranch, {
    color: blend([0x4fc79b, 0x74dcae, 0xa6eec0, 0xcdf7cc], 0x5a9fc0, { seed: 3 }),
    side: 0x5b86c4,
    deep: 0x26377c,
    lip: 0xf3fff0,
    paint: [
      ...patches(ISLES.ranch, [0x8fe8b4, 0x46bd96, 0xbdf4c4], 3, 10),
      road(
        [
          [0, 170],
          [2, 150],
          [-1, 128],
          [0, 92],
        ],
        6,
      ),
      road(
        [
          [1, 140],
          [-20, 134],
          [-38, 124],
        ],
        4,
      ),
      road(
        [
          [0, 134],
          [18, 130],
          [30, 132],
        ],
        4,
      ),
      plaza(1, 136, 6.5),
      plaza(34, 134, 10.5, 0x9fe8c0, 0xfff3df),
    ],
  });
  buildIsle(b, ISLES.village, {
    color: blend([0x1f8f8e, 0x2fab9c, 0x55c8a8, 0x83dcb2], 0x5d63b4, { seed: 5 }),
    side: 0x6d62b8,
    deep: 0x272463,
    lip: 0xffe9c4,
    paint: [
      ...patches(ISLES.village, [0x49c0a4, 0x1a8688, 0x74d6b0], 5, 10),
      road(
        [
          [0, 82],
          [0, 44],
        ],
        7,
      ),
      road(
        [
          [0, 16],
          [0, -20],
        ],
        7,
      ),
      road(
        [
          [-10, 36],
          [-28, 42],
          [-47, 50],
        ],
        6,
      ),
      road(
        [
          [12, 36],
          [28, 40],
          [49, 44],
        ],
        6,
      ),
      road(
        [
          [14, 22],
          [28, 12],
          [44, 0],
        ],
        6,
      ),
      road(
        [
          [-12, 22],
          [-28, 12],
          [-45, 1],
        ],
        6,
      ),
      band(0, 30, 34, 4.4, 0xffe3b0),
      plaza(0, 30, 19, 0xf8e2b8, 0xffc56e),
    ],
  });
  const RINGS = [35, 21];
  buildIsle(b, ISLES.music, {
    color: blend([0xe77a9c, 0xf392ae, 0xfcb1c1, 0xffc9cd], 0xc95f96, { seed: 9 }),
    side: 0xe08ab8,
    deep: 0x6a3a8c,
    lip: 0xffe6da,
    cloud: 0xffeef0,
    seg: 1.8,
    paint: [
      ...patches(ISLES.music, [0xffbcc8, 0xe06c94], 7, 8),
      ...RINGS.map((r, i) => band(-122, 84, r, 3, i % 2 ? 0xffe2a4 : 0xfff3e6)),
      road(
        [
          [-84, 67],
          [-100, 74],
          [-111, 79],
        ],
        5,
        0xe6d6f6,
        0xffd27a,
      ),
      road(
        [
          [-122, 46],
          [-122, 74],
        ],
        5,
        0xe6d6f6,
        0xffd27a,
      ),
      plaza(-122, 84, 11.5, 0xdccbf4, 0xffd27a),
    ],
  });
  buildIsle(b, ISLES.moon, {
    cast: true,
    color: blend([0xf0dfae, 0xf8ebc2, 0xfff5d6, 0xfffce8], 0xb3a9dc, { seed: 13 }),
    side: 0xb9add8,
    deep: 0x474a96,
    lip: 0xfff8df,
    cloud: 0xf5f3ff,
    paint: [
      ...patches(ISLES.moon, [0xe6d6ee, 0xcbbce8, 0xf4e2bc, 0xb9abde], 9, 14),
      ...CRATERS.flatMap(([x, z, r]) => [
        { x, z, r: r * 1.28, color: 0xfff2d0, wob: 0.5, slope: 0.9 },
        { x, z, r, color: 0xb4a8da, wob: 0.4, slope: 0.9 },
        { x: x - r * 0.1, z: z - r * 0.1, r: r * 0.66, color: 0x948ac8, wob: 0.3, slope: 0.9 },
      ]),
      road(
        [
          [84, 55],
          [100, 60],
          [114, 64],
          [121, 57],
          [125, 50],
        ],
        4.6,
        0xe6dcf2,
        0xa99cd4,
      ),
      road(
        [
          [114, 64],
          [112, 78],
          [116, 92],
        ],
        4.6,
        0xe6dcf2,
        0xa99cd4,
      ),
      road(
        [
          [121, 57],
          [116, 40],
          [124, 26],
        ],
        4.6,
        0xe6dcf2,
        0xa99cd4,
      ),
      plaza(114, 88, 8, 0xfff3d2, 0xffc9b4),
      plaza(CRATER.x, CRATER.z, CRATER.r - 0.6, 0x8f8cc6, 0xb8b0dc),
    ],
  });
  buildIsle(b, ISLES.whale, {
    cast: true,
    color: blend([0xf7b58a, 0xffc79c, 0xffd8b0, 0xffe6c2], 0xc4788c, { seed: 17 }),
    side: 0xe59a9a,
    deep: 0x5c3f8a,
    lip: 0xfff0da,
    paint: [
      ...patches(ISLES.whale, [0xffdcb4, 0xf0a880], 11, 9),
      // 바람이 그린 모래 물결
      ...[0, 1, 2, 3, 4].map((i) => ({
        d: (x, z) => Math.max(Math.abs(z + 84 + i * 4.4 + Math.sin(x * 0.16 + i * 0.7) * 1.7) - 0.85, Math.abs(x - 131) - 34, 34 - hyp(x - LAGOON.x, z - LAGOON.z)),
        color: i % 2 ? 0xffe9c8 : 0xe89f7c,
        slope: 0.3,
      })),
      // 물이 막 빠져나간 젖은 모래
      { d: (x, z) => Math.abs(hyp(x - LAGOON.x, z - LAGOON.z) - LAGOON.r - 0.6 - Math.sin(Math.atan2(z - LAGOON.z, x - LAGOON.x) * 9) * 0.5) - 2.1, color: 0xc98a72, slope: 0.6 },
      { d: (x, z) => hyp(x - LAGOON.x, z - LAGOON.z) - LAGOON.r + 4, color: 0x8fdcd0, slope: 0.7 },
      { d: (x, z) => hyp(x - LAGOON.x, z - LAGOON.z) - LAGOON.r + 9, color: 0x3fb4c4, slope: 0.9 },
      { x: ROCK.x, z: ROCK.z, r: ROCK.r, color: 0xfff1d6 },
      road(
        [
          [79, -24],
          [90, -24],
          [103, -16],
          [123, -10],
          [124, -2],
        ],
        5,
        0xfff4e0,
        0xff9f8a,
      ),
      road(
        [
          [90, -24],
          [83, -40],
          [82, -62],
          [92, -84],
          [107, -102],
        ],
        5,
        0xfff4e0,
        0xff9f8a,
      ),
      road(
        [
          [123, -10],
          [146, -20],
          [160, -42],
          [160, -64],
        ],
        4.6,
        0xfff4e0,
        0xff9f8a,
      ),
    ],
  });
  buildIsle(b, ISLES.glass, {
    cast: true,
    color: blend([0x174f70, 0x1c6680, 0x268492, 0x37a3a0], 0x3c4b9c, { seed: 23 }),
    side: 0x4c5bb0,
    deep: 0x1d1f58,
    lip: 0xbfeee6,
    cloud: 0xe6ecff,
    cloudShade: 0x7480d4,
    paint: [
      ...patches(ISLES.glass, [0x2f98a0, 0x144866, 0x47b4ac], 13, 10),
      road(
        [
          [-83, -21],
          [-100, -29],
          [-112, -36],
        ],
        5,
        0xbfe9ea,
        0xf7a8d0,
      ),
      road(
        [
          [-122, -1],
          [-120, -22],
          [-116, -34],
        ],
        5,
        0xbfe9ea,
        0xf7a8d0,
      ),
      road(
        [
          [-114, -42],
          [-112, -60],
          [-112, -88],
        ],
        5,
        0xbfe9ea,
        0xf7a8d0,
      ),
      road(
        [
          [-114, -46],
          [-118, -56],
          [COURT.x + 8, COURT.z + 2],
        ],
        4.6,
        0xbfe9ea,
        0xf7a8d0,
      ),
      plaza(-113, -40, 10, 0xd3f1ee, 0xf7a8d0),
      plaza(COURT.x, COURT.z, COURT.r - 0.4, 0xa9dff0, 0xe8fbff),
    ],
  });
  buildIsle(b, ISLES.observatory, {
    color: blend([0x343f92, 0x4350ab, 0x5a69c4, 0x7f8edb], 0x6a4f9c, { seed: 29 }),
    side: 0x7a6cc0,
    deep: 0x211c58,
    lip: 0xffe1a0,
    paint: [
      ...patches(ISLES.observatory, [0x5f70d0, 0x2c3684, 0x7a5cb8], 15, 9),
      road(
        [
          [0, -54],
          [0, -80],
          [0, -132],
        ],
        6,
        0xfff0cc,
        0xffc24e,
      ),
      road(
        [
          [0, -62],
          [-18, -66],
          [-27, -78],
          [-26, -90],
        ],
        4.4,
        0xfff0cc,
        0xffc24e,
      ),
      plaza(0, -114, 12, 0xfff0cc, 0xffc24e),
      plaza(-22, -92, 8, 0xe9dcff, 0xffc24e),
    ],
  });
  const SQUIRT = 0xff8ea0;
  buildIsle(b, ISLES.candy, {
    color: blend([0xf59a62, 0xffb079, 0xffc592, 0xffd9ac], 0xb8604e, { seed: 37 }),
    side: 0xd98458,
    deep: 0x6a3558,
    lip: 0xffd3dc,
    paint: [
      ...patches(ISLES.candy, [0xffd0a4, 0xff9f94], 17, 6),
      road(
        [
          [104, -114],
          [100, -128],
          [96, -142],
        ],
        5.5,
        0xffd2d8,
        SQUIRT,
      ),
      plaza(95, -145, 15, 0xffd2d8, SQUIRT),
    ],
  });
  buildIsle(b, ISLES.wish, {
    color: blend([0xf5b6b4, 0xfccbc0, 0xffdfca, 0xfff0d8], 0xb57ab0, { seed: 41 }),
    side: 0xc79ad8,
    deep: 0x4a3488,
    lip: 0xffe9a8,
    paint: [
      ...patches(ISLES.wish, [0xfff0dc, 0xf0a4ac], 19, 7),
      road(
        [
          [0, -150],
          [0, -172],
        ],
        6.5,
        0xfcd9b4,
        0xffb878,
      ),
      plaza(0, -170, 9.5, 0xfcd9b4, 0xffb878),
    ],
  });
  memoryGround(b);
}
