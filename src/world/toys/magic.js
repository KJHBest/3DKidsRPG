// 신기한 소품: 타고 오르는 비눗방울, 순간이동 구멍, 춤 바닥, 사진 찍는 곳
import * as THREE from 'three';
import * as M from './models.js';
import { Toy, Spring, V, TAU, clamp, fx, back, damp, disc, RAINBOW, slab } from './kit.js';

const _v = V();

/** 비눗방울 기계: 큰 방울에 쏙 들어가면 둥실둥실 떠오른다. 방향키로 살살 움직일 수 있다 */
export class BubbleMaker extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 3, aimY: 0.8 });
    this.h = o.h ?? 9;
    this.wake = 45 + this.h;
    this.body = this.part(kit.geo(`bubmac-${o.color}`, () => M.bubbleMachine(o.color)));
    this.solid(new THREE.CylinderGeometry(0.6, 0.85, 1.35, 10).translate(0, 0.67, 0));
    this.reacts = ['bump', 'fire', 'water', 'ice'];
    this.active = true;
    this.reach = 1.4 * this.s;
    const ball = kit.geo('bubble', M.bubble);
    this.list = Array.from({ length: o.n ?? 4 }, (_, i) => {
      const part = this.part(ball, 'glass');
      part.world = true;
      part.show(false);
      return { part, t: -i * 2.4, r: 1, p: V(), a: 0, on: false, rider: null };
    });
    this.w = new Spring(220, 10);
    this.out = V(Math.sin(this.ry), 0, Math.cos(this.ry));
    this.cam = { dist: 13, pitch: 0.36 };
    this.rideT = 0;
    this.label = o.label ?? '비눗방울';
    this.i = 0;
  }
  hit(el, game) {
    const b = this.list.find((q) => !q.on);
    if (b) this.blow(b);
  }
  signal(game) {
    this.hit(null, game);
  }
  blow(b) {
    b.on = true;
    b.t = 0;
    b.r = 0.2;
    b.a = fx(0, TAU);
    // 첫 자리는 기계 앞: 아이가 걸어서 닿을 수 있게 낮게 떠 있는다
    const side = ((this.i++ % 3) - 1) * 0.9;
    b.to = this.toWorld(side * 1.5, 1.15, 2.6 + Math.abs(side) * -0.5);
    b.p.copy(this.toWorld(0, 1.6, 0));
    b.part.show(true);
    this.w.v = 3;
    this.kit.sfx('bubble');
  }
  pop(b, game) {
    b.on = false;
    b.t = -fx(1, 2);
    b.part.show(false);
    game.audio.sfx('pop');
    this.kit.puff(b.p, [0xffffff, 0xbfefff, 0xffc4e6], 22, { speed: 5, radius: b.r * 0.8, gravity: -3, size: 0.12 });
  }
  sim(dt, game) {
    const p = game.player;
    const near = this.flat(p.pos) < 9;
    this.rideT -= dt;
    for (const [i, b] of this.list.entries()) {
      b.t += dt;
      // 아이가 곁에 있으면 앞의 두 방울은 떠나지 않고 기다려 준다
      if (near && i < 2) b.t = Math.min(b.t, 6);
      if (!b.on) {
        if (b.t > 0 && this.flat(p.pos) < 26) this.blow(b);
        continue;
      }
      if (b.rider) continue;
      b.r = damp(b.r, 1.05, 2.4, dt);
      const k = 1 - Math.exp(-dt * 1.6);
      if (b.t < 7) b.p.lerp(_v.set(b.to.x, b.to.y + Math.sin(b.t * 1.7) * 0.18, b.to.z), k);
      else b.p.y += dt * 1.2;
      if (b.t > 11) {
        this.pop(b, game);
        continue;
      }
      if (b.t > 0.7 && this.rideT <= 0 && p.state === 'play' && !p.mounted && b.p.distanceTo(p.pos) < b.r + 0.6)
        this.ride(b, game);
    }
  }
  ride(b, game) {
    const p = game.player;
    if (!p.mount(this)) return;
    b.rider = p;
    this.cur = b;
    this.t = 0;
    this.y1 = this.pos.y + this.h;
    b.v = V();
    this.from = p.pos.clone();
    game.audio.sfx('ride_start');
    p.model.emote('happy');
    this.kit.tip(game, 'bubble', '둥실둥실! 점프하면 톡 터져.');
  }
  seat(dt, inp, p) {
    const b = this.cur;
    this.t += dt;
    b.r = damp(b.r, 1.25, 4, dt);
    b.v.x = damp(b.v.x, inp.x * 4.2, 1.6, dt);
    b.v.z = damp(b.v.z, inp.z * 4.2, 1.6, dt);
    b.v.y = damp(b.v.y, Math.min(3.4, 1 + this.t * 1.4), 2, dt);
    b.p.addScaledVector(b.v, dt);
    // 벽이나 천장에 닿으면 미끄러지듯 비켜 간다
    this.level.physics.collideSphere(b.p, 0.9);
    const k = Math.min(1, this.t * 5);
    p.pos.lerpVectors(this.from, _v.copy(b.p).setY(b.p.y - 0.25 + Math.sin(this.t * 3) * 0.08), k);
    if (Math.hypot(inp.x, inp.z) > 0.2) p.facing = Math.atan2(inp.x, inp.z);
    if (b.p.y > this.y1 || this.t > 14) p.unmount(V(b.v.x, 9, b.v.z));
  }
  exitVel() {
    return V(this.cur.v.x, 9, this.cur.v.z);
  }
  onExit(p) {
    this.rideT = 2.2; // 떨어지다가 아래 방울에 또 타 버리지 않게
    const b = this.cur;
    b.rider = null;
    this.pop(b, p.game);
    if (this.t > 1.2) this.finish(p.game, { coins: this.o.coins ?? 4, pos: b.p });
  }
  draw(dt, t) {
    if (this.w.step(dt)) {
      this.body.s.set(1 - this.w.x, 1 + this.w.x, 1 - this.w.x);
      this.body.sync();
    }
    for (const b of this.list) {
      if (!b.on) continue;
      const w = Math.sin(t * 4 + b.a) * 0.04;
      b.part.p.copy(b.p);
      b.part.s.set(b.r * (1 + w), b.r * (1 - w), b.r * (1 + w));
      b.part.r.y = t * 0.5 + b.a;
      b.part.sync();
    }
  }
}

