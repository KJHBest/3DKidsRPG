// 달나라: 몸이 가벼워지는 곳. 달 바위 탑을 붕붕 뛰어오르고, 토끼와 떡을 찧고, 탐사차로 점프한다.
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { moonPlay } from './moonplay.js';
import { MochiMill, rabbit } from './mochi.js';
import { lathe, flatStar, spinning, starGeo, tube } from './shapes.js';

const { merge, place, cyl, cone, ico, torus, bevelBox, roughen, paint } = LP;
/** 떠 있는 달 바위 탑: [x, 윗면 높이, z, 반지름] */
const TOWER = [
  [139, 20, 86, 2.6],
  [145, 24, 90, 2.4],
  [143, 28.2, 97, 2.4],
  [135.5, 32.4, 98, 2.4],
  [130.5, 36.6, 92, 2.4],
  [135, 41, 86, 3],
];

/** 떠 있는 달 바위: 밝은 윗면, 둥근 아랫면, 밑에 달린 수정 */
export function moonRock(r, seed) {
  const top = merge([
    cyl(r * 0.96, r * 1.02, 0.5, 11, 0xfff6d6, { seed }).translate(0, -0.5, 0),
    place(flatStar(r * 0.55, 0xffd76e, 0.05).rotateX(-Math.PI / 2), { y: 0.03, ry: seed }),
  ]);
  const low = paint(
    roughen(new THREE.SphereGeometry(r * 1.02, 11, 5, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), r * 0.09, seed).translate(
      0,
      -0.5,
      0,
    ),
    0xb0a4dc,
    { top: 0xe6dcf2, jitter: 0.07 },
  );
  const gems = [0, 1, 2].map((i) =>
    place(cone(r * 0.2, r * (1 - i * 0.2), 5, [0x9fe6ff, 0xc9b0ff, 0xffb8d0][(i + seed) % 3], { top: 0xffffff }), {
      x: Math.cos(i * 2.1) * r * 0.42,
      z: Math.sin(i * 2.1) * r * 0.42,
      y: -0.7 - r * 0.75,
      rz: Math.PI,
    }),
  );
  return merge([top, low, ...gems]);
}
/** 달빛 꽃: 줄기 끝에 빛나는 초승달 봉오리 */
const moonFlower = () => {
  const stem = merge([
    tube(
      [
        [0, 0, 0],
        [0.1, 0.9, 0],
        [0.35, 1.7, 0],
        [0.8, 2.0, 0],
      ],
      0.07,
      0x8f86cc,
      { n: 7, sides: 5 },
    ),
    ...[0, 1, 2].map((i) =>
      place(ico(0.42, 0, 0xa79ee0), { x: Math.cos(i * 2.1) * 0.4, y: 0.16, z: Math.sin(i * 2.1) * 0.4, sy: 0.3 }),
    ),
  ]);
  const lamp = merge([
    place(ico(0.42, 1, 0xf2d478), { x: 0.85, y: 1.72 }),
    place(cone(0.3, 0.34, 6, 0xe8b04e), { x: 0.85, y: 1.98 }),
  ]);
  return [stem, lamp];
};
/** 달빛 꽃 무리를 심는다 */
function moonFlowers(b, spots) {
  const [stem, lamp] = moonFlower();
  const pts = spots.flatMap(([x, z], k) =>
    [0, 1, 2, 3, 4].map((i) => ({
      x: x + Math.cos(i * 2.4 + k) * (0.5 + i * 0.42),
      z: z + Math.sin(i * 2.4 + k) * (0.5 + i * 0.42),
      ry: i * 1.9 + k,
      s: 0.75 + ((i * 3 + k) % 4) * 0.22,
    })),
  );
  b.scatter(stem, pts, { cast: true, far: 92 });
  b.scatter(lamp, pts, { mat: 'softglow', far: 112 });
}
function rockTower(b) {
  TOWER.forEach(([x, y, z, r], i) => {
    b.add(moonRock(r, i + 3).translate(x, y, z), { far: true, cast: false }); // 달 바닥에 뜻 모를 둥근 그림자를 남기지 않는다
    b.terrains.push({ at: (px, pz) => (Math.hypot(px - x, pz - z) < r - 0.2 ? y : null) });
    if (i < TOWER.length - 1) b.coin(x, y + 1, z);
  });
  const [x, y, z] = TOWER.at(-1);
  b.star(x, y + 1.6, z);
  // 탑 둘레를 도는 초승달
  const crescent = LP.extrude(
    Array.from({ length: 22 }, (_, i) => {
      const t = i / 21;
      return t < 0.5
        ? [Math.cos(0.6 + t * 2 * 5.08) * 5, Math.sin(0.6 + t * 2 * 5.08) * 5]
        : [1.5 + Math.cos(-0.72 - (t - 0.5) * 2 * 4.84) * 4.1, Math.sin(-0.72 - (t - 0.5) * 2 * 4.84) * 4.1];
    }),
    1.1,
    0xffe89a,
    { bevel: 0.3 },
  );
  const m = b.mesh(crescent, 'glow', false);
  m.position.set(137.5, 50, 91.5);
  b.object(m, (dt, t) => {
    m.rotation.y = Math.sin(t * 0.3) * 0.7 - 0.5;
    m.position.y = 50 + Math.sin(t * 0.7) * 0.6;
  });
}
/** 토끼 로켓: 달나라 표지 */
function rocket(b) {
  const at = { x: 95, z: 45 };
  const body = merge([
    lathe(
      [
        [1.7, 2],
        [2.4, 4],
        [2.6, 7],
        [2.1, 10.5],
        [1.0, 13.2],
        [0, 14.4],
      ],
      14,
      0xfff6ea,
    ),
    lathe(
      [
        [2.14, 10.5],
        [1.02, 13.25],
        [0, 14.5],
      ],
      14,
      0xff8f86,
    ),
    cyl(1.2, 1.75, 0.9, 12, 0x5a63b8).translate(0, 1.2, 0),
    torus(2.62, 0.2, 5, 18, 0xffcf5e)
      .rotateX(Math.PI / 2)
      .translate(0, 6.6, 0),
    place(merge([torus(0.95, 0.2, 6, 16, 0xffcf5e), cyl(0.9, 0.9, 0.2, 14, 0x8fe0ff).rotateX(Math.PI / 2)]), {
      y: 8.4,
      z: 2.35,
      rx: -0.12,
    }),
    ...[0, 1, 2].map((i) =>
      place(
        LP.extrude(
          [
            [0, 0],
            [2.4, -2.6],
            [2.4, -4.4],
            [0, -2.6],
          ],
          0.36,
          0xff8f86,
          { bevel: 0.08 },
        ),
        { y: 5.2, ry: (i / 3) * Math.PI * 2 + 0.5 },
      ).translate(Math.cos((i / 3) * 6.283 + 0.5) * 1.9, 0, -Math.sin((i / 3) * 6.283 + 0.5) * 1.9),
    ),
    ...[-1, 1].map((s) => place(ico(0.5, 1, 0xfff6ea), { x: s * 0.6, y: 15.2, sy: 3.4, rz: -s * 0.16 })),
  ]);
  b.prop(body, { ...at, ry: 0.6 }, { far: true });
  b.prop(merge([cyl(3.6, 4.2, 0.5, 12, 0xb3a9dc), cyl(2.9, 3.2, 0.3, 12, 0xffcf5e).translate(0, 0.5, 0)]), at);
}
/** 달집: 구멍 뚫린 반구 */
const igloo = (c) =>
  merge([
    paint(new THREE.SphereGeometry(2.7, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0xfff3d0, { jitter: 0.05 }),
    ...[
      [0.7, 1.6, 0.5],
      [-1.2, 1.9, 0.38],
      [-0.2, 2.3, 0.3],
    ].map(([x, y, r]) =>
      place(ico(r, 1, 0xe2d2a6), { x, y: y * 0.98, z: Math.sqrt(Math.max(0, 7.1 - x * x - y * y)) - 0.05, sz: 0.35 }),
    ),
    place(merge([torus(0.95, 0.22, 6, 14, c), cyl(0.9, 0.9, 0.2, 12, 0x5a52a0).rotateX(Math.PI / 2)]), { y: 0.75, z: 2.55 }),
    place(cyl(0.05, 0.05, 1.2, 4, 0xffcf5e), { y: 2.6 }),
    place(flatStar(0.4, c), { y: 4 }),
  ]);

export function buildMoon(b) {
  rockTower(b);
  rocket(b);
  moonPlay(b);
  b.toy.kit.add(new MochiMill(b.toy.kit, b.toy.kit.at({ x: 114, z: 88, ry: Math.PI, quest: 'mochi', mark: { icon: 'sparkle', label: '달떡 절구' } })));
  const [h1, h2] = [igloo(0xff9f8a), igloo(0x7fb8ff)];
  [
    [h1, 97.5, 98, 0.9, 1],
    [h2, 91.5, 91.5, 1.3, 0.8],
    [h1, 153, 48, -1.2, 1.05],
    [h2, 158.5, 54, -1.5, 0.8],
  ].forEach(([g, x, z, ry, s]) => b.prop(g, { x, z, ry, s, dy: -0.1 }));
  const [c1, c2] = [
    LP.crystal({ h: 3.4, color: 0x9a8cf0, top: 0xe6deff, seed: 3 }),
    LP.crystal({ h: 2.4, color: 0x7fd0ff, top: 0xf0fcff, seed: 5 }),
  ];
  [
    [c1, 112, 41, 1.2],
    [c2, 109, 43.5, 1],
    [c1, 156, 88, 1.3],
    [c2, 158.5, 84, 1.1],
    [c2, 153, 92, 1],
    [c1, 145, 34, 0.9],
    [c1, 87, 75, 0.9],
    [c2, 85.5, 72, 0.8],
    [c1, 131, 104, 0.7],
  ].forEach(([g, x, z, s], i) => b.prop(g, { x, z, s, ry: i }, { mat: i % 2 ? 'ice' : 'std', collide: true }));
  moonFlowers(b, [
    [121, 53.5],
    [108.5, 64],
    [119, 68],
    [106.4, 84],
    [121.5, 92],
    [96, 60.5],
    [145, 80.5],
    [129.5, 80],
    [112, 48.5],
    [152.5, 60],
    [101, 71.5],
    [138, 66],
    [126, 33],
  ]);
  const stone = LP.rock(1.1, 0xe6dcf2, { seed: 4 });
  b.scatter(
    stone,
    [
      [107, 72],
      [118, 73],
      [103, 86],
      [126, 80],
      [147, 66],
      [139, 71],
      [100, 55],
      [130, 32],
      [121, 101],
      [88, 62],
      [150, 80],
      [112, 104],
    ].map(([x, z], i) => ({ x, z, ry: i, s: 0.5 + (i % 4) * 0.3 })),
    { cast: true, far: 92 },
  );
  // 깃발과 토끼들
  b.prop(
    merge([
      cyl(0.09, 0.12, 5, 6, 0xfff6ea),
      place(bevelBox(2.4, 1.5, 0.1, 0.04, 0xff8f86), { x: 1.25, y: 3.3 }),
      place(flatStar(0.45, 0xffe27a), { x: 1.25, y: 4.05, z: 0.06 }),
      place(flatStar(0.45, 0xffe27a), { x: 1.25, y: 4.05, z: -0.06 }),
    ]),
    { x: 107, z: 53.5, ry: 0.5 },
  );
  b.toy.many(
    'critter',
    [
      [128, 72],
      [150, 62],
      [104, 78],
    ],
    { kind: 'bunny', color: 0xffffff, range: 9 },
  );
  const look = rabbit(0x7fb8ff);
  b.toy.poke({ x: 101, z: 51, ry: 1.0, geo: look, react: 'hop', sfx: 'squeak', colors: [0xffffff, 0xffe27a] });
  b.toy.trampoline({ x: 104, z: 92.5, r: 1.8, skin: 0xb3a9dc, trim: 0xffcf5e, color: 0xfff3d0, power: 14, max: 19 });
  b.toy.ball({ x: 108, z: 68, look: 'gem', r: 0.75 });
  b.toy.many(
    'crate',
    [
      [156, 60],
      [157.4, 61],
      [155.4, 62.4],
    ],
    { look: 'crystal' },
  );
  b.toy.baby({ x: 157, z: 91.5, color: 0xc8b0ff, hat: 0 });
  b.npc({
    x: 106.5,
    z: 82.5,
    ry: 2.6,
    name: '달토끼 절미',
    color: 'milk',
    outfit: { hat: 'bunny' },
    lines: ['달에서는 몸이 깃털처럼 가벼워!', '노란 단추 위에서 폴짝폴짝 뛰어서 떡을 찧어 줘.', '동쪽 언덕 위에서 아기 목소리가 들렸어!'],
  });
  b.checkpoint({ x: 104, z: 65.6, name: '달나라' });
  b.heart(134, undefined, 37.4);
  b.chest({ x: 140, z: 40.4, ry: -1, coins: 12 });
  b.enemy({ x: 141, z: 74, range: 4, axis: 'x', color: 0x8f7fd8 });
  b.enemy({ x: 118, z: 34, range: 3, axis: 'x', color: 0x8f7fd8 });
  b.coinRing(104, null, 48, 4.4, 8);
  b.coinRing(150, null, 74, 5.2, 10);
  b.coinLine([117, 40], [122, 30], 4);
  b.coinLine([110, 101], [118, 101.5], 3);
  spinning(b, starGeo(0.5, 0.25, 0xffe27a), { x: 95, y: b.heightAt(95, 45) + 18, z: 45 }, 1.2, 'y', 'glow');
}
