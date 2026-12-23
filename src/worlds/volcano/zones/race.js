// 흑요석 경주장: 하트 모양 트랙을 용암 탐사차로 달리고, 가운데에서 볼링
import * as LP from '../../../gfx/lowpoly.js';
import { TRACK } from '../layout.js';
import { TrackGuard, bumperRail } from '../play/guard.js';
import { headbuttDemo, threeFrames } from '../play/party.js';
import { columns, crystals, flags, lamps } from '../place.js';
import { startArch, tireStack } from '../models/speedway.js';

/** 트랙 위 k(0..1) 자리와 진행 방향 */
function onTrack(k) {
  const i = Math.floor(k * (TRACK.length - 1));
  const [x, z] = TRACK[i];
  const [nx, nz] = TRACK[Math.min(TRACK.length - 1, i + 1)];
  const [px, pz] = TRACK[Math.max(0, i - 1)];
  return { x, z, ry: Math.atan2(nx - px, nz - pz) };
}

export function race(b, T) {
  b.zone({ id: 'race', name: '흑요석 경주장', x: -120, z: 142, r: 48, icon: 'car' });
  b.checkpoint({ x: -96, z: 121, r: 8 });
  b.npc({
    x: -88,
    z: 116,
    ry: -0.8,
    name: '부릉이',
    color: 'red',
    lines: ['탐사차를 타고 하트 길을 달려 보자!', '반짝이는 화살표를 밟으면 슝 빨라져!', '점프대에서 붕 날아 봐!'],
  });
  const zone = { x: -120, z: 144, r: 46 };
  b.ride.vehicle({
    id: 'rover',
    kind: 'rover',
    label: '용암 탐사차',
    x: -82,
    z: 132,
    ry: -0.4,
    zone,
    colors: { body: 0xf0763e, trim: 0xffe6cc },
  });
  b.ride.vehicle({
    id: 'rover2',
    kind: 'rover',
    label: '용암 탐사차 2호',
    x: -80,
    z: 139,
    ry: -0.4,
    zone,
    colors: { body: 0x35c4c4, trim: 0xffe6cc },
  });

  const gate = onTrack(0.06);
  b.prop(startArch(), { x: gate.x, z: gate.z, ry: gate.ry }, {});
  for (const k of [0.2, 0.575, 0.8]) b.ride.boostPad({ ...onTrack(k) });
  b.ride.ramp({ ...onTrack(0.3), w: 6 });
  b.ride.ramp({ ...onTrack(0.69), w: 6, power: 9 });
  bumperRail(b);
  new TrackGuard(b, ['rover', 'rover2']);
  const tires = tireStack();
  for (let i = 0; i < 26; i++) {
    const at = onTrack(i / 26);
    const s = i % 2 ? 1 : -1;
    const x = at.x + Math.cos(at.ry) * 6.2 * s;
    const z = at.z - Math.sin(at.ry) * 6.2 * s;
    if (i % 3 === 0) T.crate({ x, z, look: 'barrel', coins: 1 });
    else T.poke({ x, z, geo: tires, react: 'hop', sfx: 'bump', r: 0.8, h: 1.2, collide: true });
  }
  threeFrames(T.bowling({ x: -111, z: 142.6, ry: Math.PI / 2, quest: 'game', len: 13, n: 10, title: '세 판 볼링' }));
  // 과녁은 트랙 안쪽 풀밭 한가운데. 몸으로 부딪혀도 닿게 낮게 세운다
  const aims = [
    [-119, 150.4],
    [-124.4, 149.6],
    [-129, 153],
    [-125, 157],
    [-119, 157.4],
  ].map(([x, z]) => [x, (b.heightAt(x, z) ?? 3.4) + 1.15, z]);
  const targets = T.targets({ x: -111, z: 153.5, ry: Math.PI / 2, list: aims, quest: 'game', how: '일어선 과녁에 몸을 콩! 부딪혀 봐!' });
  headbuttDemo(b, targets);
  T.goalNet({ x: -76, z: 150, ry: -1.4 });
  T.ball({ x: -84, z: 152, look: 'soccer' });
  T.many('pinwheel', [
    [-90, 112],
    [-106, 114],
  ]);
  T.many(
    'torch',
    [
      [-88, 122],
      [-81, 121],
    ],
    { any: true },
  );
  T.many(
    'critter',
    [
      [-74, 162],
      [-160, 132],
    ],
    { kind: 'ladybug', range: 9 },
  );
  T.danceFloor({ x: -74, z: 110, ry: 1.1 });
  T.many(
    'bush',
    [
      [-160, 160],
      [-104, 176],
      [-78, 166],
    ],
    { color: 0x6a5ab0, top: 0xb794f0 },
  );

  columns(
    b,
    [
      [-166, 150, 9, 1.5, 11],
      [-158, 170, 7, 1.3, 9],
      [-136, 180, 8, 1.4, 10],
      [-86, 172, 6, 1.2, 8],
      [-164, 126, 6, 1.2, 9],
      [-138, 114, 5, 1.1],
    ],
    { color: 0x4b4a7c, top: 0x8a8cba },
  );
  crystals(b, [
    [-150, 118, 4.6, 'violet'],
    [-70, 128, 3.4, 'mint'],
    [-118, 134, 2, 'rose'],
  ]);
  flags(b, [
    [gate.x + 7, gate.z + 2, 0xf0763e, 6],
    [-72, 118, 0x35c4c4, 6],
    [-134, 149, 0xe8b04e, 6],
  ]);
  lamps(b, [
    [-50, 121.5],
    [-72, 129],
    [-110, 110],
  ]);
  b.heart(-138, null, 146);
  b.chest({ x: -156, z: 166, ry: 2.3 });
  T.baby({ x: -168, z: 142, color: 0x9ff0b0 });
  b.coinLine([-44, 117], [-94, 126], 11);
  for (let i = 0; i < 18; i++) {
    const at = onTrack((i + 0.5) / 18);
    b.coin(at.x, (b.heightAt(at.x, at.z) ?? 3) + 0.9, at.z);
  }
}
