// 초원에서만 되는 놀이 1: 꽃가루 배달.
// 큰 꽃에 폭 안기면 꽃가루가 묻고 꿀벌이 따라온다. 벌집에 가져가면 꿀단지가 차오른다
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { Spring, TAU, Toy, V } from '../../../world/toys/kit.js';
import { giantFlower } from '../model/plants.js';
import { bee, skep } from '../model/creatures.js';

const { cyl, merge, place } = LP;
const BACK = 24; // 꽃가루가 다시 차는 시간(초)

/** 꽃가루를 나르는 상태 하나를 꽃들과 벌집이 같이 쓴다 */
class Carrier extends Toy {
  constructor(kit, hive) {
    super(kit, { x: hive.x, y: hive.y, z: hive.z });
    this.always = true;
    this.color = null;
    const geo = kit.geo('meadow-bee', bee);
    this.bees = [0, 1, 2].map(() => {
      const p = this.part(geo);
      p.world = true;
      p.s.setScalar(1.15);
      p.p.copy(this.pos).setY(this.pos.y + 4);
      return p;
    });
    this.gl = this.halo(0xffe066, 3.4, 0);
    this.dust = 0;
  }
  take(game, flower) {
    this.color = flower.color;
    this.gl.color.set(flower.color);
    game.audio.sfx('pop');
    game.audio.sfx('note', { n: 4 });
    this.kit.puff(flower.aim, [flower.color, 0xfff3b0], 26, { speed: 5, radius: 1, glow: 1.4 });
    game.hint('pollen', '꽃가루가 듬뿍! 꿀벌과 함께 커다란 벌집으로 가자!');
  }
  draw(dt, t, game) {
    const p = game.player.pos;
    const on = this.color != null;
    this.gl.a = on ? 0.45 : 0;
    this.gl.pos.copy(p);
    this.bees.forEach((b, i) => {
      const a = t * (2.2 + i * 0.3) + (i * TAU) / 3;
      const home = on ? p : this.pos;
      const r = on ? 1.7 : 3;
      const to = V(
        home.x + Math.cos(a) * r,
        home.y + (on ? 1.5 : 4.4) + Math.sin(t * 5 + i) * 0.3,
        home.z + Math.sin(a) * r,
      );
      const gap = b.p.distanceTo(to);
      if (gap > 60) b.p.copy(to);
      else b.p.lerp(to, Math.min(1, dt * 5));
      b.r.y = -a;
      b.sync();
    });
    if (!on) return;
    this.dust -= dt;
    if (this.dust > 0) return;
    this.dust = 0.07;
    this.kit.puff(p, [this.color, 0xfff3b0], 1, {
      radius: 0.5,
      speed: 0.6,
      size: 0.15,
      gravity: -1.5,
      life: 0.9,
      glow: 1.5,
    });
  }
}

class PollenFlower extends Toy {
  constructor(kit, o, carrier) {
    super(kit, o, { size: 3, aimY: 1.6 });
    this.carrier = carrier;
    this.color = o.color;
    this.full = true;
    this.t = 0;
    this.reacts = ['bump', 'fire', 'water', 'ice'];
    this.active = true;
    this.reach = 1.8;
    const h = o.h ?? 3;
    this.head = this.part(
      giantFlower({ h, r: h * 0.42, color: o.color, center: 0xffd23e, seed: o.seed, n: 9, tilt: 0.5 }),
    );
    this.grain = this.part(
      kit.geo('pollen', () =>
        merge(
          Array.from({ length: 9 }, (_, i) =>
            place(LP.ico(0.16, 0, 0xfff0a0), {
              x: Math.cos(i * 0.7) * 0.7,
              z: Math.sin(i * 0.7) * 0.7,
              y: (i % 3) * 0.3,
            }),
          ),
        ),
      ),
      'glow',
      { y: h + 0.5, z: h * 0.2 },
    );
    this.w = new Spring(90, 5);
    this.halo(o.color, 4.4, 0.22, { y: h * 0.9 });
  }
  hit(el, game) {
    this.touch(game);
  }
  touch(game) {
    this.w.v += 3;
    if (!this.full || this.carrier.color != null) {
      game.audio.sfx('rustle');
      return;
    }
    this.full = false;
    this.t = BACK;
    this.carrier.take(game, this);
  }
  sim(dt, game) {
    if (!this.full) {
      this.t -= dt;
      if (this.t <= 0) this.full = true;
    }
    const near = this.flat(game.player.pos) < 1.7 && this.level_(game.player, -1, 4);
    if (near && !this.was) this.touch(game);
    this.was = near;
    if (this.flat(game.player.pos) < 6 && this.carrier.color == null)
      this.tip(game, 'pollen', '꽃에 폭 안겨 봐! 꽃가루가 몽글몽글 묻을 거야.');
  }
  slept(sec) {
    this.t -= sec;
  }
  draw(dt, t) {
    this.grain.r.y = t * 0.8;
    const k = this.full ? 1 + Math.sin(t * 2.4) * 0.12 : 0.01;
    this.grain.s.setScalar(this.grain.s.x + (k - this.grain.s.x) * Math.min(1, dt * 6));
    this.grain.sync();
    this.w.step(dt);
    this.head.s.set(1 - this.w.x * 0.4, 1 + this.w.x, 1 - this.w.x * 0.4);
    this.head.r.z = Math.sin(t * 0.9 + this.pos.x) * 0.05;
    this.head.sync();
  }
}

