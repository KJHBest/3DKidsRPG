// 누르고 돌리고 바람 부는 소품: 단추·발판, 손잡이, 회전 발판·막대, 송풍기, 바람개비
import * as THREE from 'three';
import * as M from './models.js';
import { Toy, V, TAU, clamp, fx, damp, disc, slab } from './kit.js';

const _v = V();
const _e = new THREE.Euler(0, 0, 0, 'YXZ');

/**
 * 바닥 단추(button)와 네모 발판(plate). 밟으면 link 신호 + onDone.
 * hold:true  올라가 있는 동안만 켜짐(onChange(on)) / time:초  그 시간 뒤 다시 튀어나옴 / stay:true  한 번 누르면 계속
 */
export class Button extends Toy {
  constructor(kit, o) {
    const plate = o.look === 'plate';
    const r = o.r ?? (plate ? 1.2 : 0.95);
    super(kit, o, { size: r + 0.5 });
    this.r = r * this.s;
    this.part(kit.geo(`btnbase-${o.look}-${r}-${o.base}`, () => (plate ? M.plateBase(r, o.base) : M.buttonBase(r, o.base))));
    this.y0 = plate ? 0.08 : 0.18;
    this.drop = plate ? 0.12 : 0.24;
    this.cap = this.part(
      kit.geo(`btncap-${o.look}-${r}-${o.color}`, () => (plate ? M.plateCap(r, o.color) : M.buttonCap(r, o.color))),
      'std',
      { y: this.y0 },
    );
    this.solid(plate ? slab(r * 1.9, 0.16, r * 1.9, 0.45) : disc(r * 0.95, 0.24, 0.5));
    this.down = false;
    this.k = 0;
    this.off = 0;
    this.tickT = 0;
  }
  sim(dt, game) {
    const p = game.player;
    let on = p.state === 'play' && !p.mounted && p.onGround && this.flat(p.pos) < this.r + 0.15 && this.level_(p, -0.2, 0.9);
    if (!on)
      for (const b of this.kit.balls) if (Math.abs(b.pos.y - b.R - this.pos.y) < 0.7 && this.flat(b.pos) < this.r) on = true;
    if (!on && this.flat(p.pos) < 4 && !this.down) this.tip(game, 'button', '꾹! 단추를 밟아 볼까?');
    if (on && !this.down) this.press(game);
    else if (this.down && !on && !this.o.stay) {
      this.off += dt;
      const wait = this.o.time ?? (this.o.hold ? 0.05 : 0.7);
      if (this.o.time) {
        this.tickT -= dt;
        if (this.tickT <= 0) {
          this.tickT = wait - this.off < 2 ? 0.25 : 0.5;
          this.kit.sfx('tick');
        }
      }
      if (this.off >= wait) this.release(game);
    } else if (on && !this.o.time) this.off = 0;
  }
  press(game) {
    this.down = true;
    this.off = 0;
    game.audio.sfx('crate');
    this.kit.note(5);
    this.kit.puff(this.aim, [0xffffff, 0xffe066], 12, { speed: 5, up: 0.5 });
    const first = this.finish(game, { coins: this.o.coins ?? 2, again: 0 });
    if (!first && this.o.repeat && this.o.link) this.level.signal(this.o.link, game);
    this.o.onChange?.(true, game, this);
  }
  release(game) {
    this.down = false;
    game.audio.sfx('pop');
    this.o.onChange?.(false, game, this);
  }
  draw(dt) {
    const to = this.down ? 1 : 0;
    if (Math.abs(this.k - to) < 0.002) return;
    this.k = damp(this.k, to, this.down ? 26 : 12, dt);
    this.cap.p.y = this.y0 - this.k * this.drop;
    this.cap.tint(0xffffff, 1 + this.k * 0.35).sync();
  }
}

