// 살아 있는 것: 다가가면 도망가는 작은 동물, 물에서 뛰어오르는 물고기, 나비 떼
import * as M from './models.js';
import { Toy, Spring, V, TAU, clamp, fx, damp, wrap } from './kit.js';
import { waterDisc } from './elements.js';

const _v = V();
/** 종류별 움직임: speed 도망 속도, hop 뛰는 높이, beat 발걸음 빠르기 */
const KIND = {
  bunny: { speed: 6.2, hop: 0.55, beat: 2.6 },
  frog: { speed: 5.6, hop: 0.9, beat: 1.8 },
  chick: { speed: 4.8, hop: 0.12, beat: 5 },
  crab: { speed: 5, hop: 0.05, beat: 7, side: true },
  squirrel: { speed: 6.6, hop: 0.3, beat: 3.6 },
  ladybug: { speed: 4.4, hop: 0.03, beat: 6 },
  penguin: { speed: 4.8, hop: 0.12, beat: 4.4 },
  mouse: { speed: 6.4, hop: 0.06, beat: 7 },
};

/** 작은 동물: 돌아다니다가 다가가면 도망간다. 잡으면 코인을 주고 잠깐 따라다닌다 */
export class Critter extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 1 });
    this.kind = o.kind ?? 'bunny';
    this.K = KIND[this.kind] ?? KIND.bunny;
    this.home = this.pos.clone();
    this.range = o.range ?? 9;
    this.wake = 45 + this.range;
    this.aim = this.pos;
    this.body = this.part(o.geo ?? kit.geo(`crit-${this.kind}-${o.color}`, () => M.CRITTER[this.kind](o.color)));
    this.body.world = true;
    this.a = this.ry;
    this.want = this.ry;
    this.v = 0;
    this.mode = 'idle';
    this.t = fx(0.5, 2);
    this.phase = 0;
    this.tired = 0;
    this.friend = 0;
    this.sq = new Spring(220, 10);
  }
  /** 갈 수 있는 자리면 높이, 아니면 null */
  _ok(x, z) {
    if (this.o.flat) return Math.hypot(x - this.home.x, z - this.home.z) < this.range ? this.home.y : null;
    const y = this.kit.ground(x, z);
    if (y == null || Math.abs(y - this.pos.y) > 0.5 || Math.hypot(x - this.home.x, z - this.home.z) > this.range * 1.25)
      return null;
    for (const l of this.level.physics.liquids) if (l.contains(x, z) && y < l.y) return null;
    return y;
  }
  sim(dt, game) {
    const p = game.player;
    const dx = this.pos.x - p.pos.x;
    const dz = this.pos.z - p.pos.z;
    const d = Math.hypot(dx, dz);
    const near = Math.abs(p.pos.y - this.pos.y) < 2.5 && p.state === 'play';
    this.t -= dt;
    let speed = 0;
    if (this.friend > 0) {
      // 잡힌 뒤: 신나서 플레이어 곁을 맴돈다
      this.friend -= dt;
      this.want = d > 1.8 ? Math.atan2(-dx, -dz) : this.a + dt * 4;
      speed = d > 1.8 ? Math.min(9, 3 + d * 1.6) : 3;
      if (this.friend <= 0) this.mode = 'idle';
    } else if (near && d < 1.05 && this.cool <= 0) this.caught(game);
    else if (near && d < (this.o.shy ?? 5) && !p.mounted) {
      if (this.mode !== 'flee') {
        this.mode = 'flee';
        this.sq.v = 3;
        game.audio.sfx('squeak');
      }
      // 오래 쫓기면 지쳐서 느려진다 → 꼭 잡을 수 있다
      this.tired = Math.min(1, this.tired + dt * 0.24);
      this.want = Math.atan2(dx, dz) + Math.sin(this.phase * 0.7) * 0.5;
      speed = this.K.speed * (1 - this.tired * 0.62);
      this.tip(game, 'critter', '살금살금, 폴짝! 잡아 볼까?');
    } else {
      this.tired = Math.max(0, this.tired - dt * 0.3);
      if (this.mode === 'flee') {
        this.mode = 'idle';
        this.t = 1;
      }
      if (this.t <= 0) {
        this.mode = this.mode === 'idle' ? 'walk' : 'idle';
        this.t = this.mode === 'walk' ? fx(0.8, 2) : fx(1, 3.5);
        this.want = fx(0, TAU);
      }
      speed = this.mode === 'walk' ? 1.8 : 0;
    }
    this.cool = Math.max(0, (this.cool ?? 0) - dt);
    this.v = damp(this.v, speed, 8, dt);
    if (this.v > 0.15) {
      // 막힌 쪽이면 조금씩 돌아서 빈 길을 찾는다
      let y = null;
      for (const turn of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, Math.PI]) {
        const a = this.want + turn;
        y = this._ok(this.pos.x + Math.sin(a) * 0.7, this.pos.z + Math.cos(a) * 0.7);
        if (y == null) continue;
        if (turn) this.want = a;
        break;
      }
      if (y == null) this.v = 0;
      this.a += wrap(this.want - this.a) * Math.min(1, dt * 10);
      const nx = this.pos.x + Math.sin(this.a) * this.v * dt;
      const nz = this.pos.z + Math.cos(this.a) * this.v * dt;
      const ny = this.friend > 0 && !this.o.flat ? this.kit.ground(nx, nz) : this._ok(nx, nz);
      if (ny != null && Math.abs(ny - this.pos.y) < 1) this.pos.set(nx, damp(this.pos.y, ny, 18, dt), nz);
      this.phase += dt * this.K.beat * (0.6 + this.v * 0.28);
    }
  }
  caught(game) {
    this.friend = 5;
    this.mode = 'friend';
    this.cool = 12;
    this.tired = 0;
    this.sq.v = 5;
    game.audio.sfx('squeak');
    game.audio.sfx('pop');
    game.player.model.emote('love');
    this.kit.puff(_v.copy(this.pos).setY(this.pos.y + 0.7), [0xff8fb0, 0xffc4d6, 0xffffff], 16, {
      speed: 4,
      gravity: 1,
      glow: 1.4,
    });
    this.finish(game, { coins: this.o.coins ?? 3, again: 1, pos: this.pos.clone().setY(this.pos.y + 0.6) });
  }
  onShout(game, from) {
    if (this.friend > 0) return;
    this.sq.v = 4;
    this.want = Math.atan2(this.pos.x - from.x, this.pos.z - from.z);
    this.mode = 'walk';
    this.t = 1.2;
  }
  draw(dt, t) {
    this.sq.step(dt);
    const run = clamp(this.v / 2);
    const h = Math.abs(Math.sin(this.phase * Math.PI)) * run;
    const idle = Math.sin(t * 3 + this.home.x) * 0.03 * (1 - run);
    const x = clamp(this.sq.x, -0.3, 0.4) + (h - 0.4) * 0.16 * run + idle;
    const s = this.s;
    this.body.p.set(this.pos.x, this.pos.y + h * this.K.hop * s + Math.max(0, this.sq.x) * 0.8, this.pos.z);
    this.body.r.y = this.a + (this.K.side && run > 0.2 ? Math.PI / 2 : 0);
    this.body.r.z = Math.sin(this.phase * Math.PI * 2) * 0.12 * run;
    this.body.s.set(s * (1 - x * 0.5), s * (1 + x), s * (1 - x * 0.5));
    this.body.sync();
  }
}

