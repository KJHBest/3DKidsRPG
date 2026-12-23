// 사탕 비행장: 막대사탕 숲과 도넛 문. 구름 자동차나 빗자루를 타고 온 하늘을 난다.
import * as LP from '../../gfx/lowpoly.js';
import { lollipop, donut, flatStar, spinning, blob } from './shapes.js';

const { merge, place, cyl, cone, bevelBox } = LP;

/** 관제탑: 층층 케이크 위의 체리 */
function cakeTower(b) {
  const drip = (r, y, c) =>
    merge([
      cyl(r * 1.03, r * 1.03, 0.55, 16, c).translate(0, y, 0),
      ...Array.from({ length: 9 }, (_, i) =>
        blob(0.42, Math.cos(i * 0.7) * r, y - 0.12 - (i % 3) * 0.16, Math.sin(i * 0.7) * r, c, { sy: 1.35, seed: i }),
      ),
    ]);
  const g = merge([
    cyl(5.2, 5.4, 0.35, 18, 0xffffff),
    cyl(4.4, 4.5, 3.4, 16, 0xffd9a0).translate(0, 0.35, 0),
    drip(4.4, 3.5, 0xff8fa4),
    cyl(3.1, 3.2, 2.8, 14, 0xfff4e4).translate(0, 4.0, 0),
    drip(3.1, 6.5, 0xffc35c),
    cyl(1.9, 2.0, 2.4, 12, 0xffb9a8).translate(0, 7.0, 0),
    drip(1.9, 9.2, 0xfffaf4),
    blob(1.05, 0, 10.6, 0, 0xf0506a, { detail: 2, rough: 0.02 }),
    place(cyl(0.05, 0.07, 1.4, 4, 0x5f9f5c), { y: 11.4, rz: -0.25 }),
    ...Array.from({ length: 6 }, (_, i) =>
      place(
        merge([
          cyl(0.13, 0.13, 1.3, 6, [0x8fd4ff, 0xffe27a, 0xa8ecc0][i % 3]),
          cone(0.13, 0.45, 5, 0xffa040).translate(0, 1.35, 0),
        ]),
        { x: Math.cos(i * 1.047) * 3.75, y: 4.1, z: Math.sin(i * 1.047) * 3.75 },
      ),
    ),
    place(merge([bevelBox(1.6, 2.2, 0.3, 0.12, 0xb8604e), cyl(0.1, 0.1, 0.1, 6, 0xffe27a).translate(0.5, 1.1, 0.2)]), { z: 4.5 }),
  ]);
  b.prop(g, { x: 80, z: -157, ry: 0.8 }, { far: true });
}
/** 하늘에 떠 있는 도넛 문: 날아서 쏙 */
function skyDonuts(b) {
  const list = [
    [70, 26, -122, 0.9, 0xff8fa4],
    [128, 24, -108, -0.6, 0xffc35c],
    [122, 30, -160, 2.0, 0x8fd8b8],
    [64, 34, -168, 0.2, 0xb48cff],
    [150, 34, -136, 1.4, 0xffa070],
  ];
  for (const [x, y, z, ry, c] of list) {
    spinning(b, donut({ R: 4.2, t: 1.35, icing: c, seed: x }), { x, y, z, ry, cull: 260 }, 0.25, 'z');
    b.coin(x, y, z);
  }
}

