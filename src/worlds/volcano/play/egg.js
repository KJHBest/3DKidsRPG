// 용 알 데우기: 불 슬라임이 곁에 있거나 불을 쏘면 따뜻해지고, 다 데워지면 아기 용이 태어나 함께 난다
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { Toy, V, clamp, damp } from '../../../world/toys/kit.js';
import { babyDragon } from '../models/creatures.js';

const COLORS = [
  { shell: 0x7fe0c8, spot: 0x2fa996, body: 0x4fc9b0 },
  { shell: 0xffb0c8, spot: 0xe0608c, body: 0xff8fb0 },
  { shell: 0xc9a8ff, spot: 0x8458d8, body: 0xa77af0 },
  { shell: 0xffd98a, spot: 0xe8923c, body: 0xffb04e },
  { shell: 0xa8d8ff, spot: 0x4a86e0, body: 0x6aa8f8 },
];
const HALF = (top) => {
  const pts = [];
  for (let i = 0; i <= 5; i++) {
    const a = (i / 5) * (Math.PI / 2);
    const y = Math.sin(a) * (top ? 1.15 : 0.85);
    pts.push(new THREE.Vector2(Math.max(0.01, Math.cos(a) * 0.95), top ? y : -y));
  }
  return new THREE.LatheGeometry(top ? pts : pts.reverse(), 10);
};
/** 얼룩무늬 반쪽 껍데기. 아래 반쪽은 톱니 테두리 */
function shell(top, c) {
  const parts = [LP.paint(HALF(top), c.shell, { top: top ? 0xffffff : c.shell, topMix: 0.35, jitter: 0.06 })];
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + (top ? 0.4 : 0);
    const y = top ? 0.35 : -0.35;
    parts.push(LP.place(LP.ico(0.2, 0, c.spot), { x: Math.cos(a) * 0.86, y, z: Math.sin(a) * 0.86, s: 1 }));
  }
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 6.283;
    const g = LP.cone(0.3, 0.34, 3, c.shell);
    if (top) g.rotateX(Math.PI);
    parts.push(LP.place(g, { x: Math.cos(a) * 0.82, z: Math.sin(a) * 0.82, ry: -a }));
  }
  return LP.merge(parts);
}
const NEST = () => {
  const parts = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 6.283;
    const col = i % 3 ? 0xa06a58 : 0xe8b04e;
    const stick = LP.cyl(0.1, 0.13, 2, 5, col).translate(0, -1, 0).rotateZ(1.45);
    parts.push(LP.place(stick, { x: Math.cos(a) * 1.35, y: 0.2 + (i % 2) * 0.2, z: Math.sin(a) * 1.35, ry: -a + 1.5 }));
  }
  parts.push(LP.cyl(1.4, 1.2, 0.22, 10, 0x8a5a58));
  return LP.merge(parts);
};

