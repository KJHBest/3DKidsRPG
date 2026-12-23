// 굴러가는 것: 공, 골대, 눈덩이(→ 눈사람)
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import * as M from './models.js';
import { Toy, Spring, V, clamp, fx, back } from './kit.js';

const _n = V();
const _v = V();
const _ax = V();
const _dq = new THREE.Quaternion();

/** 밀고 차고 굴리는 공. 땅·벽·물·다른 공과 부딪힌다. 멈춰 있으면 계산을 쉰다 */
export class Ball extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 1.5 });
    this.R = (o.r ?? 0.6) * this.s;
    this.pos.y += this.R;
    this.home = this.pos.clone();
    this.aim = this.pos;
    this.v = V();
    this.mass = o.mass ?? 1;
    this.bounce = o.bounce ?? 0.55;
    this.roll = o.roll ?? 0.55; // 굴러갈 때 초당 줄어드는 정도
    this.reacts = ['bump', 'fire', 'water', 'ice'];
    this.active = true;
    this.reach = this.R + 0.5;
    const look = o.look ?? 'soccer';
    this.body = this.part(o.geo ?? kit.geo(`ball-${look}-${o.color}`, () => M.BALL[look](o.color)));
    this.body.world = true;
    this.body.p = this.pos;
    this.body.quat = new THREE.Quaternion();
    this.body.s.setScalar(this.R);
    this.body.sync();
    this.sq = new Spring(300, 14);
    this.awake = 0.5;
    this.idle = 0;
    this.held = 0;
    this.cool = 0;
    kit.balls.push(this);
  }
  hit(el, game) {
    const a = game.player.facing;
    this.kick(Math.sin(a) * 13, 5.5, Math.cos(a) * 13);
  }
  signal() {
    this.reset();
  }
  onShout() {
    this.v.y += 3;
    this.awake = 1;
  }
  kick(x, y, z) {
    const k = 1 / this.mass;
    this.v.set(x * k, y * Math.min(1, k), z * k);
    this.awake = 1;
    this.idle = 0;
    this.sq.v = 5;
    this.kit.sfx('bounce');
  }
  reset(quiet) {
    if (!quiet) this.kit.puff(this.pos, [0xffffff, 0xd8f4ff], 14, { speed: 4 });
    this.pos.copy(this.home);
    this.v.set(0, 0, 0);
    this.awake = 0.5;
    this.idle = 0;
    this.pop = 0;
    if (!quiet) this.kit.sfx('pop');
  }
  sim(dt, game) {
    const p = game.player;
    this.cool -= dt;
    if (this.held > 0) return;
    const reach = this.R + p.radius * (p.vehicle ? 1.7 : 1);
    if (p.state === 'play' && !p.mounted && this.pos.distanceToSquared(p.pos) < reach * reach) this._push(p, reach);
    if (this.awake <= 0) {
      this.idle += dt;
      // 아무도 없을 때 멀리 굴러간 공은 조용히 제자리로
      if (this.idle > 20 && this.pos.distanceTo(this.home) > 10 && this.pos.distanceTo(p.pos) > 28) this.reset(true);
      return;
    }
    const v = this.v;
    v.y -= 25 * dt;
    const sp = v.length();
    if (sp > 24) v.multiplyScalar(24 / sp);
    this.pos.addScaledVector(v, dt);
    this._world(dt, game);
    for (const b of this.kit.balls) if (b !== this && b.held <= 0) this._ballHit(b);
    // 구르는 만큼 돌린다
    const h = Math.hypot(v.x, v.z);
    if (h > 0.05) {
      _dq.setFromAxisAngle(_ax.set(v.z / h, 0, -v.x / h), (h * dt) / this.R);
      this.body.quat.premultiply(_dq).normalize();
    }
    this.onRoll?.(h * dt, game);
    this.awake = h > 0.12 || Math.abs(v.y) > 0.6 || !this.grounded ? 0.5 : this.awake - dt;
    if (this.pos.y < this.level.killY || this.pos.distanceTo(this.home) > (this.o.leash ?? 70)) this.reset();
  }
  _push(p, reach) {
    _n.subVectors(this.pos, p.pos);
    const d = _n.length() || 1;
    _n.divideScalar(d);
    if (_n.y < -0.72 && p.vel.y < 0) {
      // 위에서 밟으면 통!
      p.launch(10);
      this.sq.v = -7;
      this.v.x += fx(-2, 2);
      this.v.z += fx(-2, 2);
      this.awake = 1;
      this.kit.sfx('bounce');
      return;
    }
    const pv = this.kit.pv;
    const rel = (pv.x - this.v.x) * _n.x + (pv.z - this.v.z) * _n.z;
    const share = this.mass / (1 + this.mass);
    this.pos.x += _n.x * (reach - d) * (1 - share);
    this.pos.z += _n.z * (reach - d) * (1 - share);
    p.pos.x -= _n.x * (reach - d) * share;
    p.pos.z -= _n.z * (reach - d) * share;
    this.awake = 1;
    this.idle = 0;
    if (rel <= 0) return;
    const k = (rel * (1.15 + this.bounce * 0.4)) / Math.max(1, this.mass * 0.9);
    this.v.x += _n.x * k;
    this.v.z += _n.z * k;
    if (rel > 4 && this.mass < 1.6) this.v.y += rel * 0.22;
    if (this.mass > 1.2) {
      const drag = 1 - 0.45 * share;
      p.vel.x *= drag;
      p.vel.z *= drag;
    }
    if (rel > 3 && this.cool <= 0) {
      this.cool = 0.25;
      this.sq.v = Math.min(6, rel * 0.6);
      this.kit.sfx('bump');
    }
  }
  _world(dt, game) {
    const v = this.v;
    const ph = this.level.physics;
    this.grounded = false;
    for (const c of ph.collideSphere(this.pos, this.R)) {
      const n = c.normal;
      const vn = v.dot(n);
      if (n.y > 0.5) this.grounded = true;
      if (vn >= 0) continue;
      const hard = vn < -1.6;
      v.addScaledVector(n, -vn * (1 + (hard ? this.bounce : 0)));
      if (n.y < 0.5 && hard) c.collider?.entity?.onBall?.(this, -vn);
      if (vn < -5 && this.cool <= 0) {
        this.cool = 0.12;
        this.sq.v = Math.min(6, -vn * 0.4);
        if (this.pos.distanceTo(game.player.pos) < 24) this.kit.sfx('land', { v: Math.min(1, -vn / 16) });
      }
    }
    const drag = Math.exp(-(this.grounded ? this.roll : 0.08) * dt);
    v.x *= drag;
    v.z *= drag;
    if (this.grounded && Math.hypot(v.x, v.z) < 0.35) {
      v.x *= 0.9;
      v.z *= 0.9;
    }
    for (const l of ph.liquids) {
      if (!l.contains(this.pos.x, this.pos.z) || this.pos.y - this.R * 0.2 > l.y) continue;
      if (l.type === 'lava') {
        this.kit.sfx('sizzle');
        this.reset();
        return;
      }
      const deep = clamp((l.y + this.R * 0.2 - this.pos.y) / this.R, 0, 1.5);
      v.y += deep * 52 * dt;
      v.multiplyScalar(Math.exp(-1.4 * dt));
      this.grounded = false;
    }
  }
  _ballHit(b) {
    const r = this.R + b.R;
    if (this.pos.distanceToSquared(b.pos) > r * r) return;
    _n.subVectors(b.pos, this.pos);
    const d = _n.length() || 1;
    _n.divideScalar(d);
    const rel = _v.subVectors(this.v, b.v).dot(_n);
    this.pos.addScaledVector(_n, (d - r) / 2);
    b.pos.addScaledVector(_n, (r - d) / 2);
    if (rel <= 0) return;
    const m = this.mass + b.mass;
    this.v.addScaledVector(_n, (-rel * 1.7 * b.mass) / m);
    b.v.addScaledVector(_n, (rel * 1.7 * this.mass) / m);
    b.awake = 1;
    if (rel > 2) this.kit.sfx('clack');
  }
  draw(dt) {
    const m = this.sq.step(dt);
    let k = 1;
    if (this.pop < 1) {
      this.pop = Math.min(1, this.pop + dt * 3);
      k = Math.max(0.01, back(this.pop));
    } else if (this.awake <= 0 && !m) return;
    const x = clamp(this.sq.x, -0.35, 0.35);
    this.body.s.set(this.R * k * (1 + x), this.R * k * (1 - x), this.R * k * (1 + x));
    this.body.sync();
  }
}