export function buildCandy(b) {
  cakeTower(b);
  skyDonuts(b);
  const pops = [
    lollipop({ h: 5.4, r: 1.7, c1: 0xff7f94 }),
    lollipop({ h: 4, r: 1.3, c1: 0xffb84e, twist: -2.6 }),
    lollipop({ h: 6.6, r: 2.0, c1: 0x6fc8b0 }),
    lollipop({ h: 3, r: 1.0, c1: 0x9f8cf0 }),
  ];
  const at = [
    [72, -139, 2, 1],
    [70.5, -143, 0, 1],
    [73, -147, 3, 1.1],
    [75, -134.5, 1, 1],
    [115, -153, 0, 1],
    [118, -149, 1, 1],
    [112, -157.5, 2, 1.05],
    [108, -161, 3, 1.2],
    [90, -118, 1, 0.9],
    [86.5, -119.5, 2, 0.9],
    [83, -122, 0, 0.8],
  ];
  at.forEach(([x, z, k, s], i) => b.prop(pops[k], { x, z, s, ry: [1.4, -0.6, 0.5][i % 3] + i * 0.2 }));
  // 길 입구의 도넛 문과 지팡이 사탕
  const y = b.heightAt(100, -126);
  b.prop(donut({ R: 4.6, t: 1.5, icing: 0xff8fa4, seed: 5 }), { x: 101, y: y + 3.6, z: -127, ry: -0.2 }, { far: true });
  const cane = merge(
    Array.from({ length: 12 }, (_, i) => {
      const t = i / 11;
      const [px, py] =
        t < 0.62
          ? [0, (t / 0.62) * 3.4]
          : [0.8 - Math.cos(((t - 0.62) / 0.38) * Math.PI) * 0.8, 3.4 + Math.sin(((t - 0.62) / 0.38) * Math.PI) * 0.8];
      return LP.ico(0.27, 1, i % 2 ? 0xffffff : 0xff6f84).translate(px, py, 0);
    }),
  );
  b.scatter(
    cane,
    [
      [108, -129, 0],
      [92.5, -131, 3.1],
      [109.5, -138, 0],
      [80, -138, 3],
      [83, -154.5, 2.4],
      [107, -156, 0.6],
    ].map(([x, z, ry]) => ({ x, z, ry })),
    { cast: true, far: 92 },
  );
  const gum = merge([
    blob(0.7, 0, 0.5, 0, 0xff8fa4, { sy: 0.85 }),
    blob(0.55, 1.2, 0.4, 0.3, 0xffd05c, { sy: 0.85 }),
    blob(0.5, 0.5, 0.35, 1.1, 0x8fd8ff, { sy: 0.85 }),
  ]);
  b.scatter(
    gum,
    [
      [76, -130],
      [112, -145],
      [100, -163],
      [87, -126],
      [118, -140],
      [72, -151],
    ].map(([x, z], i) => ({ x, z, ry: i, s: 0.9 + (i % 3) * 0.2 })),
    { cast: true, far: 92 },
  );
  // 활주로 등과 과녁
  b.prop(
    merge([
      cyl(2.8, 3.0, 0.14, 20, 0xffc4d0),
      cyl(2.1, 2.1, 0.18, 20, 0xff8fa4),
      cyl(1.3, 1.3, 0.22, 20, 0xf6d9a8),
      place(flatStar(0.9, 0xffd05c).rotateX(-Math.PI / 2), { y: 0.3 }),
    ]),
    { x: 95, z: -161 },
  );
  b.toy.ringRace({
    x: 95,
    z: -136,
    ry: Math.PI,
    title: '구름 고리 경주',
    how: '구름차나 빗자루를 타고 고리를 통과해!',
    time: 75,
    r: 4.2,
    quest: 'play',
    coins: 20,
    rings: [
      [92, 15, -128],
      [84, 20, -112],
      [92, 25, -94],
      [112, 27, -84],
      [132, 25, -96],
      [140, 22, -118],
      [130, 20, -140],
      [114, 17, -154],
      [98, 14, -158],
    ],
  });
  b.toy.many(
    'crate',
    [
      [111.5, -134],
      [113, -136],
      [84, -160.5],
    ],
    { look: 'candy' },
  );
  b.toy.windmillFan({ x: 74.5, z: -154, up: true, len: 12, color: 0xff8fa4 });
  b.toy.trampoline({ x: 112, z: -150, skin: 0xff8fa4, trim: 0xffffff, color: 0xffd05c });
  b.npc({
    x: 91.5,
    z: -133.5,
    ry: 0.6,
    name: '조종사 붕붕',
    color: 'orange',
    outfit: { hat: 'explorer' },
    lines: ['구름차에 타고 점프를 꾹 누르면 날아올라!', '고리 경주에도 도전해 봐. 온 하늘이 다 놀이터야!'],
  });
  b.checkpoint({ x: 98.5, z: -122.5, name: '사탕 비행장' });
  b.chest({ x: 80, z: -149.5, ry: 0.8, coins: 10 });
  b.heart(115, undefined, -143);
  b.coinRing(95, null, -145, 11.5, 12);
}
