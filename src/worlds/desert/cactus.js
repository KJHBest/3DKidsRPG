// 선인장 꽃동산: 꽃 발판을 딛고 거대 선인장 꼭대기까지. 별 하나가 꽃 속에 있다
import { closer, yawTo } from './play.js';
import * as P from './props.js';
import { ZONES } from './layout.js';
import { palms, pokes } from './util.js';

const { C } = P;
const Q = ZONES.cactus;
const GREEN = 0x3f9a6b;
const GREEN_HI = 0x9fd67a;
export const GIANT = { x: 118, z: 6, h: 15.5 };
/** 거대 선인장을 감아 오르는 발판 [각도, 거리, 높이, 반지름] */
const PADS = [
  [0.2, 6.6, 1.5, 2.0],
  [1.05, 6.4, 3.0, 1.9],
  [1.9, 6.2, 4.5, 1.9],
  [2.75, 6.0, 6.0, 1.9],
  [3.6, 5.8, 7.5, 1.8],
  [4.45, 5.6, 9.0, 1.8],
  [5.3, 5.3, 10.5, 1.8],
  [6.15, 5.0, 12.0, 1.8],
  [7.0, 4.6, 13.6, 1.8],
];

/** 세로 골이 있는 통통한 기둥 */
function trunk(b, r, h, color = GREEN, top = GREEN_HI) {
  const { LP } = b;
  const ribs = 9;
  const g = new b.THREE.CylinderGeometry(r, r * 1.05, h, ribs * 2, 7).translate(0, h / 2, 0);
  const cap = new b.THREE.SphereGeometry(r, ribs * 2, 5, 0, Math.PI * 2, 0, Math.PI / 2)
    .scale(1, 0.8, 1)
    .translate(0, h, 0);
  const wave = (geo) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      const k = Math.round((Math.atan2(z, x) / (Math.PI * 2)) * ribs * 2) % 2 ? 0.82 : 1.08;
      p.setX(i, x * k);
      p.setZ(i, z * k);
    }
    return geo;
  };
  return LP.merge([
    LP.paint(wave(g), color, { top, topMix: 0.35, jitter: 0.05 }),
    LP.paint(wave(cap), color, { top, jitter: 0.05 }),
  ]);
}
/** 큰 꽃: 꼭대기와 발판에 쓴다 */
function bloom(b, r, color, inner = 0xffd34d) {
  const { LP } = b;
  const parts = [];
  for (let i = 0; i < 9; i++) {
    const petal = LP.paint(
      new b.THREE.IcosahedronGeometry(r * 0.5, 1).scale(1.15, 0.18, 0.62).translate(r * 0.62, 0, 0),
      color,
      { top: 0xffffff, topMix: 0.25, seed: i },
    );
    parts.push(LP.place(petal, { ry: (i / 9) * Math.PI * 2, rz: 0.12, y: 0.05 * (i % 2) }));
  }
  parts.push(LP.paint(new b.THREE.IcosahedronGeometry(r * 0.42, 1).scale(1, 0.32, 1), inner));
  return LP.merge(parts);
}

export function buildCactus(b) {
  buildGiant(b);
  buildGarden(b);
  buildPlay(b);
}

