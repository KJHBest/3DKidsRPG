// 미니게임 1: 고리 경주, 과녁, 두더지, 받기
import * as M from './models.js';
import { MiniGame } from './game.js';
import { Spring, V, TAU, clamp, fx, back, damp, disc, RAINBOW } from './kit.js';

const _v = V();

/** 고리 경주. rings: [[x,z] | [x,y,z], ...] 차례로 통과. 탈것을 타고 해도 된다 */
export class RingRace extends MiniGame {
  constructor(kit, o) {
    const pts = o.rings.map((r) => (r.length === 3 ? V(...r) : V(r[0], (kit.ground(r[0], r[1]) ?? o.y) + 1.8, r[1])));
    let len = pts[0].distanceTo(V(o.x, o.y, o.z));
    for (let i = 1; i < pts.length; i++) len += pts[i].distanceTo(pts[i - 1]);
    super(kit, o, {
      icon: 'ring',
      title: '고리 경주',
      how: '노란 고리를 차례로 통과해!',
      time: Math.round(len / 5.2 + 8),
      need: pts.length,
      color: 0x5fd0ff,
    });
    this.R = o.r ?? 2.2;
    this.size = Math.max(...pts.map((p) => p.distanceTo(this.pos))) + 4;
    const geo = kit.geo('racering-' + this.R, () => M.raceRing(this.R));
    this.rings = pts.map((p, i) => {
      const next = pts[i + 1] ?? p;
      const prev = pts[i - 1] ?? this.pos;
      const part = this.part(geo);
      part.world = true;
      part.p.copy(p);
      part.r.y = Math.atan2(next.x - prev.x, next.z - prev.z);
      return { p, part, k: 1 };
    });
    this.arrow = this.part(
      kit.geo('arrow', () => M.arrow()),
      'glow',
    );
    this.arrow.world = true;
    this.arrow.show(false);
    this.best = null;
    this.dust = 0;
    this.show(0.016, 0);
  }
  begin() {
    this.i = 0;
    this.used = 0;
  }
  /** 다음 고리와 방금 지난 고리(또는 출발점) 모두에서 멀어지면 */
  isOut(p) {
    const i = this.i ?? 0;
    const a = this.rings[i]?.p ?? this.pos;
    const b = this.rings[i - 1]?.p ?? this.pos;
    return Math.min(p.distanceTo(a), p.distanceTo(b)) > 26 + a.distanceTo(b) * 0.5;
  }
  play(dt, game) {
    this.used += dt;
    const p = game.player.pos;
    const r = this.rings[this.i];
    if (p.distanceTo(r.p) < this.R + 0.7) {
      r.k = 0;
      this.i++;
      this.kit.note(this.i);
      game.audio.sfx('whoosh');
      this.kit.puff(r.p, [0xffe066, 0xffffff, 0x9fe8ff], 26, { speed: 7, radius: this.R * 0.7, gravity: -3, glow: 1.7 });
      this.kit.coins(r.p, 1);
      this.point(game);
      return this.i >= this.rings.length ? 'win' : null;
    }
    // 다음 고리 쪽으로 반짝이 길잡이
    this.dust -= dt;
    if (this.dust <= 0) {
      this.dust = 0.09;
      const d = p.distanceTo(r.p);
      const k = ((this.used * 1.6) % 1) * Math.min(1, 9 / d);
      _v.lerpVectors(p, r.p, k);
      this.kit.puff(_v, [0xffe066], 1, { speed: 0.2, gravity: 0, size: 0.13, life: 0.7, glow: 2 });
    }
    return null;
  }
  cheer() {
    const t = Math.round(this.used * 10) / 10;
    const rec = this.best == null || t < this.best;
    const old = this.best;
    this.best = rec ? t : this.best;
    return rec && old != null ? `새 기록! ${t}초!` : `${t}초 만에 완주! 최고야!`;
  }
  end() {
    for (const r of this.rings) r.k = 0.01;
  }
  show(dt, t) {
    const on = this.state === 'play' || this.state === 'count';
    const cur = this.state === 'play' ? this.i : on ? 0 : -1;
    this.rings.forEach((r, i) => {
      const gone = on && i < cur;
      r.k = damp(r.k, gone ? 0 : 1, 6, dt);
      const next = i === cur;
      const s = Math.max(0.01, r.k) * (next ? 1 + Math.sin(t * 6) * 0.05 : on ? 0.86 : 0.8);
      r.part.s.setScalar(s);
      r.part.tint(next ? 0xffd84a : i === cur + 1 && on ? 0x7ae0ff : 0xcfc4f2, next ? 1.5 : 1).sync();
    });
    const a = this.rings[cur];
    if (!!a !== this.arrow.on) this.arrow.show(!!a);
    if (!a) return;
    this.arrow.p.copy(a.p).setY(a.p.y + this.R + 1.3 + Math.abs(Math.sin(t * 4)) * 0.4);
    this.arrow.r.y = t * 2.4;
    this.arrow.sync();
  }
}