/** 축구 골대. 공이 들어오면 골! o.keeper: 문지기 꼬마가 왔다 갔다 */
export class GoalNet extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 4, aimY: 1.4 });
    const w = (this.w = o.w ?? 5);
    const h = (this.h = o.h ?? 2.6);
    const d = (this.d = o.d ?? 1.8);
    this.part(kit.geo(`goal-${w}-${h}-${d}-${o.color}`, () => M.goalFrame(w, h, d, o.color)));
    this.net = this.part(kit.geo(`net-${w}-${h}-${d}`, () => M.goalNet(w, h, d)));
    const box = (x, y, z, a, b, c, rx = 0) => LP.place(LP.box(a, b, c, 0xffffff), { x, y, z, rx });
    const back = box(0, 0, -d, w, Math.hypot(h, d), 0.12, Math.atan2(d, h));
    this.solid(
      LP.merge([
        box(-w / 2, 0, 0, 0.3, h, 0.3),
        box(w / 2, 0, 0, 0.3, h, 0.3),
        box(0, h - 0.1, 0, w, 0.25, 0.25),
        back,
        box(-w / 2, 0, -d * 0.45, 0.1, h * 0.55, d * 0.8),
        box(w / 2, 0, -d * 0.45, 0.1, h * 0.55, d * 0.8),
      ]),
    );
    this.wob = new Spring(140, 6);
    this.score = 0;
    this.need = o.need ?? 1;
    if (o.keeper) {
      this.keeper = this.part(
        kit.geo(`baby-${0xffb03a}`, () => M.babyBody(0xffb03a)),
        'std',
        { z: 0.35, s: 2 },
      );
      this.kface = this.part(kit.geo('babyface', M.babyFace), 'std', { z: 0.35, s: 2 });
      this.kx = 0;
      this.jump = new Spring(120, 8);
    }
  }
  sim(dt, game) {
    if (this.keeper) this._keep(game);
    for (const b of this.kit.balls) {
      if (b.held > 0) continue;
      const l = this.toLocal(b.pos);
      if (Math.abs(l.x) > this.w / 2 || l.y < 0 || l.y > this.h || l.z > -0.15 || l.z < -this.d) continue;
      this.goal(b, game);
    }
  }
  _keep(game) {
    const t = game.level.time;
    this.kx = Math.sin(t * 1.5) * (this.w / 2 - 0.9);
    for (const b of this.kit.balls) {
      const l = this.toLocal(b.pos);
      if (Math.abs(l.x - this.kx) > 0.6 + b.R / this.s || Math.abs(l.z - 0.35) > 0.6 + b.R / this.s || l.y > 1.7) continue;
      const out = this.toWorld(this.kx + (l.x - this.kx) * 3, 0, 5)
        .sub(this.pos)
        .setY(0)
        .normalize();
      if (b.v.dot(out) > 2) continue;
      b.kick(out.x * 9, 4, out.z * 9);
      this.jump.v = 5;
      this.kit.sfx('baby');
    }
  }
  goal(b, game) {
    b.v.multiplyScalar(0.15);
    b.held = 1.5;
    this.wob.v = 5;
    this.score++;
    game.audio.sfx('goal');
    this.kit.party(b.pos, 2);
    game.player.model.emote('happy');
    this.kit.shout(this.pos, 16);
    game.camera.shake = 0.3;
    if (this.score === this.need || (this.score > this.need && !this.first)) {
      const first = this.finish(game, { coins: this.o.coins ?? 8, again: 1, pos: b.pos });
      if (first) game.toast('골인! 정말 멋진 슛이야!');
    } else {
      this.kit.coins(b.pos, 2);
      game.toast(`골인! ${this.score} / ${this.need}`);
    }
    game.after(1.5, () => {
      b.held = 0;
      b.reset();
    });
  }
  draw(dt, t) {
    if (this.wob.step(dt)) {
      this.net.s.set(1, 1, 1 + clamp(this.wob.x, -0.4, 0.6));
      this.net.sync();
    }
    if (!this.keeper) return;
    this.jump.step(dt);
    const hop = Math.abs(Math.sin(t * 6)) * 0.2 + Math.max(0, this.jump.x) * 1.5;
    for (const p of [this.keeper, this.kface]) {
      p.p.set(this.kx, hop, 0.35);
      p.r.z = -Math.cos(t * 1.5) * 0.15;
      p.sync();
    }
  }
}

