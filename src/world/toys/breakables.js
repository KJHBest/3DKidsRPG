// 부수고 흔들고 건드리는 소품: 상자·항아리, 덤불, 얼음덩이, 무엇이든 말랑하게 만드는 poke
import * as THREE from 'three';
import * as M from './models.js';
import { Toy, Spring, V, TAU, back, clamp, fx } from './kit.js';
import { Baby } from './babies.js';

const SIZE = {
  crate: [0.6, 1.08],
  barrel: [0.55, 1.2],
  pot: [0.52, 1.15],
  gift: [0.58, 1.05],
  pumpkin: [0.6, 0.95],
  sandcastle: [0.72, 0.95],
  snowpile: [0.68, 0.95],
  crystal: [0.55, 1.1],
  egg: [0.5, 1.2],
  coral: [0.5, 1.0],
  candy: [0.5, 1.05],
};
const COLOR = {
  crate: 0xc98a4b,
  barrel: 0xb06f3f,
  pot: 0xe0764a,
  gift: 0xff6f9f,
  pumpkin: 0xff9234,
  sandcastle: 0xf0cf86,
  snowpile: 0xe9f7ff,
  crystal: 0x9a7bff,
  egg: 0x9fe8d2,
  coral: 0xff7f8f,
  candy: 0xff8fc8,
};

/** 부수는 상자류. 박치기·밟기·속성탄·빠른 탈것으로 와장창. 시간이 지나면 다시 생긴다 */
export class Breakable extends Toy {
  constructor(kit, o) {
    const look = o.look ?? 'crate';
    const [r, h] = SIZE[look] ?? [o.r ?? 0.6, o.h ?? 1];
    super(kit, o, { size: 1, aimY: h * 0.5 });
    this.look = look;
    this.r = (o.r ?? r) * this.s;
    this.h = (o.h ?? h) * this.s;
    this.color = o.color ?? COLOR[look] ?? 0xc98a4b;
    this.reacts = ['bump', 'fire', 'water', 'ice'];
    this.reach = this.r + 0.55;
    this.active = true;
    const geo = o.geo ?? kit.geo(`brk-${look}-${this.color}`, () => M.BREAK[look](this.color));
    this.body = this.part(geo);
    this.bits = o.bits ?? kit.geo(`bits-${look}-${this.color}`, () => (M.CHUNKS_OF[look] ?? M.CHUNKS_OF.crate)(this.color));
    const round = look !== 'crate' && look !== 'gift';
    const g = round ? new THREE.CylinderGeometry(r * 0.94, r, h, 9) : new THREE.BoxGeometry(r * 1.85, h, r * 1.85);
    this.col = this.solid(
      o.geo && o.r ? new THREE.CylinderGeometry(o.r, o.r, o.h ?? 1, 9).translate(0, (o.h ?? 1) / 2, 0) : g.translate(0, h / 2, 0),
    );
    this.wob = new Spring(260, 13);
    this.t = 0;
  }
  onContact(p, n) {
    if (!this.active) return;
    if (n.y > 0.5) {
      if (this.kit.pv.y < -5) {
        this.smash(p.game);
        p.launch(9.5);
      }
    } else if (this.kit.speed > 9.5) this.smash(p.game);
    else {
      if (this.kit.speed > 3 && this.wob.x === 0) this.wob.v = 1.6;
      this.tip(p.game, 'break', '콩! 박치기로 부숴볼까?');
    }
  }
  /** 굴러온 공에 맞음 */
  onBall(ball, speed) {
    if (this.active && speed > 5) this.smash(this.kit.game);
  }
  hit(el, game) {
    this.smash(game);
  }
  signal(game) {
    this.smash(game);
  }
  smash(game) {
    if (!this.active) return;
    this.active = false;
    this.col.enabled = false;
    this.body.show(false);
    this.t = 0;
    game.audio.sfx('crate');
    this.kit.shatter(this.bits, this.aim, this.pos.y, 9, { size: this.s });
    this.kit.puff(this.aim, [0xffffff, M.mix(this.color, 0xffffff, 0.5)], 12, { speed: 5, size: 0.2 });
    if (this.kit.speed > 6 || game.player.pos.distanceTo(this.pos) < 3) game.camera.shake = Math.max(game.camera.shake, 0.22);
    this.finish(game, { coins: this.o.coins ?? 2, again: 1 });
  }
  sim(dt, game) {
    if (this.active || this.o.respawn === false) return;
    this.t += dt;
    if (this.t < (this.o.respawn ?? 45) || this.flat(game.player.pos) < 7 + this.r) return;
    this.active = true;
    this.col.enabled = true;
    this.body.show(true);
    this.grow = 0;
  }
  slept(sec) {
    this.t += sec;
  }
  draw(dt) {
    if (this.grow < 1) {
      this.grow = Math.min(1, this.grow + dt * 2.6);
      this.body.s.setScalar(Math.max(0.01, back(this.grow)));
      this.body.sync();
    } else if (this.wob.step(dt)) {
      this.body.s.set(1 + this.wob.x, 1 - this.wob.x, 1 + this.wob.x);
      this.body.r.z = this.wob.x * 0.5;
      this.body.sync();
    }
  }
}

