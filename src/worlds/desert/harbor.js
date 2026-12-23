// 모래 바다 항구: 돛단 모래배, 모래고래 타기, 흔들리는 큰 배, 나는 양탄자
import * as P from './props.js';
import * as S from './fx.js';
import { ZONES } from './layout.js';
import { closer, film, needRide, yawTo } from './play.js';
import { bunting, flag, palms, pokes, stall } from './util.js';

const { C } = P;
const Q = ZONES.harbor;
const Y = Q.y;

/** 모래 위를 미끄러지는 작은 돛배(직접 모는 탈것) */
function sandBoat(b, hull, sailA, sailB) {
  const { LP, THREE } = b;
  const body = new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)
    .scale(1.05, 0.75, 2.1)
    .translate(0, 0.95, 0);
  const parts = [
    LP.paint(body, hull, { top: C.wood, topMix: 0.4 }),
    LP.place(LP.torus(1, 0.12, 6, 18, C.gold), { rx: Math.PI / 2, y: 0.95, sx: 1.07, sy: 2.12 }),
    LP.cyl(0.98, 0.98, 0.08, 14, 0xe0a868).scale(1, 1, 2.02).translate(0, 0.72, 0),
    LP.cyl(0.07, 0.1, 4.3, 6, C.woodLo).translate(0, 0.7, 0.85),
    LP.place(LP.cone(0.2, 0.9, 5, C.gold), { y: 1.05, z: 2.1, rx: 1.1 }),
    LP.box(0.1, 0.1, 2.6, C.woodLo).translate(0, 1.95, -0.3),
  ];
  for (const s of [-1, 1]) {
    parts.push(LP.place(LP.bevelBox(0.16, 0.14, 3.6, 0.05, C.teal), { x: s * 0.75, y: 0 }));
    parts.push(
      LP.box(0.1, 0.5, 0.1, C.woodLo).translate(s * 0.75, 0.05, 0.9),
      LP.box(0.1, 0.5, 0.1, C.woodLo).translate(s * 0.75, 0.05, -0.9),
    );
    parts.push(LP.ico(0.13, 1, 0x3a2340).translate(s * 0.42, 1, 1.86));
  }
  for (let i = 0; i < 4; i++) {
    const y0 = 2.05 + i * 0.68;
    const w0 = 2.3 * (1 - i / 4.4);
    const w1 = 2.3 * (1 - (i + 1) / 4.4);
    const quad = [
      [0, y0, 0.8],
      [0, y0, 0.8 - w0],
      [0, y0 + 0.68, 0.8 - w1],
      [0, y0, 0.8],
      [0, y0 + 0.68, 0.8 - w1],
      [0, y0 + 0.68, 0.8],
    ];
    for (const s of [-1, 1]) {
      const v = quad.map(([, y, z]) => [s * (0.05 + Math.sin((y - 2) * 1.1) * 0.12), y, z]);
      parts.push(P.tris(s > 0 ? v : v.slice().reverse(), i % 2 ? sailB : sailA));
    }
  }
  return {
    body: LP.merge(parts),
    seatY: 0.8,
    h: 5.4,
    tune: { speed: 18, accel: 17, turn: 4.2, jump: 9 },
    sound: 'none',
    grip: 2.6,
    dust: [0xffe9bd, 0xf3c98a],
    label: '돛단 모래배',
  };
}

export function buildHarbor(b) {
  S.sandSea(b, { x: 126, z: 126, r: 46, y: Y });
  buildPier(b);
  buildVehicles(b);
  buildShip(b);
  buildLife(b);
  buildBeachPlay(b);
}

