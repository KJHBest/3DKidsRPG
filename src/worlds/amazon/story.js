// 줄거리 장치: 잠든 석상 셋, 신전 문, 그리고 순서를 건너뛰지 못하게 하는 숲의 방울
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import * as E from '../../world/entities.js';
import * as L from './layout.js';
import { limb } from './shape.js';
import { slimeStatue } from './ruins.js';
import { Thing, V, party } from './kit.js';

const LOOK = {
  fire: { name: '불', c: 0xff7a3c, glow: 0xffc04d, call: '콜콜... 따뜻한 불꽃이 있으면 일어날 텐데...' },
  water: { name: '물', c: 0x3f9ff0, glow: 0x9fe6ff, call: '쿨쿨... 시원한 물 세수를 하고 싶어...' },
  ice: { name: '얼음', c: 0x7fd8f0, glow: 0xe0fbff, call: '음냐... 차가운 얼음 이불이 좋은데...' },
};

/** 속성을 쏘면 하품하며 깨어나 춤추는 큰 석상 */
export class Sleeper extends Thing {
  constructor(b, o) {
    super(b, o.x, null, o.z, 7);
    const look = LOOK[o.el];
    Object.assign(this, { o, look, reacts: [o.el], active: true, reach: 2.8, k: 0, zt: 0 });
    this.aim = this.pos.clone().setY(this.pos.y + 2.6);
    this.mark = { icon: 'gem', label: `잠든 ${look.name} 석상` };
    const base = LP.merge([
      LP.cyl(3.3, 3.6, 0.5, 8, 0xe2c48e, { top: 0xfff3d2 }),
      LP.cyl(2.8, 3, 0.45, 8, look.c, { top: look.glow }).translate(0, 0.45, 0),
    ]);
    this.mesh(base);
    b.level.physics.addStatic(
      new THREE.CylinderGeometry(3.3, 3.6, 0.9, 12).translate(this.pos.x, this.pos.y + 0.45, this.pos.z),
    );
    this.body = new THREE.Group();
    this.body.position.y = 0.9;
    this.body.rotation.y = o.ry ?? 0;
    this.g.add(this.body);
    const s = slimeStatue({ r: 2.3, h: 3.4, seed: 3 });
    this.body.add(b.mesh(s.stone));
    this.eyes = b.mesh(s.eyes, 'softglow', false);
    this.eyes.visible = false;
    this.lids = b.mesh(
      LP.merge(
        [-1, 1].map((k) =>
          limb(
            [
              [k * 0.95 - 0.36, 1.9, 2.05],
              [k * 0.95, 1.66, 2.22],
              [k * 0.95 + 0.36, 1.9, 2.05],
            ],
            0.09,
            0.09,
            0x6b4a3a,
          ),
        ),
      ),
    );
    this.body.add(this.eyes, this.lids);
    this.gem = this.mesh(E.elementIcon(o.el, 1, look.c), 'softglow', false);
    b.level.physics.addDynamic(new THREE.CylinderGeometry(1.6, 2.4, 3.4, 10).translate(0, 1.7, 0), this.body, {
      entity: this,
    });
  }
  onContact(p) {
    if (this.active && p.element === this.o.el) this.hit(this.o.el, p.game);
  }
  hit(el, game) {
    if (!this.active) return;
    this.active = false;
    this.mark = null;
    this.eyes.visible = true;
    this.lids.visible = false;
    this.k = 1;
    game.audio.sfx('solve');
    party(game, V(this.pos.x, this.pos.y + 3, this.pos.z), 50);
    game.onSolved(this, true);
    this.o.onWake(game, this);
  }
  update(dt, t, game) {
    this.gem.position.set(0, 5.6 + Math.sin(t * 2) * 0.2, 0);
    this.gem.rotation.y = t * 1.4;
    if (this.active) {
      const breathe = Math.sin(t * 1.5) * 0.025;
      this.body.scale.set(1 - breathe, 1 + breathe, 1 - breathe);
      if ((this.zt -= dt) < 0) {
        this.zt = 1.1;
        game.particles.burst({
          pos: V(this.pos.x + 1.4, this.pos.y + 4.4, this.pos.z),
          colors: [0xffffff, 0xcfe8ff],
          count: 1,
          speed: 0.6,
          up: 1,
          size: 0.34,
          gravity: 0.6,
          life: 1.6,
          glow: 1,
        });
      }
      if (this.near(game, 9, 5)) game.hint('sleep' + this.o.el, this.look.call);
      return;
    }
    this.k = Math.max(0, this.k - dt * 0.35);
    const hop = Math.abs(Math.sin(t * 4)) * (0.16 + this.k);
    this.body.position.y = 0.9 + hop;
    this.body.scale.set(1 + (0.3 - hop) * 0.1, 1 + hop * 0.1, 1 + (0.3 - hop) * 0.1);
  }
}

/** 석상이 깨어난 수만큼 보석이 켜지는 신전 문 */
export class TempleDoor extends E.Door {
  onContact(p) {
    const left = this.needs - this.n;
    if (left > 0)
      p.game.hint('temple' + this.n, `신전 문이 잠들어 있어. 석상 ${left}개를 ${this.n ? '더 ' : ''}깨우면 열릴 거야!`);
  }
  signal(game) {
    if (this.n >= this.needs) return;
    this.gems[this.n].material = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd24d).multiplyScalar(1.7) });
    this.n++;
    const left = this.needs - this.n;
    if (left > 0) {
      game.toast(`석상이 깨어났어! ${left}개만 더! ${'★'.repeat(this.n)}${'☆'.repeat(left)}`);
      return;
    }
    this.t = 0.001;
    this.col.enabled = false;
    game.audio.sfx('door');
    game.toast('석상 셋이 모두 깨어났다! 신전 문이 열려!');
    game.showSpot?.(this.g.position.clone().add(V(0, this.h * 0.5, 0)), this.g.rotation.y);
  }
}

/**
 * 아직 길이 열리지 않은 곳에 들어온 슬라임을 방울로 데려다준다(놀이기구에서 뛰어내려도 순서를 건너뛸 수 없다).
 * list: [{in(x,y,z), open(), back:[x,z], msg}]
 */
export class Guard {
  constructor(b, list) {
    this.b = b;
    this.list = list;
    this.t = 0;
  }
  step(dt, game) {
    const p = game.player;
    if (p.state !== 'play' || p.mounted || !p.onGround) return;
    const { x, y, z } = p.pos;
    const bad = this.list.find((r) => !r.open() && r.in(x, y, z));
    if (!bad) return;
    const [bx, bz] = bad.back;
    p.bubbleTo(V(bx, (this.b.heightAt(bx, bz) ?? 0) + 0.6, bz), { msg: bad.msg, yaw: bad.yaw });
  }
}
export const onPlateau = (x, y, z) => y > 14 && L.cliffD(x, z) > 2;
export const inGorge = (x, y, z) =>
  y < 15 && z < 0 && L.cliffD(x, z) > 3 && Math.min(L.gorgeD(x, z), L.caveD(x, z), L.wellD(x, z)) < 5;
export const inTemple = (x, y, z) => z < L.GATE_Z - 1 && Math.abs(x) < 34 && y > 20.8 && (Math.abs(x) < 26 || y > 27);
