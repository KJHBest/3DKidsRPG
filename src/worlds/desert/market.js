// 오아시스 시장(허브): 천막 가게, 호수와 섬, 회전목마, 하늘 양탄자
import * as THREE from 'three';
import * as P from './props.js';
import * as S from './fx.js';
import { LAKE } from './layout.js';
import { film, yawTo } from './play.js';
import { bunting, flag, palms, pokes, stall, tent } from './util.js';

const { C } = P;

export function buildMarket(b) {
  buildStalls(b);
  buildLake(b);
  buildBloom(b);
  buildRides(b);
  buildPlay(b);
  buildFolk(b);
}

function buildStalls(b) {
  const list = [
    [-13.5, 77, 2.75, { w: 4.6, a: C.ruby, seed: 1 }],
    [13.5, 77, -2.75, { w: 4.6, a: C.teal, seed: 2 }],
    [-22.5, 47.5, 1.05, { w: 4, a: C.gold, seed: 4 }],
    [22.5, 47.5, -1.05, { w: 4.4, a: C.ruby, seed: 5 }],
    [23.5, 68, -2.0, { w: 4, a: C.violet, seed: 6 }],
  ];
  for (const s of list) stall(b, ...s);
  tent(b, -37, 76, 2.5, { r: 5.4, h: 8, a: C.violet, b: C.cream });
  tent(b, 36, 82, -2.6, { r: 4.2, h: 6.4, a: C.gold, b: C.cream });
  tent(b, -46, 33, 1.2, { r: 3.6, h: 5.4, a: C.teal, b: C.cream });
  // 광장 위를 가로지르는 깃발 줄
  for (const [x, z] of [
    [-17.5, 71.5],
    [17.5, 71.5],
    [-18, 44],
    [18, 44],
  ])
    flag(b, x, z, { h: 11, c: x < 0 ? C.ruby : C.teal, ry: x < 0 ? 0 : Math.PI });
  bunting(b, [-17.5, 12.7, 71.5], [17.5, 12.7, 71.5], 22);
  bunting(b, [-17.5, 12.4, 71.5], [-18, 12.4, 44], 16);
  bunting(b, [17.5, 12.4, 71.5], [18, 12.4, 44], 16);
  for (const [x, z, ry, a] of [
    [-9, 66, 0.4, C.ruby],
    [9.5, 64, -0.5, C.teal],
    [-30.5, 70, 1, C.gold],
  ])
    b.prop(P.carpet(3, 4.4, a, C.gold, C.cream), { x, z, ry, dy: 0.05 }, { collide: false });
  b.prop(P.potCluster(3), { x: -17.5, z: 74, ry: 1 });
  b.prop(P.potCluster(5), { x: 19, z: 74, ry: 2 });
  b.prop(P.potCluster(6), { x: 27, z: 49, ry: 3 });
}

/** 다리 하나: 가운데가 볼록한 돌다리 */
function bridge(b, z0, z1) {
  const { LP } = b;
  const n = 8;
  const parts = [];
  const h = (t) => 2.12 + Math.sin(t * Math.PI) * 1.05;
  for (let i = 0; i < n; i++) {
    const a = i / n;
    const c = (i + 1) / n;
    const len = (z0 - z1) / n;
    const rx = Math.atan2(h(c) - h(a), len);
    const at = { y: (h(a) + h(c)) / 2 - 0.5, z: LP.lerp(z0, z1, a) - len / 2, rx };
    parts.push(LP.place(LP.box(5.6, 0.5, len * 1.06, i % 2 ? C.stoneHi : C.stone), at));
    for (const s of [-1, 1])
      parts.push(LP.place(LP.box(0.4, 0.95, len * 1.06, i % 2 ? C.teal : C.tealLo).translate(s * 2.75, 0.35, 0), at));
  }
  b.add(LP.merge(parts));
  for (const s of [-1, 1])
    for (const z of [z0 - 0.2, z1 + 0.2])
      b.prop(LP.merge([LP.bevelBox(0.8, 1.9, 0.8, 0.12, C.stone), LP.ico(0.42, 1, C.goldHi).translate(0, 2.15, 0)]), {
        x: s * 2.95,
        z,
        y: 1.7,
      });
}

