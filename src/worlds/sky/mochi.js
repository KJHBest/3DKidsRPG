// 달토끼 떡방앗간: 단추 위에서 뛰면 절구공이가 쿵! 여섯 번 찧으면 말랑한 떡이 부풀어 큰 트램펄린이 된다.
import * as LP from '../../gfx/lowpoly.js';
import { Toy, V, Spring, clamp, disc } from '../../world/toys/kit.js';
import { buttonBase, buttonCap } from '../../world/toys/models.js';
import { blob, lathe } from './shapes.js';

const { merge, place, cyl, ico, bevelBox } = LP;
const NEED = 6;
const _v = V();

const mortar = () =>
  merge([
    lathe(
      [
        [1.7, 0],
        [2.0, 0.25],
        [1.35, 0.7],
        [1.5, 1.0],
        [2.5, 1.9],
        [2.75, 2.1],
        [2.45, 2.15],
        [2.05, 1.7],
        [0, 1.45],
      ],
      14,
      0x8a7fc0,
      { top: 0xb9b0e6 },
    ),
    ...[0, 1, 2, 3, 4, 5].map((i) =>
      place(ico(0.2, 0, 0xffe08a), { x: Math.cos(i * 1.047) * 2.62, y: 2.12, z: Math.sin(i * 1.047) * 2.62 }),
    ),
  ]);
/** 절구공이: 회전축(+X 쪽 기둥)이 원점, 자루가 -X로 뻗는다 */
const pestle = () =>
  merge([
    place(cyl(0.22, 0.26, 6.4, 7, 0xe0a870), { rz: Math.PI / 2 }),
    cyl(0.95, 1.05, 2.7, 9, 0xffd08c, { top: 0xffe9b8 }).translate(-5.6, -1.7, 0),
    cyl(1.12, 1.12, 0.3, 9, 0xff9f8a).translate(-5.6, 0.2, 0),
    cyl(1.12, 1.12, 0.3, 9, 0xff9f8a).translate(-5.6, -1.2, 0),
  ]);
const stand = () =>
  merge(
    [-1, 1].map((s) =>
      place(merge([bevelBox(0.5, 5.4, 0.6, 0.1, 0xc98d5c), ico(0.4, 1, 0xffe08a).translate(0, 5.5, 0)]), {
        x: 5.6,
        z: s * 0.8,
        rx: s * 0.05,
      }),
    ),
  );
/** 앞치마 두른 달토끼 (앞 +Z) */
export const rabbit = (apron = 0xff9f8a) =>
  merge([
    blob(0.62, 0, 0.6, 0, 0xffffff, { sy: 1.02, seed: 3, rough: 0.02 }),
    place(ico(0.64, 1, apron), { y: 0.5, z: 0.05, sy: 0.72 }),
    blob(0.5, 0, 1.4, 0.05, 0xffffff, { seed: 5, rough: 0.02 }),
    ...[-1, 1].flatMap((s) => [
      place(ico(0.17, 1, 0xffffff), { x: s * 0.2, y: 2.2, z: 0, sy: 3.1, rz: -s * 0.14 }),
      place(ico(0.1, 0, 0xffb4c4), { x: s * 0.2, y: 2.18, z: 0.1, sy: 3.0, rz: -s * 0.14 }),
      ico(0.075, 0, 0x3a2f63).translate(s * 0.18, 1.46, 0.5),
      ico(0.09, 0, 0xffb4c4).translate(s * 0.31, 1.3, 0.42),
      place(ico(0.2, 0, 0xffffff), { x: s * 0.28, y: 0.1, z: 0.3, sy: 0.6, sz: 1.5 }),
    ]),
    ico(0.06, 0, 0xff8fa8).translate(0, 1.36, 0.54),
    ico(0.2, 1, 0xffffff).translate(0, 0.5, -0.62),
  ]);

