// 첨벙섬: 세 단 분수를 얼려 별조각까지, 물길 미끄럼틀, 배와 오리, 집채만 한 고무 오리
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { benches, bridge, groves, lamps } from './decor.js';
import { parasol } from './cove.js';
import { GOLD, lathe, pennant, range } from './shapes.js';
import { ISLE, ISLETS, LAKE } from './layout.js';

const { place, merge, cyl, ico, bevelBox, torus } = LP;
const [X, Z] = [ISLE.x, ISLE.z];
const FOUNT = { x: X, z: Z };

/** 집채만 한 고무 오리 */
function duck() {
  const c = 0xffcf3f;
  return merge([
    lathe(
      [
        [0, -1.6],
        [3.4, -1.3],
        [4.8, 0.2],
        [4.9, 1.6],
        [4, 3],
        [2, 3.7],
        [0, 3.8],
      ],
      16,
      c,
      { top: 0xffe98a },
    ).scale(1, 1, 1.18),
    ico(2.9, 2, c, { top: 0xffe98a }).translate(0, 6, 2.2),
    place(LP.cone(1.6, 3, 8, c), { y: 2.4, z: -5, rx: -1 }),
    ...[-1, 1].map((s) => place(ico(2.2, 1, 0xffbf2f).scale(0.35, 0.75, 1.15), { x: s * 4.6, y: 1.9, z: -0.5, rz: s * -0.25 })),
    ico(1.15, 1, 0xff8a3c).scale(1.25, 0.42, 1.1).translate(0, 5.5, 5),
    ico(1, 1, 0xf2703a).scale(1.1, 0.3, 0.9).translate(0, 5.05, 4.8),
    ...[-1, 1].flatMap((s) => [
      ico(0.48, 1, 0x2f2650)
        .scale(1, 1.25, 0.5)
        .translate(s * 1.2, 6.8, 4.55),
      ico(0.17, 1, 0xffffff).translate(s * 1.2 + 0.14, 7.1, 4.82),
      ico(0.4, 1, 0xff9a6a)
        .scale(1, 0.6, 0.4)
        .translate(s * 2, 5.7, 4.1),
    ]),
    cyl(1.3, 1.5, 0.4, 12, 0xff7f9f).translate(0, 8.6, 1.9),
    cyl(0.9, 1, 1.5, 12, 0xff9fb8).translate(0, 9, 1.9),
    ico(0.4, 1, 0xfff1de).translate(0, 10.7, 1.9),
  ]);
}

/** 세 단 분수. 물은 유리 재질 원판과 물줄기 */
function fountain(b) {
  const std = merge([
    lathe(
      [
        [4.3, 0],
        [4.7, 0.9],
        [4.3, 1],
        [3.9, 0.5],
        [0, 0.4],
      ],
      20,
      0xf6d9ee,
      { top: 0xffffff },
    ),
    lathe(
      [
        [0.9, 0.4],
        [0.75, 2.4],
        [1.1, 3],
        [3.1, 3.9],
        [3.2, 4.2],
        [2.8, 4.1],
        [0, 3.7],
      ],
      18,
      0xe2c2ee,
      { top: 0xffffff },
    ),
    lathe(
      [
        [0.6, 3.8],
        [0.5, 5.4],
        [0.8, 5.9],
        [2, 6.6],
        [2.1, 6.9],
        [1.8, 6.8],
        [0, 6.5],
      ],
      16,
      0xf6d9ee,
      { top: 0xffffff },
    ),
    cyl(0.5, 0.6, 1.2, 10, 0xe2c2ee).translate(0, 6.4, 0),
    cyl(1.7, 1.5, 0.5, 14, GOLD).translate(0, 7.6, 0),
  ]);
  b.prop(std, { ...FOUNT, dy: 0 });
  const water = b.mesh(
    merge([
      cyl(4, 4, 0.08, 20, 0x8fe6f4).translate(0, 0.72, 0),
      cyl(2.9, 2.9, 0.08, 18, 0x8fe6f4).translate(0, 4.08, 0),
      cyl(1.85, 1.85, 0.08, 16, 0x8fe6f4).translate(0, 6.78, 0),
    ]),
    'glass',
    false,
  );
  water.position.set(X, ISLE.y, Z);
  b.object(water, null, { cull: 110 });
  let acc = 0;
  b.animate((dt, t, g) => {
    if ((acc += dt) < 0.07 || g.player.pos.distanceTo(water.position) > 70) return;
    acc = 0;
    for (const [r, y] of [
      [3, 4.3],
      [1.9, 7],
    ]) {
      const a = Math.random() * 6.28;
      g.particles.burst({
        pos: new THREE.Vector3(X + Math.sin(a) * r, ISLE.y + y, Z + Math.cos(a) * r),
        colors: [0xffffff, 0x9fe6ff],
        count: 2,
        speed: 0.8,
        up: 0.8,
        gravity: -9,
        size: 0.16,
        life: 0.9,
      });
    }
  });
}

