// 구름양 몰이: 양은 다가가면 도망간다. 뒤에서 살살 몰아 울타리 안으로 넣으면 솜사탕처럼 폭신해진다.
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { Toy, V, TAU, clamp, damp, wrap, fx, Spring, PARTY } from '../../world/toys/kit.js';
import { ISLES, edge } from './map.js';
import { blob, tube } from './shapes.js';

const { merge, place, cyl, box, ico } = LP;
const _v = V();
/** 울타리: 가운데와 반지름, 문 방향(서쪽) */
export const PEN = { x: 34, z: 134, r: 9, gate: Math.PI, open: 0.52 };
const SOUTH = Math.PI / 2; // 도와줄 때 열리는 뒷문
const inPen = (x, z, k = 1) => Math.hypot(x - PEN.x, z - PEN.z) < PEN.r * k;

/** 다른 털뭉치 속에 파묻혀 안 보이는 면은 버린다(양이 여럿이라 삼각형이 많이 준다) */
function fluff(g, others) {
  const p = g.attributes.position;
  const inside = (i) => others.some(([x, y, z, r]) => Math.hypot(p.getX(i) - x, p.getY(i) - y, p.getZ(i) - z) < r * 0.9);
  const keep = [];
  for (let i = 0; i < p.count; i += 3) if (![i, i + 1, i + 2].every(inside)) keep.push(i, i + 1, i + 2);
  const out = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(g.attributes)) {
    const v = keep.flatMap((i) => [...a.array.subarray(i * a.itemSize, (i + 1) * a.itemSize)]);
    out.setAttribute(name, new THREE.Float32BufferAttribute(v, a.itemSize));
  }
  return out;
}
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
    ...wool.map((q, i) => fluff(blob(q[3], q[0], q[1], q[2], 0xdfe6ff, { top: 0xffffff, seed: i, rough: 0.04 }), wool.filter((o) => o !== q))),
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
    this.mark = { icon: 'leaf', label: '구름양' };
  }
  /** 가장 가까운 열린 문 */
  _gate() {
    const { gates } = this.flock;
    const far = (g) => Math.hypot(PEN.x + Math.cos(g.a) * PEN.r - this.pos.x, PEN.z + Math.sin(g.a) * PEN.r - this.pos.z);
    return gates.filter((g) => g.on).sort((a, b) => far(a) - far(b))[0];
  }
  /** 갈 수 있는 자리의 높이. 섬 가장자리와 울타리는 못 넘는다 */
  _ok(x, z) {
    if (edge(ISLES.ranch, x, z) > -4) return null;
    const was = inPen(this.pos.x, this.pos.z);
    const now = inPen(x, z);
    if (was !== now) {
      const a = Math.atan2(z - PEN.z, x - PEN.x);
      if (was || !this.flock.gates.some((g) => g.on && Math.abs(wrap(a - g.a)) < g.open)) return null;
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
    const calm = this.flock.follow > 0 && !this.home && d < 24;
    if (calm) return this._follow(dt, p, d, game);
    const scared = !this.home && d < 6.5 && Math.abs(p.pos.y - this.pos.y) < 3 && p.state === 'play';
    this.t -= dt;
    let speed = 0;
    if (scared) {
      speed = 6.4 - d * 0.35;
      this.want = Math.atan2(dx, dz);
      // 문 앞까지 오면 울타리 안이 궁금해서 스스로 그쪽으로 튼다
      const gate = this._gate();
      const gx = PEN.x + Math.cos(gate.a) * PEN.r - this.pos.x;
      const gz = PEN.z + Math.sin(gate.a) * PEN.r - this.pos.z;
      const near = Math.hypot(gx, gz);
      if (near < this.flock.reach) {
        const to = near < 2.5 ? Math.atan2(PEN.x - this.pos.x, PEN.z - this.pos.z) : Math.atan2(gx, gz);
        this.want += wrap(to - this.want) * (near < 7 ? 0.9 : 0.55);
      }
      // 문 쪽으로 가면 음이 올라가고, 멀어지면 낮은 북소리가 난다
      if ((this.cue = (this.cue ?? 0) - dt) <= 0) {
        this.cue = 0.42;
        const step = (this.nearWas ?? near) - near;
        this.nearWas = near;
        if (step > 0.5) this.kit.note((this.up = Math.min(14, (this.up ?? 2) + 1)));
        else if (step < -0.5) {
          this.up = 2;
          game.audio.sfx('drum', { n: 0 });
        }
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
  /** 딸랑이 방울 소리가 나는 동안은 겁내지 않고 졸졸 따라온다. 문을 지나 울타리 안까지 */
  _follow(dt, p, d, game) {
    const lead = inPen(p.pos.x, p.pos.z);
    const g = this._gate();
    let [tx, tz] = [p.pos.x, p.pos.z];
    if (lead && !inPen(this.pos.x, this.pos.z)) {
      [tx, tz] = [PEN.x + Math.cos(g.a) * (PEN.r + 1.4), PEN.z + Math.sin(g.a) * (PEN.r + 1.4)];
      if (Math.hypot(tx - this.pos.x, tz - this.pos.z) < 2) [tx, tz] = [PEN.x, PEN.z];
    }
    this.want = Math.atan2(tx - this.pos.x, tz - this.pos.z);
    this.v = damp(this.v, lead || d > 2.6 ? clamp(d * 1.1, 2.6, 5.6) : 0, 6, dt);
    if (this.v > 0.1) this._move(dt);
    if (inPen(this.pos.x, this.pos.z, 0.86)) this._arrive(game);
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
    this.flock.t = 0;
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

/** 건초 더미: 둥근 짚단 셋과 분홍 리본 */
const hay = () => {
  const roll = (c) => merge([cyl(0.95, 0.95, 1.5, 9, c, { jitter: 0.09 }).rotateZ(Math.PI / 2), cyl(0.98, 0.98, 0.2, 9, 0xff9fb8).rotateZ(Math.PI / 2).translate(-0.62, 0, 0)]);
  return merge([place(roll(0xf4c860), { x: 0.75, y: 0.9, z: -0.9 }), place(roll(0xffd878), { x: 0.75, y: 0.9, z: 0.95 }), place(roll(0xffe08a), { x: 0.75, y: 2.35 })]);
};
/** 문 앞 바닥 화살표 */
const chevron = () => {
  const leg = (s) => place(box(0.62, 0.07, 1.9, 0xffffff), { x: -0.5, z: s * 0.62, ry: s * 0.72 });
  return merge([leg(1), leg(-1)]);
};

/** 양몰이 도우미: 문 화살표가 물결치고, 오래 걸리면 뒷문을 열고 양들이 문을 더 멀리서 알아본다. 방울을 울리면 졸졸 따라온다 */
class FoldHelp extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 16 });
    this.flock = o.flock;
    this.wake = 60;
    this.arrows = [
      [15.4, 133.9],
      [18.2, 134],
      [21, 134],
    ].map(([x, z]) => {
      const p = this.part(kit.geo('fold-arrow', chevron), 'glow', { color: 0xffd45a });
      p.world = true;
      p.p.set(x, kit.ground(x, z) + 0.05, z);
      return p.sync();
    });
    // 뒷문 울타리: 열리면 땅속으로 쏙
    this.rails = [];
    this.walls = [];
    for (let i = 0; i < o.south.length; i += 2) {
      const [mid, len] = [o.south[i], o.south[i + 1]];
      const g = merge([0.38, 0.8].map((h) => box(0.12, 0.18, len, 0xffd45a).translate(0, h, 0)));
      const p = this.part(g);
      p.world = true;
      p.p.set(mid.x, o.y, mid.z);
      p.r.y = mid.ry;
      this.rails.push(p.sync());
      this.walls.push(this.solid(box(0.35, 1.5, len, 0).translate(0, 0, 0), { x: mid.x - o.x, z: mid.z - o.z, ry: mid.ry }));
    }
    // 따라오렴 방울
    this.bellAt = V(15.5, kit.ground(15.5, 141.5), 141.5);
    const at = { x: 15.5 - o.x, y: this.bellAt.y - o.y, z: 141.5 - o.z };
    this.part(merge([cyl(0.7, 0.85, 0.25, 10, 0xfff3dc), cyl(0.12, 0.16, 3, 6, 0xb98350), place(box(1.5, 0.16, 0.16, 0xb98350), { x: 0.6, y: 2.8 })]), 'std', at);
    this.bell = this.part(
      merge([cyl(0.22, 0.62, 0.8, 10, 0xffc83c).translate(0, -1, 0), cyl(0.68, 0.68, 0.1, 10, 0xff9f45).translate(0, -1.05, 0), ico(0.17, 1, 0xb0703a).translate(0, -1.1, 0), cyl(0.05, 0.05, 0.3, 4, 0xff7f8a).translate(0, -0.25, 0)]),
      'std',
      { ...at, x: at.x + 1.15, y: at.y + 2.8 },
    );
    this.swing = new Spring(60, 2.2);
  }
  sim(dt, game) {
    const f = this.flock;
    const p = game.player;
    f.follow = Math.max(0, f.follow - dt);
    if (f.n >= f.need) return;
    if (this.flat(p.pos) < 45 && p.state === 'play' && !p.mounted) f.t += dt;
    if (f.t > 60) {
      f.t = 0;
      this._help(game);
    }
    const d = Math.hypot(p.pos.x - this.bellAt.x - 0.6, p.pos.z - this.bellAt.z);
    if (d < 1.7 && p.state === 'play' && f.follow < 7) {
      if (f.follow <= 0) game.toast('딸랑딸랑! 양들이 따라와! 울타리 안으로 데려가자!');
      f.follow = 12;
      this.swing.v = 9;
      game.audio.sfx('bell', { n: 6 });
      this.kit.puff(V(this.bellAt.x + 1.1, this.bellAt.y + 2, this.bellAt.z), [0xffe27a, 0xffffff], 18, { speed: 5, glow: 1.6 });
    } else if (d < 9) this.tip(game, 'foldbell', '방울을 울리면 양들이 졸졸 따라와!');
    if (f.follow > 0 && (this.ring = (this.ring ?? 0) - dt) <= 0) {
      this.ring = 1.4;
      game.audio.sfx('bell', { n: 4 + Math.floor(Math.random() * 4) });
    }
  }
  _help(game) {
    const f = this.flock;
    f.reach = Math.min(24, f.reach + 7);
    if (f.gates[1].on) return game.toast('노란 방울을 울려 봐! 양들이 따라올 거야.');
    f.gates[1].on = true;
    for (const w of this.walls) w.enabled = false;
    game.toast('뒷문도 열어 줄게! 아무 문으로나 몰아 봐!');
    game.audio.sfx('door');
    this.kit.party(V(PEN.x, this.pos.y + 1, PEN.z + PEN.r), 1);
  }
  draw(dt, t) {
    const busy = this.flock.n < this.flock.need;
    this.arrows.forEach((a, i) => {
      a.show(busy);
      if (!busy) return;
      const k = Math.max(0, Math.sin(t * 4 - i * 1.1));
      a.tint(k > 0.5 ? 0xfff0a0 : 0xffb83c, 0.7 + k * 0.5);
      a.s.setScalar(1 + k * 0.12);
      a.sync();
    });
    if (this.flock.gates[1].on && (this.sink ?? 0) < 1) {
      this.sink = Math.min(1, (this.sink ?? 0) + dt * 1.5);
      for (const r of this.rails) {
        r.p.y = this.pos.y - this.sink * 1.6;
        r.sync();
      }
    }
    this.swing.step(dt);
    if (this.flock.follow > 0) this.swing.v += Math.sin(t * 9) * dt * 26;
    this.bell.r.z = clamp(this.swing.x, -0.8, 0.8);
    this.bell.sync();
  }
}

/** 울타리와 양 떼를 놓는다. avoid: 양이 못 들어가는 원 [[x,z,r], ...] */
export function sheepFold(b, spots, avoid) {
  b.toy.kit.boot();
  const kit = b.toy.kit;
  const flock = {
    n: 0,
    need: spots.length,
    avoid,
    t: 0,
    follow: 0,
    reach: 15,
    gates: [
      { a: PEN.gate, open: PEN.open, on: true },
      { a: SOUTH, open: 0.36, on: false },
    ],
  };
  for (const [x, z] of spots) kit.add(new CloudSheep(kit, kit.at({ x, z, quest: 'sheep', coins: 3 }), flock));
  const n = 26;
  const posts = [];
  const y = b.heightAt(PEN.x, PEN.z);
  for (let i = 0; i <= n; i++) {
    const a = PEN.gate + PEN.open + ((TAU - PEN.open * 2) * i) / n;
    posts.push([PEN.x + Math.cos(a) * PEN.r, PEN.z + Math.sin(a) * PEN.r, a]);
  }
  const parts = [];
  const south = [];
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
    if (Math.abs(wrap((a + posts[i - 1][2]) / 2 - SOUTH)) < 0.34) return void south.push(mid, len);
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
  // 문 양옆의 큰 건초 더미와 울타리 안의 푹신한 잠자리
  for (const [x, z, s] of [
    [23.6, 127.6, 1.25],
    [23.6, 140.4, 1.25],
    [39.4, 131, 0.9],
    [39.8, 137, 1],
  ])
    b.prop(hay(), { x, z, s, ry: x * z }, { collide: true });
  kit.add(new FoldHelp(kit, kit.at({ x: PEN.x, z: PEN.z, flock, south })));
}
