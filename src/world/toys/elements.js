// 불·물·얼음으로 노는 소품: 등불, 모닥불, 폭죽, 꽃밭, 얼음 연못
import * as THREE from 'three';
import { makeLiquid } from '../../gfx/materials.js';
import * as M from './models.js';
import { Toy, Spring, V, TAU, clamp, fx, back, damp, RAINBOW } from './kit.js';

const _v = V();
const FIRE = [0xff5a1f, 0xffa52e, 0xffe066];

/**
 * 등불: 불로 켜고 물로 끈다. look: 'torch' | 'lantern' | 'candle' | 'stone'
 * any:true 면 속성이 없어도 톡 치면 켜진다. group:'이름' 이 같은 것을 모두 켜면 보상 + link 신호
 */
export class Lamp extends Toy {
  constructor(kit, o) {
    const L = M.LAMP[o.look ?? 'torch'](o.color);
    super(kit, o, { size: 1.5, aimY: Math.min(1.5, L.y + 0.2) });
    this.lit = false;
    this.reacts = ['fire', 'water'].concat(o.any ? ['bump', 'ice'] : []);
    this.active = true;
    this.reach = 1.1 * this.s;
    this.body = this.part(kit.geo(`lamp-${o.look}-${o.color}`, () => L.geo));
    if (L.glass)
      this.pane = this.part(
        kit.geo('lampglass', () => L.glass),
        'glass',
      );
    this.fl = this.flame(L.size, 1.7, { y: L.y });
    this.gl = this.halo(o.glow ?? 0xff9a3a, 4.2 * L.size + 1.4, 0, { y: L.y + 0.3 });
    this.ga = this.o.look === 'lantern' || this.o.look === 'candle' ? 0.42 : 0.5;
    this.k = 0;
    this.solid(new THREE.CylinderGeometry(0.22, 0.34, L.y + 0.1, 7).translate(0, (L.y + 0.1) / 2, 0));
    if (o.group) kit.group(o.group).list.push(this);
    if (o.lit) this.light(null, true);
  }
  onContact(p) {
    if (this.lit) return;
    if (p.element === 'fire' || this.o.any) this.light(p.game);
    else this.tip(p.game, 'lamp', '불 슬라임이면 켤 수 있어!');
  }
  hit(el, game) {
    if (el === 'water') this.douse(game);
    else this.light(game);
  }
  signal(game) {
    if (this.lit) this.douse(game);
    else this.light(game);
  }
  light(game, quiet) {
    if (this.lit) return;
    this.lit = true;
    if (quiet) return;
    game.audio.sfx('ignite');
    this.kit.puff(this.fl.pos, FIRE, 16, { speed: 4, glow: 2, gravity: 2 });
    if (!this.o.group) {
      this.finish(game, { coins: this.o.coins ?? 2, again: 0 });
      return;
    }
    const g = this.kit.group(this.o.group);
    const n = g.list.filter((l) => l.lit).length;
    this.kit.note(n * 2);
    if (g.done) return;
    if (n < g.list.length) {
      game.toast(`불빛 ${n} / ${g.list.length}`);
      return;
    }
    g.done = true;
    game.audio.sfx('win');
    for (const l of g.list) this.kit.party(l.fl.pos);
    // 할 일·신호·보상 설정은 묶음 안의 아무 등불에나 적어도 된다
    const chief = g.list.find((l) => l.o.link || l.o.quest || l.o.onDone) ?? this;
    chief.finish(game, { coins: chief.o.coins ?? 10, pos: this.aim });
    game.toast('불빛을 모두 켰어! 반짝반짝!');
  }
  douse(game) {
    if (!this.lit) return;
    this.lit = false;
    game.audio.sfx('extinguish');
    this.kit.puff(this.fl.pos, [0xffffff, 0xd8e8f4], 10, { speed: 2, gravity: 4, size: 0.24, grow: 1 });
  }
  draw(dt, t) {
    this.k = damp(this.k, this.lit ? 1 : 0, 9, dt);
    this.fl.size = this.k > 0.02 ? this.fl.full * this.k : 0;
    this.gl.a = this.k * (this.ga + Math.sin(t * 9 + this.pos.x) * 0.05);
    if (this.pane && this.wasLit !== this.lit) {
      this.wasLit = this.lit;
      this.pane.tint(0xffffff, this.lit ? 2.2 : 0.8);
    }
  }
}

