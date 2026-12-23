// 버섯 숲: 노래하는 버섯, 버섯 찻잔, 덤불 숨바꼭질, 튀는 버섯, 불의 벽과 새싹 벼랑
import * as LP from '../../../gfx/lowpoly.js';
import * as Plants from '../model/plants.js';
import { orbitCam } from '../play/ridecam.js';
import { steep } from '../cliffs.js';
import * as FX from '../fx.js';
import { PAL } from '../model/shape.js';
import { isFree, offPath, put, reserve } from '../tools.js';

const RAINBOW = [0xff8f8a, 0xffb36b, 0xffdf74, 0x9fe08a, 0x7fd8d0, 0x8fbcf5, 0xc0a4f5, 0xff9fcf];

export function buildForest(b) {
  const T = b.toy;
  b.zone({ id: 'forest', name: '버섯 숲', x: 0, z: -86, r: 44, icon: 'leaf', color: 0x8ff0d0 });
  singing(b);
  const cups = b.ride.teacups({
    id: 'teacups',
    label: '버섯 찻잔',
    x: -26,
    z: -97,
    ry: 0.35,
    colors: [0xff8f8a, 0xffdf74, 0x9fe08a, 0x8fbcf5, 0xc0a4f5],
    quest: 'ride',
    cam: { focus: null, dist: 9, pitch: 0.34, rate: 4 },
  });
  orbitCam(b, cups, 0.5);
  reserve(-26, -97, 10);
  T.hideSeek({ x: 32, z: -89.4, r: 6.5, quest: 'play', title: '덤불 숨바꼭질', bush: 0x4fae66, friend: 0xffdf74 });
  reserve(32, -96, 9);
  giants(b);
  mushroomStairs(b);
  T.many(
    'critter',
    [
      [14, -70],
      [-14, -76],
      [48, -94],
    ],
    { kind: 'squirrel' },
  );
  T.campfire({ x: -13, z: -68 });
  reserve(-13, -68, 3);
  T.many(
    'bush',
    [
      [18, -92],
      [20, -93.4],
      [-8, -100],
      [-44, -100],
      [46, -74],
    ],
    { color: 0x4fae66, top: 0xa8e37c },
  );
  T.many(
    'crate',
    [
      [13, -98],
      [14.2, -98.6],
      [13, -99.6],
    ],
    { look: 'barrel' },
  );
  T.butterflies({ x: 10, z: -96, colors: [0x8ff0d0, 0xffffff] });
  b.checkpoint({ x: 7.4, z: -70, name: '버섯 숲', yaw: 0 });
  b.npc({
    x: -9.6,
    z: -71.6,
    ry: 0.4,
    name: '도톨이',
    color: 'mint',
    outfit: { hat: 'flower' },
    lines: [
      '버섯 숲에 온 걸 환영해! 버섯을 콩 치면 노래를 해.',
      '왼쪽은 옛 돌 유적, 오른쪽은 반딧불 골짜기야.',
      '북쪽 벼랑은 분홍 버섯을 밟고 슈웅!',
    ],
  });
  b.sign({ x: 9, z: -103.4, ry: -0.3, text: '분홍 버섯을 밟으면 슈웅! 벼랑 위까지 뛰어올라.' });
  b.enemy({ x: -40, z: -84, range: 3, axis: 'z', color: 0x7c9be0 });
  b.heart(44, null, -106);
  b.coinRing(2, null, -80, 5, 10);
  b.coinLine([-14, -80], [-36, -80], 4);
  b.coinLine([14, -81], [40, -83], 5);
  upper(b);
  glen(b);
  FX.sunShafts(b, [
    [-16, 7, -74, 2.6, 19],
    [16, 7, -90, 2.2, 18],
    [-8, 7, -104, 2, 17],
    [44, 7, -80, 2.4, 18],
    [8, 12, -128, 2, 16],
  ]);
}

/** 톡 치면 도레미로 노래하는 버섯들. 밟으면 통통 튄다 */
function singing(b) {
  for (let i = 0; i < 8; i++) {
    const a = Math.PI * (0.62 + i * 0.196);
    const x = 2 + Math.cos(a) * 12.6;
    const z = -80 + Math.sin(a) * 12.6 * -1;
    if ((Math.abs(x - 3) < 7 && z > -80) || !offPath(x, z, 3)) continue;
    const s = 1 + ((i * 5) % 4) * 0.28;
    b.toy.poke({
      x,
      z,
      s,
      geo: LP.mushroom({ h: 1.7, r: 1.35, cap: RAINBOW[i], seed: i + 1 }),
      react: 'squash',
      sfx: 'note',
      n: i,
      bounce: 15,
      collide: true,
      r: 1.1,
      h: 2.2,
      colors: [RAINBOW[i], 0xffffff],
      coins: 1,
    });
    reserve(x, z, 2);
  }
}

