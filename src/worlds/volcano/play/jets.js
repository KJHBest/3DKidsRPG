// 튀어 오르는 것 둘: 하늘로 쏘아 올리는 간헐천, 밟으면 퐁 터지는 용암 방울
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { Toy, Spring, V, clamp, damp, back, disc, fx } from '../../../world/toys/kit.js';

const STEAM = [0xffffff, 0xdffaf6, 0xffe9d0];
const mouth = () => {
  const parts = [
    LP.cyl(1.9, 2.8, 0.42, 12, 0xf2e2cc, { jitter: 0.08 }),
    LP.cyl(1.95, 1.95, 0.1, 12, 0xf2a65e).translate(0, 0.38, 0),
    LP.cyl(1.45, 1.45, 0.1, 12, 0x7fe6da).translate(0, 0.44, 0),
  ];
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7;
    parts.push(
      LP.place(LP.rock(0.42, 0xe8d0b8, { seed: i }), { x: Math.cos(a) * 2.35, z: Math.sin(a) * 2.35, y: 0.1 }),
    );
  }
  return LP.merge(parts);
};
const column = () =>
  LP.merge([
    LP.cyl(0.75, 1.05, 1, 9, 0x9fece4, { top: 0xffffff }),
    LP.cyl(0.95, 0.5, 0.16, 9, 0xffffff).translate(0, 0.9, 0),
  ]);

/** 간헐천: 올라서면 잠깐 부글거리다 하늘로 쏘아 올린다. power: 솟는 속도(28 ≈ 13m) */
export class GeyserJet extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 3, aimY: 0.6 });
    this.power = o.power ?? 27;
    this.part(kit.geo('geyserjet', mouth));
    this.water = this.part(kit.geo('geysercolumn', column), 'glass', { y: 0.3 });
    this.gl = this.halo(0x9ff0e4, 4.5, 0.2, { y: 0.8 });
    this.solid(disc(1.9, 0.44, 0.9));
    this.charge = 0;
    this.blast = 0;
    this.wild = fx(2, 7);
    this.h = 0;
  }
  sim(dt, game) {
    const p = game.player;
    const on = p.onGround && !p.mounted && this.flat(p.pos) < 1.7 && this.level_(p, -0.2, 0.9);
    this.blast = Math.max(0, this.blast - dt);
    this.charge = on && this.blast <= 0 ? this.charge + dt : 0;
    if (this.charge > 0 && this.charge <= dt * 1.5) game.audio.sfx('sizzle');
    if (this.charge > 0.55) this.erupt(game, p);
    this.wild -= dt;
    if (this.wild < 0) {
      this.wild = fx(6, 11);
      this.blast = Math.max(this.blast, 0.7);
    }
  }
  erupt(game, p) {
    this.charge = 0;
    this.blast = 1.3;
    p.launch(this.power);
    p.vel.x *= 0.3;
    p.vel.z *= 0.3;
    game.audio.sfx('splash_big');
    game.audio.sfx('whoosh');
    p.model.emote('surprised');
    this.kit.puff(this.aim, STEAM, 40, { speed: 13, up: 0.95, radius: 1, size: 0.26, gravity: -14, life: 1.3 });
    this.finish(game, { coins: this.o.coins ?? 2, again: 0 });
  }
  draw(dt, t) {
    const full = this.power * 0.36;
    const goal = this.blast > 0 ? full * clamp(this.blast * 1.6) : 0.5 + this.charge * 2.2 + Math.sin(t * 5) * 0.15;
    this.h = damp(this.h, goal, this.blast > 0 ? 14 : 5, dt);
    this.water.s.set(1 + this.charge * 0.5, Math.max(0.1, this.h), 1 + this.charge * 0.5);
    this.water.r.y = t * 3;
    this.water.sync();
    this.gl.a = 0.18 + this.charge * 0.6 + this.blast * 0.2;
    if (Math.random() > dt * (this.blast > 0 ? 40 : 7)) return;
    const at = V(this.pos.x, this.pos.y + 0.5 + this.h * fx(0.6, 1), this.pos.z);
    this.kit.puff(at, STEAM, 1, { puff: true, speed: 1.4, gravity: 2.5, size: 0.35, grow: 1.4, life: 1.3, glow: 1 });
  }
}

const blob = () => {
  const g = LP.paint(new THREE.IcosahedronGeometry(1.15, 2).scale(1, 0.86, 1), 0xd8402c, {
    top: 0xffc450,
    jitter: 0.04,
  });
  const shine = LP.place(LP.ico(0.24, 1, 0xfff3c8), { x: -0.45, y: 0.62, z: 0.62, sz: 0.6 });
  return LP.merge([g, shine]);
};
/** 용암 방울: 용암 위에 볼록 솟는다. 밟으면 퐁! 하고 앞으로 건너뛸 만큼 튀어 오른다 */
export class LavaBubble extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 2, aimY: 0.4 });
    this.ball = this.part(kit.geo('lavabubble', blob), 'glow');
    this.gl = this.halo(0xff8a3a, 4.4, 0.3, { y: 0.4 });
    this.col = this.solid(new THREE.CylinderGeometry(1.25, 1.5, 1.6, 10).translate(0, -0.05, 0));
    this.w = new Spring(120, 5);
    this.gone = 0;
    this.k = 1;
  }
  onContact(p) {
    if (this.gone > 0 || p.vel.y > 2) return;
    this.gone = 2.6;
    this.k = 0;
    this.col.enabled = false;
    p.launch(this.o.power ?? 14.5);
    p.game.audio.sfx('pop');
    this.kit.note(this.o.n ?? 4);
    const at = V(this.pos.x, this.pos.y + 0.7, this.pos.z);
    this.kit.puff(at, [0xffd070, 0xff7a2a, 0xffffff], 20, { speed: 7, glow: 1.6, size: 0.2 });
    this.finish(p.game, { coins: this.o.coins ?? 1, again: 0 });
  }
  sim(dt) {
    if (this.gone <= 0) return;
    this.gone -= dt;
    if (this.gone <= 0) this.col.enabled = true;
  }
  draw(dt, t) {
    this.w.step(dt);
    if (this.gone <= 0.5) this.k = Math.min(1, this.k + dt * 2);
    const s = this.gone > 0.5 ? 0.01 : Math.max(0.01, back(this.k));
    const b = Math.sin(t * 2.2 + this.pos.x) * 0.06;
    this.ball.p.y = Math.sin(t * 1.4 + this.pos.z) * 0.1 - 0.1;
    this.ball.s.set(s * (1 - b), s * (1 + b), s * (1 - b));
    this.ball.sync();
    this.gl.a = 0.28 * s;
  }
}
