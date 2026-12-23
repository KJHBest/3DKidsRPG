// 허수아비 빙글: 방패를 콩 치면 팔이 휙 돈다. 뒤따라오는 솜주머니를 폴짝 뛰어넘으면 점수!
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { Toy, TAU, wrap } from '../../../world/toys/kit.js';
import { flatRing } from '../model/inlay.js';

const NEED = 3;
const ARM = 2.5;
const STRAW = 0xe8c070;
const WARN = 0.8; // 솜주머니가 오기 몇 초 전에 알려 주나
const SLOW = 0.6; // 처음 두 번은 천천히

/** 굵은 숫자 1·2·3 (가로 막대와 세로 막대로 쌓는다) */
function digit(n) {
  const bar = (x, y, w, h) => LP.bevelBox(w, h, 0.42, 0.08, 0xffe066, { top: 0xffffff }).translate(x, y - h / 2, 0);
  const seg = {
    top: bar(0, 1, 1.3, 0.4),
    mid: bar(0, 0, 1.3, 0.4),
    low: bar(0, -1, 1.3, 0.4),
    tr: bar(0.45, 0.5, 0.4, 1.2),
    br: bar(0.45, -0.5, 0.4, 1.2),
    bl: bar(-0.45, -0.5, 0.4, 1.2),
  };
  const use = [['tr', 'br'], ['top', 'tr', 'mid', 'bl', 'low'], ['top', 'tr', 'mid', 'br', 'low']][n - 1];
  return LP.merge(use.map((k) => seg[k]));
}

function body() {
  const straw = (y, r, h) => LP.cyl(r * 0.8, r, h, 8, STRAW, { jitter: 0.12, top: 0xf8dc98 }).translate(0, y, 0);
  return LP.merge([
    LP.cyl(0.8, 1, 0.3, 9, 0xb7aede),
    LP.cyl(0.14, 0.18, 1, 6, 0x8a5a44).translate(0, 0.3, 0),
    straw(0.9, 0.62, 1.1),
    LP.ico(0.52, 1, 0xf8dfa8).translate(0, 2.95, 0),
    LP.cyl(0.6, 0.56, 0.24, 9, 0x7a86c8).translate(0, 3.08, 0),
    LP.cone(0.56, 0.5, 9, 0x9aa8e8).translate(0, 3.3, 0),
    LP.ico(0.16, 0, 0xff6f9f).translate(0, 3.85, 0),
    ...[-1, 1].map((s) => LP.ico(0.08, 0, 0x3a2f4f).translate(s * 0.18, 2.98, 0.48)),
    LP.box(0.24, 0.06, 0.05, 0x3a2f4f).translate(0, 2.74, 0.5),
    LP.cyl(0.64, 0.64, 0.16, 9, 0xd85a86).translate(0, 1.4, 0),
  ]);
}
/** +X 쪽에 방패, -X 쪽에 솜주머니가 달린 팔 */
function arms() {
  const beam = LP.cyl(0.1, 0.1, ARM * 2, 6, 0xa9713f)
    .rotateZ(Math.PI / 2)
    .translate(ARM, 0, 0);
  const shield = LP.cyl(0.78, 0.78, 0.16, 12, 0xf4f0ff).rotateX(Math.PI / 2);
  const ring = LP.cyl(0.52, 0.52, 0.2, 12, 0xff5f7e).rotateX(Math.PI / 2);
  const dot = LP.cyl(0.24, 0.24, 0.24, 10, 0xffd34d).rotateX(Math.PI / 2);
  const at = (g) => g.translate(ARM, -0.45, 0);
  return LP.merge([
    beam,
    at(shield.translate(0, 0, -0.08)),
    at(ring.translate(0, 0, -0.1)),
    at(dot.translate(0, 0, -0.12)),
    LP.cyl(0.04, 0.04, 0.7, 4, 0x8a5a44).translate(-ARM, -0.7, 0),
    LP.ico(0.5, 1, 0xffb0cf, { top: 0xffe0ee }).translate(-ARM, -1.15, 0),
    LP.cyl(0.2, 0.3, 0.2, 7, 0xd85a86).translate(-ARM, -0.8, 0),
  ]);
}

