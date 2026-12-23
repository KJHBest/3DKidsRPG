// 사막만의 놀이 ④: 항아리 악단. 항아리를 밟아 연주하면 바구니에서 코브라 슬라임이 춤추며 올라온다
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { Spring, Toy, clamp, damp } from '../../world/toys/kit.js';
import { C, at, lathe } from './geo.js';

const FULL = 10;
const TUNE = [0, 2, 4, 5, 7, 9]; // 항아리마다 다른 음
const COLORS = [0xd8365c, 0xf08a3c, 0xf5b52e, 0x3f9e7a, 0x2b9fb8, 0x8a5f9e];

const potGeo = (i) => {
  const h = 1.5 - i * 0.12;
  const r = 1.05 - i * 0.06;
  const rings = (_, j) => [C.stoneLo, COLORS[i], C.cream, COLORS[i], C.gold, C.cream][j] ?? COLORS[i];
  return LP.merge([
    lathe(
      [
        [r * 0.6, 0],
        [r, h * 0.3],
        [r * 1.04, h * 0.45],
        [r * 0.95, h * 0.62],
        [r * 0.7, h * 0.86],
        [r * 0.82, h],
      ],
      14,
      rings,
    ),
    LP.cyl(r * 0.8, r * 0.8, 0.08, 14, 0xfff0d2).translate(0, h - 0.08, 0),
  ]);
};
const potHeight = (i) => 1.5 - i * 0.12;
const basketGeo = () => {
  const weave = (i, j) => ((i + j) % 2 ? 0xd79a50 : 0xb87436);
  const ring = [0, 1, 2].map((k) =>
    at(LP.torus(1.62, 0.1, 5, 18, k % 2 ? C.gold : C.ruby), { rx: Math.PI / 2, y: 0.4 + k * 0.5 }),
  );
  return LP.merge([
    lathe(
      [
        [1.2, 0],
        [1.5, 0.45],
        [1.6, 0.9],
        [1.5, 1.35],
        [1.62, 1.55],
      ],
      18,
      weave,
    ),
    LP.cyl(1.4, 1.4, 0.06, 16, 0x6d4058).translate(0, 1.2, 0),
    ...ring,
  ]);
};
const bodyGeo = () =>
  LP.merge([LP.ico(0.72, 1, 0x43bfa0, { top: 0x9beec0 }), LP.ico(0.56, 1, C.cream).translate(0, -0.02, 0.24)]);
const headGeo = () => {
  const hood = LP.paint(new THREE.IcosahedronGeometry(1.5, 2).scale(1.15, 1.05, 0.34), 0x43bfa0, { top: 0x9beec0 });
  const mark = [-1, 1].map((s) => at(LP.torus(0.28, 0.1, 5, 10, C.gold), { x: s * 0.72, y: 0.35, z: 0.42 }));
  const eyes = [-1, 1].flatMap((s) => [
    LP.ico(0.19, 1, 0x3a2340).translate(s * 0.34, 0.28, 0.98),
    LP.ico(0.07, 0, 0xffffff).translate(s * 0.38, 0.37, 1.13),
    LP.ico(0.14, 0, 0xff8fa3).translate(s * 0.55, 0.02, 0.88),
  ]);
  const tongue = at(LP.box(0.12, 0.05, 0.5, C.ruby), { y: -0.18, z: 1.2 });
  const crown = [-1, 0, 1].map((i) =>
    at(LP.cone(0.17, 0.5, 4, i ? C.gold : C.ruby), { x: i * 0.32, y: 1.0, z: 0.25, rz: -i * 0.2 }),
  );
  return LP.merge([
    hood,
    LP.ico(0.82, 1, 0x55cfae, { top: 0xb4f5cd }).translate(0, 0.1, 0.4),
    ...mark,
    ...eyes,
    tongue,
    ...crown,
  ]);
};

