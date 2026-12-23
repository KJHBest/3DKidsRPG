// ⑧ 대포 성벽: 대포에 올라 심술 구름을 쏘고, 포탄 볼링을 하고, 별똥별 대포로 언덕까지 날아간다
import * as THREE from 'three';
import * as P from '../parts.js';
import { HILL, RAMP } from '../layout.js';

const Y = RAMP.y;

function walls(k) {
  const wall = P.brickWall(12, 3.4, 2, { bw: 2.2, bh: 1.1, seed: 3 });
  const teeth = P.merlons(12, { step: 2.4, d: 1 });
  // 구름바다 쪽 성벽. 대포 앞은 낮게 튼다
  for (const [x, z, ry] of [
    [-117, -172, 0],
    [-83, -172, 0],
    [-125, -164, 1.57],
    [-125, -151, 1.57],
  ]) {
    k.put(wall, { x, y: Y - 1, z, ry }, { col: P.boxCol(12, 3.4, 2), far: true });
    k.put(teeth, { x, y: Y + 2.4, z, ry }, { col: false, far: true });
  }
  k.put(P.balustrade(20), { x: -100, y: Y, z: -173 }, { col: P.boxCol(20, 1.3, 0.8), far: true });
  k.put(
    P.tileFloor(26, 22, 2.2, (i, j, r) => (r() < 0.3 ? 0x7a82b8 : r() < 0.6 ? 0x969ed0 : 0xb8bee6), 9),
    { x: -100, y: Y + 0.05, z: -158 },
    { col: false },
  );
  for (const s of [-1, 1])
    k.flag(-100 + s * 11, -171, { h: 9, y: Y, color: s < 0 ? 0xf0568a : 0x6f8af0, len: 4.4, far: true });
}
/** 무너진 아치와 막사 */
function camp(k) {
  k.put(P.ruinArch(6, 9), { x: -76, z: -146, ry: 1.3 }, { far: true });
  k.put(P.ruinArch(5, 6.6), { x: -121, z: -132, ry: 0.5 }, { far: true });
  k.put(
    P.pavilion(3.4, 6.4, 0x4a5fc8, 0xfff0e2),
    { x: -118, z: -142, ry: 0.9 },
    { col: new THREE.CylinderGeometry(2.8, 3.2, 4, 10).translate(0, 2, 0), far: true },
  );
  k.many(
    P.cannonballs(),
    [
      [-91, -168, 0.3, 1.2],
      [-109, -168, 1.4, 1.2],
      [-113, -136, 0.8, 1.4],
    ],
    { col: P.boxCol(2.4, 1.8, 2.2) },
  );
  k.many(P.weaponRack(), [[-113, -145, 1.2, 1.3]], { col: P.boxCol(2.4, 1.4, 0.7) });
  for (const [x, z] of [
    [-86, -164],
    [-114, -160],
    [-84, -140],
    [-116, -148],
  ])
    k.lamp(x, z, { h: 4 });
}

export function rampart({ b, k, T, X, ride }) {
  b.zone({ id: 'rampart', name: '대포 성벽', x: RAMP.x, z: RAMP.z, r: 36, icon: 'target', color: 0x9fb0ff });
  walls(k);
  camp(k);
  X.cloudCannon({ x: -100, y: Y, z: -160, quest: 'cannon' });
  T.bowling({
    x: -90,
    z: -132,
    ry: Math.PI / 2 + 0.2,
    title: '포탄 볼링',
    how: '포탄을 콩 쳐서 병정들을 쓰러뜨리자!',
    coins: 15,
  });
  ride.cannon({
    id: 'starcannon',
    label: '별똥별 대포',
    x: -82,
    z: -156,
    to: [HILL.x - 27, HILL.z + 12],
    apex: 22,
    coins: 10,
    quest: 'ride',
  });
  T.many(
    'crate',
    [
      [-122, -152],
      [-121, -153.4],
      [-120.6, -151],
    ],
    { look: 'barrel' },
  );
  T.many(
    'torch',
    [
      [-88, -138],
      [-108, -132],
    ],
    { any: true, coins: 2 },
  );
  T.drum({ x: -112, z: -152, n: 0, color: 0xc8487e });
  b.npc({
    x: -88,
    z: -148,
    ry: 0.6,
    name: '포병 뻥이',
    color: 'red',
    lines: [
      '저기 심술 구름들 보이지? 대포에 올라타 봐!',
      '구름을 겨누고 있으면 저절로 뻥! 하고 나가.',
      '맞은 구름은 하얗고 착한 구름이 돼!',
    ],
  });
  b.enemy({ x: -72, z: -136, range: 4, axis: 'x', color: 0x5a62b8 });
  b.enemy({ x: -104, z: -128, range: 5, axis: 'x', color: 0x5a62b8 });
  b.chest({ x: -121, z: -168, coins: 10, ry: 0.8 });
  b.heart(-60, null, -132);
}