/** 덤불: 지나가면 부스럭 흔들리고, 가끔 코인이 숨어 있다 */
export class Bush extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 1.2, aimY: 0.5 });
    const c = o.color ?? 0x4fbf57;
    const seed = (Math.abs(Math.round(o.x * 7 + o.z * 13)) % 4) + 1;
    const berry = o.berry === undefined ? 0xff6f8f : o.berry;
    this.leafy = this.part(
      o.geo ??
        kit.geo(`bush-${c}-${o.top}-${berry}-${o.flowers}-${seed}`, () =>
          M.bush({ color: c, top: o.top, berry, seed, flowers: o.flowers }),
        ),
    );
    this.leaf = kit.geo(`leaf-${c}`, () => M.CHUNK.leaf(M.mix(c, 0xffffff, 0.15)));
    this.reacts = ['bump', 'fire', 'water', 'ice'];
    this.active = true;
    this.reach = 1.1 * this.s;
    this.r = (o.r ?? 0.95) * this.s;
    this.a = new Spring(120, 5);
    this.b = new Spring(120, 5);
    this.q = new Spring(200, 8);
    this.cool = 0;
    // 덤불 셋 중 하나쯤에 코인이 숨어 있다(자리마다 정해져 있음)
    this.luck = o.coins ?? (kit.b.LP.rng(Math.round(o.x * 31 + o.z * 17) >>> 0)() < 0.38 ? 2 : 0);
  }
  rustle(game, dx, dz, k = 1) {
    this.a.v += dx * k;
    this.b.v += dz * k;
    this.q.v -= 2.4 * Math.min(1, k);
    if (this.cool > 0) return;
    this.cool = 0.32;
    game.audio.sfx('rustle');
    this.kit.shatter(this.leaf, this.aim, this.pos.y, 3, { speed: 2.5, gravity: 5, drag: 2, up: 0.7 });
    if (this.first && (this.luck || this.o.quest || this.o.onDone)) this.finish(game, { coins: this.luck, again: 0 });
  }
  sim(dt, game) {
    this.cool -= dt;
    const p = game.player;
    const d = this.flat(p.pos);
    if (d > this.r + 0.45 || !this.level_(p, -1, 1.4 * this.s) || this.kit.speed < 1.2) return;
    this.rustle(game, p.vel.x * dt * 3.2, p.vel.z * dt * 3.2, 1);
  }
  hit(el, game) {
    const a = game.player.facing;
    this.rustle(game, Math.sin(a) * 5, Math.cos(a) * 5, 1);
  }
  onShout() {
    this.a.v += fx(-2, 2);
    this.q.v -= 2;
  }
  draw(dt) {
    const m = this.a.step(dt) | this.b.step(dt) | this.q.step(dt);
    if (!m) return;
    const c = Math.cos(-this.ry);
    const s = Math.sin(-this.ry);
    const x = clamp(this.a.x, -0.5, 0.5);
    const z = clamp(this.b.x, -0.5, 0.5);
    this.leafy.r.z = -(x * c + z * s);
    this.leafy.r.x = z * c - x * s;
    const q = clamp(this.q.x, -0.35, 0.35);
    this.leafy.s.set(1 - q * 0.6, 1 + q, 1 - q * 0.6);
    this.leafy.sync();
  }
}

