// 방울 연못과 개울: 다리, 오리 배, 산줄기를 타고 도는 통나무 물길, 폭포 뒤 비밀 굴, 얼음벽 길목
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import * as Decor from '../model/decor.js';
import * as Houses from '../model/buildings.js';
import * as Plants from '../model/plants.js';
import * as Things from '../model/creatures.js';
import * as FX from '../fx.js';
import { CAVE, STREAM_Y, pathDist } from '../layout.js';
import { blooms, boulders, reserve, reserveTrack, trees } from '../tools.js';

const W = STREAM_Y;
/** 통나무 물길: 산줄기 꼭대기로 올라갔다가 연못에 첨벙, 물을 가르고 돌아온다 */
const FLUME = [
  [80, null, -14],
  [95, null, -14],
  [108, 6.4, -15],
  [118, 11, -20],
  [121, 17, -30],
  [114, 23, -39],
  [101, 25.6, -43],
  [87, 23.6, -42],
  [77, 17, -35],
  [69, 8, -26],
  [61, 2.1, -18.5],
  [52, 1.75, -14.5],
  [45.4, 1.75, -8.6],
  [47.6, 1.8, -1.6],
  [55, 3.6, -0.6],
  [64, 7.2, -4.4],
  [71.6, 6.8, -10.4],
];

export function buildPond(b) {
  const T = b.toy;
  b.zone({ id: 'pond', name: '방울 연못', x: 46, z: -8, r: 34, icon: 'pool', color: 0x7fe0f2 });
  bridge(b);
  pier(b);
  mill(b);
  waterfallCave(b);
  flume(b);
  b.ride.vehicle({
    id: 'duck',
    kind: 'duck',
    x: 40.8,
    y: W,
    z: -1.4,
    ry: 2.6,
    quest: 'ride',
    zone: { x: 24, z: -14, r: 42 },
  });
  lilies(b);
  T.many(
    'critter',
    [
      [28, 8],
      [50, 11],
      [16, -24],
    ],
    { kind: 'frog' },
  );
  T.fish({ x: 40, z: -10, y: W, water: false });
  T.fish({ x: -8, z: -14, y: W, water: false, r: 2 });
  T.fish({ x: -60, z: -18, y: W, water: false });
  T.bubbleMaker({ x: 61, z: 6.5, h: 7 });
  reserve(61, 6.5, 3);
  T.many(
    'bush',
    [
      [24, 6],
      [22, 8],
      [-30, -26],
      [-34, -24],
    ],
    { color: 0x6fc992 },
  );
  T.many(
    'crate',
    [
      [29.4, 9.8],
      [30.8, 10.2],
    ],
    { look: 'barrel' },
  );
  b.sign({ x: 46.6, z: 19, ry: 0.2, text: '방울 연못. 오리 배와 통나무 물길을 타 봐!' });
  b.npc({
    x: 40.4,
    z: 11,
    ry: 0.3,
    name: '퐁당이',
    color: 'sky',
    outfit: { hat: 'sprout' },
    lines: ['폭포 뒤에서 자꾸 삐약 소리가 나.', '연못 오른쪽으로 돌아가면 굴이 있대!'],
  });
  b.heart(20, null, -28);
  b.coinLine([36, 14], [14, 13], 4);
  blooms(b, [
    [24, 12, 4, 1, 0.2],
    [66, 12, 4.8, 0, -0.4],
    [68.6, 10.4, 3.2, 3, -0.6],
    [-20, -2, 4.4, 2, 0.4],
    [-22.6, -0.6, 3, 0, 0.6],
    [-40, -26, 4.6, 4, 0.2],
  ]);
  boulders(b, [
    [27, -30, 1.4],
    [-14, -27, 1.2],
    [70, 1.6, 1.2],
    [-44, -1.6, 1],
  ]);
  trees(b, [
    [18, -34, 0, 1.6],
    [-30, -34, 1, 1.8],
    [-50, -34, 0, 1.7],
    [60, 24, 2, 1.7],
    [-16, 16, 0, 1.6],
    [22, 22, 1, 1.5],
    [-36, 14, 2, 1.6],
  ]);
  gate(b);
}

/** 오리 배를 타는 나루 */
function pier(b) {
  const parts = [];
  for (let i = 0; i < 9; i++) {
    parts.push(LP.place(LP.bevelBox(3, 0.22, 0.82, 0.05, i % 2 ? 0xd9a566 : 0xc98f55), { z: -i * 0.92 }));
  }
  for (const x of [-1.5, 1.5]) {
    for (const z of [0.2, -3.6, -7.4])
      parts.push(LP.cyl(0.16, 0.2, 4.4, 6, 0xa9744c, { top: 0xff9d95 }).translate(x, -3, z));
  }
  const at = { x: 37.4, y: W + 0.75, z: 5.2 };
  b.add(LP.place(LP.merge(parts), at), {
    collider: LP.box(3, 0.6, 8.4, 0).translate(at.x, at.y - 0.38, at.z - 3.7),
  });
  reserve(37.4, 2, 4);
}