/** 하늘을 가리는 거목과 집채만 한 버섯. 잎은 높이 떠서 카메라를 막지 않는다 */
function giants(b) {
  const elders = [
    [-40, -70, 1.9, 19, 1],
    [22, -68, 1.7, 18, 2],
    [-52, -104, 1.8, 18, 3],
    [54, -72, 1.8, 19, 4],
    [52, -106, 1.7, 18, 5],
    [-14, -121, 1.6, 17, 6],
    [38, -122, 1.7, 18, 7],
  ];
  for (const [x, z, r, h, s] of elders) {
    const y = b.heightAt(x, z) - 0.4;
    b.add(
      LP.place(
        Plants.elderTree({ r, h, seed: s, leaf: s % 2 ? 0x4fae76 : 0x5ab968, top: s % 3 ? 0xb4e97c : 0xd6f489 }),
        { x, y, z, ry: s * 1.3 },
      ),
      { collider: LP.cyl(r * 0.8, r * 1.1, h, 8, 0).translate(x, y, z) },
    );
    reserve(x, z, r + 2);
  }
  const caps = [
    [-20, -110, 9, 5.4, PAL.coral, 0],
    [-46, -92, 7, 4, 0xffb765, 1],
    [62, -80, 8, 4.8, 0xc0a4f5, 2],
    [16, -62, 5.6, 3.2, 0xffa9b8, 3],
    [-28, -62, 6.4, 3.8, 0x8fbcf5, 4],
    [70, -112, 7.6, 4.4, 0x7fd8d0, 5],
  ];
  for (const [x, z, h, r, cap, s] of caps) {
    const y = b.heightAt(x, z) - 0.2;
    b.add(LP.place(LP.mushroom({ h, r, cap, seed: s + 2 }), { x, y, z, ry: s }), {
      collider: LP.cyl(r * 0.24, r * 0.3, h, 8, 0).translate(x, y, z),
    });
    reserve(x, z, 2.6);
  }
  const kids = [
    [-17, -107, 0xff8f8a],
    [-43, -88.6, 0xffb765],
    [65.6, -81, 0xc0a4f5],
    [19, -60, 0xffa9b8],
    [-25, -60.6, 0x8fbcf5],
    [-22.6, -113, 0xffdf74],
  ];
  kids.forEach(([x, z, cap], i) =>
    put(
      b,
      LP.mushroom({ h: 1.6 + (i % 3) * 0.5, r: 1 + (i % 2) * 0.4, cap, seed: i }),
      { x, z, ry: i },
      { collide: false, keep: 1.4 },
    ),
  );
  const ferns = b.randomPoints([-66, -140, 70, -58], 120, {
    seed: 61,
    minDist: 2,
    scale: [1, 1.9],
    ok: (x, z) => LP.noise2(x * 0.08, z * 0.08, 5) > 0.05 && clear(x, z) && steep(b, x, z) < 0.5,
  });
  b.scatter(
    Plants.fern(1),
    ferns.filter((p) => p.r < 0.6),
    { mat: 'foliage', sway: 0.12 },
  );
  glowPatch(b, [
    [-15, -90, 0x8ff0d0, 1.6],
    [22, -76, 0xffb0c4, 1.5],
    [-34, -76, 0xffd58a, 1.6],
    [48, -88, 0x8ff0d0, 1.7],
    [10, -108, 0xffb0c4, 1.4],
    [-48, -112, 0x8ff0d0, 1.8],
    [30, -126, 0xffd58a, 1.5],
  ]);
}
const clear = (x, z) => offPath(x, z, 3.4) && isFree(x, z, 0.5);

export function glowPatch(b, list) {
  for (const [x, z, c, s] of list) {
    const g = Plants.glowShrooms(c, (s * 10 + x) | 0);
    const at = { x, y: b.heightAt(x, z) - 0.05, z, s: s * 1.3 };
    b.add(LP.place(g.stem, at), { collide: false });
    b.add(LP.place(g.cap, at), { mat: 'softglow' });
    reserve(x, z, s);
  }
}

/** 버섯 계단 꼭대기에 아기 슬라임 */
function mushroomStairs(b) {
  const steps = [
    [44, -112.6, 1.5, 1.9, 0xffb765],
    [48, -115.6, 3, 1.9, 0xff8f8a],
    [52.4, -114.4, 4.6, 1.8, 0xffdf74],
    [55.6, -118, 6.2, 2.2, 0xc0a4f5],
  ];
  steps.forEach(([x, z, h, r, c], i) => put(b, Plants.shelfMushroom(r, h, c, i + 1), { x, z, y: 6 }, { keep: r }));
  b.toy.baby({ x: 55.6, y: 12.3, z: -118, hat: 4 });
  b.coin(48, 10, -115.6);
  b.coin(52.4, 11.6, -114.4);
}