export class DragonEgg extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 3, aimY: 1.2 });
    const c = COLORS[(o.look ?? 0) % COLORS.length];
    this.look = c;
    this.reacts = ['fire', 'bump'];
    this.active = true;
    this.reach = 1.6;
    this.warm = 0;
    this.heat = 0;
    this.k = 0;
    this.shake = 0;
    this.part(kit.geo('eggnest', NEST));
    this.low = this.part(
      kit.geo('egg-l' + c.shell, () => shell(false, c)),
      'std',
      { y: 1.05 },
    );
    this.top = this.part(
      kit.geo('egg-t' + c.shell, () => shell(true, c)),
      'std',
      { y: 1.05 },
    );
    const d = kit.geo('hatchling-' + c.body, () => babyDragon(c.body).body);
    const w = kit.geo('hatchling-wing-' + c.body, () => babyDragon(c.body).wing);
    this.baby = this.part(d);
    this.wings = [this.part(w), this.part(w)];
    for (const p of [this.baby, ...this.wings]) {
      p.world = true;
      p.show(false);
    }
    this.gl = this.halo(0xff9a4a, 4.6, 0, { y: 1.2 });
    this.solid(new THREE.CylinderGeometry(0.8, 1.35, 1.9, 10).translate(0, 0.95, 0));
    this.at = V();
    this.mark = { icon: 'baby', label: '용 알' };
  }
  hit(el, game) {
    if (this.k > 0) return;
    this.shake = 1;
    if (el === 'fire') this.warmUp(game, 0.36);
    else {
      game.audio.sfx('squeak');
      this.tip(game, 'egg', '알이 차가워… 불로 따뜻하게 데워 줄까?');
    }
  }
  onContact(p) {
    if (this.k > 0 || p.element === 'fire') return;
    this.shake = Math.max(this.shake, 0.6);
    this.tip(p.game, 'egg', '알이 차가워… 불로 따뜻하게 데워 줄까?');
  }
  warmUp(game, n) {
    const step = Math.floor(this.warm * 3);
    this.warm = Math.min(1, this.warm + n);
    if (Math.floor(this.warm * 3) !== step) {
      this.shake = 1;
      this.kit.note(step * 2 + 2);
      this.kit.puff(this.aim, [0xffe066, 0xffa52e, 0xffffff], 14, { speed: 4, glow: 1.6 });
    }
    if (this.warm >= 1) this.hatch(game);
  }
  hatch(game) {
    this.k = 0.001;
    this.active = false;
    this.mark = null;
    game.audio.sfx('pop');
    game.after(0.25, () => game.audio.sfx('baby'));
    this.kit.party(this.aim, 2);
    this.at.copy(this.aim);
    this.baby.show(true);
    this.wings.forEach((w) => w.show(true));
    this.finish(game, { coins: this.o.coins ?? 6 });
    game.toast('아기 용이 태어났어!');
  }
  sim(dt, game) {
    if (this.k > 0) return;
    const p = game.player;
    if (p.element === 'fire' && this.flat(p.pos) < 3 && this.level_(p, -1, 3)) this.warmUp(game, dt * 0.42);
  }
  draw(dt, t, game) {
    this.shake = Math.max(0, this.shake - dt * 1.6);
    this.gl.a = damp(this.gl.a, this.k > 0 ? 0 : this.warm * 0.5, 4, dt);
    const wob = Math.sin(t * 26) * (this.shake * 0.16 + this.warm * 0.05) * (this.k > 0 ? 0 : 1);
    if (this.k > 0) this.k = Math.min(1, this.k + dt * 1.5);
    this.low.r.z = wob;
    this.low.sync();
    this.top.r.z = wob - this.k * 1.9;
    this.top.p.set(this.k * 1.5, 1.05 - this.k * 0.75, 0);
    this.top.sync();
    if (this.k > 0) this._fly(dt, t, game);
  }
  /** 태어난 용은 둥지 위를 돌다가, 플레이어가 가까이 오면 머리 위로 따라온다 */
  _fly(dt, t, game) {
    const p = game.player.pos;
    const near = this.pos.distanceTo(p) < 26;
    const mid = near ? p : this.pos;
    const a = t * 1.1 + this.pos.x;
    const goal = V(mid.x + Math.cos(a) * 2.8, mid.y + 3 + Math.sin(t * 2) * 0.4, mid.z + Math.sin(a) * 2.8);
    const old = this.at.clone();
    this.at.lerp(goal, 1 - Math.exp(-dt * 2.2));
    const dir = goal.sub(old);
    const yaw = Math.atan2(dir.x, dir.z);
    this.baby.p.copy(this.at);
    this.baby.r.y = yaw;
    const s = 0.62 * clamp(this.k * 1.2);
    this.baby.s.setScalar(s);
    this.baby.sync();
    this.wings.forEach((w, i) => {
      const side = i ? -1 : 1;
      const flap = Math.sin(t * 11) * 0.6 + 0.2;
      w.p.set(Math.cos(yaw) * side * 0.4, 0.3, -Math.sin(yaw) * side * 0.4).add(this.at);
      w.r.set(0, i ? yaw + Math.PI : yaw, flap);
      w.s.set(s, s, i ? -s : s);
      w.sync();
    });
  }
}
