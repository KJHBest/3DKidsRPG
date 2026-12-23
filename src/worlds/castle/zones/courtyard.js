// ④ 안마당: 분수 광장과 깃발 그네, 통통 튀어 오르는 종탑, 해자를 넘는 지름길 미끄럼틀
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { getMat } from '../../../gfx/materials.js';
import * as P from '../parts.js';
import { MID, YARD } from '../layout.js';

const { C } = P;
const BELL = { x: 26, z: -34 };

function plaza(b, k) {
  const rings = [
    [4.4, 8.6, 20, 0xe4d2ec, 0xcfc0ea],
    [8.6, 9.2, 40, C.gold, 0xe8bf5c],
    [9.2, 14, 28, 0xbfb2e2, 0xcfc4ee],
  ];
  k.put(P.roundFloor(rings), { ...YARD, y: MID + 0.06 }, { col: false });
  const stem = LP.merge([
    P.fountainBase(3.8),
    LP.cyl(0.7, 1.1, 2.6, 9, C.stoneLt),
    LP.cyl(1.8, 0.9, 0.5, 12, C.trim).translate(0, 2.4, 0),
  ]);
  k.put(stem, YARD, { col: LP.merge([P.fountainBase(3.8, true), LP.cyl(1.7, 1.2, 2.9, 10, 0)]) });
  k.put(P.roseBloom(1.9, C.rose, C.roseLt), { ...YARD, dy: 3.1 }, { col: false });
  const water = b.mesh(LP.cyl(3.4, 3.4, 0.1, 18, 0x7fd0ff), 'glass', false);
  water.position.set(YARD.x, MID + 0.45, YARD.z);
  b.object(water, null, { cull: 120 });
  for (const [x, z] of [
    [-13, -40],
    [13, -40],
    [-13, -66],
    [13, -66],
  ]) {
    k.put(P.flowerBed(2.6), { x: x * 1.35, z }, { col: LP.cyl(2.7, 2.8, 0.45, 12, 0) });
    k.lamp(x * 0.8, z, { h: 4.4 });
  }
  for (const s of [-1, 1]) {
    k.put(P.knightStatue(1.7), { x: s * 11.5, z: -78, ry: 0 }, { col: P.boxCol(3, 6, 3) });
    k.put(P.topiarySlime(1.5), { x: s * 27, z: -72, ry: -s * 0.6 }, { col: P.boxCol(4, 5, 4) });
    k.put(P.topiarySpiral(5), { x: s * 20, z: -80 }, { col: P.boxCol(1.6, 5, 1.6) });
    k.put(P.bench(), { x: s * 16.5, z: -53, ry: -s * 1.57 }, { col: P.boxCol(2.4, 0.7, 0.9) });
  }
}
/** 트램펄린 → 중간 마루 → 트램펄린 → 종이 달린 꼭대기 */
function bellTower(b, k, T) {
  const { x, z } = BELL;
  const h = 11;
  const top = MID + h;
  const roof = P.coneRoof(4.4, 6, { rows: 5, color: C.roofRose, light: C.roofRoseLt }).translate(0, h + 5.2, 0);
  const cols = [];
  const solids = [LP.box(7, h, 7, 0)];
  for (const [sx, sz] of [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ]) {
    cols.push(P.column(5.2, 0.4).translate(sx * 2.8, h, sz * 2.8));
    solids.push(LP.box(0.9, 5.2, 0.9, 0).translate(sx * 2.8, h, sz * 2.8));
  }
  const body = LP.merge([
    P.brickWall(7, h, 7, { bw: 2, bh: 1.1, seed: 4 }),
    LP.bevelBox(7.8, 0.5, 7.8, 0.1, C.trim).translate(0, h - 0.5, 0),
    roof,
    ...cols,
  ]);
  k.put(body, { x, z, y: MID }, { col: LP.merge(solids), far: true });
  k.put(P.gothicWindow(1.5, 3.4), { x, y: MID + 5.6, z: z + 3.56 }, { col: false });
  // 중간 마루(남쪽)
  const ledge = 5.8;
  k.put(
    P.brickWall(8, ledge, 7, { bw: 2, bh: 1.1, seed: 7 }),
    { x, y: MID, z: z + 7 },
    { far: true, col: P.boxCol(8, ledge, 7) },
  );
  k.put(
    P.tileFloor(8, 7, 1.4, (i, j) => ((i + j) % 2 ? 0xd9cdf0 : 0xb7abe0), 6),
    { x, y: MID + ledge + 0.06, z: z + 7 },
    { col: false },
  );
  T.trampoline({ x: x - 6.9, z: z + 6, r: 2.2, power: 19, max: 25, color: 0xff8fc0 });
  T.trampoline({ x: x - 2, y: MID + ledge, z: z + 5.6, r: 1.5, power: 18, max: 23, color: 0x8fb0ff });
  T.bell({ x, y: top, z, frame: false, geo: P.bell(1.1), n: 2, coins: 10 });
  T.baby({ x: x - 1.9, y: top, z: z - 1.6, color: 0xc8a0ff });
  b.coinArc([x - 6.9, MID + 5, z + 6], [x - 3, MID + ledge + 1, z + 7], 4, 2);
  return { x, y: MID + ledge, z: z + 7 };
}
/** 행진하는 꼬마 병정들. 가까이 가면 폴짝 인사한다 */
function parade(b) {
  const one = LP.merge([
    LP.cyl(0.42, 0.6, 0.9, 9, 0xe0567a, { top: 0xff9ab8 }),
    LP.ico(0.44, 1, 0xffe0d0).translate(0, 1.15, 0),
    LP.cyl(0.36, 0.4, 0.7, 9, 0x3a3a78).translate(0, 1.42, 0),
    LP.cyl(0.43, 0.43, 0.12, 9, C.gold).translate(0, 1.42, 0),
    LP.ico(0.14, 0, 0xffffff).translate(0, 2.2, 0),
    ...[-1, 1].map((s) => LP.ico(0.07, 0, 0x2f2440).translate(s * 0.16, 1.18, 0.4)),
    ...[-1, 1].map((s) => LP.cyl(0.13, 0.16, 0.2, 6, C.gold).translate(s * 0.5, 0.72, 0)),
    LP.box(0.86, 0.1, 0.1, C.gold).translate(0, 0.36, 0.5),
  ]);
  const n = 7;
  const mesh = new THREE.InstancedMesh(one, getMat('std'), n);
  mesh.castShadow = true;
  const o = new THREE.Object3D();
  const hop = Array(n).fill(0);
  let walked = 0;
  b.object(
    mesh,
    (dt, t, game) => {
      const p = game.player.pos;
      walked += dt * 0.11;
      for (let i = 0; i < n; i++) {
        const a = walked - i * 0.13;
        const x = YARD.x + Math.sin(a) * 22;
        const z = YARD.z + Math.cos(a) * 18;
        const near = Math.hypot(p.x - x, p.z - z) < 3.4 && Math.abs(p.y - MID) < 4;
        if (near && hop[i] <= 0) {
          hop[i] = 1;
          game.audio.sfx('squeak', { n: i });
        }
        hop[i] = Math.max(0, hop[i] - dt * 1.6);
        o.position.set(x, MID + 0.05 + Math.abs(Math.sin(t * 6 + i)) * 0.12 + Math.sin(hop[i] * Math.PI) * 1.5, z);
        o.rotation.set(0, a + Math.PI / 2 + (hop[i] > 0 ? hop[i] * 6.28 : 0), Math.sin(t * 6 + i) * 0.09);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
    { cull: 120 },
  );
  mesh.frustumCulled = false;
}

export function courtyard({ b, k, T, ride }) {
  b.zone({ id: 'yard', name: '성 안마당', x: 0, z: -52, r: 36, icon: 'castle', color: 0xffe08a });
  plaza(b, k);
  parade(b);
  const deck = bellTower(b, k, T);
  ride.slide({
    id: 'moatslide',
    label: '해자 미끄럼틀',
    style: 'rainbow',
    coins: 14,
    quest: 'ride',
    pillars: false,
    path: [
      [deck.x + 2.4, deck.y + 0.5, deck.z + 1.4],
      [deck.x + 2.4, deck.y + 0.2, deck.z + 8],
      [deck.x + 1, 14.6, -8],
      [deck.x - 1, 10, 8],
      [deck.x + 2, 6, 22],
      [deck.x + 4, null, 36],
      [deck.x + 4, null, 41],
    ],
  });
  for (const [x, z, c] of [
    [-24, -36, C.rose],
    [-31, -42, 0x6f8af0],
  ])
    ride.swing({
      id: 'swing' + -x,
      x,
      z,
      ry: 0.5,
      color: c,
      label: '깃발 그네',
      quest: x === -24 ? 'ride' : undefined,
      h: 5.4,
      rope: 4.2,
    });
  T.many('pot', [
    [8, -34],
    [9.2, -34.8],
    [-9, -34.6],
    [33, -60],
    [32, -61.4],
    [-32.6, -62],
  ]);
  T.many(
    'crate',
    [
      [-30, -70],
      [-31.2, -70.6],
      [-30.4, -71.8],
    ],
    { look: 'barrel' },
  );
  T.xylophone({ x: -22, z: -62, ry: 1.2, song: 'star', quest: 'ball', mark: { icon: 'music', label: '별 노래 실로폰' } });
  T.many('critter', [[20, -60]], { kind: 'mouse' });
  b.npc({
    x: 6,
    z: -30.6,
    ry: 0.4,
    name: '문지기 뿌뿌',
    color: 'purple',
    lines: [
      '성 안마당에 온 걸 환영해!',
      '왼쪽은 마법사 탑, 오른쪽은 달빛 무도회장이야.',
      '아기 슬라임이 종탑 꼭대기에 올라갔어! 방방이를 타고 통통 올라가 봐.',
      '큰 성 문은 불길로 막혔어. 물 슬라임이 되면 끌 수 있어!',
    ],
  });
  b.sign({ x: -6, z: -31, text: '왼쪽: 마법사 탑. 오른쪽: 무도회장. 앞: 큰 성!' });
  b.enemy({ x: -20, z: -54, range: 4, axis: 'z', color: 0x8a74e0 });
  b.enemy({ x: 22, z: -50, range: 4, axis: 'x', color: 0x8a74e0 });
  b.heart(-32, null, -30);
}
