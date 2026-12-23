// 소원의 나무 잔치: 나무에 매달린 작은 등, 문이 열리면 모이는 일곱 세상 친구, 걸으면 피어나는 꽃길
import * as LP from '../../gfx/lowpoly.js';
import { Toy, V, TAU, clamp } from '../../world/toys/kit.js';
import { babyBody, babyFace } from '../../world/toys/models.js';
import { flatStar } from './shapes.js';

const { merge, place, cyl, cone, ico, torus } = LP;
const COLORS = [0xffb08a, 0xffd98a, 0xff9fb8, 0xb8a8ff, 0x9fdcff, 0xa8ecc0];
const DIM = 0.32;

/** 가지에 매달린 등 28개. 고래가 지나가면 물결치며 켜지고, 소원 등불 여덟을 모두 띄우면 내내 켜져 있다 */
export class TreeLamps extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 16, aimY: 20 });
    this.always = true;
    const geo = merge([cyl(0.03, 0.03, 2.2, 3, 0xfff3dc).translate(0, 0.9, 0), cyl(0.5, 0.36, 0.8, 8, 0xffffff), cyl(0.28, 0.5, 0.24, 8, 0xffffff).translate(0, 0.8, 0)]);
    this.lamps = Array.from({ length: 28 }, (_, i) => {
      const a = i * 2.4;
      const r = 4.5 + ((i * 5) % 9);
      const y = 14.6 + ((i * 7) % 5) * 0.75;
      const part = this.part(geo, 'glow', { x: Math.cos(a) * r, y, z: Math.sin(a) * r, color: COLORS[i % 6], s: 1.1 });
      part.tint(COLORS[i % 6], DIM);
      const halo = i % 3 ? null : this.halo(COLORS[i % 6], 5, 0, { x: Math.cos(a) * r, y: y + 0.4, z: Math.sin(a) * r });
      return { part, halo, i, k: 0, c: COLORS[i % 6] };
    });
    this.n = 0;
    this.near = 0;
  }
  /** 소원 등불 하나가 떠올랐다. 여덟이면 나무 전체가 빛난다 */
  wish(game) {
    this.n++;
    if (this.n < 8) return this.n === 4 ? game.toast('네 개만 더 띄우면 나무가 빛날 거야!') : null;
    this.full = true;
    game.toast('소원의 나무가 환하게 빛나! 정말 예쁘다!');
    game.audio.sfx('solve');
    for (let i = 0; i < 8; i++) game.after(i * 0.14, () => this.kit.note(i * 2));
    this.kit.party(V(0, this.pos.y + 8, -190), 3);
    this.kit.coins(game.player.pos, 12);
  }
  /** 고래를 타고 지나간다: 가까운 등부터 켜진다 */
  pass(game) {
    if (this.near <= 0) game.toast('등불이 켜진다! 소원의 나무야!');
    this.near = 3;
  }
  draw(dt, t, game) {
    this.near = Math.max(0, this.near - dt);
    const p = game.player.pos;
    for (const l of this.lamps) {
      const w = l.part.p;
      const want = this.full || (this.near > 0 && Math.hypot(this.pos.x + w.x - p.x, this.pos.z + w.z - p.z) < 13) ? 1 : 0;
      if (l.k === want && !want) continue;
      const was = l.k;
      l.k = clamp(l.k + (want ? dt * 3 : -dt * 0.5));
      if (was < 0.3 && l.k >= 0.3 && !this.full) this.kit.note(l.i % 15);
      l.part.tint(l.c, DIM + l.k * (0.8 + Math.sin(t * 2.4 + l.i) * 0.12));
      if (l.halo) l.halo.a = l.k * 0.5;
    }
  }
}

/** 세상마다 하나씩, 머리에 쓴 것 [몸 색, 모자] */
const PALS = [
  [0x8fe36a, () => merge([0, 1, 2, 3, 4].map((i) => ico(0.09, 0, 0xffffff).translate(Math.cos(i * 1.257) * 0.12, 0.05, Math.sin(i * 1.257) * 0.12)).concat(ico(0.08, 0, 0xffd34d).translate(0, 0.08, 0)))],
  [0xffc65a, () => merge([cyl(0.34, 0.34, 0.05, 10, 0xc98a4a), cyl(0.17, 0.2, 0.18, 8, 0xe0a566)])],
  [0x9fe0ff, () => merge([cyl(0.2, 0.24, 0.16, 8, 0xff6b7a), ico(0.09, 0, 0xffffff).translate(0, 0.22, 0)])],
  [0x4cc48a, () => merge([-1, 0, 1].map((i) => place(ico(0.2, 0, 0x2f9a5a), { x: i * 0.13, y: 0.1, sx: 0.4, sy: 1.1, sz: 0.3, rz: -i * 0.6 })))],
  [0xff8a5a, () => merge([-1, 0, 1].map((i) => place(cone(0.09, 0.3, 5, 0xffd45a), { x: i * 0.13, rz: -i * 0.4 })))],
  [0xb9a6ff, () => merge([cyl(0.17, 0.15, 0.1, 6, 0xffd34d), ...[0, 1, 2, 3].map((i) => cone(0.05, 0.14, 4, 0xffe680).translate(Math.cos(i * 1.57) * 0.13, 0.1, Math.sin(i * 1.57) * 0.13))])],
  [0xff9fc8, () => merge([cone(0.17, 0.4, 8, 0x6fc4ff), ico(0.07, 0, 0xffe066).translate(0, 0.42, 0), torus(0.17, 0.03, 4, 10, 0xffffff).rotateX(Math.PI / 2)])],
];

