// 도깨비 대장간 마을(허브): 가운데 거대 모루, 도가니 찻잔, 대포, 아기들의 집
import * as LP from '../../../gfx/lowpoly.js';
import { put, lamps, flags, columns } from '../place.js';
import { puffing } from '../fx.js';
import { kilnHouse, furnace, barrel, pipe } from '../models/village.js';
import { tripHammers } from '../life.js';

/** [x, z, 문 방향, 크기, 벽색, 지붕색] */
const HOUSES = [
  [-37, 97, 1.9, 1.35, 0xd99a86, 0x9c5550],
  [-17, 118, 2.7, 1.2, 0xe8b89a, 0x35869c],
  [18, 119, -2.8, 1.3, 0xd9a0b0, 0x6a4a9c],
  [39, 101, -1.9, 1.25, 0xe8c09a, 0x9c5550],
  [-39, 70, 1.3, 1.15, 0xc9a0c4, 0x35869c],
  [42, 74, -1.4, 1.2, 0xe0a890, 0x6a4a9c],
];

export function village(b, T, P) {
  b.zone({ id: 'village', name: '도깨비 대장간 마을', x: 0, z: 84, r: 44, icon: 'flag' });
  b.checkpoint({ x: 0, z: 106, r: 7, yaw: 0 });
  buildings(b);

  const strike = tripHammers(b);
  P.forge({ x: 0, z: 84, quest: 'forge', onPound: strike });
  b.npc({
    x: -9,
    z: 91,
    ry: 0.9,
    name: '땅땅 도깨비',
    color: 'orange',
    lines: ['모루 위에서 쾅쾅 뛰어 봐! 쇳덩이가 별이 돼!', '섬에는 놀 데가 아주 많아. 어디부터 갈래?'],
  });
  b.npc({
    x: 12,
    z: 74,
    ry: -0.6,
    name: '풀무',
    color: 'pink',
    lines: ['수레 열차는 광산 앞에서 타!', '화산 문은 화로 두 개에 불을 붙이면 열려.'],
  });
  b.sign({ x: -8, z: 102, ry: 0.3, text: '왼쪽은 온천, 오른쪽은 수정 광산, 앞쪽은 용암 호수야!' });
  b.sign({ x: 5.5, z: 58, ry: 0, text: '용암은 불이나 얼음 슬라임만 건널 수 있어. 용암 방울을 밟아도 돼!' });

  // 탈 것
  b.ride.teacups({
    id: 'crucible',
    label: '도가니 찻잔',
    x: 25,
    z: 61,
    ry: 0.3,
    r: 5.4,
    n: 5,
    colors: [0xf0763e, 0xe8b04e, 0x35c4c4, 0xb77af0, 0xff8fb0],
    floor: 0x7a64a8,
    trim: 0xe8b04e,
    quest: 'ride',
  });
  b.ride.cannon({ id: 'toNest', label: '용 둥지 대포', x: -30, z: 60, to: [-116, -30], apex: 34, size: 12, coins: 5 });
  b.ride.cannon({ id: 'toGeyser', label: '간헐천 대포', x: 34, z: 88, to: [112, -34], apex: 40, size: 12, coins: 5 });

  // 두드리고 부수기
  T.xylophone({
    x: -17,
    z: 100,
    ry: 0.75,
    song: 'arp',
    colors: [0xff8a66, 0xe8b04e, 0x8fdc8a, 0x35c4c4, 0x6a8cf0, 0xb77af0, 0xff8fb0, 0xffd76a],
  });
  T.many(
    'drum',
    [
      { x: 15, z: 96, s: 1.2 },
      { x: 18, z: 93, s: 0.95 },
      { x: 18.6, z: 97, s: 0.8 },
    ],
    { color: 0xc05a4a },
  );
  T.bell({ x: -19, z: 73, ry: 0.8 });
  T.trampoline({ x: 16, z: 106, color: 0xff8a66, trim: 0xe8b04e });
  T.many(
    'crate',
    [
      [-31, 90],
      [-32.6, 89.2],
      [-31.2, 88],
    ],
    { look: 'barrel' },
  );
  T.crate({ x: -31.6, z: 89.1, y: b.heightAt(-31.6, 89.1) + 1.08, look: 'barrel' });
  T.many(
    'crate',
    [
      [37, 104],
      [38.6, 105],
      [36, 106],
    ],
    { look: 'crate' },
  );
  T.many('pot', [
    [-10, 117],
    [-8.6, 118],
    [10, 118],
    [11.4, 116.8],
  ]);
  T.nest({ x: -4, z: 116, need: 5, coins: 20 });
  T.photoSpot({ x: 14, z: 50, ry: 0, color: 0xff8a66 });
  T.many(
    'lantern',
    [
      [-21, 91],
      [-21, 77],
      [21, 91],
      [21, 77],
      [-9, 63],
      [9, 63],
    ],
    {
      group: 'town',
      any: true,
      link: 'townfire',
      glow: 0xffb050,
    },
  );
  T.many(
    'firework',
    [
      [-24, 91],
      [24, 91],
    ],
    { id: 'townfire' },
  );
  T.many('pinwheel', [
    [-6, 110],
    [6, 110],
    [-26, 78],
    [26, 90],
  ]);

  lamps(b, [
    [-6, 98],
    [6, 98],
    [-6, 68],
    [6, 68],
    [-16, 79.5],
    [16, 79.5],
  ]);
  flags(b, [
    [-5, 121, 0xf0763e, 6],
    [5, 121, 0x35c4c4, 6],
    [-24, 68, 0xb77af0, 5.5],
    [30, 78, 0xe8b04e, 5.5],
  ]);
  columns(b, [
    [-46, 108, 6, 1.2, 9],
    [50, 112, 5, 1.1],
    [-48, 60, 5, 1.1, 8],
    [52, 62, 6, 1.2, 9],
  ]);
  b.coinRing(0, 5.4, 84, 9, 12);
  b.coinLine([0, 122], [0, 110], 5);
  b.coinLine([-26, 83], [-88, 64], 13);
  b.coinLine([26, 83], [90, 60], 13);
}

