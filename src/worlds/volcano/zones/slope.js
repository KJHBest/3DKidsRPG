// 화산 비탈: 앞마당의 엄마 화산 얼굴 → 동쪽 용암 폭포 → 얼음벽 → 북쪽 바다 전망 → 용암 내 → 새싹과 별
import * as LP from '../../../gfx/lowpoly.js';
import { onVol, highRoad, VOL } from '../layout.js';
import { crystals, columns, lamps, flags } from '../place.js';
import { lavaStreams, placeFall, puffing } from '../fx.js';
import { gatehouse, lavaArch } from '../models/fort.js';
import { flyingDragons, turtle } from '../life.js';

const rad = (deg) => (deg * Math.PI) / 180;
/** 화산 좌표 [각도, 반지름]으로 놓기 */
const P2 = (deg, r, more = {}) => {
  const [x, z] = onVol(deg, r);
  return { x, z, ...more };
};
const at = (list) => list.map(([deg, r, ...rest]) => [...onVol(deg, r), ...rest]);

export function slope(b, T, P) {
  b.zone({ id: 'slope', name: '엄마 화산 앞마당', x: 0, z: -50, r: 34, icon: 'star', y: 12, dy: 9 });
  const n = onVol(200, 45);
  b.zone({ id: 'high', name: '바람 고원', x: n[0], z: n[1], r: 44, icon: 'flag', y: 27, dy: 8 });
  gate(b, T);
  forecourt(b, T, P);
  eastRoad(b, T);
  northRoad(b, T);
  scenery(b);
}

/** 화산 문: 화로 두 개 (불) */
function gate(b, T) {
  b.checkpoint({ x: 0, z: -15, r: 6, yaw: 0, name: '화산 문 앞' });
  b.elementCoin('fire', 4, null, -18);
  b.elementCoin('fire', -4, null, -18);
  const door = b.door({
    id: 'volcano',
    x: 0,
    z: -26,
    ry: 0,
    w: 9,
    h: 7,
    needs: 2,
    blockW: 26,
    blockH: 60,
    color: 0x8a5484,
    trim: 0xe8b04e,
    hint: '화로 두 개에 불을 붙이면 열려!',
  });
  door.cull = false; // 멀리서도 닫힌 문이 보여야 목적지를 안다
  b.brazier({ x: -6.4, z: -20.5, link: 'volcano' });
  b.brazier({ x: 6.4, z: -20.5, link: 'volcano' });
  b.prop(gatehouse(), { x: 0, z: -26.4, y: b.heightAt(0, -24) }, { far: true });
  b.sign({ x: 9, z: -17, ry: -0.3, text: '불 슬라임으로 양쪽 화로를 켜 줘!' });
  T.many('pinwheel', [
    [11, -20],
    [-11, -20],
  ]);
}

function forecourt(b, T, P) {
  P.mama({ x: 0, z: -51.5, y: 11, quest: 'tickle' });
  b.npc({
    ...P2(-17, 72),
    ry: 0.3,
    name: '엄마바라기',
    color: 'yellow',
    lines: ['엄마 화산 발가락을 콩 건드려 봐! 까르르 웃는대!', '오른쪽 길로 빙 돌면 꼭대기야.'],
  });
  T.many(
    'campfire',
    at([
      [-30, 74],
      [24, 65],
    ]),
  );
  T.many('drum', [P2(-24, 63, { s: 1.1 }), P2(-28, 66, { s: 0.85 })], { color: 0x8a5484 });
  T.many(
    'crate',
    at([
      [-36, 60],
      [-38, 62],
      [-36.6, 63.4],
    ]),
    { look: 'barrel' },
  );
  T.many(
    'firework',
    at([
      [-10, 76],
      [10, 76],
    ]),
  );
  T.trampoline(P2(-40, 72, { color: 0xff8a66, trim: 0xe8b04e }));
  b.chest(P2(-47, 66, { ry: 1.2 }));
  T.many(
    'bush',
    at([
      [-20, 78],
      [18, 78],
      [-44, 76],
      [30, 78],
    ]),
    { color: 0xa8407c, top: 0xffa24e },
  );
  b.coinRing(0, 11, -47, 3.4, 8);
  flags(
    b,
    at([
      [-8.5, 73, 0xf0763e, 6],
      [8.5, 73, 0x35c4c4, 6],
    ]),
  );
}

