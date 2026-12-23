// 구역 5 개구리 연못: 합창단, 임금님 혀 미끄럼틀, 기억력 놀이, 버섯 굴
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { limb } from './shape.js';
import { lilyPad, lotus } from './blooms.js';
import { frogGeo, Choir } from './choir.js';
import { LilyGuide, Pad } from './lily.js';
import { fern } from './plants.js';
import { LEAF, SOFT, V, keep, post } from './kit.js';
import { spray } from './stage.js';

export const KING = { x: -142, z: -26, ry: 1.25 };

/** 혀를 길게 내민 개구리 임금님. 혀가 미끄럼틀이다 */
function king(b) {
  const { x, z, ry } = KING;
  const y = b.heightAt(x, z);
  const S = 6.4;
  b.prop(frogGeo(0x5fc84f, 0xd4f77a, true), { x, y: y - 0.4, z, ry, s: S }, { collide: false, far: true });
  const mouth = LP.place(LP.ico(1, 1, 0x9a3f5a), { sx: 3.3, sy: 0.9, sz: 0.8 });
  b.prop(mouth, { x: x + Math.sin(ry) * 5.4, y: y + 6.4, z: z + Math.cos(ry) * 5.4, ry }, SOFT);
  post(b, x, y, z, 5.6, 10);
  const f = (d, s) => [x + Math.sin(ry) * d + Math.cos(ry) * s, z + Math.cos(ry) * d - Math.sin(ry) * s];
  // 혀는 입 밖 3m 에서 시작해 길을 넘고, 연못 가운데로 구불구불 내려가 풍덩 빠진다
  const [sx, sz] = f(9.8, 0);
  const path = [
    [sx, y + 6.7, sz],
    [sx + 6.5, y + 6.2, sz - 0.4],
    [-117.5, y + 5.4, -27.4],
    [-109, y + 4.6, -27],
    [-102.6, y + 3.4, -22],
    [-103.4, y + 1.6, -14.6],
    [-109.4, y - 0.6, -11.2],
    [-113.4, y - 2.1, -10.6],
  ];
  const slide = b.ride.slide({
    id: 'tongue',
    label: '임금님 혀 미끄럼틀',
    style: 'plain',
    color: 0xff7f9c,
    trim: 0xffc0cc,
    lift: f(12, 9),
    coins: 16,
    quest: 'ride',
    vMin: 6,
    vMax: 12,
    path,
    end: [-114, 0.4, -4],
    // 방울을 타고 오르는 동안 임금님 얼굴을 마주 본다
    onBoard: (game) => {
      const [cx, cz] = f(23, 7);
      const [lx, lz] = f(4, 0);
      game.camera.cinematic({ pos: V(cx, y + 9.5, cz), look: V(lx, y + 7.4, lz), time: 1.9 });
    },
    onFinish: (game) => spray(game, V(-113.4, 0.6, -10.6)),
  });
  return slide;
}