/** 얼음덩이: 불로 녹이면 안에 든 것이 나온다. inside: 'coins' | 'chest' | 'baby' */
export class IceBlock extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 1.5, aimY: 0.8 });
    this.w = 1.5;
    this.reacts = ['fire'];
    this.active = true;
    this.reach = 1.35 * this.s;
    this.ice = this.part(
      kit.geo('iceblock', () => M.iceBlock(this.w)),
      'ice',
    );
    this.cap = o.snow === false ? null : this.part(kit.geo('icecap', () => M.snowCap(this.w)));
    this.col = this.solid(new THREE.BoxGeometry(1.5, 1.5, 1.5).translate(0, 0.75, 0));
    this.hp = 1;
    this.t = 0;
    this.shake = new Spring(300, 10);
    this.inside = o.inside ?? 'coins';
    if (this.inside === 'baby') {
      this.baby = kit.add(
        new Baby(kit, {
          ...o,
          id: undefined,
          link: undefined,
          onDone: o.onBaby,
          y: o.y + 0.25 * this.s,
          quest: o.babyQuest,
          frozen: true,
        }),
      );
    } else if (this.inside === 'chest') this.gift = this.part(kit.geo('minichest', M.miniChest), 'std', { y: 0.3 });
    else this.gift = this.part(kit.geo('coin'), 'glow', { y: 0.75, s: 1.7 });
  }
  onContact(p) {
    if (this.active && p.element === 'fire') this.warm = 0.12;
    else if (this.active) {
      if (this.kit.speed > 4 && !this.shake.x) this.shake.v = 1.2;
      this.tip(p.game, 'iceblock', '얼음 속에 뭐가 있어! 불로 녹이자.');
    }
  }
  hit(el, game) {
    this.hp -= 0.5;
    this.shake.v = 2.5;
    game.audio.sfx('gate_hit');
    this.steam(game, 10);
    if (this.hp <= 0.01) this.melt(game);
  }
  signal(game) {
    this.melt(game);
  }
  steam(game, n) {
    this.kit.puff(this.aim, [0xffffff, 0xbfefff], n, { radius: 0.7, speed: 2.4, gravity: 4, size: 0.26, grow: 1 });
  }
  melt(game) {
    if (!this.active) return;
    this.active = false;
    this.col.enabled = false;
    this.t = 0;
    game.audio.sfx('melt');
    this.steam(game, 26);
    this.kit.puff(this.aim, [0x8fdcff, 0xffffff], 20, { speed: 6 });
    this.baby?.free(game);
    this.finish(game, { coins: this.o.coins ?? (this.inside === 'chest' ? 10 : 5), again: 2 });
  }
  sim(dt, game) {
    if (this.active) {
      if (this.warm > 0) {
        this.warm -= dt;
        this.hp -= dt * 1.5;
        if (this.hp <= 0) this.melt(game);
      }
      return;
    }
    this.t += dt;
    if (this.inside === 'baby' || this.o.respawn === false || this.t < (this.o.respawn ?? 60) || this.flat(game.player.pos) < 8)
      return;
    this.active = true;
    this.hp = 1;
    this.col.enabled = true;
    this.t = -1;
    for (const p of this.parts) {
      p.show(true);
      p.s.setScalar(p === this.gift && this.inside === 'coins' ? 1.7 : 1);
      p.sync();
    }
  }
  slept(sec) {
    if (!this.active) this.t += sec;
  }
  draw(dt, t) {
    if (this.active) {
      if (this.gift && this.inside === 'coins') {
        this.gift.r.y = t * 1.4;
        this.gift.sync();
      }
      const wob = this.shake.step(dt);
      const h = 0.72 + 0.28 * Math.max(0, this.hp);
      if (!wob && Math.abs(this.ice.s.y - h) < 0.005) return;
      this.ice.s.y += (h - this.ice.s.y) * Math.min(1, dt * 9);
      this.ice.p.x = this.shake.x * 0.3;
      this.ice.sync();
      if (this.cap) {
        this.cap.s.setScalar(Math.max(0.01, this.hp));
        this.cap.p.y = (this.ice.s.y - 1) * 1.4;
        this.cap.sync();
      }
      return;
    }
    if (this.t > 1.1) return;
    const k = clamp(1 - this.t * 1.6);
    this.ice.s.set(0.6 + 0.4 * k, Math.max(0.01, this.ice.s.y * (1 - dt * 6)), 0.6 + 0.4 * k);
    this.ice.sync();
    if (k <= 0) this.ice.show(false);
    this.cap?.show(false);
    if (this.gift) {
      // 안에 있던 것이 폴짝 튀어나왔다가 코인이 되어 흩어진다
      const u = clamp(this.t / 0.8);
      this.gift.p.y = 0.4 + Math.sin(u * Math.PI) * 1.6;
      this.gift.r.y += dt * 12;
      this.gift.s.setScalar(Math.max(0.01, (1 + 0.5 * Math.sin(u * Math.PI)) * (1 - u ** 4)));
      this.gift.sync();
      if (u >= 1) this.gift.show(false);
    }
  }
}

