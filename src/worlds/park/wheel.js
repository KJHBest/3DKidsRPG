// 대관람차 언덕: 공원의 얼굴. 내려올 때는 무지개 미끄럼틀이나 짚라인
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { avenue, benches, groves, lamps, planters } from './decor.js';
import { star } from './shapes.js';
import { HILL, ROADS } from './layout.js';

/** 관람차 한가운데서 웃는 별님. 멀리서도 보이는 공원의 얼굴이다 */
function starFace(b) {
  const parts = [star(5.6, 1.6, 0xffd23f)];
  for (const x of [-1, 1]) {
    parts.push(
      LP.ico(0.5, 1, 0x4a2f6a)
        .scale(1, 1.5, 0.5)
        .translate(x * 1.2, 0.7, 1.05),
    );
    parts.push(
      LP.ico(0.55, 1, 0xff8f9f)
        .scale(1, 0.6, 0.4)
        .translate(x * 2.2, -0.5, 1),
    );
  }
  parts.push(LP.paint(new THREE.TorusGeometry(0.8, 0.17, 5, 10, Math.PI).rotateZ(Math.PI), 0x4a2f6a).translate(0, -0.3, 1.1));
  const face = LP.merge(parts);
  const y = HILL.y + 23 + 3.5;
  for (const side of [1, -1]) {
    const m = b.mesh(face, 'softglow', false);
    m.position.set(HILL.x, y, HILL.z + side * 4.4);
    b.object(
      m,
      (dt, t) => {
        m.rotation.set(0, side < 0 ? Math.PI : 0, Math.sin(t * 0.8) * 0.16);
        m.scale.setScalar(1 + Math.sin(t * 1.6) * 0.03);
      },
      { cull: 520 },
    );
  }
}

export function buildWheel(b) {
  const T = b.toy;
  const wheel = b.ride.ferrisWheel({
    id: 'ferris',
    label: '별님 대관람차',
    x: HILL.x,
    z: HILL.z,
    ry: 0,
    r: 23,
    n: 16,
    period: 52,
    color: 0x2fb4c8,
    trim: 0xffd257,
    frame: 0x5f55c8,
    cabins: [0xff7f9f, 0xffb060, 0xffe06a, 0x8fdc9a, 0x7fcaf6, 0xb79bff],
    quest: 'ride',
    landmark: true,
  });
  wheel.far = 420; // 공원의 얼굴: 입구에서도, 가벼운 화질에서도 늘 보인다
  starFace(b);
  b.ride.slide({
    id: 'rainbow',
    label: '무지개 미끄럼틀',
    style: 'rainbow',
    path: [
      [13, 13, -52],
      [14.5, 12.7, -43],
      [16.5, 10.6, -32],
      [13, 7.4, -21],
      [12, 4, -10],
      [14.5, 1.4, -1],
      [16.5, 0.7, 7],
      [17, 0.6, 12],
    ],
    coins: 12,
    quest: 'ride',
  });
  b.ride.rail({
    id: 'zip',
    label: '언덕 짚라인',
    car: 'zip',
    mode: 'oneway',
    path: [
      [-17.5, null, -66],
      [-40, 13, -40],
      [-64, null, 2],
    ],
    coins: 10,
    quest: 'ride',
  });
  avenue(b, ROADS[1].pts, { every: 11, off: 6 });
  lamps(
    b,
    [
      [-15.5, -50],
      [15.5, -72],
      [-12, -75.5],
      [12, -75.5],
    ].map(([x, z]) => ({ x, z, ry: Math.atan2(-(z - HILL.z), x) + Math.PI })),
    0xe88fb4,
  );
  planters(
    b,
    [
      [-9, -46.5],
      [9, -46.5],
      [-16.4, -57],
      [16.6, -61],
    ],
    0xffe0a0,
  );
  benches(b, [
    [-6, -78, Math.PI],
    [6, -78, Math.PI],
  ]);
  T.bell({ x: -10.5, z: -48.8, ry: 0.5 });
  T.firework({ x: 17, z: -67, id: 'hillfw' });
  T.many('pinwheel', [
    [-6.6, -24],
    [6.6, -24],
    [-6.6, -8],
    [6.6, -8],
  ]);
  T.butterflies({ x: -26, z: -28 });
  T.many(
    'bush',
    [
      [-20, -30],
      [-24, -33],
      [26, -40],
      [29, -38],
      [-33, -62],
      [-35, -66],
    ],
    { flowers: true },
  );
  T.critter({ x: 34, z: -70, kind: 'bunny' });
  T.critter({ x: -30, z: -84, kind: 'squirrel' });
  groves(b, 'topiary', [[0, -88, 12, 5]], { scale: [0.9, 1.5] });
  groves(
    b,
    'flower',
    [
      [-14, -30, 9, 12],
      [22, -34, 9, 10],
      [-24, -52, 8, 8],
      [26, -60, 8, 8],
      [0, -92, 16, 14],
    ],
    { gap: 1.6, scale: [0.8, 1.6] },
  );
  groves(b, 'cotton', [
    [-34, -40, 10, 4],
    [34, -52, 8, 3],
    [30, -88, 9, 4],
  ]);
  groves(b, 'lilac', [
    [-32, -86, 9, 4],
    [36, -28, 7, 3],
  ]);
  b.sign({ x: 6.6, z: -45, text: '아래로 슝! 무지개 미끄럼틀이 있어!', icon: 'ride' });
}
