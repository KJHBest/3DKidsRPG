// 별자리 의식: 잠든 별 셋을 불·물·얼음으로 깨우면 별 계단이 하늘에 놓이고 무지개 문이 열린다.
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { glowSprite } from '../../gfx/materials.js';
import { mesh, elementIcon, starGeo } from '../../world/entities.js';
import { starSlab, tube } from './shapes.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const { merge, place, cyl, smooth } = LP;
const COLOR = { fire: 0xff9a6a, water: 0x6fc4ff, ice: 0xc6f3ff };
const WORD = { fire: '불', water: '물', ice: '얼음' };

/** 받침 위에 떠 있는 잠든 별 하나 */
class SleepyStar {
  constructor(b, x, z, el, group) {
    this.el = el;
    this.need = el;
    this.key = 'plot:star-' + el;
    this.group = group;
    this.reacts = [el];
    this.active = true;
    this.isGate = true;
    this.cull = true;
    this.pos = V(x, b.heightAt(x, z), z);
    this.aim = V(x, this.pos.y + 1.5, z);
    this.reach = 1.7;
    this.k = 0;
    this.g = new THREE.Group();
    this.g.position.copy(this.pos);
    this.g.add(
      mesh(
        merge([
          cyl(1.35, 1.7, 0.4, 5, 0xfff0d2),
          cyl(0.75, 1.0, 1.1, 5, 0x4b57b4, { top: 0x8794ee }).translate(0, 0.4, 0),
          cyl(1.05, 0.8, 0.3, 5, 0xffcf5e).translate(0, 1.5, 0),
          ...[0, 1, 2, 3, 4].map((i) =>
            place(elementIcon(el, 0.42, COLOR[el]), { z: 0.98, y: 0.95 }).rotateY((i / 5) * Math.PI * 2),
          ),
        ]),
      ),
    );
    this.star = new THREE.Group();
    this.dim = mesh(starGeo(1.05, 0.46, 0x7f88cf), 'std');
    this.lit = mesh(starGeo(1.08, 0.48, COLOR[el]), 'glow', false);
    this.icon = mesh(place(elementIcon(el, 0.95), { z: 0.34 }), 'softglow', false);
    this.lit.visible = false;
    this.star.add(this.dim, this.lit, this.icon);
    this.star.position.y = 3.2;
    this.halo = glowSprite(COLOR[el], 7, 0);
    this.halo.position.y = 3.2;
    this.g.add(this.star, this.halo);
    b.scene.add(this.g);
    this.col = b.level.physics.addDynamic(new THREE.CylinderGeometry(1.0, 1.6, 4.3, 8).translate(0, 2.15, 0), this.g, {
      entity: this,
    });
  }
  onContact(p) {
    if (!this.active) return;
    if (!this.group.awake) p.game.hint('sleepy', '별자리가 쿨쿨 자고 있어. 별등 셋을 먼저 켜야 깨어나.');
    else if (p.element === this.need) this.hit(p.element, p.game);
    else p.game.hint('con' + this.need, `이 별은 ${WORD[this.need]} 별이야. ${WORD[this.need]} 슬라임으로 깨워 줘!`);
  }
  hit(el, game) {
    if (!this.active) return;
    if (!this.group.awake) return this.onContact(game.player);
    this.active = false;
    this.lit.visible = true;
    this.dim.visible = false;
    game.audio.sfx('star');
    game.particles.burst({
      pos: this.g.position.clone().setY(this.pos.y + 3.2),
      colors: [COLOR[this.need], 0xffffff, 0xffe27a],
      count: 50,
      speed: 9,
      glow: 2,
      gravity: -3,
      life: 1.4,
    });
    game.onSolved(this, true);
    game.level.remember(this.key);
    this.group.wake(game);
  }
  /** 전에 깨운 별은 깨어 있는 채로 시작한다 */
  resume() {
    this.active = this.dim.visible = false;
    this.lit.visible = true;
    this.k = 1;
  }
  update(dt, t) {
    if (!this.active) this.k = Math.min(1, this.k + dt);
    this.star.rotation.y = Math.sin(t * 0.9 + this.pos.x) * 0.5 + (this.active ? 0 : t);
    this.star.position.y = 3.2 + smooth(0, 1, this.k) * 1.6 + Math.sin(t * 1.5 + this.pos.x) * 0.15;
    this.halo.position.y = this.star.position.y;
    this.halo.material.opacity = this.k * 0.7;
  }
}