export function buildFrogs(b) {
  keep([KING.x, KING.z, 11], [-128, -16, 9], [-84, 26, 9], [-122, -32, 7], [-88, 8, 5]);
  b.zone({ id: 'frogs', name: '개구리 연못', x: -114, z: 0, r: 44, icon: 'music', color: 0x8fe35c });
  b.checkpoint({ x: -84, z: 17, r: 9, yaw: 1.4, name: '개구리 연못' });
  king(b);
  // 연못 가운데 지휘대와 노래하는 다섯 마리
  const at = [
    [-122, 8, 0.3],
    [-104, 6, 0.3],
    [-101, -9, 0.3],
    [-113, -17, 0.3],
    [-127, -7, 0.3],
  ];
  const big = lilyPad({ r: 2.7, seed: 7, flower: null });
  const stones = at.map(([x, z]) => new Pad(b, { x, z, r: 2.7, geo: big, glow: true }));
  stones.push(new Pad(b, { x: -114, z: -4, r: 3.4, geo: lilyPad({ r: 3.4, seed: 8, flower: null }), glow: true }));
  // 혀에서 풍덩 빠진 뒤 올라서는 자리
  b.level.physics.addStatic(new THREE.CylinderGeometry(3.2, 2.8, 0.4, 12).translate(-114, -0.1, -4));
  const choir = new Choir(b, { x: -114, z: -4, frogs: at, onAll: (g) => b.level.signal('choirworks', g) });
  b.entity(choir);
  b.toy.firework({ x: -92, z: 27, id: 'choirworks', h: 15 });
  b.toy.firework({ x: -130, z: 28, id: 'choirworks', h: 15 });
  const hop = [
    [-97.6, 6.4],
    [-101, 11.8],
    [-110.5, 9.2],
    [-116, 6],
    [-109, 1.8],
    [-107, -3.4],
    [-106.6, -14.4],
    [-119, -12.6],
    [-123.2, -11.4, 1.35],
    [-125.4, 5.6, 1.35],
    [-120.6, -2],
    [-133, -11.4],
    [-126.4, 2.6],
  ];
  const small = lilyPad({ r: 1.75, seed: 9, flower: null });
  const tiny = lilyPad({ r: 1.35, seed: 10, flower: null });
  for (const [x, z, r = 1.75] of hop) {
    stones.push(new Pad(b, { x, z, r, geo: r < 1.7 ? tiny : small, glow: true }));
    b.coin(x, 1.5, z);
  }
  new LilyGuide(b, choir, stones);

  b.npc({
    x: -90.5,
    z: 16,
    ry: 1.6,
    name: '지휘자 폴짝이',
    color: 'green',
    lines: ['개구리들이 졸고 있어. 톡 건드려서 깨워 줄래?', '다섯 마리가 다 깨면 멋진 노래가 될 거야!'],
  });
  b.toy.memory({ x: -80, z: 26, ry: Math.PI, quest: 'play', colors: [0x7fd84f, 0xff9a4d, 0x4fb8e8, 0xf07ab8] });
  b.toy.warp({ a: { x: -122, z: 34, ry: Math.PI }, b: { x: 62, z: 108, ry: 1.4 }, look: 'mushroom', color: 0xe0568f });
  b.toy.many(
    'critter',
    [
      [-98, 26],
      [-136, 14],
      [-112, -30],
    ],
    { kind: 'frog' },
  );
  b.toy.many(
    'bush',
    [
      [-146, 4],
      [-92, -28],
      [-150, -8],
      [-128, 40],
    ],
    { color: 0x3f9f5a, top: 0xb0ec7a },
  );
  b.toy.baby({ x: -151, z: -9 });
  b.toy.bell({ x: -104, z: 31, ry: Math.PI, n: 2 });
  b.toy.many(
    'crate',
    [
      [-124, -36],
      [-125.6, -35.2],
      [-123, -37.4],
    ],
    { look: 'barrel' },
  );
  b.enemy({ x: -100, z: -31, range: 4, axis: 'x', color: 0x5f8f3a });
  b.coinLine([-140, null, 14], [-144, null, -8], 6);
  b.coinLine([-104, null, -33], [-72, null, -29], 8);
  b.chest({ x: -150, z: -22, ry: 1.2, coins: 10 });

  const curl = LP.merge([
    limb(
      [
        [0, -0.4, 0],
        [0.4, 3, 0],
        [0, 6, 0],
        [1.4, 8, 0],
        [3, 7.2, 0],
        [2.6, 5.8, 0],
        [1.8, 6.4, 0],
      ],
      0.42,
      0.14,
      0x4bb862,
      { sides: 6, seg: 18, top: 0xc6f58a },
    ),
    LP.ico(0.45, 0, 0xffd24d).translate(1.8, 6.4, 0),
  ]);
  for (const [x, z, s] of [
    [-96, 30, 1],
    [-137, 22, 1.2],
    [-88, -14, 1.1],
    [-106, -36, 0.9],
    [-152, 14, 1.1],
  ])
    b.prop(curl, { x, z, ry: x, s }, SOFT);
  const f = fern({ seed: 6, n: 8, len: 2.4, color: 0x2fae6a, top: 0xc6f58a });
  for (const [x, z] of [
    [-95, 19.6],
    [-136, 9],
    [-90, -8],
    [-118, -27],
    [-104, 21.6],
    [-139, 1],
  ])
    b.prop(f, { x, z, ry: z }, LEAF);
  for (const [x, z] of [
    [-110, 14],
    [-129, 1],
    [-98, -2],
    [-120, -18],
  ])
    b.prop(lotus(1.1, 0xffb0d8), { x, y: 0.1, z }, SOFT);
}
