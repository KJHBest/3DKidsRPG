// 봇이 처음부터 무지개 문까지 달리는 길. 별 셋을 모두 들른다
import { LEAVES, leafAt } from './beanstalk.js';
import * as L from './layout.js';
import { DECKS, rampAt } from './skytree.js';
import { PIANO } from './swamp.js';
import { NESTS } from './parrots.js';

const go = (...list) => list.map((to) => ({ to, r: 1.6 }));

/** 하늘나무 나선길 → 꼭대기 별 → 연꽃 짚라인 */
function skyTree() {
  const up = [];
  for (let t = 0.02; t < 1.38; t += 0.06) up.push({ to: rampAt(t, 8.6), r: 1.5 });
  const C = DECKS[2];
  return [...up, { to: [C.x, C.y, C.z], r: 0.9 }];
}
/** 건반을 모두 울리고 별을 얻은 뒤 되돌아온다 */
function lotus() {
  const pads = PIANO.map(([x, z]) => ({ to: [x, 0.4, z], r: 1, wait: 0.15 }));
  const back = PIANO.map(([x, z]) => ({ to: [x, 0.4, z], r: 1.2, jump: x > 96 })).reverse();
  const open = (g) => g.level.starsGot[1];
  return [
    { to: [67.6, 92.4], r: 1 },
    ...pads,
    { to: [103.4, 94], r: 1.4 },
    { to: [109, 94], r: 1.4, wait: 1.6 },
    { to: [111, 94], r: 1.6, until: open },
    { to: [103.4, 94], r: 1.4 },
    ...back,
    { to: [67, 92], r: 1.6 },
  ];
}
function canyon() {
  const gone = (g) => !g.level.entities.some((e) => e.constructor.name === 'Vines' && e.active);
  const { x, z, dx, dz } = L.LEDGE;
  const at = (t, s) => [x - dx * t + dz * s, z - dz * t - dx * s];
  const frozen = (g) => g.level.entities.filter((e) => e.constructor.name === 'Geyser' && !e.active).length >= 2;
  return [
    ...go([70, 26], [80, 23]),
    { to: [82, 17.5], r: 1, element: 'fire' },
    ...go([85.6, 12]),
    { to: [87, 7.4], r: 1.4, attack: true, until: gone },
    ...go([89.6, -2], [96, -20], [100, -32]),
    { to: [98, -41], r: 1, element: 'ice' },
    ...go([100.6, -36]),
    { to: at(12.5, 1.6), r: 1.2, attack: true, until: frozen },
    { to: [at(5.6, 1.4)[0], 6.3, at(5.6, 1.4)[1]], r: 1, double: true },
    { to: [at(1.2, -0.2)[0], 8.6, at(1.2, -0.2)[1]], r: 1, jump: true },
    { to: at(-4, 0), r: 1.6, jump: true },
  ];
}
/** 폭포 뒤 동굴 → 물 코인 → 하늘콩 */
function well() {
  const { x, z } = L.WELL;
  const grown = (g) => g.level.entities.some((e) => e.grown);
  const leaves = Array.from({ length: LEAVES }, (_, i) => {
    const { dx, dz, down } = leafAt(i);
    return { to: [x + dx, 20 - down, z - 1 + dz], r: 0.9, jump: true };
  });
  const start = leafAt(0);
  return [
    ...go([74, -58], [52, -69], [30, -73], [8, -73]),
    { to: [0, -76], r: 1, element: 'water' },
    ...go([0, -90]),
    { to: [0, -98.6], r: 1.2, attack: true, until: grown },
    { to: [start.dx * 1.75, z - 1 + start.dz * 1.75], r: 0.9 },
    ...leaves,
    { to: [x, 20.2, -118], r: 1.4 },
  ];
}
/** 석상 셋을 깨우고, 가는 김에 앵무새 둥지의 별도 */
function statues() {
  const woke = (n) => (g) => g.level.entities.find((e) => e.id === 'temple').n >= n;
  const [n0, n1, n2] = NESTS;
  return [
    ...go([0, -122], [-13, -121], [-22, -110]),
    { to: [-24, -97], r: 1, element: 'ice' },
    { to: [-27.6, -94.6], r: 1.4, attack: true, until: woke(1) },
    ...go([-40, -104]),
    { to: [-54, -101], r: 1, element: 'fire' },
    { to: [-58, -104], r: 1.4, attack: true, until: woke(2) },
    ...go([-66, -112], [-84, -112], [-104, -114]),
    { to: [-120, -114], r: 1.2 },
    { to: [-127.6, -116.3], r: 1.5, air: true, jump: true, until: (g) => g.player.pos.y > 27.4 },
    { to: [n0[0] - 2.4, n0[2], n0[1] + 3.2], r: 1.6, t: 6 },
    ...go(
      [n0[0] + 3, n0[2], n0[1] - 2.6],
      [n1[0] - 4, n1[2], n1[1] + 2.6],
      [n1[0], n1[2], n1[1] + 3.6],
      [n1[0] + 3.6, n1[2], n1[1] + 3.4],
      [n2[0] - 3.4, n2[2], n2[1] - 3.2],
      [n2[0] - 2.8, n2[2], n2[1]],
    ),
    { to: [n2[0] - 1.4, n2[2], n2[1] + 3], r: 1 },
    { to: [n2[0] + 3.2, n2[2], n2[1] + 0.6], r: 1, mount: true },
    ...go([-20, -122], [0, -123], [16, -120], [40, -107]),
    { to: [54, -101], r: 1, element: 'water' },
    { to: [58, -104], r: 1.4, attack: true, until: woke(3) },
    ...go([40, -107], [16, -120], [0, -130], [0, -140], [0, -152]),
    { to: [0, -168], r: 1.2, t: 10 },
  ];
}
export const route = [
  ...go([2, 126], [5, 113], [8, 104], [2, 84], [0, 70]),
  ...skyTree(),
  { to: [DECKS[1].x + 2.6, DECKS[1].y, DECKS[1].z + 0.8], r: 1.2, air: true, mount: true, t: 20 },
  ...go([67, 88]),
  ...lotus(),

  ...go([60, 82], [50, 70], [46, 60.4], [57, 63], [68, 65], [73, 48], [72, 31]),
  ...canyon(),
  ...well(),
  ...statues(),
];
