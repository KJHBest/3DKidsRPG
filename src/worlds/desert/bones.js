// 화석 골짜기: X 자국을 파서 뼈를 찾고 공룡 뼈대를 완성한다
import * as P from './props.js';
import { digSpots, skeleton } from './toyDig.js';
import { rubble } from './rocks.js';
import { ZONES } from './layout.js';
import { palms, pokes, rockTower } from './util.js';

const { C } = P;
const Q = ZONES.bones;
const BONE = 0xfff1d6;

export function buildBones(b) {
  const { LP } = b;
  const T = b.toy;
  const dino = skeleton(b, { x: -131, z: 8, ry: 1.15, s: 1.15 });
  for (const [x, z] of [
    [-128.5, 10],
    [-135, 5.5],
  ])
    b.wall(x, -4, z, 3, 5, 3, 1.15);
  b.add(LP.place(LP.cyl(10, 10.8, 0.4, 18, C.stoneLo, { up: 0xf3dfc4 }), { x: -131, z: 8, y: -3.2, sx: 1.25 }));

  // 구덩이 둘레: 층진 바위와 길 위의 갈비뼈 아치 셋
  const rocks = [
    { x: -160, z: 26, r: 8, h: 15, seed: 3 },
    { x: -157, z: -6, r: 6.5, h: 10, seed: 6 },
    { x: -100, z: 47, r: 5.5, h: 8, seed: 8 },
    { x: -92, z: -8, r: 5, h: 7, seed: 9 },
  ];
  for (const r of rocks) rockTower(b, r);
  b.prop(P.ribs({ n: 5, w: 8, h: 9.5, gap: 3.4 }), { x: -86, z: 21.6, ry: 1.62, dy: -0.4 });
  b.prop(P.ribs({ n: 3, w: 7, h: 8, gap: 3.6 }), { x: -132, z: 56, ry: 0.3, dy: -0.4 });

  digSpots(
    b,
    [
      { x: -104, z: 27 },
      { x: -108, z: -2 },
      { x: -121, z: 31 },
      { x: -141, z: 24 },
      { x: -142, z: -3 },
    ].map((o) => ({
      ...o,
      find: 'bone',
      quest: 'bone',
      mark: { icon: 'game', label: '빨간 X 자국' },
      onDone: (game, toy, first) => first && dino.add(game),
    })),
  );
  digSpots(
    b,
    [
      [-122, -13],
      [-98, 14],
    ].map(([x, z]) => ({ x, z, find: 'vase', coins: 8 })),
  );

  T.bowling({
    x: -99,
    z: 36,
    ry: -1.2,
    title: '뼈다귀 볼링',
    ball: 'coconut',
    lane: 0xf0dcc0,
    pin: BONE,
    quest: 'play',
  });
  T.xylophone({ x: -120, z: 40, ry: 2.9, song: 'star', colors: [0xfff1d6, 0xf3d9b0, 0xffe2c2, 0xe9c9a4], coins: 10 });

  // 큰 머리뼈 동굴: 안에 아기가 숨어 있다
  b.add(LP.place(bigSkull(b), { x: -150, z: 12, y: -2.6, ry: 1.7 }), { collider: skullBody(b) });
  T.baby({ x: -149, z: 11.8 });
  const bone = LP.merge([
    LP.place(LP.cyl(0.3, 0.34, 3.4, 7, BONE), { y: 0 }),
    ...[-1, 1].flatMap((s) => [
      LP.ico(0.45, 1, 0xf3d9b0).translate(s * 0.3, 3.5, 0),
      LP.ico(0.4, 1, BONE).translate(s * 0.28, 0.1, 0),
    ]),
  ]);
  pokes(
    b,
    bone,
    [
      [-112, 41],
      [-138, 40],
      [-96, 3],
      [-116, -20],
    ],
    { react: 'sway', sfx: 'note', n: 4, coins: 1, collide: true },
  );
  T.spinner({ kind: 'bar', x: -109, z: 12, color: BONE });
  T.many(
    'crate',
    [
      [-105, -9],
      [-106.2, -9.6],
      [-135, 33],
      [-136.3, 33.6],
    ],
    { look: 'crate' },
  );
  T.many(
    'critter',
    [
      [-114, 22],
      [-126, -4],
    ],
    { kind: 'mouse', color: 0xd9c0b0 },
  );
  for (const [x, z, s] of [
    [-82, 43, 2],
    [-152, 34, 3],
    [-150, -16, 5],
  ])
    b.prop(rubble({ r: 3, n: 7, seed: s }), { x, z });
  palms(b, [
    [-82, 12, 6, 2],
    [-148, 44, 7, 1],
  ]);
  T.many(
    'bush',
    [
      [-84, 29],
      [-146, 46],
      [-103, -14],
    ],
    { color: 0xa9a662, top: 0xe6d890, berry: null },
  );

  b.npc({
    x: -112.5,
    z: 18.5,
    ry: 0.9,
    name: '붓터치 박사',
    color: 'yellow',
    outfit: { hat: 'explorer', face: 'glasses' },
    lines: ['빨간 X 자국 밑에 공룡 뼈가 묻혀 있어!', '위에서 콩콩콩 세 번! 다섯 조각이면 완성이야.'],
  });
  b.sign({ x: -93, z: 25.5, text: '조심! 화석 골짜기. 신나면 공룡이 춤출지도 몰라.', ry: 1.4 });
  b.checkpoint({ x: -104, z: 18.5, yaw: 1.5, name: Q.name });
  T.crate({ x: -154, z: 32, look: 'crystal', coins: 8 });
  b.coinLine([-50, 27], [-78, 22.4], 7);
  b.coinRing(-109, null, 12, 4.4, 8);
  b.coinLine([-134, 62], [-130, 46], 4);
  b.enemy({ x: -124, z: 22, range: 4, color: 0xa8456e });
}

