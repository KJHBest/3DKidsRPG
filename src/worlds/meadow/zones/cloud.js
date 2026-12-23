// 구름 섬: 열기구를 타야만 갈 수 있는 하늘 놀이터. 무지개 다이빙대에서 큰 꽃 트램펄린으로 퐁!
import * as LP from '../../../gfx/lowpoly.js';
import * as Plants from '../model/plants.js';
import { reserve } from '../tools.js';

export const CLOUD = { x: -34, y: 47, z: 132, r: 7.4 };
/** 열기구가 내려 주는 자리(섬의 바람 언덕 쪽 가장자리) */
export const DOCK = [-38.6, CLOUD.y, 135.8];
const DIVE = { x: -34, z: 117.6 };
const RAINBOW = [0xff8f8a, 0xffb36b, 0xffdf74, 0x9fe08a, 0x8fbcf5, 0xc0a4f5];

export function buildCloud(b) {
  const { x, y, z, r } = CLOUD;
  const T = b.toy;
  b.add(LP.place(cloud(r), { x, y, z }), {
    collider: LP.cyl(r, r * 0.8, 2, 14, 0).translate(x, y - 2, z),
    far: true,
  });
  b.add(LP.place(board(), { x, y, z: z - r + 0.6 }), {
    collider: LP.box(2.4, 0.4, 5.4, 0).translate(x, y - 0.18, z - r - 1.2),
  });
  const flowers = [
    [-4.6, -2.4, 3.6, 0xffb0bd],
    [4.8, 1.8, 4.4, 0xfff1d6],
    [2.6, 5, 3, 0xc9b4f5],
  ];
  flowers.forEach(([dx, dz, h, color], i) =>
    b.add(
      LP.place(Plants.giantFlower({ h, r: 1.2, color, seed: i }), { x: x + dx, y: y - 0.1, z: z + dz, ry: i * 2 }),
      { collide: false },
    ),
  );
  T.trampoline({ x: x + 3.6, y, z: z - 2.6, r: 1.5, color: 0xffffff, trim: 0xffd45c, skin: 0xbfe6ff });
  T.bell({ x: x - 3.2, y, z: z + 1, ry: 0.4 });
  T.many(
    'pinwheel',
    [
      [x - 6, z + 0.4],
      [x + 6, z - 1],
    ],
    { y },
  );
  b.chest({ x: x + 0.4, y, z: z + 5, ry: Math.PI, coins: 15 });
  b.npc({
    x: x - 1.8,
    y,
    z: z - 4,
    ry: 2.6,
    name: '몽실이',
    color: 'sky',
    outfit: { hat: 'flower' },
    lines: [
      '여기까지 날아왔구나! 온 마을이 한눈에 보이지?',
      '무지개 널판 끝에서 폴짝 뛰어내려 봐.',
      '아래에 커다란 꽃이 푹신하게 받아 줄 거야!',
    ],
  });
  b.coinRing(x, y + 0.9, z, 4.6, 8);
  // 다이빙 코인 기둥과 받아 주는 꽃
  const ground = b.heightAt(DIVE.x, DIVE.z);
  for (let i = 0; i < 9; i++)
    b.coin(DIVE.x + Math.sin(i * 0.9) * 0.7, ground + 7 + i * 3.8, DIVE.z + Math.cos(i * 0.9) * 0.7);
  T.trampoline({ x: DIVE.x, z: DIVE.z, r: 3.6, color: 0xff9db0, trim: 0xfff1d6, skin: 0xffd45c });
  reserve(DIVE.x, DIVE.z, 6);
}

/** 뭉게구름. 윗면(y=0)은 평평해서 뛰어놀기 좋다 */
function cloud(r) {
  const R = LP.rng(12);
  const parts = [LP.cyl(r, r * 0.82, 1.6, 14, 0xf4f8ff, { top: 0xffffff, jitter: 0.03 }).translate(0, -1.6, 0)];
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * Math.PI * 2;
    const s = R.range(1.9, 3.1);
    parts.push(
      LP.place(LP.ico(s, 1, i % 3 ? 0xffffff : 0xffe4ee, { top: 0xffffff }), {
        x: Math.cos(a) * r * 0.86,
        y: -1.1 - s * 0.55,
        z: Math.sin(a) * r * 0.86,
        sy: 0.72,
      }),
    );
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 1.256 + 0.4;
    parts.push(
      LP.place(LP.ico(3.2, 1, 0xdfe6fb, { top: 0xffffff }), {
        x: Math.cos(a) * r * 0.42,
        y: -3.4,
        z: Math.sin(a) * r * 0.42,
        sy: 0.7,
      }),
    );
  }
  return LP.merge(parts);
}

/** 무지개 다이빙대: -Z 쪽으로 뻗는다 */
function board() {
  const strips = RAINBOW.map((c, i) =>
    LP.place(LP.bevelBox(0.4, 0.22, 5.2, 0.05, c), { x: (i - 2.5) * 0.4, y: -0.02, z: -2 }),
  );
  return LP.merge([
    ...strips,
    ...[-1, 1].map((s) =>
      LP.place(LP.cyl(0.12, 0.16, 1.1, 6, 0xfff1d6, { top: 0xffd45c }), { x: s * 1.35, y: 0, z: -0.2 }),
    ),
  ]);
}
