// 온천 목욕: 탕에 몸을 담그고 있으면 볼이 발그레. 하트도 꽉 차고 유자 향이 난다
import * as THREE from 'three';
import { glowSprite } from '../../../gfx/materials.js';

const _v = new THREE.Vector3();

export class HotBath {
  /** o: { x, z, r, y(물 높이), n(소리 높이) } */
  constructor(b, o) {
    this.o = o;
    this.pos = new THREE.Vector3(o.x, o.y, o.z);
    this.mark = { icon: 'game', label: '따끈 온천탕' };
    this.t = 0;
    this.done = false;
    this.steam = 0;
    this.b = b;
    b.entity(this);
    // 물 위에 낮게 깔린 뽀얀 김
    for (let i = 0; i < 3; i++) {
      const mist = glowSprite(0xffeadc, o.r * 1.5, 0.2);
      b.object(
        mist,
        (dt, t) => {
          const a = t * 0.16 + i * 2.1;
          mist.position.set(
            o.x + Math.cos(a) * o.r * 0.5,
            o.y + 1.4 + Math.sin(t * 0.6 + i) * 0.4,
            o.z + Math.sin(a) * o.r * 0.5,
          );
        },
        { cull: 70 },
      );
    }
  }
  step(dt, game) {
    const p = game.player;
    const d = Math.hypot(p.pos.x - this.o.x, p.pos.z - this.o.z);
    const wet = p.state === 'play' && !p.mounted && d < this.o.r - 0.3 && p.pos.y - p.radius < this.o.y - 0.15;
    if (wet && !this.wet) {
      game.audio.sfx('splash');
      game.particles.burst({
        pos: p.pos,
        colors: [0xffffff, 0xffe0c8],
        count: 18,
        speed: 5,
        up: 0.8,
        gravity: -14,
        size: 0.16,
      });
      if (!this.done) game.toast('따끈따끈~ 가만히 있어 볼까?');
    }
    this.wet = wet;
    if (!wet) {
      this.t = Math.max(0, this.t - dt * 2);
      return;
    }
    this.t += dt;
    if (this.t < 3 || this.t > 90) return;
    this.t = 100;
    p.model.emote?.('love');
    game.audio.sfx('heart');
    game.particles.burst({
      pos: p.pos,
      colors: [0xffb3c8, 0xffd9a0, 0xffffff],
      count: 40,
      speed: 5,
      up: 0.7,
      size: 0.24,
      life: 1.4,
      gravity: 1,
    });
    p.hearts = p.maxHearts;
    game.ui?.setHearts(p.hearts, p.maxHearts);
    if (this.done) return;
    this.done = true;
    game.toast('아~ 좋다! 온몸이 말랑말랑 풀렸어.');
    this.b.toy.kit.coins(_v.copy(p.pos).clone(), 6);
  }
  update(dt, t, game) {
    if (game.player.pos.distanceTo(this.pos) > 70 || (this.steam -= dt) > 0) return;
    this.steam = 0.1;
    const a = Math.random() * 6.28;
    const r = Math.sqrt(Math.random()) * this.o.r;
    game.particles.burst({
      pos: _v.set(this.o.x + Math.cos(a) * r, this.o.y + 0.2, this.o.z + Math.sin(a) * r),
      colors: [0xffffff, 0xf6eef4],
      count: 1,
      speed: 0.3,
      vel: { x: 0.3, y: 1.3, z: 0 },
      gravity: 0.4,
      size: 0.2,
      grow: 1.3,
      life: 2.6,
      drag: 0.2,
    });
  }
}
