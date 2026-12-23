// 구역 4 나비 온실과 꽃 정원: 고치 다섯을 깨워 무지개 꽃을 피운다
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { P, TAU, limb } from './shape.js';
import { rafflesia } from './blooms.js';
import { elephantEar, flowerPatch, heliconia } from './plants.js';
import { Cocoon, RainbowFlower } from './wildlife.js';
import { butterflies } from './life.js';
import { LEAF, SOFT, keep } from './kit.js';

export const DOME = { x: -112, z: 100, r: 14 };

/** 유리 온실: 둥근 살대 + 유리 조각. 동서남북 문이 뚫려 있다 */
function dome(b) {
  const { x, z, r } = DOME;
  const y = b.heightAt(x, z);
  const frame = [];
  const glass = [];
  const at = (a, e) => [Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r * 0.92 + 3, Math.sin(a) * Math.cos(e) * r];
  const N = 16;
  const door = (i) => i % 4 === 0 || i % 4 === 3;
  const o = { sides: 5, seg: 8, top: 0xffffff };
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.5) / N) * TAU;
    frame.push(
      limb(
        [0, 0.35, 0.8, 1.25, 1.5].map((e) => at(a, e)),
        0.2,
        0.12,
        0xfff3d8,
        o,
      ),
    );
    frame.push(LP.cyl(0.26, 0.34, 3.1, 6, 0xfff3d8).translate(Math.cos(a) * r, 0, Math.sin(a) * r));
    const a2 = a + TAU / N;
    const quad = (e0, e1) => {
      const [p, q, s, t] = [at(a, e0), at(a2, e0), at(a, e1), at(a2, e1)];
      glass.push(...p, ...s, ...q, ...q, ...s, ...t);
    };
    if (!door(i + 1)) {
      const [p, q] = [at(a, 0), at(a2, 0)];
      const [p0, q0] = [
        [p[0], 0.8, p[2]],
        [q[0], 0.8, q[2]],
      ];
      glass.push(...p0, ...p, ...q0, ...q0, ...p, ...q);
      const m = [(p[0] + q[0]) / 2, (p[2] + q[2]) / 2];
      frame.push(
        LP.place(LP.box(5.6, 0.8, 0.5, 0xf6c0a0, { top: 0xffe0c8 }), { x: m[0], z: m[1], ry: Math.atan2(m[0], m[1]) }),
      );
      b.wall(x + m[0], y, z + m[1], 5.6, 3, 0.5, Math.atan2(m[0], m[1]));
    }
    quad(0.02, 0.42);
    if (i % 2) quad(0.42, 0.85);
  }
  for (const e of [0, 0.42, 0.85]) {
    const c = Math.cos(e) * r;
    frame.push(
      LP.torus(c, 0.14, 5, 32, e ? 0xfff3d8 : P.gold)
        .rotateX(Math.PI / 2)
        .translate(0, Math.sin(e) * r * 0.92 + 3, 0),
    );
  }
  frame.push(
    LP.torus(3.1, 0.3, 6, 16, P.gold)
      .rotateX(Math.PI / 2)
      .translate(0, r * 0.92 + 2.6, 0),
  );
  b.prop(LP.merge(frame), { x, y, z }, { collide: false, far: true });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(glass, 3));
  b.prop(LP.paint(g, 0xc8f4ff, { jitter: 0.05 }), { x, y, z }, { mat: 'glass', collide: false, cast: false });
}

/** 물결치는 색띠 꽃밭 */
function stripes(b) {
  const colors = [
    [0xff5f7e, 0xffc0cc],
    [0xffa03c, 0xffe0a0],
    [0xffdc4d, 0xfff8c0],
    [0xf07ae0, 0xffd0f8],
    [0x9a7af0, 0xe0d0ff],
  ];
  const looks = colors.map(([color, top], i) => flowerPatch({ seed: i + 9, n: 12, rad: 1.5, color, top }));
  for (let k = 0; k < 5; k++) {
    for (let i = 0; i < 12; i++) {
      const x = -84 - i * 2.5;
      const z = 106 + k * 3 + Math.sin(i * 0.55) * 3 + i * 0.5;
      if (Math.hypot(x - DOME.x, z - DOME.z) < 17) continue;
      b.prop(looks[k], { x, z, ry: i * 1.1 }, LEAF);
    }
  }
}

