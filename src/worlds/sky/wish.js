// 소원의 나무와 추억 고리. 등불을 띄우고 무지개 문으로 들어가면 모험이 끝난다.
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { WishLantern } from './wishes.js';
import { Friends, TreeLamps } from './wishparty.js';
import { memoryRing } from './memories.js';
import { cloudStep } from './bridges.js';
import { MEMORY, ISLES, RING } from './map.js';
import { tube, blob, flatStar, starFlowers, lampRow, puffTree, plant, starGeo } from './shapes.js';
import { offRoad } from './paint.js';

const { merge, place, cyl } = LP;
const TREE = { x: 0, z: -203 };

/** 소원의 나무: 꼬인 줄기, 분홍 크림 구름 잎, 별 열매 */
function wishTree(b) {
  const y = b.heightAt(TREE.x, TREE.z) - 0.6;
  const bark = 0xb07a94;
  const wood = [
    tube(
      [
        [0, 0, 0],
        [1.4, 6, 0.4],
        [-0.8, 12, -0.3],
        [0.4, 19, 0],
      ],
      2.0,
      bark,
      { n: 16, sides: 9, top: 0xe0a8b0 },
    ),
    tube(
      [
        [-2.6, 0, 0.8],
        [-1.4, 5, 1.2],
        [0.6, 10, 0.4],
        [-0.6, 16, 0],
      ],
      1.35,
      0xc08aa0,
      { n: 14, sides: 8 },
    ),
  ];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.283 + 0.3;
    wood.push(
      tube(
        [
          [Math.cos(a) * 0.9, 2.4, Math.sin(a) * 0.9],
          [Math.cos(a) * 3, 1.0, Math.sin(a) * 3],
          [Math.cos(a + 0.25) * 6.4, -0.5, Math.sin(a + 0.25) * 6.4],
        ],
        0.72,
        bark,
        { n: 7, sides: 6 },
      ),
    );
    if (i < 6)
      wood.push(
        tube(
          [
            [0.2, 13 + i * 0.7, 0],
            [Math.cos(a) * 4, 18 + (i % 3), Math.sin(a) * 4],
            [Math.cos(a) * 8.4, 21 + (i % 3) * 2, Math.sin(a) * 8.4],
          ],
          0.62,
          bark,
          { n: 8, sides: 6 },
        ),
      );
  }
  b.add(merge(wood).translate(TREE.x, y, TREE.z), { far: true });
  const crown = [];
  const put = (x, h, z, r, seed) =>
    crown.push(blob(r, x, h, z, 0xf28aa8, { top: 0xfff2dc, topMix: 0.95, sy: 0.78, detail: 2, rough: 0.05, seed }));
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.283 + 0.3;
    put(Math.cos(a) * 8.8, 23 + (i % 3) * 1.8, Math.sin(a) * 8.8, 5.2 - (i % 2) * 0.7, i);
  }
  for (let i = 0; i < 4; i++)
    put(Math.cos(i * 1.571 + 0.8) * 4.6, 28.5 + (i % 2) * 1.4, Math.sin(i * 1.571 + 0.8) * 4.6, 5.0, i + 10);
  put(0, 33, 0, 4.6, 20);
  b.add(merge(crown).translate(TREE.x, y, TREE.z), { far: true, collide: false });
  b.prop(merge([cyl(0.12, 0.12, 2.4, 6, 0xffcf5e)]), { ...TREE, y: y + 36 }, { far: true });
  const star = b.mesh(starGeo(2.4, 1, 0xffe27a), 'glow', false);
  star.position.set(TREE.x, y + 40.5, TREE.z);
  b.object(star, (dt, t) => (star.rotation.y = t * 0.6));
  fruit(b, y);
}
/** 가지에 달린 별 열매가 살랑살랑 */
function fruit(b, y) {
  const R = LP.rng(8);
  const g = new THREE.Group();
  const parts = [];
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * 6.283;
    const r = R.range(5, 12.6);
    const h = R.range(15.5, 18.5) + (r > 9 ? 1.5 : 0);
    parts.push(
      place(
        merge([cyl(0.025, 0.025, 3.4, 3, 0xfff3dc), flatStar(0.55, R.pick([0xffe27a, 0xffb0a0, 0xffffff, 0x9fe0ff]), 0.24)]),
        { x: Math.cos(a) * r, y: h, z: Math.sin(a) * r, ry: a },
      ),
    );
  }
  g.add(b.mesh(merge(parts), 'softglow', false));
  g.position.set(TREE.x, y, TREE.z);
  b.object(g, (dt, t) => (g.rotation.y = Math.sin(t * 0.3) * 0.05), { cull: 190 });
}

