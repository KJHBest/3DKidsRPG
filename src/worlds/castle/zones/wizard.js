// ⑤ 마법사 탑과 도서관: 빗자루 비행, 책이 계단이 되는 책장, 그림 속 나라로 가는 액자
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { getMat } from '../../../gfx/materials.js';
import * as P from '../parts.js';
import { potions, runeRings, shroomTrails } from '../glowpath.js';
import { kindMemory } from '../play/encore.js';
import { MID, TOWER } from '../layout.js';

const PURPLE = [0xc8a0ff, 0xffd86a, 0x9fe8ff];
export const FRAME_AT = { x: -82, z: -76 };

function tower(b, k, T) {
  const { x, z } = TOWER;
  const h = 26;
  k.put(
    P.wizardTower(6.4, h),
    { x, z, ry: 0.5 },
    { col: new THREE.CylinderGeometry(5.2, 6.6, h + 4, 14).translate(0, h / 2 - 2, 0), far: true },
  );
  // 허리 발코니: 방울을 타고 올라간다
  const y = k.y(x, z);
  const ring = new THREE.CylinderGeometry(7.6, 6.2, 0.9, 16);
  k.put(
    LP.merge([
      LP.paint(ring, 0xd8c8ff),
      LP.torus(7.5, 0.16, 5, 28, P.C.gold)
        .rotateX(Math.PI / 2)
        .translate(0, 0.5, 0),
    ]),
    { x, y: y + 9.4, z },
    { far: true },
  );
  T.bubbleMaker({ x: x + 11, z: z + 6, h: 12, color: 0xc8a0ff });
  b.chest({ x: x + 5.4, y: y + 9.9, z: z + 4.4, coins: 10, ry: 0.8 });
  b.coinRing(x, y + 11, z, 6.9, 10);
  k.put(
    P.cauldron(),
    { x: x + 8.5, z: z + 13 },
    { col: new THREE.CylinderGeometry(1.2, 1.4, 2.6, 9).translate(0, 1.3, 0) },
  );
  k.pool(x + 8.5, k.y(x + 8.5, z + 13) + 0.14, z + 13, 6, 0x60ffb0, 0.5);
}
/** 하늘을 도는 책들 */
function books(b) {
  const covers = [0xe0567a, 0x4a90e2, 0xf2a63c, 0x4fb488, 0x9a6ae0];
  const n = 12;
  covers.slice(0, 2).forEach((c, s) => {
    const im = new THREE.InstancedMesh(P.flyingBook(c), getMat('std'), n / 2);
    im.frustumCulled = false;
    const o = new THREE.Object3D();
    b.object(
      im,
      (dt, t) => {
        for (let i = 0; i < n / 2; i++) {
          const a = t * (0.16 + s * 0.05) + i * 1.047 + s;
          const r = 12 + Math.sin(i * 2.2 + s) * 4;
          o.position.set(
            -104 + Math.sin(a) * r,
            MID + 8 + i * 1.6 + Math.sin(t * 1.4 + i) * 0.8,
            -74 + Math.cos(a) * r * 0.7,
          );
          o.rotation.set(Math.sin(t * 2 + i) * 0.16, a + 1.57, Math.sin(t * 5 + i) * 0.22);
          o.updateMatrix();
          im.setMatrixAt(i, o.matrix);
        }
        im.instanceMatrix.needsUpdate = true;
      },
      { cull: 130 },
    );
  });
}
/** 열린 도서관: 큰 책장 앞 양탄자와 낮은 책꽂이 */
function library(b, k, T, X) {
  const at = { x: -105, z: -86 };
  X.bookStairs({ ...at, quest: 'magic' });
  k.put(
    P.tileFloor(17, 14, 1.75, (i, j) => ((i + j) % 2 ? 0x7a5cc0 : 0x8c6ed0), 7),
    { x: at.x, y: k.y(at.x, at.z + 6) + 0.07, z: at.z + 7 },
    { col: false },
  );
  const top = k.y(at.x, at.z) + 9.2;
  b.chest({ x: at.x + 3.6, y: top, z: at.z, coins: 10 });
  T.baby({ x: at.x - 4, y: top, z: at.z, color: 0xb0ff9a });
  b.coinLine([at.x - 1.6, top + 1, at.z], [at.x + 2, top + 1, at.z], 3);
  k.many(
    P.smallShelf(3),
    [
      [-117, -84, 0.6, 1.2],
      [-93.6, -87, -0.5, 1.2],
    ],
    { col: P.boxCol(4.4, 3.4, 1.2) },
  );
  for (const s of [-1, 1]) {
    k.lamp(at.x + s * 9, at.z + 5, { h: 4 });
    const c = P.candle();
    k.put(c, { x: at.x + s * 7.4, z: at.z + 2.6, s: 2 }, { col: false });
  }
}
function garden(b, k, T) {
  const shroom = [P.glowShroom(1.6, 0xb07cf0), P.glowShroom(1, 0x5fd0e0), P.glowShroom(2.4, 0xf078b8)];
  const stem = new THREE.CylinderGeometry(0.4, 0.5, 2, 6).translate(0, 1, 0);
  // 세 무리로 모아 심은 빛나는 버섯과 수정
  for (const [x, z, i, s] of [
    [-146, -44, 2, 1.3],
    [-149, -39, 0, 1.2],
    [-143, -38, 1, 1],
    [-151, -46, 1, 1.2],
    [-76, -36, 0, 1.1],
    [-73, -32, 1, 1.1],
    [-79, -31, 2, 0.7],
    [-144, -86, 2, 1],
    [-139, -90, 0, 1],
    [-148, -91, 1, 1.4],
  ])
    k.put(shroom[i], { x, z, s }, { col: stem });
  const gem = P.crystals(1.3);
  for (const [x, z, s] of [
    [-150, -62, 1.6],
    [-147, -57, 1],
    [-71, -88, 1.3],
    [-67, -84, 0.8],
    [-136, -92, 1.1],
  ]) {
    k.put({ glow: gem }, { x, z, s });
    k.pool(x, k.y(x, z) + 0.2, z, 5 * s, 0x9a70ff, 0.4);
  }
  const spell = T.memory({
    x: -96,
    z: -26,
    ry: Math.PI,
    title: '마법 주문 외우기',
    how: '반짝이는 마법진을 순서대로 밟자!',
    quest: 'magic',
  });
  kindMemory(spell);
  T.many(
    'crate',
    [
      [-114, -40],
      [-115.2, -40.8],
      [-113.6, -41.6],
    ],
    { look: 'crystal' },
  );
  T.many(
    'critter',
    [
      [-122, -48],
      [-88, -62],
    ],
    { kind: 'frog', color: 0xb48cff },
  );
  T.many('butterflies', [[-140, -50]], { colors: PURPLE });
  T.many(
    'bush',
    [
      [-100, -36],
      [-86, -44],
      [-84, -42],
    ],
    { color: 0x6a4ab8, top: 0xb08cf0, berry: 0x9fe8ff },
  );
  b.enemy({ x: -112, z: -56, range: 5, axis: 'x', color: 0x6a4ab8 });
}