/** 과녁 맞히기: 속성탄, 박치기, 몸통 모두 된다. list 를 주면 그 자리에, 없으면 반원으로 */
export class Targets extends MiniGame {
  constructor(kit, o) {
    super(kit, o, {
      icon: 'target',
      title: '과녁 맞히기',
      how: '일어선 과녁을 콩! 맞혀 봐!',
      time: 32,
      need: 10,
      depth: 7,
      area: 13,
      color: 0xff7a8a,
    });
    const n = o.n ?? 6;
    const spots =
      o.list?.map((p) => V(p[0], p.length === 3 ? p[1] : (kit.ground(p[0], p[1]) ?? o.y) + 1.6, p[p.length - 1])) ??
      Array.from({ length: n }, (_, i) => {
        const a = Math.PI * (0.08 + (0.84 * i) / (n - 1));
        const w = this.toWorld(Math.cos(a) * 6, 0, -this.depth + 2 - Math.sin(a) * 4.6);
        return w.setY((kit.ground(w.x, w.z) ?? this.mid.y) + 1.35 + (i % 2) * 0.55);
      });
    this.spots = spots.map((p, i) => {
      const y = kit.ground(p.x, p.z) ?? this.pos.y;
      const h = Math.max(0.4, p.y - y);
      const yaw = Math.atan2(this.pos.x - p.x, this.pos.z - p.z);
      const post = o.post === false || p.y - y > 7 ? null : this.part(kit.geo('tpost-' + h.toFixed(1), () => M.targetPost(h)));
      if (post) {
        post.world = true;
        post.p.set(p.x, p.y - h, p.z);
        post.sync();
      }
      const part = this.part(kit.geo('target', () => M.target()));
      part.world = true;
      part.r.y = yaw;
      const s = {
        p,
        yaw,
        part,
        i,
        up: 1,
        k: 1,
        spin: 0,
        aim: p.clone(),
        reacts: ['bump', 'fire', 'water', 'ice'],
        active: true,
        reach: 1.35,
        hit: (el, game) => this.strike(s, game),
      };
      this.level.reactors.push(s);
      return s;
    });
    this.size = Math.max(this.size, ...spots.map((p) => p.distanceTo(this.pos) + 3));
    this.show(0.5, 0);
  }
  begin() {
    for (const s of this.spots) s.up = 0;
    for (let i = 0; i < Math.min(3, this.spots.length); i++) this._raise();
  }
  _raise(not) {
    const off = this.spots.filter((s) => !s.up && s !== not);
    const s = off[Math.floor(fx(0, off.length))];
    if (s) s.up = 1;
  }
  strike(s, game) {
    if (!s.up || s.cool > 0) return;
    s.spin = 20;
    s.cool = 0.4;
    game.audio.sfx('goal');
    this.kit.puff(s.aim, [0xff5f7e, 0xffffff, 0xffe066], 18, { speed: 6 });
    if (this.state !== 'play') return;
    s.up = 0;
    this.kit.note(this.score % 15);
    this.kit.coins(s.aim, 1);
    this._raise(s);
    this.point(game);
  }
  play(dt, game) {
    return this._near(game);
  }
  idle(dt, game) {
    this._near(game);
  }
  _near(game) {
    const p = game.player;
    for (const s of this.spots) if (s.up && p.state === 'play' && s.aim.distanceTo(p.pos) < 1.3) this.strike(s, game);
  }
  end() {
    for (const s of this.spots) s.up = 1;
  }
  show(dt, t) {
    for (const s of this.spots) {
      s.cool = Math.max(0, (s.cool ?? 0) - dt);
      s.k = damp(s.k, s.up, 10, dt);
      s.spin *= Math.exp(-dt * 3);
      s.active = s.up > 0;
      if (this.o.move) {
        const m = Math.sin(t * 1.3 + s.i * 1.9) * this.o.move;
        s.aim.set(s.p.x + Math.cos(s.yaw) * m, s.p.y, s.p.z - Math.sin(s.yaw) * m);
      }
      s.part.p.copy(s.aim);
      s.part.r.y = s.yaw + (s.spin > 0.3 ? (s.part.r.y - s.yaw + s.spin * dt) % TAU : 0);
      s.part.r.x = (1 - s.k) * -1.5;
      s.part.s.setScalar(0.35 + 0.65 * back(clamp(s.k)));
      s.part.tint(0xffffff, s.up ? 1.08 : 0.6).sync();
    }
  }
}

