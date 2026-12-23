// 꽃시계 광장: 시곗바늘을 밀면 밤이 온다. 전구 천막, 회전 그네, 춤마당
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { benches, facing, groves, planters, post } from './decor.js';
import { CREAM, GOLD, TAU, range, star, stall } from './shapes.js';
import { HUB } from './layout.js';

const { place, merge, cyl, box, ico, bevelBox, extrude } = LP;
const NUM = [0xff7f9f, 0xffb060, 0xffe06a, 0x8fdc86, 0x6fc8f4, 0xb294f4];

/** 꽃시계 판: 열두 칸이 색색 꽃밭 */
function dial() {
  const parts = [
    cyl(9.4, 9.9, 0.3, 36, CREAM),
    cyl(8.9, 9, 0.16, 36, 0xd8b4ea).translate(0, 0.28, 0),
    cyl(5.3, 5.5, 0.2, 24, CREAM).translate(0, 0.3, 0),
    cyl(1.9, 2.3, 0.5, 16, 0xffd9a0).translate(0, 0.3, 0),
  ];
  const R = LP.rng(4);
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * TAU;
    for (let k = 0; k < 7; k++) {
      const q = a + R.range(-0.17, 0.17);
      const r = R.range(6, 8.4);
      parts.push(
        ico(0.3, 0, 0x5fbf8c)
          .scale(1, 0.5, 1)
          .translate(Math.sin(q) * r, 0.45, Math.cos(q) * r),
      );
      parts.push(ico(0.2, 0, k % 3 ? NUM[i % 6] : 0xffffff).translate(Math.sin(q) * r, 0.72, Math.cos(q) * r));
    }
  }
  return merge(parts);
}

/** 바늘: +Z 로 뻗는다 */
const hand = (len, w, color) =>
  merge([
    bevelBox(w, 0.5, len, 0.1, color).translate(0, 0, len / 2),
    place(
      extrude(
        [
          [-w * 1.3, 0],
          [w * 1.3, 0],
          [0, w * 2],
        ],
        0.5,
        color,
      ),
      { y: 0.25, z: len - 0.1, rx: Math.PI / 2 },
    ),
    cyl(w * 0.9, w * 0.9, 0.62, 12, GOLD).translate(0, -0.06, 0),
  ]);

/** 밀어서 돌리는 시계. 반 바퀴 돌리면 밤, 또 반 바퀴면 노을 */
class FlowerClock {
  constructor(b, night) {
    this.level = b.level;
    this.night = night;
    this.pos = new THREE.Vector3(HUB.x, 0.35, HUB.z);
    this.mark = { icon: 'star', label: '꽃시계' };
    this.a = 0;
    this.w = 0;
    this.big = b.mesh(hand(7.4, 0.62, 0xff6f96));
    this.small = b.mesh(hand(4.4, 0.8, 0x6a5ad0));
    this.big.position.set(HUB.x, 1.15, HUB.z);
    this.small.position.set(HUB.x, 1.75, HUB.z);
    b.level.scene.add(this.big, this.small);
    this.pads = range(12, (i) => {
      const a = (i / 12) * TAU;
      const m = { x: HUB.x + Math.sin(a) * 7.2, z: HUB.z + Math.cos(a) * 7.2, on: false };
      return m;
    });
    this.turned = 0;
  }
  step(dt, game) {
    const p = game.player;
    const dx = p.pos.x - HUB.x;
    const dz = p.pos.z - HUB.z;
    const r = Math.hypot(dx, dz);
    if (r < 7.9 && r > 1.6 && p.pos.y < 2.4 && p.state === 'play') {
      const at = Math.atan2(dx, dz);
      const off = Math.atan2(Math.sin(at - this.a), Math.cos(at - this.a));
      const gap = 0.95 / r;
      const spin = (p.vel.x * dz - p.vel.z * dx) / (r * r);
      if (Math.abs(off) < gap && spin * -off > 0) {
        this.w += (spin * 1.1 - this.w) * Math.min(1, dt * 14);
        this.a = at - Math.sign(off || -spin) * gap * 0.98;
      }
      if (Math.abs(off) < 0.7) game.hint('parkclock', '시곗바늘을 밀어 봐! 반 바퀴 돌리면 밤이 돼.');
    }
    this.a += this.w * dt;
    this.turned += Math.abs(this.w) * dt;
    this.w *= Math.exp(-dt * 1.1);
  }
  update(dt, t, game) {
    this.big.rotation.y = this.a;
    this.small.rotation.y = this.a / 2 + 2.2;
    this.big.position.y = 1.15 + Math.sin(t * 2) * 0.03;
    if (!this.level.parkShow) this.night.want = (1 - Math.cos(this.a / 1)) / 2;
    const tick = Math.floor((this.a / TAU) * 12);
    if (tick !== this.tick && this.tick != null) game.audio.sfx('note', { n: ((tick % 12) + 12) % 12 });
    this.tick = tick;
    if (!this.seen && this.night.want > 0.9 && this.turned > 2) {
      this.seen = true;
      game.toast('우아, 별밤이 됐어! 공원이 반짝반짝!');
      game.giveCoins(8);
      game.audio.sfx('win');
    }
  }
}

