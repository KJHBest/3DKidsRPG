// 펭귄 컬링: 얼음 돌을 콩 밀어 과녁 한가운데로. 세 번 굴려 3점이면 이긴다
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { MiniGame } from '../../../world/toys/game.js';
import { V, clamp } from '../../../world/toys/kit.js';

const LEN = 21; // 돌이 놓이는 줄 → 과녁
const HOG = -3.4;
const HOUSE = HOG - LEN + 3;
const RINGS = [
  [0.9, 3, 0xff6b7a],
  [2.1, 2, 0xffffff],
  [3.3, 1, 0x4fa8ea],
];
const _v = V();
const _g = V();
const _h = V();

const stoneGeo = (c) =>
  LP.merge([
    LP.cyl(0.62, 0.74, 0.24, 12, 0x9aa2cc),
    LP.cyl(0.7, 0.62, 0.22, 12, 0xc3c9e8).translate(0, 0.24, 0),
    LP.cyl(0.46, 0.52, 0.08, 12, c).translate(0, 0.46, 0),
    LP.cyl(0.08, 0.1, 0.26, 6, c).translate(0, 0.52, 0),
    LP.bevelBox(0.2, 0.14, 0.62, 0.04, c).translate(0, 0.76, 0.1),
  ]);
function sheetGeo() {
  const flat = (r0, r1, c, y) =>
    LP.paint(new THREE.RingGeometry(r0, r1, 32).rotateX(-Math.PI / 2), c, { jitter: 0.01 }).translate(0, y, HOUSE);
  return LP.merge([
    LP.box(8.4, 0.02, LEN + 6, 0xd8f4ff, { jitter: 0.02 }).translate(0, 0.02, HOG - LEN / 2 + 0.4),
    LP.box(8.4, 0.02, 0.24, 0xff8f6a).translate(0, 0.045, HOG - 2),
    ...[-1, 1].map((s) => LP.bevelBox(0.5, 0.42, LEN + 6, 0.12, 0xf6f8ff).translate(s * 4.4, 0, HOG - LEN / 2 + 0.4)),
    flat(2.1, 3.3, RINGS[2][2], 0.05),
    flat(0.9, 2.1, RINGS[1][2], 0.055),
    LP.paint(new THREE.CircleGeometry(0.9, 24).rotateX(-Math.PI / 2), RINGS[0][2]).translate(0, 0.06, HOUSE),
  ]);
}
export class Curling extends MiniGame {
  constructor(kit, o) {
    super(kit, o, {
      icon: 'target',
      title: '펭귄 컬링',
      how: '점선이 과녁에 닿게 돌 뒤에 서서 콩! 달려가 봐.',
      depth: 12,
      area: 15,
      need: 3,
      color: 0x7fd4ff,
    });
    this.part(sheetGeo());
    this.stones = [0xff6b7a, 0xffc93c, 0x5fd0a8].map((c) => ({
      part: this.part(stoneGeo(c)),
      p: V(),
      v: V(),
      state: 'wait',
    }));
    // 밀면 어디쯤 멈출지 알려 주는 점선
    const dot = LP.cyl(0.32, 0.32, 0.06, 8, 0xff9a2e);
    this.dots = Array.from({ length: 12 }, () => this.part(dot, 'glow'));
    this.goal = this.part(LP.torus(0.95, 0.13, 5, 20, 0xffa62e).rotateX(Math.PI / 2), 'glow');
    this._line();
    this._aim(0, null);
  }
  /** 돌 셋을 나란히 세운다 */
  _line() {
    this.stones.forEach((s, i) => {
      s.p.set((i - 1) * 1.9, 0.05, HOG);
      s.v.set(0, 0, 0);
      s.state = 'wait';
    });
    this.sync();
  }
  sync() {
    for (const s of this.stones) {
      s.part.p.copy(s.p);
      s.part.r.y += s.v.length() * 0.01;
      s.part.sync();
    }
  }
  prepare() {
    this._line();
  }
  begin(game) {
    game.toast('돌은 세 개! 살살 밀어도 잘 미끄러져.');
  }
  idle(dt, game) {
    this._slide(dt, game);
    // 그냥 밀며 놀다가도 조금 뒤에 다시 줄을 선다
    this.rest = this.stones.some((s) => s.state === 'done') ? (this.rest ?? 0) + dt : 0;
    if (this.rest > 6) this._line();
  }
  /** 돌 뒤에 서면 지금 바라보는 쪽으로 밀 때 돌이 갈 길과 멈출 자리를 보여 준다 */
  _aim(t, game) {
    const p = game?.player;
    let s = null;
    if (p && this.state !== 'count' && !p.mounted && !this.stones.some((q) => q.state === 'go')) {
      const l = this.toLocal(p.pos);
      if (l.z > HOG - 0.4 && l.z < HOG + 7 && Math.abs(l.x) < 5) {
        const d = (q) => Math.hypot(q.p.x - l.x, (q.p.z - l.z) * 0.4);
        for (const q of this.stones) if (q.state === 'wait' && (!s || d(q) < d(s))) s = q;
        if (s) this.aimX = clamp(((s.p.x - l.x) / Math.max(1, Math.hypot(s.p.x - l.x, s.p.z - l.z))) * 0.32 + this._side(p) * 0.35, -0.3, 0.3); // prettier-ignore
      }
    }
    const path = s && this._guess(s);
    this.dots.forEach((q, i) => {
      if (!!s !== q.on) q.show(!!s);
      if (!s) return;
      const k = (i + 0.5 + ((t * 1.4) % 1)) / 12.5;
      const at = path[Math.min(path.length - 1, Math.floor(k * path.length))];
      q.p.set(at[0], 0.12, at[1]);
      q.s.setScalar(0.7 + 0.5 * Math.sin(Math.min(1, k) * Math.PI));
      q.sync();
    });
    if (!!s !== this.goal.on) this.goal.show(!!s);
    if (!s) return;
    const end = path[path.length - 1];
    this.goal.p.set(end[0], 0.14, end[1]);
    this.goal.s.setScalar(1 + Math.sin(t * 5) * 0.08);
    this.goal.sync();
  }
  /** 바라보는 쪽이 마당에서 옆으로 얼마나 기울었나 -1..1 */
  _side(p) {
    return Math.sin(p.facing) * Math.cos(this.ry) - Math.cos(p.facing) * Math.sin(this.ry);
  }
  /** 보통 달리기로 밀었을 때 지나갈 자리들 */
  _guess(s) {
    const v0 = 9.56;
    const q = { p: _g.copy(s.p), v: _h.set(this.aimX * v0, 0, -v0) };
    const out = [];
    for (let i = 0; i < 90 && q.v.lengthSq() > 0.01; i++) {
      this._glide(q, 0.05, 2.7);
      if (i % 2) out.push([q.p.x, q.p.z]);
    }
    return out;
  }
  /** 얼음 위에서 한 걸음 미끄러지기. 과녁 가까이에서 느려지면 가운데로 살짝 끌린다 */
  _glide(s, dt, drag) {
    const v = s.v.length();
    const next = Math.max(0, v - drag * dt);
    s.v.multiplyScalar(v > 0 ? next / v : 0);
    const [dx, dz] = [-s.p.x, HOUSE - s.p.z];
    const d = Math.hypot(dx, dz);
    if (next > 0.05 && next < 4.5 && d < 6 && d > 0.2) {
      const k = (1.7 * dt) / d;
      s.v.x += dx * k;
      s.v.z += dz * k;
    }
    s.p.addScaledVector(s.v, dt);
    if (Math.abs(s.p.x) > 3.6) {
      s.p.x = Math.sign(s.p.x) * 3.6;
      s.v.x *= -0.6;
    }
    if (s.p.z < HOG - LEN - 1.4) {
      s.p.z = HOG - LEN - 1.4;
      s.v.z *= -0.35;
    }
    return next;
  }
  show(dt, t, game) {
    if (game && game.player.pos.distanceTo(this.pos) < 40) this._aim(t, game);
  }
  _slide(dt, game) {
    const p = game.player;
    const l = this.toLocal(p.pos).clone();
    const pv = this.kit.pv;
    const c = Math.cos(this.ry);
    const s0 = Math.sin(this.ry);
    for (const s of this.stones) {
      const dx = s.p.x - l.x;
      const dz = s.p.z - l.z;
      const d = Math.hypot(dx, dz) || 1;
      if (s.state === 'wait' && d < 1.3 && Math.abs(l.y) < 1.6 && p.state === 'play' && !p.mounted) {
        const speed = Math.hypot(pv.x, pv.z);
        const hit = game.lastInput?.attack;
        const fwd = -(pv.x * s0 + pv.z * c);
        if (fwd > 2 || (hit && l.z > s.p.z)) {
          // 달려온 빠르기가 곧 미는 힘. 옆으로는 덜 휘게 해서 아이도 겨눌 수 있다
          const v = clamp(7.8 + (hit ? 8 : speed) * 0.22, 8.4, 10.6);
          const side = clamp((dx / d) * 0.32 + ((pv.x * c - pv.z * s0) / Math.max(2, speed)) * 0.35, -0.3, 0.3);
          s.v.set(side * v, 0, -v);
          s.state = 'go';
          p.vel.multiplyScalar(0.25);
          this.kit.sfx('bump');
          this.kit.puff(this.toWorld(s.p.x, 0.6, s.p.z), [0xffffff, 0xbfeaff], 12, { speed: 4 });
        }
      }
      if (s.state !== 'go') continue;
      // 돌 앞을 문지르듯 함께 달리면 더 멀리 간다
      const sweep = Math.hypot(dx, dz) < 3.2 && l.z < s.p.z;
      const next = this._glide(s, dt, sweep ? 2.4 : 2.7);
      // 돌과 과녁이 한 화면에 들어오게 물러난다
      if (this.state === 'play') {
        const cam = game.camera;
        if (cam.manual < 0.2) {
          cam.manual = 0.12;
          const turn = this.ry - cam.yaw;
          cam.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 3.5);
          cam.pitch += (0.42 - cam.pitch) * Math.min(1, dt * 3);
        }
        cam.rideDist += (8 - cam.rideDist) * Math.min(1, dt * 7);
      }
      this._bump(s);
      if (next <= 0.05) this._stop(s, game);
    }
    this.sync();
  }
  _bump(s) {
    for (const q of this.stones) {
      if (q === s || q.state === 'wait') continue;
      _v.subVectors(q.p, s.p);
      const d = _v.length();
      if (d >= 1.4 || d < 0.001) continue;
      _v.divideScalar(d);
      const k = s.v.dot(_v) - q.v.dot(_v);
      if (k <= 0) continue;
      s.v.addScaledVector(_v, -k * 0.9);
      q.v.addScaledVector(_v, k * 0.9);
      q.state = 'go';
      this.kit.sfx('clack');
    }
  }
  /** 지금 과녁 위에 있는 점수를 모두 더한다 */
  points() {
    let n = 0;
    for (const s of this.stones) {
      if (s.state === 'wait') continue;
      const d = Math.hypot(s.p.x, s.p.z - HOUSE);
      n += RINGS.find(([r]) => d < r + 0.3)?.[1] ?? 0;
    }
    return n;
  }
  _stop(s, game) {
    s.state = 'done';
    s.v.set(0, 0, 0);
    const d = Math.hypot(s.p.x, s.p.z - HOUSE);
    const got = RINGS.find(([r]) => d < r + 0.3)?.[1] ?? 0;
    if (got) {
      this.kit.note(4 + got * 2);
      this.kit.puff(this.toWorld(s.p.x, 1, s.p.z), [0xffe066, 0xffffff], 10 + got * 10, { speed: 6, glow: 1.5 });
    }
    if (this.state !== 'play') return;
    this.score = this.points();
    this.say(game);
    if (this.stones.some((q) => q.state !== 'done')) game.toast(got ? `${got}점! 나이스!` : '아깝다, 다음 돌!');
  }
  play(dt, game) {
    this._slide(dt, game);
    if (this.stones.some((s) => s.state === 'go')) return false;
    if (this.score >= this.need) return 'win';
    return this.stones.every((s) => s.state === 'done') ? 'lose' : false;
  }
  cheer() {
    return '펭귄들도 짝짝짝! 컬링 천재야!';
  }
}
