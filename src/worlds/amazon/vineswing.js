// 덩굴 그네: 뛰어서 붙잡으면 휘이익 흔들리고, 앞으로 솟을 때 점프하면 멀리 날아간다
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { P, limb, blade } from './shape.js';
import { Thing, V } from './kit.js';

const _q = new THREE.Quaternion();
const X = V(1, 0, 0);

export class VineSwing extends Thing {
  /** o:{x, z, y(매단 높이), len, ry(날아갈 쪽: +Z), quest} */
  constructor(b, o) {
    super(b, o.x, o.y, o.z, 14);
    this.o = o;
    this.len = o.len ?? 8;
    this.th = 0.5;
    this.v = 0;
    this.label = '덩굴 그네';
    if (o.quest) this.mark = { icon: 'ride', label: this.label };
    this.cam = { dist: 13, pitch: 0.3, follow: 0 };
    this.g.rotation.y = o.ry ?? 0;
    this.arm = new THREE.Group();
    this.g.add(this.arm);
    const pts = [0, 0.33, 0.66, 1].map((k, i) => [Math.sin(i * 2) * 0.16, -this.len * k, Math.cos(i * 2.4) * 0.12]);
    const parts = [limb(pts, 0.17, 0.13, 0x3f9f52, { sides: 6, seg: 10, top: 0x9fe06e })];
    for (let i = 1; i < 7; i++)
      parts.push(
        LP.place(blade({ len: 0.8, w: 0.3, arch: 0.2, droop: 0.4, color: 0x4bb862, top: 0xc6f58a }), {
          y: -i * (this.len / 7),
          ry: i * 2.2,
        }),
      );
    parts.push(
      LP.place(LP.torus(0.52, 0.15, 6, 12, P.magenta, { top: P.magentaTop }), { y: -this.len - 0.35, rx: Math.PI / 2 }),
    );
    this.arm.add(b.mesh(LP.merge(parts)));
    this.hold = V();
    b.entity(this);
  }
  /** 손잡이의 월드 자리 */
  grip(out) {
    out.set(0, -this.len * Math.cos(this.th), this.len * Math.sin(this.th));
    return out.applyAxisAngle(V(0, 1, 0), this.g.rotation.y).add(this.pos);
  }
  step(dt, game) {
    if (this.off && !this.m) return;
    const g = 17 / this.len;
    this.v += -g * Math.sin(this.th) * dt;
    if (this.rider) {
      const amp = Math.sqrt(this.v * this.v + 2 * g * (1 - Math.cos(this.th)));
      if (amp < 2 * Math.sqrt(g) * Math.sin(0.5)) this.v += Math.sign(this.v || 1) * 1.1 * dt;
    } else this.v -= (this.v * 0.35 - Math.sin(this.level.time * 1.3 + this.pos.x) * 0.16) * dt;
    this.th += this.v * dt;
    this.arm.rotation.x = -this.th;
    this.grip(this.hold);
    if (this.rider) {
      this.time += dt;
      if (Math.sign(this.v) !== this.sgn) {
        this.sgn = Math.sign(this.v);
        game.audio.sfx(this.sgn > 0 ? 'whoosh' : 'squeak', { v: 0.5 });
      }
      if (this.time > 14) game.player.unmount(this.exitVel());
      return;
    }
    const p = game.player;
    if (p.state !== 'play' || p.mounted || p.vehicle || this.level.time < (this.cool ?? 0)) return;
    if (this.hold.distanceToSquared(p.pos) > 2.6) return;
    if (!p.mount(this)) return;
    this.rider = true;
    this.time = 0;
    this.v = Math.max(1.5, this.v) + 0.5;
    game.audio.sfx('rustle');
    game.hint('vine', '앞으로 높이 올라갈 때 점프! 멀리 날아가.');
  }
  seat(dt, inp, p) {
    p.pos.copy(this.hold);
    p.pos.y += 0.25;
    p.facing = this.g.rotation.y;
    p.quat = _q
      .setFromAxisAngle(V(0, 1, 0), this.g.rotation.y)
      .multiply(new THREE.Quaternion().setFromAxisAngle(X, -this.th))
      .clone();
  }
  exitVel() {
    const s = this.v * this.len;
    const f = LP.clamp(s, -14, 14);
    return V(0, 9 + Math.max(0, s * Math.sin(this.th)) * 0.6, f * 1.1).applyAxisAngle(V(0, 1, 0), this.g.rotation.y);
  }
  onExit(p) {
    this.rider = false;
    this.cool = this.level.time + 1.4;
    if (this.v * this.len > 4) p.game.audio.sfx('whoosh');
    if (this.done) return;
    this.done = true;
    if (this.o.quest) p.game.level.progress(this.o.quest);
  }
}