function buildPier(b) {
  const { LP } = b;
  // 나무 부두: 모래 바다로 뻗은 ㄱ자 데크
  const deck = (x0, x1, z0, z1) => {
    const parts = [];
    const long = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    const n = Math.round((long ? Math.abs(x1 - x0) : Math.abs(z1 - z0)) / 0.9);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const x = long ? LP.lerp(x0, x1, t) : (x0 + x1) / 2;
      const z = long ? (z0 + z1) / 2 : LP.lerp(z0, z1, t);
      parts.push(
        LP.box(long ? 0.84 : Math.abs(x1 - x0), 0.22, long ? Math.abs(z1 - z0) : 0.84, i % 3 ? 0xb9824f : 0xcf9a62, {
          seed: i,
        }).translate(x, Y + 0.55, z),
      );
    }
    const body = new b.THREE.BoxGeometry(Math.abs(x1 - x0), 1.2, Math.abs(z1 - z0)).translate(
      (x0 + x1) / 2,
      Y + 0.17,
      (z0 + z1) / 2,
    );
    b.add(LP.merge(parts), { collider: body });
  };
  deck(100, 126, 118, 123.5);
  deck(120.5, 126, 123.5, 140);
  for (const [x, z] of [
    [100.4, 118.3],
    [100.4, 123.2],
    [113, 118.3],
    [125.6, 118.3],
    [113, 123.2],
    [120.9, 131],
    [125.6, 131],
    [120.9, 139.6],
    [125.6, 139.6],
  ])
    b.add(
      LP.merge([
        LP.cyl(0.26, 0.3, 2.4, 7, C.woodLo),
        LP.cyl(0.32, 0.32, 0.22, 7, C.cream).translate(0, 2.05, 0),
      ]).translate(x, Y - 0.5, z),
    );
  // 부두로 오르는 널빤지 경사로
  b.add(LP.place(LP.box(5, 0.2, 5, 0xcf9a62), { x: 98, y: Y + 0.18, z: 120.8, rz: 0.155 }));
  // 등대: 어디서나 보이는 항구의 표지
  const tower = [];
  for (let i = 0; i < 6; i++)
    tower.push(LP.cyl(2.7 - i * 0.24, 2.95 - i * 0.24, 2.6, 12, i % 2 ? C.cream : C.ruby).translate(0, i * 2.6, 0));
  tower.push(
    LP.cyl(2.2, 1.7, 0.6, 12, C.teal).translate(0, 15.6, 0),
    LP.cyl(1.35, 1.35, 1.9, 10, 0xfff0b8).translate(0, 16.2, 0),
    LP.cone(2, 1.9, 10, C.teal).translate(0, 18.1, 0),
    LP.ico(0.35, 0, C.goldHi).translate(0, 20.2, 0),
  );
  b.prop(LP.merge(tower), { x: 84, z: 147, dy: -0.3 }, { far: true });
  const beam = b.mesh(
    LP.merge([-1, 1].map((s) => LP.place(LP.cone(1.1, 15, 8, 0xffedb0), { x: s * 15, rz: (s * Math.PI) / 2 }))),
    new b.THREE.MeshBasicMaterial({
      color: 0xffe9a8,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
      blending: b.THREE.AdditiveBlending,
    }),
    false,
  );
  beam.position.set(84, b.heightAt(84, 147) + 16.8, 147);
  b.object(beam, (dt, t) => (beam.rotation.y = t * 0.6), { cull: 200 });
  stall(b, 88, 107, 1.4, { w: 4.4, a: C.teal, seed: 8 });
  stall(b, 109, 85.5, 0.3, { w: 4, a: C.gold, seed: 9 });
  for (const [x, z, c] of [
    [99, 116.5, C.ruby],
    [127.5, 117, C.teal],
    [83, 121, C.gold],
  ])
    flag(b, x, z, { h: 11, c });
  bunting(b, [99, 11.6, 116.5], [127.5, 11.6, 117], 24);
  palms(b, [
    [84, 98, 7, 1],
    [80, 92, 9, 2],
    [132, 96, 7.5, 4],
    [150, 74, 8, 0],
    [76, 146, 7, 3],
  ]);
}

