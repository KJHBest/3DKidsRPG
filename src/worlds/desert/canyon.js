// 붉은 협곡: 바위 탑과 아치 사이를 달리는 광산 수레, 거울로 여는 빛의 창고
import * as P from './props.js';
import * as S from './fx.js';
import { arch, rubble, stoneFace } from './rocks.js';
import { lightPath } from './toyMirror.js';
import { ZONES } from './layout.js';
import { palms, pokes, rockTower, stone } from './util.js';

const { C } = P;
const Q = ZONES.canyon;

export const TOWERS = [
  // 서쪽 벽
  { x: -162, z: -50, r: 12, h: 20, seed: 2 },
  { x: -164, z: -84, r: 14, h: 28, seed: 5, sz: 1.2 },
  { x: -164, z: -122, r: 13, h: 21, seed: 7 },
  { x: -158, z: -160, r: 14, h: 26, seed: 9 },
  { x: -140, z: -186, r: 11, h: 17, seed: 12 },
  // 동쪽 벽
  { x: -78, z: -78, r: 9.5, h: 16, seed: 14 },
  { x: -74, z: -108, r: 12, h: 24, seed: 16, sz: 1.15 },
  { x: -76, z: -142, r: 11, h: 19, seed: 18 },
  { x: -84, z: -172, r: 9, h: 13, seed: 20 },
];

export function buildCanyon(b) {
  for (const t of TOWERS) rockTower(b, t, true);
  buildArches(b);
  buildRailway(b);
  buildVault(b);
  buildLedges(b);
  buildMine(b);
}

function buildArches(b) {
  const { LP } = b;
  const list = [
    { x: -118, z: -61, w: 25, h: 13.5, t: 2.3, seed: 3, ry: 0.1 },
    { x: -96, z: -126, w: 26, h: 15, t: 3, seed: 6, ry: 1.2 },
    { x: -112, z: -176, w: 36, h: 12, t: 3.4, seed: 9, ry: -0.3 },
  ];
  for (const a of list) {
    const at = { x: a.x, z: a.z, y: b.heightAt(a.x, a.z), ry: a.ry };
    b.add(LP.place(arch(a), at), { far: true });
  }
  // 반쯤 묻힌 거대한 돌 얼굴
  b.add(LP.place(stoneFace({ r: 8.5, seed: 4, sleepy: true }), { x: -148, z: -104, y: 2, ry: 1.35 }));
  S.falls(
    b,
    [
      { x: -150.6, z: -84, y0: 24, y1: 3, w: 3.4, ry: Math.PI / 2, bow: 1.6 },
      { x: -85.5, z: -109, y0: 20, y1: 3, w: 3, ry: -Math.PI / 2, bow: 1.4 },
      { x: -147, z: -166, y0: 19, y1: 3, w: 2.6, ry: 1.1, bow: 1.4 },
    ],
    {},
  );
  for (const [x, z, s] of [
    [-149, -84, 1],
    [-87, -108, 2],
    [-108.5, -58, 3],
    [-134, -62, 4],
    [-128, -180, 5],
    [-92, -160, 6],
    [-86, -88, 7],
  ])
    b.prop(rubble({ r: 3.4, n: 8, seed: s }), { x, z, s: 1.15 });
}

function buildRailway(b) {
  b.ride.coaster({
    id: 'coaster',
    label: '협곡 광산 수레',
    car: 'mine',
    cars: 4,
    side: 'right',
    coins: 26,
    quest: 'ride',
    path: [
      [-98, null, -66],
      [-98, null, -82],
      [-99, 9, -98],
      [-101, 18, -112],
      [-107, 21.5, -126],
      [-119, 21, -134],
      [-131, 17, -128],
      [-135, 9, -114],
      [-133.5, 4.6, -100],
      [-133, 4.4, -86, { loop: 5.6, shift: 4.4 }],
      [-137, 6.5, -68],
      [-137, 12, -52],
      [-128, 14, -41],
      [-113, 10.5, -38],
      [-101, 6.5, -46],
    ],
    pillarOk: (x, z) => Math.abs(x + 116) > 5.5 || z < -150,
    pillarEvery: 10,
  });
}

