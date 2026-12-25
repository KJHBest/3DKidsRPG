// 별등: 저마다 얼음·불길·물기둥에 갇혀 있다. 맞는 속성으로만 켜진다. 셋을 켜면 큰 무지개가 돌아오고 별 문이 열린다.
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { glowSprite, makeFlame } from '../../gfx/materials.js';
import { mesh, elementIcon, starGeo } from '../../world/entities.js';
import { TAU } from './shapes.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const { place, merge, cyl, cone, bevelBox } = LP;
const GOLD = 0xffcf5e;
const TRAPPED = {
  fire: '별등이 꽁꽁 얼었어! 불 슬라임으로 녹여 주자.',
  water: '별등이 불길에 갇혔어! 물 슬라임으로 꺼 주자.',
  ice: '별등이 물기둥에 갇혔어! 얼음 슬라임으로 얼려 주자.',
};

/** 등 몸통: 층계 받침, 굽은 금빛 살 넷, 고깔 지붕 */
function lampBody() {
  const ribs = [0, 1, 2, 3].map((i) => {
    const a = (i / 4) * TAU + TAU / 8;
    return place(bevelBox(0.26, 4, 0.26, 0.06, GOLD), { x: Math.cos(a) * 1.5, y: 1.2, z: Math.sin(a) * 1.5 });
  });
  return merge([
    cyl(2.3, 2.7, 0.45, 8, 0xfff0d2, { up: 0xffffff }),
    cyl(1.85, 2.05, 0.75, 8, 0x5a63b8).translate(0, 0.45, 0),
    ...ribs,
    cyl(1.95, 1.95, 0.24, 8, GOLD).translate(0, 5.1, 0),
    cone(2.15, 1.7, 8, 0x5a63b8, { top: 0x8f9bf0 }).translate(0, 5.3, 0),
    place(starGeo(0.55, 0.24, 0xffe27a), { y: 7.35 }),
  ]);
}
/** 갇힌 모습: 얼음 덩이 / 물기둥 (불길은 따로 만든다) */
function shell(el) {
  if (el === 'fire') {
    const spikes = [0, 1, 2, 3, 4, 5].map((i) =>
      place(cone(0.95, 3.4 + (i % 3) * 0.9, 5, 0xbdeeff, { top: 0xffffff }), {
        x: Math.cos(i * 1.05) * 1.8,
        z: Math.sin(i * 1.05) * 1.8,
        rz: -Math.cos(i * 1.05) * 0.16,
        rx: Math.sin(i * 1.05) * 0.16,
      }),
    );
    return mesh(merge([cyl(1.75, 2.4, 5, 7, 0x8fdcff, { top: 0xf4fdff, jitter: 0.09 }).translate(0, 0.4, 0), ...spikes]), 'ice');
  }
  return mesh(
    merge([cyl(1.5, 2.3, 6.6, 10, 0x4fc4ff, { top: 0xeafcff }), cyl(2.5, 1.4, 1.1, 10, 0xffffff).translate(0, 6.2, 0)]),
    'glass',
    false,
  );
}
function flames() {
  const g = new THREE.Group();
  const mat = makeFlame();
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU;
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1, 7, 5, true).translate(0, 0.5, 0), mat);
    f.position.set(Math.cos(a) * 1.7, 0.4, Math.sin(a) * 1.7);
    f.scale.y = 3.2 + (i % 3) * 0.8;
    g.add(f);
  }
  return g;
}