/**
 * 무엇이든 말랑하게: 이미 있는 모양(geo)을 건드리면 반응하게 만든다.
 * react: 'squash'(꾹) | 'sway'(흔들) | 'spin'(빙글) | 'hop'(폴짝)
 */
export class Poke extends Toy {
  constructor(kit, o) {
    const bb = new THREE.Box3().setFromBufferAttribute(o.geo.attributes.position);
    super(kit, o, { size: bb.getSize(V()).length() / 2, aimY: Math.min(1.4, bb.max.y * 0.5) });
    this.r = (o.r ?? Math.max(bb.max.x, bb.max.z) * 0.8) * this.s;
    this.h = (o.h ?? bb.max.y) * this.s;
    this.reacts = ['bump', 'fire', 'water', 'ice'];
    this.active = true;
    this.reach = this.r + 0.5;
    this.body = this.part(o.geo, o.mat ?? 'std');
    if (o.collide)
      this.col = this.solid(
        new THREE.CylinderGeometry(this.r * 0.9, this.r, this.h, 9)
          .translate(0, this.h / 2, 0)
          .scale(1 / this.s, 1 / this.s, 1 / this.s),
      );
    this.react = o.react ?? 'squash';
    this.w = new Spring(this.react === 'sway' ? 60 : 170, this.react === 'sway' ? 3 : 7);
    this.dir = 0;
    this.spin = 0;
    this.cool = 0;
  }
  onContact(p, n) {
    if (n.y > 0.5 && this.kit.pv.y < -3) {
      this.poke(p.game, 1.3);
      if (this.o.bounce) p.launch(this.o.bounce);
    } else if (this.kit.speed > 2) this.poke(p.game, 0.8);
  }
  hit(el, game) {
    this.poke(game, 1.3);
  }
  signal(game) {
    this.poke(game, 1.3);
  }
  onShout(game) {
    this.w.v += 1.5;
  }
  poke(game, k) {
    if (this.cool > 0) return;
    this.cool = 0.45;
    const p = game.player.pos;
    this.dir = Math.atan2(this.pos.x - p.x, this.pos.z - p.z);
    this.w.v += { squash: -4.2, sway: 2.4, spin: 1, hop: 4 }[this.react] * k;
    if (this.react === 'spin') this.spin = Math.min(16, this.spin + 9);
    game.audio.sfx(this.o.sfx ?? 'squeak', this.o.n != null ? { n: this.o.n } : undefined);
    if (this.o.colors) this.kit.puff(this.aim, this.o.colors, 8, { speed: 3.5 });
    if (this.first) this.finish(game, { coins: this.o.coins ?? 0, again: 0 });
    else this.o.onPoke?.(game, this);
  }
  sim(dt, game) {
    this.cool -= dt;
    if (this.col) return;
    const p = game.player;
    const inside = this.flat(p.pos) < this.r + 0.35 && this.level_(p, -0.8, this.h);
    if (inside && !this.was && this.kit.speed > 1) this.poke(game, 1);
    this.was = inside;
  }
  draw(dt) {
    const m = this.w.step(dt);
    if (this.spin > 0.05) {
      this.spin *= Math.exp(-1.3 * dt);
      this.body.r.y = (this.body.r.y + this.spin * dt) % TAU;
    } else if (!m) return;
    const x = clamp(this.w.x, -0.45, 0.45);
    if (this.react === 'sway') {
      const a = this.dir - this.ry;
      this.body.r.x = Math.cos(a) * x * 0.9;
      this.body.r.z = -Math.sin(a) * x * 0.9;
    } else if (this.react === 'hop') this.body.p.y = Math.abs(x) * 2.4;
    else this.body.s.set(1 - x * 0.6, 1 + x, 1 - x * 0.6);
    this.body.sync();
  }
}
