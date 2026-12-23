// 별바라기 천문대: 큰 돔과 도는 별 고리, 망원경, 별똥별 받기. 남쪽 비탈을 올라 별자리 광장으로.
import { encore } from '../castle/play/encore.js';
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { Telescope } from './wishes.js';
import { lathe, puffTree, plant, starFlowers, lampRow, starGeo, blob } from './shapes.js';
import { offRoad } from './paint.js';

const { merge, place, cyl, ico, torus, bevelBox, box } = LP;
const DOME = { x: 23, z: -96 };

/** 돔 건물. 갈라진 지붕 사이로 큰 망원경이 나와 있다 */
function dome(b) {
  const y = b.heightAt(DOME.x, DOME.z);
  const shellGeo = (a0, len, c) =>
    LP.paint(new THREE.SphereGeometry(7.4, 16, 8, a0, len, 0, Math.PI / 2), c, { top: 0x9fb0ff, topMix: 0.7, jitter: 0.04 });
  const parts = [
    cyl(9.6, 10.3, 0.7, 18, 0xffe9bf),
    cyl(8.6, 9, 0.6, 18, 0xffcf5e).translate(0, 0.7, 0),
    lathe(
      [
        [7.9, 1.3],
        [7.7, 6.6],
        [8.2, 6.9],
        [8.2, 7.6],
        [7.5, 7.7],
      ],
      18,
      0xfff4e0,
    ),
    shellGeo(0.62, 5.6, 0x4757c4).translate(0, 7.6, 0),
    ...Array.from({ length: 9 }, (_, i) =>
      place(merge([bevelBox(0.9, 4.9, 0.5, 0.12, 0xffcf5e), cyl(0.75, 0.55, 0.4, 8, 0xffcf5e).translate(0, 4.9, 0)]), {
        x: Math.sin(i * 0.698 + 0.35) * 7.95,
        y: 1.3,
        z: Math.cos(i * 0.698 + 0.35) * 7.95,
        ry: i * 0.698 + 0.35,
      }),
    ),
    ...Array.from({ length: 9 }, (_, i) =>
      place(
        merge([cyl(0.95, 0.95, 0.24, 12, 0xffcf5e), cyl(0.75, 0.75, 0.3, 12, i % 2 ? 0x8fe0ff : 0xffd0a8)]).rotateX(Math.PI / 2),
        { x: Math.sin(i * 0.698) * 7.75, y: 4.2, z: Math.cos(i * 0.698) * 7.75, ry: i * 0.698 },
      ),
    ),
    // 망원경 몸통
    place(
      merge([
        cyl(1.9, 1.5, 9, 14, 0xfff4e0),
        cyl(2.25, 2.0, 1.5, 14, 0xff9f8a).translate(0, 8, 0),
        torus(1.85, 0.2, 5, 18, 0xffcf5e)
          .rotateX(Math.PI / 2)
          .translate(0, 5, 0),
        cyl(1.95, 1.95, 0.08, 14, 0xbfeaff).translate(0, 9.5, 0),
      ]),
      { x: 1.2, y: 9, z: 0, rz: -0.85 },
    ),
  ];
  b.prop(merge(parts), { ...DOME, y, ry: 2.3 }, { far: true });
  // 지붕 위에서 도는 별 고리(혼천의)
  const top = new THREE.Vector3(DOME.x, y + 21, DOME.z);
  const rings = [
    [5.6, 0xffcf5e, 0.4],
    [4.6, 0xffe9bf, -0.55],
    [3.6, 0xff9f8a, 0.8],
  ].map(([r, c, sp], i) => {
    const planet = [0x8fd4ff, 0xffb0a0, 0xa8ecc0][i];
    const m = b.mesh(
      merge([
        torus(r, 0.15, 5, 34, c),
        ico(0.62 - i * 0.08, 1, planet).translate(r, 0, 0),
        ico(0.3, 1, 0xfff0b0).translate(-r, 0, 0),
      ]),
      'std',
    );
    m.position.copy(top);
    b.object(m, (dt, t) => m.rotation.set(1.1 + i * 0.6 + Math.sin(t * 0.2) * 0.2, t * sp, t * sp * 0.6));
    return m;
  });
  const sun = b.mesh(starGeo(1.5, 0.7, 0xffe27a), 'glow', false);
  sun.position.copy(top);
  b.object(sun, (dt, t) => (sun.rotation.y = t * 0.7));
  return rings;
}
/** 태양계 가로등: 막대 위의 행성 */
const planetPost = (c, ring) =>
  merge([
    cyl(0.6, 0.8, 0.4, 8, 0xffe9bf),
    cyl(0.12, 0.16, 2.6, 6, 0xffcf5e),
    blob(0.85, 0, 3.4, 0, c, { detail: 2, rough: 0.01 }),
    ring ? place(torus(1.35, 0.13, 4, 18, 0xfff0c4), { y: 3.4, rx: 1.2 }) : null,
  ]);
/** 책 더미와 지구본 */
const books = () =>
  merge(
    [
      [0xff8f86, 0],
      [0x5fb8e8, 0.3],
      [0xffc35c, -0.2],
      [0x8fd8a8, 0.15],
    ].map(([c, r], i) =>
      place(merge([bevelBox(1.5, 0.34, 1.1, 0.05, c), box(1.36, 0.22, 1.14, 0xfffaf0).translate(0.06, 0.06, 0)]), {
        y: i * 0.34,
        ry: r,
      }),
    ),
  );