function buildVehicles(b) {
  b.ride.vehicle({ id: 'sail1', kind: sandBoat(b, C.ruby, C.cream, C.ruby), x: 108, z: 112, ry: 0.9, quest: 'sail' });
  b.ride.vehicle({
    id: 'sail2',
    kind: sandBoat(b, C.teal, C.gold, C.cream),
    x: 116,
    z: 111,
    ry: 0.4,
    label: '초록 모래배',
    quest: 'sail',
  });
  const rug = b.ride.models.cars.carpet({ body: 0x2b8fb0, trim: C.gold }).lead;
  b.ride.vehicle({
    id: 'rug',
    kind: {
      body: rug,
      seatY: 0.35,
      h: 3,
      fly: true,
      hover: 0.5,
      sound: 'none',
      grip: 4,
      glow: 1.6,
      dust: [0xffe66d, 0xff9fd0, 0x9fe8ff],
      tune: { speed: 15, accel: 20, turn: 5, jump: 8, fly: 6.5, gravity: 18, fall: 10, maxFall: 2.6 },
      label: '나는 양탄자',
    },
    x: 134,
    z: 104,
    ry: 0.4,
    zone: { x: 118, z: 112, r: 48 },
    ceil: 18,
  });
  const race = b.toy.ringRace({
    id: 'rugRace',
    x: 126,
    z: 101,
    ry: Math.PI,
    title: '양탄자 고리 비행',
    how: '나는 양탄자를 타고 하늘 고리를 지나자!',
    time: 60,
    r: 3,
    rings: [
      [138, 6, 114],
      [142, 9, 130],
      [128, 12, 146],
      [110, 13, 148],
      [94, 10, 146],
      [82, 7, 132],
      [96, 5, 112],
    ],
    quest: 'play',
  });
  needRide(b, race, { ids: ['rug'], say: '나는 양탄자를 타고 와 봐! 반짝이를 따라가면 있어.' });
  // 모래배 놀이: 바다 동쪽 물길에서 부스트를 밟고 점프대로 슝 (걸어 다니는 길은 비워 둔다)
  b.ride.boostPad({ x: 159, z: 124, ry: Math.PI });
  b.ride.ramp({ x: 159, z: 108, ry: Math.PI, colors: [C.ruby, C.cream] });
  b.coinArc([159, Y + 5.2, 104], [159, Y + 1.4, 90], 6, 1.6);
  b.ride.cannon({
    id: 'cannon',
    label: '언덕행 대포',
    x: 78,
    z: 134,
    ry: -Math.PI / 2,
    to: [16, b.heightAt(16, 129), 129],
    apex: 17,
    coins: 8,
    quest: 'ride',
  });
}

/** 바이킹: 용머리 대신 모래 고래 머리를 단 배 */
function buildShip(b) {
  const viking = b.ride.pirateShip({
    id: 'viking',
    label: '모래 폭풍 바이킹',
    x: 146,
    z: 132,
    ry: Math.PI,
    launch: false,
    colors: { hull: C.ruby, trim: C.gold, frame: C.teal, accent: C.cream },
    quest: 'ride',
  });
  closer(viking, { dist: 11, pitch: 0.36, k: 0.7, yaw: 1.25, lift: 0.6 });
  const whale = b.ride.rail({
    id: 'whale',
    label: '모래고래 타기',
    car: 'whale',
    mode: 'loop',
    speed: 12.5,
    line: 'none',
    coins: 0,
    quest: 'ride',
    path: [
      [117, Y + 0.9, 131, { stop: '부두', side: 'left', pad: [121.9, Y + 0.77, 131] }],
      [115, Y + 0.2, 141],
      [107, Y + 2.6, 148.5], // 첫 점프 2m
      [97, Y + 0.2, 147.5],
      [94, Y + 0.2, 153.5],
      [102, Y + 0.3, 157.5],
      [111, Y + 0.3, 157],
      [122, Y + 5.6, 154.5], // 둘째 점프 5m
      [133, Y + 0.3, 151],
      [141, Y - 3.4, 146.5], // 모래 속으로 쏙
      [151, Y - 3.4, 142.5],
      [156, Y + 0.2, 131],
      [155, Y + 0.3, 119],
      [146, Y + 0.6, 109],
      [134, Y + 7.4, 106], // 셋째 점프 9m: 부두를 훌쩍 넘는다
      [123, Y + 9.6, 111],
      [117.4, Y + 5.6, 120.5],
    ],
    deck: false,
  });
  leaps(b, whale);
}