class BandPot extends Toy {
  constructor(kit, o, band) {
    super(kit, o, { size: 1.4, aimY: 0.8 });
    this.band = band;
    this.i = o.i;
    this.h = potHeight(o.i);
    this.reacts = ['bump', 'fire', 'water', 'ice'];
    this.active = true;
    this.reach = 1.5;
    this.body = this.part(kit.geo('band-pot' + o.i, () => potGeo(o.i)));
    this.solid(new THREE.CylinderGeometry(1, 0.95, this.h, 14).translate(0, this.h / 2, 0));
    this.gl = this.halo(COLORS[o.i], 4.5, 0, { y: this.h });
    this.w = new Spring(300, 9);
    this.cool = 0;
  }
  onContact(p, n) {
    if (n.y > 0.5 && p.vel.y <= 0.5) {
      p.launch(12.5);
      this.play(p.game);
    } else if (this.kit.speed > 3) this.play(p.game);
  }
  hit(el, game) {
    this.play(game);
  }
  play(game) {
    if (this.cool > 0) return;
    this.cool = 0.22;
    this.w.v = -6;
    this.kit.note(TUNE[this.i] + 3);
    game.audio.sfx('drum', { n: this.i, v: 0.4 });
    this.kit.puff(this.toWorld(0, this.h + 0.3, 0), [COLORS[this.i], 0xffffff], 9, { up: 0.9, gravity: 3 });
    this.band.beat(this, game);
  }
  sim(dt, game) {
    this.cool -= dt;
    if (this.flat(game.player.pos) < 5)
      this.tip(game, 'band', '반짝이는 항아리를 밟아 봐! 바구니 속 친구가 춤을 출 거야.');
  }
  draw(dt, t) {
    const lit = this.band.next === this.i && !this.band.asleep;
    this.gl.a = lit ? 0.55 + Math.sin(t * 7) * 0.2 : 0;
    if (!this.w.step(dt)) return;
    const x = clamp(this.w.x, -0.3, 0.3);
    this.body.s.set(1 - x * 0.5, 1 + x, 1 - x * 0.5);
    this.body.sync();
  }
}

/** 바구니와 코브라. 빛나는 항아리를 따라 밟을수록 높이 올라온다 */
class Cobra extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 7, aimY: 1 });
    this.part(kit.geo('band-basket', basketGeo));
    this.solid(new THREE.CylinderGeometry(1.6, 1.4, 1.55, 16).translate(0, 0.78, 0));
    this.segs = Array.from({ length: 9 }, () => this.part(kit.geo('cobra-seg', bodyGeo)));
    this.head = this.part(kit.geo('cobra-head', headGeo));
    this.power = 0;
    this.up = 0;
    this.next = 0;
    this.beats = 0;
    this.party = 0;
    this.quiet = 0;
    this.last = null;
  }
  get asleep() {
    return this.party > 0;
  }
  beat(pot, game) {
    if (this.party > 0) return;
    this.quiet = 0;
    const right = pot.i === this.next;
    if (right) {
      this.beats++;
      this.next = [0, 2, 4, 1, 3, 5, 2, 0][this.beats % 8];
    }
    if (pot !== this.last || right) this.power = Math.min(FULL, this.power + (right ? 2 : 1));
    this.last = pot;
    if (this.power < FULL) return;
    this.party = 9;
    game.audio.sfx('win');
    game.toast('코브라 슬라임이 신나게 춤을 춰! 앙코르!');
    this.kit.party(this.toWorld(0, 6, 0), 2);
    this.finish(game, { coins: this.o.coins ?? 12, again: 4 });
  }
  sim(dt) {
    this.quiet += dt;
    if (this.party > 0) {
      this.party -= dt;
      if (this.party <= 0) this.power = 0;
    } else if (this.quiet > 8) this.power = Math.max(0, this.power - dt * 0.6);
  }
  draw(dt, t) {
    this.up = damp(this.up, this.power / FULL, 3.5, dt);
    const rise = 0.6 + this.up * 6;
    const sway = (0.35 + this.up * 0.9) * (this.party > 0 ? 1.5 : 1);
    const pace = this.party > 0 ? 4.6 : 2.2;
    const curve = (k) => [
      Math.sin(t * pace - k * 2.4) * sway * k,
      0.9 + rise * k,
      Math.cos(t * pace * 0.7 - k * 2) * 0.3 * k,
    ];
    this.segs.forEach((s, i) => {
      s.p.set(...curve(i / 9));
      s.s.setScalar(1.05 - (i / 9) * 0.3);
      s.sync();
    });
    const [x, y, z] = curve(1);
    this.head.p.set(x, y + 0.3, z + 0.1);
    this.head.r.set(Math.sin(t * pace) * 0.1, Math.sin(t * pace * 0.5) * 0.5, -Math.cos(t * pace) * 0.18 * this.up);
    this.head.s.setScalar(0.75 + this.up * 0.35);
    this.head.sync();
  }
}

/** 악단 한 벌: 항아리 여섯이 바구니 앞(+Z)에 부채꼴로 선다 */
export function potBand(b, { x, z, ry = 0, ...o }) {
  const { kit } = b.toy;
  kit.boot();
  const band = kit.add(new Cobra(kit, kit.at({ x, z, ry, mark: { icon: 'game', label: '항아리 악단' }, ...o })));
  for (let i = 0; i < 6; i++) {
    const a = ry + (i - 2.5) * 0.42;
    kit.add(new BandPot(kit, kit.at({ x: x + Math.sin(a) * 6.8, z: z + Math.cos(a) * 6.8, ry: a, i }), band));
  }
  return band;
}
