// 뛰고 두드리는 소품: 트램펄린, 실로폰·피아노 발판, 북, 종
import * as THREE from 'three';
import * as M from './models.js';
import { Toy, Spring, V, clamp, RAINBOW, slab, disc } from './kit.js';

const _v = V();

/** 트램펄린: 이어서 뛸수록 더 높이 */
export class Trampoline extends Toy {
  constructor(kit, o) {
    const r = o.r ?? 2;
    super(kit, o, { size: r + 1 });
    this.r = r * this.s;
    this.power = o.power ?? 15;
    this.max = o.max ?? this.power + 6;
    this.part(kit.geo(`tramp-${r}-${o.color}-${o.trim}`, () => M.trampFrame(r, o.color, o.trim)));
    this.skin = this.part(
      kit.geo(`skin-${r}-${o.skin}`, () => M.trampSkin(r, o.skin)),
      'std',
      { y: 0.52 },
    );
    this.solid(disc(r * 0.94, 0.5, 0.75, 16));
    this.w = new Spring(210, 8);
    this.combo = 0;
    this.since = 9;
    this.draw(0.016);
  }
  onContact(p, n) {
    if (n.y < 0.5 || p.vel.y > 0.5 || this.flat(p.pos) > this.r) return;
    this.combo = this.since < 2.6 ? Math.min(this.combo + 1, 4) : 0;
    this.since = 0;
    const v = Math.min(this.max, this.power + this.combo * 2);
    p.launch(v);
    this.w.v = -6 - this.combo;
    const game = p.game;
    game.audio.sfx('bounce');
    this.kit.note(this.combo * 2 + 3);
    this.kit.puff(_v.copy(this.pos).setY(this.pos.y + 0.6), [0xffffff, 0xffe066, 0x8fe3ff], 10 + this.combo * 4, {
      speed: 5 + this.combo,
      up: 0.7,
    });
    if (this.combo === 1) this.tip(game, 'tramp', '계속 뛰면 더 높이 올라가!');
    if (this.combo === 3) {
      game.player.model.emote('happy');
      this.finish(game, { coins: this.o.coins ?? 5, again: 0 });
    }
  }
  sim(dt) {
    this.since += dt;
  }
  draw(dt) {
    if (!this.w.step(dt) && this.rest) return;
    this.rest = this.w.x === 0;
    this.skin.s.y = clamp(0.1 - this.w.x * 1.6, -0.35, 0.62);
    this.skin.sync();
  }
}

