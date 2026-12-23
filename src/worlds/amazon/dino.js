// 구역 9 공룡 골짜기: 뼈 찾기, 공룡 타기 달리기, 알 깨기, 코코넛 볼링
import * as LP from '../../gfx/lowpoly.js';
import { P, TAU, blade, lathe, limb } from './shape.js';
import { Dig, Skeleton } from './fossils.js';
import { Snap } from './wildlife.js';
import { LEAF, SOFT, keep, relic } from './kit.js';
import { slimeStatue } from './ruins.js';

/** 큰 알이 담긴 둥지 */
function nest(b, x, z, ry) {
  const p = [];
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * TAU;
    p.push(
      limb(
        [
          [Math.cos(a) * 2.6, 0.1, Math.sin(a) * 2.6],
          [Math.cos(a + 0.5) * 2.9, 0.7, Math.sin(a + 0.5) * 2.9],
          [Math.cos(a + 1) * 2.5, 0.5, Math.sin(a + 1) * 2.5],
        ],
        0.3,
        0.2,
        0xb98a5c,
        { sides: 5, seg: 3, top: 0xe6c08a },
      ),
    );
  }
  p.push(LP.cyl(2.6, 2.4, 0.3, 12, 0xd9b078));
  b.prop(LP.merge(p), { x, z, ry }, SOFT);
  const eggs = [
    [-0.9, 0.4],
    [0.9, 0.5],
    [0, -0.9],
  ];
  b.toy.many(
    'crate',
    eggs.map(([u, v]) => ({ x: x + u, z: z + v, y: b.heightAt(x, z) + 0.3 })),
    { look: 'egg', coins: 3 },
  );
}
/** 갈비뼈 아치 길 */
function ribs(b, list) {
  const rib = LP.merge([
    limb(
      [
        [-5, -0.6, 0],
        [-5.6, 3, 0.3],
        [-3.4, 6.6, 0.4],
        [0, 7.6, 0.2],
      ],
      0.5,
      0.42,
      0xfff3d8,
      { sides: 6, seg: 7, top: 0xffffff },
    ),
    limb(
      [
        [5, -0.6, 0],
        [5.6, 3, 0.3],
        [3.4, 6.6, 0.4],
        [0, 7.6, 0.2],
      ],
      0.5,
      0.42,
      0xfff3d8,
      { sides: 6, seg: 7, top: 0xffffff },
    ),
    LP.ico(0.8, 0, 0xfff3d8).translate(0, 7.8, 0.2),
  ]);
  for (const [x, z, ry, s] of list) b.prop(rib, { x, z, ry, s }, {});
}

export function buildDino(b) {
  keep([106, -112, 22], [136, -146, 12], [84, -140, 9], [150, -106, 7], [122, -86, 6], [124, -135, 9], [114, -140, 5], [135, -127, 10]);
  b.zone({ id: 'dino', name: '공룡 골짜기', x: 106, z: -118, r: 46, icon: 'paw', color: 0xffc27a });
  b.checkpoint({ x: 91, z: -118, r: 11, yaw: -1.2, name: '공룡 골짜기' });
  const bones = new Skeleton(b, { x: 136, z: -146, ry: -0.75 });
  const digs = [
    [96, -98],
    [126, -100],
    [122, -126],
    [92, -130],
    [148, -124],
  ];
  for (const at of digs) new Dig(b, bones, at);

  b.ride.vehicle({ id: 'dino', kind: 'dino', x: 100, z: -108, ry: 1.2, quest: 'ride' });
  b.ride.vehicle({ id: 'dino2', kind: 'dino', x: 110, z: -120, ry: 2.4, colors: { body: 0xff9ab0, trim: 0xfff0c8 } });
  b.ride.boostPad({ x: 104, z: -116, ry: Math.PI / 2 });
  b.ride.ramp({ x: 116, z: -116, ry: Math.PI / 2 });
  b.toy.bowling({ x: 76, z: -134, ry: 0.35, quest: 'play', ball: 'coconut' });
  nest(b, 150, -106, 0.4);
  nest(b, 121, -85, 1.4);
  new Snap(b, b.album, { kind: 'dino', x: 153, z: -111, ry: -1.1 });
  b.toy.baby({ x: 117.4, z: -82.6 });
  b.npc({
    x: 88,
    z: -106,
    ry: -0.6,
    name: '뼈 박사 똑똑이',
    color: 'brown',
    lines: [
      '들썩이는 흙더미에 공룡 뼈가 묻혀 있어!',
      '흙더미를 세 번 박치기해 봐.',
      '뼈 다섯 개를 모으면 공룡이 춤을 춘단다!',
    ],
  });
  b.toy.many(
    'bush',
    [
      [116, -82],
      [142, -98],
      [156, -130],
      [88, -122],
      [108, -150],
      [70, -124],
    ],
    { color: 0xb0b04a, top: 0xf0e88a, berry: 0xff7a3c },
  );
  b.toy.many(
    'critter',
    [
      [130, -112],
      [98, -146],
    ],
    { kind: 'chick' },
  );
  b.toy.trampoline({ x: 146, z: -88, color: 0xffa94d, trim: 0x7fd06a });
  b.toy.ball({ x: 118, z: -106, look: 'stripe', r: 1 });
  b.enemy({ x: 132, z: -122, range: 4, axis: 'x', color: 0xb0703a });
  b.enemy({ x: 104, z: -140, range: 4, axis: 'x', color: 0xb0703a });
  b.chest({ x: 128.4, z: -154.6, ry: 0.7, coins: 12 });
  b.heart(150, null, -150);
  b.coinLine([90, null, -114], [126, null, -114], 9);
  b.coinLine([116, null, -134], [128, null, -142], 5);
  b.toy.drum({ x: 122, z: -140, n: 1, color: P.wood });
  b.toy.drum({ x: 147, z: -139, n: 5, color: P.wood });
  relic(b, slimeStatue({ r: 1.6, h: 2.6, seed: 9 }), { x: 73, z: -100, ry: 1.2 });
  dress(b);
}

