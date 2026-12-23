// 움직이는 식구들: 퍼레이드 수레(올라탈 수 있다), 산책하는 손님 슬라임, 팝콘 기계
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { trainSights } from './sights.js';
import { doll } from '../../world/rides/util.js';
import { kernel } from './market.js';
import { CREAM, GOLD, TAU, bigTop, lathe, range, shade, star, stripedRoof } from './shapes.js';
import { HUB, MARKET, ROADS } from './layout.js';

const { place, merge, cyl, ico, box, bevelBox, torus } = LP;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ── 퍼레이드 ──────────────────────────────────────────
/** 거리를 올라가 꽃시계를 한 바퀴 돌고 내려온다 */
const ROUTE = (() => {
  const pts = [];
  const r = 14.6;
  for (let z = 112; z > 56; z -= 4) pts.push([5, z]);
  for (let i = 0; i <= 26; i++) {
    const a = 0.36 + (i / 26) * (TAU - 0.72);
    pts.push([HUB.x + Math.sin(a) * r, HUB.z + Math.cos(a) * r]);
  }
  for (let z = 58; z < 113; z += 4) pts.push([-5, z]);
  pts.push([0, 116]);
  return new THREE.CatmullRomCurve3(
    pts.map(([x, z]) => V(x, 0, z)),
    true,
    'centripetal',
  );
})();

const wagon = (c, c2) => [
  bevelBox(4, 0.6, 6.4, 0.12, c).translate(0, 0.3, 0),
  box(4.1, 0.16, 6.5, CREAM).translate(0, 0.84, 0),
  ...range(14, (i) => ico(0.26, 0, i % 2 ? c2 : CREAM).translate((i < 7 ? -1 : 1) * 2.05, 0.6, ((i % 7) - 3) * 0.95)),
  ...[-1, 1].flatMap((x) =>
    [-2, 2].map((z) => place(cyl(0.45, 0.45, 0.24, 10, GOLD).translate(0, -0.12, 0), { x: x * 2, y: 0.45, z, rz: Math.PI / 2 })),
  ),
];
const FLOATS = [
  () => {
    const parts = wagon(0xff8fb8, 0xffe27a);
    for (const [r, y, c] of [
      [1.5, 1, 0xfff1de],
      [1.15, 1.9, 0xffb9cd],
      [0.8, 2.7, 0xfff1de],
    ])
      parts.push(
        cyl(r, r, 0.9, 14, c).translate(0, y, 1.2),
        ...range(8, (i) => ico(0.18, 0, 0xff7f9f).translate(Math.sin(i * 0.785) * r, y + 0.9, 1.2 + Math.cos(i * 0.785) * r)),
      );
    parts.push(place(star(0.6, 0.25, 0xffe27a), { y: 4.3, z: 1.2 }));
    return merge(parts);
  },
  () => {
    const parts = wagon(0x7fb8f4, 0xffffff);
    parts.push(
      place(doll(0x8ce8c4, 3.2), { y: 1, z: 1.1 }),
      place(
        merge([
          cyl(0.72, 0.62, 0.4, 8, GOLD),
          ...range(6, (i) => LP.cone(0.16, 0.5, 4, GOLD).translate(Math.sin(i * 1.047) * 0.6, 0.36, Math.cos(i * 1.047) * 0.6)),
        ]),
        { y: 3.2, z: 1.1 },
      ),
    );
    return merge(parts);
  },
  () => {
    const parts = wagon(0xb48cf0, 0xffb45c);
    parts.push(place(bigTop({ r: 10, h: 6.4, colors: [0xffc14f, CREAM] }), { y: 0.9, z: 1, s: 0.15 }));
    return merge(parts);
  },
];

