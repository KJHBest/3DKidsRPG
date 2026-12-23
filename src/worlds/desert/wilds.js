// 구역 사이의 들판: 무리 지은 선인장·바위·풀, 새와 회전초, 카메라 연출
import * as P from './props.js';
import * as S from './fx.js';
import { rubble } from './rocks.js';
import { ZONES, open } from './layout.js';
import { pokes, ripples, rockTower } from './util.js';

export function buildWilds(b) {
  buildClusters(b);
  buildGround(b);
  buildLiving(b);
  buildVistas(b);
}

/** 길에서 보이는 자리마다 무리 하나씩: 큰 것 하나 + 작은 것 여럿 */
function buildClusters(b) {
  const { LP } = b;
  const R = LP.rng(91);
  const spots = [
    [-62, 109, 'cactus'],
    [-64, 46, 'rock'],
    [-72, 2, 'cactus'],
    [-60, -12, 'rock'],
    [-68, -62, 'cactus'],
    [-66, 122, 'rock'],
    [-150, 72, 'cactus'],
    [-158, -28, 'rock'],
    [54, 108, 'cactus'],
    [60, 44, 'rock'],
    [68, -2, 'cactus'],
    [60, -14, 'rock'],
    [72, -66, 'rock'],
    [66, -110, 'cactus'],
    [-64, -120, 'rock'],
    [62, -160, 'rock'],
    [-62, -180, 'cactus'],
    [150, 56, 'rock'],
    [36, 114, 'rock'],
    [-36, 108, 'cactus'],
    [156, -30, 'cactus'],
  ];
  const cacti = [0, 1, 2].map((i) =>
    P.cactus({ h: 2.2 + i * 1.3, seed: 31 + i, color: [0x3f9a6b, 0x4aa58c, 0x6aa84f][i] }),
  );
  spots.forEach(([x, z, kind], i) => {
    if (kind === 'rock') {
      const h = R.range(5, 11);
      rockTower(b, { x, z, r: h * R.range(0.5, 0.75), h, seed: 60 + i, seg: 10 });
      const a = R() * 6.28;
      const s = h * 0.45;
      rockTower(b, {
        x: x + Math.cos(a) * h * 0.95,
        z: z + Math.sin(a) * h * 0.95,
        r: s * 0.8,
        h: s,
        seed: 80 + i,
        seg: 9,
      });
      b.prop(rubble({ r: 3, n: 6, seed: i }), { x: x - Math.cos(a) * h * 0.8, z: z - Math.sin(a) * h * 0.8 });
      b.toy.crate({ x: x - Math.cos(a) * h * 1.15, z: z - Math.sin(a) * h * 1.15, look: i % 2 ? 'pot' : 'crystal' });
      return;
    }
    const list = Array.from({ length: 5 }, (_, k) => {
      const a = k * 1.3 + i;
      const d = k ? 2 + k * 0.8 : 0;
      return { x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, ry: a, s: k ? 0.8 : 1.7 };
    });
    list.forEach((p, k) =>
      pokes(b, cacti[(k + i) % 3], [p], {
        react: 'sway',
        sfx: 'rustle',
        colors: [0xff9fc6, 0xffe066],
        collide: true,
        r: 0.6,
        coins: k ? 0 : 2,
      }),
    );
  });
}

function buildGround(b) {
  const { LP } = b;
  const near = (x, z, id, k = 1) => Math.hypot(x - ZONES[id].x, z - ZONES[id].z) < ZONES[id].r * k;
  // 마른 풀 무더기: 노이즈로 뭉친 곳에만
  const patch = (x, z) => LP.noise2(x * 0.05, z * 0.05, 21) > 0.28;
  const dry = (x, z) => open(x, z, 2) && patch(x, z) && !near(x, z, 'dunes') && !near(x, z, 'harbor', 0.9);
  b.grass({ area: [-168, -240, 168, 164], count: 3400, h: 0.62, color: 0xc79a4e, tip: 0xffe9a0, ok: dry, seed: 7 });
  const stones = b.randomPoints([-170, -244, 170, 166], 170, {
    seed: 14,
    minDist: 4,
    scale: [0.5, 1.5],
    ok: (x, z) => open(x, z, 1.5) && !near(x, z, 'dunes'),
  });
  b.scatter(LP.rock(0.55, 0xd98a68, { up: 0xffd9a8, seed: 2 }), stones);
  // 바람 자국: 길쭉한 모래 물결
  const wave = LP.paint(new b.THREE.SphereGeometry(1, 8, 3, 0, 6.283, 0, 1.57).scale(3.6, 0.1, 0.42), 0xf6cf92);
  const waves = b.randomPoints([-168, -240, 168, 164], 200, {
    seed: 33,
    minDist: 2.8,
    scale: [0.7, 1.7],
    ok: (x, z) => open(x, z, 2) && LP.noise2(x * 0.04, z * 0.04, 8) < 0,
  });
  ripples(b, wave, waves);
}

function buildLiving(b) {
  S.whale(b, { x: 220, y: 12, z: -40, span: 70, s: 2.4 });
  S.whale(b, { x: -210, y: 14, z: 40, span: 60, s: 2 });
  S.birds(b, { x: 0, y: 26, z: 30 });
  S.birds(b, { x: 0, y: 52, z: -165, r: 36, n: 6, color: 0xffe6ee });
  S.birds(b, { x: -112, y: 34, z: -110, r: 22, n: 4, color: 0xffd9b0 });
  S.tumbleweed(b, [-24, -6, 24, -2], { phase: 0.2 });
  S.tumbleweed(b, [-86, 78, -40, 96], { phase: 0.6, speed: 4 });
  S.tumbleweed(b, [60, -50, 96, -30], { phase: 0.1, speed: 4 });
  S.tumbleweed(b, [-112, -84, -128, -40], { phase: 0.5, speed: 4 });
  S.floatingRuins(b, [
    [-58, 30, -98, 2.2],
    [-66, 38, -112, 1.4],
    [60, 34, -104, 2],
    [68, 27, -90, 1.2],
    [54, 42, -120, 1.3],
  ]);
  for (const [p, q, n] of [
    [[-74, -34], [-44, -21], 5],
    [[44, -21], [68, -34], 5],
    [[74, -40], [96, -74], 6],
    [[-58, 135], [-34, 137.5], 4],
    [[34, 137.5], [58, 134.5], 4],
    [[132, 62], [122, 24], 5],
    [[-96, -204], [-112, -182], 4],
    [[98, -176], [100, -146], 5],
    [[-126, -14], [-120, -36], 4],
  ])
    b.coinLine(p, q, n);
}

/** 큰 풍경 앞에서는 카메라를 살짝 눕힌다 */
function buildVistas(b) {
  S.vistas(b, [
    [-20, 152, 20, 108, 0.24],
    [-14, 10, 14, -44, 0.2],
    [-20, -96, 20, -130, 0.2],
    [-12, -138, 12, -182, 0.3],
    [-132, -44, -100, -100, 0.28],
  ]);
}
