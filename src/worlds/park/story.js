// 줄거리: 별 전등 셋. 하나씩 켜질 때마다 별이 날아올라 무대 꼭대기에 자리 잡고, 셋이 모이면 막이 열린다
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { glowSprite } from '../../gfx/materials.js';
import { CREAM, GOLD, star } from './shapes.js';

const { merge, cyl, ico, place, torus } = LP;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const LAMPS = {
  fire: { color: 0xff7a4a, name: '빨간 별 전등', say: '빨간 별이 켜졌어! 무대로 슝!' },
  water: { color: 0x3f9cf5, name: '파란 별 전등', say: '파란 별이 켜졌어! 무대로 슝!' },
  ice: { color: 0x8fe4f4, name: '하얀 별 전등', say: '하얀 별이 켜졌어! 무대로 슝!' },
};
const ORDER = ['fire', 'water', 'ice'];
/** 무대 꼭대기에서 별이 앉을 자리 */
export const SOCKETS = { fire: V(-7.2, 20.2, -147.5), water: V(0, 22.6, -147.5), ice: V(7.2, 20.2, -147.5) };

const post = () =>
  merge([
    cyl(1.3, 1.5, 0.4, 10, CREAM),
    cyl(0.95, 1.15, 0.35, 10, 0xc79be6).translate(0, 0.4, 0),
    cyl(0.2, 0.3, 4.6, 8, 0x7a68d0).translate(0, 0.6, 0),
    ico(0.42, 1, GOLD).translate(0, 3, 0),
    place(torus(1.55, 0.13, 6, 20, GOLD), { y: 6.4 }),
  ]);

/** 별 하나: 꺼졌을 때 회보라, 켜지면 제 색으로 빛난다 */
class StarLamp {
  constructor(b, id, at) {
    this.id = id;
    this.def = LAMPS[id];
    this.cull = true;
    this.pos = V(at.x, at.y ?? b.heightAt(at.x, at.z), at.z);
    this.mark = { icon: 'star', label: this.def.name };
    this.g = new THREE.Group();
    this.g.position.copy(this.pos);
    this.dim = b.mesh(star(1.05, 0.45, 0x9a90b8), 'std', false);
    this.bright = b.mesh(star(1.05, 0.45, this.def.color), 'glow', false);
    this.halo = glowSprite(this.def.color, 7, 0);
    for (const m of [this.dim, this.bright, this.halo]) m.position.y = 6.4;
    this.bright.visible = false;
    this.g.add(b.mesh(post()), this.dim, this.bright, this.halo);
    b.level.scene.add(this.g);
    b.level.physics.addWall(new THREE.CylinderGeometry(1.2, 1.4, 6, 8).translate(at.x, this.pos.y + 3, at.z));
  }
  light() {
    this.lit = true;
    this.bright.visible = true;
    this.dim.visible = false;
    this.halo.material.opacity = 0.5;
  }
  update(dt, t) {
    this.dim.rotation.y = this.bright.rotation.y = Math.sin(t * 0.8) * 0.7;
    if (this.lit) this.bright.scale.setScalar(1 + Math.sin(t * 4) * 0.06);
  }
}

export class Story {
  constructor(b) {
    this.b = b;
    this.level = b.level;
    this.lamps = {};
    this.lit = new Set();
    this.comets = [];
    this.pos = V(0, 20, -147);
    this.onOpen = [];
    this.sockets = {};
    for (const id of ORDER) {
      const off = b.mesh(star(1.5, 0.6, 0xa79cc4), 'std', false);
      const on = b.mesh(star(1.5, 0.6, LAMPS[id].color), 'glow', false);
      const halo = glowSprite(LAMPS[id].color, 12, 0.5);
      for (const m of [off, on, halo]) {
        m.position.copy(SOCKETS[id]);
        b.level.scene.add(m);
      }
      on.visible = halo.visible = false;
      this.sockets[id] = { off, on, halo };
    }
    b.entity(this);
  }
  /** 구역에 별 전등을 세운다 */
  lamp(id, at) {
    this.lamps[id] = new StarLamp(this.b, id, at);
    this.b.entity(this.lamps[id]);
  }
  light(id, game) {
    if (this.lit.has(id)) return;
    this.lit.add(id);
    const lamp = this.lamps[id];
    lamp.light();
    game.toast(LAMPS[id].say);
    game.audio.sfx('whistle');
    game.giveCoins(5);
    this.level.remember(id);
    this.level.progress('lamp');
    const from = lamp.pos.clone().setY(lamp.pos.y + 6.4);
    const m = this.b.mesh(star(0.9, 0.4, LAMPS[id].color), 'glow', false);
    m.add(new THREE.Sprite(glowSprite(LAMPS[id].color, 6, 0.6).material));
    m.children[0].scale.setScalar(6);
    this.level.scene.add(m);
    this.comets.push({ id, m, from, to: SOCKETS[id].clone(), t: 0, T: 3.2 + from.distanceTo(SOCKETS[id]) / 45 });
    if (this.lit.size === 3) this.ready = true;
  }
  _seat(id) {
    const s = this.sockets[id];
    s.off.visible = false;
    s.on.visible = s.halo.visible = true;
  }
  /** 하다 만 만큼 이어서 한다. 다 끝낸 월드에 다시 오면 처음부터 새로 켜며 논다 */
  resume() {
    if (this.b.game.save.world(this.level.def.id).cleared) return;
    const done = this.b.resumed('lamp', ORDER);
    for (const id of done) {
      this.lit.add(id);
      this.lamps[id].light();
      this._seat(id);
    }
    this.landed = done.length;
    if (this.landed < 3) return;
    this.ready = this.opened = true;
    for (const f of this.onOpen) f(null);
  }
  update(dt, t, game) {
    for (const id of ORDER)
      this.sockets[id].on.rotation.y = this.sockets[id].off.rotation.y = Math.sin(t * 0.9 + SOCKETS[id].x) * 0.5;
    for (const c of this.comets) {
      c.t += dt;
      const k = Math.min(1, c.t / c.T);
      const e = k * k * (3 - 2 * k);
      c.m.position.lerpVectors(c.from, c.to, e);
      c.m.position.y += Math.sin(e * Math.PI) * 26;
      c.m.rotation.y = t * 7;
      game.particles.burst({
        pos: c.m.position,
        colors: [LAMPS[c.id].color, 0xfff3b0, 0xffffff],
        count: 2,
        radius: 0.5,
        speed: 1.2,
        gravity: 2,
        glow: 2,
        size: 0.26,
        life: 1.4,
      });
      if (k < 1) continue;
      c.done = true;
      this.level.scene.remove(c.m);
      this._seat(c.id);
      this.landed = (this.landed ?? 0) + 1;
      game.audio.sfx('star');
      if (this.landed === 3) this.open(game);
      else if (this.landed < 3) game.toast(`별 전등 ${this.landed}개! ${3 - this.landed}개만 더 켜자!`);
    }
    this.comets = this.comets.filter((c) => !c.done);
  }
  open(game) {
    this.opened = true;
    game.toast('별 전등 셋이 모였어! 무대의 막이 열린다!');
    game.audio.sfx('win');
    for (const f of this.onOpen) f(game);
  }
}
