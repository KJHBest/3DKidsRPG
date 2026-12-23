// 미니게임 2: 따라 하기, 숨바꼭질, 볼링, 코인 소나기
import * as THREE from 'three';
import * as M from './models.js';
import { MiniGame } from './game.js';
import { Ball } from './balls.js';
import { Spring, V, TAU, clamp, ease, fx, back, damp, disc, slab } from './kit.js';

const _v = V();
const PADS = [0xff6b8a, 0xffd34d, 0x5fc8ff, 0x8fe35c, 0xc58bff, 0xffa94d];

/** 불빛 따라 하기: 반짝인 순서대로 발판을 밟는다. 틀리면 다시 들려준다(벌 없음) */
export class Memory extends MiniGame {
  constructor(kit, o) {
    super(kit, o, {
      icon: 'memory',
      title: '소리 따라 하기',
      how: '반짝인 순서대로 밟아 봐!',
      need: 3,
      depth: 5.4,
      area: 9,
      color: 0xc58bff,
    });
    const n = (this.n4 = o.n ?? 4);
    this.pads = Array.from({ length: n }, (_, i) => {
      const a = n < 5 ? Math.PI * (0.1 + (0.8 * i) / (n - 1)) : (i / n) * TAU;
      const R = n < 5 ? 3.4 : 3;
      const w = this.toWorld(-Math.cos(a) * R, 0, -this.depth + 1.4 - Math.sin(a) * R * (n < 5 ? 1 : -1));
      w.y = o.fieldY ?? kit.ground(w.x, w.z) ?? this.pos.y;
      const l = this.toLocal(w).clone();
      this.solid(disc(1.12, 0.2, 0.4), l);
      return {
        w,
        k: 0,
        part: this.part(
          kit.geo('drumpad', () => M.drumPad(1.15)),
          'std',
          { ...l, color: (o.colors ?? PADS)[i] },
        ),
        c: (o.colors ?? PADS)[i],
        l,
      };
    });
    this.on = -1;
    this.start0 = o.start ?? 2;
    this.paint(1);
  }
  paint() {
    for (const p of this.pads) {
      p.part.tint(p.c, 0.85 + p.k * 1.1);
      p.part.p.y = p.l.y - 0.09 * Math.min(1, p.k * 1.5);
      p.part.sync();
    }
  }
  begin() {
    this.seq = [];
    this._next();
  }
  _next() {
    const want = this.start0 + this.score;
    while (this.seq.length < want) {
      const last = this.seq[this.seq.length - 1];
      const i = Math.floor(fx(0, this.pads.length));
      if (i !== last) this.seq.push(i);
    }
    this._show();
  }
  _show() {
    this.mode = 'show';
    this.st = -0.7;
    this.si = 0;
    this.i = 0;
  }
  lightUp(i) {
    const p = this.pads[i];
    p.k = 1;
    this.kit.note(i * 2 + 2);
    this.kit.puff(_v.copy(p.w).setY(p.w.y + 0.5), [p.c, 0xffffff], 9, { speed: 4, up: 0.9 });
  }
  /** 새로 밟은 발판 번호 */
  _step(game) {
    const p = game.player;
    let on = -1;
    if (p.onGround && !p.vehicle) this.pads.forEach((q, i) => Math.hypot(p.pos.x - q.w.x, p.pos.z - q.w.z) < 1.2 && (on = i));
    const hit = on !== this.on && on >= 0 ? on : -1;
    this.on = on;
    return hit;
  }
  idle(dt, game) {
    const h = this._step(game);
    if (h >= 0) this.lightUp(h);
  }
  play(dt, game) {
    const h = this._step(game);
    if (this.mode === 'show') {
      this.st += dt;
      if (this.st >= this.si * 0.62) {
        if (this.si < this.seq.length) this.lightUp(this.seq[this.si++]);
        else {
          this.mode = 'turn';
          game.toast('이제 네 차례야!');
        }
      }
      return;
    }
    if (h < 0) return;
    if (h !== this.seq[this.i]) {
      this.pads[h].k = 0.4;
      game.audio.sfx('deny');
      game.toast('괜찮아! 다시 들어 봐.');
      this._show();
      return;
    }
    this.lightUp(h);
    if (++this.i < this.seq.length) return;
    game.player.model.emote('happy');
    game.audio.sfx('solve');
    this.kit.coins(game.player.pos, 2);
    this.point(game);
    if (this.score < this.need) this._next();
  }
  show(dt) {
    for (const p of this.pads) p.k = Math.max(0, p.k - dt * 2);
    this.paint();
  }
}

