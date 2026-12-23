// 구역 7 무지개 폭포: 통나무 물길 코스터, 폭포 뒤 동굴
import * as LP from '../../gfx/lowpoly.js';
import * as L from './layout.js';
import { fern } from './plants.js';
import { glowShrooms } from './blooms.js';
import { waterfall } from './life.js';
import { curtains } from './forest.js';
import { Snap } from './wildlife.js';
import { GLOW, LEAF, SOFT, keep, relic } from './kit.js';
import { frogGeo } from './choir.js';

export const SPOUT = -53.4;

/** 동굴 지붕 끝에서 폭포 입구까지 내민 바위 턱 */
function lip(b) {
  const y = L.TOP;
  const rock = (x, z, s, sy, seed) =>
    LP.place(LP.rock(1, 0xd9a27a, { seed, top: 0x8fcf6a }), { x, y: y - 1.4 * sy, z, s, sy });
  const parts = [LP.box(17, 1.2, 6.4, 0xc48b6a, { top: 0x6fb8a8 }).translate(0, y - 2.1, -56.6)];
  for (const s of [-1, 1]) {
    parts.push(
      rock(s * 9, -57, 3.2, 0.9, 1 + s),
      rock(s * 9.6, -54.6, 2.4, 0.8, 5 + s),
      rock(s * 11.4, -56, 3, 1.1, 8 + s),
    );
    parts.push(rock(s * 13, -55, 3, 1.4, 11 + s));
  }
  b.add(LP.merge(parts), {});
}
/** 동굴 속: 종유석, 빛 버섯, 수정 */
function grotto(b) {
  const R = LP.rng(5);
  const spikes = [];
  // 천장이 확실히 있는 곳에만, 걷는 길 위는 비워 두고 벽 쪽에 매단다
  const covered = (x, z) => [-4, 0, 4].every((u) => [-4, 0, 4].every((v) => L.roofed(x + u, z + v)));
  for (let i = 0; i < 90 && spikes.length < 22; i++) {
    const [x, z] = [R.range(-16, 30), R.range(-81, -62)];
    if (!covered(x, z) || Math.abs(z + 73) < 4 || (Math.abs(x) < 7 && z > -73)) continue;
    const h = R.range(1, 2.8);
    const cone = LP.cone(R.range(0.35, 0.8), h, 5, 0xa88fd0, { top: 0x7f68b0 });
    spikes.push(LP.place(cone, { x, y: L.ceiling(x, z) + 0.5, z, rx: Math.PI }));
  }
  b.add(LP.merge(spikes), { collide: false });
  const shroom = [1, 2, 3].map((i) => glowShrooms({ seed: i }));
  const spots = [
    [-12, -66],
    [-13.4, -70],
    [-11, -79],
    [9, -81],
    [16, -81.4],
    [27, -80],
    [22, -64.6],
    [14, -65],
    [-8, -86],
    [8, -88],
    [33, -66],
  ];
  spots.forEach(([x, z], i) =>
    relic(b, shroom[i % 3], { x, z, y: L.height(x, z), ry: i, s: 1.4 + (i % 3) * 0.4 }, false),
  );
  const gems = [
    [-14, -75, 0x8fe8ff],
    [12, -82.4, 0xff9fe0],
    [20, -65, 0xb8a0ff],
    [29, -79.4, 0x8fe8ff],
    [-10.6, -83, 0xffe08a],
  ];
  for (const [x, z, c] of gems) {
    const g = LP.merge(
      [0, 1, 2, 3].map((i) =>
        LP.place(LP.crystal({ color: c, seed: i }), {
          x: Math.cos(i * 1.6) * 0.7,
          z: Math.sin(i * 1.6) * 0.7,
          s: 1 + (i % 2) * 0.6,
          rz: Math.cos(i * 1.6) * -0.3,
        }),
      ),
    );
    b.prop(g, { x, y: L.height(x, z), z }, GLOW);
  }
}