/** 물고기 연못: 번갈아 뛰어오른다. 공중의 물고기에 닿으면 코인! water:false 면 이미 있는 물에 물고기만 */
export class FishPond extends Toy {
  constructor(kit, o) {
    const r = o.r ?? 3.2;
    super(kit, o, { size: r + 2, aimY: 0.4 });
    this.r = r * this.s;
    if (o.water !== false) {
      this.part(kit.geo(`pondrim-${r}-${o.color}`, () => M.pondRim(r, o.color)));
      waterDisc(kit, this, r, o);
    }
    const cols = o.colors ?? [0xff9a4a, 0xff6f9f, 0x5fb8ff];
    this.fish = Array.from({ length: o.n ?? 3 }, (_, i) => {
      const c = cols[i % cols.length];
      const part = this.part(kit.geo(`fish-${c}`, () => M.fish(c)));
      part.show(false);
      return { part, t: -0.6 - i * 1.3, a: 0, p: V(), c };
    });
    this.high = o.h ?? 2.6;
    this.got = 0;
  }
  signal() {
    for (const f of this.fish) if (f.t < 0) f.t = -fx(0, 0.4);
  }
  onShout() {
    this.signal();
  }
  _plan(f) {
    const a = fx(0, TAU);
    const q = this.r * 0.62;
    f.x0 = Math.cos(a) * q;
    f.z0 = Math.sin(a) * q;
    const b = a + Math.PI + fx(-0.7, 0.7);
    f.x1 = Math.cos(b) * q;
    f.z1 = Math.sin(b) * q;
    f.a = Math.atan2(f.x1 - f.x0, f.z1 - f.z0);
    f.h = this.high * fx(0.75, 1.15);
    f.hit = false;
  }
  _splash(x, z, game) {
    _v.set(this.pos.x + x, this.pos.y + 0.15, this.pos.z + z);
    this.kit.puff(_v, [0xffffff, 0x9fe3ff], 12, { speed: 4.4, up: 0.85, size: 0.13 });
    if (this.flat(game.player.pos) < 16) game.audio.sfx('splash');
  }
  sim(dt, game) {
    const p = game.player;
    for (const f of this.fish) {
      const was = f.t;
      f.t += dt;
      if (f.t < 0) continue;
      if (was < 0) {
        this._plan(f);
        f.part.show(true);
        this._splash(f.x0, f.z0, game);
      }
      const k = Math.min(1, f.t / 1.15);
      f.p.set(
        this.pos.x + f.x0 + (f.x1 - f.x0) * k,
        this.pos.y - 0.2 + Math.sin(k * Math.PI) * f.h,
        this.pos.z + f.z0 + (f.z1 - f.z0) * k,
      );
      f.k = k;
      if (!f.hit && p.state === 'play' && f.p.distanceTo(p.pos) < 1.15) {
        f.hit = true;
        game.audio.sfx('squeak');
        this.kit.note(this.got + 3);
        this.kit.puff(f.p, [f.c, 0xffffff], 14, { speed: 4 });
        this.got++;
        if (this.got === (this.o.need ?? 3)) this.finish(game, { coins: this.o.coins ?? 6, pos: f.p.clone() });
        else this.kit.coins(f.p, 1);
      }
      if (k >= 1) {
        this._splash(f.x1, f.z1, game);
        f.t = -fx(1.2, 3.4);
        f.part.show(false);
      }
    }
    if (this.flat(p.pos) < this.r + 2) this.tip(game, 'fish', '물고기가 폴짝! 같이 뛰어서 콩!');
  }
  draw(dt, t) {
    for (const f of this.fish) {
      if (f.t < 0) continue;
      f.part.world = true;
      f.part.p.copy(f.p);
      f.part.r.y = f.a;
      f.part.r.x = -Math.cos(f.k * Math.PI) * 1.1;
      f.part.r.z = f.hit ? t * 18 : Math.sin(t * 20) * 0.2;
      f.part.s.setScalar(this.s * (f.hit ? 1.25 : 1.15));
      f.part.sync();
    }
  }
}

