// 고래 바다: 산호 모래섬과 옥색 물. 물을 얼려 걷거나 통통배를 타고, 잠든 고래 등에서 물줄기를 탄다.
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { SleepingWhale } from './whales.js';
import { buildBeach } from './beach.js';
import { LAGOON } from './map.js';
import { lathe, blob, tube, flatStar } from './shapes.js';

const { merge, place, cyl, cone, ico, box, torus } = LP;
const NAP = { x: 101, z: -55 };

/** 나뭇가지 산호 */
const coral = (c, seed, h = 3) => {
  const R = LP.rng(seed);
  const parts = [];
  const grow = (x, y, z, a, l, r, n) => {
    const [dx, dz] = [Math.cos(a) * l * 0.45, Math.sin(a) * l * 0.45];
    parts.push(
      tube(
        [
          [x, y, z],
          [x + dx * 0.3, y + l * 0.5, z + dz * 0.3],
          [x + dx, y + l, z + dz],
        ],
        r,
        c,
        { n: 4, sides: 5 },
      ),
      ico(r * 1.35, 1, 0xfff0e0).translate(x + dx, y + l, z + dz),
    );
    if (n)
      for (let i = 0; i < 3; i++)
        grow(x + dx * 0.55, y + l * 0.6, z + dz * 0.55, a + (i - 1) * 1.9 + R.range(-0.4, 0.4), l * 0.66, r * 0.72, n - 1);
  };
  for (let i = 0; i < 3; i++) grow(0, 0, 0, i * 2.1 + seed, h * 0.62, h * 0.085, 1);
  return merge(parts);
};
/** 큰 소라 집 */
const conch = () =>
  merge([
    ...Array.from({ length: 7 }, (_, i) =>
      place(torus(2.3 * 0.76 ** i, 1.15 * 0.76 ** i, 8, 16, i % 2 ? 0xffd9c0 : 0xff9f94).rotateX(Math.PI / 2), {
        y: 1.1 + (1 - 0.76 ** i) * 6.6,
        x: Math.sin(i * 0.5) * 0.25,
      }),
    ),
    cone(0.4, 1.6, 8, 0xffe9d8).translate(0.1, 7.2, 0),
    place(merge([torus(1.0, 0.26, 6, 14, 0xffcf5e), cyl(0.95, 0.95, 0.2, 12, 0x6a4a9a).rotateX(Math.PI / 2)]), {
      y: 1.1,
      z: 3.35,
      rx: -0.1,
    }),
  ]);
/** 조개 무대 */
const clam = () => {
  const half = (up) =>
    LP.paint(
      new THREE.CylinderGeometry(0.4, 4.2, 0.5, 11, 1, false, -1.35, 2.7)
        .rotateX(up ? -Math.PI / 2 + 0.2 : 0)
        .translate(0, up ? 4 : 0.25, up ? -2.6 : -2.2),
      up ? 0xff9fb0 : 0xffc9c4,
      { top: 0xfff0ea },
    );
  return merge([half(false), half(true), blob(0.85, 0, 1.3, 0, 0xfff8f0, { detail: 2, rough: 0 })]);
};
const parasol = (c) =>
  merge([
    cyl(0.08, 0.1, 3.4, 6, 0xfff6ea),
    ...Array.from({ length: 8 }, (_, i) =>
      LP.paint(
        new THREE.ConeGeometry(2.1, 0.9, 1, 1, true, (i / 8) * 6.283, 6.283 / 8).translate(0, 3.5, 0),
        i % 2 ? 0xffffff : c,
      ),
    ),
    ico(0.16, 0, 0xffcf5e).translate(0, 4.0, 0),
    place(box(1.1, 0.14, 2.4, c), { x: 1.7, y: 0.3 }),
    place(box(1.1, 0.12, 0.9, c), { x: 1.7, y: 0.55, z: -1.1, rx: 0.7 }),
  ]);

