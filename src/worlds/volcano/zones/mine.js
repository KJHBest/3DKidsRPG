// 보라 수정 광산: 구덩이 속 수정 밭, 얼려서 오르는 별, 얼리는 용암 폭포, 광산 열차 출발역
import * as LP from '../../../gfx/lowpoly.js';
import { PIT, Z } from '../layout.js';
import { put, crystals, columns, lamps, flags } from '../place.js';
import { puffing } from '../fx.js';
import { headframe, minecart, rails, wheel, pylon, pickaxe } from '../models/mine.js';
import { mineGate, crystalPillar } from '../models/cavern.js';
import { group } from '../place.js';

export function mine(b, T, P) {
  b.zone({ id: 'mine', name: '보라 수정 광산', x: 130, z: 52, r: 48, icon: 'ride' });
  b.checkpoint({ x: 110, z: 56, r: 7 });
  b.sign({ x: 106, z: 61, ry: -1.2, text: '솟아오르는 물줄기는 얼음으로 얼리면 발판이 돼!' });
  b.npc({
    x: 121,
    z: 60,
    ry: -2.4,
    name: '곡괭이',
    color: 'purple',
    lines: ['저 높은 수정 위에 별이 있어. 물줄기를 얼려 봐!', '흐르는 용암도 얼리면 계단이 된대! 그 위에서 아기 소리가 나.'],
  });
  rockwork(b, T);

  // 별 2: 간헐천을 얼려 수정 기둥 위로
  const s = { x: 147, z: 41 };
  b.elementCoin('ice', 136, null, 52);
  b.elementCoin('ice', 133, null, 46);
  b.geyser({ x: s.x - 4.6, z: s.z + 3.4, h: 3.6, r: 1.6 });
  b.prop(crystalPillar(6.6), { x: s.x, z: s.z, y: PIT.y }, {});
  b.star(s.x, PIT.y + 7.9, s.z);

  // 얼리는 용암 폭포 → 고원 위 전망대
  const a = 2.45; // 구덩이 가운데에서 본 방향
  const dir = [Math.sin(a), Math.cos(a)];
  const foot = [PIT.x + dir[0] * 16.5, PIT.z + dir[1] * 16.5];
  const topH = (b.heightAt(PIT.x + dir[0] * 30, PIT.z + dir[1] * 30) ?? 13) - PIT.y;
  P.freezeFall({ x: foot[0], z: foot[1], y: PIT.y, ry: a + Math.PI, h: topH, w: 5, steps: 7 });
  b.elementCoin('ice', foot[0] - 7, null, foot[1] + 3);
  const top = [PIT.x + dir[0] * 35, PIT.z + dir[1] * 35];
  T.baby({ x: top[0], z: top[1], color: 0xc9a8ff });
  b.chest({ x: top[0] + 4, z: top[1] - 2, ry: a + Math.PI });
  b.coinRing(top[0], null, top[1], 2.6, 6);

  // 놀이
  T.memory({ x: 120, z: 40, ry: Math.PI, quest: 'game', title: '반짝 수정 기억하기' });
  T.catchFalling({
    x: 134,
    z: 63,
    ry: Math.PI,
    r: 5,
    items: ['gem'],
    quest: 'game',
    title: '쏟아지는 보석 받기',
    fieldY: PIT.y,
  });
  T.many(
    'crate',
    [
      [130, 30],
      [127.6, 33],
      [129, 34.6],
      [150, 53],
      [151.4, 54.4],
      [112, 47],
      [111, 45.6],
    ],
    { look: 'crystal' },
  );
  T.many('ball', [[128, 54]], { look: 'gem' });
  const cart = minecart({ load: 'ore', seed: 3 });
  const cartGeo = LP.merge([cart.body, cart.glow]);
  for (const [x, z, ry] of [
    [139, 31, 0.5],
    [114, 64, 0.2],
  ])
    T.poke({ x, z, ry, geo: cartGeo, react: 'squash', sfx: 'clack', coins: 3, collide: true, r: 1.2, h: 1.6 });
  T.many(
    'lantern',
    [
      [108, 50],
      [118, 66],
      [128, 28],
    ],
    { any: true },
  );
  T.lever({ x: 116, z: 50, ry: 1, link: 'mineboom' });
  T.firework({ x: 132, z: 27, id: 'mineboom', colors: [0xb77af0, 0x9ff0dc, 0xffffff] });
  T.xylophone({
    x: 137,
    z: 50,
    ry: 2.2,
    song: 'bell',
    n: 6,
    colors: [0xb77af0, 0x9a8cf8, 0x6aa8f8, 0x58e6bd, 0xf0a0e0, 0xffd0f0],
  });
  b.heart(153, null, 50);
  b.coinLine([112, 56], [128, 54], 5);
  b.enemy({ x: 142, z: 56, range: 4, axis: 'x', color: 0x8a5fd0 });
}

