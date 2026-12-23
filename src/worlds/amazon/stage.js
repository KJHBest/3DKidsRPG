// 연출 도우미: 놀이기구 빠르기 조절, 자리마다 다른 카메라, 배 경주 진행. 화산 월드도 함께 쓴다
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';

const { clamp } = LP;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// ───────────────── 놀이기구 빠르기 ─────────────────
/**
 * 레일 기구를 구간마다 다른 빠르기로 달리게 한다. path 는 기구에 넘긴 것과 같은 목록이고,
 * 점의 넷째 칸에 {v: 빠르기} 를 적으면 점 사이를 매끄럽게 잇는다. {on(game, ride)} 는 지나갈 때 한 번씩 불린다
 */
export function pace(b, ride, path) {
  const { at0, len } = ride.track;
  const keys = path.map((p, i) => ({ s: at0[i], v: p[3]?.v })).filter((k) => k.v);
  const cues = path.map((p, i) => ({ s: at0[i], on: p[3]?.on })).filter((k) => k.on);
  keys.push({ s: keys[0].s + len, v: keys[0].v });
  const speed = (s) => {
    let i = 0;
    while (i < keys.length - 2 && keys[i + 1].s <= s) i++;
    const [a, c] = [keys[i], keys[i + 1]];
    return LP.lerp(a.v, c.v, LP.smooth(0, 1, clamp((s - a.s) / (c.s - a.s))));
  };
  let was = 0;
  b.entity({
    step(dt, game) {
      const s = ride.s % len;
      ride.o.speed = speed(s);
      if (ride.m && s > was && s - was < 6) for (const c of cues) if (was < c.s && c.s <= s) c.on(game, ride);
      was = s;
    },
  });
}
/** 물보라 통과 */
export const spray = (game, pos, colors = [0xffffff, 0xaeeaff, 0x8fe3ff], count = 60) => {
  game.audio.sfx('splash_big');
  game.particles.burst({ pos, colors, count, speed: 10, up: 0.7, radius: 2, size: 0.24, life: 1 });
};

// ───────────────── 자리마다 다른 카메라 ─────────────────
/**
 * list: [{x, z, r, y?(이 높이 ±dy 에서만), dy?(6), yaw?, pitch?, dist?, rate?(1.8), first?(들어선 뒤 몇 초만)}]
 * 손으로 돌리는 동안과 놀이기구·연출 중에는 끼어들지 않는다
 */
export class CameraGuide {
  constructor(b, list) {
    Object.assign(this, { list, zone: null, t: 0, dist: null, cull: false });
    b.entity(this);
  }
  _find(p) {
    const inside = (z, pad) => Math.hypot(p.x - z.x, p.z - z.z) < z.r + pad && (z.y == null || Math.abs(p.y - z.y) < (z.dy ?? 6));
    if (this.zone && inside(this.zone, 1.5)) return this.zone;
    return this.list.find((z) => inside(z, 0)) ?? null;
  }
  step(dt, game) {
    const { player: p, camera: c } = game;
    const free = p.state === 'play' && !p.mounted && !p.vehicle;
    const zone = free ? this._find(p.pos) : null;
    if (zone !== this.zone) {
      if (!this.zone) this.dist ??= c.dist;
      this.zone = zone;
      this.t = 0;
    }
    if (!zone) {
      // 나오면 원래 보던 거리로 되돌린다
      if (this.dist == null) return;
      c.dist += (this.dist - c.dist) * Math.min(1, dt * 3);
      if (Math.abs(c.dist - this.dist) < 0.05) this.dist = null;
      return;
    }
    this.t += dt;
    if (c.manual > 0 || c.cine || (zone.first && this.t > zone.first)) return;
    const k = 1 - Math.exp(-dt * (zone.rate ?? 1.8));
    if (zone.yaw != null) c.yaw += wrap(zone.yaw - c.yaw) * k;
    if (zone.pitch != null) c.pitch += (zone.pitch - c.pitch) * k;
    if (zone.dist != null) c.dist += (zone.dist - c.dist) * k;
  }
}

// ───────────────── 배 고리 경주 ─────────────────
const arrowGeo = () =>
  LP.merge([
    LP.cyl(0.42, 0.42, 1.3, 8, 0xffd23d).translate(0, 1.1, 0),
    LP.cone(1.05, 1.3, 8, 0xffb020, { top: 0xffd23d }).rotateX(Math.PI).translate(0, 1.2, 0),
  ]);
/**
 * 배 경주를 '배에 탄 순간' 시작하게 한다. 배가 멀리 있으면 발판 옆으로 불러오고,
 * 탈 때까지 시계를 멈춘 채 배 위의 큰 화살표와 반딧불 길로 이끈다
 */
export class BoatRace {
  constructor(b, race, boat) {
    Object.assign(this, { race, boat, cull: false, waiting: false, dust: 0 });
    this.arrow = b.mesh(arrowGeo(), 'glow', false);
    this.arrow.visible = false;
    b.scene.add(this.arrow);
    b.entity(this);
  }
  step(dt, game) {
    const { race, boat } = this;
    const p = game.player;
    const on = race.state === 'count' || race.state === 'play';
    if (on && !this.on) {
      this.waiting = !boat.driving;
      if (this.waiting && Math.hypot(boat.pos.x - boat.home.x, boat.pos.z - boat.home.z) > 6) {
        boat._goHome(game);
        game.toast('배가 돌아왔어! 얼른 타자!');
      }
    }
    this.on = on;
    if (!on) this.waiting = false;
    if (!this.waiting) return;
    if (boat.driving) {
      this.waiting = false;
      game.toast('출발! 노란 고리로!');
      game.audio.sfx('whistle');
      return;
    }
    if (race.state !== 'play') return;
    // 아직 배에 타지 않았다: 시계는 멈춰 둔다
    if (race.left != null) race.left += dt;
    race.used = 0;
    game.hint('boardboat', '화살표 아래 배에 타면 시작이야!');
    if ((this.dust -= dt) > 0) return;
    this.dust = 0.07;
    const k = (this.t = ((this.t ?? 0) + 0.11) % 1);
    const at = new THREE.Vector3().lerpVectors(p.pos, boat.pos, k);
    at.y = LP.lerp(p.pos.y + 0.6, boat.pos.y + 1.6, k) + Math.sin(k * Math.PI) * 0.8;
    game.particles.burst({ pos: at, colors: [0xffe066, 0xfff6b0], count: 1, speed: 0.3, gravity: 0, size: 0.2, life: 0.8, glow: 2.2 });
  }
  update(dt, t) {
    this.arrow.visible = this.waiting;
    if (!this.waiting) return;
    this.arrow.position.copy(this.boat.pos).setY(this.boat.pos.y + 3 + Math.abs(Math.sin(t * 3.4)) * 0.7);
    this.arrow.rotation.y = t * 2;
  }
}