/** 도도솔솔라라솔 */
const TWINKLE = [0, 0, 4, 4, 5, 5, 4];
/** 세 별 + 별 계단. steps: [[x,y,z], ...] 계단 윗면 가운데 */
export class Constellation {
  constructor(b, { spots, steps, onDone }) {
    this.id = 'stardoor'; // 별등이 켜질 때마다 신호를 받는다
    this.cull = false;
    this.lamps = 0;
    this.tune = 0;
    this.woke = 0;
    this.k = 0;
    this.done = false;
    this.onDone = onDone;
    this.pos = V(spots[1][0], b.heightAt(spots[1][0], spots[1][1]), spots[1][1]);
    this.stars = spots.map(([x, z, el]) => b.entity(new SleepyStar(b, x, z, el, this)));
    this.steps = steps.map(([x, y, z], i) => {
      const g = new THREE.Group();
      const c = [0xffb3ab, 0xffd08c, 0xfff0a0, 0xa8ecb4, 0xa4d6ff, 0xcfbcff][i % 6];
      g.add(mesh(merge([starSlab(2.75, 0.55, c).translate(0, -0.28, 0), starSlab(1.7, 0.2, 0xfffdf0).translate(0, 0.02, 0)])));
      const halo = glowSprite(c, 9, 0.35);
      halo.position.y = -0.6;
      g.add(halo);
      g.position.set(x, y - 0.02, z);
      g.visible = false;
      b.scene.add(g);
      const col = b.level.physics.addDynamic(new THREE.CylinderGeometry(2.35, 2.1, 0.6, 10).translate(0, -0.28, 0), g, {
        entity: this,
      });
      col.enabled = false;
      return { g, col, y, halo };
    });
    this.line = mesh(
      tube([...spots.map(([x, z]) => [x, this.pos.y + 4.9, z]), ...steps.map(([x, y, z]) => [x, y + 0.1, z])], 0.07, 0xfff2b0, {
        n: 60,
        sides: 5,
      }),
      'softglow',
      false,
    );
    this.line.visible = false;
    b.scene.add(this.line);
  }
  get awake() {
    return this.lamps >= 3;
  }
  signal() {
    this.lamps++;
  }
  wake(game) {
    this.woke++;
    const left = 3 - this.woke;
    if (left) return game.toast(`별이 깨어났어! ${left}개만 더!`);
    this.done = true;
    this.line.visible = true;
    game.audio.sfx('solve');
    game.toast('별 계단이 나타났어! 소원의 나무로 가자!');
    this.onDone?.(game);
    const s = this.steps[2].g.position;
    game.showSpot?.(s.clone(), 0);
  }
  /** 별등 셋을 켠 뒤라면 깨운 별도 이어 간다. 셋 다 깨웠으면 별 계단이 이미 놓여 있다 */
  resume(lamps, did) {
    this.lamps = lamps;
    if (!this.awake) return;
    for (const s of this.stars) {
      if (!did(s.key)) continue;
      s.resume();
      this.woke++;
    }
    if (this.woke < 3) return;
    this.done = this.line.visible = true;
    this.k = 99;
    for (const s of this.steps) s.g.visible = s.col.enabled = true;
    this.onDone?.(null);
  }
  /** 밟는 순서대로 '작은 별' 한 소절. 한 칸 오를 때마다 음도 이어진다 */
  _tune(dt, game) {
    const p = game.player;
    this.steps.forEach((s, i) => {
      s.glow = Math.max(0, (s.glow ?? 0) - dt * 1.4);
      const q = s.g.position;
      const on = p.onGround && Math.abs(p.pos.y - p.radius - s.y) < 0.8 && Math.hypot(p.pos.x - q.x, p.pos.z - q.z) < 2.6;
      if (on && !s.on) {
        s.glow = 1;
        game.audio.sfx('note', { n: TWINKLE[this.tune++ % TWINKLE.length] });
        game.particles.burst({ pos: q.clone().setY(q.y + 0.4), colors: [0xffe27a, 0xffffff, 0xff9fd0], count: 16, radius: 1.6, speed: 4, up: 1.4, size: 0.28, gravity: -2, life: 1.1, glow: 1.8 });
      }
      s.on = on;
      s.halo.material.opacity = 0.35 + s.glow * 0.6;
      s.g.position.y = s.y - 0.02 - s.glow * 0.1;
    });
  }
  update(dt, t, game) {
    if (!this.done) return;
    this.k += dt * 2.2;
    this._tune(dt, game);
    this.steps.forEach((s, i) => {
      const k = LP.clamp(this.k - i * 0.6);
      if (k <= 0) return;
      if (!s.g.visible) {
        s.g.visible = true;
        s.col.enabled = true;
        game.audio.sfx('note', { n: i * 2 });
        game.particles.burst({ pos: s.g.position, colors: [0xffe27a, 0xffffff], count: 24, speed: 6, glow: 2 });
      }
      s.g.scale.setScalar(0.2 + 0.8 * smooth(0, 1, k));
    });
  }
}