export class StarLamp {
  /** o:{x,z,el(필요한 속성), key(저장에 적는 이름), i(무지개 줄 번호), name, onLit(game)} */
  constructor(b, o) {
    this.o = o;
    this.reacts = [o.el];
    this.active = true;
    this.isGate = true;
    this.cull = true;
    this.pos = V(o.x, b.heightAt(o.x, o.z), o.z);
    this.aim = this.pos.clone().setY(this.pos.y + 1.6);
    this.reach = 2.7;
    this.hp = 1;
    this.lit = 0;
    this.mark = { icon: 'star', label: o.name };
    this.g = new THREE.Group();
    this.g.position.copy(this.pos);
    this.star = mesh(starGeo(1.0, 0.5, 0xffe27a), 'glow', false);
    this.star.position.y = 3.2;
    this.star.scale.setScalar(0.55);
    this.shell = o.el === 'water' ? flames() : shell(o.el);
    this.halo = glowSprite(0xffe08a, 16, 0);
    this.halo.position.y = 3.4;
    this.beam = mesh(cyl(0.7, 1.7, 80, 10, 0xffe9a8), 'ghost', false);
    this.beam.visible = false;
    this.badge = mesh(elementIcon(o.el, 1.15), 'softglow', false);
    this.badge.position.y = 9.2;
    this.g.add(mesh(lampBody()), this.star, this.shell, this.halo, this.beam, this.badge);
    b.scene.add(this.g);
    this.col = b.level.physics.addDynamic(new THREE.CylinderGeometry(2.1, 2.5, 6, 10).translate(0, 3, 0), this.g, {
      entity: this,
    });
  }
  onContact(p) {
    if (!this.active) return;
    if (p.element === this.o.el) this.hit(p.element, p.game);
    else p.game.hint('lamp' + this.o.el, TRAPPED[this.o.el]);
  }
  hit(el, game) {
    if (!this.active || this.cool > 0) return;
    this.cool = 0.25;
    this.hp -= 0.5;
    game.audio.sfx({ fire: 'melt', water: 'extinguish', ice: 'freeze' }[el]);
    game.particles.burst({
      pos: this.aim,
      colors: el === 'water' ? [0xffffff, 0xcfe8ff] : [0xffffff, 0x9fe6ff],
      count: 26,
      speed: 6,
      size: 0.22,
    });
    if (this.hp <= 0.01) this.light(game);
  }
  light(game) {
    this.active = false;
    this.lit = 0.001;
    this.beam.visible = true;
    this.badge.visible = false;
    game.particles.burst({
      pos: this.g.position.clone().setY(this.pos.y + 3.4),
      colors: [0xffe27a, 0xffffff, 0xff9fb8, 0x8fe3ff],
      count: 90,
      speed: 13,
      glow: 2.2,
      gravity: -5,
      life: 1.8,
      size: 0.2,
    });
    game.audio.sfx('ignite');
    game.onSolved(this);
    game.level.remember(this.o.key);
    game.level.signal('stardoor', game);
    this.o.onLit?.(game);
  }
  /** 전에 켠 별등은 켜진 채로 시작한다 */
  resume() {
    this.active = false;
    this.lit = 1;
    this.beam.visible = true;
    this.badge.visible = false;
  }
  update(dt, t) {
    this.cool = (this.cool ?? 0) - dt;
    this.star.rotation.y = t * (this.lit ? 1.6 : 0.3);
    this.badge.rotation.y = Math.sin(t * 1.2) * 0.6;
    this.badge.position.y = 9.2 + Math.sin(t * 2) * 0.25;
    if (!this.lit) {
      if (this.o.el === 'water')
        this.shell.children.forEach((f, i) => (f.scale.y = 3.2 + (i % 3) * 0.8 + Math.sin(t * 9 + i * 2) * 0.4));
      if (this.o.el === 'ice') this.shell.rotation.y = t * 2.4;
      return;
    }
    this.lit = Math.min(1, this.lit + dt * 0.9);
    const k = LP.smooth(0, 1, this.lit);
    this.shell.scale.setScalar(Math.max(0.01, 1 - k));
    this.shell.visible = k < 0.98;
    this.star.scale.setScalar(0.55 + k * 0.75 + Math.sin(t * 3) * 0.05 * k);
    this.star.position.y = 3.2 + Math.sin(t * 1.7) * 0.12;
    this.halo.material.opacity = k * 0.62;
    this.beam.scale.set(k * (0.85 + Math.sin(t * 2.2) * 0.12), k, k);
  }
}