/** 떨어지기 직전에 숨을 고르고, 물길 옆 개구리들이 물줄기로 아치를 만들어 준다 */
function logShow(b, ride) {
  const { track, vds } = ride;
  // 물길 꼭대기에서 떨어지기 시작하는 곳
  const P = track.P;
  let top = 0;
  for (let i = 1; i < P.length - 6; i++) if (P[i].y > 23 && P[i].y - P[i + 6].y > 1.1) {
    top = i;
    break;
  }
  const drop = (top * track.ds - ride.s0 + track.len) % track.len;
  // 0.6초쯤 멈칫: 꼭대기 앞뒤 구간만 아주 느리게
  for (let i = 0; i < ride.v.length; i++) {
    const d = Math.abs(i * vds - drop);
    ride.v[i] = Math.min(ride.v[i], Math.sqrt(1.1 + 26 * Math.max(0, d - 0.35)));
  }
  const spots = [0.2, 0.31, 0.42, 0.55, 0.88].map((k) => Math.floor(k * (P.length - 1)));
  const frogs = spots.map((i, n) => {
    const p = P[i];
    const q = P[Math.min(P.length - 1, i + 2)];
    const l = Math.hypot(q.x - p.x, q.z - p.z) || 1;
    const s = n % 2 ? 1 : -1;
    const [sx, sz] = [(-(q.z - p.z) / l) * s, ((q.x - p.x) / l) * s];
    const at = [p.x + sx * 4.2, p.y - 0.5, p.z + sz * 4.2];
    const ground = Math.max(b.heightAt(at[0], at[2]) ?? 0, -1);
    at[1] = Math.max(at[1], ground);
    b.prop(frogGeo([0x7fd84f, 0xff9a4d, 0x4fb8e8, 0xf07ab8, 0xb58af0][n], 0xf6ffd0), { x: at[0], y: at[1], z: at[2], ry: Math.atan2(-sx, -sz), s: 1.15 }, SOFT);
    const h = at[1] - ground;
    if (h > 0.3) b.prop(LP.cyl(0.9, 0.5, h + 0.6, 7, 0x8f6a4c, { top: 0x7fc25e, topMix: 0.8 }), { x: at[0], y: ground - 0.6, z: at[2] }, SOFT);
    return { s: i * track.ds, at, to: [p.x - sx * 3.4, p.y, p.z - sz * 3.4], on: 0 };
  });
  b.animate((dt, t, game) => {
    if (!ride.m) return;
    for (const f of frogs) {
      const ahead = (f.s - (ride.s % track.len) + track.len) % track.len;
      if (ahead < 13 && ahead > 1 && f.on <= 0) {
        f.on = 1.5;
        game.audio.sfx('bubble');
      }
      if (f.on <= 0) continue;
      f.on -= dt;
      for (let i = 0; i < 2; i++) {
        const k = (f.on * 2.3 + i * 0.5) % 1;
        const pos = { x: LP.lerp(f.at[0], f.to[0], k), y: LP.lerp(f.at[1] + 1.6, f.to[1], k) + Math.sin(k * Math.PI) * 3.4, z: LP.lerp(f.at[2], f.to[2], k) };
        game.particles.burst({ pos, colors: [0xffffff, 0x9fe8ff], count: 2, speed: 0.7, radius: 0.12, size: 0.24, life: 0.5, gravity: -5, glow: 1.3 });
      }
    }
  });
}