class ParadeFloat {
  constructor(b, i) {
    this.level = b.level;
    this.cull = true;
    this.g = new THREE.Group();
    this.g.add(b.mesh(FLOATS[i]()));
    b.level.scene.add(this.g);
    this.len = ROUTE.getLength();
    this.s = (i / 3) * this.len;
    this.pos = this.g.position;
    this.n = i;
    this.on = 0;
    if (i === 0) this.mark = { icon: 'ride', label: '퍼레이드 수레' };
    this.place();
    const body = merge([box(4, 0.7, 6.4, 0).translate(0, 0.3, 0), cyl(1.4, 1.5, 2.6, 8, 0).translate(0, 1, 1.2)]);
    this.col = b.level.physics.addDynamic(body, this.g, { entity: this });
  }
  place() {
    const u = (this.s / this.len) % 1;
    ROUTE.getPointAt(u, this.pos);
    const q = ROUTE.getTangentAt(u);
    this.pos.y = 0.02;
    this.g.rotation.y = Math.atan2(q.x, q.z);
  }
  step(dt, game) {
    this.s += dt * 2.3;
    this.place();
    const p = game.player.pos;
    const near = Math.hypot(p.x - this.pos.x, p.z - this.pos.z) < 4 && p.y > 1.1 && p.y < 5 && game.player.state === 'play';
    this.on = near ? this.on + dt : 0;
    const beat = Math.floor(this.on * 2);
    if (near && beat !== this.beat) game.audio.sfx('note', { n: [0, 2, 4, 7, 4, 2][beat % 6] });
    this.beat = beat;
    if (near && this.on > 0.6) game.hint('parade', '퍼레이드 주인공이 됐어! 수레 위에서 조금만 더 놀자.');
    if (this.on > 7 && !this.done) {
      this.done = true;
      game.toast('퍼레이드 주인공은 나야 나!');
      game.giveCoins(8);
      this.level.progress('parade');
    }
  }
  update(dt, t, game) {
    if (Math.random() > dt * 4) return;
    game.particles.burst({
      pos: V(this.pos.x, 4.6, this.pos.z),
      colors: [0xff8fb8, 0xffe27a, 0x8fe0ff, 0xb79bff],
      count: 2,
      radius: 1.4,
      speed: 2,
      gravity: -3,
      size: 0.2,
      life: 1.8,
      glow: 1.3,
    });
  }
}

// ── 손님들 ────────────────────────────────────────────
class Visitors {
  constructor(b, n = 46) {
    this.b = b;
    this.im = new THREE.InstancedMesh(doll(0xffffff, 1.15), b.mesh(doll()).material, n);
    this.im.castShadow = true;
    this.im.frustumCulled = false;
    b.level.scene.add(this.im);
    const R = LP.rng(44);
    const cols = [0xffa3c8, 0x8fd2ee, 0xffe06a, 0xb79bff, 0x9fe0a0, 0xffb98a, 0xffffff];
    const ways = [0, 0, 0, 1, 4, 4, 5, 6, 8, 2, 3, 13, 9, 11];
    this.list = range(n, (i) => {
      const road = ROADS[ways[i % ways.length]];
      const side = R() < 0.5 ? -1 : 1;
      this.im.setColorAt(i, new THREE.Color(cols[i % cols.length]));
      const seg = road.pts.map((p) => V(p[0], 0, p[1]));
      const len = [0];
      for (let k = 1; k < seg.length; k++) len.push(len[k - 1] + seg[k].distanceTo(seg[k - 1]));
      return {
        seg,
        len,
        off: side * (road.w / 2 - R.range(0.9, 1.7)),
        s: R() * len.at(-1),
        dir: R() < 0.5 ? -1 : 1,
        v: R.range(1.1, 2.2),
        hop: R() * 6,
        up: 0,
        vy: 0,
        yaw: 0,
        k: R.range(0.85, 1.25),
        cool: 0,
      };
    });
    this.m = new THREE.Matrix4();
    this.q = new THREE.Quaternion();
    this.sc = V(1, 1, 1);
    this.at = V(0, 0, 0);
    this.up = V(0, 1, 0);
  }
  update(dt, t, game) {
    const p = game.player.pos;
    this.list.forEach((a, i) => {
      const total = a.len.at(-1);
      a.s += a.dir * a.v * dt * (a.up > 0.1 ? 0.2 : 1);
      if (a.s < 0.5 || a.s > total - 0.5) {
        a.dir *= -1;
        a.s = Math.min(total - 0.5, Math.max(0.5, a.s));
      }
      let k = 1;
      while (k < a.len.length - 1 && a.len[k] < a.s) k++;
      const u = (a.s - a.len[k - 1]) / (a.len[k] - a.len[k - 1] || 1);
      const A = a.seg[k - 1];
      const B = a.seg[k];
      const dx = B.x - A.x;
      const dz = B.z - A.z;
      const L = Math.hypot(dx, dz) || 1;
      this.at.set(A.x + dx * u - (dz / L) * a.off, 0, A.z + dz * u + (dx / L) * a.off);
      const far = Math.hypot(p.x - this.at.x, p.z - this.at.z);
      if (far < 90) a.y = this.b.heightAt(this.at.x, this.at.z) ?? 0;
      a.cool -= dt;
      if (far < 1.7 && a.cool < 0 && Math.abs(p.y - a.y) < 2.4) {
        a.cool = 2.5;
        a.vy = 8.5;
        game.audio.sfx('squeak');
        game.particles.burst({
          pos: this.at.clone().setY(a.y + 1.2),
          colors: [0xff8fb8, 0xffe27a],
          count: 8,
          speed: 3,
          glow: 1.6,
        });
      }
      a.up = Math.max(0, a.up + a.vy * dt);
      a.vy = a.up > 0 ? a.vy - 24 * dt : 0;
      const want = Math.atan2(dx * a.dir, dz * a.dir);
      a.yaw += Math.atan2(Math.sin(want - a.yaw), Math.cos(want - a.yaw)) * Math.min(1, dt * 5);
      this.at.y = (a.y ?? 0) + a.up + Math.abs(Math.sin(t * 5 * (a.v / 1.6) + a.hop)) * 0.28;
      this.im.setMatrixAt(i, this.m.compose(this.at, this.q.setFromAxisAngle(this.up, a.yaw), this.sc.setScalar(a.k)));
    });
    this.im.instanceMatrix.needsUpdate = true;
  }
}