function bridge(b) {
  const len = 21;
  const br = Decor.bridge(len, 4.6, 1.5);
  const z = -14;
  const y = Math.max(b.heightAt(0, z + len / 2), b.heightAt(0, z - len / 2)) + 0.1;
  b.add(LP.place(br.geo, { x: 0, y, z }), { collider: LP.place(br.deck, { x: 0, y, z }) });
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    b.coin(0, y + Math.sin(t * Math.PI) * 1.5 + 0.95, z + 8 - t * 16);
  }
  reserve(0, z, 6);
  // 서쪽 징검다리와 연잎 길
  for (let i = 0; i < 5; i++) {
    const x = -34 + (i % 2 ? 0.7 : -0.7);
    const sz = -6 - i * 3.4;
    b.add(
      LP.place(LP.cyl(1.5, 1.8, 3.4, 8, 0xd9c7ae, { up: 0xf1e3c6, jitter: 0.09, seed: i }), {
        x,
        y: W - 2.8,
        z: sz,
        ry: i,
      }),
    );
    b.coin(x, W + 1.6, sz);
  }
}

/** 물레방앗간: 물레가 개울물을 퍼 올린다 */
function mill(b) {
  const x = 15;
  const z = -3.4;
  const y = b.heightAt(x, z) - 0.2;
  b.add(LP.place(Houses.waterMill(), { x, y, z, ry: Math.PI / 2, s: 1.15 }));
  reserve(x, z, 5);
  const wheel = b.mesh(Houses.millWheel(2.9, 1.3));
  wheel.rotation.order = 'YXZ';
  wheel.rotation.y = Math.PI / 2;
  wheel.position.set(x, W + 1.9, z - 5.4);
  let speed = 0.7;
  b.object(
    wheel,
    (dt, t, game) => {
      speed += (0.7 - speed) * dt * 0.4;
      wheel.rotation.x += dt * speed;
      if (Math.random() < dt * 10 && Math.hypot(game.player.pos.x - x, game.player.pos.z - z) < 50)
        game.particles.burst({
          pos: new THREE.Vector3(x + 1.6, W + 0.4, z - 5.4),
          colors: [0xffffff, 0xa8efff],
          count: 2,
          speed: 2.4,
          up: 0.8,
          size: 0.14,
          life: 0.6,
          gravity: -9,
        });
    },
    { cull: 140 },
  );
  b.entity({
    id: 'wheel',
    signal: (game) => {
      speed = 7;
      game.audio.sfx('splash');
    },
  });
  b.toy.lever({ x: 9.4, z: -0.6, link: 'wheel', repeat: true, hint: '손잡이를 콩! 물레가 씽씽 돌 거야.' });
}

function waterfallCave(b) {
  const { x, z, y } = CAVE;
  FX.waterfall(b, { x, y: W - 0.2, z: z + 4.6, w: 9, h: 16.4, ry: 0, bulge: 2.2, speed: 1.1 });
  // 굴 지붕과 기둥 바위
  const rock = (w, h, d, at, s) =>
    LP.place(
      LP.paint(LP.roughen(new THREE.BoxGeometry(w, h, d, 4, 2, 3), 0.5, s), 0xe2c0a4, {
        up: 0x86cc62,
        top: 0xf2dcb8,
        jitter: 0.06,
      }),
      at,
    );
  b.add(
    LP.merge([
      rock(26, 5, 11, { x, y: y + 9.6, z: z - 1.5 }, 1),
      rock(4.4, 9, 5, { x: x - 10.6, y: y + 3.6, z: z + 1 }, 2),
      rock(4.4, 9, 5, { x: x + 10.6, y: y + 3.6, z: z + 1 }, 3),
      rock(17, 3, 7, { x: x - 1, y: y + 13, z: z - 2 }, 4),
    ]),
    { collide: false },
  );
  b.toy.baby({ x: x - 4.6, z: z - 1.6, hat: 0 });
  b.chest({ x: x + 4, z: z - 2, coins: 15 });
  b.coinRing(x, null, z - 0.6, 1.8, 6);
  const glows = [
    [-6.6, -2, 0x8ff0d0, 1.6],
    [6.8, -1.4, 0xffb0c4, 1.4],
    [0.6, -3, 0xffd58a, 1.5],
  ];
  for (const [dx, dz, c, s] of glows) {
    const g = Plants.glowShrooms(c, (s * 10) | 0);
    const at = { x: x + dx, y: b.heightAt(x + dx, z + dz) - 0.05, z: z + dz, s };
    b.add(LP.place(g.stem, at), { collide: false });
    b.add(LP.place(g.cap, at), { mat: 'softglow' });
  }
  reserve(x, z, 9);
  // 굴로 가는 징검돌
  for (const [sx, sz] of [
    [70, -30],
    [69.4, -34],
    [68.2, -37.6],
  ]) {
    const h = b.heightAt(sx, sz);
    if (h < W + 0.4)
      b.add(LP.place(LP.cyl(1.4, 1.7, 3, 8, 0xd9c7ae, { up: 0xf1e3c6, jitter: 0.09 }), { x: sx, y: W - 2.4, z: sz }));
  }
}

