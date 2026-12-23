// 놀이 다듬기 도구(사막과 설원이 함께 쓴다): 기구 카메라 연출, 탈것이 있어야 하는 경주, 미끄러지는 비탈
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';

const _v = new THREE.Vector3();
/** from 에서 to 를 바라보는 카메라 yaw (0 = −Z) */
export const yawTo = (from, to) => Math.atan2(from[0] - to[0], from[1] - to[1]);

/** 기구를 타는 동안 매 프레임 fn(view, dt, game, ride) 로 카메라를 다듬는다. 손으로 돌리면 그쪽이 우선이다 */
export function film(ride, fn) {
  const look = ride.look.bind(ride);
  ride.look = (dt, t, game) => {
    look(dt, t, game);
    if (ride.m) fn(ride.view, dt, game ?? ride.game, ride);
    else ride.shot = null;
  };
  return ride;
}

/**
 * 탈것을 타야 시작되는 고리 경주. 걸어서 발판을 밟으면 탈것까지 반짝이 길이 이어진다.
 * o:{ids:[탈것 id], say:'낙타를 타고 와 봐!', r(탈것으로 이만큼 다가오면 시작)}
 */
export function needRide(b, race, { ids, say, r = 3 }) {
  const { level } = b;
  const cars = () => ids.map((id) => level.vehicles[id]).filter(Boolean);
  const mine = (p) => cars().some((c) => c.v === p.vehicle || c.driver === p);
  const sim = race.sim.bind(race);
  const play = race.play.bind(race);
  let trail = 0;
  let puff = 0;
  let told = 0;
  race.sim = (dt, game) => {
    const p = game.player;
    if (race.state !== 'idle') {
      sim(dt, game);
      return;
    }
    const d = race.flat(p.pos);
    if (p.vehicle && mine(p)) {
      race.cool -= dt;
      if (d > r + 2) race.ready = true;
      if (race.ready && race.cool <= 0 && d < r && Math.abs(p.pos.y - race.pos.y) < 5) {
        race.ready = false;
        trail = 0;
        race.start(game);
      }
      return;
    }
    // 걸어서 왔다: 시작하지 않고 탈것 쪽을 알려 준다
    race.cool = Math.max(race.cool, 0.1);
    sim(dt, game);
    told -= dt;
    if (d < 1.7 && p.state === 'play' && told <= 0) {
      told = 6;
      trail = 5;
      game.toast(say);
      game.audio.sfx('bell');
    }
    if (trail <= 0) return;
    trail -= dt;
    if ((puff -= dt) > 0) return;
    puff = 0.05;
    const to = cars().sort((a, c) => a.pos.distanceTo(p.pos) - c.pos.distanceTo(p.pos))[0];
    if (!to) return;
    const k = (5 - trail) * 0.7;
    _v.lerpVectors(p.pos, to.pos, k % 1);
    _v.y = (b.heightAt(_v.x, _v.z) ?? _v.y) + 1 + Math.sin(k * 9) * 0.3;
    game.particles.burst({ pos: _v, colors: [0xffe066, 0xffffff, 0x9fe8ff], count: 2, speed: 0.5, gravity: 0, size: 0.24, life: 1.1, glow: 2 }); // prettier-ignore
  };
  race.play = (dt, game) => {
    if (game.player.vehicle) return play(dt, game);
    race.used += dt;
    game.hint('needride-' + ids[0], say);
    return null;
  };
  return race;
}

/** 비탈 홈: 아래로 쌩쌩 밀린다. pts:[[x,z,y]...] 위→아래. height(x,z): 땅 높이 */
export class Chute {
  constructor(b, { pts, half = 4.5, top = 18, height, colors, lines }) {
    Object.assign(this, { pts, half, top, colors, lines, h: height, t: 0, on: false });
    const xs = pts.map((p) => p[0]);
    const zs = pts.map((p) => p[1]);
    this.box = [Math.min(...xs) - half, Math.max(...xs) + half, Math.min(...zs) - half, Math.max(...zs) + half];
    const self = this;
    b.level.slips.push({
      y: 0,
      contains(x, z) {
        if (!self.on) return false;
        this.y = height(x, z);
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
    const [x0, x1, z0, z1] = this.box;
    if (x < x0 || x > x1 || z < z0 || z > z1) return;
    const q = LP.distToPath(x, z, this.pts);
    if (q.d > this.half || (q.i === this.pts.length - 2 && q.t > 0.95) || y - p.radius > this.h(x, z) + 0.9) return;
    const [a, c] = [this.pts[q.i], this.pts[q.i + 1]];
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const [dx, dz] = [(c[0] - a[0]) / len, (c[1] - a[1]) / len];
    const v = p.vel.x * dx + p.vel.z * dz;
    if (v < 1.5) return; // 거슬러 걸어 올라갈 수도 있다
    this.on = true;
    const push = (v < this.top ? 24 : 8) * dt;
    const want = -Math.sin(p.facing) * dz + Math.cos(p.facing) * dx;
    const turn = (want * 20 - (-p.vel.x * dz + p.vel.z * dx) * 1.6) * dt;
    p.externalV.x += dx * push - dz * turn - (x - q.x) * 1.4 * dt;
    p.externalV.z += dz * push + dx * turn - (z - q.z) * 1.4 * dt;
    if (v > 9) game.hint('chute', this.lines);
  }
  update(dt, t, game) {
    if (!this.on || (this.t -= dt) > 0) return;
    this.t = 0.03;
    const p = game.player.pos;
    game.particles.burst({ pos: _v.copy(p).setY(p.y - 0.4), colors: this.colors, count: 2, speed: 3, up: 0.7, size: 0.18, life: 0.6, gravity: -6 }); // prettier-ignore
  }
}

/**
 * 빙글빙글·흔들흔들 기구: 처음 wide 초는 멀리서 다 보여 주고, 그다음엔 슬라임 가까이로 다가간다.
 * o:{wide, dist, pitch, yaw, k(가운데 0 .. 1 슬라임), lift(바라보는 점을 올리는 높이), chase(날아가는 쪽을 뒤에서 본다)}
 */
export function closer(ride, { wide = 5, dist = 11, pitch = 0.2, yaw = null, k = 0.65, lift = 0, chase = false }) {
  const far = { dist: ride.view.dist, focus: ride.view.focus.clone() };
  const mid = far.focus.clone();
  ride.view.focus = mid;
  return film(ride, (v, dt, game) => {
    ride.shot = (ride.shot ?? 0) + (ride.phase === 'ride' ? dt : 0);
    const e = LP.smooth(wide, wide + 1.6, ride.shot);
    v.dist = LP.lerp(far.dist, dist, e);
    v.pitch = LP.lerp(far.pitch ?? v.pitch, pitch, dt * 2);
    if (yaw != null) v.yaw = yaw;
    const { vel } = ride;
    if (chase && e > 0.02 && Math.hypot(vel.x, vel.z) > 4) {
      v.yaw = Math.atan2(vel.x, vel.z) + Math.PI + 0.75;
      v.rate = 9;
    } else v.rate = 1.2;
    mid.copy(far.focus).lerp(game.player.pos, e * k);
    mid.y += lift * e;
  });
}