/** 숲 윗길: 튀는 버섯으로 올라 물 코인을 얻는다 */
function upper(b) {
  b.bounce({ x: 0, z: -106.4, r: 1.8, power: 22 });
  b.bounce({ x: 6.4, z: -107, r: 1.5, power: 22, color: 0xffb45e });
  reserve(3, -107, 5);
  b.coinArc([0, 9.6, -107], [0, 13.6, -118], 6, 2.6);
  b.checkpoint({ x: 5, z: -124, name: '숲 윗길', yaw: -0.6 });
  b.elementCoin('water', 15, null, -131);
  b.enemy({ x: -4, z: -131, range: 3, color: 0x9a77d6 });
  const T = b.toy;
  T.many(
    'bush',
    [
      [-26, -120],
      [-28.4, -121],
      [40, -136],
    ],
    { color: 0x4fae66, top: 0xa8e37c },
  );
  T.flowerBed({ x: 36, z: -123.4, flower: 'bell' });
  reserve(36, -123.4, 3.4);
  T.many(
    'lantern',
    [
      [17, -137],
      [31, -138],
    ],
    { any: true },
  );
  T.critter({ x: -18, z: -121, kind: 'frog' });
  b.chest({ x: -40, z: -121, ry: 0.6, coins: 12 });
  b.fireWall({ x: 24, z: -148, w: 14, h: 5.4, blockW: 26, blockH: 70 });
  for (const [x, z, ry] of [
    [19.2, -144.8, 0.5],
    [28.9, -144.4, -0.7],
    [19, -142.2, 0.8],
  ]) {
    b.prop(
      LP.merge([
        LP.cyl(0.35, 0.55, 1.7, 7, 0x6a5560, { jitter: 0.15 }),
        LP.place(LP.cone(0.3, 0.9, 5, 0x7a6470), { y: 1.5, rz: 0.4 }),
      ]),
      { x, z, ry, dy: -0.1 },
      { collide: false },
    );
  }
  b.npc({
    x: 20,
    z: -134.6,
    ry: 0.4,
    name: '촉촉이',
    color: 'sky',
    outfit: { hat: 'sprout' },
    lines: ['앗 뜨거! 숲길에 불이 붙어 버렸어.', '파란 물 코인을 먹고 물을 뿌려 줘!'],
  });
  b.coinLine([22, -138], [24, -144], 3);
  b.coinLine([-44, -127.4], [-12, -128.6], 6);
}

/** 새싹 골: 물을 주면 새싹이 자라 벼랑 위로 데려다준다. 떨어져도 낮은 새싹부터 다시 */
function glen(b) {
  b.checkpoint({ x: 28.6, z: -156.4, name: '새싹 골', yaw: 0 });
  b.sprout({ x: 13.6, z: -160, height: 2.7 });
  b.sprout({ x: 18.2, z: -162.4, height: 5 });
  b.sprout({ x: 23.4, z: -164.6, height: 7.2, r: 1.9 });
  const y = b.heightAt(23.4, -163);
  for (let i = 0; i < 4; i++) b.coin(23.4, y + 1.6 + i * 1.7, -164.6);
  reserve(19, -161, 8);
  // 새싹 뒤 벼랑: 담쟁이와 선반 버섯
  for (const [x, w, h, seed] of [
    [9.4, 3.6, 3, 1],
    [15.6, 4, 4.4, 2],
    [20, 3.4, 3.4, 3],
    [27.6, 4.4, 5, 4],
    [32.6, 3.4, 3.2, 5],
  ]) {
    b.add(LP.place(Plants.ivy(w, h, seed, seed % 2 ? 0xffc3cd : 0xfff3e2), { x, y: 17.7, z: -165.9, s: 1.25 }), {
      mat: 'foliage',
      sway: 0.05,
      collide: false,
      cast: false,
    });
  }
  b.sign({ x: 30, z: -161, ry: -0.3, text: '목마른 새싹에 올라서 물을 주면 쑥 올라가!' });
  b.chest({ x: 46, z: -163, ry: -1.4, coins: 10 });
  b.coinLine([34, -158.6], [48, -158.4], 5);
  b.toy.many(
    'pot',
    [
      [2, -160.6],
      [0.6, -160],
    ],
    { color: 0x9fd58a },
  );
  b.coinLine([8, -158.6], [-4, -158.4], 4);
}