function buildLake(b) {
  const { LP } = b;
  bridge(b, 38.6, 30.2);
  bridge(b, 13.8, 5.4);
  // 섬: 큰 야자 세 그루 아래 아기 둥지
  palms(b, [
    [6.2, 25.5, 11, 0.6],
    [6.6, 19.2, 8.5, 2.2],
    [-6.6, 17.6, 9.5, 4],
    [-33, 8, 8, 1],
    [-39, 24, 10, 0],
    [-36, 37, 7, 2.5],
    [36, 10, 9, 3.4],
    [39.5, 28, 7.5, 5],
    [31, 38, 9.5, 2],
    [-16, 2.5, 6.5, 1],
    [15, 3, 7.5, 3],
  ]);
  for (const [x, z, s] of [
    [-13, 28, 1],
    [-19, 15.5, 2],
    [14, 15, 3],
    [20.5, 28, 4],
    [11, 32, 5],
    [-22, 27, 6],
  ])
    b.add(LP.place(P.lotus(s), { x, y: LAKE.y + 0.12, z, s: 1.4 }), { collide: false });
  for (const [x, z, s] of [
    [-31, 13, 1],
    [-30.5, 32.5, 2],
    [30.5, 12, 3],
    [29, 34, 4],
    [-9, 36.6, 5],
    [10, 6.6, 6],
    [34, 20, 8],
  ])
    b.prop(P.reeds(s), { x, z, s: 1.35, dy: -0.2 }, { mat: 'foliage' });
  const lush = (x, z) => {
    const e = Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz);
    return e > 1.02 && e < 1.32 && Math.abs(x) > 5.5;
  };
  b.grass({ area: [-48, 0, 48, 45], count: 760, h: 0.76, color: 0x5fae52, tip: 0xd6ec7e, ok: lush });
  const flowers = b.randomPoints([-46, 0, 46, 45], 70, { seed: 5, minDist: 1.6, ok: lush });
  b.scatter(
    LP.flower({ color: 0xff8fb8, h: 0.6 }),
    flowers.filter((_, i) => i % 2),
    {},
  );
  b.scatter(
    LP.flower({ color: 0xfff0f4, center: 0xffc93c, h: 0.5 }),
    flowers.filter((_, i) => !(i % 2)),
    {},
  );
  S.leapingFish(
    b,
    [
      [-17, 22, 0.8, 0xff8a4a],
      [18, 21, 2.4, 0xffc93c],
      [13, 30, 1.6, 0xff7a9c],
    ],
    LAKE.y,
  );
}

/** 물길을 이으면 호숫가에 커다란 꽃이 잇달아 피어난다 */
function buildBloom(b) {
  const { LP } = b;
  const R = LP.rng(31);
  const colors = [0xff7eb0, 0xffc93c, 0xffffff, 0xc58bff];
  const sets = colors.map((color, q) => {
    const spots = [];
    for (let i = 0; i < 9; i++) {
      const a = ((i * 4 + q) / 36) * Math.PI * 2;
      const x = LAKE.x + Math.cos(a) * (LAKE.rx + R.range(3, 5.5));
      const z = LAKE.z + Math.sin(a) * (LAKE.rz + R.range(3, 5));
      if (Math.abs(x) < 6) continue;
      spots.push({ x, z, y: b.heightAt(x, z) - 0.1, ry: R() * 6, s: R.range(3.2, 5.2), at: (i * 4 + q) / 36 });
    }
    const im = new THREE.InstancedMesh(
      LP.flower({ color, h: 0.7, petals: 6, r: 0.24 }),
      b.mesh(LP.box(1, 1, 1, 0), 'std').material,
      spots.length,
    );
    im.castShadow = true;
    im.frustumCulled = false;
    im.visible = false;
    b.object(im);
    return { im, spots };
  });
  const d = new THREE.Object3D();
  const ent = {
    id: 'oasis',
    t: -1,
    step() {},
    signal(game) {
      if (ent.t >= 0) return;
      ent.t = 0;
      sets.forEach((s) => (s.im.visible = true));
      game.audio.sfx('grow');
    },
    update(dt) {
      if (ent.t < 0 || ent.t > 4) return;
      ent.t += dt;
      for (const { im, spots } of sets) {
        spots.forEach((p, i) => {
          const k = LP.clamp((ent.t - p.at * 2.4) / 0.7);
          d.position.set(p.x, p.y, p.z);
          d.rotation.y = p.ry;
          d.scale.setScalar(Math.max(0.001, p.s * (1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2)));
          d.updateMatrix();
          im.setMatrixAt(i, d.matrix);
        });
        im.instanceMatrix.needsUpdate = true;
      }
    },
  };
  b.entity(ent);
}