/** 짝지은 순간이동 구멍의 한쪽 */
class Hole extends Toy {
  constructor(kit, o, at) {
    const look = o.look ?? 'hole';
    super(kit, { ...o, ...at, id: undefined, mark: o.mark }, { size: 2, aimY: 0.5 });
    this.look = look;
    this.top = { hole: 0.1, pipe: 0.9, pot: 1.08, mushroom: 0.85 }[look];
    this.rim = this.part(o.geo ?? kit.geo(`warp-${look}-${o.color}`, () => M.WARP[look](o.color)));
    this.sw = this.part(
      kit.geo(`swirl-${o.glow ?? 0xa98bff}`, () => M.swirl(o.glow ?? 0xa98bff)),
      'glow',
      { y: this.top * 0.72 },
    );
    if (look !== 'hole') this.solid(warpTube(this.top));
    this.w = new Spring(260, 9);
    this.open = !o.locked;
    this.busy = 0;
    this.ready = true;
  }
  get inside() {
    return this.look === 'hole' ? 0.95 : 0.9;
  }
  sim(dt, game) {
    const p = game.player;
    const d = this.flat(p.pos);
    const dy = p.pos.y - p.radius - this.pos.y;
    if (this.toss > 0) {
      // 튀어나온 뒤 구멍 앞 바닥에 내려설 때까지 앞으로 밀어 준다(다시 빠지지 않게)
      this.toss -= dt;
      if (p.onGround || p.mounted || d > 2.7 * this.s) this.toss = 0;
      else {
        p.vel.x = Math.sin(this.ry) * 4.6;
        p.vel.z = Math.cos(this.ry) * 4.6;
      }
    }
    if (this.busy > 0) {
      this._suck(dt, game);
      return;
    }
    if (!this.ready) {
      if (d > 2.1 * this.s || dy > this.top + 4) this.ready = true;
      return;
    }
    if (p.state !== 'play' || p.mounted || this.pair.busy > 0) return;
    if (d < this.inside * this.s && dy > -0.5 && dy < (this.top + 0.35) * this.s) {
      if (!this.open) {
        this.tip(game, 'warp0', this.pair.o.lockHint ?? '아직 잠겨 있어. 나중에 다시 오자!');
        return;
      }
      if (this.oneWay) return;
      p.dismount();
      this.busy = 0.001;
      this.from = p.pos.clone();
      game.audio.sfx('warp');
      this.w.v = -4;
    } else if (d < 3 && this.open && !this.oneWay) this.tip(game, 'warp', '어디로 갈까? 쏙 들어가 봐!');
  }
  /** 0.45초 동안 빙글 돌며 빨려 들어가고, 짝에서 톡 튀어나온다 */
  _suck(dt, game) {
    const p = game.player;
    this.busy += dt;
    const k = Math.min(1, this.busy / 0.45);
    if (p.state !== 'play') {
      this._end(p);
      return;
    }
    p.pos.lerpVectors(this.from, _v.copy(this.pos).setY(this.pos.y + p.radius + this.top * 0.4), k);
    p.vel.set(0, 0, 0);
    p.ride.set(0, 0, 0);
    p.onGround = false;
    p.facing += dt * 22;
    p.model.group.scale.setScalar(1 - 0.85 * k * k);
    if (k < 1) return;
    this._end(p);
    const q = this.pair;
    q.ready = false;
    q.toss = 1.2;
    const f = V(Math.sin(q.ry), 0, Math.cos(q.ry));
    p.pos.copy(q.pos).setY(q.pos.y + (q.top + 0.4) * q.s + p.radius);
    p.facing = q.ry;
    p.launch(12);
    p.vel.x = f.x * 5;
    p.vel.z = f.z * 5;
    p.invul = Math.max(p.invul, 0.02);
    p.safe = [q.toWorld(0, 0, 2.6).setY((this.kit.ground(q.pos.x + f.x * 2.6, q.pos.z + f.z * 2.6) ?? q.pos.y) + p.radius + 0.1)];
    q.w.v = 5;
    game.camera.yaw = q.ry + Math.PI;
    game.camera.snap(p, this.level.physics);
    game.renderer.flash(0xd8c8ff, 0.45);
    game.audio.sfx('pop');
    this.kit.puff(p.pos, [0xffffff, 0xc9a8ff, 0x9fe8ff], 34, { speed: 7, glow: 1.7 });
    (this.main ?? this).finish(game, { coins: this.o.coins ?? 3, again: 0, pos: p.pos.clone() });
  }
  _end(p) {
    this.busy = 0;
    p.model.group.scale.setScalar(1);
  }
  draw(dt, t) {
    this.sw.r.y = -t * (this.open ? 2.4 : 0.2);
    const pulse = 1 + Math.sin(t * 3) * 0.03;
    this.sw.s.setScalar((this.look === 'hole' ? 1.08 : 0.94) * pulse);
    this.sw.tint(this.open ? 0xffffff : 0x6a6488).sync();
    if (this.w.step(dt)) {
      const x = clamp(this.w.x, -0.3, 0.3);
      this.rim.s.set(1 - x * 0.5, 1 + x, 1 - x * 0.5);
      this.rim.sync();
    }
    if (this.open && Math.random() < dt * 7) {
      const a = fx(0, TAU);
      this.kit.puff(
        _v.set(this.pos.x + Math.cos(a) * 0.7, this.pos.y + this.top + 0.1, this.pos.z + Math.sin(a) * 0.7),
        [0xc9a8ff, 0x9fe8ff, 0xffffff],
        1,
        { speed: 0.6, gravity: 2.5, size: 0.1, glow: 1.8, life: 1.1 },
      );
    }
  }
}
/** 관 모양 통(가운데가 뚫려 안으로 떨어질 수 있다) */
function warpTube(h) {
  const g = new THREE.CylinderGeometry(1.2, 1.3, h, 14, 1, true).translate(0, h / 2, 0).toNonIndexed();
  const lip = new THREE.RingGeometry(0.98, 1.2, 14)
    .rotateX(-Math.PI / 2)
    .translate(0, h, 0)
    .toNonIndexed();
  const inner = new THREE.CylinderGeometry(0.98, 0.98, h, 14, 1, true).translate(0, h / 2, 0).toNonIndexed();
  const arr = [g, lip, inner].flatMap((q) => Array.from(q.attributes.position.array));
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
  return out;
}
/** 순간이동 짝. o:{a:{x,z,ry?}, b:{x,z,ry?}, look, oneWay?, locked?(id 신호로 열림)}. ry = 튀어나오는 방향 */
export function makeWarp(kit, o) {
  const a = kit.add(new Hole(kit, o, kit.at({ ry: 0, ...o.a })));
  const b = kit.add(new Hole(kit, { ...o, quest: undefined, link: undefined }, kit.at({ ry: 0, ...o.b })));
  a.pair = b;
  b.pair = a;
  b.main = a;
  b.oneWay = !!o.oneWay;
  a.id = o.id;
  a.signal = (game) => {
    if (a.open) return;
    a.open = b.open = true;
    game.audio.sfx('zone');
    kit.party(a.aim);
    kit.party(b.aim);
  };
  return { a, b, open: a.signal };
}