function buildGiant(b) {
  const { LP, THREE } = b;
  const { x, z, h } = GIANT;
  const y = b.heightAt(x, z);
  const solid = (r, hh, dx, dy, dz) =>
    new THREE.CylinderGeometry(r, r, hh, 10).translate(x + dx, y + dy + hh / 2, z + dz);
  b.add(trunk(b, 3, h - 2.4).translate(x, y - 0.4, z), { collider: solid(2.9, h, 0, -0.4, 0), far: true });
  // 만세하는 두 팔
  const arms = [
    [-1, 5.2, 3.6, 4.2, 1.35], // 이 팔 끝이 다섯째 발판을 받친다
    [1, 6.4, 10.6, 4.6, 1.25],
  ];
  for (const [s, dx, dy, hh, r] of arms) {
    const elbow = P.limb(
      [
        [s * 2, dy - 2.4, -1],
        [s * dx * 0.8, dy - 2.6, -1.4],
        [s * dx, dy - 0.6, -1.6],
        [s * dx, dy + 0.6, -1.6],
      ],
      r,
      r,
      GREEN,
      { n: 8, seg: 9 },
    );
    b.add(elbow.translate(x, y, z), { collide: false, far: true });
    b.add(trunk(b, r, hh).translate(x + s * dx, y + dy, z - 1.6), {
      collider: solid(r, hh + 1, s * dx, dy, -1.6),
      far: true,
    });
    if (s > 0)
      b.add(bloom(b, r * 1.7, 0xffb65c).translate(x + s * dx, y + dy + hh + r * 0.85, z - 1.6), { collide: false });
  }
  // 웃는 얼굴 (길 쪽을 본다)
  const face = [];
  for (const s of [-1, 1]) {
    face.push(LP.place(LP.ico(0.55, 1, 0x3a2340), { x: s * 1.15, y: 9.4, z: 2.75, sz: 0.4, sy: 1.25 }));
    face.push(LP.place(LP.ico(0.18, 0, 0xffffff), { x: s * 1.15 + 0.18, y: 9.7, z: 2.98 }));
    face.push(LP.place(LP.ico(0.42, 1, 0xff8f8a), { x: s * 1.85, y: 8.6, z: 2.35, sz: 0.4, sy: 0.7 }));
  }
  face.push(LP.place(LP.torus(0.45, 0.12, 5, 9, 0x3a2340), { y: 8.7, z: 2.85, sy: 0.6, rz: Math.PI }));
  b.add(LP.merge(face).rotateY(-0.9).translate(x, y, z), { collide: false, far: true });

  // 꼭대기 꽃과 별
  const crown = y + h - 0.35;
  b.add(LP.cyl(3.4, 2.4, 0.7, 16, GREEN, { up: GREEN_HI }).translate(x, crown - 0.35, z), { far: true });
  b.add(bloom(b, 5, 0xff6fa8).translate(x, crown + 0.42, z), { collide: false, far: true });
  b.star(x, crown + 2.4, z);

  // 감아 오르는 꽃 발판
  PADS.forEach(([a, d, up, r], i) => {
    const px = x + Math.sin(a) * d;
    const pz = z + Math.cos(a) * d;
    const color = [0xff9fc6, 0xffd34d, 0xfff0f6, 0xffa45c][i % 4];
    // 낮은 두 발판은 밑으로 끼어 들어가지 않게 땅까지 이어진 통통한 그루터기다
    const deep = i < 2 ? up + 0.6 : 0.42;
    b.add(LP.cyl(r, r * 0.72, deep, 12, GREEN, { up: GREEN_HI }).translate(px, y + up - deep, pz));
    b.add(bloom(b, r * 1.02, color).translate(px, y + up + 0.03, pz), { collide: false });
    const stem = P.limb(
      [
        [px, y + up - 0.4, pz],
        [LP.lerp(px, x, 0.5), y + up - 1.4, LP.lerp(pz, z, 0.5)],
        [x, y + up - 1.7, z],
      ],
      0.32,
      0.5,
      GREEN,
      { n: 5 },
    );
    b.add(stem, { collide: false });
    b.coin(px, y + up + 1.1, pz);
  });
}
/** 발판 위 자리(로봇 길 안내용) */
export const padSpots = (y) => PADS.map(([a, d, up]) => [GIANT.x + Math.sin(a) * d, y + up, GIANT.z + Math.cos(a) * d]);

function buildGarden(b) {
  const { LP } = b;
  const clear = (x, z) => Math.hypot(x - GIANT.x, z - GIANT.z);
  // 계단 언덕마다 색이 다른 선인장 무리
  const groups = [
    [100, 24, 5, 0x3f9a6b],
    [139, 22, 6, 0x4aa58c],
    [142, -6, 5, 0x6aa84f],
    [104, -20, 5, 0x3f9a6b],
    [92, -4, 4, 0x4aa58c],
    [126, 38, 4, 0x6aa84f],
  ];
  const R = LP.rng(17);
  for (const [gx, gz, n, color] of groups) {
    for (let i = 0; i < n; i++) {
      const a = R() * 6.28;
      const d = i ? R.range(2.4, 7) : 0;
      const h = i ? R.range(2, 4.6) : R.range(6, 8.5);
      const x = gx + Math.cos(a) * d;
      const z = gz + Math.sin(a) * d;
      if (clear(x, z) < 11) continue;
      b.toy.poke({
        x,
        z,
        ry: R() * 6,
        geo: P.cactus({ h, seed: i + gx, color }),
        react: 'sway',
        sfx: 'rustle',
        colors: [0xff9fc6, 0xffe066],
        coins: i ? 1 : 3,
        collide: true,
        r: 0.7,
      });
    }
  }
  const barrel = P.barrelCactus(3);
  pokes(
    b,
    barrel,
    [
      [108, 18],
      [126, -12],
      [133, 14],
      [100, 6],
      [112, -26],
      [136, 32],
    ].map(([x, z]) => ({ x, z, s: 1.35 })),
    { react: 'squash', bounce: 15, collide: true, sfx: 'bounce', coins: 1 },
  );
  const ok = (x, z) => clear(x, z) > 9 && clear(x, z) < 40;
  const spots = b.randomPoints([80, -34, 156, 46], 150, { seed: 12, minDist: 2.4, ok });
  const kinds = [0xff7eb6, 0xffc93c, 0xffffff, 0xc58bff];
  kinds.forEach((color, i) =>
    b.scatter(
      LP.flower({ color, h: 0.55, r: 0.22 }),
      spots.filter((_, k) => k % 4 === i),
    ),
  );
  b.grass({
    area: [84, -28, 152, 42],
    count: 1100,
    h: 0.45,
    color: 0x8fae4e,
    tip: 0xe6ea8c,
    ok: (x, z) => ok(x, z) && LP.noise2(x * 0.09, z * 0.09, 2) > -0.05,
  });
  palms(b, [
    [86, 34, 7, 1],
    [150, 30, 8, 2],
    [90, -26, 6.4, 3],
  ]);
}