function buildRides(b) {
  b.ride.carousel({
    id: 'carousel',
    label: '낙타 회전목마',
    x: 42,
    z: 48.5,
    ry: -Math.PI / 2,
    n: 4,
    animals: ['camel', 'unicorn'],
    colors: [C.ruby, C.cream],
    trim: C.gold,
    floor: C.teal,
    quest: 'ride',
  });
  const carpet = b.ride.rail({
    id: 'carpet',
    label: '하늘 양탄자',
    car: 'carpet',
    mode: 'loop',
    run: true,
    speed: 13,
    path: [
      [-27, null, 84, { stop: '시장' }],
      [-36, 10.5, 86],
      [-52, 14, 93],
      [-76, null, 126, { stop: '야영지' }],
      [-50, 17, 150],
      [-22, 20, 151],
      [14, 26, 150],
      [48, 16, 146],
      [80, null, 122, { stop: '항구' }],
      [64, 13, 96],
      [30, 15, 92],
      [0, 14, 92],
    ],
    coins: 14,
    quest: 'ride',
  });
  // 정류장에서는 바깥 사구 말고 세상 한가운데(오아시스·피라미드)를 본다
  film(carpet, (v) => {
    const at = carpet.atStop ?? null;
    if (at == null || at === 0) return;
    const p = carpet.lead.position;
    v.yaw = yawTo([p.x, p.z], [0, -40]);
    v.pitch = 0.3;
    v.dist = 17;
  });
  b.ride.vehicle({ id: 'duck', kind: 'duck', label: '오리 배', x: 26.5, y: LAKE.y - 0.05, z: 25, ry: -Math.PI / 2 });
}

