// 그림 속 나라: 하늘 멀리 떠 있는 크레용 섬. 크레용 계단을 오르면 별조각이 있다
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import * as P from '../parts.js';
import { paperSkyTexture } from '../play/crayons.js';
import { sketch } from '../play/colorland.js';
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

/** 크레용 그림이 그려진 종이 하늘 병풍. 돌아가는 액자가 있는 남쪽만 트고 300도를 두른다 */
function paperSky(b) {
  const open = Math.PI / 3;
  const g = new THREE.CylinderGeometry(36, 36, 54, 30, 1, true, open / 2, Math.PI * 2 - open);
  const sky = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: paperSkyTexture(), side: THREE.DoubleSide, fog: false }));
  sky.position.set(ART.x, ART.y + 19, ART.z);
  b.object(sky, null, { cull: 150 });
  // 병풍 양 끝을 잡아 주는 큰 색연필
  const pencils = [-1, 1].map((s) => {
    const a = s * (open / 2);
    return LP.merge([
      LP.cyl(1.1, 1.1, 50, 6, s < 0 ? 0xff7a8a : 0x5cbcff),
      LP.cone(1.1, 4, 6, 0xffe6c0).translate(0, 50, 0),
      LP.cone(0.42, 1.5, 6, s < 0 ? 0xff7a8a : 0x5cbcff).translate(0, 52.6, 0),
    ]).translate(ART.x + Math.sin(a) * 36, ART.y - 8, ART.z + Math.cos(a) * 36);
  });
  b.add(LP.merge(pencils), { collide: false, cast: false });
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
  paperSky(b);
  X.colorLand({ x, y, z });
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
  // 굵은 색연필 테두리를 두른 몽땅 연필 나무
  const tree = (h, leaf) =>
    sketch([
      LP.cyl(0.32, 0.4, h * 0.6, 6, 0xffc04a),
      LP.ico(h * 0.34, 1, leaf, { top: 0xf0ffb0 }).translate(0, h * 0.86, 0),
      LP.ico(h * 0.24, 1, leaf, { top: 0xf0ffb0, seed: 3 }).translate(h * 0.24, h * 0.66, 0.2),
      LP.ico(h * 0.2, 1, leaf, { top: 0xf0ffb0, seed: 5 }).translate(-h * 0.24, h * 0.7, 0),
    ], 0.1).full;
  const trees = [tree(4.6, 0x6fdc8a), tree(3.6, 0xff9ac0), tree(5.4, 0x9ad0ff)];
  for (const [dx, dz, i] of [
    [-17.4, -3, 0],
    [-18.2, 1.6, 1],
    [-4, -17.6, 2],
    [17.8, 0.4, 1],
    [17, -4.6, 0],
    [4.6, -18, 0],
  ])
    k.put(trees[i], { x: x + dx, y, z: z + dz }, { col: LP.cyl(0.4, 0.4, 3, 6, 0) });
  T.many('ball', [{ x: x - 6, y, z: z + 2 }], { look: 'beach', leash: 16 });
  T.trampoline({ x: x - 8, y, z: z - 2, color: 0xffb84a });
  b.coinArc([x - 8, y + 4, z - 2], [x - 5, y + 9, z - 7.6], 5, 2);
  b.coinRing(x + 3, y + 1, z + 5, 3, 6);
}