/** 분수 둘레의 물기둥 셋: 얼리면 계단이 된다 */
function geysers(b, story) {
  let frozen = 0;
  range(3, (i) => {
    const a = 0.5 + i * 0.66;
    const g = b.geyser({ x: X + Math.sin(a) * 6.3, z: Z + Math.cos(a) * 6.3, h: 2.2 + i * 2.05, r: 1.35, color: 0xf6d9ee });
    const hit = g.hit.bind(g);
    g.hit = (el, game) => {
      const was = g.active;
      hit(el, game);
      if (!was || g.active) return;
      frozen++;
      if (frozen === 3) story.light('ice', game);
      else game.toast(`분수 ${frozen}개를 얼렸어! ${3 - frozen}개 더!`);
    };
  });
  b.star(X, ISLE.y + 9.4, Z);
  b.elementCoin('ice', X - 8, null, Z - 9.5);
  b.elementCoin('ice', X + 9.5, null, Z + 5);
  story.lamp('ice', { x: X - 6, z: Z + 9.5 });
}

export function buildLake(b, story) {
  const T = b.toy;
  const west = bridge(b, [86, -3], [111, -1]);
  bridgeMouth(b, west);
  const north = bridge(b, [126, -45], [126, -13.5], { colors: [0xbfe6f4, 0xfff1de] });
  for (let i = 1; i < 6; i++) {
    b.coin(...west(i / 6));
    b.coin(...north(i / 6));
  }
  fountain(b);
  geysers(b, story);
  const D = b.mesh(duck());
  const at = { x: 104, z: 29 };
  b.object(
    D,
    (dt, t) => {
      D.position.set(
        at.x + Math.sin(t * 0.21) * 1.6,
        LAKE.level + 0.7 + Math.sin(t * 1.1) * 0.2,
        at.z + Math.cos(t * 0.17) * 1.6,
      );
      D.rotation.set(Math.sin(t * 0.9) * 0.03, -1.15 + Math.sin(t * 0.13) * 0.4, Math.sin(t * 1.3) * 0.04);
    },
    { cull: 230 },
  );
  D.scale.setScalar(1.12);
  b.level.physics.addDynamic(cyl(4.6, 4.6, 7, 12, 0).translate(0, 2, 0), D, {});

  b.ride.slide({
    id: 'water',
    label: '첨벙 물길',
    lift: [X + 3, Z + 12.5],
    coins: 18,
    quest: 'ride',
    path: [
      [126, 21, -11],
      [138, 20, -19],
      [149, 18, -13],
      [155, 15.6, 1],
      [151, 13.4, 15],
      [140, 11.4, 24],
      [126, 9.6, 27],
      [112, 8, 21],
      [104, 6.7, 9],
      [101.5, 5.6, -4],
      [105, 4, -14],
      [113, 2.4, -14.5],
      [119, 1.7, -9],
    ],
  });
  b.ride.vehicle({ id: 'boat', kind: 'boat', x: 92, y: LAKE.level - 0.1, z: 14, ry: 1.2, quest: 'car' });
  b.ride.vehicle({ id: 'duckboat', kind: 'duck', x: 141, y: LAKE.level - 0.1, z: 13.5, ry: 1, quest: 'car' });
  T.ringRace({
    x: X + 11,
    z: Z + 9.5,
    ry: -2.2,
    title: '오리배 물길 경주',
    how: '배를 타고 고리를 통과해!',
    quest: 'game',
    r: 3.4,
    time: 42,
    rings: [
      [146, 0.6, 14],
      [158, 0.6, 14],
      [160, 0.6, -2],
      [153, 0.6, -6],
      [146, 0.6, 4],
      [138, 0.6, 32],
      [124, 0.6, 34],
      [113, 0.6, 38],
    ],
  });
  T.fish({ x: 146, z: -4, y: LAKE.level, water: false });
  T.fish({ x: 112, z: -26, y: LAKE.level, water: false });
  T.fish({ x: 126, z: 38, y: LAKE.level, water: false });
  T.bubbleMaker({ x: X - 11, z: Z + 2.5 });
  T.many(
    'crate',
    [
      [X + 10, Z - 7],
      [X + 11.6, Z - 6.4],
      [X + 11, Z - 4.8],
    ],
    { look: 'sandcastle' },
  );
  T.many(
    'crate',
    [
      [ISLETS[0].x - 2, ISLETS[0].z + 2.4],
      [ISLETS[1].x + 2.6, ISLETS[1].z + 1],
    ],
    { look: 'coral' },
  );
  T.ball({ x: X - 3, z: Z + 13, look: 'beach' });
  T.critter({ x: X + 6, z: Z - 11, kind: 'crab' });
  T.critter({ x: 126, z: -52, kind: 'frog' });
  T.baby({ x: ISLETS[0].x + 1.5, z: ISLETS[0].z - 1.5, color: 0x7fcaf6, hat: 3 });
  b.chest({ x: ISLETS[1].x, z: ISLETS[1].z, ry: -2.2, coins: 15 });
  b.heart(ISLETS[1].x - 2.6, null, ISLETS[1].z - 2);
  T.trampoline({ x: ISLETS[0].x - 1.6, z: ISLETS[0].z - 1.4, color: 0x7fcaf6 });
  b.npc({
    x: X - 12.6,
    z: Z - 6.4,
    ry: -0.9,
    name: '물놀이 요원',
    color: 'sky',
    lines: ['솟는 분수 셋을 꽁꽁 얼려 봐!', '얼음 계단 꼭대기에 별조각이 있어!', '배를 타고 작은 섬에 가면 아기가 있어!'],
  });
  b.sign({ x: X + 5.6, z: Z + 14.6, text: '여기서 방울을 타면 물길 꼭대기로!', icon: 'ride' });
  for (const [x, z, c, r] of [
    [X + 13, Z - 1, 0xff7f9f, 2],
    [X - 12, Z + 7.6, 0x7fcaf6, -1],
    [X + 4.6, Z - 14, 0xffc14f, 0.6],
    [ISLETS[1].x + 0.8, ISLETS[1].z - 3.4, 0xb79bff, 1],
  ])
    b.prop(parasol(c), { x, z, ry: r }, { collide: false });
  const palm = LP.palm({ h: 6.4, seed: 5 });
  b.scatter(
    palm,
    [
      [X + 14.6, Z + 4],
      [X - 14.8, Z + 4.4],
      [X - 3, Z - 15],
      [ISLETS[0].x + 3, ISLETS[0].z + 2],
      [ISLETS[1].x - 3, ISLETS[1].z + 3],
      [92, -14],
      [90, 26],
      [104, 50],
      [146, 50],
    ].map(([x, z], i) => ({ x, z, ry: i * 1.7, s: 0.8 + (i % 3) * 0.2 })),
    { cast: true },
  );
  for (const [x, z] of [
    [X - 15.6, Z - 7],
    [X + 14, Z + 8.6],
  ])
    b.prop(pennant(6, 0xff7f9f, 1.4), { x, z }, { collide: false });
  lamps(
    b,
    [
      [122, -47.5, 0],
      [130.6, -47, 3],
    ].map(([x, z, ry]) => ({ x, z, ry })),
    0x5fb4e8,
  );
  benches(
    b,
    [
      [75, -10.4, 1.9],
      [114, -44.2, Math.PI],
    ],
    0x8fd2ee,
  );
  lilies(b);
  groves(b, 'cotton', [
    [84, -22, 7, 3],
    [158, 56, 7, 4],
  ]);
  groves(b, 'spire', [
    [162, -34, 5, 4],
    [92, 54, 5, 3],
  ]);
  groves(
    b,
    'flower',
    [
      [86, -14, 6, 6],
      [112, -50, 7, 6],
      [140, -46, 7, 6],
      [120, 52, 9, 8],
    ],
    { gap: 1.5 },
  );
}