/** 춤 바닥: 반짝이는 칸을 밟으면 친구들과 함께 덩실덩실 */
export class DanceFloor extends Toy {
  constructor(kit, o) {
    const n = o.n ?? 4;
    const c = 1.5;
    super(kit, o, { size: (n * c) / 2 + 2, aimY: 1 });
    this.n = n;
    this.c = c;
    const W = n * c;
    this.half = (W / 2) * this.s;
    this.solid(slab(W, 0.2, W, 0.5));
    this.part(kit.geo(`dancebase-${n}`, () => M.plateBase((W + 0.4) / 2.15, 0x4a4380)));
    const tile = kit.geo('dancetile', () => M.danceTile(c));
    this.cells = [];
    for (let i = 0; i < n * n; i++) {
      const x = ((i % n) + 0.5 - n / 2) * c;
      const z = (Math.floor(i / n) + 0.5 - n / 2) * c;
      const part = this.part(tile, 'std', { x, z, y: 0.09 });
      this.cells.push({ part, x, z, k: 0, hue: (i % n) + Math.floor(i / n) });
    }
    if (o.speakers !== false) {
      this.spk = [-1, 1].map((s) =>
        this.part(
          kit.geo('speaker', () => M.speaker()),
          'std',
          { x: s * (W / 2 + 0.9), z: -W / 2 - 0.5, ry: -s * 0.35 },
        ),
      );
      for (const s of [-1, 1])
        this.solid(new THREE.BoxGeometry(0.9, 1.7, 0.7).translate(0, 0.85, 0), {
          x: s * (W / 2 + 0.9),
          z: -W / 2 - 0.5,
          ry: -s * 0.35,
        });
    }
    // 뒤쪽에서 함께 춤추는 친구들
    const cols = o.friends ?? [0xffb03a, 0x7cc4ff, 0xff8fc0];
    this.pals = cols.map((color, i) => {
      const parts = [
        this.part(kit.geo(`baby-${color}`, () => M.babyBody(color))),
        this.part(kit.geo('babyface', M.babyFace)),
        this.part(kit.geo('babyhat-' + (i % 5), () => M.BABY_HAT[i % 5]())),
      ];
      return { parts, x: (i - (cols.length - 1) / 2) * 1.7, z: -W / 2 - 1.1, i };
    });
    this.beat = 0;
    this.lastBeat = -1;
    this.live = 0;
    this.goal = -1;
    this.got = 0;
    this.need = o.need ?? 8;
  }
  sim(dt, game) {
    const p = game.player;
    const l = this.toLocal(p.pos);
    const on =
      p.state === 'play' &&
      !p.mounted &&
      Math.abs(l.x) < this.half / this.s &&
      Math.abs(l.z) < this.half / this.s &&
      l.y < 3.5 &&
      l.y > 0;
    this.live = damp(this.live, on ? 1 : 0, 3, dt);
    this.beat += dt * 2.2;
    const b = Math.floor(this.beat);
    if (b !== this.lastBeat) {
      this.lastBeat = b;
      if (on) {
        this.kit.note([0, 4, 2, 5, 0, 4, 7, 5][b % 8]);
        if (b % 2 === 0) game.audio.sfx('drum', { n: 0, v: 0.35 });
        if (b % 8 === 0) p.model.emote('happy');
      }
    }
    if (!on) {
      if (this.on) this.got = 0;
      this.on = false;
      if (Math.hypot(l.x, l.z) < this.half + 3) this.tip(game, 'dance', '신나는 춤 바닥! 올라와 봐!');
      return;
    }
    this.on = true;
    if (this.goal < 0) this._pick(l);
    const g = this.cells[this.goal];
    if (!p.onGround || Math.abs(l.x - g.x) > this.c * 0.62 || Math.abs(l.z - g.z) > this.c * 0.62) return;
    this.got++;
    g.k = 1.6;
    this.kit.note(this.got + 4);
    this.kit.puff(p.pos, RAINBOW, 14, { speed: 5, up: 0.7 });
    p.model.jump?.(1);
    this._pick(l);
    if (this.got % this.need !== 0) return;
    game.audio.sfx('win');
    this.kit.party(p.pos, 2);
    p.model.emote('star');
    this.finish(game, { coins: this.o.coins ?? 8, again: 2 });
    game.toast('최고의 춤꾼이야!');
  }
  _pick(l) {
    // 지금 칸과 다른, 가까운 칸을 고른다
    const near = this.cells.map((c, i) => [i, Math.hypot(c.x - l.x, c.z - l.z)]).filter(([, d]) => d > 1.3 && d < 3.8);
    this.goal = near[Math.floor(fx(0, near.length))]?.[0] ?? 0;
  }
  draw(dt, t) {
    const k = this.live;
    const pulse = 1 - (this.beat % 1);
    this.cells.forEach((c, i) => {
      c.k = Math.max(0, c.k - dt * 1.6);
      const goal = this.on && i === this.goal;
      const hue = RAINBOW[(c.hue + this.lastBeat * (k > 0.3 ? 1 : 0)) % 8];
      const bright = goal ? 1.5 + Math.sin(t * 12) * 0.4 : 0.55 + k * 0.35 * pulse + c.k * 0.8;
      c.part.tint(goal ? 0xfff6c0 : hue, bright);
    });
    const hop = Math.abs(Math.sin(this.beat * Math.PI));
    for (const q of this.pals) {
      const amp = 0.12 + k * 0.5;
      const y = hop * amp;
      const sq = 1 + (hop - 0.5) * 0.22 * (0.3 + k);
      const sway = Math.sin(this.beat * Math.PI + q.i) * 0.35 * k;
      q.parts.forEach((p, j) => {
        p.p.set(q.x + sway * 0.6, y * 1.6 + (j === 2 ? 0.53 * 1.5 * sq : 0), q.z);
        p.r.set(0, k > 0.5 && this.lastBeat % 8 > 5 ? this.beat * TAU : 0, -sway * 0.6);
        p.s.set(1.5 / Math.sqrt(sq), 1.5 * (j === 2 ? 1 : sq), 1.5 / Math.sqrt(sq));
        p.sync();
      });
    }
    this.spk?.forEach((s) => {
      s.s.setScalar(1 + pulse * 0.07 * k);
      s.sync();
    });
  }
}