/** 손잡이: 부딪히거나 치면 철컥 넘어간다. onChange(on) */
export class Lever extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 1.2, aimY: 0.7 });
    this.reacts = ['bump', 'fire', 'water', 'ice'];
    this.active = true;
    this.reach = 1.4 * this.s;
    this.part(kit.geo(`levbase-${o.base}`, () => M.leverBase(o.base)));
    this.arm = this.part(
      kit.geo(`levarm-${o.color}`, () => M.leverArm(o.color)),
      'std',
      { y: 0.34, rz: 0.7 },
    );
    this.solid(new THREE.BoxGeometry(1.05, 1.1, 0.72).translate(0, 0.55, 0));
    this.on = !!o.on;
    this.a = this.on ? -0.7 : 0.7;
    this.av = 0;
    this.cool = 0;
    if (this.on) this.arm.r.z = -0.7;
    this.arm.sync();
  }
  onContact(p) {
    if (this.kit.speed > 2.5) this.flip(p.game);
  }
  hit(el, game) {
    this.flip(game);
  }
  signal(game) {
    this.flip(game);
  }
  onBall() {
    this.flip(this.kit.game);
  }
  flip(game) {
    if (this.cool > 0) return;
    this.cool = 0.7;
    this.on = !this.on;
    game.audio.sfx('clack');
    this.kit.puff(this.aim, [0xffffff, 0xffe066], 8);
    const first = this.finish(game, { coins: this.o.coins ?? 2, again: 0 });
    if (!first && this.o.repeat && this.o.link) this.level.signal(this.o.link, game);
    this.o.onChange?.(this.on, game, this);
  }
  sim(dt, game) {
    this.cool -= dt;
    if (this.first && this.flat(game.player.pos) < 3.5) this.tip(game, 'lever', '손잡이를 콩 밀어 볼까?');
  }
  draw(dt) {
    const to = this.on ? -0.7 : 0.7;
    if (Math.abs(this.a - to) < 0.002 && Math.abs(this.av) < 0.02) return;
    this.av += ((to - this.a) * 260 - this.av * 17) * Math.min(dt, 0.03);
    this.a += this.av * Math.min(dt, 0.03);
    this.arm.r.z = this.a;
    this.arm.sync();
  }
}

/** 회전 발판(뺑뺑이): 올라가서 달리거나 박치기하면 점점 빨리 돈다 */
export class SpinDisc extends Toy {
  constructor(kit, o) {
    const r = o.r ?? 2.4;
    super(kit, o, { size: r + 0.6 });
    this.r = r * this.s;
    this.w = 0.35;
    this.a = 0;
    this.turns = 0;
    this.reacts = ['bump', 'fire', 'water', 'ice'];
    this.active = true;
    this.reach = this.r + 0.7;
    this.top = this.part(kit.geo(`spindisc-${r}-${o.color}`, () => M.spinDisc(r, o.color)));
    this.col = this.solid(disc(r * 0.98, 0.26, 0.5, 16), {}, { moves: true });
  }
  hit(el, game) {
    this.w = Math.min(this.o.max ?? 4.2, this.w + 1.7);
    game.audio.sfx('spin');
    this.kit.puff(_v.copy(this.pos).setY(this.pos.y + 0.6), [0xffffff, 0xff9fd0], 12, { speed: 6, up: 0.1 });
  }
  signal(game) {
    this.hit(null, game);
  }
  sim(dt, game) {
    const p = game.player;
    const on = p.onGround && p.ground === this.col;
    this.w += ((this.o.idle ?? 0.35) - this.w) * (1 - Math.exp(-dt * 0.28));
    if (on) {
      if (this.kit.speed > 1.2) this.w = Math.min(this.o.max ?? 4.2, this.w + dt * 1.9);
      this.turns += (this.w * dt) / TAU;
      if (this.turns > (this.o.turns ?? 3)) {
        this.turns = -999;
        p.model.emote('happy');
        this.finish(game, { coins: this.o.coins ?? 5 });
      }
      this.tip(game, 'spin', '달리면 점점 빨리 돌아!');
    } else if (this.turns < 0) this.turns = 0;
    this.a = (this.a + this.w * dt) % TAU;
    this.col.body.rotation.y = this.ry + this.a;
    this.col.body.updateMatrix();
  }
  draw(dt) {
    this.top.r.y = this.a;
    this.top.sync();
    if (this.w > 2 && Math.random() < dt * this.w * 3) {
      const a = fx(0, TAU);
      this.kit.puff(
        _v.set(this.pos.x + Math.cos(a) * this.r, this.pos.y + 0.4, this.pos.z + Math.sin(a) * this.r),
        [0xffffff, 0xffe066],
        1,
        { speed: 1.5, size: 0.12 },
      );
    }
  }
}

