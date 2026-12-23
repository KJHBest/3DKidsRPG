// 연꽃잎 건반: 밟을 때마다 다음 음이 나고, 모두 울리면 큰 연꽃이 활짝 핀다
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { glowSprite } from '../../gfx/materials.js';
import { P, TAU, blade } from './shape.js';
import { lilyPad } from './blooms.js';
import { Thing, V, party } from './kit.js';

const TUNE = [0, 2, 4, 5, 7, 6, 7, 9, 11, 12];

/** 물 위에 뜬 연잎 하나. 밟으면 꾹 내려갔다 올라온다. onStep(game, pad) */
export class Pad extends Thing {
  constructor(b, o) {
    super(b, o.x, o.y ?? 0.32, o.z, 3);
    this.o = o;
    this.r = o.r ?? 1.9;
    this.dip = 0;
    this.v = 0;
    this.on = false;
    this.lit = 0;
    this.top = new THREE.Group();
    this.top.rotation.y = o.ry ?? 0;
    this.g.add(this.top);
    this.top.add(b.mesh(o.geo ?? lilyPad({ r: this.r, seed: 2, flower: null }), 'std', false));
    if (o.note != null || o.glow) {
      this.halo = glowSprite(0xfff3a0, this.r * 3, 0);
      this.halo.position.y = 0.5;
      this.g.add(this.halo);
    }
    b.level.physics.addDynamic(
      new THREE.CylinderGeometry(this.r, this.r * 0.8, 0.5, 12).translate(0, -0.22, 0),
      this.top,
      { entity: this },
    );
    b.entity(this);
  }
  onContact(p, n) {
    if (n.y < 0.5) return;
    this.stood = this.level.time;
    // 물에 빠지면 처음 자리가 아니라 마지막으로 밟은 잎으로 돌아온다
    p.safe = [V(this.pos.x, this.pos.y + p.radius + 0.3, this.pos.z)];
    if (this.on) return;
    this.on = true;
    this.v = -3.4;
    p.game.audio.sfx('floe');
    p.game.particles.burst({
      pos: V(this.pos.x, 0.2, this.pos.z),
      colors: [0xffffff, 0x9fe6ff],
      count: 8,
      speed: 3,
      up: 0.6,
      size: 0.12,
      radius: this.r,
    });
    this.o.onStep?.(p.game, this);
  }
  step(dt) {
    if (this.on && this.level.time - this.stood > 0.25) this.on = false;
    const want = this.on ? -0.16 : 0;
    this.v += ((want - this.dip) * 60 - this.v * 7) * dt;
    this.dip += this.v * dt;
    this.top.position.y = this.dip;
  }
  update(dt, t) {
    this.top.rotation.x = Math.sin(t * 1.1 + this.pos.x) * 0.02;
    if (!this.halo) return;
    if (this.o.glow) {
      const k = this.call ? Math.abs(Math.sin(t * 3.6)) : 0;
      this.top.position.y = this.dip + k * 0.16;
      this.halo.material.opacity = this.call ? 0.35 + k * 0.4 : 0;
      return;
    }
    this.lit = Math.max(this.o.done?.() ? 0.25 : 0, this.lit - dt * 0.8);
    this.halo.material.opacity = 0.1 + this.lit * 0.7;
  }
}

/** 지금 밟은 잎에서 가장 가까운 '아직 자는 개구리'까지의 길을 찾아, 다음에 밟을 잎 하나만 통통 튀며 빛나게 한다 */
export class LilyGuide {
  constructor(b, choir, pads) {
    Object.assign(this, { choir, pads, now: null, key: '', cull: false });
    const near = (p, q) => Math.hypot(p.pos.x - q.pos.x, p.pos.z - q.pos.z) - p.r - q.r < 3.6;
    this.links = pads.map((p) => pads.filter((q) => q !== p && near(p, q)));
    b.entity(this);
  }
  /** 이 잎 위에서 자고 있는 개구리가 있나 */
  _asleep(pad) {
    return this.choir.frogs.some((f) => !f.sing && Math.hypot(f.pos.x - pad.pos.x, f.pos.z - pad.pos.z) < 1);
  }
  _next(from) {
    const back = new Map([[from, null]]);
    const queue = [from];
    while (queue.length) {
      const p = queue.shift();
      if (p !== from && this._asleep(p)) {
        let step = p;
        while (back.get(step) !== from) step = back.get(step);
        return step;
      }
      for (const q of this.links[this.pads.indexOf(p)]) if (!back.has(q)) back.set(q, p) && queue.push(q);
    }
    return null;
  }
  step() {
    const on = this.pads.find((p) => p.on);
    if (on) this.now = on;
    const key = this.pads.indexOf(this.now) + '|' + this.choir.n;
    if (key === this.key) return;
    this.key = key;
    const next = this.now && this.choir.n < 5 ? this._next(this.now) : null;
    for (const p of this.pads) p.call = p === next;
  }
}