/** 광장 가운데 기둥에서 사방으로 뻗는 전구 천막 */
function lightTent(b) {
  const H = 17;
  b.add(
    merge([
      cyl(0.28, 0.5, H, 8, 0xfff1de),
      ...range(8, (i) => cyl(0.52, 0.52, 0.34, 8, 0xff8fb4).translate(0, 1.6 + i * 2, 0)),
      ico(0.7, 1, GOLD).translate(0, H, 0),
    ]).translate(HUB.x, 0.3, HUB.z),
    { far: true },
  );
  const top = b.mesh(merge([star(1.7, 0.7, 0xffe06a), place(star(1, 1, 0xfff5c0), {})]), 'softglow', false);
  b.object(
    top,
    (dt, t) => {
      top.position.set(HUB.x, H + 2.2, HUB.z);
      top.rotation.y = t * 0.8;
    },
    { cull: 220 },
  );
  // 기둥은 광장으로 들어오는 여덟 길을 모두 비켜 선다
  const side = [22, 57, 76, 104, 126, 158].map((d) => (d / 180) * Math.PI);
  const spots = [...side, ...side.map((a) => TAU - a).reverse()];
  const n = spots.length;
  for (let i = 0; i < n; i++) {
    const a = spots[i];
    const x = HUB.x + Math.sin(a) * 30;
    const z = HUB.z + Math.cos(a) * 30;
    b.lights.string([HUB.x, H, HUB.z], [x, 8.8, z], { sag: 2.6, gap: 1.9, r: 0.2 });
    b.prop(
      merge([cyl(0.14, 0.24, 8.8, 6, 0x7a68d0), cyl(0.4, 0.55, 0.4, 8, CREAM), ico(0.26, 0, GOLD).translate(0, 8.9, 0)]),
      { x, z },
      { collide: false },
    );
    post(b, x, z, 0.35, 6);
    const a2 = spots[(i + 1) % n];
    b.lights.string([x, 8.7, z], [HUB.x + Math.sin(a2) * 30, 8.7, HUB.z + Math.cos(a2) * 30], { sag: 1.1, gap: 1.7 });
  }
}

export function buildHub(b, night) {
  const T = b.toy;
  b.prop(dial(), { x: HUB.x, z: HUB.z, y: 0.02 }, { collider: cyl(9.4, 10.6, 0.34, 28, 0).translate(HUB.x, 0.02, HUB.z) });
  b.entity(new FlowerClock(b, night));
  lightTent(b);
  T.many('spinner', [[-16.5, 26]], { quest: null });
  T.danceFloor({ x: 18.5, z: 24, ry: -Math.PI / 2.6, need: 8, coins: 8 });
  T.photoSpot({ x: -15, z: 50, ry: Math.PI * 0.92, coins: 5 });
  T.pianoTiles({ x: 0, z: 14.6, song: 'star', coins: 8 });
  T.trampoline({ x: 17, z: 50, color: 0xff8fb8 });
  const s = { x: -36, z: 13 };
  b.ride.swingRide({
    id: 'swingride',
    label: '하늘 그네',
    ...s,
    ry: facing([s.x, s.z], [0, 34]),
    h: 10.5,
    r: 4.9,
    quest: 'ride',
    colors: [0x7f8ff0, CREAM],
    landmark: true,
  });

  b.prop(stall({ colors: [0x7ab8f0, CREAM], goods: 'cone' }), { x: 17, z: 67.4, ry: facing([17, 67.4], [2, 44]) });
  b.prop(stall({ colors: [0xff8f7a, CREAM], goods: 'plush' }), { x: -17, z: 67.4, ry: facing([-17, 67.4], [-2, 44]) });
  benches(
    b,
    [
      [-24, 25, 1.2],
      [24, 47, -1.9],
      [9, 61, Math.PI],
      [-9, 61, Math.PI],
    ],
    0x8fc4f4,
  );
  planters(
    b,
    [
      [-29, 28.5],
      [-29.5, 43.5],
      [29.5, 30.5],
      [29.5, 45.5],
      [-12, 7.5, 1.3],
      [12, 7.5, 1.3],
      [-11, 65],
      [11, 65],
    ],
    0xffb0c4,
  );
  groves(b, 'topiary', [
    [-9, 4, 3, 1],
    [9, 4, 3, 1],
    [32, 20, 5, 2],
  ]);
  groves(b, 'cotton', [
    [38, 14, 8, 4],
    [-50, 56, 10, 5],
    [46, 60, 8, 3],
  ]);
  groves(b, 'lilac', [
    [-40, 60, 9, 4],
    [40, 26, 6, 2],
  ]);
  b.npc({
    x: 10.5,
    z: 58,
    ry: 0.3,
    name: '시계 할아버지',
    color: 'milk',
    lines: ['시곗바늘을 밀면 별밤이 온단다!', '서쪽은 유령 숲, 동쪽은 물놀이 섬이야.'],
  });
  b.sign({ x: -6.6, z: 64, text: '왼쪽은 장터, 오른쪽은 해적 물놀이!', icon: 'star' });
  T.many(
    'crate',
    [
      [33, 30.5],
      [34.2, 31.6],
    ],
    { look: 'gift' },
  );
  T.many('pinwheel', [
    [-5.8, 6],
    [5.8, 6],
    [-27, 48.6],
    [27.5, 28],
  ]);
  T.ball({ x: -22, z: 38, look: 'stripe' });
}