export class Quintain extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 4, aimY: 1.6 });
    this.mark = { icon: 'target', label: '빙글 허수아비' };
    this.part(kit.geo('quintain-body', body));
    this.arm = this.part(kit.geo('quintain-arm', arms), 'std', { y: 2.2 });
    this.solid(new THREE.CylinderGeometry(0.6, 0.85, 3.4, 9).translate(0, 1.7, 0));
    this.reacts = ['bump', 'fire', 'water', 'ice'];
    this.active = true;
    this.reach = ARM + 0.6;
    this.a = o.a ?? 0;
    this.w = 0.25;
    this.n = 0;
    this.cool = 0;
    this.off = 9;
    this.safe = 0;
    this.warn = 0;
    this.pop = 0;
    // 발밑 예고 고리: 솜주머니가 올 때 슬라임을 둘러싸며 오므라든다
    this.ring = this.part(kit.geo('quintain-ring', () => flatRing(0.82, 1, 0xffffff, 28)), 'glow');
    this.ring.world = true;
    this.ring.show(false);
    this.nums = [1, 2, 3].map((n) => this.part(kit.geo('quintain-' + n, () => digit(n)), 'glow', { y: 5.4, s: 0.01 }).show(false));
  }
  /** 지금까지 넘은 횟수에 맞는 빠르기 */
  get pace() {
    return (this.n < 2 && this.first ? SLOW : 1) * 6.4;
  }
  hit(el, game) {
    if (this.cool > 0) return;
    this.cool = 0.5;
    const l = this.toLocal(game.player.pos);
    // 친 쪽에서 멀어지는 방향으로 돈다
    const at = Math.atan2(-l.z, l.x);
    const lead = wrap(at - this.a);
    this.w = (lead > 0 ? -1 : 1) * this.pace;
    game.audio.sfx('drum', { n: 1 });
    game.audio.sfx('whoosh');
    this.kit.puff(this.aim, [STRAW, 0xfff0c0], 14, { speed: 5 });
    this.kit.tip(game, 'quintain', '빙글! 솜주머니가 돌아온다! 폴짝 뛰어넘어 봐!');
  }
  onContact(p, n) {
    if (this.kit.speed > 5 && n.y < 0.5) this.hit('bump', p.game);
  }
  sim(dt, game) {
    this.cool -= dt;
    this.safe -= dt;
    const fast = Math.abs(this.w) > 1.4;
    this.w += ((this.w < 0 ? -0.25 : 0.25) - this.w) * (1 - Math.exp(-dt * 0.42));
    this.a = (this.a + this.w * dt) % TAU;
    const p = game.player;
    if (!fast || p.state !== 'play' || p.mounted) {
      this.warn = 0;
      return;
    }
    const l = this.toLocal(p.pos);
    const d = Math.hypot(l.x, l.z);
    this._foresee(p, l, d, game);
    const gap = wrap(Math.atan2(-l.z, l.x) - this.a - Math.PI);
    const was = this.off;
    this.off = gap;
    // 솜주머니가 슬라임 자리를 지나가는 순간
    if (d < 1.2 || d > 3.7 || Math.sign(was) === Math.sign(gap) || Math.abs(gap) > 0.8 || Math.abs(was) > 0.8) return;
    if (l.y > 1.35) this.jumped(game);
    else this.bonk(p, l, game);
  }
  /** 솜주머니가 슬라임 쪽에 닿기 직전에 발밑 고리와 휙 소리로 알려 준다 */
  _foresee(p, l, d, game) {
    const s = Math.sign(this.w);
    let left = wrap(Math.atan2(-l.z, l.x) - this.a - Math.PI) * s;
    if (left < 0) left += TAU;
    const eta = left / Math.abs(this.w);
    const near = d > 0.9 && d < 4 && eta < WARN;
    if (near && !this.warn) game.audio.sfx('whoosh');
    this.warn = near ? 1 - eta / WARN + 0.001 : 0;
    if (near) this.ring.p.set(p.pos.x, this.pos.y + 0.05, p.pos.z);
  }
  bonk(p, l, game) {
    if (this.safe > 0) return;
    this.safe = 1;
    const s = Math.sign(this.w);
    const tx = -Math.sin(this.a + Math.PI) * s;
    const tz = -Math.cos(this.a + Math.PI) * s;
    p.vel.set(tx * 9, 6, tz * 9);
    this.w *= 0.6;
    game.audio.sfx('squeak');
    this.kit.puff(p.pos, [0xffb0cf, 0xffffff], 12, { speed: 4 });
    p.model.emote('surprised');
  }
  jumped(game) {
    this.n++;
    this.pop = 1.1;
    this.shownNum = Math.min(3, this.n);
    this.kit.note(this.n * 2 + 3);
    this.kit.coins(game.player.pos, 1);
    game.toast(this.n >= NEED ? '훌륭한 기사님이야!' : `폴짝! ${this.n}번 넘었어!`);
    if (this.n < NEED) return void game.audio.sfx('pop');
    this.n = 0;
    this.kit.party(this.aim, 2);
    game.audio.sfx('win');
    this.finish(game, { coins: 10, again: 3 });
  }
  draw(dt, t, game) {
    const warn = this.warn > 0;
    if (warn !== this.ring.on) this.ring.show(warn);
    if (warn) {
      this.ring.s.setScalar(2.6 - this.warn * 1.5);
      this.ring.tint(this.warn > 0.72 ? 0x8dffb0 : 0xffd84a, 1.2).sync();
    }
    this.pop = Math.max(0, this.pop - dt);
    this.nums.forEach((m, i) => {
      const on = this.pop > 0 && this.shownNum === i + 1;
      if (on !== m.on) m.show(on);
      if (!on) return;
      const k = 1.1 - this.pop;
      m.p.y = 5 + Math.min(1, k * 3) * 0.8;
      m.r.y = game.camera.yaw - this.ry;
      m.s.setScalar(Math.min(1, k * 7) * (1 + Math.max(0, 0.3 - k)) * Math.min(1, this.pop * 5) * 1.2);
      m.sync();
    });
    this.arm.r.y = this.a;
    this.arm.r.z = Math.min(0.12, Math.abs(this.w) * 0.015);
    this.arm.sync();
  }
}
