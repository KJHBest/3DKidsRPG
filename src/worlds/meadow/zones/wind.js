// 바람 언덕: 열기구, 무지개 미끄럼틀, 짚라인, 민들레 씨앗 비행, 하늘에 뜬 연
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import * as Town from '../model/town.js';
import { dandelions } from '../play/seeds.js';
import { blooms, boulders, reserve, reserveTrack, trees, tulipRows } from '../tools.js';
import { DOCK } from './cloud.js';
import { windmill } from './village.js';

const SLIDE = [
  [-80, null, 132],
  [-79.4, 22, 123],
  [-86, 18.4, 113.6],
  [-97, 15, 111],
  [-108, 11.6, 110.6],
  [-117, 8.6, 106],
  [-122.6, 6, 98.6],
  [-125.4, 4.9, 91],
  [-126, 4.6, 85],
];

export function buildWind(b) {
  const T = b.toy;
  b.zone({ id: 'wind', name: '바람 언덕', x: -78, z: 144, r: 34, icon: 'flag', color: 0xa9e6ff });
  windmill(b, -94, 154, 0.7, 1.9, 'mill2');
  windmill(b, -101, 143, 1.1, 1.3, 'mill2');
  T.lever({ x: -88, z: 149, link: 'mill2', repeat: true, hint: '손잡이를 콩! 풍차가 바람을 일으켜.' });
  b.ride.balloon({
    id: 'balloon',
    label: '바람 열기구',
    x: -64,
    z: 156,
    ry: Math.PI,
    to: DOCK,
    speed: 2.6,
    colors: [0xff7f73, 0xfff1d6, 0xffd45c, 0xfff1d6, 0x8fd3f0, 0xfff1d6],
    quest: 'ride',
  });
  reserve(-64, 156, 5);
  b.ride.slide({ id: 'slide', label: '무지개 미끄럼틀', style: 'rainbow', coins: 12, path: SLIDE, quest: 'ride' });
  b.ride.rail({
    id: 'zip',
    label: '마을 짚라인',
    car: 'zip',
    mode: 'oneway',
    path: [
      [-51, null, 125],
      [-22, null, 92],
    ],
    coins: 8,
  });
  reserve(-51, 125, 4);
  reserveTrack(SLIDE, 4);
  dandelions(
    b,
    [
      [-72, 134.5, 3.4],
      [-90, 137, 2.8],
      [-78, 160, 3.8],
    ],
    [0.55, -0.85],
  );
  [
    [-72, 134.5],
    [-90, 137],
    [-78, 160],
  ].forEach(([x, z]) => reserve(x, z, 2.6));
  kites(b);
  T.windmillFan({ x: -58, z: 147, up: true });
  T.windmillFan({ x: -53, z: 143, up: true, len: 11, power: 12 });
  b.coinRing(-58, b.heightAt(-58, 147) + 7, 147, 1.4, 6);
  b.coinRing(-53, b.heightAt(-53, 143) + 10, 143, 1.4, 6);
  T.many(
    'pinwheel',
    [
      [-68.6, 145],
      [-88.6, 140.6],
      [-87, 145.6],
      [-60, 131],
      [-46, 124],
      [-34, 128.6],
    ],
    { h: 2.2 },
  );
  T.baby({ x: -97.5, z: 159, hat: 3 });
  T.many(
    'bush',
    [
      [-96, 157],
      [-98.6, 156.4],
      [-49, 133.4],
      [-40, 119],
    ],
    { flowers: true },
  );
  T.many(
    'critter',
    [
      [-84, 154],
      [-48, 133],
    ],
    { kind: 'bunny' },
  );
  T.drum({ x: -68, z: 147.6, n: 4 });
  T.ball({ x: -75, z: 150, look: 'beach' });
  T.photoSpot({ x: -84.5, z: 136.5, ry: 2.4 });
  b.npc({
    x: -72.6,
    z: 151.4,
    ry: 0.4,
    name: '산들이',
    color: 'sky',
    outfit: { back: 'scarf' },
    lines: [
      '바람 언덕에 온 걸 환영해!',
      '민들레를 콩 치면 씨앗을 잡고 날 수 있어.',
      '열기구를 타면 구름 섬에 갈 수 있대!',
    ],
  });
  b.sign({ x: -27, z: 118.6, ry: 0.8, text: '바람 언덕 가는 길. 열기구와 미끄럼틀이 있어!' });
  b.checkpoint({ x: -72, z: 140, name: '바람 언덕', yaw: -0.7 });
  b.chest({ x: -108, z: 152, ry: 1, coins: 12 });
  b.coinLine([-10, 123], [-40, 126], 7);
  b.coinLine([-50, 130], [-70, 142], 6);
  b.enemy({ x: -36, z: 134, range: 3, color: 0x9a77d6 });
  blooms(b, [
    [-60, 120, 4.8, 3, 0.4],
    [-57, 118, 3.4, 0, 0.2],
    [-88, 164, 5, 1, 2.8],
    [-110, 128, 4, 4, 1.8],
  ]);
  boulders(b, [
    [-66, 126, 1.4],
    [-108, 146, 1.6],
    [-50, 151, 1.5],
    [-30, 111, 1.1],
  ]);
  trees(b, [
    [-40, 142, 0, 1.8],
    [-36, 146, 2, 1.6],
    [-52, 110, 2, 1.7],
    [-116, 140, 1, 1.9],
    [-70, 164, 3, 1.8],
  ]);
  tulipRows(b, [-66, 110, -54, 116], { seed: 31, colors: [0xfff3e2, 0xc9a8f5, 0xffa9b8] });
}

/** 언덕 말뚝에 묶여 하늘에서 춤추는 연들 */
function kites(b) {
  const list = [
    [-70, 158, 16, 0xff7f73, 0xfff1d6],
    [-86, 131, 19, 0xffd45c, 0xff9db0],
    [-56, 136, 14, 0x8fd3f0, 0xffffff],
    [-98, 150, 22, 0xc9a8f5, 0xffe07a],
  ];
  list.forEach(([x, z, h, c1, c2], i) => {
    const y = b.heightAt(x, z);
    b.prop(
      LP.merge([LP.cyl(0.12, 0.16, 1, 5, 0xa9744c), LP.place(LP.ico(0.22, 0, c1), { y: 1.05 })]),
      { x, z },
      { collide: false },
    );
    const g = new THREE.Group();
    const k = b.mesh(LP.place(Town.kite(c1, c2), { s: 1.7 }), 'std', false);
    const line = new THREE.Line(
      new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3)),
      new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }),
    );
    line.frustumCulled = false;
    g.add(k, line);
    g.position.set(x, y, z);
    b.object(
      g,
      (dt, t) => {
        const a = t * 0.5 + i * 2;
        k.position.set(6 + Math.sin(a) * 4, h + Math.sin(a * 1.7) * 1.6, -7 + Math.cos(a * 0.8) * 3);
        k.rotation.set(-0.5, Math.sin(a) * 0.3, Math.sin(a * 1.3) * 0.35);
        const p = line.geometry.attributes.position;
        p.setXYZ(0, 0, 1, 0);
        p.setXYZ(1, k.position.x * 0.55, k.position.y * 0.42, k.position.z * 0.55);
        p.setXYZ(2, k.position.x, k.position.y, k.position.z);
        p.needsUpdate = true;
      },
      { cull: 200 },
    );
  });
}