/** 모닥불: 물로 끄고 불로 켠다. 켜져 있으면 다가온 슬라임이 앗 뜨거! 통 튄다(다치지 않음) */
export class Campfire extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 2, aimY: 0.5 });
    this.lit = o.lit ?? true;
    this.reacts = ['fire', 'water'];
    this.active = true;
    this.reach = 1.4 * this.s;
    this.part(kit.geo(`campfire-${o.color}`, () => M.fireLogs(o.color)));
    this.fls = [
      [0, 0, 1.15, 1.7],
      [0.24, 0.12, 0.75, 1.4],
      [-0.22, -0.14, 0.8, 1.5],
    ].map(([x, z, s, h]) => this.flame(s, h, { x, z, y: 0.12 }));
    this.gl = this.halo(0xff8a3a, 6.5, 0, { y: 0.9 });
    this.k = this.lit ? 1 : 0;
    this.solid(new THREE.CylinderGeometry(0.75, 1, 0.55, 10).translate(0, 0.27, 0));
    this.cool = 0;
  }
  onContact(p) {
    if (this.cool > 0) return;
    if (p.element === 'water') this.douse(p.game);
    else if (p.element === 'fire') this.light(p.game);
    else if (this.lit) {
      this.cool = 0.6;
      _v.subVectors(p.pos, this.pos).setY(0).normalize();
      p.launch(9);
      p.vel.x = _v.x * 7;
      p.vel.z = _v.z * 7;
      p.model.emote('surprised');
      p.game.audio.sfx('sizzle');
      this.kit.puff(p.pos, [0xffffff, 0xe8e0f0], 8, { speed: 2, gravity: 4 });
      this.tip(p.game, 'campfire', '앗 뜨거! 물로 끌 수 있어.');
    } else this.tip(p.game, 'campfire1', '불로 다시 켜 볼까?');
  }
  hit(el, game) {
    if (el === 'water') this.douse(game);
    else this.light(game);
  }
  signal(game) {
    if (this.lit) this.douse(game);
    else this.light(game);
  }
  light(game) {
    if (this.lit) return;
    this.lit = true;
    this.cool = 0.5;
    game.audio.sfx('ignite');
    this.kit.puff(this.aim, FIRE, 26, { speed: 5, glow: 2, gravity: 2 });
    this.finish(game, { coins: this.o.coins ?? 3 });
    this.o.onChange?.(true, game, this);
  }
  douse(game) {
    if (!this.lit) return;
    this.lit = false;
    this.cool = 0.5;
    game.audio.sfx('extinguish');
    this.kit.puff(this.aim, [0xffffff, 0xd4e6f4], 26, { speed: 2.6, gravity: 4, size: 0.34, grow: 1.4, life: 1.3 });
    this.finish(game, { coins: this.o.coins ?? 3 });
    this.o.onChange?.(false, game, this);
  }
  sim(dt) {
    this.cool -= dt;
  }
  draw(dt, t) {
    this.k = damp(this.k, this.lit ? 1 : 0, 6, dt);
    for (const f of this.fls) f.size = this.k > 0.02 ? f.full * this.k : 0;
    this.gl.a = this.k * (0.34 + Math.sin(t * 11) * 0.04);
    if (this.k > 0.5 && Math.random() < dt * 5)
      this.kit.puff(_v.copy(this.aim).setY(this.pos.y + 1.2), [0xffc060, 0xff8030], 1, {
        radius: 0.3,
        speed: 1,
        gravity: 4,
        size: 0.08,
        glow: 2,
        life: 1.2,
      });
  }
}

