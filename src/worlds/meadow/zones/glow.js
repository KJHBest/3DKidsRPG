// 반딧불 골짜기: 춤추는 바닥, 키 큰 빛 버섯 사다리, 버섯 대포, 등불 잔치
import * as LP from '../../../gfx/lowpoly.js';
import * as FX from '../fx.js';
import { lightFloor } from '../play/lightfloor.js';
import { glowPool, stepLamps } from '../play/dusk.js';
import { boulders, put, reserve, trees } from '../tools.js';
import { glowPatch } from './forest.js';

/** 반딧불 골짜기: 푸르스름한 빛의 버섯과 수정, 춤추는 바닥, 대포 */
export function buildGlow(b) {
  const T = b.toy;
  b.zone({ id: 'glow', name: '반딧불 골짜기', x: 92, z: -98, r: 36, icon: 'sparkle', color: 0x9fe6ff });
  T.danceFloor({ x: 92, z: -104, ry: 0, friends: [0xff9db0, 0x8fd3f0, 0xffdf74] });
  reserve(92, -106, 7);
  // 가운데 마당: 밟으면 켜지는 빛 바닥
  lightFloor(b, {
    x: 92,
    z: -96.5,
    r: 7.6,
    need: 22,
    skip: (x, z) => z < -99.6 && Math.abs(x - 92) < 4.6,
    hint: '반짝이는 바닥이야! 뛰어다니며 칸을 많이 켜 봐.',
    done: '골짜기가 온통 반짝반짝! 빛 잔치다!',
    onParty: (game) => b.level.signal('glowfw', game),
  });
  const pads = [
    [104, -98, 0x7fd8d0, 1.6, 16],
    [109, -102, 0xc0a4f5, 1.7, 19],
    [113, -107, 0xff9fcf, 1.8, 22],
  ];
  pads.forEach(([x, z, color, r, power]) => {
    b.bounce({ x, z, r, power, color });
    reserve(x, z, r + 1);
  });
  b.coinRing(113, b.heightAt(113, -107) + 8.5, -107, 1.6, 8);
  b.ride.cannon({
    id: 'glowcannon',
    label: '버섯 대포',
    x: 80,
    z: -112,
    to: [46, b.heightAt(46, -132), -132],
    coins: 6,
    quest: 'ride',
    color: 0xc0a4f5,
  });
  reserve(80, -112, 5);
  T.many(
    'lantern',
    [
      [84, -90],
      [100, -90],
      [86, -118],
      [99.4, -117.4],
      [115, -96],
    ],
    {
      any: true,
      group: 'firefly',
      glow: 0x9fe6ff,
      hint: '등불을 콩! 다섯 개를 켜면 반딧불 잔치가 열려.',
      link: 'glowfw',
    },
  );
  T.firework({ x: 103, z: -121, id: 'glowfw', colors: [0x9fe6ff, 0xffb0e0, 0xfff0a0] });
  T.ball({ x: 80, z: -96, look: 'gem' });
  T.many(
    'critter',
    [
      [101.6, -112.6],
      [74, -100],
    ],
    { kind: 'frog', color: 0x7fd8d0 },
  );
  T.many(
    'crate',
    [
      [118, -112],
      [119.4, -111.4],
      [118.6, -110.2],
    ],
    { look: 'crystal' },
  );
  T.flowerBed({ x: 76, z: -88, any: true, flower: 'bell', colors: [0x9fe6ff, 0xc0a4f5, 0xffffff] });
  reserve(76, -88, 3.4);
  T.spinner({ x: 108, z: -84 });
  reserve(108, -84, 4);
  const big = [
    [70, -104, 6, 3.4, 0x7fd8d0],
    [116, -118, 9, 5.2, 0xc0a4f5],
    [121, -100, 7, 4, 0x8fbcf5],
    [98, -78, 6.6, 3.6, 0xff9fcf],
    [120, -84, 5, 2.8, 0x7fd8d0],
    [84, -124, 5.4, 3, 0xffb0e0],
  ];
  big.forEach(([x, z, h, r, cap], i) => {
    const y = b.heightAt(x, z) - 0.2;
    const at = { x, y, z, ry: i };
    b.add(LP.place(LP.mushroom({ h, r, cap, seed: i + 4 }), at), {
      collider: LP.cyl(r * 0.24, r * 0.3, h, 8, 0).translate(x, y, z),
    });
    b.add(LP.place(LP.cyl(r * 0.8, r * 0.5, 0.18, 10, cap), { ...at, y: y + h - r * 0.05 }), { mat: 'softglow' });
    reserve(x, z, 2.4);
  });
  for (const [x, z, h, c] of [
    [82, -84, 3, 0x9fe6ff],
    [84, -82.4, 2, 0xc0a4f5],
    [124, -110, 3.6, 0xc0a4f5],
    [122.4, -112.4, 2.2, 0x9fe6ff],
    [72, -118, 3, 0xffb0e0],
    [102, -126, 3.4, 0x9fe6ff],
  ])
    put(b, LP.crystal({ h, color: c, n: 5, seed: x | 0 }), { x, z }, { collide: false, keep: 1.6, mat: 'ice' });
  glowPool(b, { x: 107.4, z: -113.6, r: 4.4 });
  reserve(107.4, -113.6, 5);
  stepLamps(b, [
    [81.6, -101, 0x8ff0d0],
    [84.6, -106.4, 0xffb0e0],
    [98.4, -106.6, 0xffd58a],
    [102.6, -92.6, 0x9fe6ff],
    [83.2, -95.2, 0xc0a4f5],
    [96.6, -87.4, 0xffb0e0],
    [88, -86.6, 0x8ff0d0],
    [74.6, -93, 0xffd58a],
    [71, -90, 0x9fe6ff],
    [94.8, -114.6, 0x8ff0d0],
    [92.6, -119, 0xc0a4f5],
  ]);
  glowPatch(b, [
    [88, -92, 0x8ff0d0, 1.5],
    [99, -94, 0xffb0e0, 1.6],
    [110, -92, 0x9fe6ff, 1.8],
    [78, -104, 0x8ff0d0, 1.7],
    [96, -112, 0x9fe6ff, 1.4],
    [107, -120, 0x8ff0d0, 1.9],
    [90, -120, 0xffd58a, 1.6],
    [68, -96, 0x9fe6ff, 1.6],
  ]);
  boulders(
    b,
    [
      [74, -80, 1.5],
      [124, -92, 1.7],
      [110, -126, 1.5],
    ],
    [0xb8b0d0, 0xa8d8c0],
  );
  trees(b, [
    [66, -78, 1, 2],
    [126, -120, 1, 2.2],
    [92, -72, 1, 1.9],
    [118, -74, 0, 1.8],
  ]);
  b.sign({ x: 84.6, z: -91, ry: 1, text: '반딧불 골짜기. 등불 다섯을 켜면 잔치 시작!' });
  b.npc({
    x: 100.6,
    z: -98.6,
    ry: -0.6,
    name: '반짝이',
    color: 'grape',
    outfit: { hat: 'flower' },
    lines: ['여기는 늘 저녁이라 반딧불이 날아다녀.', '빛나는 버섯을 차례로 밟으면 하늘 코인에 닿아!', '숲 쪽 버섯 계단 위에서 삐약 소리가 나!'],
  });
  b.checkpoint({ x: 87, z: -99.6, name: '반딧불 골짜기' });
  b.enemy({ x: 100, z: -124, range: 3, color: 0x7c9be0 });
  b.coinLine([64, -91], [82, -96], 6);
  b.coinLine([94, -122], [86, -130], 4);
  FX.fireflies(b, { x: 94, y: b.heightAt(94, -100), z: -100, r: 30 }, 90);
}
