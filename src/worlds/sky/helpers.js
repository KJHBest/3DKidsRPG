// 추억 고리의 도우미: 두 번 떨어지면 폭신한 구름이 나타나 다음 섬까지 통통 튕겨 준다. 섬을 깨우면 다음 징검돌이 반짝인다.
import * as THREE from 'three';
import { softCloud } from './shapes.js';
import { MEMORY, RING } from './map.js';
import { V, clamp } from '../../world/toys/kit.js';
import { mesh } from '../../world/entities.js';

const near = (p, m) => Math.hypot(p.x - m.x, p.z - m.z);

export class MemoryHelper {
  constructor(b) {
    this.cull = false;
    this.pos = V(RING.x, MEMORY[0].y, RING.z);
    this.falls = 0;
    this.k = 0;
    this.home = 0;
    this.cloud = mesh(softCloud({ r: 2.2, n: 6, seed: 9, light: 0xfff0c8, dark: 0xffb8d0 }), 'cloud', false);
    this.cloud.visible = false;
    b.scene.add(this.cloud);
    this.blink = 0;
  }
  /** 섬 i와 다음 섬 사이의 한가운데 */
  gap(i) {
    const [m, n] = [MEMORY[i], MEMORY[(i + 1) % MEMORY.length]];
    return V((m.x + n.x) / 2 + (m.x + n.x - RING.x * 2) * 0.03, (m.y + n.y) / 2, (m.z + n.z) / 2 + (m.z + n.z - RING.z * 2) * 0.03);
  }
  /** 섬이 깨어나면 그 다음 징검돌에 별가루를 뿌려 갈 곳을 알려 준다 */
  woke(game, m) {
    const i = MEMORY.findIndex((q) => near(q, m) < 1);
    if (i < 0) return;
    this.lead = this.gap(i);
    this.leadT = 5;
    game.audio.sfx('note', { n: i });
  }
  update(dt, t, game) {
    this.k = clamp(this.k + (this.on ? dt * 2 : -dt * 2));
    this.cloud.visible = this.k > 0;
    if (this.k > 0) this.cloud.scale.set(this.k * (1 + this.sq * 0.25), this.k * (0.8 - this.sq * 0.4), this.k * (1 + this.sq * 0.25));
    this.sq = Math.max(0, (this.sq ?? 0) - dt * 3);
    if (!(this.leadT > 0)) return;
    this.leadT -= dt;
    this.blink -= dt;
    if (this.blink > 0) return;
    this.blink = 0.22;
    game.particles.burst({ pos: this.lead.clone().setY(this.lead.y + 0.6), colors: [0xffe27a, 0xffffff, 0xff9fd0], count: 7, radius: 2, speed: 2, up: 1.6, size: 0.3, gravity: -1.5, life: 1.2, glow: 1.8 });
  }
  step(dt, game) {
    const p = game.player;
    const here = near(p.pos, RING) < 44 && p.pos.y > MEMORY[0].y - 14;
    if (!here) return;
    if (p.onGround && p.state === 'play') {
      const i = MEMORY.findIndex((m) => near(p.pos, m) < 8.8);
      if (i >= 0) this.home = i;
    }
    if (p.state === 'bubble') {
      if (!this.fell) {
        this.fell = true;
        if (++this.falls === 2) {
          this.on = true;
          game.toast('폭신 구름이 도와주러 왔어! 떨어져도 통통!');
          game.audio.sfx('solve');
        }
      }
    } else this.fell = false;
    if (!this.on) return;
    // 지금 뛰는 틈 바로 아래를 따라다닌다
    const over = p.onGround || p.state !== 'play' ? this.gap(this.home) : V(p.pos.x, 0, p.pos.z);
    const y = MEMORY[this.home].y - 1.7;
    this.cloud.position.lerp(V(over.x, y, over.z), Math.min(1, dt * (p.onGround ? 3 : 14)));
    const c = this.cloud.position;
    if (p.state === 'play' && !p.mounted && !p.onGround && p.vel.y < 0 && p.pos.y < c.y + 1.3 && p.pos.y > c.y - 3 && Math.hypot(p.pos.x - c.x, p.pos.z - c.z) < 3) {
      p.pos.y = c.y + 1.3;
      p.launch(13);
      this.sq = 1;
      game.audio.sfx('bounce');
      game.particles.burst({ pos: p.pos.clone(), colors: [0xffffff, 0xffd8e8], count: 16, speed: 5, size: 0.4, gravity: -2, life: 0.8 });
    }
  }
}