export function buildObservatory(b) {
  dome(b);
  b.toy.kit.boot();
  b.toy.kit.add(
    new Telescope(
      b.toy.kit,
      b.toy.kit.at({
        x: -27,
        z: -111,
        ry: 1.4,
        coins: 6,
        views: [
          { from: [-60, 74, -120], look: [-235, 122, -330], say: '고리 두른 분홍 행성이야! 누가 살고 있을까?' },
          { from: [70, 60, -20], look: [128, 14, -50], say: '고래 바다가 한눈에 보여! 고래도 쿨쿨 자네.' },
          { from: [-30, 70, 110], look: [30, 10, 20], say: '별 마을이다! 관람차가 빙글빙글 돌아.' },
          { from: [30, 62, -130], look: [0, 44, -205], say: '저기가 소원의 나무야! 등불이 반짝여.' },
        ],
      }),
    ),
  );
  const stars = b.toy.catchFalling({
    x: -22,
    z: -99.5, // 시작 발판은 평평한 광장 안쪽에(남쪽은 비탈이라 턱이 진다)
    ry: Math.PI,
    r: 7,
    items: ['star'],
    title: '별똥별 받기',
    how: '떨어지는 별똥별을 받아 줘!',
    quest: 'play',
    fieldY: b.heightAt(-22, -92),
  });
  encore(stars, { rush: (game, toy, dt) => (toy.gap -= dt * 0.8) });
  const navy = puffTree({ h: 6.4, r: 2, color: 0x3a56c8, top: 0xb4c8ff, seed: 31, trunk: 0x5a4a8a });
  const gold = puffTree({ h: 4.8, r: 1.6, color: 0xffb84e, top: 0xfff0a8, seed: 32, trunk: 0x5a4a8a });
  plant(
    b,
    [navy, gold],
    [
      [-34, -99, 1, 0],
      [-36, -94, 0.85, 1],
      [-33.5, -84, 0.9, 0],
      [-12, -62, 0.9, 1],
      [-17, -58, 1, 0],
      [12, -60, 0.9, 0],
      [35, -82, 1, 0],
      [36.5, -77, 0.8, 1],
      [31, -112, 0.9, 0],
      [26.5, -117, 0.85, 1],
      [-14, -126, 1, 0],
      [-18, -122.5, 0.8, 1],
      [14, -127, 1, 0],
      [18, -124, 0.8, 1],
    ],
  );
  [
    [-9.5, -121, 0xff9f8a, 1],
    [9.5, -121, 0x8fd4ff, 0],
    [-13.5, -108, 0xa8ecc0, 0],
    [13.5, -108, 0xd0b0ff, 1],
  ].forEach(([x, z, c, r], i) => b.prop(planetPost(c, r), { x, z, ry: i }));
  b.prop(books(), { x: 13, z: -90, ry: 0.4 });
  b.prop(books(), { x: 12, z: -86.6, ry: 1.7, s: 0.8 });
  const bed = starFlowers({ n: 11, r: 1.4, colors: [0xffe27a, 0xbfd0ff, 0xffffff], stem: 0x3f58b8, seed: 7 });
  b.scatter(
    bed,
    [
      [5.5, -66],
      [-5.5, -70],
      [5.5, -82],
      [-6, -90],
      [-15, -100],
      [15, -103],
      [-29, -72],
      [8, -127],
      [-7, -127],
      [20, -80],
    ]
      .filter(([x, z]) => offRoad(x, z, 0.8))
      .map(([x, z], i) => ({ x, z, ry: i, s: 0.9 + (i % 3) * 0.2 })),
    { far: 92 },
  );
  b.grass({
    area: [-38, -130, 38, -54],
    count: 900,
    color: 0x34449c,
    tip: 0xa8c0ff,
    h: 0.42,
    seed: 12,
    ok: (x, z) =>
      offRoad(x, z) &&
      Math.abs(x) > 4.5 &&
      Math.hypot(x, z + 114) > 13 &&
      Math.hypot(x + 22, z + 92) > 9 &&
      Math.hypot(x - DOME.x, z - DOME.z) > 11,
  });
  lampRow(
    b,
    [
      [4.4, -60, 0],
      [-4.4, -68, 3.14],
      [4.4, -76, 0],
      [-4.4, -86, 3.14],
      [4.4, -95, 0],
    ],
    { color: 0x4a4aa0 },
  );
  b.toy.spinner({ x: 28, z: -78, r: 2.3, title: '별자리 돌림판' });
  b.toy.many(
    'lantern',
    [
      [-3.6, -127.5],
      [3.6, -127.5],
    ],
    { any: true, group: 'gatestars', glow: 0xffe27a },
  );
  b.toy.many(
    'pot',
    [
      [13.8, -99],
      [14.6, -101.4],
    ],
    { look: 'crystal' },
  );
  b.npc({
    x: -4.8,
    z: -96,
    ry: 0.4,
    name: '별박사 아롱',
    color: 'night',
    outfit: { hat: 'wizard', face: 'glasses' },
    lines: ['광장의 별 셋은 불, 물, 얼음 별이야.', '같은 색 코인을 먹고 하나씩 깨우면 별 계단이 나타나!'],
  });
  b.checkpoint({ x: 5, z: -99, name: '천문대' });
  b.checkpoint({ x: 7.4, z: -124.5, name: '별자리 광장' });
  b.heart(17, undefined, -84);
  b.chest({ x: 33, z: -93, ry: -1.6, coins: 10 });
  b.enemy({ x: 14, z: -72, range: 3, axis: 'x', color: 0x9a6fd0 });
  b.coinLine([0, -62], [0, -90], 6);
  b.coinLine([-13, -64], [-26, -76], 4);
}