export function buildWhaleSea(b) {
  b.toy.kit.boot();
  b.toy.kit.add(new SleepingWhale(b.toy.kit, { ...NAP, y: -0.7, ry: Math.PI / 2 }));
  // 물줄기 꼭대기의 별과 고래 등 위의 코인
  b.star(NAP.x + 2.2, 11.8, NAP.z);
  for (const x of [-3.4, -0.8, 5]) b.coin(NAP.x + x, x > 4 ? 5.6 : 5.4 + Math.min(0, x + 0.8) * 0.3, NAP.z);
  b.prop(conch(), { x: 154, z: -26, ry: -2.2 }, { far: true });
  b.prop(clam(), { x: 121, z: -96, ry: 0 });
  const [red, gold, plum] = [coral(0xff7f7a, 3, 4), coral(0xffb45c, 5, 3), coral(0xb884e0, 8, 3.4)];
  [
    [red, 81, -84, 1.2],
    [gold, 84, -87.5, 1],
    [plum, 77.5, -81, 0.9],
    [plum, 151, -92, 1.3],
    [red, 155, -88, 1],
    [gold, 147.5, -95.5, 1.1],
    [gold, 110, -10, 1],
    [red, 106.5, -8.5, 0.9],
    [plum, 165, -30, 1],
    [red, 88.5, -13, 0.8],
  ].forEach(([g, x, z, s], i) => b.prop(g, { x, z, s, ry: i * 1.3 }, { collide: false }));
  const p1 = LP.palm({ h: 6.4, leaf: 0x2fb49a, leafTop: 0xa0f0c0, trunk: 0xc98d6c, seed: 3 });
  const p2 = LP.palm({ h: 4.8, leaf: 0x3fc4a0, leafTop: 0xd0f8b0, trunk: 0xc98d6c, seed: 7 });
  [
    [p1, 71.5, -41],
    [p2, 72.5, -36.5],
    [p1, 74.5, -33.5],
    [p2, 135, -14],
    [p1, 139, -12],
    [p1, 166, -76],
    [p2, 163, -79],
    [p2, 168.5, -72],
    [p1, 98, -93],
    [p2, 94.5, -95],
    [p1, 131, -99],
    [p2, 150, -36],
    [p1, 97, -11],
  ].forEach(([g, x, z], i) => b.prop(g, { x, z, ry: i * 2.1, s: 0.9 + (i % 3) * 0.12 }, { collide: false }));
  [
    [0xff8a80, 152, -50, 0.4],
    [0x5fb8e8, 156.5, -57, 0.9],
    [0xffc35c, 151, -65, 0.2],
    [0xb884e0, 86, -28.5, 2],
  ].forEach(([c, x, z, ry]) => b.prop(parasol(c), { x, z, ry }, { collide: false }));
  const shell = merge([
    flatStar(0.55, 0xff9f8a).rotateX(-1.4),
    place(
      lathe(
        [
          [0.3, 0],
          [0.22, 0.2],
          [0, 0.5],
        ],
        7,
        0xffe6da,
      ),
      { x: 1, z: 0.4, rz: 1.2 },
    ),
    place(flatStar(0.36, 0xffd98a).rotateX(-1.5), { x: -0.7, z: 0.9 }),
  ]);
  b.scatter(
    shell,
    [
      [90, -20],
      [84, -52],
      [89, -76],
      [112, -88],
      [140, -84],
      [147, -58],
      [148, -42],
      [138, -25],
      [114, -16],
      [100, -90],
      [86, -40],
      [158, -68],
    ].map(([x, z], i) => ({ x, z, dy: 0.1, ry: i * 2, s: 0.9 + (i % 3) * 0.35 })),
    { far: 100 },
  );
  // 물가 놀이
  buildBeach(b);
  b.toy.many(
    'crate',
    [
      [146.5, -72],
      [148.2, -73.4],
      [146, -75],
      [92.5, -17],
    ],
    { look: 'sandcastle' },
  );
  b.toy.many(
    'critter',
    [
      [86, -58],
      [150, -84],
      [156, -46],
      [108, -86],
    ],
    { kind: 'crab', range: 7 },
  );
  b.toy.fish({ x: 130, z: -40, y: LAGOON.water, r: 4, water: false });
  b.toy.fish({ x: 112, z: -70, y: LAGOON.water, r: 4, water: false });
  b.toy.ball({ x: 161, z: -55, look: 'beach', r: 0.8 });
  b.toy.goalNet({ x: 163, z: -66, ry: 0 });
  b.toy.bubbleMaker({ x: 145, z: -30, h: 10 });
  b.toy.baby({ x: 157.5, z: -21.5, color: 0xffa88a, hat: 4 });
  b.npc({
    x: 113.4,
    z: -13.4,
    ry: 2.6,
    name: '물개 선장',
    color: 'sky',
    outfit: { hat: 'pirate' },
    lines: ['얼음 슬라임이 되면 물 위를 걸을 수 있어!', '바위 앞 분수를 얼려서 밟고 올라가 봐.', '아기 슬라임이 동쪽 모래밭 끝까지 놀러 갔어!'],
  });
  b.sign({ x: 82.4, z: -65.5, ry: 1.0, text: '하늘 고래 타는 곳! 소원의 나무 뒤를 돌아 유리 정원까지.' });
  b.checkpoint({ x: 87.4, z: -22, name: '고래 바다' });
  b.heart(127.5, undefined, -61.5);
  b.chest({ x: 152, z: -97, ry: 0.4, coins: 12 });
  b.enemy({ x: 138, z: -18, range: 4, axis: 'x', color: 0xff8f7a });
  b.enemy({ x: 84, z: -73, range: 3, axis: 'z', color: 0xff8f7a });
  b.coinLine([84, -44], [82.5, -64], 5);
  b.coinLine([134, -16], [150, -24], 4);
  b.coinLine([159, -40], [160, -62], 5);
  b.coinArc([91, 1.6, -34], [120, 1.6, -34], 7, 0.4);
}