/** 멜로디: 발판 번호(0부터) 순서 */
export const SONG = {
  arp: [0, 2, 4, 7, 4, 7],
  up: [0, 1, 2, 3, 4, 5, 6, 7],
  star: [0, 4, 5, 4, 3, 2, 1, 0],
  bell: [4, 5, 4, 2, 4, 2, 1],
};
/** 실로폰(무지개 막대) / 피아노 발판. 밟으면 소리, 음표가 뜬 발판을 차례로 밟으면 보상 */
export class Tiles extends Toy {
  constructor(kit, o) {
    const n = o.n ?? 8;
    const tw = o.tileW ?? 1.3;
    const L = o.len ?? 2.8;
    super(kit, o, { size: (n * tw) / 2 + 1 });
    this.n = n;
    this.tw = tw;
    this.L = L;
    this.look = o.look ?? 'xylophone';
    const W = n * tw;
    const piano = this.look === 'piano';
    this.part(
      kit.geo(`tilebase-${this.look}-${n}-${tw}-${L}`, () => {
        const LP = kit.b.LP;
        const base = LP.bevelBox(W + 0.5, 0.14, L + 0.5, 0.05, piano ? 0x4a4380 : 0xb5723c);
        if (!piano) return base;
        const black = [];
        for (let i = 0; i < n - 1; i++)
          if (![2, 6].includes(i % 7))
            black.push(LP.bevelBox(tw * 0.5, 0.2, L * 0.5, 0.05, 0x2f2850).translate((i + 1 - n / 2) * tw, 0.13, -L * 0.28));
        return LP.merge([base, ...black]);
      }),
    );
    this.keys = [];
    for (let i = 0; i < n; i++) {
      const len = piano ? L : L * (1 - (i / n) * 0.42);
      const c = piano ? 0xfffaf2 : (o.colors ?? RAINBOW)[i % (o.colors ?? RAINBOW).length];
      const part = this.part(
        kit.geo(`key-${piano ? 'p' : i + '-' + n}-${tw}-${L}-${c}`, () => {
          const LP = kit.b.LP;
          const k = LP.bevelBox(tw * 0.9, 0.14, len, 0.05, c, { jitter: 0.02 });
          if (piano) return k;
          return LP.merge([k, ...[-1, 1].map((s) => LP.cyl(0.07, 0.07, 0.05, 6, 0xffffff).translate(0, 0.13, s * len * 0.38))]);
        }),
        'std',
        { x: (i + 0.5 - n / 2) * tw, y: 0.12 },
      );
      this.keys.push({ part, k: 0, len });
    }
    this.solid(slab(W, 0.24, L, 0.55));
    this.song = typeof o.song === 'string' ? SONG[o.song] : (o.song ?? SONG.arp);
    this.song = this.song.map((i) => i % n);
    this.i = 0;
    this.on = -1;
    this.cue = this.part(
      kit.geo('notemark', () => M.noteMark(0xffe066)),
      'glow',
      { s: 1.2 },
    );
    this.demo = null;
    this.rest = 0;
  }
  press(i, game, byPlayer) {
    const k = this.keys[i];
    k.k = 1;
    this.kit.note(i + (this.o.pitch ?? 0));
    const p = this.toWorld((i + 0.5 - this.n / 2) * this.tw, 0.4, byPlayer ? this.lz : 0);
    this.kit.puff(p, [0xffffff, (this.o.colors ?? RAINBOW)[i % 8]], 7, { speed: 3.5, up: 0.9, size: 0.13 });
    if (!byPlayer || i !== this.song[this.i]) return;
    this.i++;
    if (this.i < this.song.length) return;
    // 다 맞히면 발판이 스스로 한 번 연주해 준다
    this.i = 0;
    this.demo = { t: -0.5, i: 0 };
    game.audio.sfx('win');
    this.kit.party(this.aim);
    game.player.model.emote('star');
    this.finish(game, { coins: this.o.coins ?? 8, again: 2 });
    game.toast('와, 멋진 연주야!');
  }
  signal() {
    this.demo = { t: 0, i: 0 };
  }
  sim(dt, game) {
    if (this.demo) {
      const d = this.demo;
      d.t += dt;
      if (d.t >= d.i * 0.26) {
        this.press(this.song[d.i], game, false);
        if (++d.i >= this.song.length) this.demo = null;
      }
    }
    const p = game.player;
    if (!p.onGround || p.vehicle || p.state !== 'play') {
      this.on = -1;
      return;
    }
    const l = this.toLocal(p.pos);
    const i = Math.floor(l.x / this.tw + this.n / 2);
    this.lz = l.z;
    if (i < 0 || i >= this.n || Math.abs(l.z) > this.L / 2 + 0.1 || l.y > 1.4 || l.y < 0) {
      this.on = -1;
      return;
    }
    if (i === this.on) return;
    this.on = i;
    this.press(i, game, true);
    this.tip(game, 'tiles', '음표를 따라 폴짝! 노래가 돼.');
  }
  draw(dt, t) {
    for (let i = 0; i < this.n; i++) {
      const k = this.keys[i];
      if (k.k <= 0) continue;
      k.k = this.on === i ? Math.max(0.35, k.k - dt * 2.4) : Math.max(0, k.k - dt * 3);
      k.part.p.y = 0.12 - 0.08 * Math.min(1, k.k * 1.6);
      k.part.tint(0xffffff, 1 + k.k * 0.55).sync();
    }
    const i = this.song[this.i];
    this.cue.p.set((i + 0.5 - this.n / 2) * this.tw, 1.15 + Math.abs(Math.sin(t * 3.4)) * 0.35, 0);
    this.cue.r.y = t * 2;
    this.cue.s.setScalar(this.demo ? 0.01 : 1.2);
    this.cue.sync();
  }
}

