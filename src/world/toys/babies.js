// 아기 슬라임: 숨어 있다가 만나면 졸졸 따라온다. 집(nest)까지 데려다주면 더 기뻐한다
import * as M from './models.js';
import { Toy, Spring, V, TAU, clamp, fx, back, damp, wrap, disc } from './kit.js';

const COLORS = [0x5fe0b8, 0xff8fc0, 0xffc93c, 0x7cc4ff, 0xb79bf5, 0xff9a6b, 0x9fe06a];
const GAP = 1.15; // 줄지어 갈 때의 간격(m)
const _v = V();

/** 플레이어가 지나온 길. 아기들은 이 길을 간격을 두고 되밟아 벽이나 구멍에 걸리지 않는다 */
class Trail {
  constructor() {
    this.pts = [];
    this.len = 0;
  }
  reset(p) {
    this.pts = [{ p: p.clone(), d: 0 }];
    this.len = 0;
  }
  push(p) {
    const last = this.pts[this.pts.length - 1];
    if (!last) return this.reset(p);
    const d = last.p.distanceTo(p);
    if (d < 0.22) return;
    this.len += d;
    this.pts.push({ p: p.clone(), d: this.len });
    if (this.pts.length > 160) this.pts.shift();
  }
  /** 머리에서 뒤로 back(m) 만큼 떨어진 자리 */
  at(backward, out) {
    const want = this.len - backward;
    const a = this.pts;
    if (want <= a[0].d) return out.copy(a[0].p);
    let i = a.length - 1;
    while (i > 0 && a[i - 1].d > want) i--;
    if (i === 0) return out.copy(a[0].p);
    const q = a[i - 1];
    const k = (want - q.d) / (a[i].d - q.d || 1);
    return out.lerpVectors(q.p, a[i].p, Math.min(1, k));
  }
}

/** 따라오는 아기들의 줄 전체를 이끈다(키트에 하나) */
class Parade extends Toy {
  constructor(kit) {
    super(kit, { x: 0, y: 0, z: 0 });
    this.always = true;
    this.line = [];
    this.trail = new Trail();
    this.puffT = 0;
  }
  sim(dt, game) {
    if (!this.line.length) return;
    const p = game.player;
    const feet = _v.copy(p.pos).setY(p.pos.y - p.radius);
    const float = !!p.mounted || p.state === 'bubble';
    if (this.kit.warped || !this.trail.pts.length) {
      // 순간이동: 아기들도 뿅 사라졌다가 곁에 뿅 나타난다
      this.trail.reset(feet);
      this.line.forEach((b, i) => b.warp(p, i));
      if (this.kit.warped) game.after(0.35, () => game.audio.sfx('baby'));
    }
    if (float !== this.float) {
      this.float = float;
      if (!float) this.trail.reset(feet);
      this.line.forEach((b, i) => {
        b.bub = float;
        this.kit.puff(b.pos, [0xffffff, 0xbfefff], 5, { speed: 2.5, gravity: -2, size: 0.09 });
        if (!float) b.land = 0.5 + i * 0.06;
      });
      game.audio.sfx(float ? 'bubble' : 'pop');
    }
    if (!float) this.trail.push(feet);
    this.line.forEach((b, i) => b.follow(dt, game, i, this));
  }
}
const parade = (kit) => (kit.parade ??= kit.add(new Parade(kit)));