/** 폭죽 상자: 불로(또는 any:true 면 톡 쳐서) 심지를 켜면 세 발이 차례로 펑! */
export class Firework extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 2, aimY: 0.6 });
    this.reacts = ['fire'].concat(o.any === false ? [] : ['bump']);
    this.active = true;
    this.reach = 1.5 * this.s;
    this.box = this.part(kit.geo(`fwbox-${o.color}`, () => M.rocketBox(o.color)));
    this.cols = o.colors ?? [0xff6b8a, 0xffd34d, 0x5fd0ff];
    this.rk = this.cols.slice(0, 3).map((c, i) => ({
      part: this.part(
        kit.geo(`rocket-${c}`, () => M.rocket(c)),
        'std',
        { x: (i - 1) * 0.46, y: 0.5 },
      ),
      x: (i - 1) * 0.46,
      c,
      t: -1,
    }));
    this.solid(new THREE.BoxGeometry(1.5, 0.75, 0.9).translate(0, 0.37, 0));
    this.t = -1;
    this.w = new Spring(260, 12);
    this.high = o.h ?? 13;
  }
  onContact(p) {
    if (p.element === 'fire') this.fire(p.game);
    else this.tip(p.game, 'firework', '심지에 불을 붙이면 펑펑!');
  }
  hit(el, game) {
    this.fire(game);
  }
  signal(game) {
    this.fire(game);
  }
  fire(game) {
    if (this.t >= 0) return;
    this.t = 0;
    this.active = false;
    this.rk.forEach((r, i) => {
      r.t = -0.7 - i * 0.55;
      r.dx = fx(-1.5, 1.5);
      r.dz = fx(-1.5, 1.5);
    });
    game.audio.sfx('ignite');
    this.finish(game, { coins: this.o.coins ?? 5 });
  }
  sim(dt, game) {
    if (this.t < 0) return;
    this.t += dt;
    for (const r of this.rk) {
      const was = r.t;
      r.t += dt;
      if (was < 0 && r.t >= 0) {
        this.w.v = -4;
        game.audio.sfx('whistle');
      }
      if (was < 1 && r.t >= 1) this.boom(r, game);
    }
    if (this.t > (this.o.reload ?? 7)) {
      this.t = -1;
      this.active = true;
      for (const r of this.rk) {
        r.t = -1;
        r.grow = 0;
        r.part.show(true);
      }
      game.audio.sfx('pop');
    }
  }
  _at(r) {
    const k = clamp(r.t);
    const e = 1 - (1 - k) ** 1.8;
    return this.toWorld(r.x, 0.5, 0).add(_v.set(r.dx * k * k * 2, e * this.high, r.dz * k * k * 2));
  }
  boom(r, game) {
    const p = this._at(r);
    r.part.show(false);
    game.audio.sfx('firework');
    const pt = game.particles;
    pt.burst({
      pos: p,
      colors: [r.c, 0xffffff],
      count: 70,
      speed: 12,
      up: 0,
      size: 0.3,
      gravity: -5,
      glow: 2.6,
      life: 1.5,
      drag: 1.8,
    });
    pt.burst({
      pos: p,
      colors: [RAINBOW[Math.floor(fx(0, 8))]],
      count: 34,
      speed: 6.5,
      up: 0,
      size: 0.24,
      gravity: -4,
      glow: 2.6,
      life: 1.7,
      drag: 1.4,
    });
    this.kit.shout(this.pos, 14);
    if (game.player.pos.distanceTo(this.pos) < 22) game.player.model.emote('surprised');
  }
  draw(dt, t, game) {
    if (this.w.step(dt)) {
      this.box.s.set(1 - this.w.x, 1 + this.w.x, 1 - this.w.x);
      this.box.sync();
    }
    for (const r of this.rk) {
      const p = r.part;
      if (r.grow < 1) {
        r.grow = Math.min(1, r.grow + dt * 3);
        p.p.set(r.x, 0.5, 0);
        p.r.z = 0;
        p.s.setScalar(Math.max(0.01, back(r.grow)));
        p.sync();
        continue;
      }
      if (this.t < 0 || r.t >= 1) continue;
      if (r.t < 0) {
        if (r.t > -0.6) {
          p.p.x = r.x + Math.sin(t * 70) * 0.03;
          p.sync();
          this.kit.puff(this.toWorld(r.x, 0.5, 0), FIRE, 1, { speed: 2.5, up: 0.7, size: 0.1, glow: 2.2, life: 0.4 });
        }
        continue;
      }
      const w = this._at(r);
      const l = this.toLocal(w);
      p.p.copy(l);
      p.sync();
      game.particles.burst({
        pos: w,
        colors: FIRE,
        count: 2,
        speed: 1.4,
        up: -0.6,
        gravity: -3,
        size: 0.16,
        glow: 2.2,
        life: 0.6,
      });
    }
  }
}