/** 북: 위에서 뛰면 둥! 튀어 오르고 옆을 치면 울린다 */
export class Drum extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 1.6, aimY: 0.7 });
    this.reacts = ['bump', 'fire', 'water', 'ice'];
    this.active = true;
    this.reach = 1.6 * this.s;
    this.body = this.part(kit.geo(`drum-${o.color}-${o.trim}`, () => M.drumBody(o.color, o.trim)));
    this.skin = this.part(
      kit.geo('drumskin', () => M.drumSkin()),
      'std',
      { y: 0.98 },
    );
    this.solid(new THREE.CylinderGeometry(1.02, 1.02, 1.06, 14).translate(0, 0.53, 0));
    this.w = new Spring(420, 11);
    this.hits = 0;
    this.cool = 0;
  }
  onContact(p, n) {
    if (n.y > 0.5 && p.vel.y <= 0.5) {
      p.launch(this.o.power ?? 12);
      this.beat(p.game, 1);
    }
  }
  hit(el, game) {
    this.beat(game, 0.8);
  }
  onBall(b, speed) {
    this.beat(this.kit.game, Math.min(1, speed / 8));
  }
  signal(game) {
    this.beat(game, 1);
  }
  beat(game, k) {
    if (this.cool > 0) return;
    this.cool = 0.12;
    this.w.v = -7 * k;
    this.hits++;
    game.audio.sfx('drum', { n: this.o.n ?? 0, v: k });
    this.kit.puff(_v.copy(this.pos).setY(this.pos.y + 1.1 * this.s), [0xffffff, 0xffe066], 12, {
      speed: 5,
      up: 0.25,
      size: 0.13,
    });
    this.kit.shout(this.pos, 6);
    if (this.hits === (this.o.need ?? 3)) this.finish(game, { coins: this.o.coins ?? 3 });
    this.o.onBeat?.(game, this);
  }
  sim(dt) {
    this.cool -= dt;
  }
  draw(dt) {
    if (!this.w.step(dt)) return;
    const x = clamp(this.w.x, -0.3, 0.3);
    this.body.s.set(1 - x * 0.5, 1 + x, 1 - x * 0.5);
    this.body.sync();
    this.skin.p.y = 0.98 * (1 + x);
    this.skin.s.set(1 - x * 0.5, 1 + x * 4, 1 - x * 0.5);
    this.skin.sync();
  }
}

/** 종: 건드리면 뎅~ 크게 흔들린다 */
export class Bell extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 2, aimY: 1.7 });
    this.reacts = ['bump', 'fire', 'water', 'ice'];
    this.active = true;
    this.reach = 1.9 * this.s;
    if (o.frame !== false) this.part(kit.geo(`bellframe-${o.wood}`, () => M.bellFrame(o.wood)));
    this.body = this.part(o.geo ?? kit.geo(`bell-${o.color}`, () => M.bellBody(o.color)), 'std', { y: 2.55 });
    if (o.frame !== false) {
      const post = (x) => new THREE.CylinderGeometry(0.2, 0.24, 2.6, 7).translate(x, 1.3, 0);
      this.solid(post(-1.02));
      this.solid(post(1.02));
    }
    this.w = new Spring(24, 0.8);
    this.cool = 0;
    this.rings = 0;
  }
  hit(el, game) {
    this.ring(game, 1);
  }
  signal(game) {
    this.ring(game, 1);
  }
  onBall(b, speed) {
    this.ring(this.kit.game, 0.7);
  }
  ring(game, k) {
    if (this.cool > 0) return;
    this.cool = 0.35;
    const l = this.toLocal(game.player.pos);
    this.w.v += (l.z > 0 ? 1 : -1) * 3.6 * k;
    this.rings++;
    game.audio.sfx('bell', { n: this.o.n ?? 0 });
    const top = _v.copy(this.pos).setY(this.pos.y + 1.7 * this.s);
    this.kit.puff(top, [0xffe066, 0xffffff], 14, { speed: 5.5, gravity: -2, size: 0.12, glow: 1.8 });
    this.kit.shout(this.pos, 12);
    if (this.rings === (this.o.need ?? 1)) this.finish(game, { coins: this.o.coins ?? 3 });
    this.o.onRing?.(game, this);
  }
  sim(dt, game) {
    this.cool -= dt;
    const p = game.player;
    const l = this.toLocal(p.pos);
    if (Math.hypot(l.x, l.z) < 1 && l.y > 0 && l.y < 3.2 && (this.kit.speed > 3 || !p.onGround) && Math.abs(this.w.x) < 0.45)
      this.ring(game, 0.8);
    else if (Math.hypot(l.x, l.z) < 4) this.tip(game, 'bell', '커다란 종이야! 콩 부딪혀 봐.');
  }
  draw(dt) {
    if (!this.w.step(dt)) return;
    this.body.r.x = clamp(this.w.x, -1, 1);
    this.body.sync();
  }
}
