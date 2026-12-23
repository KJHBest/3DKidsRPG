// 구역 6 덩굴 협곡: 불로 여는 덩굴문 → 덩굴 그네 분지 → 얼린 분수를 딛고 높은 턱으로
import * as LP from '../../gfx/lowpoly.js';
import * as L from './layout.js';
import { P, TAU, limb } from './shape.js';
import { bounceCap, shelfFungus, windFlower } from './blooms.js';
import { hangingVines } from './plants.js';
import { slimeStatue } from './ruins.js';
import { VineSwing } from './vineswing.js';
import { curtains } from './forest.js';
import { sunBeams } from './life.js';
import { LEAF, SOFT, keep } from './kit.js';

export const GATE = { x: 88.4, z: 1.5, ry: -0.3 };

/** 덩굴 그네를 매다는 굽은 바위 기둥. 끝은 (len,h) */
function crane(h, len) {
  return LP.merge([
    limb(
      [
        [0, -1, 0],
        [-0.8, h * 0.5, 0],
        [0.4, h * 0.92, 0],
        [len * 0.6, h + 0.8, 0],
        [len, h, 0],
      ],
      1.7,
      0.5,
      0xc48b6a,
      { sides: 7, seg: 12, top: 0xe6b88e, jitter: 0.14 },
    ),
    LP.place(LP.ico(1.6, 0, 0xd9a27a, { top: 0x9fd06a }), { x: 0.4, y: h * 0.96, sy: 0.5 }),
  ]);
}

export function buildCanyon(b) {
  const { x: cx, z: cz } = L.BOWL;
  keep([84, 20, 9]);
  b.zone({ id: 'canyon', name: '덩굴 협곡', x: 98, z: -20, r: 36, y: 3, dy: 12, icon: 'leaf', color: 0xffb98a });
  b.checkpoint({ x: 88, z: 20, r: 10, yaw: 0.1, name: '협곡 앞' });
  b.checkpoint({ x: 96, z: -33, r: 9, yaw: 0.6, name: '협곡 분지' });

  // 관문 1: 가시덩굴
  const gate = b.vines({ ...GATE, w: 17, h: 8.5, blockW: 30, blockH: 26 });
  b.elementCoin('fire', 82, null, 17.5);
  b.sign({ x: 79.4, z: 15, ry: 0.5, icon: 'fire', text: '가시덩굴은 불에 약해. 불 코인을 먹고 다가가 봐!' });
  for (const s of [-1, 1]) {
    const st = slimeStatue({ r: 2, h: 3.2, seed: s + 4 });
    const at = { x: GATE.x + 1.6 + s * 7.4, z: GATE.z + 6.5 + s * 1.6, ry: 0.2 - s * 0.35 };
    b.prop(st.stone, at, {});
    b.prop(st.eyes, at, { mat: 'softglow', cast: false, collide: false });
  }

  // 관문 2: 분수 두 개를 얼려 디딤돌로
  const ice = (t, s) => [L.LEDGE.x - L.LEDGE.dx * t + L.LEDGE.dz * s, L.LEDGE.z - L.LEDGE.dz * t - L.LEDGE.dx * s];
  const [g1x, g1z] = ice(5.6, 1.4);
  const [g2x, g2z] = ice(1.2, -0.2);
  b.geyser({ x: g1x, z: g1z, h: 3.1, r: 1.8 });
  b.geyser({ x: g2x, z: g2z, h: 5.4, r: 1.8 });
  b.elementCoin('ice', 98, null, -41);
  b.sign({ x: 101.6, z: -42.6, ry: -0.3, icon: 'ice', text: '솟는 분수를 얼리면 튼튼한 디딤돌이 돼!' });

  // 덩굴 그네 셋: 차례로 날아가며 코인을 줍는다
  const swings = [
    [112, -8, 2.5],
    [120, -20, 3.4],
    [114, -36, 4.6],
  ];
  swings.forEach(([x, z, ry], i) => {
    const y = b.heightAt(x, z);
    const h = 10.6;
    const len = 6;
    const side = ry + Math.PI / 2;
    const px = x + Math.sin(side) * len;
    const pz = z + Math.cos(side) * len;
    b.prop(crane(h, len), { x: px, z: pz, y: b.heightAt(px, pz), ry: side + Math.PI / 2 }, {});
    new VineSwing(b, {
      x,
      z,
      y: b.heightAt(px, pz) + h - 0.1,
      len: b.heightAt(px, pz) + h - y - 2,
      ry,
      quest: i ? null : 'ride',
    });
    const [ux, uz] = [Math.sin(ry), Math.cos(ry)];
    b.coinArc([x + ux * 6, y + 5, z + uz * 6], [x + ux * 13, y + 1.4, z + uz * 13], 5, 2);
  });

  b.toy.targets({ x: 86, z: -26, ry: -Math.PI / 2 + 0.2, quest: 'play', n: 6, move: 1.2 });
  b.toy.spinner({ x: 104, z: -6, kind: 'bar' });
  b.toy.spinner({ x: 98, z: -17, color: 0xffb98a, trim: P.magenta });
  const cap = bounceCap(2.1);
  for (const [x, z] of [
    [108, -44],
    [121, -32],
  ])
    b.bounce({ x, z, r: 2, power: 18, geo: cap });
  const wind = windFlower(4);
  b.prop(wind.base, { x: 80, z: -34 }, SOFT);
  b.prop(wind.petals, { x: 80, z: -34, y: b.heightAt(80, -34) }, LEAF);
  b.updraft({ x: 80, z: -34, r: 2.4, h: 10 });
  b.coinRing(80, b.heightAt(80, -34) + 9.6, -34, 2, 8);
  b.toy.many(
    'crate',
    [
      [91, -13],
      [92.4, -12],
      [118, -12],
      [119.4, -11],
    ],
    { look: 'pot' },
  );
  b.toy.many(
    'bush',
    [
      [106, -48],
      [84, -18],
      [123, -26],
    ],
    { color: 0x7faf4a, top: 0xe0f08a, berry: 0xb06ae0 },
  );
  b.toy.baby({ x: 85, z: -40.5 });
  b.toy.critter({ x: 106, z: -28, kind: 'squirrel' });
  b.npc({
    x: 92,
    z: 17,
    ry: -0.6,
    name: '덩굴지기 말풍이',
    color: 'purple',
    lines: ['협곡 안에서는 덩굴 그네를 탈 수 있어!', '뛰어서 붙잡고, 앞으로 올라갈 때 점프!'],
  });
  b.enemy({ x: 104, z: -34, range: 4, axis: 'x', color: 0xa0563a });
  b.enemy({ x: 60, z: -65, range: 3, axis: 'x', color: 0xa0563a });
  b.chest({ x: 124, z: -22, ry: -1.5, coins: 12 });
  b.coinLine([87, null, 8], [93, null, -8], 5);
  b.coinLine([80, null, -54], [54, null, -68], 9);
  dress(b, cx, cz);
  return gate;
}