/** 눈덩이: 굴릴수록 커진다. o.goal:{x,z}까지 크게 굴려 가면 눈사람이 된다 */
export class Snowball extends Ball {
  constructor(kit, o) {
    super(kit, { r: 0.5, look: 'snow', bounce: 0.2, roll: 0.9, mass: 1.05, leash: 90, ...o });
    this.r0 = this.R;
    this.max = o.max ?? 1.5;
    this.grown = false;
    if (o.goal) {
      const g = kit.at({ ry: 0, ...o.goal });
      this.spot = V(g.x, g.y, g.z);
      this.ring = this.part(kit.geo('snowspot', () => M.photoSpot(1.7, 0x9fdcff)));
      this.ring.world = true;
      this.ring.p.copy(this.spot);
      this.ring.sync();
      this.man = this.part(o.goal.geo ?? kit.geo('snowman', M.snowman));
      this.man.world = true;
      this.man.p.copy(this.spot);
      this.man.r.y = g.ry;
      this.man.show(false);
      this.size = Math.max(this.size, this.spot.distanceTo(this.home) + 3);
      this.mk = 1;
    }
  }
  onRoll(d, game) {
    if (!this.grounded || d < 0.001) return;
    if (this.R < this.max && (this.o.on?.(this.pos.x, this.pos.z) ?? true)) {
      this.R = Math.min(this.max, this.R + d * (this.o.grow ?? 0.032));
      this.mass = 1.05 + (this.R - this.r0) * 1.1;
      this.reach = this.R + 0.6;
      if (Math.random() < d * 2)
        this.kit.puff(_v.copy(this.pos).setY(this.pos.y - this.R * 0.8), [0xffffff, 0xd8f0ff], 2, { speed: 2, size: 0.13 });
    } else if (!this.grown && this.R >= this.max) {
      this.grown = true;
      game.audio.sfx('grow');
      this.kit.party(this.pos);
      if (this.spot) game.toast('눈덩이가 커졌어! 동그라미로 굴려 가자!');
      else this.finish(game, { coins: this.o.coins ?? 8, again: 0 });
    }
    if (
      this.spot &&
      this.held <= 0 &&
      this.R > this.max * 0.8 &&
      Math.hypot(this.pos.x - this.spot.x, this.pos.z - this.spot.z) < 2.1
    )
      this.build(game);
  }
  hit(el, game) {
    if (el === 'fire') {
      this.kit.sfx('melt');
      this.kit.puff(this.pos, [0xffffff, 0x9fdcff], 24, { speed: 5 });
      this.reset(true);
      return;
    }
    super.hit(el, game);
  }
  build(game) {
    this.held = 1;
    this.active = false;
    this.body.show(false);
    this.man.show(true);
    this.mk = 0;
    game.audio.sfx('win');
    this.kit.party(this.spot, 2);
    this.kit.shout(this.spot, 14);
    game.player.model.emote('love');
    game.toast('눈사람 완성! 안녕, 눈사람아!');
    this.finish(game, {
      coins: this.o.coins ?? 12,
      again: 3,
      pos: _v
        .copy(this.spot)
        .setY(this.spot.y + 2)
        .clone(),
    });
    // 눈덩이는 새로 생겨서 또 굴릴 수 있다
    game.after(12, () => {
      this.held = 0;
      this.active = true;
      this.body.show(true);
      this.reset(true);
    });
  }
  reset(quiet) {
    super.reset(quiet);
    this.R = this.r0;
    this.mass = 1.05;
    this.grown = false;
    this.reach = this.R + 0.5;
  }
  sim(dt, game) {
    super.sim(dt, game);
    if (this.held <= 0 && this.pos.distanceTo(game.player.pos) < 4) this.tip(game, 'snowball', '눈덩이야! 굴릴수록 커진대!');
  }
  draw(dt, t, game) {
    super.draw(dt, t, game);
    if (this.mk < 1) {
      this.mk = Math.min(1, this.mk + dt * 1.6);
      this.man.s.setScalar(Math.max(0.01, back(this.mk)));
      this.man.sync();
    } else if (this.held > 0) {
      this.man.r.z = Math.sin(t * 5) * 0.05;
      this.man.sync();
    }
  }
}
