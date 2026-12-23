// 소원 등불(톡 건드리면 하늘로 떠오른다)과 천문대의 큰 망원경
import * as LP from '../../gfx/lowpoly.js';
import { Toy, V, disc } from '../../world/toys/kit.js';
import { buttonBase, buttonCap } from '../../world/toys/models.js';
import { flatStar } from './shapes.js';

const { merge, place, cyl, bevelBox, torus } = LP;
const COLORS = [0xffb08a, 0xffd98a, 0xff9fb8, 0xb8a8ff, 0x9fdcff, 0xa8ecc0];
const WISHES = [
  '매일매일 놀게 해 주세요!',
  '친구가 많이 생기게 해 주세요!',
  '구름만큼 큰 솜사탕 먹고 싶어요!',
  '하늘을 나는 꿈을 꾸고 싶어요!',
  '엄마 아빠 사랑해요!',
  '모두 모두 행복하게 해 주세요!',
];
const lanternGeo = () =>
  merge([
    cyl(0.62, 0.46, 0.95, 8, 0xffffff),
    cyl(0.36, 0.62, 0.3, 8, 0xffffff).translate(0, 0.95, 0),
    place(flatStar(0.3, 0xfffbe0), { y: 0.55, z: 0.6 }),
    place(flatStar(0.3, 0xfffbe0), { y: 0.55, z: -0.6, ry: Math.PI }),
  ]);

/** 소원 등불 하나 */
export class WishLantern extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 1.5, aimY: 1.5 });
    this.always = true;
    this.part(
      kit.geo('wish-post', () =>
        merge([
          cyl(0.5, 0.65, 0.22, 8, 0xfff3dc),
          cyl(0.09, 0.12, 1.2, 6, 0xffcf5e),
          cyl(0.5, 0.2, 0.16, 8, 0xffcf5e).translate(0, 1.14, 0),
        ]),
      ),
    );
    this.lamp = this.part(kit.geo('wish-lamp', lanternGeo), 'glow', { y: 1.32, color: COLORS[o.i % 6] });
    this.glow = this.halo(COLORS[o.i % 6], 3.4, 0.35, { y: 1.9 });
    this.t = -1;
    this.a = o.i * 2.4;
  }
  sim(dt, game) {
    const p = game.player;
    if (this.t < 0) {
      if (p.state !== 'play' || this.flat(p.pos) > 1.7 || !this.level_(p, -0.6, 2.4)) return;
      this.t = 0;
      game.audio.sfx('warp');
      this.kit.note(4 + this.o.i);
      this.kit.puff(this.aim, [COLORS[this.o.i % 6], 0xffffff], 18, { speed: 4, up: 1, glow: 1.6 });
      game.toast(WISHES[this.o.i % WISHES.length]);
      this.finish(game, { coins: 2 });
      return;
    }
    this.t += dt;
  }
  draw(dt, t) {
    const k = Math.max(0, this.t);
    const up = this.t < 0 ? 0 : 17 * (1 - Math.exp(-k * 0.16));
    const drift = Math.min(3.5, up * 0.3);
    this.lamp.p.set(
      Math.cos(this.a + k * 0.25) * drift,
      1.32 + up + Math.sin(t * 1.4 + this.a) * 0.12,
      Math.sin(this.a + k * 0.25) * drift,
    );
    this.lamp.r.set(Math.sin(t * 1.2 + this.a) * 0.08, t * 0.3, 0);
    this.lamp.s.setScalar(1 + Math.min(0.7, up * 0.05));
    this.lamp.sync();
    this.glow.pos.copy(this.toWorld(this.lamp.p.x, this.lamp.p.y + 0.6, this.lamp.p.z));
    this.glow.size = this.glow.full * (1 + Math.min(0.9, up * 0.06));
  }
}

/** 큰 망원경: 단추를 밟으면 먼 하늘을 구경한다. 볼 때마다 다른 곳 */
export class Telescope extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 9, aimY: 4 });
    this.part(
      merge([
        cyl(2.3, 2.7, 0.5, 10, 0xfff0d2),
        cyl(0.9, 1.4, 2.6, 8, 0x5a63b8, { top: 0x8f9bf0 }).translate(0, 0.5, 0),
        bevelBox(2.4, 0.5, 0.8, 0.12, 0xffcf5e).translate(0, 3.0, 0),
        ...[-1, 1].map((s) => bevelBox(0.35, 2, 0.8, 0.1, 0xffcf5e).translate(s * 1.25, 3.0, 0)),
      ]),
    );
    this.tube = this.part(
      merge([
        cyl(1.15, 0.85, 5.2, 12, 0xfff3e2).translate(0, -1.4, 0),
        cyl(0.62, 0.62, 2.2, 10, 0xff9f8a).translate(0, -3.4, 0),
        cyl(0.8, 0.5, 0.5, 10, 0xffcf5e).translate(0, -3.8, 0),
        cyl(1.4, 1.2, 1.1, 12, 0x5a63b8).translate(0, 3.6, 0),
        torus(1.18, 0.14, 5, 16, 0xffcf5e)
          .rotateX(Math.PI / 2)
          .translate(0, 1.2, 0),
        cyl(1.2, 1.2, 0.06, 12, 0xbfeaff).translate(0, 4.6, 0),
      ]),
      'std',
      { y: 4.4, rx: 0.95 },
    );
    this.part(buttonBase(1.3, 0x8f86c4), 'std', { z: 6 });
    this.part(buttonCap(1.3, 0x6fc4ff), 'std', { z: 6 });
    this.solid(disc(2.4, 3, 0.4, 10));
    this.solid(disc(1.3, 0.2, 0.4, 12), { z: 6 });
    this.i = 0;
    this.cool = 0;
  }
  onContact(p, n) {
    if (n.y < 0.5 || this.cool > 0) return;
    const l = this.toLocal(p.pos);
    if (Math.hypot(l.x, l.z - 6) > 1.5) return;
    this.cool = 7;
    const v = this.o.views[this.i++ % this.o.views.length];
    const game = p.game;
    game.audio.sfx('whoosh');
    game.toast(v.say);
    game.camera.cinematic({ pos: V(...v.from), look: V(...v.look), time: 3.6 });
    this.finish(game, { coins: 5, again: 0, pos: p.pos.clone() });
  }
  sim(dt) {
    this.cool -= dt;
  }
  draw(dt, t) {
    this.tube.r.y = Math.sin(t * 0.25) * 0.5;
    this.tube.sync();
  }
}
