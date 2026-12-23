// 소품 공통 뼈대: 묶음 렌더링, 거리별 휴식, 튀어나오는 코인·부스러기, 힌트, 묶음(그룹) 보상.
//   sim(dt, game)      고정 스텝. 플레이어 가까이(45m)일 때만 불린다 (always=true면 언제나)
//   slept(sec)         쉬다가 다시 깨어날 때, 쉰 시간
//   draw(dt, t, game)  매 프레임. 화면 거리(기본 95m) 안일 때만 불린다
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { Batch, Flames, Halos } from './batch.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const TAU = Math.PI * 2;
export const { clamp, lerp, smooth } = LP;
export const ease = (t) => t * t * (3 - 2 * t);
export const back = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** 반짝임·입자 전용 난수(배치에는 쓰지 않는다) */
export const fx = (lo = 0, hi = 1) => lo + (hi - lo) * Math.random();
export const RAINBOW = [0xff6b6b, 0xffa94d, 0xffe066, 0x69db7c, 0x4dabf7, 0x748ffc, 0xc58bff, 0xff8fc8];
export const PARTY = [0xffe066, 0xff9fd0, 0x9fe8ff, 0x7dff9f, 0xffffff];

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _v = V();
const _c = new THREE.Color();
const ONE = V(1, 1, 1);
const UP = V(0, 1, 0);

/** 말랑한 떨림. x가 0으로 돌아오며 출렁인다 */
export class Spring {
  constructor(k = 180, c = 9) {
    this.k = k;
    this.c = c;
    this.x = 0;
    this.v = 0;
  }
  /** 아직 움직이는 중이면 true */
  step(dt) {
    if (this.x === 0 && this.v === 0) return false;
    const n = dt > 0.02 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const h = dt / n;
      this.v += (-this.k * this.x - this.c * this.v) * h;
      this.x += this.v * h;
    }
    if (Math.abs(this.x) < 0.0015 && Math.abs(this.v) < 0.02) this.x = this.v = 0;
    return true;
  }
}

/** 소품을 이루는 조각 하나. 값을 바꾼 뒤 sync()를 불러야 화면에 반영된다 */
class Part {
  constructor(toy, batch, geo) {
    this.toy = toy;
    this.batch = batch;
    this.slot = batch.add(geo);
    this.p = V();
    this.r = new THREE.Euler(0, 0, 0, 'YXZ');
    this.s = V(1, 1, 1);
    this.on = true;
    /** 구르는 것처럼 각도가 쌓이는 조각은 r 대신 이 쿼터니언을 쓴다 */
    this.quat = null;
    /** true면 소품 기준이 아니라 월드 좌표로 둔다(돌아다니는 것) */
    this.world = false;
  }
  sync() {
    _m.compose(this.p, this.quat ?? _q.setFromEuler(this.r), this.s);
    if (!this.world) _m.premultiply(this.toy.base);
    this.batch.setMatrix(this.slot, _m);
    return this;
  }
  show(on) {
    this.on = on;
    this.batch.setOn(this.slot, on && this.toy.seen);
    return this;
  }
  tint(color, k = 1) {
    this.batch.setColor(this.slot, _c.set(color).multiplyScalar(k));
    return this;
  }
  swap(geo) {
    this.batch.setGeo(this.slot, geo);
    return this;
  }
}

export class Toy {
  constructor(kit, o, { size = 2, aimY = 0.6 } = {}) {
    this.kit = kit;
    this.o = o;
    this.level = kit.level;
    this.id = o.id;
    this.s = o.s ?? 1;
    this.pos = V(o.x, o.y, o.z);
    this.ry = o.ry ?? 0;
    this.base = new THREE.Matrix4().compose(
      this.pos,
      new THREE.Quaternion().setFromAxisAngle(UP, this.ry),
      V(this.s, this.s, this.s),
    );
    this.aim = V(o.x, o.y + aimY * this.s, o.z);
    this.size = size * this.s;
    this.seen = true;
    this.parts = [];
    this.glows = [];
    this.first = true;
    if (o.mark) this.mark = o.mark === true ? { icon: 'game', label: o.title ?? '놀이' } : o.mark;
  }