/** 고래가 뛰고 잠길 때마다: 모래 물보라, 철썩 소리, 화면 흔들림. 마지막 점프는 피라미드를 배경으로 */
function leaps(b, ride) {
  const pos = ride.lead.position;
  const dive = new b.THREE.Vector3();
  const at = new b.THREE.Vector3();
  const { len } = ride.track;
  // 고래 등 높이로 이어지는 동전: 잠수하는 곳은 비운다
  const F = { p: new b.THREE.Vector3(), t: new b.THREE.Vector3(), u: new b.THREE.Vector3(), x: new b.THREE.Vector3() };
  for (let i = 0; i < 20; i++) {
    ride.track.at(len * (0.05 + i * 0.047), F);
    if (F.p.y > Y - 0.2) b.coin(F.p.x, F.p.y + ride.carDef.seat[1] + 0.9, F.p.z);
  }
  const splash = (game, k) => {
    at.set(pos.x, Y + 0.3, pos.z);
    game.audio.sfx('splash_big');
    game.camera.shake = Math.max(game.camera.shake, 0.16 + k * 0.2);
    for (const [colors, count, speed, size] of [
      [[0xfff8ec, 0x9fe8e4], 26, 9, 0.5],
      [[0x5fd0cc, 0x4a93d6, 0xfff8ec], 30, 6, 0.34],
    ])
      game.particles.burst({ pos: at, colors, count: Math.round(count * (0.6 + k)), radius: 2.4, speed: speed * (0.7 + k * 0.5), up: 0.9, size, life: 1.1, gravity: -14 }); // prettier-ignore
  };
  film(ride, (v, dt, game) => {
    const y = pos.y - Y;
    const was = ride.shot ?? y;
    ride.shot = y;
    if (was > 1.1 && y <= 1.1) splash(game, Math.min(1, ride.top / 8));
    if (was < 1.1 && y >= 1.1) splash(game, 0.15), (ride.top = 0);
    if (was > -0.6 && y <= -0.6) splash(game, 0.5);
    if (was < -0.6 && y >= -0.6) splash(game, 0.7);
    ride.top = Math.max(ride.top ?? 0, y);
    // 잠수: 카메라는 모래 위에서 볼록한 물결을 따라간다
    if (y < 0.1) {
      v.focus = dive.set(pos.x, Y + 1.6, pos.z);
      if ((ride.puff = (ride.puff ?? 0) - dt) <= 0) {
        ride.puff = 0.04;
        game.particles.burst({ pos: at.set(pos.x, Y + 0.4, pos.z), colors: [0xfff8ec, 0x5fd0cc, 0x8f86e0], count: 3, radius: 1.3, speed: 4, up: 0.9, size: 0.42, life: 0.7, gravity: -9 }); // prettier-ignore
      }
    } else if (v.focus) {
      v.focus = null;
      ride.focusAt = null;
    }
    v.dist = 14;
    v.pitch = 0.26;
    if (ride.s / len > 0.74 && ride.s / len < 0.97) {
      v.yaw = yawTo([pos.x, pos.z], [0, -150]);
      v.dist = 17;
      v.pitch = 0.14;
      v.rate = 3;
    }
  });
}

