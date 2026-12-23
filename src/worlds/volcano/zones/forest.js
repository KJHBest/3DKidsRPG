// 재의 숲: 불꽃나무 사이에서 숨바꼭질, 등불 켜기, 큰 나무 그네, 굴려서 키우는 재 공
import * as LP from '../../../gfx/lowpoly.js';
import { trees, crystals, columns, lamps, flags } from '../place.js';
import { grandTree, treeHouse } from '../models/grandtree.js';
import { SPIKE } from '../models/zoneprops.js';
import { mixBushes } from '../play/party.js';
import { TREE, roadDist } from '../layout.js';

export function forest(b, T) {
  b.zone({ id: 'forest', name: '재의 숲', x: 118, z: 138, r: 50, icon: 'game' });
  b.checkpoint({ x: 100, z: 131, r: 8 });
  b.npc({
    x: 108,
    z: 129,
    ry: -0.9,
    name: '재먼지',
    color: 'white',
    lines: [
      '불 슬라임으로 등불 여섯 개를 모두 켜 줄래?',
      '쉿! 덤불 친구들이 숨바꼭질 중이야.',
      '큰 나무 옆 방울을 타면 나무집에 올라갈 수 있어!',
      '나무집에서 아기 목소리가 들렸어.',
    ],
  });
  const y = b.heightAt(TREE.x, TREE.z) ?? 8;
  const g = grandTree();
  b.prop(g.wood, { ...TREE, dy: -0.4 }, { far: true });
  b.prop(g.leaves, { ...TREE, dy: -0.4 }, { mat: 'foliage', sway: 0.012, far: true });
  b.prop(treeHouse(), { x: TREE.x + 5.6, y: y + 8.4, z: TREE.z - 1, ry: -0.3 }, {});
  T.bubbleMaker({ x: TREE.x + 6, z: TREE.z + 7, h: 12 });
  T.baby({ x: TREE.x + 6.8, y: y + 8.7, z: TREE.z - 1.6, color: 0xff9ad0 });
  b.coinRing(TREE.x + 6, y + 8.7, TREE.z - 0.6, 1.5, 5);

  b.ride.swing({
    id: 'swing',
    label: '큰 나무 그네',
    x: 104,
    z: 148,
    ry: Math.PI / 2,
    quest: 'ride',
    color: 0xa06a58,
    trim: 0xffb25a,
  });
  b.ride.swing({ id: 'swing2', label: '불꽃 그네', x: 134, z: 152, ry: -Math.PI / 2, color: 0x6e4854, trim: 0x58e6bd });
  const hide = T.hideSeek({ x: 128, z: 128, ry: 0, quest: 'game', n: 8, need: 4, time: 60, bush: 0xc8425e, berry: 0xffd06a, title: '불꽃 덤불 숨바꼭질' });
  mixBushes(hide, [null, LP.place(SPIKE.forest(1.9, 3), {}), leafPile(), LP.place(LP.rock(0.8, 0x5a4058, { seed: 4, top: 0xc8644c }), { y: 0.35 })]);
  const lanterns = T.many(
    'lantern',
    [
      [107, 140],
      [112, 154],
      [126, 156],
      [132, 140],
      [122, 131],
      [110, 162],
    ],
    {
      group: 'woods',
      quest: 'lamp',
      link: 'woodfire',
      look: 'lantern',
    },
  );
  // 아직 안 켠 등불만 지도에 보여 준다
  const unlit = { icon: 'fire', label: '꺼진 등불' };
  b.animate(() => lanterns.forEach((l) => (l.mark = l.lit ? null : unlit)));
  T.firework({ x: 118, z: 164, id: 'woodfire' });
  b.elementCoin('fire', 104, null, 137);
  b.elementCoin('fire', 122, null, 158);
  T.many(
    'iceBlock',
    [
      [146, 138],
      [148, 141],
    ],
    {},
  );
  T.snowball({ x: 92, z: 146, goal: { x: 90, z: 158, ry: 0.6 }, max: 1.5 });
  T.many(
    'critter',
    [
      [100, 156],
      [138, 146],
      [114, 122],
    ],
    { kind: 'squirrel', range: 9 },
  );
  T.many(
    'bush',
    [
      [96, 138],
      [140, 156],
      [148, 128],
      [102, 164],
      [89, 135],
      [128, 168],
    ],
    { color: 0xa8407c, top: 0xffa24e, berry: 0xffd06a },
  );
  T.many(
    'crate',
    [
      [132, 160],
      [133.4, 161],
      [98, 142],
    ],
    { look: 'pumpkin' },
  );
  T.bell({ x: 142, z: 132, ry: -0.8 });
  T.campfire({ x: 116, z: 126 });
  T.warp({ a: { x: 150, z: 150, ry: -2 }, b: { x: -158, z: -52, ry: 0.8 }, look: 'pot', glow: 0xffa24e });
  T.butterflies({ x: 110, z: 134, colors: [0xffa24e, 0xffd06a] });

  grove(b);
  crystals(b, [
    [152, 144, 6, 'rose'],
    [96, 170, 4.6, 'violet'],
    [138, 118, 3, 'rose'],
  ]);
  columns(
    b,
    [
      [84, 134, 5, 1.1, 8],
      [160, 122, 6, 1.2, 9],
      [78, 160, 5, 1.1],
    ],
    { color: 0x5f4c84, top: 0xa88cb0 },
  );
  lamps(b, [
    [88, 124],
    [106, 134],
    [122, 118],
  ]);
  flags(b, [[92, 122, 0xffa24e, 6]]);
  b.chest({ x: 154, z: 134, ry: -1.6 });
  b.enemy({ x: 136, z: 122, range: 4, axis: 'x' });
  b.coinLine([44, 116], [98, 130], 12);
  b.coinRing(118, null, 144, 9, 12);
}

