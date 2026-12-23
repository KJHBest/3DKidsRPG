// 거울 정원: 톡 치면 거울이 돌아간다. 별빛을 거울 셋에 이어 유리 장미까지 보내면 꽃이 핀다.
import * as LP from '../../gfx/lowpoly.js';
import { Toy, V, disc, damp, TAU } from '../../world/toys/kit.js';
import { starGeo, lathe } from './shapes.js';

const { merge, place, cyl, bevelBox, ico } = LP;
const HIGH = 1.9;
/** 거울 하나: 네 방향으로 돌아가는 별 테 거울 */
class Mirror extends Toy {
  constructor(kit, o, puzzle) {
    super(kit, o, { size: 2.4, aimY: 1.6 });
    this.puzzle = puzzle;
    this.reacts = ['bump', 'fire', 'water', 'ice'];
    this.active = true;
    this.reach = 1.6;
    this.k = o.k;
    this.angle = (o.k * Math.PI) / 4;
    this.part(merge([cyl(1.1, 1.3, 0.35, 8, 0xfff0d2), cyl(0.3, 0.45, 0.9, 7, 0xffcf5e).translate(0, 0.35, 0)]));
    const spin = Math.PI / 4 - (o.k * Math.PI) / 4;
    this.face = this.part(
      kit.geo('sky-mirror', () =>
        merge([
          bevelBox(2.3, 2.5, 0.22, 0.1, 0xffcf5e).translate(0, 0.85, 0),
          ...[-1, 1].map((s) => bevelBox(1.9, 2.1, 0.06, 0.03, 0xe6fbff).translate(0, 1.05, s * 0.12)),
          place(starGeo(0.34, 0.2, 0xff9fc0), { y: 3.6 }),
        ]),
      ),
    );
    this.face.r.y = spin;
    this.solid(disc(1.15, 3.2, 0.15, 10));
    this.cool = 0;
  }
  onContact(p, n) {
    if (n.y < 0.5 && this.kit.speed > 2) this.turn(p.game);
  }
  hit(el, game) {
    this.turn(game);
  }
  turn(game) {
    if (this.cool > 0) return;
    this.cool = 0.5;
    this.k = (this.k + 1) % 4;
    this.angle += Math.PI / 4;
    game.audio.sfx('clack');
    this.kit.note(this.k * 2 + 2);
    this.puzzle.trace(game);
    this.tip(game, 'mirror', '거울을 톡 치면 돌아가. 빛을 장미까지 보내 봐!');
  }
  /** 거울 면에 수직인 방향 */
  normal() {
    const a = (this.k * Math.PI) / 4;
    return [Math.sin(a), Math.cos(a)];
  }
  sim(dt) {
    this.cool -= dt;
  }
  draw(dt) {
    const r = this.face.r.y;
    const to = this.angle;
    if (Math.abs(r - to) < 0.002) return;
    this.face.r.y = damp(r, to, 12, dt);
    this.face.sync();
  }
}

const petal = () =>
  lathe(
    [
      [0, 0],
      [0.5, 0.5],
      [0.62, 1.2],
      [0.3, 2.0],
      [0, 2.3],
    ],
    5,
    0xff86b4,
    { top: 0xffd3e6 },
  );