// ── 팝콘 기계 ─────────────────────────────────────────
function machine() {
  const std = [
    bevelBox(6, 1.5, 6, 0.2, 0xe8465f),
    box(6.3, 0.3, 6.3, GOLD).translate(0, 1.5, 0),
    ...[-1, 1].flatMap((x) => [-1, 1].map((z) => cyl(0.24, 0.24, 4.4, 8, GOLD).translate(x * 2.6, 1.7, z * 2.6))),
    box(5.6, 0.4, 5.6, 0xfff1de).translate(0, 1.7, 0),
    bevelBox(6.2, 0.9, 6.2, 0.15, 0xe8465f).translate(0, 6, 0),
    stripedRoof(4.6, 2, [0xe8465f, CREAM], 16, 7.2, 0.6),
    lathe(
      [
        [0.5, 4.2],
        [1.3, 4.4],
        [1.5, 5.1],
        [1.4, 5.5],
      ],
      12,
      0xd9e2f2,
    ),
    cyl(0.12, 0.12, 1, 5, 0xb8c2da).translate(0, 5.3, 0),
    ...[-1, 1].flatMap((s) => [
      place(star(0.7, 0.25, GOLD), { x: 0, y: 6.45, z: s * 3.2 }),
      place(star(0.7, 0.25, GOLD), { x: s * 3.2, y: 6.45, ry: Math.PI / 2 }),
    ]),
  ];
  const R = LP.rng(9);
  for (let i = 0; i < 40; i++) {
    const a = R() * TAU;
    const r = Math.sqrt(R()) * 2.2;
    std.push(
      place(kernel(R.range(0.36, 0.6), i % 3 === 0, 0), {
        x: Math.sin(a) * r,
        y: 2.2 + (2.2 - r) * 0.55 + R() * 0.3,
        z: Math.cos(a) * r,
        ry: a,
      }),
    );
  }
  const base = shade(
    box(6.04, 1.1, 6.04, 0xe8465f).translate(0, 0.2, 0),
    (x, y, z) => (Math.floor((x + z + 20) * 1.2) % 2 ? CREAM : 0xe8465f),
    0.02,
    true,
  );
  return merge([...std, base]);
}