/** 나비 떼: 꽃 위를 맴돌다 다가가면 화르르 날아오른다 */
export class Butterflies extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 4, aimY: 1.2 });
    this.r = o.r ?? 2.5;
    const cols = o.colors ?? [0xff9fd6, 0x8fd0ff, 0xffe066];
    this.list = Array.from({ length: o.n ?? 5 }, (_, i) => {
      const g = kit.geo('bfly-' + cols[i % cols.length], () => M.butterflyWing(cols[i % cols.length]));
      return {
        w: [this.part(g), this.part(g)],
        a: i * 2.4,
        y: 0.9 + (i % 3) * 0.4,
        q: 0.4 + ((i * 0.37) % 0.6),
        sp: 0.5 + (i % 4) * 0.14,
      };
    });
    this.fear = 0;
  }
  onShout() {
    this.fear = 1;
  }
  sim(dt, game) {
    const near = this.flat(game.player.pos) < this.r + 0.6 && this.kit.speed > 2 && this.level_(game.player, -1, 3);
    if (near && this.fear < 0.3) {
      game.audio.sfx('rustle');
      this.kit.puff(this.aim, [0xffffff, 0xffd6ec], 8, { speed: 3, gravity: -1 });
      if (this.first) this.finish(game, { coins: this.o.coins ?? 1, again: 0 });
    }
    this.fear = near ? 1 : Math.max(0, this.fear - dt * 0.28);
  }
  draw(dt, t) {
    this.up = damp(this.up ?? 0, this.fear, 2.5, dt);
    for (const b of this.list) {
      b.a += dt * b.sp * (1 + this.up * 2.4);
      const q = this.r * b.q * (1 + this.up * 0.7);
      const x = Math.cos(b.a) * q;
      const z = Math.sin(b.a) * q;
      const y = b.y + Math.sin(t * 2.1 + b.y * 9) * 0.22 + this.up * 2.2;
      const flap = 0.25 + Math.abs(Math.sin(t * (9 + this.up * 9) + b.y * 5)) * 1.1;
      b.w.forEach((w, i) => {
        w.p.set(x, y, z);
        w.r.set(0, -b.a + (i ? Math.PI : 0), flap);
        w.s.setScalar(0.62);
        w.sync();
      });
    }
  }
}