/** 무지개 문이 열리면 일곱 세상 친구가 문 둘레에 퐁퐁 나타나 춤춘다. 그 뒤로 이 섬에서는 발자국마다 꽃과 등이 핀다 */
export class Friends extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 12 });
    this.always = true;
    this.pals = PALS.map(([c, hat], i) => {
      const a = Math.PI * (1 - i / 6);
      const x = Math.cos(a) * 7.4;
      const z = 3.4 - Math.sin(a) * 5.4;
      const y = kit.ground(o.x + x, o.z + z) - o.y;
      const parts = [this.part(babyBody(c)), this.part(kit.geo('babyface', babyFace)), this.part(hat())];
      for (const p of parts) p.show(false);
      return { x, y, z, parts, k: 0, a };
    });
    const bloom = [0xff9fb8, 0xffe27a, 0xb8a8ff].map((c, i) =>
      kit.geo('wish-bloom' + i, () =>
        merge([cyl(0.05, 0.07, 0.5, 4, 0x63c48a), ...[0, 1, 2, 3, 4].map((k) => place(ico(0.17, 0, c), { x: Math.cos(k * 1.257) * 0.2, y: 0.55, z: Math.sin(k * 1.257) * 0.2, sy: 0.5 })), ico(0.13, 0, 0xfff3b0).translate(0, 0.6, 0)]),
      ),
    );
    const lamp = kit.geo('wish-spark', () => merge([cyl(0.04, 0.05, 0.7, 4, 0xffcf5e), place(flatStar(0.26, 0xffe27a), { y: 0.95 })]));
    this.blooms = Array.from({ length: 44 }, (_, i) => {
      const part = this.part(i % 4 === 3 ? lamp : bloom[i % 3], i % 4 === 3 ? 'glow' : 'std');
      part.world = true;
      part.show(false);
      return { part, k: 0, t: 0 };
    });
    this.next = 0;
    this.last = V(999, 0, 0);
    this.t = -1;
  }
  open() {
    this.t = -2.4; // 별 계단이 다 놓인 뒤에
    this.on = true;
  }
  sim(dt, game) {
    if (!this.on) return;
    const p = game.player;
    if (!p.onGround || p.mounted || this.flat(p.pos) > 36 || Math.abs(p.pos.y - this.pos.y) > 6) return;
    if (Math.hypot(p.pos.x - this.last.x, p.pos.z - this.last.z) < 1.1) return;
    this.last.copy(p.pos);
    for (const s of [-1, 1]) {
      const f = this.blooms[this.next];
      const a = this.next * 2.4;
      this.next = (this.next + 1) % this.blooms.length;
      const [x, z] = [p.pos.x + Math.cos(a) * 0.9 * s, p.pos.z + Math.sin(a) * 0.9 * s];
      f.part.p.set(x, this.kit.ground(x, z) ?? p.pos.y - p.radius, z);
      f.part.r.y = a;
      f.k = 0;
      f.t = 14;
      f.part.show(true);
    }
    if (this.next % 8 === 0) this.kit.note((this.next / 4) % 15);
  }
  draw(dt, t, game) {
    if (!this.on) return;
    this.t += dt;
    this.pals.forEach((q, i) => {
      if (this.t < i * 0.35) return;
      if (!q.k) {
        q.parts.forEach((p) => p.show(true));
        this.kit.puff(this.toWorld(q.x, q.y + 1, q.z), [PALS[i][0], 0xffffff, 0xffe27a], 22, { speed: 6, up: 1, glow: 1.5 });
        if (this.flat(game.player.pos) < 90) this.kit.note(i * 2);
      }
      q.k = Math.min(1, q.k + dt * 2.6);
      const beat = t * 5.2 + (i % 2) * Math.PI;
      const hop = Math.abs(Math.sin(beat * 0.5));
      const s = 2.7 * q.k * (1 + Math.sin(q.k * Math.PI) * 0.4);
      const squash = 1 - (1 - hop) * 0.16;
      const turn = Math.sin(t * 1.3 + i) * 0.5 + (Math.floor(t / 4 + i * 0.14) % 4 === 0 ? ((t / 4 + i * 0.14) % 1) * TAU : 0);
      q.parts.forEach((p, k) => {
        p.p.set(q.x, q.y + hop * 0.9 + (k === 2 ? 0.58 * s * squash : 0), q.z);
        p.r.set(0, turn, Math.sin(beat * 0.5) * 0.14);
        p.s.set(s * (2 - squash), s * squash, s * (2 - squash));
        p.sync();
      });
    });
    for (const f of this.blooms) {
      if (!f.part.on) continue;
      f.t -= dt;
      f.k = Math.min(1, f.k + dt * 3.2);
      const s = f.t < 0.6 ? Math.max(0, f.t / 0.6) : f.k * (1 + Math.sin(f.k * Math.PI) * 0.35);
      if (f.t <= 0) f.part.show(false);
      f.part.s.setScalar(Math.max(0.01, s * 1.1));
      f.part.r.z = Math.sin(t * 1.8 + f.part.p.x) * 0.08;
      f.part.sync();
    }
  }
}