function buildPlay(b) {
  const T = b.toy;
  const { LP } = b;
  T.whack({
    x: 131,
    z: 3,
    ry: -Math.PI / 2,
    title: '미어캣 콩콩',
    how: '쏙 나오는 미어캣 머리를 콩! 밟아 줘.',
    dirt: 0xd9a066,
    moleColor: 0xe9b872,
    quest: 'play',
  });
  T.many(
    'flowerBed',
    [
      [106, 33],
      [95, 27],
      [122, -23],
    ],
    { flower: 'daisy', colors: [0xff8fb8, 0xffd34d, 0xffffff], quest: 'garden' },
  );
  b.elementCoin('water', 104, null, 25);
  b.elementCoin('water', 114, null, -22);
  T.many(
    'butterflies',
    [
      [112, 26],
      [130, -16],
      [98, -10],
    ],
    {},
  );
  T.critter({ x: 126, z: 22, kind: 'ladybug' });
  T.critter({ x: 108, z: -8, kind: 'chick' });
  T.baby({ x: 140.6, z: -13.5 });
  T.trampoline({ x: 145, z: 12, color: 0xff8fb8, trim: C.gold, skin: 0x3f9a6b });
  T.many(
    'bush',
    [
      [138.5, -13],
      [142.5, -14.6],
      [97, -14],
      [124, 42],
    ],
    { color: 0x4fae5a, top: 0xc8ea7a, flowers: true },
  );
  T.many(
    'pinwheel',
    [
      [110, 12],
      [126, 15],
      [111, -4],
    ],
    { colors: [0xff8fb8, 0xffd34d, 0x8fe3c0, 0xffffff] },
  );
  const petals = b.ride.swingRide({
    id: 'petals',
    label: '꽃잎 그네',
    x: 94,
    z: -32,
    ry: 0.9,
    colors: [0xff8fb8, 0xfff0f4],
    trim: C.gold,
    quest: 'ride',
  });
  closer(petals, { dist: 9, pitch: 0.1, k: 1, chase: true, yaw: yawTo([94, -32], [0, 20]) });
  b.bounce({ x: 109.5, z: 10, power: 15, r: 1.3, color: 0xff9fc6 });
  const aloe = LP.merge(
    Array.from({ length: 9 }, (_, i) =>
      LP.place(LP.cone(0.3, 2, 4, i % 2 ? 0x5fb88a : 0x86cf9a), { rx: 0.75, ry: i * 0.7 }),
    ),
  );
  pokes(
    b,
    aloe,
    [
      [103, 12],
      [121, 27],
      [134, -20],
      [146, 24],
      [90, 8],
    ],
    { react: 'squash', sfx: 'rustle', coins: 1 },
  );
  b.npc({
    x: 107.5,
    z: 14,
    ry: -0.8,
    name: '따끔이',
    color: 'mint',
    outfit: { hat: 'flower' },
    lines: ['나무만 한 선인장 꼭대기에 별이 피었어!', '꽃 발판을 빙글빙글 돌며 올라가 봐.'],
  });
  b.sign({ x: 98, z: 18.5, text: '꽃밭이 목말라해. 물 슬라임이 물을 주면 활짝!', ry: -1.2 });
  b.checkpoint({ x: 104, z: 13.4, yaw: -1.4, name: Q.name });
  b.heart(150, null, 2);
  b.coinLine([54, 27], [92, 15], 8);
  b.coinLine([135, 60], [131, 46], 4);
  b.enemy({ x: 98, z: 30, range: 3.5, color: 0xa8456e });
}
