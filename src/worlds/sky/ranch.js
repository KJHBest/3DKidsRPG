// 구름 목장: 양 떼, 구름을 만드는 풍차, 폭신한 구름 더미. 처음 만나는 섬이라 밝고 넓게.
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { softCloud, puffTree, plant, starFlowers, lathe, blob, lampRow, flatStar } from './shapes.js';
import { offRoad } from './paint.js';
import { sheepFold, sheepGeo, PEN } from './sheep.js';
import { cloudPath } from './bridges.js';

const { merge, place, cyl, cone, box, bevelBox, torus } = LP;
const MILL = { x: -37, z: 124 };

/** 구름 풍차: 솜사탕 기계처럼 구름을 뽑아낸다 */
function cloudMill(b) {
  const y = b.heightAt(MILL.x, MILL.z);
  const body = merge([
    lathe(
      [
        [3.6, 0],
        [3.3, 0.6],
        [2.5, 6],
        [2.2, 9.6],
        [2.5, 10],
      ],
      12,
      0xfff6e8,
      { jitter: 0.04 },
    ),
    ...[1.6, 4.4, 7.2].map((h, i) => cyl(3.05 - i * 0.36, 3.15 - i * 0.36, 0.5, 12, 0x8fe0c4).translate(0, h, 0)),
    lathe(
      [
        [2.9, 10],
        [2.6, 11.2],
        [1.4, 13],
        [0, 14],
      ],
      12,
      0xff9f94,
    ),
    place(flatStar(0.9, 0xffdf6e), { y: 14.8 }),
    place(bevelBox(1.7, 2.6, 0.4, 0.15, 0x5a63b8), { z: 3.2 }),
    place(torus(0.7, 0.16, 6, 14, 0xffcf5e), { y: 5.6, z: 2.55 }),
    // 뒤쪽 굴뚝: 여기서 구름이 나온다
    place(merge([cyl(0.8, 1.0, 4.4, 9, 0x8fe0c4), cyl(1.3, 0.8, 0.9, 9, 0xffcf5e).translate(0, 4.4, 0)]), {
      x: -3.4,
      y: 1.5,
      z: -1.2,
    }),
  ]);
  b.prop(body, { x: MILL.x, z: MILL.z, y, ry: 1.1 }, { far: true });
  const sail = merge(
    [0, 1, 2, 3, 4, 5].map((i) =>
      place(
        merge([box(0.26, 6.6, 0.16, 0xe0a870), place(box(1.7, 4.6, 0.08, i % 2 ? 0xffe9b0 : 0xffb9a8), { x: 0.95, y: 1.7 })]),
        { rz: (i / 6) * Math.PI * 2 },
      ),
    ),
  );
  const hub = b.mesh(merge([sail, place(cone(0.7, 1.2, 9, 0xffcf5e), { rx: Math.PI / 2 })]), 'std');
  hub.position.set(MILL.x + Math.sin(1.1) * 3.4, y + 9.6, MILL.z + Math.cos(1.1) * 3.4);
  hub.rotation.y = 1.1;
  b.object(hub, (dt, t) => (hub.rotation.z = t * 0.7), { cull: 260 });
  const puff = softCloud({ r: 1.3, n: 4, detail: 1, seed: 4, light: 0xffffff, dark: 0xb4c0f4 });
  const from = new THREE.Vector3(-3.4, 7, -1.2)
    .applyAxisAngle(new THREE.Vector3(0, 1, 0), 1.1)
    .add(new THREE.Vector3(MILL.x, y, MILL.z));
  for (let i = 0; i < 4; i++) {
    const m = b.mesh(puff, 'cloud', false);
    b.object(
      m,
      (dt, t) => {
        const k = (t * 0.07 + i / 4) % 1;
        m.position.set(from.x - k * 20, from.y + k * 16 + Math.sin(k * 9) * 0.6, from.z + k * 9);
        m.scale.setScalar(0.25 + Math.sin(Math.min(1, k * 1.15) * Math.PI) * 1.6);
        m.rotation.y = i + k * 2;
      },
      { cull: 200 },
    );
  }
}
/** 구름 건초 더미: 밟으면 통 튀는 덩어리와 굴러다니는 솜뭉치 */
function cloudHeaps(b) {
  const heap = softCloud({ r: 2.3, n: 4, detail: 1, seed: 12, light: 0xffffff, dark: 0xaebdf4, flat: true });
  for (const [x, z, s, ry] of [
    [-22, 111, 1, 0.4],
    [-27.5, 114, 1.25, 1.3],
    [-23.5, 105.5, 0.8, 2],
  ]) {
    b.toy.poke({
      x,
      z,
      ry,
      s,
      geo: heap,
      react: 'squash',
      sfx: 'bounce',
      bounce: 16,
      r: 2.4,
      h: 2,
      collide: true,
      colors: [0xffffff, 0xdfe8ff],
      coins: 2,
    });
  }
}
/** 목동 오두막 */
function shepherdHut(b) {
  const hut = merge([
    lathe(
      [
        [2.9, 0],
        [2.7, 2.6],
      ],
      10,
      0xfff1dc,
    ),
    ...[0, 1, 2, 3, 4, 5, 6].map((i) =>
      blob(1.5, Math.cos(i * 0.9) * 2.1, 3.2, Math.sin(i * 0.9) * 2.1, 0xdfe8ff, { top: 0xffffff, seed: i }),
    ),
    blob(2.3, 0, 4.0, 0, 0xe6edff, { top: 0xffffff, seed: 9, detail: 2 }),
    place(bevelBox(1.4, 2, 0.3, 0.12, 0xff9f94), { z: 2.75 }),
    place(cyl(0.45, 0.45, 0.24, 10, 0xffe08a).rotateX(Math.PI / 2), { x: 1.75, y: 1.6, z: 2.1, ry: 0.7 }),
    place(cyl(0.35, 0.45, 1.8, 7, 0xff9f94), { x: -1.2, y: 5.2, z: -0.4 }),
  ]);
  b.prop(hut, { x: 47, z: 116, ry: -2.3 });
}