  // ── 모양 ─────────────────────────────────────────────
  /** mat: 'std' | 'glow' | 'glass' | 'ice' */
  part(geo, mat = 'std', at = {}) {
    const p = new Part(this, this.kit.batch(mat), geo);
    p.p.set(at.x ?? 0, at.y ?? 0, at.z ?? 0);
    p.r.set(at.rx ?? 0, at.ry ?? 0, at.rz ?? 0);
    p.s.setScalar(at.s ?? 1);
    if (at.color != null) p.tint(at.color);
    this.parts.push(p);
    return p.sync();
  }
  /** 빛무리. 위치는 소품 기준 */
  halo(color, size, a = 0.4, at = {}) {
    const h = this.kit.halos.add();
    h.color.set(color);
    h.size = size * this.s;
    h.full = h.size;
    h.a = a;
    h.pos.copy(this.toWorld(at.x ?? 0, at.y ?? 0, at.z ?? 0));
    this.glows.push(h);
    return h;
  }
  flame(size, h = 1.6, at = {}) {
    const f = this.kit.flames.add();
    f.full = size * this.s;
    f.size = 0;
    f.h = h;
    f.pos.copy(this.toWorld(at.x ?? 0, at.y ?? 0, at.z ?? 0));
    this.glows.push(f);
    return f;
  }
  /** 부딪히는 몸. 균등한 크기(s)는 여기서 구워 준다. at: 소품 기준 위치 */
  solid(geo, at = {}, opts = {}) {
    const g = geo.clone();
    g.scale(this.s, this.s, this.s);
    const o = new THREE.Object3D();
    o.position.copy(this.toWorld(at.x ?? 0, at.y ?? 0, at.z ?? 0));
    o.rotation.y = this.ry + (at.ry ?? 0);
    const c = this.level.physics.addDynamic(g, o, { entity: this, ...opts });
    if (!opts.moves) o.matrixAutoUpdate = false;
    c.body = o;
    return c;
  }

  // ── 좌표 ─────────────────────────────────────────────
  toWorld(x, y, z) {
    return V(x, y, z).applyMatrix4(this.base);
  }
  /** 월드 점 → 소품 기준. 돌려준 벡터는 곧바로 써야 한다(재사용됨) */
  toLocal(p) {
    const c = Math.cos(this.ry);
    const s = Math.sin(this.ry);
    const dx = (p.x - this.pos.x) / this.s;
    const dz = (p.z - this.pos.z) / this.s;
    return _v.set(dx * c - dz * s, (p.y - this.pos.y) / this.s, dx * s + dz * c);
  }
  flat(p) {
    return Math.hypot(p.x - this.pos.x, p.z - this.pos.z);
  }
  /** 플레이어 발이 이 높이(소품 바닥 기준) 근처에 있나 */
  level_(p, lo = -0.6, hi = 1.6) {
    const d = p.pos.y - p.radius - this.pos.y;
    return d > lo && d < hi;
  }

  // ── 보상 ─────────────────────────────────────────────
  /**
   * 놀이 하나를 끝냈다. 첫 번째만 coins 전부 + 할 일 진행 + 신호, 다음부터는 again 만큼.
   */
  finish(game, { coins = this.o.coins ?? 3, again = 1, pos = this.aim } = {}) {
    const first = this.first;
    this.first = false;
    const n = first ? coins : again;
    if (n) this.kit.coins(pos, n);
    if (first && this.o.quest) this.level.progress(this.o.quest);
    if (first && this.o.link) this.level.signal(this.o.link, game);
    this.o.onDone?.(game, this, first);
    return first;
  }
  tip(game, key, msg) {
    this.kit.tip(game, key, this.o.hint ?? msg);
  }
}

