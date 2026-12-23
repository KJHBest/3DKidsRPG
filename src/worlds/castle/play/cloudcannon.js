// 구름 대포: 성벽 대포에 폴짝 올라타 심술 구름을 겨누면 저절로 뻥! 버튼으로 바로 쏠 수도 있다
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { MiniGame } from '../../../world/toys/game.js';
import { TAU, V, clamp, fx, wrap } from '../../../world/toys/kit.js';
import { C } from '../model/masonry.js';

const AIM = { yaw: 0.95, lo: 0.08, hi: 0.75 };
const BALL = 62;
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
function grumpy(happy) {
  const c = happy ? 0xffffff : 0x6a68b0;
  const l = happy ? 0xfff0f8 : 0xb4b0ea;
  const puff = [
    [0, 0, 0, 1.5],
    [1.5, -0.2, 0, 1.1],
    [-1.5, -0.2, 0, 1.1],
    [0.7, 0.8, -0.2, 1],
    [-0.8, 0.7, -0.2, 1],
  ];
  const parts = puff.map(([x, y, z, r], i) => LP.ico(r, 1, c, { top: l, seed: i }).translate(x, y, z));
  for (const s of [-1, 1]) {
    parts.push(
      LP.ico(0.26, 1, 0xffffff).translate(s * 0.55, 0.12, 1.4),
      LP.ico(0.14, 0, 0x241c4a).translate(s * 0.52, 0.1, 1.62),
    );
    if (!happy)
      parts.push(LP.place(LP.box(0.62, 0.14, 0.14, 0x2a2350), { x: s * 0.55, y: 0.42, z: 1.52, rz: s * 0.4 }));
  }
  parts.push(LP.box(0.5, 0.1, 0.1, 0x2a2350).translate(0, -0.5, 1.45));
  return LP.merge(parts);
}

export class CloudCannon extends MiniGame {
  constructor(kit, o) {
    super(kit, o, {
      icon: 'target',
      title: '구름 대포',
      how: '좌우로 움직여 구름을 겨누자! 버튼을 누르면 뻥!',
      depth: 4,
      area: 60,
      time: 45,
      need: 10,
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
    this.foes = [0, 1, 2, 3, 4].map((i) => {
      const part = this.part(kit.geo('ccannon-foe', () => grumpy(false)));
      part.world = true;
      const f = { part, i, p: V(), k: 0, wait: 0 };
      this._place(f, i);
      return f;
    });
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
    f.r = 30 + (i % 3) * 6;
    f.y = 7 + ((i * 5) % 9) + fx(0, 2);
    f.v = (i % 2 ? 1 : -1) * 0.05;
    f.k = 0.01;
  }
  begin(game) {
    const p = game.player;
    this.yaw = 0;
    this.pitch = 0.3;
    this.riding = p.mount(this);
    game.camera.yaw = this.ry;
    game.audio.sfx('ride_start');
  }
  /** 플레이어 자리와 조작 */
  seat(dt, inp, p) {
    const cam = this.kit.game.camera;
    const right = inp.x * Math.cos(cam.yaw) - inp.z * Math.sin(cam.yaw);
    const up = -(inp.x * Math.sin(cam.yaw) + inp.z * Math.cos(cam.yaw));
    this.yaw = clamp(this.yaw - right * dt * 1.15, -AIM.yaw, AIM.yaw);
    this.pitch = clamp(this.pitch + up * dt * 0.7, AIM.lo, AIM.hi);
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
    const d = this._dir();
    // 겨눈 방향에 가장 가까운 구름: 살짝 끌어당기고, 잠깐 겨누면 저절로 쏜다
    let best = null;
    let ang = 0.17;
    for (const f of this.foes) {
      if (f.k < 0.8) continue;
      const a = f.p.clone().sub(from).normalize().angleTo(d);
      if (a < ang) {
        ang = a;
        best = f;
      }
    }
    if (best) {
      const to = best.p.clone().sub(from).normalize();
      const want = wrap(Math.atan2(-to.x, -to.z) - this.ry);
      this.yaw += (want - this.yaw) * Math.min(1, dt * 2.6);
      this.pitch += (Math.asin(to.y) - this.pitch) * Math.min(1, dt * 3.4);
    }
    this.lock = best && ang < 0.075 ? this.lock + dt : 0;
    if ((this.fire || this.lock > 0.45) && this.cool2 <= 0 && !this.ball) this._shoot(from, d, game);
    this.fire = false;
    if (this.ball) this._fly(dt, game);
    return null;
  }
  _shoot(from, d, game) {
    this.ball = { p: from.addScaledVector(d, 3.4), v: d.multiplyScalar(BALL), t: 0 };
    this.shot.show(true);
    this.cool2 = 0.5;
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
    const f = this.foes.find((q) => q.k > 0.5 && q.p.distanceTo(b.p) < 3.4);
    if (f) {
      this.kit.party(f.p, 1);
      this.kit.puff(f.p, [0xffffff, 0xffc4e0, 0x9fe8ff], 40, { speed: 9, size: 0.4 });
      this.kit.note(this.score + 3);
      game.audio.sfx('pop');
      this.point(game);
      this._place(f, f.i + this.score);
      f.wait = 0.9;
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
      f.k = Math.min(1, f.k + (f.wait > 0 ? 0 : dt * 2.4));
      const a = this.ry + f.a + Math.sin(t * 0.35 + f.i * 1.9) * 0.12;
      f.p.set(
        this.pos.x - Math.sin(a) * f.r,
        this.pos.y + f.y + Math.sin(t * 0.9 + f.i) * 0.8,
        this.pos.z - Math.cos(a) * f.r,
      );
      f.part.p.copy(f.p);
      f.part.r.y = a + Math.sin(t * 1.4 + f.i) * 0.2;
      f.part.s.setScalar(Math.max(0.01, f.wait > 0 ? 0.01 : f.k) * (1 + Math.sin(t * 2 + f.i * TAU) * 0.03));
      f.part.sync();
    }
  }
}