/** 빛의 창고: 거울 셋을 돌리면 돌문이 열리고 첫 번째 별이 나온다 */
function buildVault(b) {
  const { LP } = b;
  const x = -117;
  const z = -166;
  const y = b.heightAt(x, z);
  const o = (seed) => ({ cell: 2.2, row: 1.3, seed });
  stone(b, x - 7, x - 4.2, z + 5, z - 6, y - 0.5, 8, o(1));
  stone(b, x + 4.2, x + 7, z + 5, z - 6, y - 0.5, 8, o(2));
  stone(b, x - 4.2, x + 4.2, z - 3.6, z - 6, y - 0.5, 8, o(3));
  for (const s of [-1, 1]) {
    b.add(LP.place(P.column({ h: 8, r: 0.9, seed: 20 + s }), { x: x + s * 5.6, y, z: z + 5.8 }));
    b.prop(P.guardian({ seed: 9, gold: s > 0 }), { x: x + s * 9.5, z: z + 5, ry: s * 0.2 });
  }
  b.add(LP.place(LP.bevelBox(16, 1.8, 3, 0.3, C.stoneHi), { x, y: y + 8, z: z + 4.6 }));
  b.add(LP.box(16.2, 0.5, 3.2, C.teal).translate(x, y + 8.6, z + 4.6), { collide: false });
  b.wall(x, y + 7.5, z - 0.5, 15, 20, 12);
  const gem = b.mesh(
    LP.merge([
      LP.place(LP.cyl(1.35, 1.35, 0.4, 14, C.gold), { rx: Math.PI / 2 }),
      LP.ico(0.8, 1, 0xffb13c).translate(0, 0, 0.5),
    ]),
  );
  gem.position.set(x, y + 2.6, z + 7.4);
  b.object(gem, (dt, t) => (gem.rotation.z = Math.sin(t) * 0.1), { cull: 120 });
  b.prop(LP.cyl(0.5, 0.75, 1.6, 8, C.stone), { x, z: z + 7.4 });
  b.door({
    id: 'light',
    x,
    y,
    z: z + 4.4,
    w: 8.4,
    h: 6.6,
    blockW: 9,
    blockH: 9,
    color: 0x8a5f9e,
    trim: C.gold,
    hint: '햇빛을 태양 보석까지 보내면 열린대. 거울을 돌려 봐!',
  });
  // 햇빛 돌기둥
  const src = [-97, -140];
  b.prop(
    LP.merge([
      LP.cyl(0.9, 1.3, 1.4, 8, C.stoneLo, { up: C.stoneHi }),
      LP.cyl(0.55, 0.7, 0.5, 8, C.gold).translate(0, 1.3, 0),
    ]),
    { x: src[0], z: src[1] },
  );
  b.prop(
    LP.crystal({ h: 1.7, color: 0xffd25a, top: 0xffffff, n: 4, seed: 3 }),
    { x: src[0], z: src[1], dy: 1.6 },
    { mat: 'softglow' },
  );
  lightPath(b, {
    source: src,
    mirrors: [
      { x: -110, z: -144, start: 2 },
      { x: -124, z: -150, start: 1 },
      { x: -127, z: -159.5, start: 2 },
    ],
    goal: [x, z + 7.4],
    onDone(game) {
      b.level.signal('light', game);
      b.level.progress('light');
      game.toast('빛이 태양 보석에 닿았다! 창고 문이 열려!');
      gem.visible = true;
    },
  });
  detour(b);
  b.star(x, null, z);
  b.add(LP.place(P.treasure({ r: 1.5, seed: 4 }), { x: x - 2.6, y, z: z - 2.4 }));
  b.add(LP.place(P.treasure({ r: 1.3, seed: 6 }), { x: x + 2.8, y, z: z - 2.6, ry: 2 }));
  b.npc({
    x: -110.5,
    z: -154.5,
    ry: 0.6,
    name: '반짝이',
    color: 'yellow',
    outfit: { face: 'glasses' },
    lines: ['거울을 콩 치면 조금씩 돌아가.', '첫 거울이 둘째를, 둘째가 셋째를 보게 해 봐!'],
  });
}

