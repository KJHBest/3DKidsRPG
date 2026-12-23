// 해적만: 바이킹, 등대 자이로드롭, 해골 바위, 섬까지 날려 주는 대포
import * as LP from '../../gfx/lowpoly.js';
import { avenue, groves, lamps } from './decor.js';
import { boulders } from './trees.js';
import { CREAM, GOLD, range, stripedRoof } from './shapes.js';
import { sandPlay } from './sand.js';
import { COVE, ISLE, ROADS } from './layout.js';

const { place, merge, cyl, cone, ico, box, bevelBox, extrude, torus } = LP;
const [X, Z] = [COVE.x, COVE.z];

/** 해골 바위 동굴 (앞 +Z). 입으로 들어가면 상자가 있다 */
function skull() {
  const rock = 0xd9c7ea;
  const std = [
    ico(5, 2, rock, { top: 0xfbeefb }).scale(1.1, 0.95, 0.95).translate(0, 7.4, -1.6),
    ...[-1, 1].map((s) => bevelBox(2.4, 4.4, 5.4, 0.4, rock).translate(s * 3.4, 0, -1.2)),
    bevelBox(8.8, 1.6, 5.4, 0.4, rock).translate(0, 3.8, -1.2),
    bevelBox(8.4, 4.6, 1.2, 0.3, 0xb8a2d4).translate(0, 0, -3.6),
    ...range(5, (i) => bevelBox(0.95, 1, 0.8, 0.12, 0xfff6ea).translate((i - 2) * 1.04, 3.1, 1.3)),
    ...[-1, 1].map((s) =>
      ico(1.5, 1, 0x5a4a9c)
        .scale(1, 1.1, 0.5)
        .translate(s * 2.1, 7.7, 2.5),
    ),
    place(
      extrude(
        [
          [-0.5, 0],
          [0.5, 0],
          [0, 1],
        ],
        0.5,
        0x5a4a9c,
      ),
      { y: 5.7, z: 3 },
    ),
    // 두건
    ico(5.15, 2, 0xf2566f).scale(1.12, 0.6, 1).translate(0, 10.2, -1.8),
    ...range(7, (i) =>
      ico(0.45, 1, 0xfff1de).translate(Math.sin(i * 0.9) * 4, 11 + Math.cos(i * 2) * 0.8, -1.4 + Math.cos(i * 0.9) * 3.6),
    ),
    ico(1, 1, 0xf2566f).translate(5.6, 9.6, -2.6),
    place(cone(0.8, 2.4, 5, 0xf2566f), { x: 6.4, y: 9.4, z: -3, rz: 2.4 }),
  ];
  const col = merge([
    ...[-1, 1].map((s) => box(2.4, 5, 5.4, 0).translate(s * 3.4, 0, -1.2)),
    box(8.8, 7, 5.4, 0).translate(0, 4.1, -1.2),
    box(8.4, 5, 1.2, 0).translate(0, 0, -3.6),
  ]);
  return { std: merge(std), col };
}