/** 꽃밭: 물을 주면 가운데서부터 꽃이 퐁퐁 피어난다. 지나가면 꽃이 비켜 준다 */
export class FlowerBed extends Toy {
  constructor(kit, o) {
    const r = o.r ?? 2.4;
    super(kit, o, { size: r + 0.6, aimY: 0.4 });
    this.r = r * this.s;
    this.reacts = ['water'].concat(o.any ? ['bump', 'fire', 'ice'] : []);
    this.active = true;
    this.reach = this.r + 0.2;
    this.part(kit.geo(`bed-${r}-${o.color}`, () => M.bedRim(r, o.color)));
    const kind = o.flower ?? 'daisy';
    const cols = o.colors ?? [0xff7eb6, 0xffc93c, 0x8fb8ff, 0xffffff];
    const n = o.n ?? Math.round(r * r * 3.6);
    const R = kit.b.LP.rng(Math.round(o.x * 5 + o.z * 11) >>> 0);
    this.fl = [];
    for (let i = 0; i < n; i++) {
      const q = Math.sqrt((i + 0.6) / n) * (r - 0.38);
      const a = i * 2.39996;
      const c = cols[i % cols.length];
      const at = { x: Math.cos(a) * q, z: Math.sin(a) * q, y: 0.16, ry: R() * TAU };
      const f = {
        part: this.part(
          kit.geo(`flower-${kind}-${c}`, () => M.FLOWER[kind](c)),
          'std',
          at,
        ),
        bud: this.part(kit.geo('seedling', M.seedling), 'std', at),
        q,
        s: R.range(0.9, 1.35),
        k: 0,
        lean: new Spring(90, 6),
        d: 0,
      };
      f.part.show(false);
      this.fl.push(f);
    }
    this.t = -1;
  }
  hit(el, game) {
    this.bloom(game);
  }
  signal(game) {
    this.bloom(game);
  }
  bloom(game) {
    if (this.t >= 0) return;
    this.t = 0;
    this.active = false;
    game.audio.sfx('grow');
    this.kit.puff(this.aim, [0x8fd6ff, 0xffffff], 20, { speed: 5, radius: this.r * 0.5 });
    this.finish(game, { coins: this.o.coins ?? 6 });
  }
  sim(dt, game) {
    const p = game.player;
    const d = this.flat(p.pos);
    const near = d < this.r + 0.5 && this.level_(p, -0.5, 1);
    if (this.t < 0) {
      if (near && (p.element === 'water' || this.o.any)) this.bloom(game);
      else if (near) this.tip(game, 'flower', '목마른 꽃밭이야. 물을 줘 볼까?');
      return;
    }
    if (!near || this.kit.speed < 1.5) return;
    const l = this.toLocal(p.pos);
    for (const f of this.fl) {
      const dx = f.part.p.x - l.x;
      const dz = f.part.p.z - l.z;
      if (dx * dx + dz * dz > 0.7) continue;
      f.d = Math.atan2(dx, dz);
      f.lean.v += dt * 34;
      if (Math.random() < dt * 3)
        this.kit.puff(_v.copy(p.pos).setY(this.pos.y + 0.5), [0xffb3d6, 0xfff2a8], 1, {
          speed: 2,
          gravity: -2,
          size: 0.12,
          life: 1.2,
        });
    }
  }
  onShout() {
    if (this.t >= 0) for (const f of this.fl) f.lean.v += fx(1, 3);
  }
  draw(dt) {
    if (this.t < 0) return;
    this.t += dt;
    for (const f of this.fl) {
      const moving = f.lean.step(dt);
      if (f.k >= 1 && !moving) continue;
      const wait = (f.q / this.r) * 1.1;
      if (this.t < wait) continue;
      if (f.k === 0) {
        f.part.show(true);
        f.bud.show(false);
      }
      f.k = Math.min(1, f.k + dt * 2.2);
      f.part.s.setScalar(Math.max(0.01, back(f.k)) * f.s);
      const x = clamp(f.lean.x, -0.8, 0.8);
      const a = f.d - f.part.r.y;
      f.part.r.x = Math.cos(a) * x;
      f.part.r.z = -Math.sin(a) * x;
      f.part.sync();
    }
  }
}