/** 튀어나온 코인: 포물선으로 톡 튀었다가 플레이어에게 빨려 들어간다 */
class CoinFx extends Toy {
  constructor(kit, geo) {
    super(kit, { x: 0, y: 0, z: 0 });
    this.always = true;
    this.live = [];
    this.free = [];
    for (let i = 0; i < 36; i++) {
      const p = this.part(geo, 'glow');
      p.world = true;
      p.show(false);
      this.free.push(p);
    }
  }
  spawn(pos, i, n) {
    const part = this.free.pop();
    if (!part) return false;
    const a = (i / n) * TAU + fx(0, 1);
    const sp = fx(1.6, 3.4);
    part.p.copy(pos);
    this.live.push({ part, t: -i * 0.035, v: V(Math.cos(a) * sp, fx(6.5, 9), Math.sin(a) * sp), y0: pos.y - 0.3 });
    return true;
  }
  draw(dt, t, game) {
    for (let i = this.live.length - 1; i >= 0; i--) {
      const c = this.live[i];
      const p = c.part.p;
      c.t += dt;
      if (c.t < 0) continue;
      if (!c.part.on) c.part.show(true);
      if (c.t < 0.62) {
        c.v.y -= 24 * dt;
        p.addScaledVector(c.v, dt);
        if (p.y < c.y0) {
          p.y = c.y0;
          c.v.y = Math.abs(c.v.y) * 0.5;
        }
      } else {
        const k = c.t - 0.62;
        p.lerp(game.player.pos, Math.min(1, dt * (5 + k * 34)));
        if (p.distanceToSquared(game.player.pos) < 0.6 || k > 1.1) {
          game.collectCoin(p);
          c.part.show(false);
          this.free.push(c.part);
          this.live.splice(i, 1);
          continue;
        }
      }
      c.part.r.y += dt * 9;
      c.part.s.setScalar(Math.min(1, c.t * 7));
      c.part.sync();
    }
  }
}

/** 부서진 조각: 튀고, 구르고, 작아지며 사라진다 */
class Debris extends Toy {
  constructor(kit, geo) {
    super(kit, { x: 0, y: 0, z: 0 });
    this.always = true;
    this.live = [];
    this.free = [];
    for (let i = 0; i < 56; i++) {
      const p = this.part(geo);
      p.world = true;
      p.show(false);
      this.free.push(p);
    }
  }
  spawn(geo, pos, floor, o) {
    if (!this.free.length) this.retire(0);
    const part = this.free.pop();
    const a = fx(0, TAU);
    const sp = (o.speed ?? 5) * fx(0.4, 1);
    part.swap(geo);
    part.p.set(pos.x + Math.cos(a) * 0.25, pos.y + fx(-0.3, 0.4), pos.z + Math.sin(a) * 0.25);
    part.size = (o.size ?? 1) * fx(0.75, 1.2);
    part.show(true);
    this.live.push({
      part,
      t: 0,
      life: fx(0.9, 1.5),
      floor: floor + 0.08,
      v: V(Math.cos(a) * sp, fx(3, 7) * (o.up ?? 1), Math.sin(a) * sp),
      w: V(fx(-9, 9), fx(-9, 9), fx(-9, 9)),
      g: o.gravity ?? 22,
      drag: o.drag ?? 0.4,
    });
  }
  retire(i) {
    const d = this.live[i];
    d.part.show(false);
    this.free.push(d.part);
    this.live.splice(i, 1);
  }
  draw(dt) {
    for (let i = this.live.length - 1; i >= 0; i--) {
      const d = this.live[i];
      const p = d.part;
      d.t += dt;
      if (d.t > d.life) {
        this.retire(i);
        continue;
      }
      d.v.y -= d.g * dt;
      d.v.multiplyScalar(Math.exp(-d.drag * dt));
      p.p.addScaledVector(d.v, dt);
      if (p.p.y < d.floor && d.v.y < 0) {
        p.p.y = d.floor;
        d.v.set(d.v.x * 0.6, -d.v.y * 0.38, d.v.z * 0.6);
        d.w.multiplyScalar(0.6);
      }
      p.r.x += d.w.x * dt;
      p.r.y += d.w.y * dt;
      p.r.z += d.w.z * dt;
      const left = (d.life - d.t) / 0.35;
      p.s.setScalar(p.size * Math.min(1, left));
      p.sync();
    }
  }
}