/** 장면 1: 동쪽. 용암 폭포 아치 밑을 지나 얼음벽까지 */
function eastRoad(b, T) {
  const mid = onVol(66, 69);
  b.prop(lavaArch(), { x: mid[0], z: mid[1], ry: rad(66) + Math.PI / 2 }, { far: true });
  T.windmillFan(P2(48, 76, { up: true, ry: rad(48) }));
  T.many(
    'pot',
    at([
      [42, 60],
      [44, 59],
      [90, 60],
      [92, 60.6],
    ]),
  );
  T.many(
    'crate',
    at([
      [74, 78],
      [76, 77],
      [104, 60],
    ]),
    { look: 'crystal' },
  );
  T.bell(P2(80, 62, { ry: rad(80) }));
  T.torch(P2(100, 78, { look: 'stone', any: true }));
  T.torch(P2(108, 60, { look: 'stone', any: true }));
  b.enemy({ ...P2(38, 70), range: 4, axis: 'x' });
  b.enemy({ ...P2(84, 72), range: 4, axis: 'z' });
  b.heart(...((p) => [p[0], null, p[1]])(onVol(96, 74)));

  // 관문: 얼음벽 (불)
  const [ex, ez] = onVol(113, 69);
  b.elementCoin('fire', ex, null, ez);
  const [ex2, ez2] = onVol(110, 73);
  b.elementCoin('fire', ex2, null, ez2);
  b.iceWall({ ...P2(122, 69), w: 13, h: 8, d: 2.4, ry: rad(122) + Math.PI / 2, blockW: 40, blockH: 34 });
  b.npc({
    ...P2(108, 64),
    ry: rad(108) - 2,
    name: '덜덜이',
    color: 'blue',
    lines: ['으으, 심술 대왕이 길을 얼려 버렸어!', '불 슬라임이면 사르르 녹일 수 있을 거야.'],
  });
  for (let d = 12; d < 118; d += 6) b.coin(onVol(d, 69)[0], (b.heightAt(...onVol(d, 69)) ?? 12) + 0.9, onVol(d, 69)[1]);
}

/** 장면 2~4: 북쪽 바다 전망, 서쪽 용암 내, 새싹과 별 */
function northRoad(b, T) {
  b.checkpoint({ ...P2(146, 66), r: 7, name: '바람 고원' });
  T.photoSpot(P2(158, 76, { ry: rad(158) + Math.PI, color: 0x9fe2ff }));
  T.many(
    'pinwheel',
    at([
      [140, 78],
      [150, 80],
      [162, 70],
      [180, 52],
      [196, 52],
    ]),
  );
  T.many(
    'iceBlock',
    at([
      [132, 60],
      [135, 76],
    ]),
  );
  T.windmillFan(P2(174, 40, { up: true }));
  T.xylophone(P2(188, 41, { ry: rad(188) + Math.PI, song: 'up', n: 6 }));
  T.many(
    'crate',
    at([
      [208, 52],
      [210, 51],
    ]),
    { look: 'crystal' },
  );
  T.many('critter', at([[176, 46]]), { kind: 'chick', range: 6 });
  b.enemy({ ...P2(216, 45), range: 4, axis: 'x', color: 0x8a5fd0 });
  b.npc({
    ...P2(226, 51),
    ry: rad(226) - 1.5,
    name: '연날리',
    color: 'green',
    lines: ['와, 바다가 한눈에 보여! 용들이 인사하네!', '저 앞 용암 내는 불이나 얼음이면 건너.'],
  });

  // 용암 내: 불이나 얼음으로 건넌다. 거북도 태워 준다
  const y = highRoad(270) - 1;
  const [fx, fz] = onVol(252, 44);
  b.elementCoin('fire', fx, null, fz);
  const [ix, iz] = onVol(249, 48);
  b.elementCoin('ice', ix, null, iz);
  const side = [onVol(258.5, 49.5), onVol(281.5, 49.5)];
  turtle(
    b,
    side.map(([x, z]) => [x, y + 1.1, z]),
    { speed: 3, r: 2.2 },
  );
  placeFall(b, { x: -56.4, y: y + 0.05, z: VOL.cz, ry: -Math.PI / 2 }, 9, 14, 'lava', { lip: 3 });
  placeFall(b, { x: -35.6, y: y + 8, z: VOL.cz, ry: -Math.PI / 2 }, 6, 8, 'lava', { lip: 3 });

  // 별 3: 물로 새싹을 키워 수정 위로
  const [wx, wz] = onVol(291, 45);
  b.elementCoin('water', wx, null, wz);
  b.sprout({ ...P2(301, 41.5), height: 3.1, r: 1.9 });
  const top = 5;
  const [sx, sz] = onVol(307.6, 40);
  const base = b.heightAt(sx, sz) ?? 33;
  b.prop(LP.cyl(2.4, 3, top, 7, 0x7a58a8, { top: 0xd8a0c8, jitter: 0.08 }), { x: sx, z: sz, y: base - 0.1 }, {});
  b.star(sx, base + top + 1.2, sz);
  b.sign({ ...P2(294, 51), ry: rad(294) - 1.6, text: '목마른 새싹에 물을 주면 쑥쑥! 별까지 올라가자.' });
  b.heart(...((p) => [p[0], null, p[1]])(onVol(286, 51)));
  b.enemy({ ...P2(236, 42), range: 3, axis: 'z' });
  for (let d = 146; d < 322; d += 7) {
    if (d > 256 && d < 284) continue;
    const [x, z] = onVol(d, d < 170 ? 60 - (d - 146) * 0.55 : 44);
    b.coin(x, (b.heightAt(x, z) ?? 24) + 0.9, z);
  }
}

