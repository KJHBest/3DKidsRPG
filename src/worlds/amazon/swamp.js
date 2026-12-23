// 구역 3 거대 연꽃 늪: 연꽃잎 건반, 큰 연꽃(별), 악어 나룻배, 연꽃 찻잔
import * as LP from '../../gfx/lowpoly.js';
import { P, TAU, blade, limb } from './shape.js';
import { lilyPad, lotus, parasol, glowShrooms } from './blooms.js';
import { crocBody, crocTail } from './beasts.js';
import { GiantLotus, Pad, lilyPiano } from './lily.js';
import { Snap } from './wildlife.js';
import { jumpingFish } from './life.js';
import { SOFT, keep, plant, relic } from './kit.js';

/** 갈대와 부들 한 무더기 */
function reeds(seed) {
  const R = LP.rng(seed);
  const p = [];
  for (let i = 0; i < 9; i++) {
    const [x, z, h] = [R.range(-1, 1), R.range(-1, 1), R.range(1.6, 3)];
    p.push(
      limb(
        [
          [x, -0.6, z],
          [x + 0.1, h * 0.6, z],
          [x + R.range(-0.3, 0.3), h, z],
        ],
        0.05,
        0.03,
        0x5fae5a,
        { sides: 3, seg: 2 },
      ),
    );
    if (i % 2) p.push(LP.cyl(0.13, 0.13, 0.6, 6, 0x8a5a3c, { top: 0xb9805a }).translate(x, h - 0.4, z));
    else
      p.push(
        LP.place(blade({ len: 1.4, w: 0.12, arch: 1, droop: 0.4, color: 0x5fb868, top: 0xc6f58a }), { x, z, ry: i }),
      );
  }
  return LP.merge(p);
}
/** 천천히 오가는 착한 악어. 등에 올라탈 수 있다 */
function crocFerry(b, from, to, phase) {
  const e = b.movingPlatform({
    path: [
      [from[0], 0.42, from[1]],
      [to[0], 0.42, to[1]],
    ],
    speed: 3,
    wait: 2,
    phase,
    geo: crocBody(),
    glow: false,
  });
  const tail = b.mesh(crocTail(), 'std', false);
  tail.position.set(0, -0.1, -2.2);
  e.g.add(tail);
  const fwd = Math.atan2(to[0] - from[0], to[1] - from[1]);
  let yaw = fwd;
  e.g.rotation.y = yaw;
  b.animate((dt, t) => {
    const want = e.dir > 0 ? fwd : fwd + Math.PI;
    yaw += Math.max(-1, Math.min(1, (want - yaw) * 3)) * dt * 2.2;
    e.g.rotation.y = yaw;
    tail.rotation.y = Math.sin(t * 3.2) * 0.4;
  });
}

export const PIANO = [
  [70.5, 92],
  [74.6, 90.4],
  [78.8, 91.6],
  [82.6, 94],
  [86.8, 93],
  [90.6, 90.6],
  [94.8, 91.4],
  [98.6, 93.6],
];

