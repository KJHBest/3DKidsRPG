// 분화구 꼭대기: 응원하는 이웃들, 무지개 문, 마을로 내려가는 짚라인
import * as LP from '../../../gfx/lowpoly.js';
import { onVol, VOL } from '../layout.js';
import { crystals, columns, flags } from '../place.js';
import { basaltIsle } from '../models/island.js';
import { craterZip } from '../rides.js';

export function crater(b, T) {
  const y = VOL.top;
  b.zone({ id: 'crater', name: '두근두근 분화구', x: 0, z: VOL.cz, r: 28, icon: 'goal', y: y + 1, dy: 5 });
  b.goal({ x: 0, z: VOL.cz, y: y + 0.6, ry: -0.5 });
  // 용암 고리를 건너는 바위 다리
  const bridge = LP.bevelBox(4.6, 0.7, 10, 0.16, 0xb79cc4, { up: 0xf0d2c4, jitter: 0.08 });
  for (const deg of [-29, 150]) {
    const [x, z] = onVol(deg, 11);
    b.prop(bridge, { x, y: y - 0.32, z, ry: (deg * Math.PI) / 180 }, {});
  }
  const rock = basaltIsle(1.7, 2.6);
  for (const deg of [60, 240]) {
    const [x, z] = onVol(deg, 11);
    b.prop(rock, { x, y: y - 2.4, z }, {});
  }
  const cheer = [
    [-46, 19, '콩콩이', 'pink', ['우아, 꼭대기까지 왔구나! 최고야!']],
    [-10, 21, '반짝이', 'yellow', ['저 아래 섬이 다 보여! 짚라인도 타 봐!']],
    [80, 20, '따끈이', 'orange', ['엄마 화산이 정말 기뻐하고 있어!']],
  ];
  for (const [deg, r, name, color, lines] of cheer) {
    const [x, z] = onVol(deg, r);
    b.npc({ x, z, ry: Math.atan2(-x, VOL.cz - z), name, color, lines });
  }
  craterZip(b);
  const spots = (list) => list.map(([deg, r, ...rest]) => [...onVol(deg, r), ...rest]);
  T.many(
    'firework',
    spots([
      [-60, 20],
      [30, 20],
      [120, 20],
      [210, 20],
    ]),
  );
  T.drum({ ...xz(100, 18), n: 4, color: 0xd8584a });
  T.drum({ ...xz(110, 19), n: 7, color: 0xe8b04e });
  T.photoSpot({ ...xz(-2, 22), ry: 0, color: 0xffd76a });
  T.coinRush({ ...xz(165, 20), ry: Math.PI / 2, r: 4, cool: 30 });
  b.chest({ ...xz(200, 23), ry: 0.4 });
  crystals(
    b,
    spots([
      [60, 25, 5, 'mint'],
      [140, 25, 7, 'violet'],
      [226, 25, 6, 'rose'],
      [270, 25, 5, 'mint'],
      [170, 26, 4, 'mint'],
    ]),
  );
  columns(
    b,
    spots([
      [90, 27, 5, 1.1, 8],
      [250, 27, 6, 1.2, 8],
      [-60, 27, 5, 1.1, 7],
    ]),
    { color: 0x6e4a80, top: 0xc088a4 },
  );
  flags(
    b,
    spots([
      [-38, 24, 0xf0763e, 5],
      [-19, 24, 0x35c4c4, 5],
      [40, 25, 0xffd76a, 5],
      [190, 25, 0xff8fb0, 5],
    ]),
  );
  b.coinRing(0, y, VOL.cz, 18.5, 14);
}
const xz = (deg, r) => {
  const [x, z] = onVol(deg, r);
  return { x, z };
};
