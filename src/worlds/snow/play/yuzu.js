// 유자 배달: 탕에 동동 뜬 유자를 몸으로 밀어 원숭이 바구니에 퐁당! 시합 중이 아닐 때도 밀며 놀 수 있다
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { MiniGame } from '../../../world/toys/game.js';
import { V } from '../../../world/toys/kit.js';
import { yuzu } from '../models/onsen.js';

const _w = V();
const BASKET = 1.75;

function basketGeo() {
  const out = [
    LP.cyl(1.9, 1.7, 0.3, 12, 0xb9825e, { top: 0xd9a878 }).translate(0, -0.12, 0),
    LP.torus(1.62, 0.2, 6, 14, 0xffe08a).translate(0, 0.42, 0),
    LP.torus(1.72, 0.16, 6, 14, 0xc98a5a).translate(0, 0.22, 0),
    LP.cyl(1.45, 1.45, 0.05, 12, 0x7a4f3c).translate(0, 0.2, 0),
  ];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    out.push(LP.ico(0.26, 1, [0xff8fa8, 0xffffff, 0xffb03a][i % 3]).translate(Math.cos(a) * 1.72, 0.46, Math.sin(a) * 1.72));
  }
  return LP.merge(out);
}
export class YuzuBath extends MiniGame {
  /** o: { x, z, ry, pool:[x,z,r], water(물 높이), homes:[[x,z]...] 탕 가운데 기준 } */
  constructor(kit, o) {
    const [px, pz, r] = o.pool;
    super(kit, o, {
      icon: 'catch',
      title: '유자 배달',
      how: '동동 뜬 유자를 밀어서 원숭이 바구니에 퐁당!',
      time: 48,
      need: 4,
      depth: Math.hypot(px - o.x, pz - o.z),
      area: r + 3,
      color: 0xffb03a,
    });
    this.c = V(px, o.water, pz);
    this.r = r - 1.3;
    this.to = V(px + o.basket[0], o.water, pz + o.basket[1]);
    const world = (part, p) => {
      part.world = true;
      part.p.copy(p);
      part.sync();
      return part;
    };
    this.basket = world(this.part(basketGeo()), this.to);
    this.halo_ = this.halo(0xffd34d, 6, 0.2, { y: 0 });
    const geo = yuzu();
    this.list = o.homes.map(([x, z]) => {
      const home = V(px + x, o.water, pz + z);
      const part = this.part(geo);
      part.s.setScalar(1.35);
      return { part: world(part, home), home, p: home.clone(), v: V(), on: true, k: 1 };
    });
    this.show(0.016, 0);
  }
  prepare() {
    for (const q of this.list) this._home(q);
  }
  _home(q) {
    q.p.copy(q.home);
    q.v.set(0, 0, 0);
    q.on = true;
    q.k = 0;
  }
  idle(dt, game) {
    this._float(dt, game);
  }
  play(dt, game) {
    this._float(dt, game);
  }
  _float(dt, game) {
    const p = game.player;
    const free = p.state === 'play' && !p.mounted && Math.abs(p.pos.y - this.c.y) < 1.6;
    for (const q of this.list) {
      if (!q.on) {
        if ((q.wait -= dt) <= 0) this._home(q);
        continue;
      }
      _w.set(q.p.x - p.pos.x, 0, q.p.z - p.pos.z);
      const d = _w.length();
      if (free && d < 1.35 && d > 0.01) {
        // 민 쪽으로 스르르. 바구니 쪽으로 살짝 도와준다
        _w.divideScalar(d);
        const goal = V(this.to.x - q.p.x, 0, this.to.z - q.p.z).normalize();
        if (goal.dot(_w) > 0) _w.lerp(goal, 0.4).normalize();
        const v = Math.min(8, Math.max(3.4, Math.hypot(p.vel.x, p.vel.z) * 1.15));
        if (q.v.lengthSq() < 2) {
          game.audio.sfx('splash', { v: 0.4 });
          this.kit.puff(q.p, [0xffffff, 0xffe08a], 6, { speed: 3 });
        }
        q.v.copy(_w).multiplyScalar(v);
      }
      q.v.multiplyScalar(Math.exp(-dt * 1.1));
      q.p.addScaledVector(q.v, dt);
      // 탕 벽에 콩
      const [ox, oz] = [q.p.x - this.c.x, q.p.z - this.c.z];
      const far = Math.hypot(ox, oz);
      if (far > this.r) {
        const [nx, nz] = [ox / far, oz / far];
        q.p.x = this.c.x + nx * this.r;
        q.p.z = this.c.z + nz * this.r;
        const out = q.v.x * nx + q.v.z * nz;
        if (out > 0) q.v.x -= nx * out * 1.7, (q.v.z -= nz * out * 1.7); // prettier-ignore
      }
      if (Math.hypot(q.p.x - this.to.x, q.p.z - this.to.z) > BASKET) continue;
      q.on = false;
      q.wait = 2.2;
      this.bump = 1;
      this.kit.note(4 + (this.score ?? 0) * 2);
      game.audio.sfx('goal');
      this.kit.puff(this.to, [0xffb03a, 0xffe08a, 0xffffff], 26, { speed: 6, glow: 1.4 });
      if (this.state !== 'play') this.kit.coins(this.to, 1);
      else {
        this.point(game);
        game.toast(['퐁당! 원숭이가 좋아해!', '향긋해~ 하나 더!', '우끼끼! 바구니가 차고 있어!'][this.score % 3]);
      }
    }
  }
  show(dt, t) {
    this.bump = Math.max(0, (this.bump ?? 0) - dt * 2);
    this.basket.p.y = this.to.y + Math.sin(t * 1.4) * 0.07 - Math.sin(this.bump * 9) * 0.25 * this.bump;
    this.basket.r.y = t * 0.12;
    this.basket.sync();
    for (const q of this.list) {
      q.k = Math.min(1, q.k + dt * 2.5);
      const s = q.on ? q.k : 0.01;
      q.part.p.copy(q.p);
      q.part.p.y = this.c.y - 0.15 + Math.sin(t * 1.9 + q.home.x) * 0.08;
      q.part.r.x = q.p.z * 0.9;
      q.part.r.z = -q.p.x * 0.9;
      q.part.s.setScalar(1.35 * s);
      q.part.sync();
    }
  }
  cheer() {
    return '원숭이들이 우끼끼! 유자 향이 솔솔~';
  }
}
