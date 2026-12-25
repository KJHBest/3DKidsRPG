// 고래 푸우 만: 길 위를 뛰어넘던 모습 그대로 얼어붙은 고래, 등산로, 얼음 자물쇠 셋
import * as LP from '../../../gfx/lowpoly.js';
import * as L from '../layout.js';
import { C } from '../models/base.js';
import { whale, whalePoint } from '../models/whale.js';
import { berg, frozenFall, iceLamp, shard, shardCluster } from '../models/ice.js';
import { ship } from '../models/deco.js';
import { deco, over, put } from '../place.js';
import { PenguinNpc, sleepySeal, snowSprites, waddler } from '../life.js';
import { Blizzard, IceLock, SleepingWhale } from '../play/whale.js';

const Z = L.WHALE_Z;
function body(b, R) {
  const m = whale();
  b.prop(m.std, { x: 0, y: 0, z: Z }, { collider: LP.place(m.body, { z: Z }), far: true });
  // 빙하를 뚫고 나온 자리: 얼어붙은 물보라 왕관
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2;
    const x = -18 + Math.cos(a) * 11;
    const z = Z + Math.sin(a) * 11.5;
    if (L.probe(x, z, L.TRAIL).d < 4.4 || (x < -24 && Math.abs(z - Z) < 6)) continue;
    const g = shard(R.range(5, 11), R.range(0.7, 1.4), i, 0x6fa6e6, 0xf0fbff);
    deco(b, g, { x, z, dy: -1.5, rz: -Math.cos(a) * 0.55, rx: Math.sin(a) * 0.55 });
  }
  // 배에 맺힌 고드름
  for (let i = 0; i < 9; i++) {
    const p = whalePoint(0.42 + i * 0.045, Math.PI + (i % 2 ? 0.35 : -0.3), -0.3);
    deco(b, LP.cone(0.5, 2 + ((i * 7) % 4) * 0.7, 5, C.iceHi), { x: p.x, y: p.y, z: Z + p.z, rx: Math.PI });
  }
  return m.tail;
}
function trail(b) {
  for (const [u, s] of [
    [0.5, 1],
    [1.4, 1],
    [2.3, 1],
    [3.4, 1],
    [4.4, 1],
    [5.4, -1],
  ]) {
    const a = L.along(L.TRAIL, u, s * 3.4);
    put(b, iceLamp(2.2), { x: a.x, z: a.z });
  }
  for (let i = 0; i < 15; i++) {
    const a = L.along(L.TRAIL, 0.1 + i * 0.4);
    b.coin(a.x, null, a.z);
  }
  for (let i = 0; i < 9; i++) {
    const p = whalePoint(0.32 + i * 0.042, 0, 0.9);
    b.coin(p.x, p.y, Z);
  }
  const c = L.along(L.TRAIL, 3.3, -2);
  b.chest({ x: c.x, z: c.z, ry: 1.2, coins: 12 });
  b.sign({ x: -9, z: -52.6, ry: 0.5, icon: 'star', text: '고래 등산로. 꼬리 말고 등으로 가기!' });
}
function shores(b, R) {
  // 두 만의 물가: 얼음 기둥 무리와 떠 있는 빙산
  for (const [x, z, h, s] of [[-14, -86, 7, 1], [-62, -78, 9, 2], [-58, -92, 6, 3], [18, -61, 6, 4], [62, -68, 9, 5], [60, -88, 7, 6], [14, -92, 5, 7], [-66, -60, 7, 8]]) put(b, shardCluster(h, 7, s), { x, z, dy: -0.8 }); // prettier-ignore
  for (const [x, z, w, h] of [[-39, -56.4, 8, 11], [-29, -55.6, 6, 9]]) put(b, frozenFall(w, h, w + h), { x, z, y: 0.6 }, { cast: false }); // prettier-ignore
  put(b, ship(), { x: 42, z: -78, y: -0.9, ry: 0.55, rz: 0.1, s: 1.3 }, { collide: true });
  for (let i = 0; i < 9; i++) {
    const a = i * 0.698;
    deco(
      b,
      berg(3, 2.5, i + 40, i % 3 ? 0 : 3),
      { x: 42 + Math.cos(a) * 9, z: -78 + Math.sin(a) * 6, y: 0.3 },
      { collide: true },
    );
  }
  for (let i = 0; i < 18; i++) {
    const s = i % 2 ? 1 : -1;
    const x = s * R.range(20, 62);
    const z = R.range(-94, -62);
    if (b.heightAt(x, z) > -1.6 || Math.hypot(x - 42, z + 78) < 13) continue;
    deco(b, berg(R.range(1, 2.4), 1.2, i + 60), { x, z, y: 0.2 }, { cast: false });
  }
  sleepySeal(b, { x: 22, z: -58.5, ry: 0.4, s: 1.4 });
  sleepySeal(b, { x: 25.5, z: -57, ry: -0.5, s: 0.9 });
  waddler(b, { x: 9, z: -88, ry: 0.6 });
  waddler(b, { x: 10.5, z: -87, ry: 0.4, s: 0.6, look: { scarf: C.red, coat: 0x7a86c8 } });
  snowSprites(b, [
    [-8, -48, 2.5],
    [8, -70, 3],
  ]);
}
export function bay(b, R) {
  const T = b.toy;
  const tail = body(b, R);
  trail(b);
  shores(b, R);
  const storm = new Blizzard(b, { x: 0, z: L.SEA.south - 13, w: 350, h: 30 });
  const poo = new SleepingWhale(b, Z, {
    tail,
    onWake: (game) => {
      storm.lift(!game);
      spout.r = 1.8;
      spout.rings.forEach((m) => (m.visible = true));
    },
  });
  b.level.whale = b.entity(poo);
  b.level.storm = storm;
  const locks = [
    [0, -56],
    [-62, -52],
    [62, -52],
  ].map(([x, z], i) => new IceLock(b, { x, z, link: 'poo', key: 'lock' + i }));
  // 양쪽 자물쇠는 큰길의 불에서 멀다: 다른 속성으로 왔어도 바로 앞에서 다시 불이 된다
  b.elementCoin('fire', -53, null, -45);
  b.elementCoin('fire', 53, null, -45);

  // 별 2: 깨어난 푸우의 물보라를 타고 올라간다
  const h = poo.hole;
  const spout = b.updraft({ x: h.x, y: h.y, z: h.z, r: 1.8, h: 7, color: 0xcdf2ff });
  spout.r = 0;
  spout.rings.forEach((m) => (m.visible = false));
  b.star(h.x, h.y + 7.4, h.z);
  // 하다 말고 나갔으면 이어서 한다. 다 끝낸 월드에 다시 오면 처음부터 새로 깨우며 논다
  if (!b.game.save.world(b.level.def.id).cleared) {
    const done = b.resumed('whale', locks.map((q) => q.o.key)); // prettier-ignore
    for (const q of locks) if (done.includes(q.o.key)) q.resume();
    poo.resume(done.length);
  }

  T.fish({ x: 28, z: -72, y: 0, r: 4, n: 3, water: false });
  T.fish({ x: -52, z: -80, y: 0, r: 3.4, n: 3, water: false });
  T.many(
    'crate',
    [
      [12, -48],
      [13.4, -48.4],
      [-13, -46],
      [48, -48],
    ],
    { look: 'crystal' },
  );
  T.many(
    'critter',
    [
      [-12, -40],
      [30, -36],
    ],
    { kind: 'penguin' },
  );
  // 얼음에 갇힌 배 둘레를 도는 오리 배
  b.ride.vehicle({ id: 'duck', kind: 'duck', x: 23.5, y: 0, z: -75, ry: 0, zone: { x: 40, z: -76, r: 20 } });
  b.coinRing(41, 1, -77, 15.5, 14);
  T.trampoline({ x: 16, z: -40, color: 0x6fb4f0, trim: 0xffffff });
  T.many(
    'bush',
    [
      [-24, -36],
      [22, -39],
      [44, -46],
      [-44, -37],
    ],
    { color: 0x7487d0, top: 0xf4f8ff, berry: 0xff9fc0 },
  );
  new PenguinNpc(b, {
    x: 7,
    z: -40,
    ry: -0.6,
    s: 1.3,
    name: '펭 선장',
    look: { chief: true },
    lines: [
      '쉿, 저 위가 고래 푸우야. 천 년째 낮잠 중!',
      '얼음 자물쇠 셋을 녹이면 깨어날 거야.',
      '가운데, 온천 쪽, 항구 쪽에 하나씩 있어!',
    ],
  });
}
