// 온천 오리 승강기: 밸브를 돌리면 물기둥이 솟아 고무 오리 셋을 높이 밀어 올린다
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { Toy, Spring, V, damp, smooth } from '../../../world/toys/kit.js';
import { wheel } from '../models/mine.js';
import { C } from '../palette.js';

const HOLD = 16; // 올라가 있는 시간(초)

/** 등에 올라탈 수 있는 커다란 고무 오리. 등 윗면 y=0, 머리 +Z */
function duck() {
  const yellow = 0xffd23c;
  const parts = [
    LP.paint(new THREE.IcosahedronGeometry(1.7, 2).scale(1, 0.62, 1.15).translate(0, -0.85, 0), yellow, {
      top: 0xffee9a,
    }),
    LP.cyl(1.35, 1.5, 0.2, 12, 0xffe680).translate(0, -0.2, 0),
    LP.paint(new THREE.IcosahedronGeometry(0.85, 2).translate(0, 0.75, 1.75), yellow, { top: 0xffee9a }),
    LP.place(LP.cone(0.36, 0.8, 6, 0xff8a3c).rotateX(Math.PI / 2), { y: 0.62, z: 2.4, sy: 0.6 }),
    LP.place(LP.cone(0.55, 0.9, 5, yellow).rotateX(-0.9), { y: -0.4, z: -1.7 }),
  ];
  for (const s of [-1, 1])
    parts.push(
      LP.place(LP.ico(0.15, 1, 0x2c2148), { x: s * 0.42, y: 0.98, z: 2.42, sz: 0.5 }),
      LP.place(LP.ico(0.05, 0, 0xffffff), { x: s * 0.38, y: 1.06, z: 2.5 }),
      LP.place(LP.ico(0.18, 1, 0xff9ab0), { x: s * 0.62, y: 0.66, z: 2.28, sz: 0.4 }),
    );
  return LP.merge(parts);
}
const spout = () => LP.merge([LP.cyl(1.05, 0.9, 1, 9, 0x6fe0d8, { top: 0xffffff }), LP.cyl(0.7, 0.6, 1, 8, 0xdffcf6)]);
const post = () =>
  LP.merge([
    LP.cyl(0.75, 0.95, 0.3, 10, C.basalt),
    LP.cyl(0.3, 0.38, 1.3, 8, C.copper).translate(0, 0.2, 0),
    LP.place(LP.ico(0.42, 1, C.brass), { y: 1.5 }),
  ]);

/** o: { x, z(밸브 자리), ducks: [[x, z, 높이], ...], water(물 높이) } */
export class DuckLift extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 12, aimY: 1.4 });
    this.reacts = ['bump', 'fire', 'water', 'ice'];
    this.active = true;
    this.reach = 1.5;
    this.part(kit.geo('valvepost', post));
    this.wheel = this.part(
      kit.geo('valvewheel', () => wheel(0.75, 0xff6b6b)),
      'std',
      { y: 1.5, z: 0.5 },
    );
    this.solid(new THREE.CylinderGeometry(0.6, 0.8, 2, 9).translate(0, 1, 0));
    this.k = 0;
    this.left = 0;
    this.spin = new Spring(30, 3);
    this.turn = 0;
    this.ducks = o.ducks.map(([x, z, h], i) => {
      const at = V(x, o.water, z);
      const part = this.part(kit.geo('rubberduck', duck));
      const jet = this.part(kit.geo('duckspout', spout), 'glass');
      part.world = jet.world = true;
      jet.p.copy(at);
      const ry = o.face ?? 0;
      part.r.y = ry;
      const geo = new THREE.CylinderGeometry(1.4, 1.65, 1, 12).translate(0, -0.5, 0);
      const c = this.solid(geo, {}, { moves: true });
      c.body.rotation.y = ry;
      return { at, h, part, jet, c, i, y: 0 };
    });
    this.place(0);
  }
  hit(el, game) {
    this.open(game);
  }
  onContact(p) {
    if (this.kit.speed > 1.5) this.open(p.game);
  }
  signal(game) {
    this.open(game);
  }
  open(game) {
    if (this.left > HOLD - 1.5) return;
    this.left = HOLD;
    this.spin.v = 14;
    game.audio.sfx('clack');
    game.audio.sfx('splash_big');
    game.toast('쏴아! 오리들이 올라간다!');
    for (const d of this.ducks) this.kit.puff(d.at, [0xffffff, 0x9ff0e4], 24, { speed: 8, up: 0.9 });
    this.finish(game, { coins: this.o.coins ?? 4, again: 0 });
  }
  sim(dt, game) {
    this.left = Math.max(0, this.left - dt);
    if (this.left > 0 && this.left < 4 && Math.floor(this.left) !== Math.floor(this.left + dt)) game.audio.sfx('tick');
    this.k = damp(this.k, this.left > 0 ? 1 : 0, this.left > 0 ? 1.5 : 0.9, dt);
    this.place(this.level.time);
  }
  place(t) {
    for (const d of this.ducks) {
      const k = smooth(0, 0.96, this.k);
      const y = d.at.y + 0.45 + k * d.h + Math.sin(t * 1.6 + d.i * 2) * 0.08;
      d.c.body.position.set(d.at.x, y, d.at.z);
      d.part.p.copy(d.c.body.position);
      d.jet.s.set(1, Math.max(0.05, y - d.at.y - 0.9), 1);
    }
  }
  draw(dt, t) {
    this.spin.step(dt);
    this.turn += this.spin.v * dt;
    this.wheel.r.z = this.turn;
    this.wheel.sync();
    for (const d of this.ducks) {
      d.part.r.z = Math.sin(t * 1.6 + d.i) * 0.04;
      d.jet.r.y = t * 4;
      d.part.sync();
      d.jet.sync();
    }
  }
}