/** 망가진 난파선 뱃머리: 올라가 노는 비탈 */
function wreck() {
  const plank = [0xc98b5c, 0xb87848, 0xdba070];
  const parts = [];
  for (let i = 0; i < 7; i++) {
    const w = 5.4 - i * 0.62;
    parts.push(place(bevelBox(w, 0.35, 1.5, 0.06, plank[i % 3]), { y: 0.3 + i * 0.5, z: -i * 1.36, rx: 0.34 }));
    for (const s of [-1, 1])
      parts.push(
        place(bevelBox(0.35, 2.6 - i * 0.12, 1.5, 0.06, plank[(i + 1) % 3]), {
          x: s * (w / 2 + 0.2),
          y: i * 0.44 - 0.4,
          z: -i * 1.36,
          rz: -s * 0.22,
        }),
      );
  }
  parts.push(
    place(cyl(0.2, 0.3, 9, 7, 0x9a6440), { y: 1, z: -4, rz: 0.24, rx: -0.1 }),
    place(
      extrude(
        [
          [0, 0],
          [3.4, 0.6],
          [3, 3.6],
          [0, 3.2],
        ],
        0.08,
        0xfff1de,
      ),
      { x: -1.5, y: 5.2, z: -4.3, rz: 0.24 },
    ),
  );
  parts.push(place(torus(0.8, 0.2, 6, 12, GOLD), { y: 4.2, z: -10 }));
  return merge(parts);
}
/** 줄무늬 파라솔과 비치 의자 */
export const parasol = (c) =>
  merge([
    cyl(0.09, 0.11, 3.2, 6, CREAM),
    stripedRoof(2.1, 0.9, [c, CREAM], 10, 2.8, 0.22),
    ico(0.16, 0, GOLD).translate(0, 3.8, 0),
    place(bevelBox(0.9, 0.14, 2.1, 0.05, c), { x: 1.5, y: 0.35, z: 0.2, rx: -0.06 }),
    place(bevelBox(0.9, 0.14, 1.1, 0.05, CREAM), { x: 1.5, y: 0.66, z: -1.15, rx: 0.9 }),
  ]);

/** 자이로드롭: 꼭대기에서는 온 공원을 내려다보고, 떨어질 때는 화면이 확 넓어진다 */
function thrill(ride) {
  const look = ride.look.bind(ride);
  let wide = 0;
  ride.look = (dt, t, game) => {
    look(dt, t, game);
    if (!ride.m) {
      wide = 0;
      return;
    }
    const k = ride.seg[ride.si]?.k;
    const top = k === 'hold' || (k === 'up' && ride.y > ride.o.h * 0.75);
    if (top) Object.assign(ride.view, { pitch: 0.4, dist: 11.5, yaw: Math.atan2(ride.pos.x, ride.pos.z - 30) });
    const want = k === 'drop' ? 15 : k === 'brake' ? 8 : 0;
    wide += (want - wide) * Math.min(1, dt * (want ? 9 : 4));
    if (wide > 0.2) game.camera.fovKick = Math.max(game.camera.fovKick, wide);
    if (k === 'drop' && ride.y > 4)
      game.particles.burst({ pos: ride.seatP.clone().setY(ride.seatP.y - 2.4), colors: [0xffffff, 0xcfeaff], count: 3, radius: 3.4, speed: 0.4, up: 1, size: 0.13, gravity: 60, life: 0.45, glow: 1.3 });
    if (k === 'bob' && !ride.thud) game.camera.shake = 0.55;
    ride.thud = k === 'bob';
  };
}