function buildings(b) {
  HOUSES.forEach(([x, z, ry, s, wall, roof], i) => {
    put(b, kilnHouse({ wall, roof, seed: i + 1, door: 0x5a4a8a }), { x, z, ry, s });
    const y = b.heightAt(x, z) ?? 5;
    const cx = x + (Math.cos(ry) * 1.17 - Math.sin(ry) * 0.9) * s;
    const cz = z - (Math.sin(ry) * 1.17 + Math.cos(ry) * 0.9) * s;
    puffing(b, cx, y + 6.4 * s, cz, { n: 5, h: 8, size: 0.7 });
  });
  const stove = { x: -14, z: 53, ry: 0.35, s: 1.5 };
  put(b, furnace(), stove);
  puffing(b, stove.x, 5 + 11.6, stove.z, { n: 7, h: 14, size: 1.3, lean: 5 });
  const y = b.heightAt(-26, 50) ?? 5;
  b.add(
    pipe(
      [
        [-19, y + 1.8, 53],
        [-27, y + 1.8, 52],
        [-27, y + 4.4, 52],
        [-34, y + 4.4, 54],
        [-34, y, 54],
      ],
      0.34,
    ),
  );
  const cask = barrel();
  for (const [x, z] of [
    [-22, 121],
    [-23.4, 120],
    [24, 122],
    [43, 96],
    [44.2, 97],
  ])
    b.prop(cask, { x, z }, {});
  // 광장 가장자리의 낮은 돌담
  const stone = LP.bevelBox(2.3, 0.9, 0.9, 0.14, 0xb892b0, { top: 0xf0d2c4 });
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const deg = (i * 10) % 360;
    const open = [0, 90, 180, 270, 46, 134].some((d) => Math.abs(((deg - d + 540) % 360) - 180) < 17);
    if (!open) b.prop(stone, { x: Math.cos(a) * 24.4, z: 84 + Math.sin(a) * 24.4, ry: Math.PI / 2 - a }, {});
  }
}
