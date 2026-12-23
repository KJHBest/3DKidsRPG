// 통통 화약통: 밟으면 색종이가 펑! 하고 터지며 높이 튕겨 올린다. 이어서 밟을수록 더 높이
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { Toy, Spring, clamp } from '../../../world/toys/kit.js';
import { C } from '../model/masonry.js';

function keg() {
  const wood = LP.paint(
    new THREE.LatheGeometry(
      [
        [0, 0],
        [0.95, 0],
        [1.18, 0.55],
        [1.2, 0.8],
        [1.02, 1.4],
        [0, 1.4],
      ].map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)),
      12,
    ),
    0xb4704a,
    { top: 0xe8a070, jitter: 0.08 },
  );
  const hoop = (y, r) => LP.torus(r, 0.09, 4, 14, C.gold).rotateX(Math.PI / 2).translate(0, y, 0);
  return LP.merge([
    wood,
    hoop(0.28, 1.1),
    hoop(1.12, 1.12),
    LP.cyl(0.9, 0.9, 0.08, 14, 0xff7a9a).translate(0, 1.38, 0),
    LP.cyl(0.5, 0.5, 0.06, 12, 0xffe08a).translate(0, 1.44, 0),
  ]);
}

export class Keg extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 2 });
    this.mark = null;
    this.can = this.part(kit.geo('keg', keg));
    this.solid(new THREE.CylinderGeometry(1.05, 1.2, 1.42, 12).translate(0, 0.71, 0));
    this.w = new Spring(260, 9);
    this.n = 0;
    this.since = 9;
  }
  onContact(p, n) {
    if (n.y < 0.5 || p.vel.y > 0.5) return;
    this.n = this.since < 3 ? Math.min(3, this.n + 1) : 0;
    this.since = 0;
    p.launch(14 + this.n * 2);
    this.w.v = -8;
    p.game.audio.sfx('bounce');
    this.kit.note(this.n * 2 + 1);
    this.kit.puff({ x: this.pos.x, y: this.pos.y + 1.7, z: this.pos.z }, [0xff7a9a, 0xffe066, 0x8fe3ff, 0xffffff], 22, {
      speed: 7,
      up: 1,
      glow: 1.3,
    });
    if (this.n === 3) this.finish(p.game, { coins: 4, again: 0 });
  }
  sim(dt) {
    this.since += dt;
  }
  draw(dt) {
    if (!this.w.step(dt)) return;
    const k = clamp(this.w.x, -0.4, 0.4);
    this.can.s.set(1 - k * 0.5, 1 + k, 1 - k * 0.5);
    this.can.sync();
  }
}