/** 두더지 콩: 박치기, 밟기, 달려가 부딪히기 모두 된다. 금 두더지는 두 배 */
export class Whack extends MiniGame {
  constructor(kit, o) {
    super(kit, o, {
      icon: 'whack',
      title: '두더지 콩콩',
      how: '두더지가 나오면 콩! 박치기해!',
      time: 32,
      need: 12,
      depth: 6.2,
      area: 10,
      color: 0x9fe06a,
    });
    const n = o.n ?? 7;
    const c = o.moleColor ?? 0xb07ce0;
    this.moles = Array.from({ length: n }, (_, i) => {
      const a = (i / (n - 1)) * TAU + 0.5;
      const q = i === n - 1 ? 0 : 3;
      const w = this.toWorld(Math.cos(a) * q, 0, -this.depth + Math.sin(a) * q);
      w.y = o.fieldY ?? kit.ground(w.x, w.z) ?? this.pos.y;
      const l = this.toLocal(w).clone();
      this.part(
        kit.geo(`mound-${o.dirt}`, () => M.mound(o.dirt)),
        'std',
        l,
      );
      const body = this.part(o.geo ?? kit.geo('mole-' + c, () => M.mole(c)));
      const hat = this.part(kit.geo('helmet', () => M.helmet()));
      const s = {
        w,
        l,
        body,
        hat,
        i,
        up: 0,
        k: 0,
        t: fx(0, 2),
        sq: new Spring(260, 10),
        aim: V(w.x, w.y + 0.7, w.z),
        reacts: ['bump', 'fire', 'water', 'ice'],
        active: false,
        reach: 1.1,
        hit: (el, game) => this.bonk(s, game),
      };
      this.level.reactors.push(s);
      this.solid(disc(0.98, 0.18, 0.4, 12), l);
      return s;
    });
    this.show(0.5, 0);
  }
  begin() {
    this.gap = 0;
  }
  play(dt, game) {
    this.gap -= dt;
    const up = this.moles.filter((m) => m.up).length;
    if (this.gap <= 0 && up < 3) {
      const off = this.moles.filter((m) => !m.up && m.k < 0.1);
      const m = off[Math.floor(fx(0, off.length))];
      if (m) this._pop(m, game, fx(1.5, 2.2));
      this.gap = 0.75 - Math.min(0.3, this.score * 0.02);
    }
    this._bodies(dt, game);
  }
  idle(dt, game) {
    this.gap = (this.gap ?? 2) - dt;
    if (this.gap <= 0) {
      this.gap = fx(1.5, 4);
      const m = this.moles[Math.floor(fx(0, this.moles.length))];
      if (!m.up) this._pop(m, game, 1.6, true);
    }
    this._bodies(dt, game);
  }
  _pop(m, game, time, quiet) {
    m.up = 1;
    m.t = time;
    m.gold = !quiet && Math.random() < 0.18;
    m.active = true;
    if (!quiet) game.audio.sfx('pop');
    this.kit.puff(_v.copy(m.w).setY(m.w.y + 0.3), [0xa9764f, 0xd9b08a], quiet ? 3 : 7, { speed: 3 });
  }
  _bodies(dt, game) {
    const p = game.player;
    for (const m of this.moles) {
      if (!m.up) continue;
      m.t -= dt;
      if (m.t <= 0) {
        m.up = 0;
        m.active = false;
        continue;
      }
      const d = Math.hypot(p.pos.x - m.w.x, p.pos.z - m.w.z);
      const dy = p.pos.y - m.w.y;
      if (p.state !== 'play' || d > 1.15 || dy > 2.2 || dy < -0.5) continue;
      if (p.vel.y < -1.5 && dy > 1) {
        p.launch(10);
        this.bonk(m, game);
      } else if (this.kit.speed > 3.2) this.bonk(m, game);
    }
  }
  bonk(m, game) {
    if (!m.up) return;
    m.up = 0;
    m.active = false;
    m.sq.v = -9;
    game.audio.sfx('stomp');
    this.kit.puff(m.aim, [0xffe066, 0xffffff, 0xff9fd0], 16, { speed: 6 });
    if (this.state !== 'play') return;
    this.kit.note(this.score % 15);
    if (m.gold) this.kit.coins(m.aim, 2);
    this.point(game, m.gold ? 2 : 1);
  }
  end() {
    for (const m of this.moles) m.up = m.active = 0;
  }
  show(dt, t, game) {
    for (const m of this.moles) {
      m.k = damp(m.k, m.up, m.up ? 14 : 10, dt);
      m.sq.step(dt);
      const on = m.k > 0.03;
      if (on !== m.body.on) {
        m.body.show(on);
        m.hat.show(on);
      }
      if (!on) continue;
      const x = clamp(m.sq.x, -0.45, 0.4) + Math.sin(t * 7 + m.i) * 0.03;
      const look = game ? Math.atan2(game.player.pos.x - m.w.x, game.player.pos.z - m.w.z) - this.ry : 0;
      for (const p of [m.body, m.hat]) {
        p.p.set(m.l.x, m.l.y - 1.15 + back(clamp(m.k)) * 1.2, m.l.z);
        p.r.y = look;
        p.r.z = Math.sin(t * 5 + m.i * 2) * 0.08;
        p.s.set(1 - x * 0.5, 1 + x, 1 - x * 0.5);
      }
      m.body.tint(m.gold ? 0xffe27a : 0xffffff, m.gold ? 1.5 : 1).sync();
      m.hat.sync();
    }
  }
}