export function buildSwamp(b) {
  keep([110, 94, 9], [134, 78, 6], [126, 114, 5], [148, 118, 12], [76, 116, 6], [66, 98, 7]);
  b.zone({ id: 'swamp', name: '거대 연꽃 늪', x: 108, z: 94, r: 46, icon: 'flower', color: 0xff9fd0 });
  b.checkpoint({ x: 66.5, z: 84, r: 10, yaw: -1.5, name: '연꽃 늪' });
  const flower = new GiantLotus(b, { x: 111, z: 94 });
  b.entity(flower);
  b.star(111, flower.pos.y + 1.7, 94);
  lilyPiano(b, PIANO, (game) => flower.bloom(game));

  // 큰 섬 → 북쪽 섬 → 남쪽 섬
  const path = [
    [118.6, 88.6],
    [122.6, 85.4],
    [126.6, 82.4],
    [116, 101.6],
    [119, 105.6],
    [122, 109],
  ];
  const look = lilyPad({ r: 1.95, seed: 6, flower: null });
  for (const [x, z] of path) new Pad(b, { x, z, geo: look });
  crocFerry(b, [138, 85], [146, 104], 0);
  crocFerry(b, [102, 104], [92, 122], 0.5);

  b.chest({ x: 135.5, z: 76.5, ry: -0.8, coins: 12 });
  new Snap(b, b.album, { kind: 'capybara', x: 132, z: 79.6, ry: -0.9 });
  b.heart(126, null, 114);
  b.toy.baby({ x: 127.4, z: 116.2 });
  b.toy.bubbleMaker({ x: 124.4, z: 112.4, h: 8 });

  b.ride.teacups({
    id: 'cups',
    label: '연꽃 찻잔',
    x: 150,
    z: 119,
    ry: Math.PI,
    quest: 'ride',
    colors: [0xff9fcb, 0xffc4e0, 0xffe08a, 0xc9a8ff, 0x9fe6d8],
    floor: 0x7fcf8a,
    trim: P.magenta,
  });
  b.ride.vehicle({ id: 'duck', kind: 'duck', x: 73, y: 0, z: 106, ry: 1.2, zone: { x: 106, z: 100, r: 52 } });
  b.npc({
    x: 63,
    z: 88.6,
    ry: 1.2,
    name: '연잎이',
    color: 'pink',
    lines: ['저 연꽃잎들은 밟으면 소리가 나!', '하나씩 모두 밟아 봐. 큰 연꽃이 듣고 깨어날 거야.'],
  });
  b.sign({ x: 70, z: 98.6, ry: -1, text: '연꽃잎 건반! 모두 밟으면 큰 연꽃이 핀다.' });
  b.toy.fish({ x: 104, z: 78, y: 0, water: false });
  b.toy.fish({ x: 134, z: 100, y: 0, water: false });
  jumpingFish(b, { x: 92, z: 104, dir: 2 });
  b.toy.many('critter', [[80, 120]], { kind: 'frog' });
  b.toy.flowerBed({ x: 76, z: 116, flower: 'bell', any: true, colors: [0xff9fcb, 0xc9a8ff] });
  b.toy.many(
    'bush',
    [
      [140, 126],
      [84, 132],
      [144, 70],
      [122, 50],
    ],
    { flowers: true, color: 0x3f9f86, top: 0xa8ecd0 },
  );
  b.toy.many(
    'crate',
    [
      [142, 56],
      [143.6, 55],
      [142.8, 57.6],
    ],
    { look: 'pot' },
  );
  b.toy.ball({ x: 128, z: 52, look: 'coconut' });
  b.enemy({ x: 104, z: 142, range: 4, axis: 'x', color: 0x4f8f9a });
  b.enemy({ x: 152, z: 78, range: 4, axis: 'z', color: 0x4f8f9a });
  for (const [x, z] of PIANO) b.coin(x, 1.6, z);
  b.coinRing(110, null, 94, 6.4, 10);
  b.coinLine([92, null, 33], [128, null, 46], 8);
  b.coinLine([153, null, 74], [152, null, 104], 7);
  dress(b);
}

function dress(b) {
  // 물 위의 장식 연잎: 큰 것 몇 개 둘레로 작은 것이 모인다
  const pads = [1, 2, 3].map((i) => lilyPad({ r: 1.5 + i * 0.7, seed: i, flower: i > 1 }));
  const R = LP.rng(8);
  for (const [cx, cz] of [
    [84, 82],
    [100, 116],
    [122, 68],
    [138, 92],
    [96, 70],
    [114, 122],
    [142, 108],
    [80, 100],
  ]) {
    for (let i = 0; i < 5; i++) {
      const a = R() * TAU;
      const d = i ? R.range(3, 6) : 0;
      b.prop(
        pads[i ? i % 2 : 2],
        { x: cx + Math.cos(a) * d, y: 0.02, z: cz + Math.sin(a) * d, ry: a, s: R.range(0.7, 1.1) },
        SOFT,
      );
    }
    b.prop(lotus(1.3, 0xf07ab0), { x: cx + 1, y: 0.15, z: cz + 2.4 }, SOFT);
  }
  const grass = [reeds(1), reeds(2)];
  const banks = [
    [72, 82],
    [70.5, 101],
    [96, 132],
    [120, 134],
    [146, 74],
    [104, 55],
    [84, 60],
    [101, 88],
    [118, 99],
    [129, 74],
    [139, 80],
  ];
  banks.forEach(([x, z], i) => {
    b.prop(grass[i % 2], { x, z, y: Math.max(-0.2, b.heightAt(x, z) ?? 0), ry: i, s: 1.2 }, SOFT);
  });
  // 우산버섯 숲
  const caps = [
    parasol({ seed: 3, h: 9, r: 4, color: 0x8a5fd0, top: 0xe4c4ff }),
    parasol({ seed: 4, h: 6.5, r: 3, color: 0xe0568f, top: 0xffc4dc }),
  ];
  for (const [x, z, k] of [
    [137, 74, 0],
    [131, 83, 1],
    [128, 118, 0],
    [58, 78, 1],
    [66, 120, 0],
    [70, 124, 1],
    [90, 140, 0],
    [150, 66, 1],
    [116, 47, 0],
    [108, 47, 1],
  ]) {
    plant(b, caps[k], { x, z, ry: x }, { solid: true });
  }
  for (const [x, z] of [
    [136.6, 82],
    [104.6, 98.6],
    [64, 122],
    [146, 62],
  ])
    relic(b, glowShrooms({ seed: x }), { x, z, s: 1.4 }, false);
}