export function buildWish(b) {
  wishTree(b);
  b.toy.kit.boot();
  const kit = b.toy.kit;
  const lamps = kit.add(new TreeLamps(kit, kit.at({ ...TREE })));
  b.party = kit.add(new Friends(kit, kit.at({ x: 0, z: -186 })));
  b.treeLamps = lamps;
  for (let i = 0; i < 8; i++) {
    const a = Math.PI / 2 + (i - 3.5) * 0.62 + Math.PI;
    kit.add(new WishLantern(kit, kit.at({ x: Math.cos(a) * 11.4, z: -170 - Math.sin(a) * 11.4, i, onDone: (game, toy, first) => first && lamps.wish(game) })));
  }
  const rose = puffTree({ h: 5.2, r: 1.7, color: 0xf07a9c, top: 0xffe4d4, seed: 41, trunk: 0x9a6a88 });
  const cream = puffTree({ h: 4.4, r: 1.5, color: 0xffc890, top: 0xfff8dc, seed: 42, trunk: 0x9a6a88 });
  plant(
    b,
    [rose, cream],
    [
      [-26, -174, 1, 0],
      [-29, -179, 0.85, 1],
      [-25, -185, 1, 0],
      [27, -176, 1, 0],
      [29.5, -182, 0.9, 1],
      [25, -189, 1, 0],
      [-20, -158, 0.8, 1],
      [20, -158, 0.85, 0],
      [-17, -208, 0.9, 1],
      [18, -207, 0.9, 0],
    ],
  );
  const bed = starFlowers({ n: 12, r: 1.5, colors: [0xffffff, 0xffe27a, 0xff9fb8], stem: 0x7fb08c, seed: 3 });
  b.scatter(
    bed,
    [
      [-5, -158],
      [5, -160],
      [-9, -183],
      [9, -183],
      [-16, -190],
      [16, -192],
      [-22, -166],
      [22, -167],
      [-7, -193],
      [8, -193],
    ]
      .filter(([x, z]) => offRoad(x, z, 0.8))
      .map(([x, z], i) => ({ x, z, ry: i, s: 0.9 + (i % 3) * 0.25 })),
    { far: 92 },
  );
  b.grass({
    area: [-34, -214, 34, -152],
    count: 800,
    color: 0xe88a9c,
    tip: 0xfff0dc,
    h: 0.4,
    seed: 14,
    ok: (x, z) =>
      offRoad(x, z) && Math.hypot(x, z + 170) > 11 && Math.hypot(x, z + 186) > 5 && Math.abs(x) + (z > -160 ? 0 : 9) > 4,
  });
  lampRow(
    b,
    [
      [4.6, -155, 0],
      [-4.6, -155, 3.14],
      [6, -181, 0],
      [-6, -181, 3.14],
    ],
    { color: 0xb07a94 },
  );
  b.toy.many(
    'firework',
    [
      [-12.5, -188],
      [12.5, -188],
    ],
    { colors: [0xffe27a, 0xff9fb8, 0x9fe0ff], h: 16 },
  );
  b.npc({
    x: -7,
    z: -164,
    ry: 0.6,
    name: '나무 할아버지',
    color: 'choco',
    outfit: { hat: 'flower' },
    lines: ['여기까지 잘 왔구나! 등불을 톡 건드려 소원을 빌어 보렴.', '무지개 문으로 들어가면 모두가 축하해 줄 거야.'],
  });
  b.checkpoint({ x: 4.8, z: -160, name: '소원의 나무' });
  b.coinRing(0, null, -170, 6.6, 10);
}

export function buildMemories(b) {
  memoryRing(b);
  const y = ISLES.memory.y;
  b.star(RING.x, y + 1.5, RING.z);
  // 섬 사이마다 구름 징검돌 하나
  MEMORY.forEach((m, i) => {
    const n = MEMORY[(i + 1) % MEMORY.length];
    cloudStep(
      b,
      (m.x + n.x) / 2 + (m.x + n.x - RING.x * 2) * 0.03,
      (m.y + n.y) / 2,
      (m.z + n.z) / 2 + (m.z + n.z - RING.z * 2) * 0.03,
      2.6,
      { seed: i + 3 },
    );
    b.coin(
      (m.x + n.x) / 2 + (m.x + n.x - RING.x * 2) * 0.03,
      (m.y + n.y) / 2 + 0.9,
      (m.z + n.z) / 2 + (m.z + n.z - RING.z * 2) * 0.03,
    );
    if (i) b.coinRing(m.x, null, m.z, 5.6, 3);
  });
  const s = MEMORY[0];
  b.npc({
    x: s.x + 6,
    z: s.z + 1.6,
    ry: 0.3,
    name: '추억지기 도담',
    color: 'milk',
    outfit: { back: 'backpack' },
    lines: ['지금까지 여행한 일곱 세상의 추억이 잠들어 있어.', '하나씩 가까이 가서 깨워 줘. 다 깨우면 가운데 별섬에 갈 수 있어!'],
  });
  b.checkpoint({ x: s.x - 5.6, z: s.z + 2.4, name: '추억 고리' });
}