/** 길쭉한 짐승 머리뼈. 입 속이 지붕 달린 작은 방이 된다 */
function bigSkull(b) {
  const { LP, THREE } = b;
  const parts = [];
  const dome = new THREE.SphereGeometry(4.6, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5).scale(0.95, 1.05, 1.2);
  parts.push(LP.paint(dome.translate(0, 2.2, -0.5), BONE, { top: 0xffffff }));
  for (const s of [-1, 1]) {
    parts.push(LP.place(LP.torus(1.1, 0.34, 6, 12, 0xf0d9b2), { x: s * 2.1, y: 4.4, z: 4.1, ry: s * 0.45, rx: -0.35 }));
    parts.push(LP.place(LP.ico(0.95, 1, 0x5a3b52), { x: s * 2.05, y: 4.35, z: 3.9, sz: 0.4, ry: s * 0.45 }));
    parts.push(LP.place(LP.cone(1, 4.6, 6, 0xf0d9b2), { x: s * 3.7, y: 5, z: 0, rz: -s * 0.9 }));
    parts.push(LP.place(LP.bevelBox(1.1, 2.6, 7, 0.3, 0xf0d9b2), { x: s * 3.9, y: 0, z: -1 }));
  }
  for (let i = -2; i <= 2; i++)
    parts.push(LP.place(LP.cone(0.42, 1.5, 5, 0xffffff), { x: i * 1.25, y: 2.6, z: 4.6, rx: Math.PI }));
  return LP.merge(parts);
}
function skullBody(b) {
  const { LP } = b;
  const parts = [
    LP.box(1, 6, 8, 0).translate(-3.9, 0, -1),
    LP.box(1, 6, 8, 0).translate(3.9, 0, -1),
    LP.box(8, 6, 1, 0).translate(0, 0, -5),
    LP.box(8.6, 1, 9, 0).translate(0, 6, -0.6),
  ];
  return LP.place(LP.merge(parts), { x: -150, z: 12, y: -2.6, ry: 1.7 });
}