function rockwork(b, T) {
  crystals(b, [
    [153, 32, 9, 'violet', 3],
    [156, 40, 5, 'mint', 4],
    [112, 30, 7, 'violet', 8],
    [118, 27, 4, 'rose', 9],
    [154, 62, 7.5, 'mint', 11],
    [148, 67, 4.4, 'violet', 12],
    [124, 28, 3, 'mint', 14],
    [109, 40, 3, 'violet', 15],
    [157, 50, 3.6, 'rose', 16],
    [140, 27, 3.4, 'violet', 18],
  ]);
  // 고원 위의 거대 수정: 멀리서도 보이는 표지
  crystals(
    b,
    [
      [166, 40, 15, 'violet', 21],
      [160, 70, 11, 'mint', 22],
      [112, 14, 9, 'violet', 23],
      [146, 86, 9, 'violet', 24],
    ],
    { far: true },
  );
  columns(
    b,
    [
      [100, 74, 5, 1.1, 8],
      [98, 44, 6, 1.2, 9],
      [138, 2, 5, 1.1],
    ],
    { color: 0x5a4aa0, top: 0x8f80d2 },
  );
  b.prop(headframe(), { x: 118, z: 8, ry: 0.4, s: 1.25 }, { far: true });
  const spin = group(b, [wheel(1.9)]);
  spin.position.set(118, (b.heightAt(118, 8) ?? 8) + 15, 8);
  spin.rotation.y = 0.4;
  b.object(spin, (dt, t) => (spin.rotation.z = t * 0.9), { cull: 180 });
  put(b, mineGate(), { x: 133, z: 73.6, ry: Math.PI, y: PIT.y });
  puffing(b, 133, PIT.y + 5.5, 74, { n: 4, h: 5, size: 0.6, color: 0x8f80d2, top: 0xf0d6ff });
  const y = PIT.y + 0.05;
  b.add(
    rails([
      [133, y, 72],
      [133, y, 66],
      [129, y, 59],
    ]),
    { collide: false },
  );
  b.add(
    rails([
      [142, y, 32],
      [138, y, 30],
      [132, y, 30],
    ]),
    { collide: false },
  );
  const pick = pickaxe();
  for (const [x, z, rz] of [
    [125, 62, 0.6],
    [143, 35, -0.5],
    [113, 61, 0.4],
  ])
    T.poke({
      x,
      z,
      geo: LP.place(pick.clone(), { rz, y: 0.1 }),
      react: 'sway',
      sfx: 'clack',
      coins: 1,
      r: 0.6,
      h: 1.6,
    });
  b.prop(pylon(9), { x: 100, z: 36, ry: 1.2 }, {});
  lamps(b, [
    [104, 52],
    [124, 48],
    [140, 58],
    [98, 66],
  ]);
  flags(b, [
    [102, 47, 0xb77af0, 6],
    [Z.mine.x - 14, 67, 0x58e6bd, 5],
  ]);
}
