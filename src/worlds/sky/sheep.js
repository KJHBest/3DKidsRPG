// 구름양 몰이: 양은 다가가면 도망간다. 뒤에서 살살 몰아 울타리 안으로 넣으면 솜사탕처럼 폭신해진다.
import * as LP from '../../gfx/lowpoly.js';
import { Toy, V, TAU, clamp, damp, wrap, fx, Spring, PARTY } from '../../world/toys/kit.js';
import { ISLES, edge } from './map.js';
import { blob, tube } from './shapes.js';

const { merge, place, cyl, box, ico } = LP;
const _v = V();
/** 울타리: 가운데와 반지름, 문 방향(서쪽) */
export const PEN = { x: 34, z: 134, r: 9, gate: Math.PI, open: 0.52 };
const inPen = (x, z, k = 1) => Math.hypot(x - PEN.x, z - PEN.z) < PEN.r * k;

let sheepShape = null;
/** 구름양: 뭉게뭉게 털, 남색 얼굴, 짧은 다리 (앞 +Z) */
export function sheepGeo() {
  if (sheepShape) return sheepShape;
  const wool = [
    [0, 0.95, -0.1, 0.72],
    [0.45, 0.95, 0.15, 0.46],
    [-0.45, 0.95, 0.15, 0.46],
    [0.42, 0.9, -0.5, 0.46],
    [-0.42, 0.9, -0.5, 0.46],
    [0, 1.3, -0.35, 0.46],
    [0, 1.15, -0.8, 0.36],
    [0, 1.45, 0.42, 0.36],
  ];
  const face = 0x47508f;
  return (sheepShape = merge([
    ...wool.map(([x, y, z, r], i) => blob(r, x, y, z, 0xdfe6ff, { top: 0xffffff, seed: i, rough: 0.04 })),
    ...[-1, 1].flatMap((s) => [
      cyl(0.09, 0.08, 0.5, 5, face).translate(s * 0.28, 0, 0.25),
      cyl(0.09, 0.08, 0.5, 5, face).translate(s * 0.28, 0, -0.45),
    ]),
    place(ico(0.38, 1, face), { y: 1.02, z: 0.68, sy: 1.05 }),
    ...[-1, 1].flatMap((s) => [
      place(ico(0.2, 0, face), { x: s * 0.42, y: 1.16, z: 0.6, sy: 0.5, sz: 0.5, rz: s * -0.4 }),
      ico(0.085, 0, 0xffffff).translate(s * 0.15, 1.12, 1.0),
      ico(0.05, 0, 0x1c2350).translate(s * 0.15, 1.12, 1.075),
      ico(0.06, 0, 0xff9fb8).translate(s * 0.24, 0.96, 0.98),
    ]),
  ]));
}

