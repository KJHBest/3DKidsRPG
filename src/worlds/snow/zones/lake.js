// 꽁꽁 호수와 스쿠터 눈밭: 스케이트, 펭귄 컬링, 얼음 낚시, 퍽 골대, 꼬마 기차, 눈썰매 스쿠터 경주
import * as LP from '../../../gfx/lowpoly.js';
import * as L from '../layout.js';
import { C } from '../models/base.js';
import { cabin, igloo, lampPost, pole, snowman } from '../models/village.js';
import { iceLamp, shardCluster } from '../models/ice.js';
import { stump } from '../models/trees.js';
import { penguin } from '../models/creatures.js';
import { slalomFlag } from '../models/deco.js';
import { deco, put } from '../place.js';
import { film, needRide } from '../../desert/play.js';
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
  const holes = [
    [X - 20, Z - 16, 0.5, 0],
    [X - 10, Z - 24, -0.4, 1],
    [X - 25, Z - 5, 1.4, 2],
  ];
  new Skating(b, holes);
  new Footprints(b);
  T.kit.boot();
  T.kit.add(new Curling(T.kit, T.kit.at({ x: X + 6, z: Z + 26, ry: 0.35, quest: 'play' })));
  for (const [x, z, ry, first] of holes) T.kit.add(new IceFishing(T.kit, T.kit.at({ x, z, ry, first })));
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
const RAIL = LP.curve(L.TRAIN.map((p) => [p[0], p[2]]), 6);
const rail = (x, z) => LP.distToPath(x, z, RAIL).d;
function shore(b) {
  const T = b.toy;
  // 물가를 두르는 높은 등과 랜턴 줄
  const posts = [];
  for (let i = 0; i < 9; i++) {
    const a = 2.0 + i * 0.36;
    const x = X + Math.cos(a) * (RAD + 3.4);
    const z = Z + Math.sin(a) * (RAD + 3.4);
    if (L.roadDist(x, z) < 4 || rail(x, z) < 4.6) continue;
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
    if (L.roadDist(x, z) > 5 && i % 3 && rail(x, z) > 3.4) put(b, iceLamp(2.2), { x, z });
  }
  put(b, cabin({ door: C.red, seed: 61, w: 7 }), { x: 60, z: 91, ry: 1.7, s: 1.3, dy: -0.2 });
  put(b, igloo(3.2, 4), { x: 149.5, z: 109, ry: -2, s: 1.1, dy: -0.1 });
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
  T.baby({ x: 149.6, z: 115.4, color: 0xc7b3ff, hat: 3 });
  const train = b.ride.rail({
    id: 'train',
    label: '눈꽃 꼬마 기차',
    car: 'train',
    mode: 'loop',
    run: true,
    speed: 12.5,
    path: trainPath(b),
    ground: false,
    quest: 'ride',
  });
  waddler(b, { x: 72, z: 70, ry: -0.4 });
  sights(b, train);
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
  b.heart(X + 24, null, Z + 27);
  b.coinLine([26, 73], [58, 79], 8);
}
/** 기찻길: 땅을 따라가다가 호수 동쪽에서는 얼음 다리 높이로 올라선다. 다섯 칸마다 L.TRAIN 의 점과 정류장이 온다 */
function trainPath(b) {
  const STEP = 5;
  const line = new b.THREE.CatmullRomCurve3(L.TRAIN.map(([x, , z]) => new b.THREE.Vector3(x, 0, z)), true); // prettier-ignore
  const n = L.TRAIN.length * STEP;
  const pts = Array.from({ length: n }, (_, i) => line.getPoint(i / n));
  const base = pts.map((p) => {
    let g = -9;
    for (const [dx, dz] of [[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]]) g = Math.max(g, b.heightAt(p.x + dx, p.z + dz)); // prettier-ignore
    return g + 0.4;
  });
  const deck = pts.map((p) => p.x > 134 && p.z > 72 && p.z < 113);
  let y = base.map((g, i) => (deck[i] ? 5.4 : g));
  for (let k = 0; k < 5; k++) y = y.map((v, i) => Math.max(base[i], (y[(i + n - 1) % n] + v * 2 + y[(i + 1) % n]) / 4)); // prettier-ignore
  return pts.map((p, i) => {
    const opt = i % STEP ? null : L.TRAIN[i / STEP][3];
    return opt ? [p.x, y[i], p.z, opt] : [p.x, y[i], p.z];
  });
}
/** 꼬마 기차가 지나는 볼거리 셋: 불 켜진 얼음 터널, 손 흔드는 펭귄 가족, 호수 위 얼음 다리 */
function sights(b, train) {
  const { track } = train;
  const F = { p: new b.THREE.Vector3(), t: new b.THREE.Vector3(), u: new b.THREE.Vector3(), x: new b.THREE.Vector3() };
  /** (x,z) 에서 가장 가까운 궤도 거리 */
  const near = (x, z) => {
    let [best, d] = [0, 1e9];
    for (let s = 0; s < track.len; s += 1) {
      const { p } = track.at(s, F);
      const q = Math.hypot(p.x - x, p.z - z);
      if (q < d) [best, d] = [s, q];
    }
    return best;
  };
  const put3 = (s) => {
    const { p, t } = track.at(s, F);
    return { x: p.x, y: p.y, z: p.z, ry: Math.atan2(t.x, t.z) };
  };
  // 얼음 터널: 두툼한 얼음 고리가 이어지고 사이사이에 등불
  const from = near(110, 50);
  for (let i = 0; i < 13; i++) {
    const at = put3(from + i * 2.4);
    at.y += 1.3;
    const big = i % 6 === 0;
    const hoop = LP.torus(big ? 4 : 3.7, big ? 0.8 : 0.5, 6, 14, i % 2 ? 0x64b2f0 : 0xa6e0ff, { jitter: 0.08 });
    deco(b, hoop.scale(1, 1.08, big ? 1.6 : 2.3), at);
    if (i % 2) for (const s of [-1, 1]) deco(b, LP.ico(0.34, 1, [0xffd98a, 0xff9fc8, 0x9fffe0][i % 3]).translate(s * 2.3, 2.1, 0), at, { mat: 'softglow' }); // prettier-ignore
  }
  film(train, (v, dt, game, ride) => {
    const k = ride.s - from;
    if (k > -7 && k < 34) Object.assign(v, { dist: 8.5, pitch: 0.1 });
  });
  // 호수 위 얼음 다리: 아치 기둥과 난간 등
  const [b0, b1] = [near(140, 111), near(140, 73)];
  const n = Math.round((b1 - b0) / 6);
  for (let i = 0; i < n; i++) {
    const at = put3(b0 + ((i + 0.5) * (b1 - b0)) / n);
    const h = at.y - 0.4 - L.LAKE.y;
    const arch = LP.merge([
      LP.cyl(0.95, 1.7, h, 7, 0x74bdf4, { top: 0xd6f2ff, jitter: 0.07 }),
      LP.bevelBox(3.4, 0.45, 6.5, 0.12, 0xa9dffc).translate(0, h - 0.4, 0),
      ...[-1, 1].map((s) => LP.bevelBox(0.26, 0.5, 6.5, 0.08, 0xffffff).translate(s * 1.65, h - 0.1, 0)),
    ]);
    at.y = L.LAKE.y;
    b.prop(arch, at, { collide: true });
    deco(b, LP.ico(0.28, 1, i % 2 ? 0xffd98a : 0xff9fc8).translate(i % 2 ? 1.65 : -1.65, h + 0.7, 0), at, { mat: 'softglow' }); // prettier-ignore
  }
  // 손 흔드는 펭귄 가족: 기차가 가까이 오면 폴짝폴짝 뛴다
  const looks = [[0, 0, 1.5, C.red], [1.9, 0.5, 1.25, 0x5fb8c8], [-1.5, 0.9, 0.8, C.orange], [3.2, 1.2, 0.7, C.violet]]; // prettier-ignore
  const [fx, fz] = [56.5, 123.5];
  const face = Math.atan2(54 - fx, 103 - fz);
  looks.forEach(([dx, dz, s, scarf], i) => {
    const m = b.mesh(penguin({ scarf, seed: i + 5 }), 'std');
    const x = fx + Math.cos(face) * dx - Math.sin(face) * dz;
    const z = fz - Math.sin(face) * dx - Math.cos(face) * dz;
    const y = b.heightAt(x, z) ?? 5;
    m.scale.setScalar(s);
    m.position.set(x, y, z);
    b.object(m, (dt, t) => {
      const at = train.lead.position;
      const hi = Math.hypot(at.x - x, at.z - z) < 24;
      m.position.y = y + Math.abs(Math.sin(t * (hi ? 7 : 2) + i)) * (hi ? 0.7 : 0.08);
      m.rotation.set(0, hi ? Math.atan2(at.x - x, at.z - z) : face, Math.sin(t * (hi ? 9 : 2) + i) * (hi ? 0.28 : 0.06));
    }, { cull: 120 }); // prettier-ignore
  });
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
  for (const a of [2.66, 5.3]) {
    const [px, pz] = at(a);
    b.ride.boostPad({ x: px, z: pz, ry: dir(a), color: 0x7fd4ff });
  }
  // 첫 구간: 부스트를 밟고 눈 언덕 둘을 폴짝폴짝
  for (const a of [2.42, 1.9]) {
    const [hx, hz] = at(a);
    b.ride.ramp({ x: hx, z: hz, ry: dir(a), colors: [0x7fc4f2, 0xffffff] });
  }
  const [rx, rz] = at(4.55);
  b.ride.ramp({ x: rx, z: rz, ry: dir(4.55), colors: [0x7fc4f2, 0xffffff] });
  const rings = [2.6, 2.16, 1.64, 1, 0.4, -0.2, -0.8, -1.4, -2, -2.6].map((a, i) => {
    const [px, pz] = at(a);
    return [px, b.heightAt(px, pz) + (i === 1 || i === 2 ? 3 : 1.8), pz];
  });
  const race = T.ringRace({ x: x + Math.cos(3) * 24.6, z: z + Math.sin(3) * 24.6, ry: 1.57, title: '스쿠터 고리 경주', how: '스쿠터를 타고 고리를 통과해!', rings, r: 3.4, time: 42, quest: 'play' }); // prettier-ignore
  needRide(b, race, { ids: ['scooter1', 'scooter2'], say: '눈썰매 스쿠터를 타고 이 발판으로 와 봐!' });
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    for (const r of [21, 33]) {
      if (r === 21 && Math.abs(a - Math.PI) < 0.5) continue;
      if (r === 33 && Math.abs(a - 2.95) < 0.4) continue;
      const [fx, fz] = at(a, r);
      if (i % 2) deco(b, slalomFlag(i % 4 === 1 ? C.orange : C.violet), { x: fx, z: fz, ry: a }, { cast: false });
    }
  }
  put(b, snowman({ hat: 'bucket', scarf: C.orange, seed: 66 }), { x: x - 12, z: z - 7, ry: -1.4, s: 2.6 });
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
