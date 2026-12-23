// 경주장 지킴이: 바깥 굽이의 통통 튀는 난간, 그리고 물에 빠지려는 탐사차를 길로 되돌리기
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { TRACK } from '../layout.js';
import { shoreDist } from '../height.js';

/** 길 가운데에서 이만큼 벗어나면 난간이다 */
const EDGE = 6.1;
const inside = (x, z) => {
  let on = false;
  for (let i = 0, j = TRACK.length - 1; i < TRACK.length; j = i++) {
    const [ax, az] = TRACK[i];
    const [bx, bz] = TRACK[j];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) on = !on;
  }
  return on;
};
/** 바다 쪽 굽이인가 */
const seaside = (x, z) => shoreDist(x, z) < 34 && (x < -104 || z > 158);

/** 바깥 굽이를 따라 이어진 알록달록 고무 난간 */
export function bumperRail(b) {
  const colors = [0xf0763e, 0xfff0dc, 0x35c4c4, 0xfff0dc];
  const parts = [];
  const pts = LP.curve(TRACK, 1.9);
  pts.forEach(([x, z], i) => {
    const [px, pz] = pts[(i - 1 + pts.length) % pts.length];
    const [nx, nz] = pts[(i + 1) % pts.length];
    const l = Math.hypot(nx - px, nz - pz) || 1;
    let [ox, oz] = [(nz - pz) / l, -(nx - px) / l];
    if (inside(x + ox * 2, z + oz * 2)) [ox, oz] = [-ox, -oz];
    const [gx, gz] = [x + ox * (EDGE + 0.9), z + oz * (EDGE + 0.9)];
    if (!seaside(gx, gz)) return;
    const y = b.heightAt(gx, gz);
    if (y == null) return;
    const ry = Math.atan2(nx - px, nz - pz);
    parts.push(LP.place(LP.bevelBox(0.7, 0.75, 2.2, 0.2, colors[i % 4], { top: 0xffffff, topMix: 0.25 }), { x: gx, y: y + 0.45, z: gz, ry }));
    if (i % 2) parts.push(LP.place(LP.cyl(0.16, 0.2, 1.1, 6, 0x59659c), { x: gx, y: y - 0.2, z: gz }));
  });
  if (parts.length) b.add(LP.merge(parts), { collide: false });
}

export class TrackGuard {
  constructor(b, ids) {
    Object.assign(this, { b, ids, cull: false, cool: 0, last: null });
    b.entity(this);
  }
  step(dt, game) {
    this.cool -= dt;
    const p = game.player;
    const car = this.ids.map((id) => this.b.level.vehicles[id]).find((v) => v?.driving && p.vehicle === v.v);
    if (!car) {
      this.last = null;
      return;
    }
    const { x, z } = p.pos;
    const q = LP.distToPath(x, z, TRACK);
    const [ax, az] = TRACK[q.i];
    const [bx, bz] = TRACK[q.i + 1];
    const l = Math.hypot(bx - ax, bz - az) || 1;
    if (q.d < 4 && p.onGround) this.last = { x: q.x, z: q.z, ry: Math.atan2(bx - ax, bz - az) * 1 };
    // 물에 닿기 직전: 차에 탄 채로 마지막 길 위로 되돌린다
    const ground = this.b.heightAt(x, z);
    if ((ground == null || ground < 0.15) && p.pos.y - p.radius < 0.7) return this._rescue(game, p);
    if (q.d <= EDGE || !seaside(x, z) || inside(x, z)) return;
    // 난간: 밖으로 나가려는 속도를 안쪽으로 튕기고, 길 방향 속도는 살려 둔다
    const [nx, nz] = [(x - q.x) / q.d, (z - q.z) / q.d];
    p.pos.x = q.x + nx * EDGE;
    p.pos.z = q.z + nz * EDGE;
    const out = p.vel.x * nx + p.vel.z * nz;
    if (out <= 0) return;
    p.vel.x -= nx * out * 1.45;
    p.vel.z -= nz * out * 1.45;
    // 차 머리도 길을 따라 돌려 준다
    const [tx, tz] = [(bx - ax) / l, (bz - az) / l];
    const way = p.vel.x * tx + p.vel.z * tz >= 0 ? 1 : -1;
    p.vel.x += tx * way * out * 0.5;
    p.vel.z += tz * way * out * 0.5;
    if (this.cool > 0 || out < 4) return;
    this.cool = 0.35;
    car.squash = 1;
    game.audio.sfx('bump');
    game.particles.burst({ pos: new THREE.Vector3(p.pos.x + nx, p.pos.y + 0.3, p.pos.z + nz), colors: [0xffe066, 0xffffff, 0xff8a66], count: 16, speed: 7, size: 0.18, life: 0.5, glow: 1.4 });
  }
  _rescue(game, p) {
    const s = this.last ?? { x: TRACK[2][0], z: TRACK[2][1], ry: 0 };
    p.pos.set(s.x, (this.b.heightAt(s.x, s.z) ?? 3.4) + p.radius + 0.4, s.z);
    p.vel.set(0, 0, 0);
    p.facing = s.ry;
    game.camera.yaw = s.ry + Math.PI;
    game.audio.sfx('splash');
    game.toast('풍덩할 뻔! 다시 길로 왔어!');
    game.particles.burst({ pos: p.pos, colors: [0xffffff, 0xaeeaff, 0xffe9a8], count: 26, speed: 6, size: 0.24, life: 0.8 });
  }
}
