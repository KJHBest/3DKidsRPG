// 펭귄 항구: 알록달록 이글루 마을, 얼음 해적선, 펭귄 눈싸움, 배 미끄럼 길
import * as LP from '../../../gfx/lowpoly.js';
import * as L from '../layout.js';
import { C, PI } from '../models/base.js';
import { igloo, lampPost, pole, sled } from '../models/village.js';
import { berg, shardCluster } from '../models/ice.js';
import { deco, put } from '../place.js';
import { PenguinNpc, bellySlider, lanternLine, sleepySeal, waddler } from '../life.js';
import { SnowFight } from '../play/snowfight.js';

/** 이글루 위에 씌우는 줄무늬 천막 모자. 색으로 집을 구별한다 */
function awning(c) {
  const out = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * PI * 2;
    out.push(LP.place(LP.box(1.15, 0.12, 1.9, i % 2 ? 0xfdf6ee : c), { x: Math.cos(a) * 1.05, z: Math.sin(a) * 1.05, y: 3.35, ry: -a + PI / 2, rx: 0.42 })); // prettier-ignore
  }
  out.push(LP.ico(0.4, 1, c).translate(0, 3.9, 0), LP.cyl(0.05, 0.05, 1.4, 4, C.woodLo).translate(0, 4, 0));
  out.push(LP.extrude([[0, 0], [1.1, 0.3], [0, 0.62]], 0.06, c).translate(0.04, 4.8, 0)); // prettier-ignore
  return LP.merge(out);
}
const FISH_STALL = () =>
  LP.merge([
    LP.bevelBox(3.2, 0.9, 1.3, 0.1, 0x7f9fe8),
    LP.bevelBox(3.4, 0.14, 1.5, 0.04, 0xf4f8ff).translate(0, 0.9, 0),
    ...[-1.5, 1.5].map((x) => LP.cyl(0.07, 0.07, 2.7, 5, C.woodLo).translate(x, 0, -0.5)),
    ...[0, 1, 2, 3, 4].map((i) => LP.place(LP.box(0.72, 0.1, 1.9, i % 2 ? 0xfdf6ee : 0xf58a45), { x: -1.44 + i * 0.72, y: 2.7, z: 0.1, rx: 0.22 })), // prettier-ignore
    ...[-1, -0.3, 0.4, 1.1].map((x, i) => LP.place(LP.ico(0.24, 1, [0xff9a5a, 0x9fd8ff, 0xffb3c8, 0xffd76a][i]), { x, y: 1.14, z: 0.1, sx: 0.6, sz: 1.5, sy: 0.7 })), // prettier-ignore
  ]);