export function buildFalls(b) {
  keep([0, -34, 26], [-42, -40, 14], [-20, -10, 6], [40, -30, 9], [-36, -56, 8], [24, -8, 5]);
  b.zone({ id: 'falls', name: '무지개 폭포', x: 0, z: -34, r: 42, y: 1, dy: 11, icon: 'water', color: 0x8fe8ff });
  b.checkpoint({ x: -6, z: -7, r: 9, yaw: 0, name: '무지개 폭포' });
  waterfall(b, { x: 0, z: SPOUT, y0: 0, y1: L.TOP - 0.4, w: 14 });
  lip(b);
  grotto(b);
  rainbow(b);

  const log = b.ride.coaster({
    id: 'flume',
    label: '통나무 물길 코스터',
    car: 'log',
    cars: 1,
    side: 'right',
    coins: 34,
    quest: 'ride',
    lift: 9.6,
    vMin: 9,
    vMax: 21,
    pillarOk: (x, z) => L.roadD(x, z) > 0.6 && !(Math.abs(x) < 11 && z < -50),
    path: [
      [-42, null, -33],
      [-42, null, -47],
      [-42.4, 11, -57],
      [-42, 23.6, -68],
      [-37, 26, -79],
      [-26, 26.8, -85],
      [-12, 26, -84],
      [2, 25.4, -80],
      [13, 24.6, -73],
      [17.5, 24.2, -62],
      [17.4, 21.4, -55],
      [16.4, 12, -48.6],
      [13, 2.4, -41],
      [6, 1.3, -33],
      [-5, 1.3, -29.6],
      [-14.5, 5.6, -28],
      [-24, 1.6, -24.6],
      [-31, 2.8, -21.6],
      [-38.5, 3.6, -23.6],
    ],
  });

  logShow(b, log);
  b.npc({
    x: 9,
    z: -7.6,
    ry: -0.6,
    name: '물방울 퐁이',
    color: 'blue',
    lines: [
      '폭포 뒤에는 비밀 동굴이 있대!',
      '동굴로 가려면 동쪽 덩굴 협곡을 지나야 해.',
      '통나무 배를 타면 폭포 위를 날 수 있어!',
    ],
  });
  b.toy.bubbleMaker({ x: 36, z: -31, h: 9 });
  b.toy.photoSpot({ x: 16, z: -9.4, ry: 0, color: 0x8fe8ff });
  new Snap(b, b.album, { kind: 'frog', x: 43, z: -38, ry: -1 });
  b.toy.fish({ x: -8, z: -42, y: 0, water: false });
  b.toy.fish({ x: 12, z: -26, y: 0, water: false });
  b.toy.many(
    'bush',
    [
      [44, -25],
      [-24, -4],
      [30, -3],
      [-56, -46],
    ],
    { berry: 0x5fc8ff },
  );
  b.toy.many(
    'crate',
    [
      [-54, -40],
      [-55.4, -41.4],
      [-53.4, -42.4],
    ],
    { look: 'barrel' },
  );
  b.toy.many('critter', [[34, -24]], { kind: 'mouse' });
  b.toy.drum({ x: 45, z: -31, n: 3 });
  b.chest({ x: -57, z: -50, ry: 0.8, coins: 10 });
  b.heart(45.6, null, -34);
  b.coinLine([-10, null, -9], [-24, null, -9], 5);
  b.coinArc([10, 9.2, -73], [-2, 9.2, -73], 6, 1);
  b.elementCoin('water', 0, L.CAVE, -76);
  b.sign({ x: 4.6, y: L.CAVE, z: -78, ry: 0, icon: 'water', text: '하늘 우물의 콩은 목이 말라. 물 코인을 가져가 줘!' });
  curtains(b, [
    [-13.5, L.TOP - 1, -56, 0.2, 5, 7],
    [13.5, L.TOP - 1, -56, -0.2, 5, 7],
    [-19, L.TOP, -55, 0.3, 6, 9],
    [19.6, L.TOP, -55, -0.3, 6, 9],
  ]);
  const f = fern({ seed: 3, n: 8, len: 2.2, color: 0x2fae8a, top: 0xb0f5a0 });
  for (const [x, z] of [
    [-21, -48],
    [21, -46],
    [25, -33],
    [-24, -40],
    [-17, -15],
    [17, -15],
  ])
    b.prop(f, { x, z, ry: x }, LEAF);
}
/** 폭포 앞에 걸린 무지개 */
function rainbow(b) {
  const bands = [0xff8a8a, 0xffc07a, 0xfff09a, 0xa0f0a8, 0x9ad4ff, 0xc8b0ff];
  const geo = LP.merge(bands.map((c, i) => LP.torus(20 - i * 0.62, 0.32, 4, 40, c, { jitter: 0 })));
  const m = b.mesh(geo.translate(0, -2, -44), 'glass', false);
  b.object(m, null, { cull: 190 });
}
