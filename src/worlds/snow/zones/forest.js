// 눈사람 숲: 집채만 한 눈사람 둘레를 눈썰매 열차가 돌고, 눈덩이를 굴려 눈사람 식구를 만든다
import * as L from '../layout.js';
import { C } from '../models/base.js';
import { cabin, campfire, fence, igloo, lampPost, sled, snowman } from '../models/village.js';
import { stump } from '../models/trees.js';
import { deco, put } from '../place.js';
import { film, yawTo } from '../../desert/play.js';
import { snowSprites } from '../life.js';
import { BigSnowman } from '../play/dresser.js';

export function forest(b) {
  const T = b.toy;
  const train = b.ride.coaster({
    id: 'coaster',
    label: '눈썰매 열차',
    side: 'left',
    car: 'sled',
    path: L.COASTER,
    coins: 26,
    vMax: 21,
    quest: 'ride',
    pillarOk: (x, z) => L.roadDist(x, z) > 5 && Math.hypot(x - L.FOREST.x, z - L.FOREST.z) > 21,
  });
  // 오르막에서는 뒤돌아 눈마을과 큰 트리를, 고리에서는 옆에서 고리 전체를 본다
  const ring = new b.THREE.Vector3(-102, 14, 81);
  film(train, (v, dt, game, ride) => {
    const p = ride.lead.position;
    const near = Math.hypot(p.x - ring.x, p.z - ring.z) < 13 && p.y < 26;
    if (near) {
      Object.assign(v, { focus: ring, yaw: -0.2, pitch: 0.1, dist: 21, rate: 5 });
      return;
    }
    if (v.focus) {
      v.focus = null;
      ride.focusAt = null;
    }
    const climb = p.z > 126 && p.x > -112;
    if (climb) Object.assign(v, { yaw: yawTo([p.x, p.z], [6, 70]), pitch: 0.2, dist: 14, rate: 1.6 });
  });
  T.kit.boot();
  T.kit.add(new BigSnowman(T.kit, T.kit.at({ x: -126, z: 111, ry: 1.75, s: 6, buttons: [[-113, 104], [-113, 116]] }))); // prettier-ignore

  // 눈덩이 셋 → 눈사람 식구 셋
  const family = [
    { hat: 'bucket', scarf: C.red, seed: 41 },
    { hat: 'cone', scarf: 0x5fb8c8, seed: 42 },
    { hat: 'top', scarf: C.violet, seed: 43 },
  ].map((o) => snowman(o).std);
  // 가까운 눈덩이는 더 빨리 자라서, 동그라미까지 곧장 굴려도 눈사람이 될 만큼 커진다
  const roll = { quest: 'snowman', mark: { icon: 'game', label: '눈덩이' }, onDone: (game, toy) => (toy.found = true) };
  const balls = [
    T.snowball({ ...roll, x: -98, z: 104, grow: 0.08, goal: { x: -103, z: 92.5, ry: 0.3, geo: family[0] } }),
    T.snowball({ ...roll, x: -100, z: 116, goal: { x: -112, z: 91.5, ry: 0.1, geo: family[1] } }),
    T.snowball({ ...roll, x: -112, z: 124, goal: { x: -121, z: 94, ry: -0.2, geo: family[2] } }),
  ];
  // 아직 작은 채로 동그라미에 닿으면 왜 안 되는지 알려 준다
  b.entity({
    step(dt, game) {
      for (const q of balls) {
        const near = Math.hypot(q.pos.x - q.spot.x, q.pos.z - q.spot.z) < 2.1;
        if (near && q.held <= 0 && q.R <= q.max * 0.8 && q.pos.distanceTo(game.player.pos) < 8)
          game.hint('snow-small', '아직 조금 작아! 눈밭을 빙글 굴려서 더 크게 만들자.');
      }
    },
  });
  T.hideSeek({ x: -102, z: 129, ry: Math.PI, bush: 0x5a9aa8, berry: 0xff6a5a, quest: 'play', color: 0x7fd4c8 });

  put(b, cabin({ door: 0xf0b24a, seed: 51 }), { x: -86, z: 96, ry: 0.5, s: 1.2, dy: -0.2 });
  put(b, igloo(2.6, 7), { x: -132, z: 128, ry: 2.4, dy: -0.1 });
  put(b, campfire(), { x: -92, z: 121 });
  T.campfire({ x: -92, z: 121, lit: true });
  put(b, sled(), { x: -66, z: 112, ry: 0.5 });
  for (const [x, z, s] of [
    [-93, 100, 1],
    [-92, 114, -1],
    [-64, 108, 1],
    [-52, 122, -1],
  ])
    put(b, lampPost(s), { x, z });
  for (let i = 0; i < 7; i++) {
    const a = 2.1 + i * 0.13;
    deco(
      b,
      fence(),
      { x: L.FOREST.x + Math.cos(a) * 25, z: L.FOREST.z + Math.sin(a) * 25, ry: -a + Math.PI / 2 },
      { collide: true },
    );
  }
  [
    [-95, 125],
    [-89, 125],
    [-97, 119],
  ].forEach(([x, z], i) => deco(b, stump(i), { x, z, s: 1.3 }, { collide: true }));
  T.warp({ a: { x: -139, z: 104, ry: 1.2 }, b: { x: 76, z: -8, ry: 0.6 }, look: 'hole', color: 0xf0f2ff });
  T.many(
    'critter',
    [
      [-84, 118],
      [-126, 96],
      [-70, 98],
    ],
    { kind: 'squirrel' },
  );
  T.many('bush', [[-88, 88], [-130, 100], [-118, 128], [-68, 124], [-56, 106], [-46, 114]], { color: 0x4f8aa0, top: 0xf4f8ff, berry: 0xff9fc0 }); // prettier-ignore
  T.many(
    'crate',
    [
      [-83, 101.5],
      [-84.4, 102],
      [-126, 121],
      [-70, 116],
    ],
    { look: 'snowpile' },
  );
  T.iceBlock({ x: -134, z: 122, inside: 'baby', babyQuest: 'baby' });
  b.elementCoin('fire', -118, null, 133);
  b.npc({
    x: -98,
    z: 110,
    name: '뭉치',
    color: 'sky',
    ry: 1.2,
    outfit: { back: 'scarf' },
    lines: ['눈덩이는 굴릴수록 커진다! 동그라미까지 굴려 봐.', '큰 눈사람한테 새 모자를 골라 줄래?'],
  });
  b.enemy({ x: -48, z: 100, range: 4, color: 0x7a86d8 });
  b.heart(-138, null, 116);
  b.checkpoint({ x: -84, z: 109, r: 8, name: '눈사람 숲' });
  for (let i = 0; i < 10; i++) {
    const a = L.along(L.ROADS.forest, 0.5 + i * 1.4);
    b.coin(a.x, null, a.z);
  }
  snowSprites(b, [
    [-106, 120, 2.4],
    [-76, 100, 2],
  ]);
}