/** 아기 슬라임 하나. 기본 quest 는 'baby' (b.quest({id:'baby', need:5}) 와 짝) */
export class Baby extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 1 });
    const i = kit.babies.length;
    this.n = i;
    this.o = { ...o, quest: o.quest ?? 'baby' };
    this.color = o.color ?? COLORS[i % COLORS.length];
    this.aim = this.pos;
    this.home = this.pos.clone();
    this.k = 1.25 * this.s;
    this.parts3 = [
      this.part(kit.geo(`baby-${this.color}`, () => M.babyBody(this.color))),
      this.part(kit.geo('babyface', M.babyFace)),
      this.part(kit.geo('babyhat-' + (o.hat ?? i % 5), () => M.BABY_HAT[o.hat ?? i % 5]())),
    ];
    this.bubble = this.part(kit.geo('bubble', M.bubble), 'glass');
    this.bubble.show(false);
    for (const p of this.parts) p.world = true;
    this.a = this.ry;
    this.sq = new Spring(170, 8);
    this.state = o.frozen ? 'frozen' : 'hide';
    this.hop = fx(0, 1);
    this.t = 0;
    this.bubK = 0;
    this.grow = 1;
    this.blink = fx(1, 4);
    kit.babies.push(this);
    if (!o.frozen) {
      this.gl = kit.halos.add();
      this.gl.color.set(this.color);
      this.gl.size = 2.4;
      this.gl.a = 0.3;
      this.glows.push(this.gl);
    }
  }
  /** 얼음에서 풀려남 */
  free(game) {
    if (this.state !== 'frozen') return;
    this.state = 'hide';
    this.sq.v = 4;
    this.vy = 6;
    game.after(0.5, () => this.meet(game));
  }
  signal(game) {
    this.meet(game);
  }
  sim(dt, game) {
    if (this.state !== 'hide') return;
    const p = game.player;
    const d = this.pos.distanceTo(p.pos);
    this.t -= dt;
    if (d < 16) this.mark ??= { icon: 'baby', label: '아기 슬라임' }; // 목소리가 들릴 만큼 다가가야 지도에 나온다
    if (d < 16 && this.t <= 0) {
      // 근처에 오면 "삐약" 소리와 음표로 자리를 알려 준다
      this.t = 3.2;
      this.sq.v = 3;
      this.vy = 4.4;
      game.audio.sfx('baby');
      this.kit.puff(_v.copy(this.pos).setY(this.pos.y + 1), [0xffe066, 0xffffff], 5, {
        speed: 2.2,
        gravity: 1,
        glow: 1.5,
        life: 0.9,
      });
      this.tip(game, 'baby', '어디서 아기 목소리가 들려!');
    }
    if (d < 1.9 && (p.state === 'play' || p.mounted)) this.meet(game);
  }
  /** 만났는가(지도·점검 도구가 읽는다) */
  get found() {
    return this.state === 'follow' || this.state === 'nest';
  }
  meet(game) {
    if (this.state !== 'hide') return;
    this.state = 'follow';
    this.mark = null;
    this.always = true;
    this.seen = true;
    if (this.gl) this.gl.size = 0;
    const line = parade(this.kit);
    line.line.push(this);
    if (line.line.length === 1) line.trail.reset(_v.copy(game.player.pos).setY(game.player.pos.y - game.player.radius));
    this.join = 0;
    this.from = this.pos.clone();
    this.sq.v = 5;
    game.audio.sfx('baby');
    game.player.model.emote('love');
    this.kit.party(_v.copy(this.pos).setY(this.pos.y + 0.6));
    this.finish(game, { coins: this.o.coins ?? 5, again: 0, pos: this.pos.clone().setY(this.pos.y + 0.6) });
    const all = this.kit.babies.length;
    const n = this.kit.babies.filter((b) => b.found).length;
    game.toast(n < all ? `아기 슬라임 ${n} / ${all} 만났다!` : '아기 슬라임을 모두 찾았어!');
    if (n === all) this.kit.allBabies?.(game);
  }
  warp(p, i) {
    this.grow = -0.25 - i * 0.09;
    this.kit.puff(_v.copy(this.pos).setY(this.pos.y + 0.3), [0xc9a8ff, 0xffffff], 6, { speed: 2.5, size: 0.1 });
    const a = p.facing + Math.PI + (i % 2 ? 0.5 : -0.5) * Math.ceil(i / 2);
    this.pos.set(p.pos.x + Math.sin(a) * 1.3, p.pos.y - p.radius, p.pos.z + Math.cos(a) * 1.3);
  }
  follow(dt, game, i, line) {
    const p = game.player;
    if (this.grow < 1) this.grow = Math.min(1, this.grow + dt * 2.6);
    if (this.state === 'nest') return;
    const old = _v.copy(this.pos);
    const ox = old.x;
    const oz = old.z;
    if (this.bub) {
      // 놀이기구를 타는 동안: 비눗방울에 싸여 머리 위쪽 뒤에 풍선처럼 매달려 온다
      const row = Math.floor(i / 3);
      const t = game.level.time;
      const a = p.facing + Math.PI + ((i % 3) - 1) * 0.75;
      const r = 1.7 + row * 0.9;
      const k = 1 - Math.exp(-dt * (7 - Math.min(4, i * 0.5)));
      this.pos.x += (p.pos.x + Math.sin(a) * r - this.pos.x) * k;
      this.pos.z += (p.pos.z + Math.cos(a) * r - this.pos.z) * k;
      this.pos.y += (p.pos.y + 0.9 + row * 0.5 + Math.sin(t * 2.2 + i * 1.7) * 0.22 - this.pos.y) * k;
      // 빠른 기구에서도 너무 멀어지지 않게
      if (this.pos.distanceTo(p.pos) > 6) this.pos.sub(p.pos).setLength(6).add(p.pos);
      this.a += wrap(p.facing - this.a) * Math.min(1, dt * 6);
      this.run = 0;
      return;
    }
    const goal = line.trail.at((i + 1) * GAP + 0.35, V());
    if (this.join < 1) {
      this.join = Math.min(1, this.join + dt * 1.8);
      this.pos.lerpVectors(this.from, goal, this.join);
      this.pos.y += Math.sin(this.join * Math.PI) * 1.2;
    } else {
      const k = 1 - Math.exp(-dt * (this.land > 0 ? 5 : 13));
      this.land = Math.max(0, (this.land ?? 0) - dt);
      this.pos.lerp(goal, k);
    }
    const v = Math.hypot(this.pos.x - ox, this.pos.z - oz) / dt;
    this.run = damp(this.run ?? 0, clamp(v / 4), 8, dt);
    const want = v > 0.6 ? Math.atan2(this.pos.x - ox, this.pos.z - oz) : Math.atan2(p.pos.x - this.pos.x, p.pos.z - this.pos.z);
    this.a += wrap(want - this.a) * Math.min(1, dt * 9);
    // 가만히 있으면 가끔 폴짝
    this.t -= dt;
    if (this.t < 0 && v < 0.6) {
      this.t = fx(1.5, 5);
      this.vy = 3.6;
      this.sq.v = 3;
      if (this.kit.speed < 1 && Math.random() < 0.3) game.audio.sfx('baby');
    }
  }
  draw(dt, t, game) {
    this.sq.step(dt);
    this.hop += dt * (this.state === 'follow' ? 2.6 + (this.run ?? 0) * 1.4 : 1.4);
    let y = 0;
    if (this.vy != null) {
      this.jy = (this.jy ?? 0) + this.vy * dt;
      this.vy -= 22 * dt;
      if (this.jy <= 0) {
        this.jy = 0;
        this.vy = null;
        this.sq.v = -3;
      }
      y = this.jy;
    }
    const run = this.bub ? 0 : (this.run ?? 0);
    const h = Math.abs(Math.sin(this.hop * Math.PI));
    y += h * 0.34 * run;
    const x = clamp(this.sq.x, -0.35, 0.4) + (h - 0.45) * 0.26 * run + Math.sin(t * 3 + this.n) * 0.025;
    const g = this.grow >= 1 ? 1 : Math.max(0.01, back(clamp(this.grow)));
    const s = this.k * g;
    this.blink -= dt;
    if (this.blink < -0.13) this.blink = fx(1.6, 4.5);
    const sx = s * (1 - x * 0.45);
    const sy = s * (1 + x);
    const look =
      this.state === 'hide' && game.player.pos.distanceTo(this.pos) < 9
        ? Math.atan2(game.player.pos.x - this.pos.x, game.player.pos.z - this.pos.z)
        : null;
    if (look != null) this.a += wrap(look - this.a) * Math.min(1, dt * 5);
    this.parts3.forEach((p, i) => {
      p.p.set(this.pos.x, this.pos.y + y + (i === 2 ? 0.52 * sy : 0), this.pos.z);
      p.r.y = this.a;
      p.s.set(sx, i === 2 ? s : sy, sx);
      if (i === 1 && this.blink < 0) {
        p.s.y = sy * 0.12;
        p.p.y += 0.25 * sy;
      }
      p.sync();
    });
    this.bubK = damp(this.bubK, this.bub ? 1 : 0, 9, dt);
    const on = this.bubK > 0.03;
    if (on !== this.bubble.on) this.bubble.show(on);
    if (on) {
      this.bubble.p.set(this.pos.x, this.pos.y + 0.32 * s, this.pos.z);
      this.bubble.s.setScalar(0.72 * s * Math.max(0.1, back(this.bubK)));
      this.bubble.sync();
    }
    if (this.gl && this.gl.size) {
      this.gl.pos.copy(this.pos).setY(this.pos.y + 0.4);
      this.gl.a = 0.26 + Math.sin(t * 3 + this.n) * 0.1;
    }
  }
}