/** 빙글 막대: 뛰어서 붙잡으면 빙글빙글, 점프하면 슝 날아간다 */
export class SpinBar extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 3, aimY: 1.4 });
    this.h = o.h ?? 2.3;
    this.L = 1.87;
    this.a = 0;
    this.w = 0.5;
    this.reacts = ['bump'];
    this.active = true;
    this.reach = 2.5 * this.s;
    this.part(kit.geo(`barpost-${this.h}-${o.color}`, () => M.barPost(this.h, o.color)));
    this.arms = this.part(
      kit.geo(`bararms-${o.arm}`, () => M.barArms(1.75, o.arm)),
      'std',
      { y: this.h - 0.12 },
    );
    this.solid(new THREE.CylinderGeometry(0.24, 0.5, this.h, 8).translate(0, this.h / 2, 0));
    this.cool = 0;
    this.t = 0;
    this.label = o.label ?? '빙글 막대';
    this.cam = { dist: 12, pitch: 0.5, follow: 0 };
  }
  hit(el, game) {
    this.grab(game);
  }
  grab(game) {
    const p = game.player;
    if (this.cool > 0 || !p.mount(this)) return;
    const l = this.toLocal(p.pos);
    // 가장 가까운 팔을 잡는다
    const want = Math.atan2(-l.z, l.x);
    const step = Math.PI / 2;
    this.arm = Math.round((want - this.a) / step) * step;
    this.t = 0;
    this.from = p.pos.clone();
    game.audio.sfx('ride_start');
    this.kit.tip(game, 'bar', '빙글빙글! 점프하면 슝 날아가!');
  }
  seat(dt, inp, p) {
    this.t += dt;
    this.w = Math.min(this.o.max ?? 6.5, this.w + dt * 4.2);
    this.a = (this.a + this.w * dt) % TAU;
    const out = clamp(this.w / 6.5) * 1.05;
    const a = this.a + this.arm + this.ry;
    const L = this.s * (this.L + Math.sin(out) * 0.55);
    const x = this.pos.x + Math.cos(a) * L;
    const z = this.pos.z - Math.sin(a) * L;
    const y = this.pos.y + this.s * (this.h - 0.12) - 0.62 * Math.cos(out);
    const k = Math.min(1, this.t / 0.25);
    p.pos.set(x, y, z);
    if (k < 1) p.pos.lerpVectors(this.from, _v.set(x, y, z), k);
    p.facing = a + Math.PI;
    p.quat = (this.quat ??= new THREE.Quaternion()).setFromEuler(_e.set(0, p.facing, 0));
    if (this.t > 0.5 && Math.floor(this.t * this.w * 0.32) !== this.beat) {
      this.beat = Math.floor(this.t * this.w * 0.32);
      this.kit.sfx('whoosh');
    }
  }
  exitVel() {
    const a = this.a + this.arm + this.ry;
    const v = 2 + this.w * 1.75;
    return V(-Math.sin(a) * v, 9 + this.w * 0.75, -Math.cos(a) * v);
  }
  onExit(p) {
    this.cool = 0.8;
    p.game.audio.sfx('jump2');
    this.kit.puff(p.pos, [0xffffff, 0xffe066, 0x8fe3ff], 18, { speed: 6 });
    if (this.t > 0.6) this.finish(p.game, { coins: this.o.coins ?? 4 });
  }
  sim(dt, game) {
    this.cool -= dt;
    const p = game.player;
    if (p.mounted === this) return;
    this.w += (0.5 - this.w) * (1 - Math.exp(-dt * 0.9));
    this.a = (this.a + this.w * dt) % TAU;
    const l = this.toLocal(p.pos);
    const d = Math.hypot(l.x, l.z);
    if (d < 2.5 && l.y > this.h - 1.5 && l.y < this.h + 0.6 && !p.onGround && !p.vehicle) this.grab(game);
    else if (d < 3.5) this.tip(game, 'bar0', '폴짝 뛰어서 막대를 잡아 봐!');
  }
  draw() {
    this.arms.r.y = this.a;
    this.arms.sync();
  }
}
const _q = new THREE.Quaternion();

