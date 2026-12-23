// 초원에서만 되는 놀이 4: 민들레 씨앗 비행. 큰 민들레를 치면 씨앗 우산을 잡고 바람을 타고 둥실둥실
import * as LP from '../../../gfx/lowpoly.js';
import { petalLight } from '../model/plants.js';
import { Spring, TAU, Toy } from '../../../world/toys/kit.js';

const { cyl, ico, merge, place } = LP;
const TIME = 16;

function seedGeo(s = 1) {
  const hairs = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * TAU;
    return place(cyl(0.015, 0.03, 0.8, 3, 0xffffff), { y: 0.9, rx: Math.cos(a) * 1.05, rz: Math.sin(a) * 1.05 });
  });
  const tips = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * TAU;
    return place(ico(0.1, 0, 0xfffbea), { x: -Math.sin(a) * 0.7, z: Math.cos(a) * 0.7, y: 1.32 });
  });
  return merge([
    cyl(0.03, 0.03, 0.9, 4, 0xe8dcb0),
    place(ico(0.12, 0, 0xb98a5e), { sy: 1.8 }),
    ...hairs,
    ...tips,
  ]).scale(s, s, s);
}
function stemGeo(h) {
  const leaves = [0, 1, 2, 3, 4].map((i) =>
    place(LP.cone(0.34, 2, 4, i % 2 ? 0x5fb858 : 0x7bcf62), {
      rx: Math.cos(i * 1.26) * 1.15,
      rz: Math.sin(i * 1.26) * 1.15,
      y: 0.1,
    }),
  );
  return merge([cyl(0.12, 0.2, h, 6, 0x8fd06a), ...leaves, place(ico(0.55, 1, 0xf2e6b8), { y: h })]);
}
function puffGeo() {
  const parts = [];
  const n = 46;
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.4;
    parts.push(
      place(ico(0.3, 0, i % 3 ? 0xffffff : 0xfff3d6), {
        x: Math.cos(a) * r * 1.6,
        y: y * 1.6,
        z: Math.sin(a) * r * 1.6,
      }),
    );
  }
  return petalLight(merge(parts), 0.62);
}

/** 지금 날고 있는 씨앗 하나 */
class Flight extends Toy {
  constructor(kit) {
    super(kit, { x: 0, y: 0, z: 0 });
    this.always = true;
    this.seed = this.part(kit.geo('dandyseed', () => seedGeo(1.7)));
    this.seed.world = true;
    this.seed.show(false);
    this.t = 0;
  }
  start(game, wind) {
    this.t = TIME;
    this.air = 0;
    this.wind = wind;
    this.from = game.player.pos.clone();
    game.player.launch(19);
    this.seed.show(true);
    game.audio.sfx('whoosh');
    game.hint('seedfly', '둥실둥실! 가고 싶은 쪽을 누르면 바람을 타고 날아가.');
  }
  stop(game) {
    this.t = 0;
    this.seed.show(false);
    this.kit.puff(game.player.pos, [0xffffff, 0xfff3d6], 14, { speed: 3, gravity: -1 });
    const d = Math.hypot(game.player.pos.x - this.from.x, game.player.pos.z - this.from.z);
    if (d > 25) {
      game.toast(`바람 타고 ${Math.round(d)}m!`);
      this.kit.coins(game.player.pos, 3);
    }
  }
  sim(dt, game) {
    if (this.t <= 0) return;
    const p = game.player;
    this.t -= dt;
    this.air += dt;
    if (p.state !== 'play' || p.mounted || p.vehicle || this.t <= 0 || (p.onGround && this.air > 0.5))
      return this.stop(game);
    if (p.vel.y < -1.7) p.vel.y = -1.7;
    const k = Math.min(1, this.air) * 34 * dt;
    p.externalV.x += this.wind[0] * k;
    p.externalV.z += this.wind[1] * k;
  }
  draw(dt, t, game) {
    if (this.t <= 0) return;
    const p = game.player;
    this.seed.p.copy(p.pos).y += 0.7;
    this.seed.r.set(p.vel.z * 0.02, t * 0.8, -p.vel.x * 0.02);
    this.seed.sync();
    if (Math.random() < dt * 9)
      this.kit.puff(this.seed.p, [0xffffff], 1, { radius: 1, speed: 0.5, gravity: -0.6, size: 0.12, life: 1.4 });
  }
}

class Dandelion extends Toy {
  constructor(kit, o, flight) {
    super(kit, o, { size: 3, aimY: 2.4 });
    this.flight = flight;
    const h = o.h ?? 3;
    this.h = h;
    this.stem = this.part(stemGeo(h));
    this.puff = this.part(kit.geo('dandypuff', puffGeo), 'std', { y: h });
    this.reacts = ['bump', 'fire', 'water', 'ice'];
    this.active = true;
    this.reach = 2;
    this.full = 1;
    this.t = 0;
    this.w = new Spring(60, 4);
    this.mark = { icon: 'flower', label: '민들레 씨앗' };
  }
  hit(el, game) {
    this.blow(game);
  }
  blow(game) {
    const p = game.player;
    if (this.t > 0 || p.mounted || p.vehicle || p.state !== 'play') return;
    this.t = 9;
    this.w.v = 3;
    this.kit.puff(this.toWorld(0, this.h, 0), [0xffffff, 0xfff3d6], 40, {
      radius: 1.5,
      speed: 6,
      gravity: -0.8,
      life: 2,
      size: 0.2,
    });
    this.flight.start(game, this.o.wind);
    this.finish(game, { coins: 2, again: 0 });
  }
  sim(dt, game) {
    this.t -= dt;
    const d = this.flat(game.player.pos);
    if (d < 1.3 && this.level_(game.player, -0.6, this.h + 2) && !this.was) this.blow(game);
    this.was = d < 2.4;
    if (d < 7) this.tip(game, 'dandy', '커다란 민들레에 콩! 씨앗을 잡고 하늘을 날아 봐.');
  }
  slept(sec) {
    this.t -= sec;
  }
  draw(dt, t) {
    this.w.step(dt);
    const to = this.t > 0 ? 0.12 : 1;
    this.full += (to - this.full) * Math.min(1, dt * (to < 1 ? 12 : 1.6));
    this.puff.s.setScalar(this.full);
    this.puff.r.y = t * 0.2;
    this.stem.r.z = this.puff.r.z = Math.sin(t * 0.8 + this.pos.x) * 0.05 + this.w.x * 0.4;
    this.puff.p.x = -Math.sin(this.stem.r.z) * this.h;
    this.stem.sync();
    this.puff.sync();
  }
}

/** list: [[x, z, 키]...], wind: [x, z] 방향 */
export function dandelions(b, list, wind) {
  const kit = b.toy.kit;
  kit.boot();
  const flight = kit.add(new Flight(kit));
  return list.map(([x, z, h]) => kit.add(new Dandelion(kit, kit.at({ x, z, h, wind }), flight)));
}