/** 하늘에서 떨어지는 것 받기. items: ['star','apple','orange','acorn','candy','snow','gem','coconut'] */
export class CatchFalling extends MiniGame {
  constructor(kit, o) {
    const r = o.r ?? 7;
    super(kit, o, {
      icon: 'catch',
      title: '떨어지는 과일 받기',
      how: '동그라미로 달려가 받아 봐!',
      time: 32,
      need: 14,
      depth: r + 2,
      area: r + 3,
      color: 0xffa94d,
    });
    this.r = r;
    const items = o.items ?? ['apple', 'orange', 'star'];
    this.list = Array.from({ length: 9 }, (_, i) => {
      const kind = items[i % items.length];
      const part = this.part(
        o.geos?.[i % o.geos.length] ?? kit.geo('fall-' + kind, () => M.FALL[kind]()),
        kind === 'star' ? 'glow' : 'std',
      );
      const ring = this.part(
        kit.geo('fallring', () => M.fallRing()),
        'glow',
      );
      for (const p of [part, ring]) {
        p.world = true;
        p.show(false);
      }
      return { part, ring, on: false, p: V(), v: 0, kind, spin: fx(1, 4) };
    });
    // 마당 테두리: 색색 깃발
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      const w = this.toWorld(Math.cos(a) * r, 0, -this.depth + Math.sin(a) * r);
      const f = this.part(kit.geo('flag-' + (i % 4), () => M.miniFlag(RAINBOW[(i % 4) * 2])));
      f.world = true;
      f.p.copy(w).setY(kit.ground(w.x, w.z) ?? this.pos.y);
      f.r.y = -a;
      f.sync();
    }
  }
  begin() {
    this.gap = 0;
  }
  play(dt, game) {
    this.gap -= dt;
    if (this.gap <= 0) {
      const s = this.list.filter((q) => !q.on);
      if (s.length) this._drop(s[Math.floor(fx(0, s.length))], game);
      this.gap = 0.72;
    }
    const p = game.player;
    for (const s of this.list) {
      if (!s.on) continue;
      s.age += dt;
      if (!s.down) {
        s.v = Math.min(8.5, s.v + 7 * dt);
        s.p.y -= s.v * dt;
        if (s.p.y < s.y0 + 0.45) {
          s.p.y = s.y0 + 0.45;
          s.down = 0.001;
          game.audio.sfx('land', { v: 0.3 });
          this.kit.puff(s.p, [0xffffff], 5, { speed: 2.5 });
        }
      } else {
        s.down += dt;
        s.p.y = s.y0 + 0.45 + Math.max(0, Math.sin(Math.min(1, s.down * 2.2) * Math.PI)) * 0.7;
        if (s.down > 2.2) this._hide(s);
      }
      if (s.on && p.state === 'play' && Math.hypot(p.pos.x - s.p.x, p.pos.z - s.p.z) < 1.4 && Math.abs(s.p.y - p.pos.y) < 1.7) {
        this._hide(s);
        this.kit.note(this.score % 15);
        game.audio.sfx('pop');
        this.kit.puff(s.p, [0xffe066, 0xffffff, 0xff9fd0], 14, { speed: 5 });
        p.model.emote('happy');
        this.point(game, s.kind === 'star' ? 2 : 1);
      }
    }
  }
  _drop(s, game) {
    const p = game.player.pos;
    // 절반은 플레이어가 닿을 만한 곳에
    let x;
    let z;
    const a = fx(0, TAU);
    if (Math.random() < 0.6) {
      x = p.x + Math.cos(a) * fx(1, 5);
      z = p.z + Math.sin(a) * fx(1, 5);
    } else {
      const q = Math.sqrt(Math.random()) * this.r;
      x = this.mid.x + Math.cos(a) * q;
      z = this.mid.z + Math.sin(a) * q;
    }
    const dx = x - this.mid.x;
    const dz = z - this.mid.z;
    const d = Math.hypot(dx, dz);
    if (d > this.r - 0.6) {
      x = this.mid.x + (dx / d) * (this.r - 0.6);
      z = this.mid.z + (dz / d) * (this.r - 0.6);
    }
    s.y0 = this.o.fieldY ?? this.kit.ground(x, z) ?? this.mid.y;
    s.p.set(x, s.y0 + 12, z);
    s.v = 3.5;
    s.age = 0;
    s.down = 0;
    s.on = true;
    s.part.show(true);
    s.ring.show(true);
  }
  _hide(s) {
    s.on = false;
    s.part.show(false);
    s.ring.show(false);
  }
  end() {
    for (const s of this.list) this._hide(s);
  }
  show(dt, t) {
    for (const s of this.list) {
      if (!s.on) continue;
      const fade = s.down > 1.6 ? clamp((2.2 - s.down) / 0.6) : 1;
      s.part.p.copy(s.p);
      s.part.r.set(s.down ? 0 : t * s.spin * 0.5, t * s.spin, 0);
      s.part.s.setScalar(Math.max(0.01, 1.15 * fade * Math.min(1, s.age * 5)));
      s.part.sync();
      const h = clamp((s.p.y - s.y0) / 12);
      s.ring.p.set(s.p.x, s.y0 + 0.12, s.p.z);
      s.ring.s.setScalar(s.down ? Math.max(0.01, fade * 0.8) : 0.75 + h * 1.1);
      s.ring.tint(s.kind === 'star' ? 0xffe066 : 0xffffff).sync();
    }
  }
}