export function buildCove(b) {
  const T = b.toy;
  b.ride.pirateShip({
    id: 'viking',
    label: '출렁 해적선',
    x: X + 6,
    z: Z + 2,
    ry: Math.PI,
    quest: 'ride',
    flyQuest: 'jump',
    colors: { hull: 0xe0586c, trim: GOLD, frame: 0x5f55c8, accent: 0xfff1de },
    landmark: true,
    // 옆에서 바짝 붙어 배와 함께 출렁인다
    cam: { focus: null, dist: 9, pitch: 0.1, rate: 2.4 },
  });
  const tower = b.ride.dropTower({
    id: 'tower',
    label: '등대 자이로드롭',
    x: X - 10,
    z: Z + 21,
    ry: 2.4,
    h: 30,
    quest: 'ride',
    colors: { main: 0xfff1de, trim: 0xf2566f, light: 0xffe27a },
    landmark: true,
  });
  thrill(tower);
  sandPlay(b);
  const s = { x: X - 8, z: Z - 21, ry: 0.35 };
  const sk = skull();
  const p = { ...s, y: b.heightAt(s.x, s.z) - 0.2 };
  b.add(place(sk.std, p), { collider: place(sk.col, p), far: true });
  b.chest({ x: s.x - 0.4, z: s.z - 1.4, ry: 0.35, coins: 15 });
  b.prop(wreck(), { x: X + 27, z: Z + 6, ry: -2.2 });
  b.ride.cannon({
    id: 'cannon',
    label: '풍덩 대포',
    x: X + 21,
    z: Z + 12,
    to: [ISLE.x - 8, ISLE.y, ISLE.z + 8],
    coins: 8,
    quest: 'ride',
  });
  T.many(
    'crate',
    [
      [X - 15, Z - 14],
      [X - 16.2, Z - 13],
      [X + 17, Z - 14],
      [X + 18.2, Z - 13.4],
      [X + 18.4, Z + 17.4],
    ],
    { look: 'barrel' },
  );
  T.crate({ x: X - 15.6, z: Z - 13.6, y: b.heightAt(X - 15.6, Z - 13.6) + 1.05, look: 'barrel' });
  T.many(
    'critter',
    [
      [X - 14, Z + 6],
      [X + 18, Z - 6],
    ],
    { kind: 'crab' },
  );
  T.ball({ x: X - 8, z: Z - 8, look: 'coconut' });
  T.drum({ x: X - 18.4, z: Z - 8.4, n: 1, color: 0x5f55c8 });
  T.bell({ x: X + 11.4, z: Z + 26.4, ry: 2.6 });
  T.many(
    'torch',
    [
      [s.x - 5.6, s.z + 3],
      [s.x + 4.4, s.z + 5.4],
    ],
    { any: true, lit: true, look: 'torch' },
  );
  b.enemy({ x: X + 20, z: Z - 14, range: 4 });
  b.npc({
    x: X - 19,
    z: Z + 7,
    ry: -1.2,
    name: '해적 선장',
    color: 'cherry',
    lines: ['해적선이 높이 올라갈 때 뛰어 봐!', '대포를 타면 물놀이 섬까지 슝이야!'],
  });
  b.sign({ x: X - 20, z: Z - 6, ry: -1.4, text: '해골 바위 입속에 보물이 있대!', icon: 'star' });
  b.scatter(
    boulders({ s: 1.6, color: 0xcab6e4, top: 0xf6e6fa, seed: 8 }),
    [
      [X - 16, Z - 24],
      [X + 3, Z - 26],
      [X + 21, Z - 19],
      [X + 24, Z + 20],
      [X - 1, Z + 27],
    ].map(([x, z], i) => ({ x, z, ry: i * 1.3, s: 0.7 + (i % 3) * 0.35 })),
    { cast: true },
  );
  const palm = LP.palm({ h: 7, seed: 2 });
  b.scatter(
    palm,
    [
      [X - 19, Z - 19],
      [X + 5, Z - 23],
      [X + 24, Z - 8],
      [X + 22, Z + 25],
      [X - 14, Z + 27],
      [X + 27, Z - 14],
    ].map(([x, z], i) => ({ x, z, ry: i * 1.1, s: 0.85 + (i % 3) * 0.22 })),
    { cast: true },
  );
  for (const [x, z, c, r] of [
    [X + 11, Z - 17, 0xf2566f, 0.4],
    [X - 3, Z - 12, 0xffc14f, -0.5],
  ])
    b.prop(parasol(c), { x, z, ry: r }, { collide: false });
  lamps(
    b,
    [
      [X - 14, Z + 11, 0.4],
      [X - 3, Z + 17, 1.9],
      [X + 16, Z - 9, 2.8],
    ].map(([x, z, ry]) => ({ x, z, ry })),
    0xf2566f,
  );
  avenue(b, ROADS[5].pts, { every: 10, off: 5.2, color: 0xf2566f, skip: (x) => Math.abs(x - 42) < 4 });
  avenue(b, ROADS[13].pts, { every: 10, off: 4.8, color: 0xf2566f });
  groves(b, 'peach', [
    [X + 6, Z + 34, 7, 3],
    [X - 14, Z - 32, 6, 3],
  ]);
}