/** 숨바꼭질: 살금살금 움직이는 덤불 속에 친구가 숨어 있다 */
export class HideSeek extends MiniGame {
  constructor(kit, o) {
    const r = o.r ?? 6.5;
    super(kit, o, {
      icon: 'hide',
      title: '숨바꼭질',
      how: '몰래 움직이는 덤불을 찾아봐!',
      time: 45,
      need: 3,
      depth: r + 2.5,
      area: r + 3,
      color: 0x7ad04e,
    });
    const n = o.n ?? 6;
    const c = o.bush ?? 0x4fbf57;
    const color = o.friend ?? 0xffb03a;
    this.r = r;
    this.bushes = Array.from({ length: n }, (_, i) => {
      const part = this.part(o.geo ?? kit.geo(`hide-${c}`, () => M.bush({ color: c, berry: o.berry ?? 0xffe066 })));
      part.world = true;
      const b = { part, p: V(), from: V(), to: V(), m: 1, w: new Spring(150, 7), i };
      b.p.copy(this._spot(i, 0));
      b.to.copy(b.p);
      return b;
    });
    this.pal = [
      this.part(kit.geo('baby-' + color, () => M.babyBody(color))),
      this.part(kit.geo('babyface', M.babyFace)),
      this.part(kit.geo('babyhat-1', () => M.BABY_HAT[1]())),
    ];
    this.eyes = this.part(kit.geo('hide-eyes', () => M.face({ y: 0.5, z: 0.72, gap: 0.16, r: 0.09, cheek: null, smile: false })));
    for (const p of [...this.pal, this.eyes]) {
      p.world = true;
      p.show(false);
    }
    this.palT = 9;
    this.cool2 = 0;
    this.show(0.016, 0);
  }
  _spot(i, turn) {
    const n = this.o.n ?? 6;
    const a = ((i + turn * 0.37) / n) * TAU;
    const q = this.r * (i % 2 ? 0.45 : 0.86);
    const w = this.toWorld(Math.cos(a) * q, 0, -this.depth + Math.sin(a) * q);
    return w.setY(this.o.fieldY ?? this.kit.ground(w.x, w.z) ?? this.pos.y);
  }
  begin(game) {
    this.turn = 0;
    this._hide(game);
  }
  _hide(game) {
    this.turn++;
    const order = this.bushes.map((_, i) => i).sort(() => fx(-1, 1));
    this.bushes.forEach((b, i) => this._move(b, this._spot(order[i], this.turn)));
    let it = this.it;
    while (it === this.it) it = this.bushes[Math.floor(fx(0, this.bushes.length))];
    this.it = it;
    this.sneak = 2.2;
    game.audio.sfx('rustle');
  }
  _move(b, to) {
    b.from.copy(b.p);
    b.to.copy(to);
    b.m = 0;
  }
  play(dt, game) {
    const p = game.player;
    this.cool2 -= dt;
    this.sneak -= dt;
    const it = this.it;
    if (this.sneak <= 0) {
      // 들킬까 봐 다른 데로 살금살금. 눈이 빼꼼 보인다
      this.sneak = fx(2, 3.2);
      it.w.v = 2.4;
      this.kit.puff(_v.copy(it.p).setY(it.p.y + 0.8), [0x8fe35c, 0xffffff], 5, { speed: 2.5, gravity: -3 });
      game.audio.sfx('squeak');
      const a = fx(0, TAU);
      const to = _v.set(it.p.x + Math.cos(a) * 1.8, 0, it.p.z + Math.sin(a) * 1.8);
      if (
        Math.hypot(to.x - this.mid.x, to.z - this.mid.z) < this.r &&
        !this.bushes.some((b) => b !== it && b.p.distanceTo(to.setY(b.p.y)) < 1.7)
      ) {
        this._move(it, to.setY(this.o.fieldY ?? this.kit.ground(to.x, to.z) ?? it.p.y).clone());
      }
    }
    for (const b of this.bushes) {
      if (b.m < 0.5 && b !== it) continue;
      if (Math.hypot(p.pos.x - b.p.x, p.pos.z - b.p.z) > 1.35 || Math.abs(p.pos.y - b.p.y) > 2.2) {
        b.was = false;
        continue;
      }
      if (b.was || p.state !== 'play') continue;
      b.was = true;
      if (b !== it) {
        b.w.v = 3;
        game.audio.sfx('rustle');
        if (this.cool2 <= 0) game.toast('여긴 없네! 흔들리는 덤불을 봐.');
        this.cool2 = 3;
        continue;
      }
      this.palT = 0;
      this.palAt = b.p.clone();
      game.audio.sfx('baby');
      p.model.emote('happy');
      this.kit.party(_v.copy(b.p).setY(b.p.y + 1));
      this.kit.coins(b.p.clone().setY(b.p.y + 1), 2);
      this.point(game);
      if (this.score < this.need) this._hide(game);
      break;
    }
  }
  idle(dt, game) {
    const p = game.player;
    for (const b of this.bushes) {
      const near = Math.hypot(p.pos.x - b.p.x, p.pos.z - b.p.z) < 1.4 && this.kit.speed > 1;
      if (near && !b.was) {
        b.w.v = 3;
        game.audio.sfx('rustle');
      }
      b.was = near;
    }
  }
  show(dt, t, game) {
    for (const b of this.bushes) {
      const walk = b.m < 1;
      if (walk) {
        b.m = Math.min(1, b.m + dt * 1.1);
        b.p.lerpVectors(b.from, b.to, ease(b.m));
      }
      b.w.step(dt);
      const it = this.state === 'play' && b === this.it;
      const x = clamp(b.w.x, -0.35, 0.35) + (it ? Math.max(0, Math.sin(t * 2.6) - 0.75) * Math.sin(t * 40) * 0.25 : 0);
      const hop = walk ? Math.abs(Math.sin(b.m * Math.PI * 5)) * 0.28 : 0;
      b.part.p.copy(b.p).y += hop;
      b.part.r.z = x * 0.6 + (walk ? Math.sin(b.m * 30) * 0.08 : 0);
      b.part.s.set(1 - x * 0.4, 1 + x * 0.7, 1 - x * 0.4);
      b.part.sync();
    }
    const peek = this.state === 'play' && this.it && (this.it.m < 1 || this.it.w.x > 0.03);
    if (peek !== this.eyes.on) this.eyes.show(peek);
    if (peek) {
      const p = game.player.pos;
      this.eyes.p.copy(this.it.part.p);
      this.eyes.r.y = Math.atan2(p.x - this.it.p.x, p.z - this.it.p.z);
      this.eyes.sync();
    }
    // 들킨 친구가 까르르 튀어 올랐다가 다시 숨는다
    this.palT += dt;
    const on = this.palT < 1.1;
    if (on !== this.pal[0].on) for (const p of this.pal) p.show(on);
    if (!on) return;
    const k = this.palT / 1.1;
    this.pal.forEach((p, i) => {
      p.p.copy(this.palAt);
      p.p.y += 0.6 + Math.sin(k * Math.PI) * 2 + (i === 2 ? 0.8 : 0);
      p.r.y = k * TAU * 2;
      p.s.setScalar(1.6 * Math.max(0.05, Math.min(1, (1 - k) * 4)));
      p.sync();
    });
  }
}