export function wizard({ b, k, T, X, ride }) {
  b.zone({ id: 'wizard', name: '마법사 탑', x: -108, z: -62, r: 40, icon: 'sparkle', color: 0xc8a0ff });
  tower(b, k, T);
  books(b);
  library(b, k, T, X);
  garden(b, k, T);
  shroomTrails(k);
  runeRings(b, X);
  potions(b, k);
  const broom = ride.vehicle({ kind: 'broom', x: -92, z: -54, ry: 1.2, quest: 'magic', zone: { x: -112, z: -60, r: 40 }, ceil: 24 });
  const rings = [
    [-104, 17, -46],
    [-117, 21, -44],
    [-134, 25, -48],
    [-144, 27, -62],
    [-138, 26, -78],
    [-122, 24, -80],
    [-108, 20, -66],
    [-96, 15, -60],
  ];
  X.mountRace({
    mounts: [broom],
    x: -95,
    z: -46.5,
    rings,
    r: 3,
    time: 70,
    title: '빗자루 비행 시험',
    how: '빗자루가 태워 줄게! 점프를 꾹 누르면 위로, 하늘 고리를 지나자!',
    color: 0xb48cff,
  });
  b.checkpoint({ x: -72, z: -51, yaw: Math.PI / 2, name: '마법사 탑' });
  b.npc({
    x: -80,
    z: -46,
    ry: -1.4,
    name: '마법사 수리수리',
    color: 'purple',
    lines: [
      '쉿! 도서관의 큰 책을 콩 건드려 봐. 깜짝 놀랄걸?',
      '책장 꼭대기에 아기 슬라임이 숨어 있단다.',
      '물결치는 그림도 있어. 그냥 걸어 들어가면 돼!',
      '빗자루는 점프를 꾹 누르면 하늘로 올라간단다.',
    ],
  });
}