/** 섬 다리 어귀: 넓은 나무 깔때기와 산호 울타리로 저절로 다리에 들어서게 한다 */
function bridgeMouth(b, west) {
  const from = [86, -3];
  const to = [111, -1];
  const ry = Math.atan2(to[0] - from[0], to[1] - from[1]);
  const at = (x, z) => [from[0] + x * Math.cos(ry) + z * Math.sin(ry), from[1] - x * Math.sin(ry) + z * Math.cos(ry)];
  const y0 = b.heightAt(...from);
  // 널빤지: 바깥은 12m, 다리 쪽은 5m
  const planks = range(6, (i) => {
    const t = i / 5;
    const w = 5 + 7 * t * t;
    const [x, z] = at(0, -0.6 - i * 1.02);
    return place(bevelBox(w, 0.3, 0.98, 0.05, i % 2 ? 0xffc6d6 : 0xfff1de), { x, z, y: Math.max(y0, b.heightAt(x, z)) - 0.2, ry });
  });
  b.add(merge(planks));
  const coral = [0xff7f9f, 0xffa05c, 0xc49bff, 0xff9fc8];
  const parts = [];
  for (const s of [-1, 1]) {
    // 깔때기를 따라가다 물가를 따라 10m
    const line = [at(s * 2.6, 0), at(s * 3.6, -3), at(s * 6.3, -6)];
    const a0 = Math.atan2((line[2][1] - LAKE.z) / LAKE.rz, (line[2][0] - LAKE.x) / LAKE.rx);
    for (let i = 1; i <= 5; i++) {
      const a = a0 + s * i * 0.056;
      line.push([LAKE.x + Math.cos(a) * LAKE.rx * 1.15, LAKE.z + Math.sin(a) * LAKE.rz * 1.15]);
    }
    line.forEach(([x, z], i) => {
      const y = b.heightAt(x, z) - 0.1;
      if (i > 2)
        parts.push(
          ...range(4, (k) =>
            place(cyl(0.12, 0.24, 1.5 - k * 0.18, 6, coral[(i + k) % 4], { top: 0xffe6da }), { x: x + Math.sin(k * 1.7) * 0.3, z: z + Math.cos(k * 1.7) * 0.3, y, rx: Math.sin(k * 2) * 0.35, rz: Math.cos(k * 2) * 0.35 }),
          ),
        );
      else parts.push(place(merge([cyl(0.2, 0.26, 1.5, 7, 0x7a68d0), ico(0.32, 1, GOLD).translate(0, 1.6, 0)]), { x, z, y }));
      const n = line[i + 1];
      if (!n) return;
      const l = Math.hypot(n[0] - x, n[1] - z);
      const turn = Math.atan2(n[0] - x, n[1] - z);
      const y1 = b.heightAt(...n) - 0.1;
      for (const h of [0.6, 1.15])
        parts.push(place(cyl(0.07, 0.07, l, 5, 0xfff1de).rotateX(Math.PI / 2).translate(0, 0, 0), { x, z, y: y + h, ry: turn, rx: -Math.atan2(y1 - y, l) }));
      b.level.physics.addWall(new THREE.BoxGeometry(0.4, 2.6, l + 0.3).rotateY(turn).translate((x + n[0]) / 2, (y + y1) / 2 + 1.1, (z + n[1]) / 2));
    });
  }
  b.add(merge(parts), { collide: false });
  // 잇달아 두 번 빠지면 방울이 다리 한가운데에 내려 준다
  const mid = new THREE.Vector3(...west(0.5));
  let falls = 0;
  let last = -99;
  let was = 'play';
  b.animate((dt, t, game) => {
    const p = game.player;
    if (p.state === 'bubble' && was !== 'bubble' && p.pos.x > 80 && p.pos.x < 112 && Math.abs(p.pos.z + 2) < 16) {
      falls = t - last < 45 ? falls + 1 : 1;
      last = t;
    }
    was = p.state;
    if (falls && (t - last > 45 || p.pos.x > 112)) falls = 0;
    if (falls && p.state === 'play' && p.pos.x < 108) p.safe = [mid.clone()];
  });
}