export class MochiMill extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 9, aimY: 2 });
    this.n = 0;
    this.part(mortar());
    this.part(stand());
    this.arm = this.part(pestle(), 'std', { x: 5.6, y: 5.0 });
    this.dough = this.part(blob(1.9, 0, 0, 0, 0xfff4ec, { sy: 0.55, top: 0xffffff, detail: 2, rough: 0.015 }), 'std', { y: 1.9 });
    this.pad = V(0, 0, 5.6);
    this.part(buttonBase(1.7, 0x8f86c4), 'std', { z: 5.6 });
    this.cap = this.part(buttonCap(1.7, 0xffb04a), 'std', { z: 5.6 });
    const look = rabbit();
    this.pals = [
      [-3.6, 1.2, 1.3],
      [-3.0, -2.6, 0.8],
      [3.4, 3.4, -2.4],
    ].map(([x, z, ry]) => ({ part: this.part(look, 'std', { x, z, ry, s: 1.15 }), w: new Spring(120, 5), x }));
    this.solid(disc(2.6, 2.0, 0.1, 12));
    this.solid(disc(1.7, 0.22, 0.4, 14), { z: 5.6 });
    for (const s of [-1, 1]) this.solid(bevelBox(0.6, 5, 0.6, 0.1, 0), { x: 5.6, z: s * 0.8 });
    this.top = this.solid(disc(2.3, 0.9, 0.3, 14), { y: 2.0 });
    this.w = new Spring(150, 6);
    this.capW = new Spring(260, 14);
    this.swing = 0;
    this.lift = 0.5;
    this.size2 = 0.55;
    this.cool = 0;
  }
  get ready() {
    return this.n >= NEED;
  }
  onContact(p, n) {
    if (n.y < 0.5) return;
    const l = this.toLocal(p.pos);
    if (Math.hypot(l.x, l.z) < 2.6 && l.y > 2) {
      if (p.vel.y > 1) return;
      this.w.v = -5;
      p.launch(this.ready ? 20 : 11);
      p.game.audio.sfx('bounce');
      if (this.ready) p.model.emote('happy');
      return;
    }
    if (Math.hypot(l.x, l.z - 5.6) < 2 && this.cool <= 0) this.pound(p.game);
  }
  sim(dt, game) {
    this.cool -= dt;
    const p = game.player;
    if (!this.ready && this.flat(p.pos) < 9 && p.onGround) this.tip(game, 'mochi', '노란 단추 위에서 폴짝폴짝! 떡을 찧어 보자.');
    if (this.swing > 0) {
      this.swing -= dt;
      if (this.swing <= 0) this._land(game);
    }
  }
  pound(game) {
    this.cool = 0.62;
    this.swing = 0.2;
    this.capW.v = -4;
    game.player.launch(8.5);
    game.audio.sfx('clack');
  }
  _land(game) {
    this.w.v = -7;
    game.audio.sfx('drum');
    this.kit.note(this.n);
    game.camera.shake = 0.18;
    this.kit.puff(this.toWorld(0, 2.4, 0), [0xffffff, 0xfff0e0, 0xffd9e4], 18, { speed: 5, up: 1 });
    this.pals.forEach((q) => (q.w.v = 5));
    if (this.ready) return;
    this.n++;
    if (!this.ready) return game.toast(`쿵! 떡이 부풀어! ${this.n} / ${NEED}`);
    game.toast('말랑말랑 달떡 완성! 위에서 높이 뛰어 봐!');
    this.kit.party(this.toWorld(0, 5, 0), 1.6);
    this.finish(game, { coins: 14, again: 0 });
  }
  draw(dt, t) {
    this.w.step(dt);
    this.capW.step(dt);
    const rest = 0.5 + Math.sin(t * 1.3) * 0.03;
    this.lift += ((this.swing > 0 ? -0.12 : rest) - this.lift) * Math.min(1, dt * (this.swing > 0 ? 26 : 5));
    this.arm.r.z = -this.lift;
    this.arm.sync();
    this.size2 += ((this.ready ? 1.45 : 0.55 + this.n * 0.11) - this.size2) * Math.min(1, dt * 4);
    const x = clamp(this.w.x, -0.4, 0.4);
    this.dough.s.set(this.size2 * (1 - x * 0.5), this.size2 * (1 + x), this.size2 * (1 - x * 0.5));
    this.dough.p.y = 1.7 + this.size2 * 0.35;
    this.dough.sync();
    this.cap.p.y = clamp(this.capW.x, -0.12, 0.1);
    this.cap.sync();
    this.pals.forEach((q, i) => {
      q.w.step(dt);
      const hop = Math.abs(Math.sin(t * 2.6 + i * 1.1)) * 0.16 + Math.max(0, q.w.x) * 2;
      q.part.p.y = hop;
      q.part.s.set(1.15, 1.15 + clamp(q.w.x, -0.3, 0.3), 1.15);
      q.part.sync();
    });
  }
}
