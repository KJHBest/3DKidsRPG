// 쌩쌩 스키산: 곤돌라로 오르고, 활강·점프대·긴 얼음 미끄럼틀 가운데 골라 내려온다
import * as LP from '../../../gfx/lowpoly.js';
import * as L from '../layout.js';
import { C } from '../models/base.js';
import { cabin, lampPost, sled, snowman } from '../models/village.js';
import { shardCluster } from '../models/ice.js';
import { skiJump, slalomFlag } from '../models/deco.js';
import { deco, over, put } from '../place.js';
import { PenguinNpc, bellySlider, snowSprites } from '../life.js';
import { SkiGlare, holdStart, skiing } from '../play/ski.js';

function summit(b) {
  const T = b.toy;
  b.ride.rail({
    id: 'gondola',
    label: '스키장 곤돌라',
    car: 'gondola',
    path: L.GONDOLA.map(([x, y, z], i) => {
      if (i === 0) return [x, null, z, { stop: '산 아래' }];
      return i === L.GONDOLA.length - 1 ? [x, null, z, { stop: '꼭대기' }] : [x, y, z];
    }),
    quest: 'ride',
  });
  b.ride.slide({
    id: 'iceslide',
    label: '구불구불 얼음 미끄럼틀',
    style: 'ice',
    color: 0x7fc4f2,
    trim: 0xffffff,
    path: L.downhill(L.SLIDE, L.PEAK.y + 1, 1.2),
    lift: [-82, 60],
    coins: 22,
    quest: 'ride',
  });
  // 꼭대기 깃대와 얼음 왕관
  for (const [x, z, h, s] of [[-143, 11, 7, 1], [-138, -8, 9, 2], [-128, -9, 6, 3]]) put(b, shardCluster(h, 7, s), { x, z, dy: -0.8 }, { far: true }); // prettier-ignore
  put(b, snowman({ hat: 'cone', scarf: 0x5fb8c8, seed: 12 }), { x: -135, z: -3, ry: 0.9, s: 1.5 });
  T.photoSpot({ x: -139, z: 6, ry: -1.2 });
  T.bell({ x: -127, z: -5, ry: 0.6, s: 1.1 });
}
function runs(b, R) {
  // 활강로 옆 깃발은 주황·파랑 번갈아
  for (let i = 0; i <= 22; i++) {
    for (const s of [-1, 1]) {
      const a = L.along(L.RUN, (i / 22) * (L.RUN.length - 1.001), s * 7.6);
      const flag = slalomFlag((i + (s > 0 ? 1 : 0)) % 2 ? C.orange : 0x5c79e0);
      deco(b, flag, { x: a.x, z: a.z, ry: 0.4 * s, s: 1.2 }, { cast: false });
    }
  }
  for (const [u, s, h] of [
    [0.7, 1, 6],
    [1.5, -1, 8],
    [2.4, 1, 7],
    [3.3, -1, 8],
    [4.2, 1, 6],
    [4.9, -1, 5],
  ]) {
    const a = L.along(L.RUN, u, s * 12.5);
    put(b, shardCluster(h, 6, h + s), { x: a.x, z: a.z, dy: -0.9 });
  }
  const race = b.toy.ringRace({
    x: -124.6,
    z: 5.6,
    title: '깃발 활강 경주',
    how: '고리를 지나 쌩쌩 내려가!',
    r: 3.3,
    time: 36,
    quest: 'play',
    rings: [0.8, 1.35, 1.95, 2.55, 3.1, 3.7, 4.4, 5.1].map((u, i) => {
      const a = L.along(L.RUN, u, i % 2 ? 1.6 : -1.6);
      return [a.x, a.z];
    }),
  });
  holdStart(b, race);
  new SkiGlare(b);
  // 점프대 길로 미끄러지지 않게 막아 주는 낮은 눈둑
  const berm = Array.from({ length: 7 }, (_, i) =>
    LP.paint(LP.roughen(new b.THREE.IcosahedronGeometry(1.25, 1), 0.12, i + 3).scale(1.15, 0.8, 0.75), 0xbcd6fb, { top: 0xffffff, jitter: 0.04 }).translate((i - 3) * 1.65, 0.15 + (i % 2) * 0.1, Math.sin(i * 1.3) * 0.25),
  ); // prettier-ignore
  b.prop(LP.merge(berm), { x: -122.4, z: 1.2, ry: 0.06, y: 42.9 }, { collide: true });
  for (let i = 0; i < 14; i++) {
    const a = L.along(L.RUN, 0.3 + i * 0.4, Math.sin(i * 0.9) * 3.4);
    b.coin(a.x, null, a.z);
  }
  // 점프대: 넓은 깔때기 길 끝에서 별이 놓인 얼음 기둥으로
  const y = over(b, -97, -4, 0) - 0.05;
  const len = 7;
  const rise = 1.1;
  put(b, skiJump(len, rise, 9), { x: -97, y, z: -4, ry: -Math.PI / 2 });
  const S = L.STAR_ROCK;
  skiing(b, { x: -97 + len - 0.8, y: y + rise + 0.55, z: -4, r: 5, up: 23, to: [S.x, S.y + 0.55, S.z] });
  const g = b.heightAt(S.x, S.z) - 2;
  b.prop(
    LP.cyl(S.r, S.r * 1.35, S.y - g - 0.4, 9, 0x5f93dc, { top: 0xd5f0ff, jitter: 0.1 }),
    { x: S.x, y: g, z: S.z },
    { far: true },
  );
  b.prop(LP.cyl(S.r + 0.35, S.r, 0.6, 9, C.snow), { x: S.x, y: S.y - 0.6, z: S.z }, { far: true });
  put(b, shardCluster(9, 7, 12), { x: S.x + 5, z: S.z + 3, dy: -0.8 });
  b.star(S.x, S.y + 1.5, S.z);
  for (let i = 0; i < 6; i++) b.coin(-116 + i * 3.6, null, -2.6 - Math.min(1.4, i * 0.4));
  b.coinArc([-88, y + 5, -4], [S.x - 5, S.y + 3, S.z], 5, 5.5);
}
function lodge(b) {
  const T = b.toy;
  put(b, cabin({ door: C.red, seed: 31, w: 7.4, d: 5.6 }), { x: -46, z: 55, ry: -2.5, s: 1.5, dy: -0.2 });
  put(b, cabin({ door: 0x5fa9b8, seed: 32 }), { x: -76, z: 53, ry: 2.2, s: 1.15, dy: -0.2 });
  for (const [x, z, s] of [
    [-50, 46, 1],
    [-60, 50, -1],
    [-70, 58, 1],
  ])
    put(b, lampPost(s), { x, z });
  put(b, sled(), { x: -53, z: 51, ry: 0.4 });
  T.catchFalling({ x: -44, z: 38, ry: 1.2, title: '눈송이 받기', how: '떨어지는 눈송이를 받아 봐!', items: ['snow', 'gem'], quest: 'play', color: 0x7fc4f2 }); // prettier-ignore
  T.many(
    'crate',
    [
      [-51, 58.6],
      [-52.4, 59],
      [-79, 60],
      [-80.4, 60.4],
    ],
    { look: 'barrel' },
  );
  T.many(
    'critter',
    [
      [-70, 70],
      [-54, 30],
    ],
    { kind: 'bunny', color: 0xffffff },
  );
  T.many(
    'pinwheel',
    [
      [-64, 34],
      [-52, 41],
    ],
    { colors: [0xff9a5a, 0xffffff, 0x5c79e0, 0xffffff] },
  );
  T.many(
    'bush',
    [
      [-72, 63],
      [-42, 50],
      [-90, 74],
    ],
    { color: 0x4f8aa0, top: 0xf4f8ff, berry: 0xff6a5a },
  );
  bellySlider(b, [-66, 26], [-50, 38], 0.2, { scarf: C.red });
  new PenguinNpc(b, {
    x: -61,
    z: 47,
    ry: 1.4,
    s: 1.25,
    name: '스키 선생님',
    look: { scarf: C.red },
    lines: [
      '곤돌라를 타고 꼭대기로 가 봐!',
      '활강로, 점프대, 미끄럼틀. 뭘로 내려올래?',
      '빨간 줄이 그어진 길 끝에서 날면 별에 닿아!',
    ],
  });
}
export function ski(b, R) {
  summit(b);
  runs(b, R);
  lodge(b);
  b.sign({ x: -121, z: -7, ry: 0.9, icon: 'star', text: '스키 점프! 가운데로 쭉 달리면 별까지 슝~' });
  b.toy.baby({ x: -140, z: -5, color: 0x9fe4ff, hat: 1 });
  b.chest({ x: -133, z: -7.5, ry: 0.3, coins: 10 });
  b.heart(-70, null, 40);
  b.checkpoint({ x: -56, z: 47, r: 7, name: '스키장 아래' });
  snowSprites(b, [[-136, 8, 2.5]]);
}