/** 아기들의 집. 줄지어 온 아기들이 하나씩 폴짝 뛰어들어 잔치를 벌인다 */
export class Nest extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 3, aimY: 1 });
    this.part(o.geo ?? kit.geo(`nest-${o.color}`, () => M.nest(o.color)));
    this.solid(disc(1.95, 0.32));
    this.in = [];
    this.t = 0;
    this.mark ??= { icon: 'baby', label: '아기 슬라임 집' };
    this.halo(0xffd9a0, 6, 0.22, { y: 0.8 });
  }
  sim(dt, game) {
    const line = this.kit.parade?.line ?? [];
    this.t -= dt;
    const d = this.flat(game.player.pos);
    if (line.length && d < 4.2 && !game.player.mounted && this.t <= 0) {
      this.t = 0.42;
      this.welcome(line.shift(), game);
    } else if (d < 6 && !this.in.length && !line.length) this.tip(game, 'nest', '아기들의 집이야. 찾아서 데려와 줘!');
    for (const b of this.in) {
      // 집 안에서 신나게 뛴다
      b.enter = Math.min(1, b.enter + dt * 2);
      b.pos.lerpVectors(b.from, b.seat, b.enter);
      if (b.enter < 1) b.pos.y += Math.sin(b.enter * Math.PI) * 1.6;
      else if ((b.t -= dt) < 0) {
        b.t = fx(0.6, 2.4);
        b.vy = fx(3, 5);
        b.sq.v = 3;
      }
      b.a +=
        wrap((d < 14 ? Math.atan2(game.player.pos.x - b.pos.x, game.player.pos.z - b.pos.z) : b.yaw) - b.a) * Math.min(1, dt * 5);
    }
  }
  welcome(b, game) {
    const i = this.in.length;
    const a = i * 1.257 + 0.3;
    b.state = 'nest';
    b.always = false;
    b.run = 0;
    b.enter = 0;
    b.from = b.pos.clone();
    b.seat = this.toWorld(Math.cos(a) * 0.95, 0.3, Math.sin(a) * 0.95);
    b.yaw = fx(0, TAU);
    b.t = 1;
    b.sq.v = 4;
    this.in.push(b);
    game.audio.sfx('baby');
    this.kit.note(i * 2 + 2);
    this.kit.puff(b.seat, [0xff9fd0, 0xffe066, 0xffffff], 18, { speed: 5, up: 0.7 });
    this.kit.coins(b.seat.clone().setY(b.seat.y + 0.6), this.o.each ?? 3);
    const need = this.o.need ?? this.kit.babies.length;
    if (this.in.length < need) return;
    if (!this.first) return;
    game.after(0.9, () => {
      game.audio.sfx('win');
      this.kit.party(this.aim, 3);
      game.player.model.emote('star');
      this.finish(game, { coins: this.o.coins ?? 20 });
      game.toast('아기들이 모두 집에 왔어! 고마워!');
    });
  }
}