/** 낙엽 더미 */
const leafPile = () =>
  LP.merge(
    [0xd8582c, 0xf08a3c, 0xb83c3c, 0xffb84c].map((c, i) =>
      LP.place(LP.cone(0.95 - i * 0.18, 0.5, 7, c, { jitter: 0.14 }), { y: i * 0.26, x: Math.sin(i * 2) * 0.12, z: Math.cos(i * 2) * 0.12, ry: i }),
    ),
  );

/** 크기가 제각각인 불꽃나무 무리 */
function grove(b) {
  // 그네와 등불, 나무집에서 바다와 화산이 트여 보이는 자리
  const VIEW = [
    [110, 162, 8],
    [140, 160, 8],
    [112, 154, 7],
    [126, 156, 7],
    [132, 140, 7],
    [107, 140, 7],
    [122, 131, 7],
    [138, 146, 7],
    [146, 152, 7],
    [106, 152, 7],
  ];
  const clear = [
    [TREE.x, TREE.z, 15],
    [104, 148, 9],
    [134, 152, 9],
    [128, 118, 12],
    [92, 150, 11],
    [150, 150, 6],
    [147, 139, 5],
    [118, 164, 5],
    [116, 126, 5],
    [142, 132, 4],
    [100, 131, 6],
  ];
  const ok = (x, z, y) =>
    y > 1.5 &&
    roadDist(x, z) > 3.4 &&
    !VIEW.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r) &&
    clear.every(([cx, cz, r]) => Math.hypot(x - cx, z - cz) > r) &&
    LP.noise2(x * 0.07, z * 0.07, 5) > -0.35;
  const pts = b.randomPoints([76, 104, 170, 178], 40, { seed: 17, minDist: 6, ok });
  trees(
    b,
    pts.map((p, i) => [p.x, p.z, 4 + p.r * p.r * 8, i % 5 === 0 ? 2 : i % 2]),
  );
}
