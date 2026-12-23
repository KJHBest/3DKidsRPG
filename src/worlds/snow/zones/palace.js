// 얼음 궁전: 분수 둘을 얼려 대지로 오르고, 화로 둘을 켜면 창마다 불이 들어오며 문이 열린다
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { glowSprite, patch } from '../../../gfx/materials.js';
import * as L from '../layout.js';
import { C } from '../models/base.js';
import { palace as palaceModel, palaceWall } from '../models/palace.js';
import { frozenFall, frozenFountain, gem, iceLamp, shard, shardCluster } from '../models/ice.js';
import { snowman } from '../models/village.js';
import { floorFlake } from '../models/deco.js';
import { deco, put } from '../place.js';
import { PenguinNpc } from '../life.js';

const { y: Y, wall: W, half: HALF, z: FRONT } = L.PALACE;
const LINK = 'snow-palace';

/** 화로 신호를 받을 때마다 궁전 창에 불이 켜진다 */
class PalaceLights {
  constructor(b, soft, at) {
    this.id = LINK;
    this.n = 0;
    this.k = 0;
    this.mat = patch(new THREE.MeshBasicMaterial({ vertexColors: true, color: 0x4a4a9a }), { rim: 0 });
    this.m = b.object(b.mesh(soft, this.mat, false));
    this.m.position.set(...at);
    this.halo = glowSprite(0xffb060, 44, 0);
    this.halo.position.set(at[0], at[1] + 12, at[2] + 12);
    b.object(this.halo);
  }
  signal() {
    this.n++;
  }
  update(dt) {
    const want = Math.min(1, this.n / 2);
    if (Math.abs(want - this.k) < 0.002) return;
    this.k += (want - this.k) * Math.min(1, dt * 1.6);
    const on = (a, c) => LP.lerp(a, c, this.k);
    this.mat.color.setRGB(on(0.42, 1.25), on(0.42, 1.2), on(0.8, 1.15));
    this.halo.material.opacity = 0.34 * this.k;
  }
}
/** 대지 옆과 앞을 막는 보이지 않는 벽. 가운데 분수 앞만 비워 둔다 */
function walls(b) {
  for (const s of [-1, 1]) {
    b.wall(s * (HALF + 0.6), 0, -169, 1, 110, 50);
    b.wall(s * (HALF + 8.5) * 0.5, Y - 1, FRONT + 1.4, HALF - 7.5, 110, 1);
  }
  b.wall(0, 26, FRONT + 1.4, 18, 90, 1);
}
function cliff(b, R) {
  for (let i = 0; i < 30; i++) {
    const x = (i - 14.5) * 3;
    if (Math.abs(x) < 7) continue;
    const g = shard(R.range(6, 9.5), 1.7, i, 0x7a86dc, 0xe2e4ff);
    deco(b, g, { x, z: FRONT + 1 + R.range(-0.4, 0.6), y: 2.6, ry: i });
  }
  put(b, frozenFall(9, 7.6, 3), { x: -11.5, z: FRONT + 1.6, y: 2.8 });
  put(b, frozenFall(9, 7.6, 5), { x: 11.5, z: FRONT + 1.6, y: 2.8 });
}
function court(b) {
  const T = b.toy;
  put(b, frozenFountain(), { x: 0, z: -160, s: 0.9, dy: -0.1 });
  for (const s of [-1, 1]) {
    b.prop(palaceWall(39, 5.4, s + 3), { x: s * 24, y: Y - 0.4, z: W });
    b.prop(shard(11, 1.8, 7 + s, 0x7f8fe0, 0xe6f2ff), { x: s * 4.8, y: Y - 0.4, z: W });
    b.brazier({ x: s * 15, z: -161, link: LINK, color: 0x9fb0f0 });
    deco(b, floorFlake(2.4), { x: s * 15, z: -156.6, dy: 0.04 }, { cast: false });
    put(b, snowman({ hat: s > 0 ? 'top' : 'bucket', scarf: s > 0 ? C.orange : 0x5fb8c8, seed: 20 + s }), { x: s * 7.5, z: -164.6, ry: -s * 0.3, s: 1.3 }); // prettier-ignore
    for (let i = 0; i < 3; i++) put(b, iceLamp(3.4), { x: s * (5.5 + i), z: -172 - i * 5 });
    for (const [x, z, h] of [
      [22, -164, 9],
      [27, -161, 6],
      [38, -150, 8],
      [40, -156, 5],
      [34, -165, 7],
    ]) {
      const [lo, hi] = x % 2 ? [0x64aeee, 0xd4f6ff] : [C.violet, C.violetHi];
      put(b, gem(h, x + s, lo, hi, 6), { x: s * x, z, ry: x, dy: -0.4 }, { collide: true });
    }
    put(b, shardCluster(6, 6, 5 + s), { x: s * 20, z: -149.5, dy: -0.4 });
  }
  T.memory({
    x: -27,
    z: -152,
    title: '눈꽃 기억 놀이',
    quest: 'play',
    colors: [0x7fd4ff, 0xc58bff, 0xff9fd0, 0xfff0a0],
  });
  T.many('poke', [[24, -153], [29, -155], [33, -152.5]], { geo: gemBell(), react: 'squash', sfx: 'bell', collide: true, r: 1, h: 2.4, coins: 1 }); // prettier-ignore
  T.many(
    'crate',
    [
      [11, -149.4],
      [12.4, -149],
      [-11, -149.4],
    ],
    { look: 'crystal' },
  );
}
function gemBell() {
  const g = gem(3, 4, 0xd886d8, 0xffd6f0, 5);
  return LP.merge([g.std, g.soft].map((q) => q.clone()));
}
export function palace(b, R) {
  walls(b);
  cliff(b, R);
  court(b);
  const k = 0.82;
  const at = { x: 0, y: Y - 0.6, z: -201, s: k };
  const m = palaceModel();
  b.prop(m.std, at, { far: true });
  b.entity(new PalaceLights(b, m.soft.scale(k, k, k), [at.x, at.y, at.z]));
  // 분수 두 개 → 기둥 두 개
  b.geyser({ x: -3, z: -138.6, h: 2.7, r: 1.5, color: 0xb9a9f6 });
  b.geyser({ x: 1.6, z: -142, h: 5, r: 1.5, color: 0xb9a9f6 });
  b.elementCoin('ice', 7, null, -138.5);
  b.coin(-3, 8, -138.6);
  b.coin(1.6, 10.4, -142);
  b.sign({ x: -8.4, z: -138, ry: 0.4, icon: 'ice', text: '분수야 얼음! ...땡은 하지 말 것.' });
  b.elementCoin('fire', 0, null, -151);
  b.door({ x: 0, z: W, id: LINK, needs: 2, w: 7, h: 5.8, blockW: 96, blockH: 100, color: 0x7f8fe0, trim: 0xe6f2ff, hint: '얼어붙은 화로 두 개를 불로 켜 주면 문이 열려!' }); // prettier-ignore
  b.goal({ x: 0, z: -184 });
  b.coinRing(0, null, -160, 6.4, 12);
  b.enemy({ x: -9.5, z: -156, range: 3, axis: 'z', color: 0x6f7fe0 });
  b.enemy({ x: 9.5, z: -156, range: 3, axis: 'z', color: 0x6f7fe0 });
  new PenguinNpc(b, {
    x: 7,
    z: -151,
    ry: -0.5,
    s: 1.2,
    name: '집사 펭귄',
    look: { scarf: C.violet },
    lines: ['얼음 궁전에 오신 걸 환영합니다. 에헴!', '양쪽 화로를 켜면 창문마다 불이 들어와요.'],
  });
}
