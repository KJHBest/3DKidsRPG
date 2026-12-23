// 별빛 야영지: 큰 모닥불, 항아리 악단, 낙타 경주, 열기구
import * as P from './props.js';
import * as S from './fx.js';
import { potBand } from './toyBand.js';
import { ZONES } from './layout.js';
import { bunting, flag, palms, pokes, tent } from './util.js';

const { C } = P;
const Q = ZONES.camp;

export function buildCamp(b) {
  const { LP } = b;
  const T = b.toy;
  const at = (a, r) => [Q.x + Math.sin(a) * r, Q.z + Math.cos(a) * r];

  // 불을 둘러싼 천막 고리. 크기가 모두 다르다
  const tents = [
    [Math.PI * 0.98, 27, 6.6, 9.6, C.ruby],
    [Math.PI * 1.22, 24, 4, 6, C.teal],
    [-Math.PI * 0.42, 28, 5.2, 7.6, C.violet],
    [-Math.PI * 0.22, 27, 3.6, 5.4, C.gold],
    [-Math.PI * 0.08, 27, 4.4, 6.6, C.ruby],
    [Math.PI * 0.2, 28, 3.8, 5.6, C.teal],
  ];
  tents.forEach(([a, r, size, h, c]) => {
    const [x, z] = at(a, r);
    tent(b, x, z, a + Math.PI, { r: size, h, a: c, b: C.cream });
  });
  const poles = [0.35, 1.55, 2.75, 3.95, 5.15].map((a) => at(a, 15.5));
  poles.forEach(([x, z], i) => flag(b, x, z, { h: 7, c: i % 2 ? C.teal : C.ruby, ry: i }));
  poles.forEach(([x, z], i) => {
    const [x1, z1] = poles[(i + 1) % poles.length];
    bunting(b, [x, 11, z], [x1, 11, z1], 13);
  });
  // 매달린 등불(은은한 빛)
  const glow = poles.map(([x, z], i) => P.lantern([0xffc46a, 0xff8f6a, 0x7fe0d0][i % 3]).translate(x, 9.2, z));
  b.add(LP.merge(glow), { mat: 'softglow' });

  T.campfire({ x: Q.x, z: Q.z, s: 1.9 });
  for (const [a, r, ry] of [
    [0.9, 7.5, 0.9],
    [2.3, 7.2, 2.3],
    [4, 7.4, 4],
    [5.4, 7.2, 5.4],
  ]) {
    const [x, z] = at(a, r);
    b.prop(
      P.carpet(3, 4, [C.ruby, C.teal, C.gold, C.violet][Math.floor(a) % 4], C.gold, C.cream),
      { x, z, ry, dy: 0.04 },
      { collide: false },
    );
  }
  const cushion = LP.merge([
    LP.ico(0.8, 1, C.ruby).scale(1, 0.45, 1).translate(0, 0.35, 0),
    LP.torus(0.72, 0.09, 5, 14, C.gold)
      .rotateX(Math.PI / 2)
      .translate(0, 0.36, 0),
  ]);
  pokes(b, cushion, [at(0.4, 7), at(1.5, 7.6), at(3.2, 7.4), at(4.7, 7.6)], {
    react: 'squash',
    bounce: 11,
    collide: true,
    sfx: 'pop',
    coins: 1,
  });

  potBand(b, { x: -124, z: 95, ry: 0.75, quest: 'band' });

  b.ride.balloon({
    id: 'balloon',
    label: '노을 열기구',
    x: -140,
    z: 128,
    ry: Math.PI / 2,
    h: 26,
    colors: [C.ruby, C.cream, C.gold],
    quest: 'ride',
  });
  b.ride.vehicle({ id: 'camel1', kind: 'camel', label: '낙타', x: -82, z: 98, ry: 2 });
  b.ride.vehicle({
    id: 'camel2',
    kind: 'camel',
    label: '흰 낙타',
    x: -76,
    z: 104,
    ry: 2,
    colors: { body: 0xfff0d8, trim: C.teal },
  });
  T.ringRace({
    id: 'camelRace',
    x: -72,
    z: 96,
    ry: Math.PI,
    title: '낙타 경주',
    how: '낙타를 타고 고리를 모두 지나자!',
    time: 40,
    rings: [
      [-64, 84],
      [-68, 70],
      [-82, 62],
      [-100, 62],
      [-114, 70],
      [-108, 82],
      [-92, 80],
    ],
    r: 2.8,
    quest: 'play',
  });

  T.many('lantern', [at(0.35, 19), at(1.9, 18), at(3.1, 18.5), at(4.4, 18), at(5.6, 19)], {
    any: true,
    group: 'camp',
    link: 'camp-fw',
    coins: 8,
  });
  T.many(
    'firework',
    [
      [-100, 140],
      [-114, 139],
    ],
    { id: 'camp-fw' },
  );
  T.many(
    'pot',
    [
      [-128, 108],
      [-129.4, 108.8],
      [-128.4, 110],
      [-91, 128],
      [-90, 129.2],
    ],
    {},
  );
  T.many(
    'crate',
    [
      [-87, 112],
      [-86.2, 113.4],
      [-88, 113.2],
    ],
    { look: 'barrel' },
  );
  T.baby({ x: -140, z: 118 });
  T.spinner({ x: -92, z: 135, r: 2.4 });
  palms(b, [
    [-77, 116, 7, 1],
    [-138, 104, 8, 2],
    [-122, 142, 6.5, 3],
    [-148, 112, 7, 0],
  ]);
  T.many(
    'bush',
    [
      [-79, 118.5],
      [-140, 106],
      [-120, 143.5],
      [-150, 96],
    ],
    { color: 0x8fae5a, top: 0xdcd884, berry: C.rubyHi },
  );
  S.camel(b, { x: -70, z: 110, ry: -2.2, s: 1.1 }, { rug: C.violet });

  b.npc({
    x: -98,
    z: 101,
    ry: 0.6,
    name: '쿵짝이',
    color: 'purple',
    outfit: { hat: 'flower' },
    lines: ['항아리 악단을 보여 줄게! 반짝이는 걸 콩콩!', '잘 치면 바구니 속 코브라가 앙코르를 외쳐.'],
  });
  b.checkpoint({ x: -92, z: 104, yaw: 1.4, name: Q.name });
  b.chest({ x: -109, z: 142, ry: Math.PI, coins: 12 });
  b.coinRing(Q.x, null, Q.z, 10.5, 12);
  b.coinLine([-58, 70], [-76, 87], 6);
  b.enemy({ x: -148, z: 104, range: 4, axis: 'z', color: 0xa8456e });
}
