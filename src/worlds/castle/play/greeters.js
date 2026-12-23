// 마차 길가의 주민들: 마차가 다가오면 폴짝폴짝 뛰며 반기고, 등불이 하나씩 켜진다
import * as LP from '../../../gfx/lowpoly.js';
import { Toy, V, damp, wrap } from '../../../world/toys/kit.js';
import { C } from '../model/masonry.js';
import { PEEP_TINTS, peep } from '../model/peep.js';

const post = () =>
  LP.merge([
    LP.cyl(0.24, 0.32, 0.26, 7, C.stoneLt),
    LP.cyl(0.07, 0.09, 1.5, 5, 0x5a5490).translate(0, 0.2, 0),
    LP.cyl(0.34, 0.26, 0.1, 6, C.gold).translate(0, 1.66, 0),
    LP.cone(0.4, 0.3, 6, C.gold).translate(0, 2.24, 0),
  ]);
const bulb = () => LP.cyl(0.25, 0.22, 0.5, 6, 0xfff2c8, { jitter: 0 }).translate(0, 1.76, 0);
const _p = V();

export class Greeters extends Toy {
  /** o:{ride: 지나가는 탈것, peeps:[[x,z]], lamps:[[x,z]]} */
  constructor(kit, o) {
    super(kit, o, { size: Math.max(...[...o.peeps, ...o.lamps].map(([x, z]) => Math.hypot(x - o.x, z - o.z))) + 2 });
    const y = (x, z) => kit.ground(x, z) ?? o.y;
    const body = kit.geo('peep', peep);
    this.peeps = o.peeps.map(([x, z], i) => {
      const part = this.part(body, 'std', { color: PEEP_TINTS[i % 6] });
      part.world = true;
      part.p.set(x, y(x, z), z);
      part.sync();
      return { part, y: y(x, z), i, k: 0 };
    });
    this.lamps = o.lamps.map(([x, z], i) => {
      const at = this.toLocal(V(x, y(x, z), z)).clone();
      this.part(kit.geo('greet-post', post), 'std', at);
      const lit = this.part(kit.geo('greet-bulb', bulb), 'glow', at);
      lit.tint(0x6a6490);
      return { lit, halo: this.halo(0xffc070, 6, 0, { ...at, y: at.y + 2 }), p: V(x, y(x, z), z), k: 0, i };
    });
  }
  draw(dt, t, game) {
    const { ride } = this.o;
    ride.lead.getWorldPosition(_p);
    const riding = ride.riding;
    for (const q of this.peeps) {
      const m = q.part;
      const d = Math.hypot(_p.x - m.p.x, _p.z - m.p.z);
      q.k = damp(q.k, d < 15 ? 1 : 0, 4, dt);
      if (riding && d < 9 && !q.hi) {
        q.hi = true;
        this.kit.note(q.i + 2);
        this.kit.puff({ x: m.p.x, y: q.y + 1.3, z: m.p.z }, [0xffb0d0, 0xffe066, 0xffffff], 8, { speed: 3, up: 1, glow: 1.3 });
      } else if (d > 20) q.hi = false;
      const j = Math.abs(Math.sin(t * 6 + q.i)) * q.k;
      m.p.y = q.y + j * 1.1 + Math.max(0, Math.sin(t * 2 + q.i * 2)) * 0.08;
      m.s.set(1.15 - j * 0.12, 1.15 + j * 0.18, 1.15 - j * 0.12);
      m.r.y += wrap(Math.atan2(_p.x - m.p.x, _p.z - m.p.z) - m.r.y) * Math.min(1, dt * 4);
      m.r.z = Math.sin(t * 9 + q.i) * 0.22 * q.k;
      m.sync();
    }
    for (const l of this.lamps) {
      const d = Math.hypot(_p.x - l.p.x, _p.z - l.p.z);
      const to = d < 16 ? 1 : 0;
      if (Math.abs(l.k - to) < 0.004) continue;
      l.k = damp(l.k, to, to ? 6 : 0.5, dt);
      l.lit.tint(l.k > 0.3 ? 0xffc860 : 0x6a6490, 0.9 + l.k * 0.5);
      l.halo.a = l.k * 0.5;
    }
  }
}