/** 송풍기: 앞으로(또는 up:true 면 위로) 바람. 공도 밀린다. 신호를 받으면 켜졌다 꺼졌다 */
export class Fan extends Toy {
  constructor(kit, o) {
    const r = o.r ?? 1.3;
    super(kit, o, { size: r + 1 });
    this.r = r * this.s;
    this.up = !!o.up;
    this.len = o.len ?? (this.up ? 8 : 9);
    this.power = o.power ?? (this.up ? 10 : 9);
    this.on = o.on ?? true;
    this.w = this.on ? 14 : 0;
    this.dir = this.up ? V(0, 1, 0) : V(Math.sin(this.ry), 0, Math.cos(this.ry));
    const cy = r + 0.55;
    if (this.up) {
      this.part(kit.geo(`fanfloor-${r}-${o.color}`, () => M.fanFloor(r, o.color)));
      this.blade = this.part(
        kit.geo(`blade-${r}-${o.blade}`, () => M.fanBlades(r * 0.86, o.blade)),
        'std',
        { y: 0.32, rx: -Math.PI / 2 },
      );
      this.solid(disc(r * 1.05, 0.5, 0.6));
    } else {
      this.part(kit.geo(`fan-${r}-${o.color}`, () => M.fanFrame(r, o.color)));
      this.blade = this.part(
        kit.geo(`blade-${r}-${o.blade}`, () => M.fanBlades(r * 0.86, o.blade)),
        'std',
        { y: cy },
      );
      this.solid(new THREE.BoxGeometry(r * 2.1, r * 2 + 0.7, 0.9).translate(0, r + 0.35, -0.2));
    }
    this.blade.r.order = 'XYZ';
  }
  signal(game) {
    this.on = !this.on;
    game.audio.sfx('clack');
  }
  /** 바람이 부는 자리면 0..1 세기 */
  gust(p) {
    if (!this.on) return 0;
    const l = this.toLocal(p);
    if (this.up) return Math.hypot(l.x, l.z) < this.r / this.s + 0.15 && l.y > 0 && l.y * this.s < this.len ? 1 : 0;
    const z = l.z * this.s;
    return Math.abs(l.x) < this.r / this.s + 0.3 && l.y > -0.5 && l.y < (this.r / this.s) * 2 + 1.4 && z > 0.2 && z < this.len
      ? 1 - (z / this.len) * 0.65
      : 0;
  }
  sim(dt, game) {
    const p = game.player;
    if (p.state === 'play' && !p.mounted) {
      const g = this.gust(p.pos);
      if (g && this.up) {
        p.vel.y = Math.min(this.power, p.vel.y + 75 * dt);
        p.jumps = 1;
        p.launched = true;
      } else if (g) {
        const along = p.vel.dot(this.dir);
        const add = clamp(this.power * g - along, 0, 100 * dt);
        p.externalV.addScaledVector(this.dir, add);
      }
      if (g && !this.was) {
        game.audio.sfx('whoosh');
        if (this.first) this.finish(game, { coins: this.o.coins ?? 2, again: 0 });
      }
      this.was = g > 0;
    }
    for (const b of this.kit.balls) {
      const g = b.held > 0 ? 0 : this.gust(b.pos);
      if (!g) continue;
      b.awake = 1;
      b.v.addScaledVector(this.dir, ((this.up ? 48 : 26) * g * dt) / b.mass);
    }
  }
  draw(dt) {
    this.w = damp(this.w, this.on ? 14 : 0, 2.2, dt);
    if (this.w < 0.05) return;
    this.blade.r.z = (this.blade.r.z + this.w * dt) % TAU;
    this.blade.sync();
    if (!this.on || Math.random() > dt * 22) return;
    const a = fx(0, TAU);
    const q = fx(0.1, 0.9) * this.r;
    if (this.up) _v.set(this.pos.x + Math.cos(a) * q, this.pos.y + 0.6, this.pos.z + Math.sin(a) * q);
    else _v.copy(this.toWorld((Math.cos(a) * q) / this.s, (this.r + 0.55 + Math.sin(a) * q) / this.s, 0.5));
    const v = this.power * 1.5;
    this.kit.puff(_v, [0xffffff, 0xdff4ff], 1, {
      speed: 0.3,
      gravity: 0,
      drag: 0.6,
      size: 0.12,
      life: this.len / v,
      vel: { x: this.dir.x * v, y: this.dir.y * v, z: this.dir.z * v },
    });
  }
}

/** 바람개비: 지나가면 팽그르르 */
export class Pinwheel extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 1, aimY: 1.5 });
    const h = o.h ?? 1.7;
    this.part(kit.geo('pinstick-' + h, () => M.pinStick(h)));
    this.vane = this.part(o.geo ?? kit.geo('pinvane-' + (o.colors ?? '').toString(), () => M.pinVanes(0.62, o.colors)), 'std', {
      y: h - 0.05,
      z: 0.1,
    });
    this.vane.r.order = 'YXZ';
    this.reacts = ['bump', 'fire', 'water', 'ice'];
    this.active = true;
    this.reach = 1.1 * this.s;
    this.w = 1;
  }
  hit(el, game) {
    this.whirl(game, 24);
  }
  signal(game) {
    this.whirl(game, 24);
  }
  onShout() {
    this.w = Math.max(this.w, 9);
  }
  whirl(game, w) {
    if (this.w < 7) game.audio.sfx('spin');
    this.w = Math.max(this.w, w);
    if (this.first && w > 14) this.finish(game, { coins: this.o.coins ?? 1, again: 0 });
  }
  sim(dt, game) {
    const d = this.flat(game.player.pos);
    if (d < 1.5 && this.kit.speed > 2) this.whirl(game, 10 + this.kit.speed);
  }
  draw(dt) {
    this.w += (1.1 - this.w) * (1 - Math.exp(-dt * 0.7));
    this.vane.r.z = (this.vane.r.z + this.w * dt) % TAU;
    this.vane.sync();
    if (this.w > 12 && Math.random() < dt * 16)
      this.kit.puff(this.aim, [0xff6b8a, 0xffd34d, 0x5fd0ff, 0x8fe35c], 1, { radius: 0.6, speed: 1.5, size: 0.1 });
  }
}