/** 잠긴 문 앞 갈림길: 오른쪽으로 돌아가는 길을 코인과 화살표가 알려 준다 */
function detour(b) {
  const { LP } = b;
  const arrow = LP.extrude([[-1.5, -0.42], [0.35, -0.42], [0.35, -0.95], [1.65, 0], [0.35, 0.95], [0.35, 0.42], [-1.5, 0.42]], 0.22, C.gold); // prettier-ignore
  const post = LP.cyl(0.14, 0.2, 3, 6, C.woodLo);
  const signs = LP.merge([LP.place(arrow.clone(), { y: 2.7 }), LP.place(arrow, { y: 1.55, s: 0.62 })]);
  for (const at of [{ x: -116, z: -133.5, ry: 0.75 }, { x: -106.5, z: -166, ry: Math.PI / 2 + 0.1 }]) {
    b.prop(post, at, { collide: false });
    b.prop(signs, at, { mat: 'softglow' });
  }
  b.coinLine([-111, -133.5], [-102, -153], 6);
}

/** 동쪽 바위의 선반길: 코인을 따라 올라가면 협곡 전망대와 아기 */
function buildLedges(b) {
  const { LP } = b;
  const list = [
    [-88.5, -92, 1.5, 4.2],
    [-85.6, -97.4, 3, 3.8],
    [-87.4, -103.2, 4.5, 3.6],
    [-85, -115.4, 4.5, 3.8],
    [-87.6, -121, 6, 3.6],
    [-87.4, -128.4, 7.5, 5],
  ];
  const y = 3;
  list.forEach(([x, z, h, w], i) => {
    b.add(
      LP.place(
        LP.merge([
          LP.bevelBox(w, h + 0.6, w, 0.4, [0xcc7458, 0xbd6256, 0xdc8a62][i % 3], { jitter: 0.08 }),
          LP.bevelBox(w * 1.06, 0.4, w * 1.06, 0.15, 0xffdca4).translate(0, h + 0.3, 0),
        ]),
        { x, y: y - 0.7, z, ry: 0.1 * i },
      ),
    );
    if (i < 5) b.coin(x, y + h + 1, z);
  });
  b.add(LP.place(LP.bevelBox(3, 0.5, 8.4, 0.12, C.wood), { x: -86.2, y: y + 4.1, z: -109.3, ry: 0.0 }));
  b.toy.baby({ x: -88, z: -129, y: y + 7.55 });
  b.chest({ x: -86.6, y: y + 7.55, z: -127.4, ry: -1.4, coins: 12 });
}

/** 몸이 스치기만 해도 맞은 것으로 치고, 시작할 때와 3초 동안 못 맞혔을 때 콩알 단추를 반짝인다 */
function easyTargets(game) {
  const blink = () => {
    const el = document.querySelector('.tbtn.atk');
    el?.animate?.([{ transform: 'scale(1)', filter: 'brightness(1)' }, { transform: 'scale(1.22)', filter: 'brightness(1.7)' }, { transform: 'scale(1)', filter: 'brightness(1)' }], { duration: 500, iterations: 4 }); // prettier-ignore
  };
  let last = 0;
  let quiet = 0;
  const begin = game.begin.bind(game);
  game.begin = (g) => {
    begin(g);
    last = quiet = 0;
    blink();
  };
  const play = game.play.bind(game);
  game.play = (dt, g) => {
    if (game.score !== last) quiet = 0;
    last = game.score;
    quiet += dt;
    if (quiet > 3) {
      quiet = -1;
      blink();
      g.toast('과녁에 몸을 콩! 멀면 콩알을 뿅!');
    }
    return play(dt, g);
  };
  game._near = (g) => {
    const p = g.player;
    if (p.state !== 'play') return;
    for (const s of game.spots) {
      const far = Math.hypot(s.aim.x - p.pos.x, s.aim.z - p.pos.z);
      if (s.up && far < 1.7 && Math.abs(s.aim.y - p.pos.y) < 1.5) game.strike(s, g);
    }
  };
}