export function buildGarden(b) {
  const { x, z } = DOME;
  keep([x, z, 17], [-136, 66, 11], [-140, 128, 9], [-88, 100, 6], [-98, 114, 12], [-86, 82, 6], [-152, 92, 6]);
  b.zone({ id: 'garden', name: '나비 온실', x: -110, z: 98, r: 46, icon: 'flower', color: 0xffb0dc });
  b.checkpoint({ x: -87, z: 88, r: 10, yaw: 1.2, name: '나비 온실' });
  dome(b);
  const flower = new RainbowFlower(b, { x, z, onBloom: (g) => b.level.signal('bloomworks', g) });
  const colors = [0xff7a9c, 0xffa94d, 0x8fdc6a, 0x5fc8ff, 0xc08aff];
  const nests = [
    [-103.5, 95],
    [-128, 78],
    [-134, 118],
    [-90, 118],
    [-150, 96],
  ];
  nests.forEach(([cx, cz], i) => new Cocoon(b, flower, { x: cx, z: cz, i, color: colors[i] }));
  b.toy.firework({ x: -104, z: 80, id: 'bloomworks', h: 16 });
  b.toy.firework({ x: -92, z: 74, id: 'bloomworks', h: 13 });
  butterflies(
    b,
    [
      [x, b.heightAt(x, z), z],
      [-96, 4, 112],
      [-90, 3, 96],
    ],
    4,
  );

  b.npc({
    x: -100,
    z: 88,
    ry: 0.9,
    name: '정원사 꽃님이',
    color: 'pink',
    outfit: { hat: 'flower' },
    lines: ['고치가 다섯 개 숨어 있어. 톡 건드리면 나비가 나와!', '나비가 다 모이면 온실의 무지개 꽃이 핀단다.'],
  });
  b.toy.flowerBed({ x: -118.5, z: 107.5, flower: 'tulip', any: true });
  b.toy.flowerBed({ x: -106, z: 107, flower: 'daisy', any: true });
  b.toy.hideSeek({ x: -127, z: 66, ry: Math.PI / 2, quest: 'play', bush: 0x5fbf6a, berry: 0xff7fb8, friend: 0xffd24d });
  b.ride.vehicle({ id: 'bug', kind: 'bug', x: -93, z: 97, ry: 1.4, quest: 'ride' });
  b.ride.boostPad({ x: -147, z: 108, ry: 0.35 });
  b.toy.trampoline({ x: -140, z: 126, color: 0xff9fcb, trim: 0xffd24d });
  b.toy.pinwheel({ x: -144, z: 131 });
  b.toy.pinwheel({ x: -136, z: 131 });
  b.toy.baby({ x: -145.5, z: 124 });
  b.toy.many(
    'bush',
    [
      [-146.5, 123],
      [-124, 84],
      [-98, 78],
      [-152, 76],
      [-122, 118],
    ],
    { flowers: true, color: 0x5fbf6a, top: 0xc8f59a },
  );
  b.toy.many(
    'critter',
    [
      [-128, 90],
      [-100, 126],
    ],
    { kind: 'bunny' },
  );
  b.toy.critter({ x: -120, z: 122, kind: 'ladybug' });
  b.toy.many(
    'crate',
    [
      [-84, 78],
      [-82.6, 79.4],
      [-83.2, 76.4],
    ],
    { look: 'pot' },
  );
  b.chest({ x: -140, z: 131.4, ry: Math.PI, coins: 10 });
  b.coinLine([-72, null, 70], [-88, null, 86], 7);
  b.coinRing(x, null, z, 9, 14);
  b.coinLine([-108, null, 122], [-144, null, 108], 10);
  b.coinLine([-70, null, 131], [-96, null, 121], 7);
  b.enemy({ x: -140, z: 82, range: 3, axis: 'x', color: 0xb05fc0 });

  stripes(b);
  const raf = rafflesia({});
  for (const [rx, rz, s] of [
    [-126, 128, 1.3],
    [-73, 99, 1.1],
    [-152, 118, 1.4],
  ])
    b.prop(raf, { x: rx, z: rz, s }, SOFT);
  const ears = elephantEar({ seed: 4, s: 1.3, heart: P.magenta, color: 0x2f9f6a, top: 0xa8f0a0 });
  const heli = heliconia({ seed: 5, h: 2.6, color: 0xff7a4a });
  for (let i = 0; i < 12; i++) {
    const a = ((i + (i % 3) * 0.2) / 12) * TAU;
    if (Math.min(...[0, 1, 2, 3].map((k) => Math.abs(Math.sin((a - (k * TAU) / 4) / 2)))) < 0.16) continue;
    b.prop(i % 2 ? ears : heli, { x: x + Math.cos(a) * 11.4, z: z + Math.sin(a) * 11.4, ry: i }, LEAF);
  }
}