/** 협곡 벽의 이끼, 덩굴, 하늘에 걸친 바위 다리와 빛줄기 */
function dress(b, cx, cz) {
  const arch = limb(
    [
      [-15, 0, 0],
      [-10, 3.4, 0.6],
      [0, 5, 0],
      [10, 3.2, -0.4],
      [15, 0, 0],
    ],
    2.6,
    2.4,
    0xd9a27a,
    { sides: 8, seg: 12, top: 0x9fd06a, jitter: 0.13 },
  );
  b.prop(arch, { x: 87, y: 15.5, z: -2, ry: -0.3, s: 0.95 }, { collide: false });
  b.prop(arch.clone(), { x: 62, y: 17, z: -64, ry: 0.55 + Math.PI / 2, s: 0.8 }, { collide: false });
  curtains(b, [
    [82, 16.4, -3, -0.3, 6, 6],
    [88, 18, -4, -0.3, 6, 5],
    [93, 16.6, -5, -0.3, 6, 6],
    [62, 17.8, -67, 2.1, 5, 6],
    [63, 18.4, -62, 2.1, 5, 5],
  ]);
  // 분지 벽을 따라 무리 지은 덩굴과 선반 버섯
  const drape = [0, 1].map((i) => hangingVines({ w: 6, len: 8, n: 7, seed: i + 4, flower: i ? P.magenta : 0xffb84d }));
  const shelf = shelfFungus({ color: 0xff9a6a });
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * TAU;
    const [x, z] = [cx + Math.cos(a) * 29.6, cz + (Math.sin(a) * 29.6) / 1.05];
    if (Math.min(L.gorgeD(x, z)) < 0.8 || L.cliffD(x, z) < 6) continue;
    b.prop(drape[i % 2], { x, y: 17 + (i % 3), z, ry: Math.atan2(cx - x, cz - z) }, LEAF);
    if (i % 4 === 1) b.prop(shelf, { x: x * 1.0, y: 9, z, ry: Math.atan2(cx - x, cz - z), s: 1.6 }, SOFT);
  }
  // 층층이 쌓인 바위 기둥
  const mesa = (s, seed) =>
    LP.merge(
      [0, 1, 2, 3].map((i) =>
        LP.place(
          LP.rock(1, [0xc48b6a, 0xe6b88e, 0xb27862, 0xd9a27a][i], {
            seed: seed + i,
            top: i === 3 ? 0x9fd06a : undefined,
          }),
          { y: i * 1.7 * s, s: (2.4 - i * 0.24) * s, sy: 0.6 },
        ),
      ),
    );
  for (const [x, z, s] of [
    [122, -8, 1.3],
    [101, -48, 1.1],
    [80, -14, 1.2],
    [126, -36, 1.5],
  ])
    b.prop(mesa(s, x), { x, z }, {});
  sunBeams(
    b,
    [
      { x: 92, y: 3, z: -16, h: 24, r: 3.2, tilt: 0.3 },
      { x: 108, y: 3, z: -26, h: 26, r: 4, tilt: 0.3 },
      { x: 98, y: 3, z: -38, h: 24, r: 2.8, tilt: 0.3 },
      { x: 52, y: 9, z: -68, h: 18, r: 2.4, tilt: 0.3 },
    ],
    0xffe0a0,
  );
}
