// 별똥별 산: 산을 감는 고리 열차, 빙글 산길, 수정 동굴길, 꼭대기에 꽂힌 별똥별
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { bulbMat } from '../../world/rides/util.js';
import { glowSprite } from '../../gfx/materials.js';
import { groves, lamps } from './decor.js';
import { boulders } from './trees.js';
import { range, star } from './shapes.js';
import { PEAK, TRAIL, roadGap } from './layout.js';

const { place, merge, cyl, cone, ico, bevelBox } = LP;
const [X, Z] = [PEAK.x, PEAK.z];
const N = TRAIL.length - 1;
const on = (t, off = 0) => {
  const i = Math.min(N - 1, Math.floor(t * N));
  const [x, z] = TRAIL[i];
  const [x1, z1] = TRAIL[i + 1];
  const L = Math.hypot(x1 - x, z1 - z);
  return {
    x: x - ((z1 - z) / L) * off,
    z: z + ((x1 - x) / L) * off,
    ry: Math.atan2(x1 - x, z1 - z),
    in: Math.atan2(X - x, Z - z),
  };
};

/** 뾰족한 수정 무리 */
export function crystals(colors, seed, s = 1) {
  const R = LP.rng(seed);
  return merge(
    range(6, (i) => {
      const h = R.range(1.2, 3.6) * (i ? 0.75 : 1.2) * s;
      const r = h * 0.17;
      return place(
        merge([
          cyl(r, r * 0.8, h * 0.72, 6, colors[i % colors.length]),
          cone(r, h * 0.3, 6, colors[(i + 1) % colors.length]).translate(0, h * 0.72, 0),
        ]),
        { x: i ? R.range(-1.2, 1.2) * s : 0, z: i ? R.range(-1.2, 1.2) * s : 0, rx: R.range(-0.4, 0.4), rz: R.range(-0.4, 0.4) },
      );
    }),
  );
}

/** 산길 위에 걸친 바위 아치 */
function arch(seed) {
  const R = LP.rng(seed);
  const parts = [];
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * Math.PI;
    const r = R.range(1.5, 2.1);
    parts.push(
      LP.paint(
        LP.roughen(new THREE.IcosahedronGeometry(r, 1), 0.3, seed + i).translate(
          Math.cos(a) * 5.4,
          Math.sin(a) * 7.4,
          R.range(-0.4, 0.4),
        ),
        0xb193d2,
        { top: 0xf0cdee, topMix: 0.6 },
      ),
    );
  }
  return merge(parts);
}

/** 꼭대기에 비스듬히 꽂힌 거대한 별똥별과 꼬리 */
function fallenStar(b) {
  const y = PEAK.y;
  const m = b.mesh(
    place(merge([star(3.6, 1.7, 0xffd83f), place(star(2.2, 2.3, 0xfff0a0), {})]), { rz: 0.5, rx: -0.2 }),
    'softglow',
    true,
  );
  m.position.set(X - 1.5, y + 3.4, Z - 4.4);
  b.object(m, null, { cull: 260 });
  const tail = merge(
    range(5, (i) =>
      place(
        LP.cone(0.75 - i * 0.08, 9 - Math.abs(i - 2) * 1.7, 5, [0xff8fb8, 0xffb45c, 0xffe27a, 0x8fe0c8, 0x9fb4ff][i]).translate(
          0,
          0,
          0,
        ),
        { x: X - 2.4 - (i - 2) * 1, y: y + 5.4, z: Z - 5.4, rz: 0.55 - (i - 2) * 0.05, rx: -0.35 },
      ),
    ),
  );
  b.add(tail, { mat: 'softglow', collide: false, cast: false, far: true });
  const halo = glowSprite(0xffe27a, 26, 0.4);
  halo.position.set(X - 1.5, y + 4, Z - 4);
  b.object(
    halo,
    (dt, t) => {
      halo.material.opacity = 0.34 + Math.sin(t * 1.7) * 0.08;
    },
    { cull: 260 },
  );
  b.level.physics.addWall(cyl(2.4, 3, 7, 8, 0).translate(X - 1.5, y, Z - 4.4));
  b.star(X + 1, y + 1.4, Z + 0.5);
}

