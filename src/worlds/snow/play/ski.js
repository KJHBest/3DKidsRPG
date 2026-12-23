// 활강: 활강로에서는 아래로 쌩쌩 밀리고, 점프대 끝에서는 얼음 기둥 위 별까지 정확히 날아간다
import * as THREE from 'three';
import { U } from '../../../gfx/materials.js';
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
    if (game.level.skiHold || p.state !== 'play' || !p.onGround || p.mounted || p.vehicle) return;
    const { x, y, z } = p.pos;
    if (x > -50 || z < -14 || z > 40) return;
    if (Math.hypot(x + 124.6, z - 5.6) < 6) return; // 경주 출발선 둘레는 판판한 쉼터
    const q = L.probe(x, z, this.pts);
    if (q.d > this.half || q.u > this.pts.length - 1.02 || y - p.radius > L.height(x, z) + 0.9) return;
    const len = Math.hypot(...q.dir);
    const dx = q.dir[0] / len;
    const dz = q.dir[1] / len;
    // 꼭대기에서는 내리막을 바라볼 때만 출발한다(발판으로 걸어가는데 끌려가지 않게)
    if (q.u < 0.6 && Math.sin(p.facing) * dx + Math.cos(p.facing) * dz < 0.35) return;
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

/**
 * 활강 경주 다듬기: 세는 동안 발판 위에 붙잡아 첫 고리를 바라보게 하고,
 * 첫 고리를 놓친 채 5초가 지나면 출발선으로 데려온다(다른 길로 미끄러진 아이도 바로 다시 할 수 있다).
 */
export function holdStart(b, race) {
  const pad = race.pos.clone();
  const first = race.rings[0].p;
  const face = Math.atan2(first.x - pad.x, first.z - pad.z);
  const sim = race.sim.bind(race);
  const play = race.play.bind(race);
  race.sim = (dt, game) => {
    const p = game.player;
    const hold = race.state === 'count' && !p.mounted;
    b.level.skiHold = hold;
    if (hold) {
      p.pos.x = pad.x;
      p.pos.z = pad.z;
      p.vel.x = p.vel.z = 0;
      p.externalV.x = p.externalV.z = 0;
      p.facing = face;
      const c = game.camera;
      const turn = face + Math.PI - c.yaw;
      c.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 5);
      c.manual = Math.max(c.manual, 0.1);
    }
    sim(dt, game);
  };
  race.play = (dt, game) => {
    const p = game.player;
    if (race.i === 0 && race.used > 5 && p.pos.distanceTo(first) > race.R + 1) {
      p.pos.copy(pad);
      p.pos.y += p.radius + 0.1;
      p.vel.set(0, 0, 0);
      race.state = 'count';
      race.t = 0;
      race.n = -1;
      race.away = 0;
      race.used = 0;
      race.left = race.time0;
      game.toast('출발선에서 다시! 노란 고리 쪽으로 가자.');
      return false;
    }
    return play(dt, game);
  };
  return race;
}
/** 활강할 때 눈이 새하얗게 날아가지 않게 번짐과 안개를 낮춘다 */
export class SkiGlare {
  constructor(b) {
    this.k = 0;
    b.entity(this);
  }
  update(dt, t, game) {
    const { x, y, z } = game.player.pos;
    const near = y > 11 && x < -52 && z > -16 && z < 62;
    const want = near ? 1 : 0;
    if (this.k === want) return;
    this.k += Math.sign(want - this.k) * Math.min(Math.abs(want - this.k), dt * 1.4);
    const { grade } = game.level.def.theme;
    const { bloom } = game.renderer;
    if (bloom) bloom.strength = (grade.bloom ?? 0.32) * (1 - 0.55 * this.k);
    this.fog ??= U.uFogHeight.value.z;
    U.uFogHeight.value.z = this.fog * (1 - 0.6 * this.k);
  }
}
