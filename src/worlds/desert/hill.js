// 고래뼈 언덕(시작): 뼈 아치 사이로 온 사막이 내려다보인다
import * as P from './props.js';
import { rubble } from './rocks.js';
import { ZONES } from './layout.js';
import { flag, palms, tent } from './util.js';

const { C } = P;
const Q = ZONES.hill;

export function buildHill(b) {
  // 언덕 꼭대기를 감싸는 갈비뼈: 카메라가 지나갈 만큼 높고 넓다
  b.prop(P.ribs({ n: 4, w: 13, h: 13.5, gap: 4.4 }), { x: 0, z: 141, dy: -0.6 }, { far: true });
  b.wall(-12.6, 12, 134, 1.6, 9, 15);
  b.wall(12.6, 12, 134, 1.6, 9, 15);

  tent(b, -23, 146, 2.2, { r: 3.4, h: 5, a: C.teal, b: C.cream });
  flag(b, -9.5, 121, { h: 7.5, c: C.ruby });
  flag(b, 9.5, 121, { h: 7.5, c: C.teal });
  palms(b, [
    [18, 143, 8, 1],
    [22, 139, 6, 3],
    [-26, 128, 7, 4],
  ]);
  b.prop(rubble({ r: 3, n: 7, seed: 4 }), { x: 24, z: 126 });
  b.prop(rubble({ r: 2.6, n: 6, seed: 9 }), { x: -20, z: 119 });
  b.prop(P.carpet(3.2, 4.6, C.ruby, C.gold, C.teal), { x: -17, z: 137, ry: 0.5, dy: 0.02 }, { collide: false });

  // 언덕에서 천막 지붕 위를 스치고, 광장을 가로질러 오아시스 물가를 따라 시장 서쪽에 내린다
  const rope = (x, z, up) => [x, b.heightAt(x, z) + up, z];
  const zip = b.ride.rail({
    id: 'zip',
    label: '언덕 짚라인',
    car: 'zip',
    mode: 'oneway',
    path: [
      rope(17, 124, 4.4),
      [29, 15, 104],
      [29, 12, 82],
      [23.5, 9.4, 58],
      [12.5, 7.6, 42.5],
      [-12, 6.6, 41.8],
      rope(-28, 39.5, 3.8),
    ],
    speed: 15,
    quest: 'ride',
  });
  // 줄을 따라 놓인 동전 아치 셋: 가운데를 쏙 지나간다
  const { track } = zip;
  const F = { p: new b.THREE.Vector3(), t: new b.THREE.Vector3(), u: new b.THREE.Vector3(), x: new b.THREE.Vector3() };
  for (const k of [0.34, 0.56, 0.8]) {
    track.at(track.len * k, F);
    const side = F.x.setY(0).normalize();
    for (let i = 0; i < 7; i++) {
      const a = (i / 6) * Math.PI;
      const w = Math.cos(a) * 1.55;
      b.coin(F.p.x + side.x * w, F.p.y - 2.3 + Math.sin(a) * 1.5, F.p.z + side.z * w);
    }
  }

  const T = b.toy;
  T.photoSpot({ x: -9.5, z: 127, ry: 0, friends: [0xff8fb8, 0xffd34d, 0x8fd8ff] });
  T.many(
    'pot',
    [
      [-14.5, 131.5],
      [-15.8, 132.4],
      [-14.4, 133.2],
      [13.8, 134.5],
      [15, 133.4],
    ],
    {},
  );
  T.bell({ x: 9.5, z: 129.5, ry: -0.5, color: C.gold });
  T.many(
    'pinwheel',
    [
      [-6, 123],
      [6, 123],
    ],
    { h: 2.2 },
  );
  T.many(
    'bush',
    [
      [25, 141.5],
      [-29, 132],
      [-8, 104],
      [7, 101],
    ],
    { color: 0x8fae5a, top: 0xd6dc84, berry: C.rubyHi },
  );
  T.critter({ x: 12, z: 112, kind: 'mouse', color: 0xe9b06a });
  b.npc({
    x: 5,
    z: 137,
    ry: -0.5,
    name: '모래콩 상인',
    color: 'orange',
    outfit: { hat: 'straw', back: 'backpack' },
    lines: ['어서 와! 저 멀리 뾰족한 게 태양 피라미드야.', '바쁘지 않으면 사막 곳곳에서 실컷 놀다 가!'],
  });
  b.sign({ x: -5.2, z: 117, text: '아래로 쭉 가면 오아시스 시장! 옆길로 새도 재미있어.', icon: 'flag' });
  b.checkpoint({ x: 3.4, z: 125, yaw: 0, name: Q.name });
  b.coinLine([0, 139], [1, 122], 6);
  b.coinLine([-0.5, 114], [-4.6, 98], 5);
  b.coinLine([-4, 92], [0, 78], 5);
}