export function buildPopcorn(b, story) {
  const { x, z } = MARKET;
  const y = MARKET.y;
  b.prop(
    machine(),
    { x, z, y },
    { far: true, collider: place(merge([box(6.2, 7, 6.2, 0), cyl(2, 4.4, 2.4, 10, 0).translate(0, 7, 0)]), { x, y, z }) },
  );
  const glass = b.mesh(place(box(5.2, 4.2, 5.2, 0xffe9c0), { x, y: y + 1.9, z }), 'glass', false);
  b.object(glass, null, { cull: 90 });
  // 튀어 오르는 팝콘: 불이 꺼지면 분수처럼 솟았다가 장터에 쌓인다
  const n = 120;
  const pop = new THREE.InstancedMesh(kernel(0.42, 0, 0), b.mesh(kernel()).material, n);
  pop.frustumCulled = false;
  pop.visible = false;
  b.level.scene.add(pop);
  const R = LP.rng(17);
  const bits = range(n, (i) => ({
    wait: i * 0.045,
    a: R() * TAU,
    r: R.range(5, 16),
    top: R.range(6, 13),
    T: R.range(1.5, 2.3),
    spin: R() * 6,
    s: R.range(0.8, 1.7),
  }));
  const m = new THREE.Matrix4();
  const e = new THREE.Euler();
  const q = new THREE.Quaternion();
  const s = V(1, 1, 1);
  const v = V(0, 0, 0);
  let t0 = -1;
  b.animate((dt, t, game) => {
    if (t0 < 0) return;
    if (t0 > 9.5) return;
    t0 += dt;
    if (Math.floor(t0 * 9) !== Math.floor((t0 - dt) * 9) && t0 < 5.5) game.audio.sfx('pop');
    bits.forEach((p, i) => {
      const k = Math.min(1, Math.max(0, (t0 - p.wait) / p.T));
      const h = 4 * p.top * k * (1 - k) + 8.6 * (1 - k) + 0.3 * k;
      v.set(x + Math.sin(p.a) * p.r * k, y + h, z + Math.cos(p.a) * p.r * k);
      q.setFromEuler(e.set(p.spin + k * 9, p.spin, k * 7));
      pop.setMatrixAt(i, m.compose(v, q, s.setScalar(k > 0 ? p.s : 0.001)));
    });
    pop.instanceMatrix.needsUpdate = true;
  });
  b.fireWall({
    x: x + 4.3,
    z,
    y,
    ry: Math.PI / 2,
    w: 6,
    h: 3.6,
    block: false,
    onOpen: (game) => {
      t0 = 0;
      pop.visible = true;
      game.toast('불이 꺼졌어! 팝콘이 펑펑 터진다!');
      game.after(1, () => game.giveCoins(12));
      story.light('water', game);
    },
  });
  b.elementCoin('water', x + 12.5, null, z + 2.6);
  b.elementCoin('water', x + 2, null, z - 13);
  story.lamp('water', { x: x + 8.4, z: z - 8.6 });
}

export function buildActors(b) {
  for (let i = 0; i < 3; i++) b.entity(new ParadeFloat(b, i));
  b.entity(new Visitors(b));
}

/** 공원을 한 바퀴 도는 기차. 나무를 심기 전에 먼저 놓는다 */
export function buildTrain(b) {
  const train = b.ride.rail({
    id: 'train',
    label: '꼬마 기차',
    car: 'train',
    mode: 'loop',
    run: true,
    speed: 17.5,
    dwell: 1.4,
    cars: 3,
    quest: 'ride',
    path: [
      [30, null, 141, { stop: '입구역', side: 'left' }],
      [-20, null, 152],
      [-70, null, 153],
      [-136, null, 152],
      [-154, null, 138],
      [-157, null, 106, { stop: '동화역', side: 'left' }],
      [-153, null, 60],
      [-150, null, 16, { stop: '장터역', side: 'left' }],
      [-152, null, -30],
      [-158, null, -70],
      [-158, null, -128],
      [-146, null, -150],
      [-110, null, -154],
      [-70, null, -146],
      [-44, null, -124],
      [-22, null, -112],
      [0, null, -110],
      [28, null, -112],
      [50, null, -108],
      [58, null, -92],
      [62, null, -66],
      [60, null, -38],
      [54, null, -14],
      [45, null, 8],
      [41, null, 30],
      [41, null, 56, { stop: '해적역', side: 'left' }],
      [46, null, 84],
      [50, null, 112],
      [46, null, 132],
    ],
  });
  trainSights(b, train);
}
