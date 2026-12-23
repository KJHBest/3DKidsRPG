// 별 대장간: 거대 모루 위에서 쾅쾅 뛰면 쇳덩이 → 막대 → 별 모양으로 바뀌고, 완성되면 별이 날아오른다
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { Toy, Spring, V, damp } from '../../../world/toys/kit.js';
import { starGeo } from '../../../world/entities.js';
import { giantAnvil } from '../models/village.js';
import { C } from '../palette.js';

const HITS = 6; // 별 하나에 필요한 망치질
const INGOT = [
  () => LP.place(LP.ico(0.62, 1, 0xff8a3c, { top: 0xffd070 }), { sy: 0.8, y: 0.45 }),
  () => LP.bevelBox(1.7, 0.45, 0.9, 0.12, 0xffa04a, { top: 0xffe28a }),
  () => LP.place(starGeo(0.95, 0.4, 0xffc84a), { y: 0.3, rx: -Math.PI / 2 }),
];
const base = () =>
  LP.merge([
    LP.cyl(4.6, 5.2, 0.5, 14, C.basalt, { jitter: 0.1 }),
    LP.cyl(4.2, 4.2, 0.1, 14, 0xf0c49a).translate(0, 0.5, 0),
    LP.place(giantAnvil(), { y: -0.6, s: 1.25 }),
  ]);

export class StarForge extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 6, aimY: 2.6 });
    this.reacts = ['fire', 'bump', 'ice', 'water'];
    this.active = true;
    this.reach = 3;
    this.n = 0;
    this.rest = 0;
    this.cool = 0;
    this.body = this.part(kit.geo('starforge', base));
    this.topY = 3; // 모루 윗면 높이
    this.iron = INGOT.map((make, i) => this.part(kit.geo('ingot' + i, make), 'glow', { y: this.topY, x: -2.4 }));
    this.iron.forEach((p, i) => p.show(i === 0));
    this.star = this.part(
      kit.geo('forgestar', () => starGeo(1.1, 0.5, 0xffe066)),
      'glow',
    );
    this.star.show(false);
    this.gl = this.halo(0xffa04a, 5, 0.3, { y: this.topY + 0.6 });
    const parts = [
      new THREE.CylinderGeometry(4.6, 5.4, 0.6, 14).translate(0, 0.3, 0),
      new THREE.CylinderGeometry(2.1, 2.6, 1.4, 10).translate(0, 1.2, 0),
      new THREE.BoxGeometry(6.4, 1, 2.2).translate(-0.7, 2.5, 0),
    ];
    for (const g of parts) this.solid(g);
    this.w = new Spring(260, 10);
    this.mark = { icon: 'game', label: '별 대장간' };
  }
  onContact(p, n) {
    if (n.y > 0.6 && this.kit.pv.y < -5 && p.pos.y > this.pos.y + this.topY) {
      this.pound(p.game, 1);
      p.launch(11);
    }
  }
  hit(el, game) {
    if (el === 'fire') this.pound(game, 1);
    else this.tip(game, 'forge', '모루 위로 올라가서 쾅쾅 뛰어 봐!');
  }
  pound(game, k) {
    if (this.cool > 0) return;
    this.cool = 0.3;
    this.w.v = -5 * k;
    const at = this.toWorld(-2.2, this.topY + 0.4, 0);
    game.audio.sfx('bell', { v: 0.7 });
    game.camera.shake = Math.max(game.camera.shake, 0.25);
    this.kit.puff(at, [0xffe28a, 0xffa43a, 0xffffff], 22, { speed: 8, up: 0.5, size: 0.14, glow: 2, gravity: -14 });
    this.o.onPound?.(game);
    if (this.rest > 0) return;
    this.n++;
    this.kit.note(this.n * 2);
    const stage = Math.min(2, Math.floor((this.n / HITS) * 3));
    this.iron.forEach((p, i) => p.show(i === stage));
    if (this.n < HITS) return game.toast(`땅! 땅! ${this.n} / ${HITS}`);
    this.done(game);
  }
  done(game) {
    this.n = 0;
    this.rest = 7;
    this.iron.forEach((p) => p.show(false));
    this.star.show(true);
    game.audio.sfx('win');
    this.kit.party(this.toWorld(-2.2, this.topY + 1, 0), 2);
    game.toast('별 쇠 완성! 반짝!');
    this.finish(game, { coins: this.o.coins ?? 12, again: 4 });
  }
  sim(dt) {
    this.cool -= dt;
    if (this.rest > 0 && (this.rest -= dt) <= 0) {
      this.star.show(false);
      this.iron[0].show(true);
    }
  }
  draw(dt, t) {
    this.w.step(dt);
    const x = Math.max(-0.2, Math.min(0.2, this.w.x));
    for (const p of this.iron) {
      p.s.set(1 - x, 1 + x * 2, 1 - x);
      p.sync();
    }
    this.gl.a = damp(this.gl.a, this.rest > 0 ? 0.5 : 0.3 + Math.sin(t * 5) * 0.05, 5, dt);
    if (this.rest <= 0) return;
    const k = 1 - this.rest / 7;
    this.star.p.copy(V(-2.4 * (1 - k), this.topY + 1 + k * 5, 0));
    this.star.r.y = t * 3;
    this.star.s.setScalar(Math.min(1, k * 8) * Math.min(1, this.rest * 2));
    this.star.sync();
  }
}