/** 통나무 물길: 산줄기 꼭대기까지 올라갔다가 폭포 옆으로 첨벙 */
function flume(b) {
  reserveTrack(FLUME, 5);
  b.ride.coaster({
    id: 'flume',
    label: '통나무 물길',
    car: 'log',
    cars: 1,
    side: 'left',
    coins: 18,
    vMin: 6,
    vMax: 19,
    lift: 7,
    quest: 'ride',
    path: FLUME,
    pillarOk: (x, z) => pathDist(x, z) > 4 && !(Math.abs(x - CAVE.x) < 10 && z < -34),
    onFinish: (g) => g.audio.sfx('splash_big'),
  });
  for (const [x, z, r] of [
    [87, -14, 9],
    [112, -17, 8],
    [66, -6, 7],
  ])
    reserve(x, z, r);
}

function lilies(b) {
  const pads = [];
  for (const [x, z, r, f] of [
    [38, -22, 2, 1],
    [35, -18.6, 1.3, 0],
    [30, -13, 1.8, 1],
    [46, -24, 1.5, 0],
    [42, -1, 1.7, 1],
    [-24, -17, 1.4, 1],
    [-52, -14, 1.7, 1],
    [-56, -11, 1.2, 0],
    [-64, -21, 1.6, 1],
    [14, -16, 1.3, 1],
  ])
    pads.push(LP.place(Plants.lilyPad(r, !!f, x), { x, z, ry: x }));
  b.object(b.mesh(LP.merge(pads), 'std', false), (dt, t, g, o) => {
    o.position.y = W + 0.05 + Math.sin(t * 1.1) * 0.05;
  });
  const reeds = [
    [27, -4, 1.4],
    [25.4, -7, 1.2],
    [29, -25, 1.5],
    [31.6, -28, 1.2],
    [68, -12, 1.4],
    [-50, -7, 1.3],
    [-68, -12, 1.4],
    [-69, -20, 1.2],
    [8, -21, 1.2],
    [-10, -7.4, 1.3],
  ];
  for (const [x, z, s] of reeds)
    b.prop(
      Plants.cattail((x * 3 + 90) | 0),
      { x, z, s, dy: -0.25 },
      { mat: 'foliage', cast: false, sway: 0.05, collide: false },
    );
  FX.fishes(b, Things.fish(), [
    [44, W, -16, 0.6],
    [52, W, -22, 2.4],
    [-46, W, -12, 1.5],
    [18, W, -15, 4.6],
  ]);
}

/** 불 코인을 먹고 얼음벽 녹이기 */
function gate(b) {
  b.checkpoint({ x: 3.4, z: 9, name: '개울 다리', yaw: 0 });
  b.elementCoin('fire', 0, null, -33);
  b.iceWall({ x: 0, z: -48, w: 14, h: 7, blockW: 26, blockH: 70 });
  b.npc({
    x: -5,
    z: -35,
    ry: 0.7,
    name: '벌벌이',
    color: 'sky',
    outfit: { back: 'scarf' },
    lines: [
      '으으, 대왕이 고갯길을 꽁꽁 얼려 버렸어.',
      '저 불의 코인을 먹으면 몸이 후끈해질걸?',
      '얼음벽에 찰싹 붙거나 불꽃을 쏴 봐!',
    ],
  });
  for (const [x, z, s] of [
    [-6.6, -43, 1.2],
    [6.4, -42.4, 1.5],
    [7.8, -39.6, 0.8],
    [-8, -40.4, 0.7],
  ]) {
    b.prop(
      LP.crystal({ h: 1.6 * s + 0.5, color: 0xa9e8ff, n: 4, seed: (z * -3) | 0 }),
      { x, z, dy: -0.1 },
      { collide: false },
    );
  }
  b.toy.iceBlock({ x: 9, z: -34 });
  b.toy.iceBlock({ x: 11.4, z: -32.6 });
  reserve(10, -33, 3);
  b.coinLine([0, -38], [0, -44], 3);
  b.coinLine([0, -53], [0, -66], 5);
  b.enemy({ x: -8, z: -29, range: 2.6, color: 0x7c9be0 });
}
