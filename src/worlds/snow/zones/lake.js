// 꽁꽁 호수와 스쿠터 눈밭: 스케이트, 펭귄 컬링, 얼음 낚시, 퍽 골대, 꼬마 기차, 눈썰매 스쿠터 경주
import * as LP from '../../../gfx/lowpoly.js';
import * as L from '../layout.js';
import { C } from '../models/base.js';
import { cabin, igloo, lampPost, pole, snowman } from '../models/village.js';
import { iceLamp, shardCluster } from '../models/ice.js';
import { stump } from '../models/trees.js';
import { slalomFlag } from '../models/deco.js';
import { deco, put } from '../place.js';
import { PenguinNpc, lanternLine, skater, waddler } from '../life.js';
import { Footprints, Skating } from '../play/skating.js';
import { Curling } from '../play/curling.js';
import { IceFishing } from '../play/fishing.js';

const { x: X, z: Z, y: Y, r: RAD } = L.LAKE;
const puck = () =>
  LP.merge([
    LP.cyl(1, 1, 0.9, 14, 0x3c4488).translate(0, -0.45, 0),
    LP.cyl(0.8, 0.8, 0.94, 14, 0xff8f6a).translate(0, -0.47, 0),
  ]);

function ice(b) {
  const T = b.toy;
  new Skating(b);
  new Footprints(b);
  T.kit.boot();
  T.kit.add(new Curling(T.kit, T.kit.at({ x: X + 6, z: Z + 26, ry: 0.35, quest: 'play' })));
  for (const [x, z, ry, first] of [
    [X - 20, Z - 16, 0.5, 0],
    [X - 10, Z - 24, -0.4, 1],
    [X - 25, Z - 5, 1.4, 2],
  ]) {
    T.kit.add(new IceFishing(T.kit, T.kit.at({ x, z, ry, first })));
  }
  T.ball({ x: X - 14, z: Z + 14, geo: puck(), r: 0.75, bounce: 0.4, roll: 0.16, leash: 60 });
  T.goalNet({ x: X - 27, z: Z + 17, ry: 1.9, keeper: true, w: 6 });
  const mates = [
    [6, 0.5, 0, C.orange],
    [6, 0.5, Math.PI, 0x5fb8c8],
    [9.5, -0.36, 1, C.red],
    [9.5, -0.36, 1.5, C.violet],
  ];
  for (const [r, speed, phase, scarf] of mates) skater(b, { x: X + 20, z: Z - 12, y: Y + 0.02, r, speed, phase, s: 0.95, look: { scarf } }); // prettier-ignore
  // 얼음 한가운데 커다란 눈꽃 등대
  put(b, shardCluster(13, 8, 5, 0x5fa9ea, 0xf2fdff), { x: X + 20, z: Z - 12, dy: -0.6 }, { collide: true, far: true });
  b.coinRing(X + 20, null, Z - 12, 13, 14);
  b.coinRing(X - 2, null, Z - 2, 9, 12);
}
function shore(b) {
  const T = b.toy;
  // 물가를 두르는 높은 등과 랜턴 줄
  const posts = [];
  for (let i = 0; i < 9; i++) {
    const a = 2.0 + i * 0.36;
    const x = X + Math.cos(a) * (RAD + 3.4);
    const z = Z + Math.sin(a) * (RAD + 3.4);
    if (L.roadDist(x, z) < 4) continue;
    put(b, pole(8.4), { x, z });
    posts.push([x, b.heightAt(x, z) + 8.2, z]);
  }
  for (let i = 1; i < posts.length; i++) {
    const [p, q] = [posts[i - 1], posts[i]];
    if (Math.hypot(p[0] - q[0], p[2] - q[2]) < 22) lanternLine(b, p, q);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.2;
    const [x, z] = [X + Math.cos(a) * (RAD + 1.6), Z + Math.sin(a) * (RAD + 1.6)];
    if (L.roadDist(x, z) > 5 && i % 3) put(b, iceLamp(2.2), { x, z });
  }
  put(b, cabin({ door: C.red, seed: 61, w: 7 }), { x: 60, z: 91, ry: 1.7, s: 1.3, dy: -0.2 });
  put(b, igloo(3.2, 4), { x: 146, z: 112, ry: -2, s: 1.1, dy: -0.1 });
  put(b, snowman({ hat: 'top', scarf: 0x5fb8c8, seed: 63 }), { x: 64, z: 74, ry: 1.2, s: 1.3 });
  for (const [x, z, i] of [
    [70, 74, 1],
    [71.6, 72.6, 2],
    [69, 71.6, 3],
  ])
    deco(b, stump(i), { x, z, s: 1.3 }, { collide: true });
  T.many(
    'crate',
    [
      [62, 85],
      [63.4, 84.6],
      [148, 104],
      [146.8, 103],
    ],
    { look: 'barrel' },
  );
  T.many(
    'bush',
    [
      [58, 78],
      [66, 124],
      [112, 136],
      [150, 84],
    ],
    { color: 0x5c86b8, top: 0xf4f8ff, berry: 0xff6a5a },
  );
  T.many(
    'critter',
    [
      [132, 54],
      [88, 134],
    ],
    { kind: 'penguin' },
  );
  T.baby({ x: 149.6, z: 114.6, color: 0xc7b3ff, hat: 3 });
  b.ride.rail({
    id: 'train',
    label: '눈꽃 꼬마 기차',
    car: 'train',
    mode: 'loop',
    run: true,
    speed: 9,
    path: L.TRAIN,
    quest: 'ride',
  });
  waddler(b, { x: 72, z: 70, ry: -0.4 });
  new PenguinNpc(b, {
    x: 70,
    z: 86,
    ry: -1.2,
    s: 1.2,
    name: '컬링 대장',
    look: { scarf: 0x5fb8c8 },
    lines: [
      '얼음 위에선 한쪽으로 쭉 달려 봐. 점점 빨라져!',
      '저기 과녁 보이지? 돌을 콩 밀어서 가운데로!',
      '낚시는 찌가 쏙 들어갈 때 점프야.',
    ],
  });
  b.checkpoint({ x: 62, z: 79, r: 8, name: '꽁꽁 호수' });
  b.heart(X + 34, null, Z + 27);
  b.coinLine([26, 73], [58, 79], 8);
}
/** 스쿠터 눈밭: 고리 길을 따라 부스트와 점프대 */
function scooters(b) {
  const T = b.toy;
  const { x, z } = L.SCOOTER;
  const at = (a, r = 27) => [x + Math.cos(a) * r, z + Math.sin(a) * r];
  for (const [i, a] of [
    [1, Math.PI],
    [2, Math.PI - 0.25],
  ]) {
    const [vx, vz] = at(a, 20);
    b.ride.vehicle({ id: 'scooter' + i, kind: 'snowmobile', x: vx, z: vz, ry: Math.PI, zone: { x, z, r: 41 } });
  }
  // 시계 반대 방향(위에서 볼 때)으로 돈다: 진행 방향 = (−sin a, cos a)
  const dir = (a) => Math.atan2(Math.sin(a), -Math.cos(a));
  for (const a of [2.2, 5.3]) {
    const [px, pz] = at(a);
    b.ride.boostPad({ x: px, z: pz, ry: dir(a), color: 0x7fd4ff });
  }
  const [rx, rz] = at(4.55);
  b.ride.ramp({ x: rx, z: rz, ry: dir(4.55), colors: [0x7fc4f2, 0xffffff] });
  const rings = [2.75, 2.2, 1.6, 1, 0.4, -0.2, -0.8, -1.4, -2, -2.6].map((a) => at(a));
  T.ringRace({ x: x - 34.5, z: z + 6, ry: 1.57, title: '스쿠터 고리 경주', how: '스쿠터를 타고 고리를 통과해!', rings, r: 3.4, time: 42, quest: 'play' }); // prettier-ignore
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    for (const r of [21, 33]) {
      if (r === 21 && Math.abs(a - Math.PI) < 0.5) continue;
      if (r === 33 && Math.abs(a - 2.95) < 0.4) continue;
      const [fx, fz] = at(a, r);
      if (i % 2) deco(b, slalomFlag(i % 4 === 1 ? C.orange : C.violet), { x: fx, z: fz, ry: a }, { cast: false });
    }
  }
  put(b, snowman({ hat: 'bucket', scarf: C.orange, seed: 66 }), { x, z, ry: -1.4, s: 2.6 });
  T.bowling({ x: x + 6, z: z + 13, ry: 0.5, title: '눈사람 볼링', pinGeo: LP.place(snowman({ hat: 'cone', scarf: C.red, seed: 9 }).std, { s: 0.36 }), ball: 'snow', lane: 0xcfe9ff, quest: 'play' }); // prettier-ignore
  T.many(
    'crate',
    [
      [x - 6, z - 12],
      [x - 4.6, z - 12.4],
      [x - 5.4, z - 10.8],
      [x + 9, z - 6],
    ],
    { look: 'snowpile' },
  );
  T.many(
    'bush',
    [
      [x + 38, z + 14],
      [x + 36, z - 14],
      [x - 30, z - 24],
    ],
    { color: 0x5c86b8, top: 0xf4f8ff, berry: 0xff9fc0 },
  );
  put(b, lampPost(1), { x: 66, z: 20 });
  T.many(
    'critter',
    [
      [x + 2, z - 8],
      [x + 34, z + 22],
    ],
    { kind: 'bunny', color: 0xffffff },
  );
  b.sign({ x: 67, z: 24, ry: -0.7, text: '눈썰매 스쿠터! 파란 화살표를 밟으면 쌩!' });
  b.enemy({ x: 44, z: 36, range: 4, color: 0x7a86d8 });
  b.chest({ x: x + 34, z: z - 26, ry: -0.7, coins: 10 });
  b.coinRing(x, null, z, 27, 22);
  b.checkpoint({ x: 63, z: 17, r: 7, name: '스쿠터 눈밭' });
}
export function lake(b) {
  ice(b);
  shore(b);
  scooters(b);
}
