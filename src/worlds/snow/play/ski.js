// 활강: 활강로에서는 아래로 쌩쌩 밀리고, 점프대 끝에서는 얼음 기둥 위 별까지 정확히 날아간다
import * as THREE from 'three';
import * as L from '../layout.js';

const _v = new THREE.Vector3();
const RISE = 30; // 솟을 때 중력
const FALL = 40; // 내려올 때 중력

/** 비탈 길 하나. pts:[[x,z,y]...] 위→아래, half: 절반 폭, top: 가장 빠른 속도 */
class SkiRun {
  constructor(b, { pts, half, top }) {
    Object.assign(this, { pts, half, top });
    this.t = 0;
    const self = this;
    b.level.slips.push({
      y: 0,
      contains(x, z) {
        if (!self.on) return false;
        this.y = L.height(x, z);
        return true;
      },
    });
    b.entity(this);
  }
  step(dt, game) {
    this.on = false;
    const p = game.player;
    if (p.state !== 'play' || !p.onGround || p.mounted || p.vehicle) return;
    const { x, y, z } = p.pos;
    if (x > -50 || z < -14 || z > 40) return;
    const q = L.probe(x, z, this.pts);
    if (q.d > this.half || q.u > this.pts.length - 1.02 || y - p.radius > L.height(x, z) + 0.9) return;
    const len = Math.hypot(...q.dir);
    const dx = q.dir[0] / len;
    const dz = q.dir[1] / len;
    const v = p.vel.x * dx + p.vel.z * dz;
    if (v < 1.5) return; // 거슬러 걸어 올라갈 수도 있다
    this.on = true;
    const push = v < this.top ? 24 * dt : 8 * dt;
    // 바라보는 쪽으로 잘 휘어지게: 옆으로 가려는 만큼 밀어 주고, 옆 빠르기는 조금씩 줄인다
    const want = -Math.sin(p.facing) * dz + Math.cos(p.facing) * dx;
    const side = -p.vel.x * dz + p.vel.z * dx;
    const turn = (want * 26 - side * 1.6) * dt;
    p.externalV.x += dx * push - dz * turn - (x - q.x) * 0.6 * dt;
    p.externalV.z += dz * push + dx * turn - (z - q.z) * 0.6 * dt;
  }
  update(dt, t, game) {
    if (!this.on || (this.t -= dt) > 0) return;
    this.t = 0.03;
    const p = game.player;
    game.particles.burst({
      pos: _v.copy(p.pos).setY(p.pos.y - 0.4),
      colors: [0xffffff, 0xcdefff],
      count: 2,
      speed: 3,
      up: 0.7,
      size: 0.16,
      life: 0.6,
      gravity: -6,
    });
  }
}
/** 점프대 끝. 밟으면 to 까지 곧장 날아간다 */
class SkiLaunch {
  constructor(b, { x, y, z, r, up, to }) {
    this.pos = new THREE.Vector3(x, y, z);
    this.to = new THREE.Vector3(...to);
    this.r = r;
    this.up = up;
    this.cool = 0;
    this.left = 0;
    const peak = (up * up) / (2 * RISE);
    this.time = up / RISE + Math.sqrt((2 * (peak + y - to[1])) / FALL);
    this.mark = { icon: 'game', label: '스키 점프대' };
    b.entity(this);
  }
  step(dt, game) {
    const p = game.player;
    this.cool -= dt;
    if (this.left > 0) {
      this.left -= dt;
      if (p.state !== 'play' || p.mounted || (p.onGround && this.left < this.time - 0.3)) {
        this.left = 0;
        return;
      }
      // 공중에서 별 쪽으로 살짝 이끌어 준다
      const k = 1 / Math.max(0.12, this.left);
      p.vel.x = (this.to.x - p.pos.x) * k;
      p.vel.z = (this.to.z - p.pos.z) * k;
      if (this.left <= 0) p.vel.x = p.vel.z = 0;
      return;
    }
    if (this.cool > 0 || p.state !== 'play' || p.mounted || p.vehicle) return;
    if (Math.abs(p.pos.y - this.pos.y) > 2.4 || Math.abs(p.pos.x - this.pos.x) > 1.6) return;
    if (Math.abs(p.pos.z - this.pos.z) > this.r) return;
    this.cool = 1;
    this.left = this.time;
    p.launch(this.up);
    p.model.emote?.('wheee');
    game.audio.sfx('whoosh');
    game.toast('슈우우웅~!');
    game.particles.burst({ pos: p.pos, colors: [0xffffff, 0xffc58a, 0xbfeaff], count: 34, speed: 8, up: 0.5 });
  }
}
export function skiing(b, launch) {
  new SkiRun(b, { pts: L.RUN, half: 9, top: 17 });
  new SkiRun(b, { pts: L.JUMP, half: 7.5, top: 14 });
  return new SkiLaunch(b, launch);
}