function village(b) {
  const homes = [
    [130, -92, 1.25, 0xf58a45],
    [142, -76, 1.1, 0xf5c04a],
    [144, -56, 1.35, 0x5fb8c8],
    [126, -40, 1.1, 0xe05a6a],
    [107, -37, 1.2, 0x8f7fdc],
    [90, -90, 1, 0x6cc48a],
  ];
  for (const [x, z, s, c] of homes) {
    const ry = Math.atan2(L.HARBOR.x - x, L.HARBOR.z - z);
    put(b, igloo(3.2, Math.round(x)), { x, z, ry, s, dy: -0.1 });
    deco(b, awning(c), { x, z, ry, s, dy: -0.1 });
  }
  const posts = [
    [86, -50],
    [98, -43],
    [118, -45],
    [133, -52],
    [135, -72],
    [122, -88],
  ].map(([x, z]) => {
    put(b, pole(7.8), { x, z });
    return [x, b.heightAt(x, z) + 7.6, z];
  });
  for (let i = 1; i < posts.length; i++) lanternLine(b, posts[i - 1], posts[i]);
  deco(b, FISH_STALL(), { x: 100, z: -52, ry: 0.5 }, { collide: true });
  put(b, sled(), { x: 122, z: -48, ry: 2.4 });
  put(b, lampPost(1), { x: 88, z: -62 });
}
export function harbor(b) {
  const T = b.toy;
  village(b);
  b.ride.pirateShip({
    id: 'viking',
    label: '얼음 해적선',
    x: 123,
    z: -68,
    ry: -PI / 2 - 0.35,
    colors: { hull: 0x7fb8f0, trim: 0xf4faff, frame: 0x8f7fdc, accent: 0xffd34d },
    launch: false,
    quest: 'ride',
  });
  T.kit.boot();
  T.kit.add(new SnowFight(T.kit, T.kit.at({ x: 98, z: -65, ry: 0.25, quest: 'play' })));
  const looks = [
    [102, -48, { scarf: C.red }, 0.9], [104, -49.4, { scarf: null, coat: 0x7a86c8 }, 0.6], [134, -62, { scarf: 0x5fb8c8 }, 1],
    [116, -90, { scarf: C.orange }, 0.95], [118, -89, { scarf: C.violet }, 0.7], [84, -46, { scarf: 0xf5c04a }, 0.9],
  ]; // prettier-ignore
  for (const [x, z, look, s] of looks) waddler(b, { x, z, ry: x * 0.7, look, s });
  bellySlider(b, [138, -46], [112, -52], 0.17, { scarf: C.red });
  bellySlider(b, [94, -94], [112, -84], 0.2, { scarf: C.violet });
  sleepySeal(b, { x: 78, z: -96, ry: 2.4, s: 1.3 });
  // 부두에 매인 빙산과 물고기
  for (const [x, z, r] of [[84, -99, 3], [104, -101.5, 3.6], [126, -100, 3]]) deco(b, berg(r, 2, x, 0), { x, z, y: 0.5 }, { collide: true }); // prettier-ignore
  for (const [x, z, h, s] of [[70, -84, 6, 3], [150, -90, 8, 4], [150, -40, 9, 5]]) put(b, shardCluster(h, 6, s), { x, z, dy: -0.6 }); // prettier-ignore
  T.fish({ x: 66, z: -78, y: 0, r: 3, n: 3, water: false });
  T.trampoline({ x: 110, z: -46, color: 0xf58a45, trim: 0xffffff });
  T.spinner({ x: 92, z: -80, r: 2.4 });
  T.many(
    'crate',
    [
      [96, -51],
      [104.6, -53.4],
      [105.8, -52.8],
      [138, -66],
      [128, -86],
    ],
    { look: 'barrel' },
  );
  T.crate({ x: 105.2, z: -53, dy: 1.08, look: 'barrel' });
  T.many(
    'critter',
    [
      [114, -56],
      [132, -80],
      [94, -46],
    ],
    { kind: 'penguin' },
  );
  T.many(
    'bush',
    [
      [82, -72],
      [148, -66],
      [117, -43],
      [98, -95],
    ],
    { color: 0x6f86c8, top: 0xf4f8ff, berry: 0xffd34d },
  );
  T.many(
    'pinwheel',
    [
      [82, -52],
      [84, -60],
    ],
    { colors: [0xf58a45, 0xffffff, 0x5fb8c8, 0xffd34d] },
  );
  T.iceBlock({ x: 136, z: -87, inside: 'chest' });
  b.elementCoin('fire', 88, null, -76);
  new PenguinNpc(b, {
    x: 91,
    z: -58,
    ry: -1.2,
    s: 1.15,
    name: '항구 꼬마',
    look: { scarf: 0xf5c04a, coat: 0x5868b4 },
    lines: ['눈싸움 할래? 콩 버튼으로 던지는 거야!', '우리 해적선은 진짜 얼음이라 안 녹아. 아마도!'],
  });
  b.checkpoint({ x: 87, z: -68, r: 8, name: '펭귄 항구' });
  b.heart(120, null, -54);
  b.chest({ x: 143, z: -84, ry: -1, coins: 10 });
  b.enemy({ x: 76, z: -50, range: 3.4, color: 0x5fa0e0 });
  b.coinRing(98, null, -72, 6.5, 10);
  b.coinRing(136, null, -70, 4, 8);
}
