// ⑨ 불꽃놀이 언덕: 꼭대기 단추를 꾹 누르면 온 언덕에서 불꽃이 펑펑! 긴 별빛 미끄럼틀로 내려온다
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import * as P from '../parts.js';
import { HILL } from '../layout.js';

const ring = (deg, r) => [HILL.x + Math.sin((deg * Math.PI) / 180) * r, HILL.z + Math.cos((deg * Math.PI) / 180) * r];

/** 언덕 비탈에 무리 지어 핀 별꽃과 빛버섯 */
function starFlowers(b) {
  const R = LP.rng(31);
  const pts = [];
  const tall = [];
  for (const [deg, r, n] of [
    [10, 21, 14],
    [58, 24, 10],
    [140, 21, 12],
    [205, 20, 9],
    [285, 22, 14],
    [342, 25, 10],
  ]) {
    const [cx, cz] = ring(deg, r);
    for (let i = 0; i < n; i++) {
      const p = { x: cx + R.range(-3.4, 3.4), z: cz + R.range(-2.6, 2.6), ry: R() * 6, s: R.range(1.2, 2.4) };
      p.y = b.heightAt(p.x, p.z);
      (i % 4 === 3 ? tall : pts).push(p);
    }
  }
  b.scatter(LP.flower({ color: 0xfff0b0 }), pts, { cast: false });
  b.scatter(LP.flower({ color: 0xb8dcff }), tall, { cast: false });
}

export function hill({ b, k, T, ride }) {
  const { x, z, y } = HILL;
  b.zone({ id: 'hill', name: '불꽃놀이 언덕', x, z, r: 40, icon: 'star', color: 0x9fd0ff });
  k.put(
    P.roundFloor([
      [0, 2, 10, 0xffe08a, 0xf6cf74],
      [2, 6.4, 18, 0xc8d4fa, 0xb0bef0],
      [6.4, 7, 36, P.C.gold, 0xe8bf5c],
    ]),
    { x, y: y + 0.05, z },
    { col: false },
  );
  T.button({
    x,
    z,
    r: 1.3,
    color: 0xff6b8a,
    repeat: true,
    link: 'finale',
    quest: 'cannon',
    hint: '빨간 단추를 밟으면 불꽃놀이 시작!',
  });
  // 언덕을 두른 불꽃 상자들
  const fire = [];
  for (const [d, r, c] of [
    [30, 13, [0xff6b8a, 0xffd45c, 0xffffff]],
    [100, 14, [0x6fc8ff, 0xc8a0ff, 0xffffff]],
    [170, 12.6, [0x9affb0, 0xffe08a, 0xffffff]],
    [240, 14.4, [0xffa0d0, 0x9fb8ff, 0xffe08a]],
    [320, 13, [0xffc060, 0xff7a9a, 0xffffff]],
  ]) {
    const [fx, fz] = ring(d, r);
    fire.push(T.firework({ x: fx, z: fz, colors: c, h: 15 + (d % 4), id: 'fw' + d }));
    k.put(P.rocketPile(), { x: fx + 2.2, z: fz + 1.2, ry: d }, { col: P.boxCol(2.4, 1.2, 1.6) });
  }
  b.entity({ id: 'finale', signal: (game) => fire.forEach((f) => b.level.signal(f.id, game)) });
  // 망원경 받침 위의 별조각
  const [sx, sz] = ring(180, 6.4);
  k.put(
    LP.merge([
      LP.cyl(2.2, 2.6, 1.5, 12, 0x9a90d8, { top: 0xd0c8ff }),
      LP.torus(2.2, 0.14, 5, 20, P.C.gold)
        .rotateX(Math.PI / 2)
        .translate(0, 1.5, 0),
    ]),
    { x: sx, z: sz },
    { col: LP.cyl(2.2, 2.6, 1.5, 12, 0), far: true },
  );
  b.star(sx, y + 3, sz);
  const [tx, tz] = ring(60, 7.6);
  k.put(
    P.telescope(1.5),
    { x: tx, z: tz, ry: 0.6 },
    { col: new THREE.CylinderGeometry(1, 1.8, 5, 8).translate(0, 2.5, 0), far: true },
  );
  for (const d of [45, 135, 225, 300]) k.lamp(...ring(d, 8), { h: 3.8 });
  // 언덕을 감아 내려가는 별빛 미끄럼틀
  ride.slide({
    id: 'starslide',
    label: '별빛 미끄럼틀',
    style: 'ice',
    coins: 20,
    quest: 'ride',
    path: [
      [x - 5.6, y + 0.5, z + 1],
      [x - 14, y - 0.4, z + 3],
      [x - 27, 26, z + 10],
      [x - 34, 24.6, z + 22],
      [x - 24, 23, z + 33],
      [x - 6, 21.6, z + 36],
      [x + 14, null, z + 37],
      [x + 19, null, z + 37],
    ],
  });
  // 별꽃밭: 물을 주면 피는 꽃과 얼릴 수 있는 연못
  T.freezePond({ x: 136, z: -122, r: 5 });
  b.elementCoin('ice', 128, null, -116);
  T.flowerBed({ x: 140, z: -140, any: true, colors: [0x9fd0ff, 0xffe08a, 0xc8a0ff] });
  T.many(
    'critter',
    [
      [122, -126],
      [84, -122],
    ],
    { kind: 'bunny', color: 0xc8d8ff },
  );
  T.butterflies({ x: 132, z: -154, colors: [0x9fe0ff, 0xffffff, 0xd0b0ff] });
  T.many(
    'bush',
    [
      [78, -128],
      [80.4, -130],
      [134, -132],
      [131, -134],
    ],
    { color: 0x4a6ac0, top: 0x9fc0ff, berry: 0xffe08a },
  );
  T.photoSpot({ x: x + 3.9, z: z - 4.6, ry: 0.9 });
  starFlowers(b);
  const cr = P.crystals(1.4, 0x6fa8ff, 0xe0f0ff);
  for (const [cx, cz, s] of [
    [148, -160, 1.5],
    [151, -154, 1],
    [74, -172, 1.4],
    [70, -168, 0.9],
    [126, -184, 1.3],
  ])
    k.put({ glow: cr }, { x: cx, z: cz, s });
  b.npc({
    x: 88,
    z: -138,
    ry: -0.6,
    name: '불꽃 장인 펑이',
    color: 'orange',
    lines: [
      '꼭대기에 있는 빨간 단추를 꾹 밟아 봐!',
      '펑! 펑! 온 하늘에 꽃이 필 거야.',
      '내려올 땐 별빛 미끄럼틀이 최고지!',
    ],
  });
  b.enemy({ x: 82, z: -160, range: 5, axis: 'z', color: 0x5a7ad8 });
  b.enemy({ x: 118, z: -128, range: 5, axis: 'x', color: 0x5a7ad8 });
  b.chest({ x: 142, z: -174, coins: 10 });
  b.coinLine([84, null, -145], [97, null, -148], 5);
}