/** pads: [[x, z], ...] 순서대로 한 음씩. 다 밟으면 onDone(game) */
export function lilyPiano(b, pads, onDone) {
  const rung = new Set();
  const looks = [0, 1, 2, 3].map((i) => lilyPad({ r: 1.95, seed: i + 1, flower: null }));
  pads.forEach(([x, z], i) => {
    new Pad(b, {
      x,
      z,
      geo: looks[i % 4],
      ry: i * 1.3,
      note: i,
      done: () => rung.size >= pads.length,
      onStep(game, pad) {
        pad.lit = 1;
        game.audio.sfx('note', { n: TUNE[i % TUNE.length] });
        if (rung.has(i)) return;
        rung.add(i);
        const left = pads.length - rung.size;
        if (left) game.hint('piano', '연꽃잎 건반이야! 잎을 모두 밟아서 노래를 완성해 봐.');
        else onDone(game);
      },
    });
  });
}

/** 봉오리였다가 노래를 들으면 피는 커다란 연꽃 */
export class GiantLotus extends Thing {
  constructor(b, o) {
    super(b, o.x, null, o.z, 9);
    this.k = 0;
    this.open = false;
    this.petals = [];
    const make = (len, w, c, top) =>
      blade({ len, w, arch: 0.5, droop: 0.2, fold: 0.5, seg: 5, tipPow: 0.7, color: c, top });
    const looks = [make(5.2, 1.5, P.magenta, 0xffd0e6), make(4.2, 1.25, 0xf07ab0, 0xffe6f2)];
    for (let l = 0; l < 2; l++) {
      for (let i = 0; i < 8; i++) {
        const hub = new THREE.Group();
        hub.rotation.y = ((i + l * 0.5) / 8) * TAU;
        hub.position.y = 0.3 + l * 0.15;
        const m = b.mesh(looks[l], 'foliage', l === 0);
        m.position.z = 0.7 - l * 0.2;
        hub.add(m);
        this.g.add(hub);
        this.petals.push({ m, l });
      }
    }
    this.mesh(LP.merge([LP.cyl(1.7, 1.3, 0.45, 12, 0xffd24d, { top: 0xfff0a0 }), LP.cyl(3.2, 3.6, 0.2, 14, 0x3f9f68)]));
    b.level.physics.addStatic(
      new THREE.CylinderGeometry(1.7, 1.9, 0.5, 12).translate(this.pos.x, this.pos.y + 0.22, this.pos.z),
    );
    this.shell = b.level.physics.addDynamic(new THREE.CylinderGeometry(1.4, 2.4, 5, 10).translate(0, 2.4, 0), this.g, {
      entity: this,
    });
    this.bend(0);
  }
  onContact(p) {
    if (!this.open) p.game.hint('lotus', '별이 봉오리 안에서 반짝여! 연꽃잎 건반을 모두 밟으면 필 거야.');
  }
  bend(k) {
    for (const { m, l } of this.petals) m.rotation.x = LP.lerp(-1.32, -0.42 - l * 0.34, k);
  }
  bloom(game) {
    if (this.open) return;
    this.open = true;
    this.shell.enabled = false;
    game.audio.sfx('win');
    game.toast('노래가 완성됐다! 큰 연꽃이 활짝!');
    party(game, V(this.pos.x, this.pos.y + 3, this.pos.z), 70);
    game.showSpot?.(V(this.pos.x, this.pos.y + 2, this.pos.z), -Math.PI / 2);
  }
  update(dt, t) {
    if (this.open && this.k < 1) this.k = Math.min(1, this.k + dt * 0.7);
    const e = LP.smooth(0, 1, this.k);
    this.bend(e + Math.sin(t * 1.4) * 0.015);
  }
}
