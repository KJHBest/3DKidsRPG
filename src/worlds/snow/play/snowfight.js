// 눈싸움: 얼음 요새 뒤에서 쏙쏙 나오는 펭귄들에게 눈덩이를 던진다. 날아오는 눈덩이는 피하기!
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { MiniGame } from '../../../world/toys/game.js';
import { Spring, V, damp, fx } from '../../../world/toys/kit.js';
import { penguin } from '../models/creatures.js';

const SPOTS = [[-6.6, -11], [-3.2, -14.4], [0.4, -11.6], [3.8, -14.8], [6.8, -11.2]]; // prettier-ignore
const G = 14;
const _v = V();

function fortGeo(seed) {
  const out = [];
  for (let row = 0; row < 3; row++) {
    const n = 4 - (row === 2 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      if (row === 2 && i % 2) continue;
      const c = (i + row + seed) % 2 ? 0xdcebff : 0xbfd4fb;
      out.push(
        LP.bevelBox(0.92, 0.5, 0.7, 0.09, c, { top: 0xffffff }).translate((i - (n - 1) / 2) * 0.95, row * 0.5, 0),
      );
    }
  }
  return LP.merge(out);
}
export class SnowFight extends MiniGame {
  constructor(kit, o) {
    super(kit, o, {
      icon: 'target',
      title: '펭귄 눈싸움',
      how: '콩 버튼으로 눈덩이 던지기! 날아오는 건 피해!',
      depth: 8,
      area: 14,
      time: 45,
      need: 14,
      color: 0xffd34d,
    });
    const scarves = [0xf58a45, 0x5fb8c8, 0xe05a6a, 0x8f7fdc, 0x6cc46a];
    this.foes = SPOTS.map(([x, z], i) => {
      this.part(
        kit.geo('fort' + (i % 2), () => fortGeo(i % 2)),
        'std',
        { x, z: z + 1 },
      );
      this.solid(new THREE.BoxGeometry(3.9, 1.4, 0.9).translate(0, 0.7, 0), { x, z: z + 1 });
      const part = this.part(
        kit.geo('foe' + i, () => penguin({ scarf: scarves[i] })),
        'std',
        { x, y: -1.9, z, s: 1.25 },
      );
      return { part, x, z, up: 0, want: 0, t: 1 + i * 0.4, w: new Spring(160, 8), throwT: 0 };
    });
    const ball = kit.geo('fightball', () => LP.ico(0.32, 1, 0xf4fbff));
    this.shots = Array.from({ length: 14 }, () => {
      const part = this.part(ball);
      part.show(false);
      return { part, p: V(), v: V(), on: false, mine: false };
    });
    this.reload = 0;
  }
  throw(from, to, time, mine) {
    const s = this.shots.find((q) => !q.on);
    if (!s) return;
    s.on = true;
    s.mine = mine;
    s.t = 0;
    s.p.copy(from);
    s.v.subVectors(to, from).divideScalar(time);
    s.v.y += (G * time) / 2;
    s.part.show(true);
    this.kit.sfx('whoosh');
  }
  /** 가장 앞쪽에 나와 있는 펭귄 */
  _target(l) {
    let best = null;
    const f = this.kit.game.player.facing - this.ry;
    const fxd = Math.sin(f);
    const fzd = Math.cos(f);
    for (const e of this.foes) {
      const dx = e.x - l.x;
      const dz = e.z - l.z;
      const d = Math.hypot(dx, dz);
      const face = (dx * fxd + dz * fzd) / d;
      const k = d - face * 9 + (e.up > 0.4 ? 0 : 14);
      if (!best || k < best.k) best = { e, k };
    }
    return best.e;
  }
  play(dt, game) {
    const p = game.player;
    const l = this.toLocal(p.pos).clone();
    this.reload -= dt;
    const auto = game.autopilot && this.o.demo;
    if ((game.lastInput?.attack || auto) && this.reload <= 0 && p.state === 'play') {
      this.reload = 0.42;
      const e = this._target(l);
      const from = _v.set(l.x, l.y + 0.7, l.z).clone();
      this.throw(from, V(e.x, 1.7, e.z), 0.28 + Math.hypot(e.x - l.x, e.z - l.z) * 0.03, true);
    }
    for (const e of this.foes) {
      e.t -= dt;
      if (e.t <= 0) {
        e.want = e.want ? 0 : 1;
        e.t = e.want ? fx(1.5, 2.4) : fx(0.7, 1.6);
        e.throwT = e.want ? fx(0.5, 0.9) : 0;
      }
      if (!e.want || !e.throwT || (e.throwT -= dt) > 0) continue;
      e.throwT = 0;
      if (fx() < 0.6) this.throw(V(e.x, 2, e.z), V(l.x + fx(-0.6, 0.6), l.y, l.z), 1.15, false);
    }
    this._fly(dt, game, l);
  }
  _fly(dt, game, l) {
    for (const s of this.shots) {
      if (!s.on) continue;
      s.t += dt;
      s.v.y -= G * dt;
      s.p.addScaledVector(s.v, dt);
      let gone = s.p.y < 0.1 || s.t > 3;
      if (s.mine) {
        const e = this.foes.find((q) => q.up > 0.35 && Math.hypot(q.x - s.p.x, q.z - s.p.z) < 1.1 && s.p.y < 3);
        if (e) {
          gone = true;
          e.want = 0;
          e.t = fx(0.9, 1.7);
          e.w.v = 9;
          this.kit.note(5 + (this.score % 8));
          this.kit.sfx('squeak');
          this.point(game);
        }
      } else if (s.p.distanceTo(_v.copy(l)) < 0.95) {
        gone = true;
        game.player.vel.multiplyScalar(0.2);
        game.player.model.emote?.('surprised');
        game.toast('퐁! 맞았다! 히히');
        this.kit.sfx('pop');
      }
      if (!gone) continue;
      s.on = false;
      this.kit.puff(this.toWorld(s.p.x, s.p.y + 0.2, s.p.z), [0xffffff, 0xd8ecff], 14, { speed: 5, gravity: -12 });
      s.part.show(false);
    }
  }
  end() {
    for (const e of this.foes) {
      e.want = 0;
      e.t = 1;
    }
    for (const s of this.shots) {
      s.on = false;
      s.part.show(false);
    }
  }
  /** 놀이를 안 할 때는 가끔 빼꼼 내다본다 */
  idle(dt) {
    for (const e of this.foes) {
      if ((e.t -= dt) > 0) continue;
      e.want = e.want ? 0 : 0.6;
      e.t = e.want ? fx(1, 2) : fx(2, 6);
    }
  }
  show(dt, t) {
    for (const e of this.foes) {
      e.up = damp(e.up, e.want, 9, dt);
      e.w.step(dt);
      e.part.p.y = -1.9 + e.up * 2.1;
      e.part.r.z = Math.sin(t * 6 + e.x) * 0.08 * e.up + e.w.x * 0.8;
      e.part.sync();
    }
    for (const s of this.shots) {
      if (!s.on) continue;
      s.part.p.copy(s.p);
      s.part.r.x += dt * 12;
      s.part.sync();
    }
  }
  cheer() {
    return '펭귄들이 항복! 눈싸움 대장이야!';
  }
}