class CloudSheep extends Toy {
  constructor(kit, o, flock) {
    super(kit, o, { size: 1.4 });
    this.flock = flock;
    this.wake = 60;
    this.body = this.part(sheepGeo());
    this.body.world = true;
    this.aim = this.pos;
    this.a = this.want = fx(0, TAU);
    this.v = 0;
    this.t = fx(1, 3);
    this.phase = fx(0, 3);
    this.sq = new Spring(200, 9);
    this.mark = { icon: 'baby', label: '구름양' };
  }
  /** 갈 수 있는 자리의 높이. 섬 가장자리와 울타리는 못 넘는다 */
  _ok(x, z) {
    if (edge(ISLES.ranch, x, z) > -4) return null;
    const was = inPen(this.pos.x, this.pos.z);
    const now = inPen(x, z);
    if (was !== now) {
      const a = Math.atan2(z - PEN.z, x - PEN.x);
      if (was || Math.abs(wrap(a - PEN.gate)) > PEN.open) return null;
    }
    if (this.home && !inPen(x, z, 0.82)) return null;
    for (const [ax, az, r] of this.flock.avoid) if (Math.hypot(x - ax, z - az) < r) return null;
    const y = this.kit.ground(x, z);
    return y != null && Math.abs(y - this.pos.y) < 0.6 ? y : null;
  }
  sim(dt, game) {
    const p = game.player;
    const dx = this.pos.x - p.pos.x;
    const dz = this.pos.z - p.pos.z;
    const d = Math.hypot(dx, dz);
    const scared = !this.home && d < 6.5 && Math.abs(p.pos.y - this.pos.y) < 3 && p.state === 'play';
    this.t -= dt;
    let speed = 0;
    if (scared) {
      speed = 6.4 - d * 0.35;
      this.want = Math.atan2(dx, dz);
      // 문 앞까지 오면 울타리 안이 궁금해서 스스로 그쪽으로 튼다
      const gx = PEN.x - PEN.r - this.pos.x;
      const gz = PEN.z - this.pos.z;
      const near = Math.hypot(gx, gz);
      if (near < 15) {
        const to = near < 2.5 ? Math.atan2(PEN.x - this.pos.x, PEN.z - this.pos.z) : Math.atan2(gx, gz);
        this.want += wrap(to - this.want) * (near < 7 ? 0.9 : 0.55);
      }
      if (!this.ran) game.audio.sfx('squeak');
      this.ran = true;
      this.tip(game, 'sheep', '양 뒤에서 살살 몰아서 울타리 안으로 넣어 봐!');
    } else {
      this.ran = false;
      if (this.t <= 0) {
        this.t = fx(1, 3.5);
        this.walk = !this.walk;
        this.want = fx(0, TAU);
      }
      speed = this.walk ? 1.1 : 0;
    }
    this.v = damp(this.v, speed, 6, dt);
    if (this.v > 0.1) this._move(dt);
    if (!this.home && inPen(this.pos.x, this.pos.z, 0.86)) this._arrive(game);
  }
  _move(dt) {
    let y = null;
    for (const turn of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, Math.PI]) {
      const a = this.want + turn;
      y = this._ok(this.pos.x + Math.sin(a) * 0.8, this.pos.z + Math.cos(a) * 0.8);
      if (y == null) continue;
      if (turn) this.want = a;
      break;
    }
    this.a += wrap(this.want - this.a) * Math.min(1, dt * 9);
    const nx = this.pos.x + Math.sin(this.a) * this.v * dt;
    const nz = this.pos.z + Math.cos(this.a) * this.v * dt;
    const ny = this._ok(nx, nz);
    if (ny != null) this.pos.set(nx, damp(this.pos.y, ny, 16, dt), nz);
    this.phase += dt * (1.6 + this.v * 0.5);
  }
  _arrive(game) {
    this.home = true;
    this.mark = null;
    this.sq.v = 5;
    this.v = 0;
    game.audio.sfx('pop');
    game.audio.sfx('bell');
    this.kit.puff(_v.copy(this.pos).setY(this.pos.y + 1), PARTY, 26, { speed: 6, up: 0.8, glow: 1.4 });
    const n = ++this.flock.n;
    game.toast(n < this.flock.need ? `구름양 ${n}마리가 집에 왔어!` : '구름양이 모두 모였어! 고마워!');
    this.finish(game, { coins: 3 });
    if (n === this.flock.need) {
      this.kit.party(V(PEN.x, this.pos.y + 2, PEN.z), 1.6);
      this.kit.coins(V(PEN.x, this.pos.y + 1.4, PEN.z), 12);
    }
  }
  hit(el, game) {
    this.sq.v = 4;
    game.audio.sfx('squeak');
  }
  onShout(game, from) {
    this.want = Math.atan2(this.pos.x - from.x, this.pos.z - from.z);
    this.walk = true;
    this.t = 1.5;
  }
  draw(dt, t) {
    this.sq.step(dt);
    const run = clamp(this.v / 2);
    const h = Math.abs(Math.sin(this.phase * Math.PI)) * run;
    const x = clamp(this.sq.x, -0.35, 0.4);
    this.body.p.set(
      this.pos.x,
      this.pos.y + h * 0.4 + Math.max(0, x) + (this.home ? Math.abs(Math.sin(t * 2.4 + this.phase)) * 0.12 : 0),
      this.pos.z,
    );
    this.body.r.set(0, this.a, Math.sin(this.phase * Math.PI) * 0.08 * run);
    this.body.s.set(1.15 - x * 0.4, 1.15 + x + Math.sin(t * 2 + this.phase) * 0.02, 1.15 - x * 0.4);
    this.body.sync();
  }
}

/** 울타리와 양 떼를 놓는다. avoid: 양이 못 들어가는 원 [[x,z,r], ...] */
export function sheepFold(b, spots, avoid) {
  b.toy.kit.boot();
  const kit = b.toy.kit;
  const flock = { n: 0, need: spots.length, avoid };
  for (const [x, z] of spots) kit.add(new CloudSheep(kit, kit.at({ x, z, quest: 'sheep', coins: 3 }), flock));
  const n = 26;
  const posts = [];
  const y = b.heightAt(PEN.x, PEN.z);
  for (let i = 0; i <= n; i++) {
    const a = PEN.gate + PEN.open + ((TAU - PEN.open * 2) * i) / n;
    posts.push([PEN.x + Math.cos(a) * PEN.r, PEN.z + Math.sin(a) * PEN.r, a]);
  }
  const parts = [];
  posts.forEach(([x, z, a], i) => {
    parts.push(
      place(merge([cyl(0.14, 0.17, 1.15, 6, 0xfff6e6), ico(0.26, 1, i % 2 ? 0xffb9a8 : 0xffe08a).translate(0, 1.25, 0)]), {
        x,
        y,
        z,
      }),
    );
    if (!i) return;
    const q = posts[i - 1];
    const len = Math.hypot(x - q[0], z - q[1]);
    const mid = { x: (x + q[0]) / 2, z: (z + q[1]) / 2, ry: Math.atan2(x - q[0], z - q[1]) };
    for (const h of [0.38, 0.8]) parts.push(place(box(0.1, 0.16, len, 0xfffaf0), { ...mid, y: y + h }));
    b.wall(mid.x, y, mid.z, 0.35, 1.5, len, mid.ry);
    if (i === 1 || i === n)
      parts.push(place(cyl(0.2, 0.26, 2.9, 7, 0xfff6e6), { x: i === 1 ? q[0] : x, y, z: i === 1 ? q[1] : z }));
  });
  // 문 위 무지개 아치
  const [p, q] = [posts[0], posts[n]];
  const mx = (p[0] + q[0]) / 2;
  const w = Math.abs(p[1] - q[1]) / 2;
  [0xff8f96, 0xffd27a, 0x8fdcc0].forEach((c, i) => {
    const r = w - i * 0.34 + 0.2;
    parts.push(
      tube(
        Array.from({ length: 9 }, (_, k) => [
          mx,
          y + 2.6 + Math.sin((k / 8) * Math.PI) * r * 0.8,
          PEN.z + Math.cos((k / 8) * Math.PI) * r,
        ]),
        0.18,
        c,
      ),
    );
  });
  b.add(merge(parts), { collide: false });
}