function buildPlay(b) {
  const T = b.toy;
  T.catchFalling({
    x: -36,
    z: 51,
    ry: Math.PI / 2,
    title: '대추야자 받기',
    how: '떨어지는 과일을 몸으로 받아!',
    items: ['orange', 'coconut', 'apple'],
    quest: 'play',
  });
  T.nest({ x: -4.2, z: 24.5, ry: 0.6, need: 5 });
  T.trampoline({ x: -29.5, z: 62, color: C.ruby, trim: C.gold, skin: C.teal });
  T.many(
    'crate',
    [
      [17, 63.5],
      [18.2, 64.2],
      [17.3, 65],
      [-19, 62],
      [-20.2, 61.2],
    ],
    { look: 'barrel' },
  );
  T.crate({ x: 17.6, z: 64.2, y: 3.2, look: 'crate' });
  T.many(
    'pot',
    [
      [-10.5, 73],
      [-9.2, 73.6],
      [10.4, 73.2],
      [28.5, 65.5],
      [-25.6, 45],
      [25.4, 44.2],
    ],
    {},
  );
  T.many(
    'bush',
    [
      [-41, 14],
      [41, 17],
      [-43, 30],
    ],
    { color: 0x4fae5a, top: 0xb7e06a, flowers: true, berry: 0xff8fb8 },
  );
  T.many(
    'torch',
    [
      [-6.5, 79],
      [6.5, 79],
    ],
    { any: true, group: 'market', look: 'stone' },
  );
  T.butterflies({ x: -28, z: 5 });
  T.butterflies({ x: 32, z: 41 });
  T.fish({ x: -16, y: LAKE.y, z: 29, water: false, r: 2.6 });
  T.many(
    'critter',
    [
      [-34, 2],
      [35, 3],
    ],
    { kind: 'frog' },
  );
  T.drum({ x: 6.6, z: 47, n: 2 });
  T.drum({ x: 8.9, z: 46, n: 5, color: C.teal });
  T.drum({ x: -7, z: 46.6, n: 7, color: C.gold });
  T.warp({
    a: { x: -20.5, z: 82.5, ry: 0.6 },
    b: { x: -52, z: -221.5, ry: 0.3 },
    look: 'pot',
    lockHint: '항아리 속에서 바람 소리가 나.',
  });
  pokes(
    b,
    fruitPile(b),
    [
      [-16, 66.5],
      [15.6, 58.6],
    ],
    { react: 'squash', colors: [0xff8a4a, 0xffc93c], collide: true, coins: 2, r: 1 },
  );
  b.elementCoin('water', 5.4, null, 52);
  b.checkpoint({ x: 3.6, z: 71, yaw: 0, name: '오아시스 시장' });
  b.heart(-24, null, 39);
  b.coinLine([0, 68], [0, 44], 8);
  b.coinArc([0, 3.4, 38], [0, 3.3, 31], 4, 0.9);
  b.coinRing(0, 3.1, 22, 5, 8);
  b.coinArc([0, 3.3, 13.4], [0, 3.4, 5.8], 4, 0.9);
  b.coinLine([0, 0], [0, -18], 6);
  b.coinLine([-27, 58.6], [-52, 65.5], 6);
  b.coinLine([28, 59.4], [50, 65.3], 6);
}
function fruitPile(b) {
  const { LP } = b;
  const parts = [LP.cyl(1.15, 0.85, 0.7, 12, 0xc98a4b, { top: 0xe8b270 })];
  const R = LP.rng(8);
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4;
    const r = Math.sqrt(i / 16) * 0.85;
    parts.push(
      LP.ico(R.range(0.24, 0.32), 1, [0xff8a4a, 0xffc93c, 0xe8485e, 0x9ccf4a][i % 4]).translate(
        Math.cos(a) * r,
        1.1 - r * 0.45,
        Math.sin(a) * r,
      ),
    );
  }
  return LP.merge(parts);
}

function buildFolk(b) {
  b.npc({
    x: -10.5,
    z: 57,
    ry: 0.9,
    name: '대추 할머니',
    color: 'pink',
    outfit: { hat: 'straw' },
    lines: ['섬 둥지에 아기 슬라임 다섯이 살았는데…', '호기심쟁이들이라 사막으로 흩어졌지 뭐냐. 데려와 줄래?'],
  });
  b.npc({
    x: 10.2,
    z: 55.5,
    ry: -0.9,
    name: '알리 단추',
    color: 'yellow',
    outfit: { back: 'scarf' },
    lines: ['스핑크스 문에는 불이 활활! 물 코인을 꼭 먹고 가.', '하늘 양탄자는 야영지, 언덕, 항구를 한 바퀴 돌아.'],
  });
  b.npc({
    x: -13.5,
    z: 38.5,
    ry: -2.6,
    name: '첨벙이',
    color: 'blue',
    outfit: { back: 'tube' },
    lines: ['옛날엔 저 돌 수로에서 물이 콸콸 쏟아졌대.', '사원 안의 끊어진 물길을 이으면 다시 흐를까?'],
  });
  b.sign({ x: -6, z: 40.5, text: '북쪽: 스핑크스 문 · 서쪽: 화석 골짜기 · 동쪽: 선인장 꽃동산' });
  S.camel(b, { x: -30, z: 44, ry: 2 }, {});
  S.camel(b, { x: 30.5, z: 74, ry: -2, s: 1.15 }, { color: 0xf0d2a8, hi: 0xfff0cf, rug: C.teal });
}
