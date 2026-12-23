// 구름 대포: 성벽 대포에 폴짝 올라타 심술 구름을 겨누면 저절로 뻥! 버튼으로 바로 쏠 수도 있다
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { MiniGame } from '../../../world/toys/game.js';
import { TAU, V, clamp, fx, wrap } from '../../../world/toys/kit.js';
import { starGeo } from '../../../world/entities.js';
import { C } from '../model/masonry.js';

const AIM = { yaw: 0.95, lo: 0.08, hi: 0.75 };
const BALL = 62;
const GLAD = 1.3; // 맞은 구름이 웃으며 떠나는 시간(초)
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();

function base() {
  const wheel = (s) =>
    LP.merge([
      LP.cyl(1.15, 1.15, 0.34, 12, 0x8a5a44).rotateZ(Math.PI / 2),
      LP.cyl(0.42, 0.42, 0.44, 8, C.gold).rotateZ(Math.PI / 2),
    ]).translate(s * 1.5, 1.1, 0.2);
  return LP.merge([LP.bevelBox(2.3, 0.8, 3.4, 0.14, 0xa9713f).translate(0, 0.7, 0.3), wheel(-1), wheel(1)]);
}
/** 포신: -Z를 겨눈다. 회전축이 원점 */
function barrel() {
  const g = new THREE.LatheGeometry(
    [
      [0, -1.6],
      [0.8, -1.4],
      [1.02, -0.6],
      [0.94, 0.6],
      [0.8, 2.6],
      [1.02, 2.9],
      [1.02, 3.3],
      [0.66, 3.3],
      [0.6, 1.4],
      [0, 1.2],
    ].map(([r, y]) => new THREE.Vector2(Math.max(0.0001, r), y)),
    12,
  );
  const gold = (z, r) => LP.paint(new THREE.TorusGeometry(r, 0.13, 5, 16), C.gold).translate(0, 0, -z);
  return LP.merge([
    LP.paint(g, 0x5a62b8, { top: 0x9aa4f0 }).rotateX(-Math.PI / 2),
    gold(-0.5, 1.02),
    gold(1.5, 0.92),
    gold(3.1, 1.04),
    ...[-1, 1].map((s) => LP.ico(0.24, 1, 0xffffff).translate(s * 0.55, 0.72, -2)),
    ...[-1, 1].map((s) => LP.ico(0.12, 0, 0x2a2350).translate(s * 0.6, 0.78, -2.2)),
  ]);
}
/** 면을 뒤집은 큰 껍질: 구름 둘레의 굵은 외곽선이 된다 */
function shell(puff, grow, color) {
  const g = LP.merge(puff.map(([x, y, z, r]) => LP.ico(r + grow, 1, color, { jitter: 0 }).translate(x, y, z)));
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i += 3) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    p.setXYZ(i, p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1));
    p.setXYZ(i + 1, x, y, z);
  }
  return g;
}
const PUFFS = [
  [0, 0, 0, 1.5],
  [1.5, -0.2, 0, 1.1],
  [-1.5, -0.2, 0, 1.1],
  [0.7, 0.8, -0.2, 1],
  [-0.8, 0.7, -0.2, 1],
];
/** 밤하늘에서도 한눈에 보이는 노란 심술 구름. 맞으면 웃는 분홍 구름이 된다 */
function cloudFace(happy) {
  const c = happy ? 0xffd2ea : 0xffe27a;
  const l = happy ? 0xffffff : 0xfffbe0;
  const ink = 0x2a2350;
  const parts = PUFFS.map(([x, y, z, r], i) => LP.ico(r, 1, c, { top: l, seed: i, jitter: 0.03 }).translate(x, y, z));
  parts.push(shell(PUFFS, 0.17, ink));
  for (const s of [-1, 1]) {
    parts.push(LP.ico(0.3, 1, 0xff5f6e).scale(1, 0.75, 0.5).translate(s * 1.1, -0.34, 1.14));
    if (happy) {
      const eye = LP.paint(new THREE.TorusGeometry(0.24, 0.085, 4, 8, Math.PI), ink);
      parts.push(eye.translate(s * 0.55, 0.06, 1.46));
      continue;
    }
    parts.push(
      LP.ico(0.32, 1, 0xffffff).translate(s * 0.55, 0.12, 1.36),
      LP.ico(0.18, 0, ink).translate(s * 0.52, 0.1, 1.6),
      LP.place(LP.box(0.74, 0.18, 0.16, ink), { x: s * 0.55, y: 0.46, z: 1.54, rz: s * 0.4 }),
    );
  }
  const mouth = LP.paint(new THREE.TorusGeometry(0.3, 0.085, 4, 8, Math.PI), ink);
  parts.push((happy ? mouth.rotateZ(Math.PI) : mouth).translate(0, happy ? -0.36 : -0.72, 1.48));
  return LP.merge(parts);
}
/** 커다란 과녁 고리(구름을 두른다) */
const aimRing = () =>
  LP.merge([
    LP.torus(3.1, 0.2, 5, 28, 0xffd52e),
    ...[0, 1, 2, 3].map((i) =>
      LP.place(LP.cone(0.42, 0.9, 4, 0xffffff).rotateZ(Math.PI).translate(0, 3.2, 0), { rz: (i / 4) * TAU + Math.PI / 4 }),
    ),
  ]);