export class Kit {
  constructor(b) {
    this.b = b;
    this.level = b.level;
    this.game = b.game;
    this.toys = [];
    this.sims = [];
    this.balls = [];
    this.babies = [];
    this.movers = [];
    this.groups = new Map();
    this.tips = {};
    this.geoCache = new Map();
    this.playing = null; // 지금 하는 미니게임
    this.pv = V(); // 이번 스텝에 부딪히기 직전의 플레이어 속도
    this.speed = 0;
    this.last = V();
    this.jumpT = 0;
    this.scanT = 0;
    this.booted = false;
  }

  /** 소품이 하나라도 놓일 때 처음 한 번 */
  boot() {
    if (this.booted) return;
    this.booted = true;
    const scene = this.level.scene;
    this.batches = { std: null, glow: null, glass: null, ice: null };
    this.halos = new Halos(scene);
    this.flames = new Flames(scene);
    this.coinFx = this.add(new CoinFx(this, this.geo('coin', coinGeo)));
    this.debris = this.add(new Debris(this, this.geo('chunk', chunkGeo)));
    const hub = {
      cull: false,
      step: (dt, game) => this.step(dt, game),
      update: (dt, t, game) => this.update(dt, t, game),
      m: { dispose: () => this.dispose() },
    };
    this.level.addEntity(hub);
  }
  batch(key) {
    return (this.batches[key] ??= new Batch(this.level.scene, key));
  }
  /** 같은 이름의 모양은 한 번만 만든다 */
  geo(key, make) {
    let g = this.geoCache.get(key);
    if (!g) {
      g = make();
      this.geoCache.set(key, g);
    }
    return g;
  }
  add(toy) {
    this.toys.push(toy);
    this.level.addEntity(toy);
    return toy;
  }
  /** y를 안 적으면 땅 높이 */
  at(o) {
    return { ...o, y: (o.y ?? this.ground(o.x, o.z) ?? 0) + (o.dy ?? 0) };
  }
  ground(x, z) {
    return this.b.heightAt(x, z);
  }

  // ── 같이 쓰는 효과 ───────────────────────────────────
  coins(pos, n) {
    for (let i = 0; i < n; i++) {
      if (!this.coinFx.spawn(pos, i, n)) this.game.after(i * 0.05, () => this.game.collectCoin(this.game.player.pos));
    }
  }
  /** geo 조각을 n개 흩뿌린다 */
  shatter(geo, pos, floor, n, o = {}) {
    for (let i = 0; i < n; i++) this.debris.spawn(Array.isArray(geo) ? geo[i % geo.length] : geo, pos, floor, o);
  }
  puff(pos, colors, count = 12, o = {}) {
    this.game.particles.burst({ pos, colors, count, speed: 4, size: 0.16, ...o });
  }
  party(pos, big = 1) {
    for (let i = 0; i < 2 * big; i++) {
      this.game.particles.burst({
        pos,
        colors: PARTY,
        count: 24,
        speed: 6 + i * 2,
        up: 0.8,
        size: 0.18,
        gravity: -9,
        life: 1.1,
        glow: 1.5,
      });
    }
  }
  sfx(name, o) {
    this.game.audio.sfx(name, o);
  }
  /** 음계 소리. n: 0..14 */
  note(n) {
    this.game.audio.sfx('note', { n: ((n % 15) + 15) % 15 });
  }
  /** 같은 종류의 힌트는 한 월드에서 세 번까지만 */
  tip(game, key, msg) {
    const now = game.time;
    const h = (this.tips[key] ??= { n: 0, t: -99 });
    if (h.n >= 3 || now - h.t < 12 || this.playing) return;
    h.n++;
    h.t = now;
    game.hint('toy-' + key, msg);
  }
  /** 여러 개를 모두 켜면 한 번 보상. name이 같은 것끼리 한 묶음 */
  group(name) {
    let g = this.groups.get(name);
    if (!g) {
      g = { list: [], done: false };
      this.groups.set(name, g);
    }
    return g;
  }
  /** 근처 물건이 놀라서 출렁인다(종·북·폭죽) */
  shout(pos, r = 9) {
    for (const t of this.sims) if (t.onShout && t.pos.distanceTo(pos) < r) t.onShout(this.game, pos);
  }