export function buildMountain(b) {
  const T = b.toy;
  b.ride.coaster({
    id: 'comet',
    label: '별똥별 열차',
    car: 'classic',
    side: 'right',
    coins: 26,
    quest: 'ride',
    track: { rail: 0xffd257, spine: 0x5f55c8, tie: 0xff8fb8, post: 0xfff1de },
    pillarOk: (x, z) => roadGap(x, z) > 1.4 && !(Math.hypot(x - X, z - Z) < 46 && LP.distToPath(x, z, TRAIL).d < 5.8),
    path: [
      [88, 1.6, -58],
      [106, 1.6, -58],
      [126, 6, -60],
      [147, 15, -67],
      [160, 25, -88],
      [162, 33, -112],
      [150, 39, -137],
      [124, 42, -148],
      [98, 31, -152],
      [80, 13, -148],
      [70, 4.4, -139],
      [67.4, 3, -131],
      [67, 2.8, -113, { loop: 7, shift: 4 }],
      [71, 3.4, -100],
      [71.4, 3, -83, { loop: 5.6, shift: 4 }],
      [75, 3.2, -69],
      [80, 2, -60],
    ],
  });
  b.ride.rail({
    id: 'gondola',
    label: '구름 케이블카',
    car: 'gondola',
    path: [
      [98, null, -35.4, { stop: '산 아래' }],
      [102, 24, -68],
      [112, null, -106, { stop: '산꼭대기' }],
    ],
    quest: 'ride',
  });
  b.ride.rail({
    id: 'peakzip',
    label: '별똥별 짚라인',
    car: 'zip',
    mode: 'oneway',
    path: [
      [111.5, null, -115],
      [66, 24, -124],
      [27, null, -121],
    ],
    coins: 14,
    quest: 'ride',
  });
  fallenStar(b);

  for (const [t, s] of [
    [0.16, 1],
    [0.44, 2],
    [0.7, 3],
  ]) {
    const p = on(t);
    const y = b.heightAt(p.x, p.z);
    b.add(place(arch(s), { x: p.x, y: y - 0.5, z: p.z, ry: p.ry }), { collide: false });
    for (const k of [-5.4, 5.4]) {
      const q = on(t, k);
      b.level.physics.addWall(cyl(1.6, 1.8, 6, 7, 0).translate(q.x, y, q.z));
    }
    const lit = range(9, (i) => {
      const a = ((i + 0.5) / 9) * Math.PI;
      return place(ico(0.22, 0, [0xffe27a, 0xff9fc8, 0x9fe6ff][i % 3]), { x: Math.cos(a) * 3.7, y: Math.sin(a) * 5.6, z: 1.4 });
    });
    const m = new THREE.Mesh(merge(lit), bulbMat());
    m.position.set(p.x, y, p.z);
    m.rotation.y = p.ry;
    b.object(m, null, { cull: 90 });
  }
  const sets = [crystals([0xff9fd8, 0xd8a0ff], 3), crystals([0x8fe4ff, 0xa8b8ff], 6), crystals([0xffd98a, 0xff9fb8], 9)];
  const spots = sets.map(() => []);
  const R = LP.rng(12);
  for (let i = 0; i < 27; i++) {
    const p = on(0.05 + (i / 27) * 0.9, (i % 3 === 0 ? 1 : -1) * R.range(4.6, 6.2));
    spots[i % 3].push({ x: p.x, z: p.z, ry: R() * 6, s: R.range(0.55, 1.25) });
  }
  sets.forEach((g, i) => b.scatter(g, spots[i], { mat: 'softglow' }));
  b.scatter(
    boulders({ s: 1.8, seed: 12 }),
    range(16, (i) => {
      const p = on(0.04 + (i / 16) * 0.9, (i % 2 ? 1 : -1) * 6.8);
      return { x: p.x, z: p.z, ry: i, s: 0.6 + (i % 4) * 0.2 };
    }),
    { cast: true },
  );
  lamps(
    b,
    range(9, (i) => ({ ...on(0.03 + i * 0.11, i % 2 ? -3.7 : 3.7), ry: i })),
    0xe88fb4,
  );

  // 산길에서 만나는 것들
  const k = (t, off = 0) => {
    const p = on(t, off);
    return { x: p.x, z: p.z, ry: p.in };
  };
  T.many('crate', [k(0.09, 2.4), k(0.36, -2.2), k(0.57, 2.2)], { look: 'crystal' });
  T.bell({ ...k(0.27, 2.6) });
  T.critter({ ...k(0.5), kind: 'squirrel', range: 4 });
  T.many('pinwheel', [k(0.12, -3), k(0.4, 3), k(0.62, -3), k(0.86, 3)]);
  T.baby({ ...k(0.445, 2.5), color: 0xffd257, hat: 4 });
  b.enemy({ ...k(0.33), range: 2.4 });
  b.enemy({ ...k(0.64), range: 2.4 });
  b.chest({ ...k(0.76, 2.4), coins: 12 });
  b.heart(on(0.55).x, null, on(0.55).z);
  T.firework({ x: X + 6, z: Z - 1.6 });
  T.campfire({ x: X + 3.4, z: Z + 5.6 });
  for (let t = 0.02; t < 0.98; t += 0.024) b.coin(on(t).x, null, on(t).z);

  b.npc({
    x: 139,
    z: -50.5,
    ry: -0.5,
    name: '별 박사',
    color: 'galaxy',
    lines: ['산꼭대기에 별똥별이 떨어졌어!', '걸어가도 되고 케이블카를 타도 돼!', '산길 중간쯤에서 삐약 소리가 났어!'],
  });
  b.sign({ x: 97, z: -51.8, ry: 0.3, text: '별똥별 열차 타는 곳! 고리가 두 개!', icon: 'ride' });
  T.many(
    'bush',
    [
      [70, -42],
      [72, -44],
      [150, -54],
      [108, -44],
    ],
    { berry: 0xffd257 },
  );
  T.butterflies({ x: 66, z: -44 });
  groves(
    b,
    'spire',
    [
      [88, -72, 6, 4],
      [164, -70, 5, 4],
      [84, -96, 4, 2],
      [156, -150, 8, 6],
    ],
    { scale: [0.8, 1.6] },
  );
  groves(b, 'lilac', [
    [92, -66, 6, 3],
    [82, -128, 5, 3],
    [100, -160, 9, 4],
  ]);
  groves(
    b,
    'flower2',
    [
      [76, -50, 7, 8],
      [150, -60, 7, 7],
      [82, -40, 5, 5],
    ],
    { gap: 1.5 },
  );
}