export class LightGarden extends Toy {
  /** o:{x,z(빛이 나오는 곳), dir:[dx,dz], mirrors:[[x,z,처음 방향 0..3],...], rose:[x,z]} */
  constructor(kit, o) {
    super(kit, o, { size: 30, aimY: 2 });
    this.wake = 60;
    this.always = true;
    this.part(
      merge([
        cyl(1.5, 1.8, 0.4, 8, 0xfff0d2),
        cyl(0.7, 1.1, 1.2, 8, 0x5a63b8).translate(0, 0.4, 0),
        cyl(1, 0.8, 0.3, 8, 0xffcf5e).translate(0, 1.5, 0),
      ]),
    );
    this.sun = this.part(starGeo(0.95, 0.5, 0xfff0a0), 'glow', { y: HIGH + 0.9 });
    this.solid(disc(1.5, 2, 0.3, 10));
    this.mirrors = o.mirrors.map(([x, z, k]) => kit.add(new Mirror(kit, kit.at({ x, z, k }), this)));
    this.beams = Array.from({ length: 5 }, () => {
      const p = this.part(
        kit.geo('sky-beam', () => cyl(0.13, 0.13, 1, 6, 0xfff0a0, { jitter: 0 }).rotateX(Math.PI / 2)),
        'glow',
      );
      p.world = true;
      p.show(false);
      return p;
    });
    const [rx, rz] = o.rose;
    this.rose = V(rx, kit.ground(rx, rz), rz);
    const at = { x: rx - this.pos.x, y: this.rose.y - this.pos.y, z: rz - this.pos.z };
    this.part(
      merge([
        cyl(2.0, 2.3, 0.4, 10, 0xfff0d2),
        cyl(0.22, 0.32, 2.2, 6, 0x3fc0a0),
        ...[0, 1, 2].map((i) =>
          place(ico(0.6, 0, 0x5fdcb4), { x: Math.cos(i * 2.1) * 0.7, y: 1, z: Math.sin(i * 2.1) * 0.7, sy: 0.25 }),
        ),
      ]),
      'std',
      at,
    );
    this.petals = Array.from({ length: 7 }, (_, i) =>
      this.part(kit.geo('sky-petal', petal), 'glass', { ...at, y: at.y + 2.1, ry: (i / 7) * TAU, rx: 0.06 }),
    );
    this.heart = this.part(
      kit.geo('sky-roseheart', () => ico(0.55, 1, 0xfff0a0)),
      'glow',
      { ...at, y: at.y + 2.9, s: 0.5 },
    );
    this.solid(disc(0.5, 4, 0.1, 8), at);
    this.bloom = 0;
    this.open = false;
    this.trace(null);
  }
  /** 빛을 따라가며 거울에서 꺾는다. 장미에 닿으면 핀다 */
  trace(game) {
    let [x, z] = [this.pos.x, this.pos.z];
    let [dx, dz] = this.o.dir;
    let last = this;
    const y = this.pos.y + HIGH;
    let hitRose = false;
    this.beams.forEach((beam) => {
      if (hitRose || !last) return beam.show(false);
      let best = { t: 15 };
      const probe = (px, pz, what) => {
        const t = (px - x) * dx + (pz - z) * dz;
        const off = Math.abs((px - x) * dz - (pz - z) * dx);
        if (what !== last && t > 0.5 && t < best.t + (best.what ? 0 : 6) && off < 0.6) best = { t, what };
      };
      for (const m of this.mirrors) probe(m.pos.x, m.pos.z, m);
      probe(this.rose.x, this.rose.z, 'rose');
      beam.show(true);
      beam.p.set(x, y, z);
      beam.r.set(0, Math.atan2(dx, dz), 0);
      beam.s.set(1, 1, best.t);
      beam.sync();
      x += dx * best.t;
      z += dz * best.t;
      last = best.what ?? null;
      if (last === 'rose') hitRose = true;
      else if (last) {
        const [nx, nz] = last.normal();
        const d = dx * nx + dz * nz;
        if (Math.abs(d) < 0.05) last = null;
        else [dx, dz] = [dx - 2 * d * nx, dz - 2 * d * nz].map((v) => (Math.abs(v) < 1e-6 ? 0 : v));
      }
    });
    if (!hitRose || this.open || !game) return;
    this.open = true;
    game.audio.sfx('grow');
    game.audio.sfx('solve');
    game.toast('유리 장미가 활짝 피었어! 정말 예쁘다!');
    this.kit.party(this.rose.clone().setY(this.rose.y + 4), 1.8);
    this.finish(game, { coins: 16, again: 0, pos: this.rose.clone().setY(this.rose.y + 3) });
  }
  draw(dt, t) {
    this.sun.r.y = t;
    this.sun.sync();
    this.bloom = damp(this.bloom, this.open ? 1 : 0, 2.2, dt);
    if (!this.open && this.drawn) return;
    this.drawn = true;
    this.petals.forEach((p, i) => {
      p.r.x = 0.06 + this.bloom * (0.95 + (i % 2) * 0.22) + Math.sin(t * 1.4 + i) * 0.03 * this.bloom;
      p.s.setScalar(0.8 + this.bloom * 0.75);
      p.sync();
    });
    this.heart.s.setScalar(0.5 + this.bloom * (0.9 + Math.sin(t * 3) * 0.08));
    this.heart.sync();
  }
}
