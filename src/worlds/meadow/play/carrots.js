// 초원에서만 되는 놀이 2: 당근 뽑기. 톡톡 치면 쑥쑥 올라오다가 뽕! 하고 뽑혀 수레로 날아간다
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { Spring, Toy, clamp } from '../../../world/toys/kit.js';

const { cone, cyl, ico, merge, place } = LP;

/** 땅 위로 이파리만 나온 당근. 원점이 땅 높이 */
function carrotGeo() {
  const leaves = Array.from({ length: 6 }, (_, i) =>
    place(ico(0.2, 0, i % 2 ? 0x6fcf5a : 0x4fae57), {
      x: Math.cos(i) * 0.2,
      z: Math.sin(i) * 0.2,
      y: 0.42 + (i % 2) * 0.14,
      sy: 2.3,
      rx: Math.sin(i) * 0.5,
      rz: -Math.cos(i) * 0.5,
    }),
  );
  return merge([
    place(cone(0.42, 1.5, 9, 0xff8a3d, { top: 0xff6a2a, jitter: 0.05 }), { rx: Math.PI, y: 0.12 }),
    cyl(0.4, 0.42, 0.14, 9, 0xffa95c),
    ...leaves,
  ]);
}
const mound = () => merge([place(ico(0.8, 1, 0xa8744e, { jitter: 0.08 }), { sy: 0.32 })]);

class Carrot extends Toy {
  constructor(kit, o, patch) {
    super(kit, o, { size: 1.4, aimY: 0.7 });
    this.patch = patch;
    this.need = o.big ? 6 : 3;
    this.k = 0;
    this.up = 0;
    this.state = 'in';
    this.reacts = ['bump', 'fire', 'water', 'ice'];
    this.active = true;
    this.reach = 1.3 * this.s;
    this.part(kit.geo('carrotmound', mound));
    this.body = this.part(kit.geo('carrot', carrotGeo));
    this.w = new Spring(150, 5);
    this.cool = 0;
  }
  hit(el, game) {
    this.tug(game, 1);
  }
  tug(game, n) {
    if (this.state !== 'in' || this.cool > 0) return;
    this.cool = 0.28;
    this.k += n;
    this.w.v += 5;
    this.kit.puff(this.aim, [0xa8744e, 0x7d5238], 7, { speed: 3 });
    game.audio.sfx('squeak');
    if (this.k < this.need) return;
    this.state = 'fly';
    this.active = false;
    this.t = 0;
    this.from = this.toWorld(0, 1, 0);
    game.audio.sfx('pop');
    this.kit.puff(this.aim, [0xff8a3d, 0x9be36a, 0xa8744e], 22, { speed: 6 });
    this.level.progress('carrot');
    this.kit.coins(this.aim, this.o.big ? 12 : 1);
    if (this.o.big) {
      this.kit.party(this.aim, 2);
      game.toast('우아! 왕당근을 뽑았다!');
    }
  }
  sim(dt, game) {
    this.cool -= dt;
    if (this.state === 'gone') {
      this.t += dt;
      if (this.t > 50 && this.flat(game.player.pos) > 6) {
        this.state = 'in';
        this.k = 0;
        this.active = true;
      }
      return;
    }
    if (this.state !== 'in') return;
    const near = this.flat(game.player.pos) < 0.9 * this.s && this.level_(game.player, -0.6, 1.4);
    if (near && !this.was) this.tug(game, 1);
    this.was = near;
    if (this.flat(game.player.pos) < 5) this.tip(game, 'carrot', '당근을 톡톡 건드려 봐. 쑥쑥 올라오다가 뽕!');
  }
  slept(sec) {
    if (this.state === 'gone') this.t += sec;
  }
  draw(dt) {
    const b = this.body;
    if (this.state === 'fly') {
      this.t += dt;
      const u = clamp(this.t / 1.1);
      const to = this.patch.slot;
      b.world = true;
      b.p.lerpVectors(this.from, to, u);
      b.p.y += Math.sin(u * Math.PI) * 5;
      b.r.x += dt * 9;
      b.s.setScalar(this.s * (1 - u * 0.4));
      b.sync();
      if (u < 1) return;
      this.state = 'gone';
      this.t = 0;
      b.world = false;
      b.p.set(0, 0, 0);
      b.r.set(0, 0, 0);
      b.show(false);
      this.up = 0;
      this.patch.add();
      return;
    }
    if (this.state === 'gone') return;
    if (!b.on) b.show(true);
    this.up += ((this.k / this.need) * 0.75 - this.up) * Math.min(1, dt * 10);
    this.w.step(dt);
    b.p.y = this.up;
    b.r.z = this.w.x * 0.9;
    b.s.setScalar(1);
    b.sync();
  }
}

/** 뽑은 당근이 쌓이는 수레 */
class Cart extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 3 });
    this.mark = { icon: 'leaf', label: '당근밭' };
    const wood = 0xb9814f;
    this.part(
      merge([
        place(LP.bevelBox(3.2, 0.3, 2.2, 0.06, wood), { y: 0.8 }),
        ...[-1, 1].flatMap((s) => [
          place(LP.box(3.2, 0.8, 0.14, 0xd3a06a), { y: 1.05, z: s * 1.05 }),
          place(LP.box(0.14, 0.8, 2.1, 0xd3a06a), { y: 1.05, x: s * 1.55 }),
        ]),
        ...[-1, 1].map((s) =>
          place(cyl(0.75, 0.75, 0.2, 10, 0x8a5a3c).translate(0, -0.1, 0), { y: 0.75, z: s * 1.3, rx: Math.PI / 2 }),
        ),
        ...[-0.6, 0.6].map((z) =>
          place(cyl(0.08, 0.08, 2, 5, wood).translate(0, 0, 0), { x: 1.5, y: 0.9, z, rz: -1.35 }),
        ),
      ]),
    );
    this.solid(new THREE.BoxGeometry(3.3, 1.9, 2.4).translate(0, 0.95, 0));
    this.pile = Array.from({ length: 12 }, (_, i) => {
      const p = this.part(kit.geo('carrot', carrotGeo), 'std', {
        x: -1.1 + (i % 4) * 0.72,
        y: 1.5 + Math.floor(i / 8) * 0.35,
        z: i % 8 < 4 ? -0.45 : 0.45,
        rx: 1.5,
        rz: 0.4 - (i % 3) * 0.4,
        s: 0.7,
      });
      return p.show(false);
    });
    this.n = 0;
    this.slot = this.toWorld(0, 1.9, 0);
  }
  add() {
    this.pile[this.n++ % 12].show(true);
    this.kit.puff(this.slot, [0xffa95c, 0xffffff], 10, { speed: 3 });
    this.kit.sfx('land');
  }
  draw() {}
}

/** cart: {x,z,ry}, rows: [[x,z]...], big: [x,z] */
export function carrotPatch(b, cart, rows, big) {
  const kit = b.toy.kit;
  kit.boot();
  const home = kit.add(new Cart(kit, kit.at(cart)));
  const list = rows.map(([x, z], i) => kit.add(new Carrot(kit, kit.at({ x, z, ry: i * 1.7, s: 1.15 }), home)));
  list.push(kit.add(new Carrot(kit, kit.at({ x: big[0], z: big[1], s: 3.2, big: true }), home)));
  return { home, list };
}