export function buildRanch(b) {
  cloudMill(b);
  cloudHeaps(b);
  shepherdHut(b);
  sheepFold(
    b,
    [
      [17, 119],
      [12, 146],
      [40, 153],
      [-13, 128],
      [21, 108],
    ],
    [
      [27, 159, 9],
      [47, 116, 4],
      [-22, 111, 3],
      [-17, 116, 2.5],
      [0, 100, 5],
      [-20, 143, 8],
    ],
  );
  b.toy.hideSeek({
    x: -21,
    z: 156,
    ry: -0.35,
    geo: sheepGeo(),
    title: '양 속의 숨바꼭질',
    how: '몰래 꿈틀대는 양을 찾아봐!',
    friend: 0xffa85c,
    quest: 'play',
    n: 6,
  });
  // 나무 숲: 민트 솜나무와 크림 나무를 서너 무리로
  const mint = puffTree({ h: 5.6, r: 1.9, color: 0x3fc9a4, top: 0xc8ffe4, seed: 3 });
  const cream = puffTree({ h: 4.6, r: 1.6, color: 0xffc9b0, top: 0xfff4e4, seed: 5 });
  const tall = puffTree({ h: 7.6, r: 2.1, color: 0x2fae9c, top: 0xa4f4d0, seed: 8, n: 7 });
  plant(
    b,
    [mint, cream, tall],
    [
      [-49, 134, 1, 2],
      [-51, 128, 0.9, 0],
      [-47, 121, 1.1, 2],
      [-42, 113, 0.9, 1],
      [-37, 108, 1, 0],
      [-33, 160, 1, 0],
      [-37, 156, 1.15, 2],
      [-28, 167, 0.9, 1],
      [-22, 171, 1.1, 0],
      [46, 147, 1.1, 2],
      [49, 141, 0.9, 0],
      [43, 151, 0.8, 1],
      [51, 124, 1, 0],
      [38, 107, 1.1, 2],
      [32, 102, 0.9, 1],
      [27, 99, 1, 0],
      [14, 171, 1, 0],
      [9.5, 174, 0.8, 1],
      [-8, 103, 0.9, 1],
    ],
  );
  const bed = starFlowers({ n: 11, r: 1.6, colors: [0xffffff, 0xffe27a, 0xffb0a0], seed: 2 });
  b.scatter(
    bed,
    [
      [5.5, 160],
      [-5.6, 157],
      [6, 124],
      [-6.4, 121],
      [9, 139],
      [-10, 142],
      [-30, 131],
      [21, 145],
      [44, 128],
      [13, 102],
      [-33, 118],
    ].map(([x, z], i) => ({ x, z, ry: i, s: 0.9 + (i % 3) * 0.2 })),
    { far: 92 },
  );
  b.grass({
    area: [-54, 95, 54, 176],
    count: 1350,
    color: 0x4fc79b,
    tip: 0xd4ffd8,
    h: 0.42,
    seed: 5,
    ok: (x, z) => offRoad(x, z) && Math.abs(x) > 5 && Math.hypot(x - PEN.x, z - PEN.z) > 1,
  });
  lampRow(
    b,
    [
      [4.6, 152, 0],
      [-4.6, 144, 3.1],
      [4.6, 118, 0],
      [-4.8, 106, 3.1],
    ],
    { color: 0x4a5cb4 },
  );
  b.toy.many(
    'pinwheel',
    [
      [7, 166],
      [8.2, 164],
      [-7.4, 165],
    ],
    {},
  );
  b.toy.trampoline({ x: 39, z: 118, skin: 0x8fe0c4, trim: 0xffffff, color: 0xff9f94 });
  b.toy.ball({ x: 13, z: 131, look: 'snow', r: 0.8 });
  b.toy.many(
    'crate',
    [
      [43.4, 112.5],
      [44.6, 113.4],
      [42.6, 114],
    ],
    { look: 'barrel' },
  );
  b.toy.butterflies({ x: -7, z: 134, colors: [0xffffff, 0xffe27a, 0xffb0a0] });
  b.toy.baby({ x: -49.5, z: 141, color: 0xffb0a0, hat: 1 });
  b.npc({
    x: 5,
    z: 156,
    ry: -0.8,
    name: '별지기 루루',
    color: 'lemon',
    outfit: { hat: 'wizard' },
    lines: [
      '어서 와! 여기는 구름 위 별나라야.',
      '별등 셋이 심술에 갇혀서 무지개가 사라졌어.',
      '무지개 다리를 건너 별 마을로 가 봐!',
    ],
  });
  b.npc({
    x: 21.5,
    z: 136,
    ry: -1.4,
    name: '양치기 몽몽',
    color: 'mint',
    outfit: { hat: 'straw' },
    lines: ['구름양 다섯 마리가 도망갔어!', '양 뒤로 살금살금 가면 앞으로 달아나. 울타리로 몰아 줘!', '노란 방울을 울리면 졸졸 따라오기도 해.', '저기 서쪽 열기구 옆에서 아기 목소리도 들렸어!'],
  });
  b.chest({ x: -34, z: 116.5, ry: 0.8, coins: 10 });
  b.coinLine([0, 158], [0, 142], 5);
  b.coinLine([0, 126], [0, 104], 6);
  b.coinRing(MILL.x, null, MILL.z, 5.6, 10);
  b.coinLine([14, 131], [22, 131], 3);
  // 구름 징검돌 지름길: 목장 → 달나라
  cloudPath(b, [53, b.heightAt(50, 128), 126], [86, b.heightAt(91, 95), 97], 6, { zig: 1.4 });
}