function buildLife(b) {
  const { LP } = b;
  S.whale(b, { x: 150, y: 1, z: 150, span: 40, s: 1.3 });
  S.birds(b, { x: 108, y: 24, z: 112, r: 24 });
  // 모래에 반쯤 잠긴 난파선
  const wreck = [];
  const hull = new b.THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(4, 3.4, 9);
  wreck.push(LP.paint(hull, C.wood, { top: 0xc58a55, jitter: 0.1 }));
  wreck.push(LP.cyl(3.9, 3.9, 0.3, 14, 0xb9824f).scale(1, 1, 2.2).translate(0, -0.4, 0));
  wreck.push(
    LP.cyl(0.24, 0.34, 9, 7, C.woodLo).translate(0, -0.5, 1.5),
    LP.place(LP.box(5.6, 0.2, 0.2, C.woodLo), { y: 6, z: 1.5, rz: 0.15 }),
  );
  for (const s of [-1, 1])
    wreck.push(LP.place(LP.torus(4, 0.22, 5, 14, C.gold, {}), { rx: Math.PI / 2, y: 0.1, sy: 2.25 }));
  b.prop(LP.merge(wreck), { x: 146, z: 92, dy: 1.6, rz: 0.24, rx: 0.12, ry: 0.7 });
  b.prop(
    P.banner(4.4, 3.6, C.cream, C.ruby).translate(0, 7.4, 1.5),
    { x: 146, z: 92, dy: 1.6, rz: 0.24, rx: 0.12, ry: 0.7 },
    { mat: 'foliage' },
  );
  b.toy.baby({ x: 143.6, z: 93.6, y: b.heightAt(146, 92) + 1.9 });
  b.chest({ x: 151.5, z: 84, ry: -0.6, coins: 12 });
}

function buildBeachPlay(b) {
  const T = b.toy;
  T.ball({ x: 90, z: 92, look: 'beach' });
  T.goalNet({ x: 78, z: 82, ry: 0.85, keeper: true });
  T.many(
    'crate',
    [
      [98, 104],
      [99.4, 104.6],
      [98.6, 106],
      [121, 97],
      [122.4, 96.6],
      [139, 118],
      [110, 140],
    ],
    { look: 'sandcastle' },
  );
  T.many(
    'crate',
    [
      [103, 119.8],
      [104.2, 120.8],
      [123.5, 137.5],
    ].map(([x, z]) => ({ x, z, y: Y + 0.77 })),
    { look: 'barrel' },
  );
  T.many(
    'critter',
    [
      [106, 92],
      [128, 90],
      [88, 144],
    ],
    { kind: 'crab' },
  );
  T.many(
    'pinwheel',
    [
      [93, 112],
      [103, 113],
      [130.5, 108],
    ],
    {},
  );
  T.many(
    'bush',
    [
      [82, 101],
      [150, 78],
      [134, 98],
    ],
    { color: 0x7fae5a, top: 0xd6dc84, berry: 0xffc93c },
  );
  const shell = b.LP.merge(
    [0, 1, 2, 3, 4].map((i) =>
      b.LP.place(b.LP.cone(0.42, 1.7, 5, i % 2 ? 0xffb3c8 : 0xffe0d4), { rz: (i - 2) * 0.42, y: 0.1 }),
    ),
  );
  pokes(
    b,
    shell,
    [
      [114, 100],
      [86, 118],
      [140, 144],
      [104, 146],
    ],
    { react: 'squash', sfx: 'note', n: 8, colors: [0xffd6e4], coins: 1 },
  );
  b.npc({
    x: 96.5,
    z: 110,
    ry: 0.8,
    name: '갈매기 선장',
    color: 'white',
    outfit: { hat: 'explorer' },
    lines: ['여긴 물 대신 모래가 넘실대는 바다야!', '모래배는 바람처럼 미끄러지니까 미리 꺾어!'],
  });
  b.sign({ x: 111, z: 104.5, text: '돛단 모래배 빌려 드려요. 공짜!' });
  b.checkpoint({ x: 96, z: 99, yaw: -1.2, name: Q.name });
  b.elementCoin('fire', 90, null, 126);
  T.campfire({ x: 88, z: 126, lit: false });
  b.coinLine([56, 69], [80, 91], 7);
  b.coinRing(110, null, 116 - 24, 3.4, 8);
  b.coinLine([64, 134], [88, 118.5], 6);
  b.enemy({ x: 128, z: 86, range: 5, color: 0xa8456e });
}