const DOTS = 11;
const ASSIST = 0.26; // 좌우로 15도 안이면 구름 쪽으로 스르르 끌려간다

export class CloudCannon extends MiniGame {
  constructor(kit, o) {
    super(kit, o, {
      icon: 'target',
      title: '구름 대포',
      how: '좌우로만 움직여! 노란 고리가 구름에 걸리면 저절로 뻥!',
      depth: 4,
      area: 60,
      time: 40,
      need: 11,
      color: 0x9fb0ff,
    });
    this.part(kit.geo('ccannon-base', base), 'std', { z: -4 });
    this.gun = this.part(kit.geo('ccannon-barrel', barrel), 'std', { z: -4, y: 2.3 });
    this.solid(new THREE.BoxGeometry(3.6, 2.6, 3.8).translate(0, 1.3, 0), { z: -4 });
    this.shot = this.part(
      kit.geo('ccannon-ball', () => LP.ico(0.6, 1, 0xffe066, { top: 0xffffff })),
      'glow',
    );
    this.shot.world = true;
    this.shot.show(false);
    this.sad = kit.geo('ccannon-foe', () => cloudFace(false));
    this.glad = kit.geo('ccannon-pal', () => cloudFace(true));
    this.part(this.glad).show(false); // 묶음에 미리 올려 두어 놀이 도중에 멈칫하지 않게
    this.foes = [0, 1, 2, 3, 4].map((i) => {
      const part = this.part(this.sad);
      part.world = true;
      const f = { part, i, p: V(), k: 0, wait: 0, glad: 0 };
      this._place(f, i);
      return f;
    });
    // 날아갈 길을 보여 주는 별 점선과 과녁 고리
    const dot = kit.geo('ccannon-dot', () => starGeo(0.34, 0.12, 0xfff0a0));
    this.dots = Array.from({ length: DOTS }, () => {
      const d = this.part(dot, 'glow');
      d.world = true;
      return d.show(false);
    });
    this.ring = this.part(kit.geo('ccannon-aim', aimRing), 'glow');
    this.ring.world = true;
    this.ring.show(false);
    this.aimAt = V();
    this.aimK = 0;
    this.yaw = 0;
    this.pitch = 0.3;
    this.kick = 0;
    this.lock = 0;
    this.cool2 = 0;
    this.far = 150;
    this.wake = 70;
    this.label = '구름 대포';
    this.cam = { dist: 13, pitch: 0.16, follow: 0 };
    this.canExit = false;
    this.size = 46;
  }
  _place(f, i) {
    f.a = (((i * 0.37 + fx(0, 0.2)) % 1) * 2 - 1) * 0.72;
    f.r = 28 + (i % 3) * 5;
    f.y = 8 + ((i * 5) % 7) + fx(0, 2);
    f.k = 0.01;
  }
  begin(game) {
    const p = game.player;
    this.yaw = 0;
    this.pitch = 0.3;
    this.riding = p.mount(this);
    this.aimAt.copy(this.toWorld(0, 12, -36));
    game.camera.yaw = this.ry;
    game.audio.sfx('ride_start');
  }
  /** 플레이어 자리와 조작. 높낮이는 저절로 맞고 좌우만 움직인다 */
  seat(dt, inp, p) {
    const cam = this.kit.game.camera;
    const right = inp.x * Math.cos(cam.yaw) - inp.z * Math.sin(cam.yaw);
    this.push = Math.abs(right) > 0.2 ? Math.sign(right) : 0;
    const grip = this.on ? 0.4 : 1; // 구름에 걸리면 끈끈하게 느려져 지나치지 않는다
    this.yaw = clamp(this.yaw - right * dt * 1.15 * grip, -AIM.yaw, AIM.yaw);
    cam.yaw += wrap(this.ry + this.yaw * 0.85 - cam.yaw) * Math.min(1, dt * 5);
    this.fire = inp.jumpPressed || inp.attack || this.fire;
    if (inp.leave) this.left = Math.min(this.left, 0);
    p.pos.copy(this.toWorld(0, 4.35, -3.6));
    p.facing = this.ry + this.yaw + Math.PI;
    p.quat = _q.setFromEuler(_e.set(0, p.facing, 0));
  }
  /** 내릴 때는 뒤쪽 바닥으로 폴짝 */
  exitVel() {
    return V(Math.sin(this.ry) * 9, 8, Math.cos(this.ry) * 9);
  }
  onExit() {
    this.riding = false;
  }
  _dir() {
    const a = this.ry + this.yaw;
    const c = Math.cos(this.pitch);
    return V(-Math.sin(a) * c, Math.sin(this.pitch), -Math.cos(a) * c);
  }
  play(dt, game) {
    if (!this.riding) return 'quit';
    this.cool2 -= dt;
    const from = this.toWorld(0, 2.3, -4);
    // 좌우로 가장 가까운 구름. 높이는 늘 그 구름에 맞춰 준다
    let best = null;
    let off = 9;
    for (const f of this.foes) {
      if (f.k < 0.8 || f.glad > 0) continue;
      const to = f.p.clone().sub(from).normalize();
      const d = wrap(Math.atan2(-to.x, -to.z) - this.ry - this.yaw);
      // 밀고 있는 쪽의 구름을 먼저 고른다
      const cost = Math.abs(d) + (this.push && Math.sign(-d) !== this.push ? 0.12 : 0);
      if (cost >= off) continue;
      off = cost;
      best = { f, d, to };
    }
    const near = best && Math.abs(best.d) < ASSIST;
    if (best) this.pitch += (Math.asin(best.to.y) - this.pitch) * Math.min(1, dt * 5);
    if (near) this.yaw = clamp(this.yaw + best.d * Math.min(1, dt * 3.6), -AIM.yaw, AIM.yaw);
    this.pitch = clamp(this.pitch, AIM.lo, AIM.hi);
    const d = this._dir();
    this.on = near ? best.f : null;
    const reach = best ? best.f.p.distanceTo(from) : 34;
    this.aimAt.lerp(near && Math.abs(best.d) < 0.1 ? best.f.p : from.clone().addScaledVector(d, reach), Math.min(1, dt * 12));
    this.lock = near && Math.abs(best.d) < 0.13 ? this.lock + dt : Math.max(0, this.lock - dt * 2);
    if ((this.fire || this.lock > 0.5) && this.cool2 <= 0 && !this.ball) this._shoot(from, near ? best.to.clone() : d, game);
    this.fire = false;
    if (this.ball) this._fly(dt, game);
    return null;
  }
  _shoot(from, d, game) {
    this.ball = { p: from.addScaledVector(d, 3.4), v: d.multiplyScalar(BALL), t: 0 };
    this.shot.show(true);
    this.cool2 = 0.8;
    this.lock = 0;
    this.kick = 1;
    game.audio.sfx('cannon');
    game.camera.shake = 0.3;
    this.kit.puff(this.ball.p, [0xffffff, 0xd8d0ff], 20, { speed: 7, size: 0.34 });
  }
  _fly(dt, game) {
    const b = this.ball;
    b.t += dt;
    b.p.addScaledVector(b.v, dt);
    this.shot.p.copy(b.p);
    this.shot.sync();
    const f = this.foes.find((q) => q.k > 0.5 && !q.glad && q.p.distanceTo(b.p) < 3.6);
    if (f) {
      this.kit.party(f.p, 1);
      this.kit.puff(f.p, [0xffffff, 0xffc4e0, 0x9fe8ff], 40, { speed: 9, size: 0.4 });
      this.kit.note(this.score + 3);
      game.audio.sfx('pop');
      this.point(game);
      f.glad = GLAD; // 웃는 구름이 되어 둥실 떠난 뒤 새 구름이 온다
      f.part.swap(this.glad);
    }
    if (!f && b.t < 0.95) return;
    this.ball = null;
    this.shot.show(false);
  }
  end(game) {
    this.ball = null;
    this.shot.show(false);
    this.lock = 0;
    const p = game.player;
    if (p.mounted === this) p.unmount(this.exitVel());
    this.riding = false;
  }
  show(dt, t) {
    this.kick = Math.max(0, this.kick - dt * 3);
    this.gun.r.set(this.pitch, this.yaw, 0);
    this.gun.p.set(0, 2.3, -4 + this.kick * 0.5);
    this.gun.sync();
    for (const f of this.foes) {
      if (f.wait > 0) f.wait -= dt;
      if (f.glad > 0 && (f.glad -= dt) <= 0) {
        f.glad = 0;
        f.part.swap(this.sad);
        this._place(f, f.i + this.score);
        f.wait = 0.3;
      }
      f.k = Math.min(1, f.k + (f.wait > 0 ? 0 : dt * 2.4));
      const a = this.ry + f.a + Math.sin(t * 0.35 + f.i * 1.9) * 0.1;
      const up = f.glad > 0 ? (GLAD - f.glad) ** 2 * 3.4 : 0;
      f.p.set(
        this.pos.x - Math.sin(a) * f.r,
        this.pos.y + f.y + Math.sin(t * 0.9 + f.i) * 0.8 + up,
        this.pos.z - Math.cos(a) * f.r,
      );
      f.part.p.copy(f.p);
      f.part.r.y = a + (f.glad > 0 ? Math.sin(f.glad * 9) * 0.5 : Math.sin(t * 1.4 + f.i) * 0.2);
      const pop = f.glad > 0 ? Math.min(1, f.glad * 2.4) * (1 + Math.max(0, f.glad - GLAD + 0.3)) : 1;
      f.part.s.setScalar(Math.max(0.01, f.wait > 0 ? 0.01 : f.k * pop) * 1.12 * (1 + Math.sin(t * 2 + f.i * TAU) * 0.03));
      f.part.tint(0xffffff, 1.45).sync(); // 밤하늘에서도 환하게
    }
    this._aim(dt, t);
  }
  /** 겨눈 길을 늘 별 점선으로, 겨눈 곳을 큰 노란 고리로 보여 준다 */
  _aim(dt, t) {
    const on = this.state === 'play' && this.riding;
    if (on !== this.ring.on) {
      this.ring.show(on);
      for (const d of this.dots) d.show(on);
    }
    if (!on) return;
    const from = this.toWorld(0, 2.3, -4).addScaledVector(this._dir(), 4);
    this.dots.forEach((d, i) => {
      const k = (i + ((t * 1.6) % 1)) / DOTS;
      d.p.lerpVectors(from, this.aimAt, k * 0.94);
      d.r.set(0, this.ry + this.yaw, t * 3 + i);
      d.s.setScalar(0.55 + k * 1.5);
      d.sync();
    });
    this.aimK += ((this.on ? 1 : 0) - this.aimK) * Math.min(1, dt * 8);
    this.ring.p.copy(this.aimAt);
    this.ring.r.set(this.pitch, this.ry + this.yaw, t * (this.on ? 2.4 : 0.6));
    this.ring.s.setScalar(1.35 - 0.3 * this.aimK - Math.min(0.42, this.lock) * 0.4 + Math.sin(t * 7) * 0.03);
    this.ring.tint(this.on ? 0xffffff : 0xffe9b0, this.on ? 1.25 : 0.9).sync();
  }
}