/** 볼링: 공을 밀거나 콩 쳐서 핀을 모두 쓰러뜨린다(세 번까지, 옆 도랑 없음) */
export class Bowling extends MiniGame {
  constructor(kit, o) {
    const n = o.n ?? 6;
    const len = o.len ?? 12;
    super(
      kit,
      { ...o, need: n },
      {
        icon: 'bowling',
        title: '말랑 볼링',
        how: '공을 콩! 쳐서 핀을 쓰러뜨려!',
        depth: 3 + len / 2,
        area: len / 2 + 5,
        color: 0xff8fa8,
      },
    );
    this.len = len;
    const w = (this.w = o.w ?? 4);
    const at = { z: -2.6 - len / 2 };
    this.part(
      kit.geo(`lane-${w}-${len}-${o.lane}`, () => M.lane(w, len, o.lane)),
      'std',
      at,
    );
    this.part(
      kit.geo('backstop-' + w, () => M.backStop(w)),
      'std',
      { z: -2.6 - len - 0.3 },
    );
    this.solid(slab(w, 0.1, len, 0.3), at);
    for (const s of [-1, 1])
      this.solid(new THREE.BoxGeometry(0.28, 1.1, len).translate(0, 0.2, 0), { ...at, x: s * (w / 2 + 0.16) });
    this.solid(new THREE.BoxGeometry(w + 0.6, 1.5, 0.4).translate(0, 0.75, 0), { z: -2.6 - len - 0.3 });
    const b = this.toWorld(0, 0, -4.4);
    const ball = (this.ball = new LaneBall(kit, {
      x: b.x,
      y: this.pos.y + 0.12,
      z: b.z,
      ry: this.ry,
      r: 0.62,
      look: o.ball ?? 'stripe',
      color: o.ballColor,
      mass: 1.25,
      roll: 0.12,
      bounce: 0.25,
      leash: len + 12,
    }));
    ball.lane = this;
    kit.add(ball);
    this.pins = [];
    for (let row = 0; this.pins.length < n; row++) {
      for (let i = 0; i <= row && this.pins.length < n; i++) {
        const l = V((i - row / 2) * 0.92, 0.1, -2.6 - len + 3 - row * 0.82);
        this.pins.push({
          l,
          p: l.clone(),
          v: V(),
          fall: 0,
          dir: 0,
          down: false,
          k: 1,
          part: this.part(o.pinGeo ?? kit.geo('pin-' + o.pin, () => M.pin(o.pin))),
        });
      }
    }
    this.thrown = 0;
    this.live = 0;
    this.show(0.5, 0);
  }
  get left3() {
    return this.pins.filter((p) => !p.down).length;
  }
  prepare() {
    this._rack();
    this.ball.reset(true);
  }
  begin() {
    this.thrown = 0;
    this.live = 0;
  }
  _rack() {
    for (const p of this.pins) {
      if (p.down) p.k = 0;
      p.p.copy(p.l);
      p.v.set(0, 0, 0);
      p.down = false;
      p.fall = 0;
    }
  }
  idle(dt, game) {
    this._physics(dt, game);
    // 그냥 놀다가 쓰러뜨린 핀도 조금 뒤에 다시 선다
    this.still = this.left3 < this.pins.length || this.ball.gone ? (this.still ?? 0) + dt : 0;
    if (this.still > 4) {
      this.still = 0;
      this._rack();
      this.ball.reset();
    }
  }
  play(dt, game) {
    const before = this.left3;
    this._physics(dt, game);
    const now = this.left3;
    if (now !== before) {
      this.score = this.pins.length - now;
      this.say(game);
    }
    if (now === 0) return 'win';
    const b = this.ball;
    if (!this.live && b.gone) this.live = 0.001;
    if (!this.live) return null;
    this.live += dt;
    const slow = Math.hypot(b.v.x, b.v.z) < 0.5;
    if (this.live > 7 || (this.live > 1.6 && slow)) {
      this.live = 0;
      this.thrown++;
      b.reset();
      if (this.thrown >= 3) return 'lose';
      game.toast(`${now}개 남았어! ${3 - this.thrown}번 더 할 수 있어.`);
    }
    return null;
  }
  cheer() {
    return this.thrown === 0 ? '스트라이크! 한 번에 와르르!' : '핀을 모두 쓰러뜨렸어!';
  }
  end() {
    this.still = 1.5;
  }
  _knock(p, vx, vz) {
    if (p.down) return;
    p.down = true;
    p.dir = Math.atan2(vx, vz);
    p.v.set(vx, 0, vz);
    this.kit.sfx('clack');
    this.kit.note(this.pins.length - this.left3 + 3);
    this.kit.puff(this.toWorld(p.p.x, 0.9, p.p.z), [0xffffff, 0xff8fa8], 7, { speed: 4 });
  }
  _physics(dt, game) {
    const b = this.ball;
    const l = this.toLocal(b.pos).clone();
    const pl = this.toLocal(game.player.pos).clone();
    const c = Math.cos(this.ry);
    const s = Math.sin(this.ry);
    const vx = b.v.x * c - b.v.z * s;
    const vz = b.v.x * s + b.v.z * c;
    const sp = Math.hypot(vx, vz);
    for (const p of this.pins) {
      if (!p.down) {
        const dx = p.p.x - l.x;
        const dz = p.p.z - l.z;
        const d = Math.hypot(dx, dz);
        if (d < b.R + 0.27 && l.y < 1.6 && sp > 0.6) {
          const k = Math.max(3, sp * 0.8);
          this._knock(p, vx * 0.55 + (dx / d) * k * 0.6, vz * 0.55 + (dz / d) * k * 0.6);
          b.v.multiplyScalar(0.95);
        } else if (Math.hypot(p.p.x - pl.x, p.p.z - pl.z) < 0.75 && pl.y < 2 && this.state !== 'play')
          this._knock(p, (p.p.x - pl.x) * 5, (p.p.z - pl.z) * 5);
        continue;
      }
      if (p.fall < 1) p.fall = Math.min(1, p.fall + dt * (1.6 + p.fall * 5));
      p.p.addScaledVector(p.v, dt);
      p.p.x = clamp(p.p.x, -this.w / 2 + 0.3, this.w / 2 - 0.3);
      p.p.z = Math.max(-2.6 - this.len + 0.35, p.p.z);
      p.v.multiplyScalar(Math.exp(-dt * 3));
      if (Math.hypot(p.v.x, p.v.z) < 0.8) continue;
      // 쓰러지는 핀이 옆 핀을 건드린다
      const tip = p.fall * 0.9;
      const tx = p.p.x + Math.sin(p.dir) * tip;
      const tz = p.p.z + Math.cos(p.dir) * tip;
      for (const q of this.pins) {
        if (q.down || Math.min(Math.hypot(q.p.x - p.p.x, q.p.z - p.p.z), Math.hypot(q.p.x - tx, q.p.z - tz)) > 0.44) continue;
        this._knock(q, p.v.x * 0.7 + (q.p.x - p.p.x) * 1.5, p.v.z * 0.7 + (q.p.z - p.p.z) * 1.5);
      }
    }
  }
  show(dt) {
    for (const p of this.pins) {
      if (p.k < 1) p.k = Math.min(1, p.k + dt * 2.5);
      const a = ease(p.fall) * 1.5;
      p.part.p.copy(p.p);
      p.part.p.y += Math.sin(p.fall * Math.PI) * 0.35 + (p.fall > 0.9 ? 0.18 : 0) + (1 - p.k) * 2.5;
      p.part.r.set(Math.cos(p.dir) * a, 0, -Math.sin(p.dir) * a);
      p.part.sync();
    }
  }
}
/** 볼링공: 치면 핀 쪽으로 살짝 방향을 도와준다 */
class LaneBall extends Ball {
  get gone() {
    return this.pos.distanceTo(this.home) > 1.6;
  }
  hit(el, game) {
    super.hit(el, game);
    this.v.y = 1;
    this._aim(15);
  }
  _push(p, reach) {
    super._push(p, reach);
    this.v.y = Math.min(this.v.y, 1.2);
    if (Math.hypot(this.v.x, this.v.z) > 3) this._aim(Math.max(9, Math.hypot(this.v.x, this.v.z)));
  }
  _aim(speed) {
    const up = this.lane.pins.filter((p) => !p.down);
    if (!up.length) return;
    const c = up[0].l;
    const goal = this.lane.toWorld(clamp(up.reduce((s, p) => s + p.l.x, 0) / up.length, -1, 1), 0, c.z);
    const gx = goal.x - this.pos.x;
    const gz = goal.z - this.pos.z;
    const g = Math.hypot(gx, gz) || 1;
    const v = Math.hypot(this.v.x, this.v.z) || 1;
    const dot = (this.v.x * gx + this.v.z * gz) / (g * v);
    if (dot < 0.5) return;
    this.v.x = (this.v.x / v) * 0.35 + (gx / g) * 0.65;
    this.v.z = (this.v.z / v) * 0.35 + (gz / g) * 0.65;
    const n = speed / Math.hypot(this.v.x, this.v.z);
    this.v.x *= n;
    this.v.z *= n;
  }
}

