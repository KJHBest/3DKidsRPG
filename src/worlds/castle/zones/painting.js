// 그림 속 나라: 하늘 멀리 떠 있는 크레용 섬. 크레용 계단을 오르면 별조각이 있다
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import * as P from '../parts.js';
import { FRAME_AT } from './wizard.js';

const ART = { x: -262, y: 58, z: -40 };
/** 크레용 계단: [dx, dz, 높이, 색] */
const STEPS = [
  [6, 1, 1.4, 0xff7a8a],
  [9.4, -3.6, 2.8, 0xffb84a],
  [7, -8.6, 4.2, 0x7fdc6a],
  [1.4, -10.6, 5.6, 0x5cc0ff],
  [-4.6, -9, 7, 0xb48cff],
];
export const PAINT_TOUR = {
  frame: FRAME_AT,
  steps: STEPS.map(([x, z, h]) => [ART.x + x, ART.y + h, ART.z + z]),
  back: [ART.x, ART.z + 18],
};

function sun(b) {
  const rays = [];
  for (let i = 0; i < 12; i++)
    rays.push(LP.place(LP.cone(0.9, 2.6, 3, 0xffb84a).translate(0, 5.4, 0), { rz: (i / 12) * 6.283 }));
  const disc = [LP.cyl(4.6, 4.6, 0.8, 24, 0xffe06a, { jitter: 0.02 }).rotateX(Math.PI / 2)];
  for (const s of [-1, 1])
    disc.push(
      LP.ico(0.5, 1, 0x7a4a2a).translate(s * 1.5, 0.8, 0.9),
      LP.ico(0.6, 1, 0xff9a8a).translate(s * 2.6, -0.5, 0.7),
    );
  disc.push(LP.box(1.8, 0.34, 0.3, 0x7a4a2a).translate(0, -1.2, 0.8));
  const g = b.mesh(LP.merge(disc), 'glow', false);
  const r = b.mesh(LP.merge(rays), 'glow', false);
  g.add(r);
  g.position.set(ART.x + 4, ART.y + 25, ART.z - 25);
  b.object(
    g,
    (dt, t) => {
      r.rotation.z = t * 0.3;
      g.rotation.z = Math.sin(t * 0.8) * 0.08;
    },
    { cull: 110 },
  );
}
/** 종이처럼 납작한 낮하늘 병풍. 밤하늘 속에서 이 섬만 낮이다 */
function paperSky(b) {
  const g = new THREE.CylinderGeometry(30, 30, 40, 18, 1, true, Math.PI * 0.62, Math.PI * 0.76);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const top = new THREE.Color(0x58b0f4);
  const low = new THREE.Color(0xffe8c0);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    c.copy(low).lerp(top, (p.getY(i) + 20) / 40);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const sky = new THREE.Mesh(
    g,
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }),
  );
  sky.position.set(ART.x, ART.y + 16, ART.z - 2);
  b.object(sky, null, { cull: 110 });
  const cloud = LP.merge([
    LP.cyl(2.2, 2.2, 0.4, 14, 0xffffff),
    LP.cyl(1.7, 1.7, 0.4, 14, 0xffffff).translate(2.2, 0, 0.4),
    LP.cyl(1.6, 1.6, 0.4, 14, 0xffffff).translate(-2.2, 0, 0.4),
  ]).rotateX(Math.PI / 2);
  [
    [-14, 24, -21],
    [15, 19, -20],
    [-4, 30, -25],
  ].forEach(([x, y, z], i) => {
    const m = b.mesh(cloud, 'softglow', false);
    b.object(m, (dt, t) => m.position.set(ART.x + x + Math.sin(t * 0.3 + i * 2) * 2.4, ART.y + y, ART.z + z), {
      cull: 110,
    });
  });
}

export function painting({ b, k, T, X }) {
  const { x, y, z } = ART;
  b.zone({ id: 'art', name: '그림 속 나라', x, z, r: 24, y, icon: 'sparkle', color: 0xffe08a });
  b.island({ x, y, z, r: 22, h: 14, top: 0x7fe08a, side: 0xffc890, bottom: 0xe89a7a, seed: 8 });
  const wall = 14;
  for (let i = 0; i < wall; i++) {
    const a = (i / wall) * 6.283;
    b.wall(x + Math.sin(a) * 21.2, y - 6, z + Math.cos(a) * 21.2, 10, 30, 0.6, a);
  }
  sun(b);
  paperSky(b);
  // 두 액자: 도서관 ↔ 그림 나라
  const f = FRAME_AT;
  const out = 6;
  const pit = { x, y, z: z + 8, r: 60 };
  X.painting({ ...f, ry: -0.35, to: { x, y, z: z + 3, yaw: 0 }, say: '우와! 그림 속으로 들어왔어!', quest: 'magic' });
  X.painting({
    x,
    y,
    z: z + 18,
    ry: Math.PI,
    night: true,
    pit,
    to: {
      x: f.x + Math.sin(-0.35) * out,
      y: k.y(f.x, f.z + out),
      z: f.z + Math.cos(-0.35) * out,
      yaw: -0.35 + Math.PI,
    },
  });
  for (const [dx, dz, h, c] of STEPS) k.put(P.crayon(h, c, 1.6), { x: x + dx, y, z: z + dz });
  const [lx, lz, lh] = STEPS[STEPS.length - 1];
  b.star(x + lx, y + lh + 1.6, z + lz);
  const trees = [P.doodleTree(4.6), P.doodleTree(3.6, 0xff9ac0), P.doodleTree(5.4, 0x9ad0ff)];
  for (const [dx, dz, i] of [
    [-13, -4, 0],
    [-15.6, 0, 1],
    [-11, -8, 2],
    [14, 5, 1],
    [16, 1, 0],
    [-14, 9, 2],
  ])
    k.put(trees[i], { x: x + dx, y, z: z + dz }, { col: LP.cyl(0.4, 0.4, 3, 6, 0) });
  const daisy = LP.flower({ color: 0xffffff });
  const R = LP.rng(8);
  const pts = [];
  for (const [cx, cz] of [
    [-8, 5],
    [9, 9],
    [-3, -15],
    [13, -9],
  ])
    for (let i = 0; i < 9; i++)
      pts.push({ x: x + cx + R.range(-3, 3), y, z: z + cz + R.range(-3, 3), ry: R() * 6, s: R.range(1, 1.9) });
  b.scatter(daisy, pts, { cast: false });
  T.many('ball', [{ x: x - 6, y, z: z + 2 }], { look: 'beach', leash: 16 });
  T.trampoline({ x: x - 8, y, z: z - 2, color: 0xffb84a });
  b.coinArc([x - 8, y + 4, z - 2], [x - 5, y + 9, z - 7.6], 5, 2);
  b.coinRing(x + 3, y + 1, z + 5, 3, 6);
}