function scenery(b) {
  // 분화구에서 흘러내리는 용암 줄기
  const run = (deg, r0, r1, bend) =>
    LP.curve(
      [0, 0.33, 0.66, 1].map((k) => onVol(deg + Math.sin(k * 5) * bend, r0 + (r1 - r0) * k)),
      3,
    );
  lavaStreams(b, [
    { pts: run(33, 34, 55, 3), w: 4.2 },
    { pts: run(57, 33, 55, 4), w: 5 },
    { pts: run(84, 33, 56, 3), w: 4 },
    { pts: run(104, 33, 55, 4), w: 5 },
    { pts: run(-14, 37, 44, 1), w: 3 },
    { pts: run(12, 37, 43, 1), w: 3.4 },
    { pts: run(-1, 37, 41, 1), w: 3 },
    { pts: run(222, 32, 36, 1), w: 3.4 },
    { pts: run(168, 57, 80, 2), w: 5 },
    { pts: run(214, 57, 82, 2), w: 5 },
    { pts: run(244, 57, 82, 2), w: 4 },
  ]);
  columns(
    b,
    at([
      [20, 58, 8, 1.4, 9],
      [46, 56, 6, 1.3, 9],
      [72, 57, 9, 1.5, 11],
      [94, 57, 7, 1.3, 9],
      [114, 82, 8, 1.4, 9],
      [130, 82, 9, 1.4, 10],
      [27, 82, 5, 1.2, 8],
      [58, 81, 6, 1.2, 8],
      [-48, 56, 7, 1.4, 9],
      [-52, 76, 6, 1.3, 9],
      [12, 81, 5, 1.2, 8],
      [-12, 81, 5, 1.2, 8],
    ]),
  );
  columns(
    b,
    at([
      [186, 35, 9, 1.4, 9],
      [214, 35, 8, 1.4, 9],
      [240, 34, 10, 1.4, 10],
      [232, 55, 4, 1],
      [204, 55, 4, 1],
      [292, 34.5, 9, 1.3, 9],
      [316, 53, 4, 1],
    ]),
    { color: 0x6e4a80, top: 0xc088a4 },
  );
  crystals(
    b,
    at([
      [37, 57, 5, 'mint', 3],
      [64, 58, 3.4, 'violet', 5],
      [88, 80, 4, 'mint', 6],
      [108, 57, 6, 'mint', 8],
      [140, 61, 4, 'mint', 9],
      [170, 34.5, 5, 'violet', 11],
      [200, 35.5, 7, 'mint', 21],
      [228, 35.5, 6, 'violet', 14],
      [252, 36, 4, 'mint', 15],
      [312, 53, 5, 'rose', 17],
      [282, 36, 4.6, 'violet', 19],
    ]),
  );
  lamps(
    b,
    at([
      [22, 74],
      [50, 64],
      [78, 74],
      [100, 64],
      [148, 58],
      [178, 50],
      [206, 40],
      [244, 50],
      [288, 40],
      [318, 50],
    ]).map(([x, z]) => [x, z]),
  );
  flags(
    b,
    at([
      [134, 64, 0x9fe2ff, 6],
      [170, 54, 0xf0763e, 6],
      [320, 38, 0xffd76a, 6],
      [326, 50, 0xff8fb0, 6],
    ]),
  );
  for (const [d, r] of [
    [60, 60],
    [100, 60],
    [190, 58],
    [226, 60],
  ]) {
    const [x, z] = onVol(d, r);
    puffing(b, x, b.heightAt(x, z) ?? 14, z, { n: 5, h: 10, size: 1, r: 1 });
  }
  flyingDragons(b, [
    { x: -14, y: 40, z: -186, r: 20, s: 1.7, speed: 0.32, color: 0x4fc9b0 },
    { x: -78, y: 40, z: -112, r: 16, s: 1.5, speed: 0.4, phase: 2, color: 0xff8fb0, belly: 0xffe6cc },
    { x: 62, y: 38, z: -70, r: 20, s: 1.4, speed: -0.34, phase: 4, color: 0xb77ad8, belly: 0xffdfe6 },
  ]);
}