/** 코인 소나기: 짧은 시간 동안 코인이 분수처럼 쏟아진다. 많이 주울수록 좋다 */
export class CoinRush extends MiniGame {
  constructor(kit, o) {
    const r = o.r ?? 6.5;
    super(kit, o, {
      icon: 'coins',
      title: '코인 소나기',
      how: '쏟아지는 코인을 잔뜩 주워!',
      time: 14,
      need: 12,
      depth: r + 1.5,
      area: r + 4,
      color: 0xffc93c,
    });
    this.r = r;
    this.o.coins = o.coins ?? 5;
    this.o.again = o.again ?? 1;
    this.o.cool = o.cool ?? 20;
    this.jet = this.part(
      kit.geo('coinjet', () => M.coinJet()),
      'std',
      { z: -this.depth },
    );
    this.jet.p.y = this.mid.y - this.pos.y;
    this.jet.sync();
    this.solid(disc(0.9, 0.5, 0.3), { z: -this.depth, y: this.mid.y - this.pos.y });
    this.w = new Spring(260, 10);
    this.list = Array.from({ length: o.count ?? 30 }, () => {
      const part = this.part(kit.geo('coin'), 'glow');
      part.world = true;
      part.show(false);
      return { part, on: false, p: V(), v: V() };
    });
  }
  begin() {
    this.gap = 0;
    this.sent = 0;
    this.max = this.first ? this.list.length : Math.ceil(this.list.length * 0.6);
    if (!this.first) this.need = Math.min(this.need, Math.floor(this.max * 0.5));
  }
  play(dt, game) {
    this.gap -= dt;
    if (this.gap <= 0 && this.sent < this.max) {
      const c = this.list[this.sent++];
      const a = this.sent * 2.4 + fx(-0.4, 0.4);
      const q = fx(0.3, 0.92) * this.r;
      const T = 1.25;
      c.p.copy(this.mid).setY(this.mid.y + 1.2);
      c.v.set((Math.cos(a) * q) / T, 11.5, (Math.sin(a) * q) / T);
      c.on = true;
      c.t = 0;
      c.part.show(true);
      this.w.v = -2.5;
      if (this.sent % 3 === 1) game.audio.sfx('pop');
      this.gap = 0.24;
    }
    const p = game.player;
    let live = 0;
    for (const c of this.list) {
      if (!c.on) continue;
      live++;
      c.t += dt;
      c.v.y -= 20 * dt;
      c.p.addScaledVector(c.v, dt);
      const y = (this.kit.ground(c.p.x, c.p.z) ?? this.mid.y) + 0.55;
      if (c.p.y < y) {
        c.p.y = y;
        c.v.set(c.v.x * 0.45, Math.abs(c.v.y) > 2 ? -c.v.y * 0.45 : 0, c.v.z * 0.45);
      }
      if (c.t > 0.35 && p.state === 'play' && c.p.distanceTo(p.pos) < 1.75) {
        c.on = false;
        c.part.show(false);
        game.collectCoin(c.p);
        this.score++;
      }
    }
    if (this.sent >= this.max && !live) return this.score >= this.need ? 'win' : 'lose';
    // 시간이 다 될 때까지는 계속 줍게 둔다
    return this.left <= 0 ? (this.score >= this.need ? 'win' : 'lose') : false;
  }
  cheer() {
    return `코인을 ${this.score}개나 주웠어!`;
  }
  end() {
    for (const c of this.list) {
      if (c.on) this.kit.puff(c.p, [0xffe066], 3, { speed: 2 });
      c.on = false;
      c.part.show(false);
    }
  }
  show(dt, t) {
    if (this.w.step(dt)) {
      const x = clamp(this.w.x, -0.3, 0.3);
      this.jet.s.set(1 - x * 0.6, 1 + x, 1 - x * 0.6);
      this.jet.sync();
    }
    for (const c of this.list) {
      if (!c.on) continue;
      c.part.p.copy(c.p);
      c.part.r.y = t * 5 + c.p.x;
      c.part.s.setScalar(1.2);
      c.part.sync();
    }
  }
}