  // ── 매 스텝 / 매 프레임 ──────────────────────────────
  step(dt, game) {
    const p = game.player;
    this.pv.copy(p.vel);
    this.speed = Math.hypot(p.vel.x, p.vel.z);
    const moved = this.last.distanceTo(p.pos);
    this.warped = moved > 5 && !p.mounted;
    this.last.copy(p.pos);
    if ((this.jumpT -= dt) <= 0 || this.warped) {
      this.jumpT = 0.25;
      this._scan(p.pos);
    }
    for (const t of this.sims) t.sim(dt, game);
  }
  /** 자리가 확 바뀌었다: 다음 스텝에 가까운 소품과 보이는 소품을 곧바로 다시 고른다 */
  wake() {
    this.jumpT = this.scanT = 0;
  }
  _scan(p) {
    this.sims.length = 0;
    const now = this.level.time;
    for (const t of this.toys) {
      if (!t.sim || !(t.always || t.pos.distanceTo(p) - t.size < (t.wake ?? 45))) continue;
      // 멀리 있어 쉬던 동안의 시간도 다시 생기기·대기 시간에는 쳐 준다
      const gone = now - (t.simAt ?? now);
      if (gone > 1) t.slept?.(gone);
      t.simAt = now;
      this.sims.push(t);
    }
  }
  update(dt, t, game) {
    if ((this.scanT -= dt) <= 0) {
      this.scanT = 0.2;
      this._see(game.camera.cam.position);
    }
    for (const toy of this.toys) if (toy.seen && toy.draw) toy.draw(dt, t, game);
    for (const k in this.batches) this.batches[k]?.flush();
    this.flames.dirty = this.halos.dirty = true;
    this.flames.flush();
    this.halos.flush();
  }
  _see(eye) {
    const { view } = this.level;
    const far = this.level.def.cullToy ?? 95;
    for (const t of this.toys) {
      if (t.always) continue;
      const d = t.pos.distanceTo(eye) - t.size;
      const seen = d < (t.far ?? far) * view + (t.seen ? 6 : 0);
      if (seen === t.seen) continue;
      t.seen = seen;
      for (const p of t.parts) p.batch.setOn(p.slot, p.on && seen);
      for (const g of t.glows) g.on = seen;
    }
  }
  dispose() {
    for (const k in this.batches) this.batches[k]?.dispose();
    this.halos.dispose();
    this.flames.dispose();
    this.toys.length = this.sims.length = 0;
  }
}

function coinGeo() {
  return LP.merge([
    LP.cyl(0.32, 0.32, 0.1, 10, 0xffb52e, { jitter: 0.06 })
      .translate(0, -0.05, 0)
      .rotateX(Math.PI / 2),
    LP.cyl(0.23, 0.23, 0.15, 10, 0xffe680, { jitter: 0.02 })
      .translate(0, -0.075, 0)
      .rotateX(Math.PI / 2),
  ]);
}
const chunkGeo = () => LP.box(0.2, 0.2, 0.2, 0xffffff).translate(0, -0.1, 0);

/** 옆면이 비스듬한 납작한 판(충돌용). 슬라임이 걸리지 않고 걸어 올라간다 */
export function slab(w, h, d, skirt = 0.5) {
  const g = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) > 0.001) continue;
    p.setX(i, p.getX(i) + Math.sign(p.getX(i)) * skirt);
    p.setZ(i, p.getZ(i) + Math.sign(p.getZ(i)) * skirt);
  }
  return g;
}
export const disc = (r, h, skirt = 0.5, n = 14) => new THREE.CylinderGeometry(r, r + skirt, h, n).translate(0, h / 2, 0);