function buildMine(b) {
  const T = b.toy;
  const { LP } = b;
  T.many(
    'crate',
    [
      [-108, -74],
      [-109.2, -74.6],
      [-108.4, -76],
      [-141, -96],
      [-142.2, -95],
      [-128, -138],
      [-129.4, -138.4],
    ],
    { look: 'crate' },
  );
  T.crate({ x: -108.6, z: -74.8, y: b.heightAt(-108.6, -74.8) + 1.08, look: 'barrel' });
  T.many(
    'crate',
    [
      [-91, -152],
      [-92.4, -152.6],
      [-142, -140],
      [-143.4, -139],
    ],
    { look: 'crystal', coins: 3 },
  );
  // 여섯 가운데 넷은 몸 높이: 그냥 달려가 콩 부딪쳐도 맞는다
  const pads = Array.from({ length: 6 }, (_, i) => {
    const a = Math.PI * (0.08 + (0.84 * i) / 5);
    const x = -104 + (-5 - Math.sin(a) * 4.6);
    const z = -96 - Math.cos(a) * 6;
    return [x, b.heightAt(x, z) + (i % 3 === 1 ? 1.75 : 0.95), z];
  });
  const game = T.targets({ x: -104, z: -96, ry: Math.PI / 2, title: '도둑 두더지 과녁', move: 1.4, list: pads, need: 12, how: '일어선 과녁에 콩 부딪치거나 콩알을 쏴!', quest: 'play' }); // prettier-ignore
  easyTargets(game);
  T.bell({ x: -127, z: -78, ry: 0.6, color: 0xd98a4a });
  T.windmillFan({ x: -143, z: -146, up: true, len: 9 });
  b.coinRing(-143, b.heightAt(-143, -146) + 9, -146, 1.8, 6);
  T.many(
    'torch',
    [
      [-105, -66],
      [-130, -66],
      [-110, -171],
      [-130, -172],
    ],
    { any: true, group: 'canyon', look: 'torch', coins: 10 },
  );
  T.critter({ x: -124, z: -116, kind: 'mouse', color: 0xd98a6a });
  T.critter({ x: -108, z: -108, kind: 'crab', color: 0xff7a5c });
  const crystal = LP.crystal({ h: 2.6, color: 0xb79bff, top: 0xffffff, n: 5, seed: 7 });
  pokes(
    b,
    crystal,
    [
      [-146, -118],
      [-144.5, -68],
      [-88, -146],
      [-126, -186],
    ],
    { react: 'squash', sfx: 'note', n: 11, colors: [0xd9c4ff, 0xffffff], coins: 2, collide: true },
  );
  const lamp = LP.merge([LP.cyl(0.09, 0.14, 3, 6, C.woodLo), LP.box(0.9, 0.1, 0.1, C.woodLo).translate(0.4, 2.8, 0)]);
  const glow = LP.ico(0.24, 1, 0xffc46a).translate(0.8, 2.45, 0);
  for (const [x, z, ry] of [
    [-110, -88, 0],
    [-122.5, -100, 3],
    [-108.5, -122, 0.3],
    [-122, -136, 3],
    [-97.4, -158, Math.PI],
  ]) {
    b.prop(lamp, { x, z, ry }, { collide: false });
    b.prop(glow, { x, z, ry }, { mat: 'softglow' });
  }
  const c = P.cactus({ h: 3.4, seed: 5, color: 0x4a9a6b });
  pokes(
    b,
    c,
    [
      [-140, -76],
      [-103, -118],
      [-138, -164],
      [-94, -98],
    ],
    { react: 'sway', sfx: 'rustle', collide: true, r: 0.7, coins: 1 },
  );
  palms(b, [
    [-128, -54, 6.4, 1],
    [-146, -132, 7, 2],
  ]);
  b.checkpoint({ x: -112.5, z: -72, yaw: 0, name: Q.name });
  b.heart(-139, null, -124);
  b.npc({
    x: -106,
    z: -60,
    ry: 1,
    name: '덜컹이',
    color: 'orange',
    outfit: { hat: 'explorer' },
    lines: ['광산 수레 출발합니다! 바위 아치를 슝 지나가!', '안쪽에는 햇빛으로 여는 창고가 있대.'],
  });
  b.coinLine([-124, -30], [-117, -54], 6);
  b.coinLine([-116.5, -84], [-114.5, -128], 8);
  b.enemy({ x: -120, z: -92, range: 4, color: 0xa8456e });
  b.enemy({ x: -112, z: -154, range: 4, color: 0xa8456e });
}
