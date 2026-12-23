// 추억 고리의 땅: 작은 섬 일곱과 가운데 별섬
import { buildIsle, blend } from './land.js';
import { ISLES, MEMORY } from './map.js';
import { plaza } from './paint.js';

/** 추억 섬: 그 월드의 바닥 색을 그대로 */
const MEMO = {
  meadow: [[0x63c95c, 0x86dc6c, 0xb0ec84], 0x7a5a48],
  desert: [[0xf0bd62, 0xfad082, 0xffe2a4], 0xb0683c],
  snow: [[0xd8ecff, 0xeef8ff, 0xffffff], 0x5d8ed0],
  amazon: [[0x2f9152, 0x46ab55, 0x74c860], 0x4a6a44],
  volcano: [[0x4a3a50, 0x5d4656, 0x7a5560], 0x32263c],
  castle: [[0x4d6aa8, 0x6484c0, 0x8aa6d8], 0x3f4a86],
  park: [[0xff9fc0, 0xffb7cc, 0xffd3da], 0x9a5cc0],
};
export function memoryGround(b) {
  for (const s of MEMORY) {
    const [cols, rock] = MEMO[s.world];
    buildIsle(b, s, {
      color: blend(cols, rock, { seed: s.i }),
      side: rock,
      deep: 0x2c2862,
      lip: 0xfff0d0,
      seg: 1.6,
      paint: [plaza(s.x, s.z, 2.6, 0xfff4dc, 0xffcf6a)],
    });
  }
  const c = ISLES.memory;
  buildIsle(b, c, {
    color: blend([0xb7a2ee, 0xcdbcf8, 0xe2d6ff], 0x5a4aa8, { seed: 3 }),
    side: 0x7a68c8,
    deep: 0x2c2862,
    lip: 0xffe9a8,
    seg: 1.6,
    paint: [plaza(c.x, c.z, 4.6, 0xb6a2ee, 0xffe08a)],
  });
}