/** 사진 찍는 곳: 별 위에 서면 하나 둘 셋 찰칵! 친구들이 옆에 뿅 나타난다 */
export class PhotoSpot extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 5, aimY: 1 });
    this.dist = o.dist ?? 5;
    this.part(kit.geo(`photospot-${o.color}`, () => M.photoSpot(1.3, o.color)));
    this.tripod = this.part(
      kit.geo('photocam', () => M.photoCam()),
      'std',
      { z: this.dist, ry: Math.PI },
    );
    this.solid(disc(1.25, 0.14, 0.3));
    this.solid(new THREE.CylinderGeometry(0.4, 0.7, 2, 7).translate(0, 1, 0), { z: this.dist });
    const cols = o.friends ?? [0x7cc4ff, 0xffb03a, 0xff8fc0, 0xa6e86a];
    this.pals = cols.map((color, i) => {
      const parts = [
        this.part(kit.geo(`baby-${color}`, () => M.babyBody(color))),
        this.part(kit.geo('babyface', M.babyFace)),
        this.part(kit.geo('babyhat-' + (i % 5), () => M.BABY_HAT[i % 5]())),
      ];
      for (const p of parts) p.show(false);
      const side = i % 2 ? 1 : -1;
      return { parts, x: side * (1.55 + Math.floor(i / 2) * 1.05), z: -0.15 - Math.floor(i / 2) * 0.35, i };
    });
    this.t = -1;
    this.k = 0;
    this.ready = true;
  }
  sim(dt, game) {
    const p = game.player;
    const on = p.state === 'play' && p.onGround && this.flat(p.pos) < 1.05 * this.s && this.level_(p, -0.2, 0.8);
    if (this.t < 0) {
      if (!on) this.ready = true;
      if (on && this.ready && !game.camera.cine) this.start(game);
      else if (this.flat(p.pos) < 4) this.tip(game, 'photo', '별 위에 서면 사진을 찍어 줄게!');
      return;
    }
    this.t += dt;
    p.pos.x = damp(p.pos.x, this.pos.x, 10, dt);
    p.pos.z = damp(p.pos.z, this.pos.z, 10, dt);
    p.facing = this.ry;
    const n = Math.floor(this.t / 0.55);
    if (n !== this.n && n <= 3) {
      this.n = n;
      if (n < 3) this.kit.note(n * 2 + 4);
      else {
        game.audio.sfx('clack');
        game.renderer.flash(0xffffff, 0.95);
        p.model.emote('star');
        p.launch(7);
        this.kit.party(this.aim, 2);
        game.toast('찰칵! 멋진 사진이야!');
        this.finish(game, { coins: this.o.coins ?? 5, again: 1 });
      }
    }
    if (this.t > 3.6) {
      this.t = -1;
      this.tripod.show(true);
    }
  }
  start(game) {
    this.t = 0;
    this.n = -1;
    this.ready = false;
    game.player.vel.set(0, 0, 0);
    this.tripod.show(false); // 사진기 눈으로 보는 장면이라 사진기는 숨긴다
    game.camera.cinematic({ pos: this.toWorld(0.5, 1.75, this.dist), look: this.toWorld(0, 0.95, 0), time: 3.1 });
  }
  draw(dt, t) {
    const show = this.t >= 0 && this.t < 3.5;
    if (!show && this.k <= 0) return;
    this.k = show ? Math.min(1, this.k + dt * 2.2) : Math.max(0, this.k - dt * 4);
    for (const q of this.pals) {
      const k = clamp(this.k * 1.6 - q.i * 0.15);
      const s = Math.max(0.01, back(k)) * 1.55;
      const hop = Math.abs(Math.sin(t * 7 + q.i)) * 0.35;
      q.parts.forEach((p, j) => {
        p.show(this.k > 0);
        p.p.set(q.x, 0.05 + hop + (j === 2 ? 0.53 * s : 0), q.z);
        p.r.z = Math.sin(t * 5 + q.i) * 0.1;
        p.s.setScalar(s);
        p.sync();
      });
    }
  }
}
