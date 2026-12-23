// 달빛 뒷길: 피라미드 뒤를 돌아 협곡과 흰 사구를 잇는 둘레길. 석상들이 나를 쳐다본다
import * as P from './props.js';
import * as S from './fx.js';
import { rubble, stoneFace } from './rocks.js';
import { watchers } from './toyWild.js';
import { digSpots } from './toyDig.js';
import { flag, palms, rockTower } from './util.js';
import { CHUTES, height } from './layout.js';
import { Chute } from './play.js';

const { C } = P;

export function buildNorth(b) {
  const T = b.toy;
  const { LP } = b;
  watchers(b, [
    { x: -62, z: -217, ry: 0.4 },
    { x: -44, z: -238, ry: Math.PI, gold: true },
    { x: -26, z: -224, ry: 0 },
    { x: -8, z: -240, ry: Math.PI },
    { x: 10, z: -226, ry: 0, gold: true },
    { x: 28, z: -239, ry: Math.PI },
    { x: 46, z: -222, ry: 0 },
    { x: 64, z: -228, ry: Math.PI },
  ]);
  T.many(
    'lantern',
    [
      [-18, -238.6],
      [0, -227.4],
      [18, -238.6],
      [-36, -225],
      [37, -225],
    ],
    { any: true, look: 'stone', group: 'north', link: 'north-fw', coins: 10 },
  );
  T.many(
    'firework',
    [
      [-30, -240],
      [30, -227],
    ],
    { id: 'north-fw' },
  );
  b.add(b.LP.place(stoneFace({ r: 7.5, seed: 8 }), { x: 0, z: -243, y: 2, ry: 0 }));
  for (const t of [
    { x: -100, z: -214, r: 9, h: 15, seed: 21 },
    { x: -62, z: -243, r: 7, h: 11, seed: 23 },
    { x: 60, z: -243, r: 8, h: 14, seed: 25 },
    { x: 100, z: -216, r: 8, h: 11, seed: 27 },
  ])
    rockTower(b, t);
  digSpots(b, [
    { x: -80, z: -204, find: 'vase', coins: 8 },
    { x: 78, z: -204, find: 'vase', coins: 8 },
  ]);
  palms(b, [
    [-52, -226, 7, 1],
    [54, -234, 8, 3],
    [-90, -196, 7, 2],
    [88, -192, 7.5, 5],
  ]);
  T.many(
    'bush',
    [
      [-54, -227],
      [56, -235.5],
      [-92, -197],
      [90, -193],
      [-70, -222],
    ],
    { color: 0x9fa862, top: 0xe2dc90, berry: C.rubyHi },
  );
  T.many(
    'pot',
    [
      [-46, -218.6],
      [-47.3, -218.9],
      [20, -221],
      [21.4, -221],
      [70, -217],
      [-88, -206],
    ],
    { color: C.teal },
  );
  for (const [x, z, s] of [
    [-120, -190, 3],
    [98, -204, 5],
  ])
    b.prop(rubble({ r: 3.4, n: 7, seed: s }), { x, z });
  T.critter({ x: 40, z: -232, kind: 'mouse', color: 0xd9b48a });
  T.spinner({ x: -14, z: -232, r: 2.2 });
  b.chest({ x: 30, z: -243, ry: 0, coins: 12 });
  b.coinLine([-104, -190], [-84, -211], 5);
  b.coinLine([-40, -231], [40, -231], 14);
  b.coinLine([82, -209], [98, -184], 5);
  for (const pts of CHUTES) {
    const [x, z] = pts[0];
    const s = Math.sign(x);
    new Chute(b, { pts, height, colors: [0xffe9bd, 0xf3c98a, 0xffffff], lines: '모래 미끄럼이다! 가운데로 쭉~ 달려 봐!' });
    flag(b, x + s * 7, z - 5, { h: 8, c: s > 0 ? C.teal : C.ruby });
    flag(b, x - s * 1, z - 8, { h: 6.5, c: C.gold });
    T.bell({ x: x + s * 3, z: z + 5, ry: 0, color: C.gold });
    pts.slice(1).forEach(([x1, z1], i) => {
      const [x0, z0] = pts[i];
      for (let k = 0; k < 4; k++) b.coin(LP.lerp(x0, x1, (k + 0.6) / 4), null, LP.lerp(z0, z1, (k + 0.6) / 4));
    });
  }
  b.enemy({ x: 52, z: -228, range: 4, color: 0xa8456e });
  S.tumbleweed(b, [-90, -224, 90, -218], { phase: 0.3, speed: 5 });
}