/** 물 위에 떠 있는 연잎과 튜브: 남쪽 물가에서 보물 섬으로 폴짝폴짝. 배 경주길(고리 6~8)과 겹치지 않게 동쪽으로 붙였다 */
function lilies(b) {
  const pad = merge([cyl(1.7, 1.5, 0.28, 12, 0x6fcf9a, { top: 0xb4ec9a }), ico(0.34, 1, 0xff9fc8).translate(0.9, 0.42, 0.7)]);
  range(4, (i) => {
    const t = i / 3;
    const x = 143.5 + t * 4 + Math.sin(i * 1.9) * 0.8;
    const z = 45.6 - t * 11;
    b.prop(pad.clone(), { x, y: LAKE.level + 0.16, z, ry: i });
    b.coin(x, LAKE.level + 1.4, z);
  });
  const ring = place(torus(1.1, 0.42, 6, 14, 0xffffff), { rx: Math.PI / 2 });
  b.scatter(
    ring,
    [
      [108, -14],
      [146, -30],
      [156, 20],
      [98, 20],
      [120, 45],
      [104, 40],
    ].map(([x, z], i) => ({ x, y: LAKE.level + 0.1, z, ry: i, color: [0xff7f9f, 0xffd257, 0x7fe0a0, 0xb79bff][i % 4] })),
    { tint: true },
  );
}