class Hive extends Toy {
  constructor(kit, o, carrier) {
    super(kit, o, { size: 5, aimY: 2 });
    this.carrier = carrier;
    this.n = 0;
    this.body = this.part(skep(1.9));
    this.solid(new THREE.CylinderGeometry(2.6, 3.6, 5.6, 10).translate(0, 2.8, 0));
    const pot = merge([
      cyl(1.25, 1, 1.7, 12, 0xf2d6b0, { jitter: 0.04 }),
      cyl(1.42, 1.42, 0.3, 12, 0xe8a55c).translate(0, 1.6, 0),
      place(LP.box(1.1, 0.7, 0.08, 0xfff8e6), { y: 0.5, z: 1.16 }),
    ]);
    this.part(pot, 'std', { x: 4.6, z: 1.6 });
    this.solid(new THREE.CylinderGeometry(1.4, 1.2, 1.8, 10).translate(0, 0.9, 0), { x: 4.6, z: 1.6 });
    this.honey = this.part(
      merge([cyl(1.2, 1.2, 0.2, 12, 0xffb52e), place(LP.ico(0.7, 1, 0xffc94a), { y: 0.15, sy: 0.4 })]),
      'glow',
      { x: 4.6, z: 1.6, y: 0.2, s: 0.8 },
    );
    this.honey.tint(0xffc040, 0.9).sync();
    this.fill = 0;
    this.w = new Spring(120, 6);
    this.mark = { icon: 'flower', label: '꿀벌집' };
  }
  sim(dt, game) {
    const c = this.carrier;
    const d = this.flat(game.player.pos);
    if (d > 7) return;
    if (c.color == null) {
      this.tip(game, 'hive', '붕붕! 큰 꽃의 꽃가루를 묻혀 오면 꿀을 만들어 줄게.');
      return;
    }
    if (d > 6.2) return;
    this.n++;
    this.w.v = -4;
    game.audio.sfx('solve');
    this.kit.puff(this.aim, [c.color, 0xffd23e, 0xffffff], 40, { speed: 7, radius: 2, glow: 1.4 });
    c.color = null;
    this.kit.coins(this.aim, 3);
    this.level.progress('pollen');
    game.toast(this.n < 5 ? `꿀이 쪼르르! (${this.n}/5)` : '꿀단지가 가득! 달콤한 냄새!');
    if (this.n === 5) {
      this.kit.party(this.toWorld(4.6, 2.4, 1.6), 3);
      this.kit.coins(this.toWorld(4.6, 2.4, 1.6), 15);
    }
  }
  draw(dt, t) {
    this.fill += (Math.min(1, this.n / 5) - this.fill) * Math.min(1, dt * 2);
    this.honey.p.y = 0.25 + this.fill * 1.45;
    this.honey.s.setScalar(0.8 + this.fill * 0.24);
    this.honey.sync();
    this.w.step(dt);
    this.body.s.set(1 - this.w.x * 0.4, 1 + this.w.x, 1 - this.w.x * 0.4);
    this.body.sync();
  }
}

/** hive: {x,z,ry}, flowers: [[x, z, 색, 키]...] */
export function pollenGame(b, hive, flowers) {
  const kit = b.toy.kit;
  kit.boot();
  const carrier = kit.add(new Carrier(kit, kit.at(hive)));
  const home = kit.add(new Hive(kit, kit.at(hive), carrier));
  const list = flowers.map(([x, z, color, h], i) =>
    kit.add(new PollenFlower(kit, kit.at({ x, z, color, h, seed: i + 3, ry: i * 1.3 }), carrier)),
  );
  return { carrier, home, flowers: list };
}
