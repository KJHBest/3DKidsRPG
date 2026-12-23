// 얼리는 용암 폭포: 평소에는 뜨거운 용암이 흐르지만, 얼음이 닿으면 굳어서 올라갈 수 있는 계단이 된다
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { Toy, damp, back } from '../../../world/toys/kit.js';
import { lavaStreams } from '../fx.js';
import { C } from '../palette.js';

const HOLD = 32; // 얼어 있는 시간(초)

/** o: { x, z(폭포 발치), ry(흘러나오는 쪽), h(높이), w, steps } — 계단은 발치에서 절벽 쪽으로 오른다 */
export class FreezeFall extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 7, aimY: 1.2 });
    this.reacts = ['ice', 'bump', 'fire', 'water'];
    this.active = true;
    this.reach = 2.6;
    this.h = o.h;
    this.w = o.w ?? 5;
    this.left = 0;
    const n = (this.n = o.steps ?? Math.ceil(this.h / 1.35));
    const run = o.run ?? 1.7;
    // 절벽을 타고 흘러 발치까지 내려오는 용암
    const pts = [-n * run - 1, -n * run * 0.6, -n * run * 0.25, 1.6].map((z, i) => {
      const w = this.toWorld((i % 2) * 0.4, 0, z);
      return [w.x, w.z];
    });
    this.fall = lavaStreams(kit.b, [{ pts, w: this.w + 1 }]);
    this.steps = [];
    for (let i = 0; i < n; i++) {
      const y = (this.h * (i + 1)) / n;
      const geo = kit.geo(`froststep-${y.toFixed(1)}-${this.w}`, () => step(this.w, y, run));
      const p = this.part(geo, 'std', { z: -i * run });
      const c = this.solid(new THREE.BoxGeometry(this.w, y, run + 0.3).translate(0, y / 2, 0), { z: -i * run });
      p.show(false);
      c.enabled = false;
      this.steps.push({ p, c, k: 0 });
    }
    this.gl = this.halo(0xff8a3a, 7, 0.3, { y: 1.4 });
  }
  hit(el, game) {
    if (el === 'ice') this.freeze(game);
    else this.tip(game, 'freezefall', '용암 폭포야! 얼음으로 얼리면 계단이 될 것 같아.');
  }
  sim(dt, game) {
    const p = game.player;
    const l = this.toLocal(p.pos);
    const touch = Math.abs(l.x) < this.w / 2 + 0.6 && l.z < 2 && l.z > -1 && l.y < 3 && l.y > -1;
    if (this.left <= 0 && touch) this.hit(p.element ?? 'bump', game);
    if (this.left <= 0) return;
    this.left -= dt;
    // 위에 서 있는 동안에는 녹지 않는다
    const riding = this.steps.some((s) => p.ground === s.c);
    if (this.left <= 0 && riding) this.left = 1;
    if (this.left <= 0) this.melt(game);
  }
  freeze(game) {
    this.left = HOLD;
    if (this.steps[0].c.enabled) return;
    this.fall.visible = false;
    game.audio.sfx('freeze');
    this.steps.forEach((s, i) => {
      s.k = -i * 0.12;
      s.c.enabled = true;
      s.p.show(true);
    });
    this.kit.puff(this.aim, [0xffffff, 0x9fe6ff, 0xd8f6ff], 44, { speed: 7, radius: 2, size: 0.22, glow: 1.5 });
    this.gl.color.set(0x9fe6ff);
    game.toast('꽁꽁! 용암이 계단이 됐어!');
    this.finish(game, { coins: this.o.coins ?? 5, again: 0 });
  }
  melt(game) {
    this.fall.visible = true;
    game.audio.sfx('sizzle');
    this.gl.color.set(0xff8a3a);
    for (const s of this.steps) {
      s.c.enabled = false;
      s.p.show(false);
    }
  }
  draw(dt, t) {
    this.gl.a = damp(this.gl.a, 0.3 + Math.sin(t * 3) * 0.05, 4, dt);
    if (this.left <= 0) return;
    const shiver = this.left < 5 ? Math.sin(t * 30) * 0.05 : 0;
    for (const s of this.steps) {
      s.k = Math.min(1, s.k + dt * 3);
      s.p.s.set(1, Math.max(0.02, back(Math.max(0, s.k))), 1);
      s.p.p.x = shiver;
      s.p.sync();
    }
  }
}
function step(w, h, run) {
  const parts = [LP.box(w, h - 0.22, run + 0.3, C.basaltDark, { top: 0x8fb4e8, jitter: 0.09 })];
  parts.push(LP.bevelBox(w + 0.2, 0.3, run + 0.4, 0.08, 0xdaf6ff).translate(0, h - 0.29, 0));
  for (let i = 0; i < 4; i++) {
    const len = 0.5 + (i % 3) * 0.35;
    const icicle = LP.cone(0.14, len, 5, 0xbdeeff).rotateX(Math.PI);
    parts.push(LP.place(icicle, { x: (i - 1.5) * w * 0.27, y: h - 0.2, z: run / 2 + 0.16 }));
  }
  return LP.merge(parts);
}