/** 연못: 얼리면 미끌미끌 썰매장. 한동안 지나면 다시 녹는다 */
export class FreezePond extends Toy {
  constructor(kit, o) {
    const r = o.r ?? 4.5;
    super(kit, o, { size: r + 1, aimY: 0.3 });
    this.r = r * this.s;
    this.reacts = ['ice', 'fire'];
    this.active = true;
    this.reach = this.r + 0.3;
    this.rim = this.part(kit.geo(`pondrim-${r}-${o.color}`, () => M.pondRim(r, o.color)));
    this.sheet = this.part(
      kit.geo(`icesheet-${r}`, () => M.iceSheet(r)),
      'std',
      { y: 0.06 },
    );
    this.sheet.show(false);
    this.water = waterDisc(kit, this, r, o);
    this.frozen = false;
    this.t = 0;
    this.k = 0;
    this.stepT = 0;
    this.slide = 0;
    this.level.slips.push({
      y: this.pos.y + 0.1,
      contains: (x, z) => this.frozen && Math.hypot(x - this.pos.x, z - this.pos.z) < this.r,
    });
  }
  hit(el, game) {
    if (el === 'fire') this.thaw(game);
    else this.freeze(game);
  }
  signal(game) {
    this.freeze(game);
  }
  freeze(game) {
    this.t = 0;
    if (this.frozen) return;
    this.frozen = true;
    this.k = 0;
    this.sheet.show(true);
    game.audio.sfx('freeze');
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      this.kit.puff(
        _v.set(this.pos.x + Math.cos(a) * this.r * 0.7, this.pos.y + 0.3, this.pos.z + Math.sin(a) * this.r * 0.7),
        [0xffffff, 0xbfefff],
        5,
        { speed: 3.5, glow: 1.6 },
      );
    }
    this.finish(game, { coins: this.o.coins ?? 6 });
    game.toast('꽁꽁! 미끄럼 놀이터가 됐어!');
  }
  thaw(game) {
    if (!this.frozen) return;
    this.frozen = false;
    game.audio.sfx('melt');
    this.kit.puff(_v.copy(this.pos).setY(this.pos.y + 0.4), [0xffffff, 0x9fe6ff], 26, {
      radius: this.r * 0.6,
      speed: 3,
      gravity: 3,
    });
  }
  sim(dt, game) {
    const p = game.player;
    const d = this.flat(p.pos);
    const low = this.level_(p, -0.8, 0.7);
    if (this.frozen) {
      const on = d < this.r && low;
      if (on && this.kit.speed > 4) {
        this.slide -= dt;
        if (this.slide <= 0) {
          this.slide = 0.06;
          this.kit.puff(_v.copy(p.pos).setY(p.pos.y - 0.45), [0xffffff, 0xcdf2ff], 2, { speed: 2, size: 0.1, up: 0.6 });
        }
      }
      this.t += on ? 0 : dt;
      if (this.t > (this.o.time ?? 40)) this.thaw(game);
      return;
    }
    if (d > this.r || !low) return;
    if (p.element === 'ice') this.freeze(game);
    else this.tip(game, 'pond', '찰방찰방! 얼음이면 얼릴 수 있어.');
    this.stepT -= dt * this.kit.speed;
    if (this.stepT <= 0 && this.kit.speed > 1.5) {
      this.stepT = 2.2;
      game.audio.sfx('splash');
      this.water.material.uniforms.uWave.value = 0.12;
      this.kit.puff(_v.copy(p.pos).setY(this.pos.y + 0.15), [0xffffff, 0x9fe3ff], 10, { speed: 4.5, up: 0.85, size: 0.13 });
    }
  }
  slept(sec) {
    this.t += sec;
  }
  draw(dt) {
    const w = this.water.material.uniforms.uWave;
    w.value = damp(w.value, 0.02, 2, dt);
    const to = this.frozen ? 1 : 0;
    if (Math.abs(this.k - to) < 0.002) return;
    this.k = this.frozen ? Math.min(1, this.k + dt * 1.8) : Math.max(0, this.k - dt * 1.2);
    const s = Math.max(0.01, this.frozen ? back(this.k) : this.k);
    this.sheet.s.set(this.frozen ? s : 1, s, this.frozen ? s : 1);
    this.sheet.sync();
    if (!this.frozen && this.k <= 0) this.sheet.show(false);
    this.water.visible = this.k < 1;
  }
}

/** 얕은 물 원판(물가 거품 포함). 연못 하나에 드로우콜 하나 */
export function waterDisc(kit, toy, r, o = {}) {
  const g = new THREE.RingGeometry(0.01, r, 22, 5).rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  const d = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) d[i] = Math.max(0, (r - Math.hypot(p.getX(i), p.getZ(i))) * 1.1);
  g.setAttribute('aDepth', new THREE.BufferAttribute(d, 1));
  const m = new THREE.Mesh(
    g,
    makeLiquid('water', { sky: kit.level.def.theme.sky.mid, wave: 0.02, shallow: o.shallow, deep: o.deep }),
  );
  m.position.set(toy.pos.x, toy.pos.y + (o.waterY ?? 0.09), toy.pos.z);
  m.scale.setScalar(toy.s);
  m.renderOrder = 1;
  kit.level.scene.add(m);
  kit.level.cullable(m, kit.level.def.cullToy ?? 95);
  return m;
}