function dress(b) {
  ribs(b, [
    [70.5, -109.2, 1.75, 1.35],
    [76, -111.4, 1.85, 1.5],
    [81.6, -113.6, 1.95, 1.65],
  ]);
  // 소철과 불꽃빛 풀
  const cycad = [1, 2].map((k) =>
    LP.merge([
      LP.cyl(0.5, 0.7, 1.2 * k, 7, 0x9a6a4c, { top: 0xd9a878 }),
      ...Array.from({ length: 9 }, (_, i) =>
        LP.place(
          blade({ len: 2.6, w: 0.34, arch: 1.3, droop: 1.3, notch: 0.4, seg: 6, color: 0x7fae3c, top: 0xf0f07a }),
          { y: 1.1 * k, ry: (i / 9) * TAU },
        ),
      ),
    ]),
  );
  const spots = [
    [90, -94],
    [92.6, -92],
    [134, -94],
    [136.6, -96],
    [152, -136],
    [154, -133],
    [84, -126],
    [140, -112],
    [66, -118],
  ];
  spots.forEach(([x, z], i) => b.prop(cycad[i % 2], { x, z, ry: i, s: 1 + (i % 3) * 0.2 }, LEAF));
  // 연기 폴폴 꼬마 화산
  const cone = lathe(
    [
      [7, -0.6],
      [5.4, 2.4],
      [3.6, 6],
      [2.5, 9],
      [2, 9.2],
      [1.4, 8],
    ],
    13,
    0xb27862,
    { top: 0xffa06a, wobble: 0.1, jitter: 0.1 },
  );
  b.prop(cone, { x: 146, z: -164, s: 1.5 }, { far: true });
  b.prop(
    LP.cyl(2.4, 2.4, 0.4, 10, 0xffb040),
    { x: 146, z: -164, y: (b.heightAt(146, -164) ?? 20) + 12.4 },
    { mat: 'glow', collide: false, cast: false, far: true },
  );
  b.animate((dt, t, game) => {
    if (game.player.pos.z > -60 || game.player.pos.x < 40 || Math.floor(t * 3) === Math.floor((t - dt) * 3)) return;
    game.particles.burst({
      pos: { x: 146, y: 34, z: -164 },
      puff: true,
      colors: [0xffffff, 0xffe0d0],
      count: 1,
      speed: 1.4,
      up: 1,
      gravity: 1.5,
      size: 1.8,
      life: 3,
    });
  });
  const rock = (seed) =>
    LP.merge(
      [0, 1, 2].map((i) =>
        LP.place(LP.rock(1, [0xc48b6a, 0xe6b88e, 0xd9a27a][i], { seed: seed + i }), {
          x: i * 1.3 - 1,
          y: 0,
          z: (i % 2) * 1.2,
          s: 1.9 - i * 0.4,
          sy: 0.8,
        }),
      ),
    );
  for (const [x, z, s] of [
    [156, -96, 1.4],
    [100, -82, 1.2],
    [126, -158, 1.3],
    [64, -130, 1.1],
  ])
    b.prop(rock(x), { x, z, s, ry: x }, {});
}
