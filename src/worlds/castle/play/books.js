// 마법 책장: 책 받침대를 콩 건드리면 커다란 책이 하나씩 튀어나와 계단이 된다. 조금 뒤 다시 쏙 들어간다
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { Toy, V, damp } from '../../../world/toys/kit.js';
import { C } from '../model/masonry.js';

const COVERS = [0xe0567a, 0xf2a63c, 0x4fb488, 0x4a90e2, 0x9a6ae0, 0xe07ab8, 0x54b8c8];
const STAY = 32;
export const SHELF = { w: 13, h: 9.2, d: 2.4 };

/** 커다란 책장. 뒤로 물러나 있는 책들이 색색으로 꽂혀 있다 */
function shelf() {
  const { w, h, d } = SHELF;
  const wood = 0x7a4f7e;
  const parts = [LP.bevelBox(w, h - 0.4, 0.4, 0.05, 0x553a68).translate(0, 0, -d / 2 + 0.2)];
  for (const s of [-1, 1]) parts.push(LP.bevelBox(0.6, h, d, 0.08, wood).translate(s * (w / 2 - 0.3), 0, 0));
  const R = LP.rng(9);
  for (let j = 0; j < 4; j++) {
    const y = j * 2.2;
    parts.push(LP.bevelBox(w - 0.6, 0.3, d, 0.05, wood).translate(0, y, 0));
    let x = -w / 2 + 0.8;
    while (x < w / 2 - 1) {
      const bw = R.range(0.32, 0.62);
      const bh = R.range(1.2, 1.75);
      if (R() > 0.1) {
        const book = LP.bevelBox(bw * 0.92, bh, 1.3, 0.04, R.pick(COVERS), { jitter: 0.08, seed: parts.length });
        parts.push(LP.place(book, { x: x + bw / 2, y: y + 0.3, z: -0.2, rz: R() < 0.12 ? 0.12 : 0 }));
        parts.push(LP.box(bw * 0.94, 0.1, 1.32, C.gold).translate(x + bw / 2, y + 0.3 + bh * 0.7, -0.2));
      }
      x += bw;
    }
  }
  parts.push(LP.bevelBox(w + 0.6, 0.4, d + 0.4, 0.1, C.gold).translate(0, h - 0.4, 0));
  for (const s of [-1, 1]) parts.push(LP.ico(0.5, 1, C.goldLt).translate(s * (w / 2 - 0.1), h + 0.4, 0));
  return LP.merge(parts);
}
/** 계단이 되는 책: 눕힌 책, 윗면 y=0 */
function step(color) {
  return LP.merge([
    LP.bevelBox(2.7, 0.14, 2.5, 0.05, color).translate(0, -0.14, 0),
    LP.box(2.5, 0.4, 2.3, 0xfff4dc, { jitter: 0.03 }).translate(0, -0.53, 0),
    LP.bevelBox(2.7, 0.14, 2.5, 0.05, color).translate(0, -0.66, 0),
    LP.bevelBox(2.7, 0.62, 0.16, 0.05, color).translate(0, -0.64, -1.2),
    LP.cyl(0.5, 0.5, 0.05, 5, C.gold).translate(0, 0, 0),
  ]);
}
function lectern() {
  const page = (s) =>
    LP.place(LP.bevelBox(1.1, 0.12, 1.4, 0.04, 0xfff6de), { x: s * 0.56, y: 1.62, z: 0.1, rz: -s * 0.14, rx: 0.4 });
  return LP.merge([
    LP.cyl(0.7, 0.95, 0.35, 8, C.gold),
    LP.cyl(0.24, 0.36, 1.2, 7, 0x7a4f7e).translate(0, 0.35, 0),
    LP.place(LP.bevelBox(2.4, 0.16, 1.7, 0.06, 0xc8487e), { y: 1.46, z: 0.08, rx: 0.4 }),
    page(-1),
    page(1),
  ]);
}

export class BookStairs extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 10, aimY: 1.8 });
    const { w, h, d } = SHELF;
    this.mark = { icon: 'sparkle', label: '마법 책장' };
    this.aim.copy(this.toWorld(0, 1.8, 7));
    this.part(kit.geo('book-shelf', shelf));
    this.solid(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0));
    this.part(kit.geo('book-lectern', lectern), 'std', { z: 7 });
    this.solid(new THREE.CylinderGeometry(0.7, 0.9, 1.7, 8).translate(0, 0.85, 0), { z: 7 });
    this.gl = this.halo(0xc8a0ff, 4.4, 0.4, { y: 2.2, z: 7 });
    this.reacts = ['bump', 'fire', 'water', 'ice'];
    this.active = true;
    this.reach = 2;
    this.wake = 60;
    // 왼쪽 아래에서 오른쪽 위로 다섯 권, 꼭대기 앞에 한 권
    this.steps = [0, 1, 2, 3, 4, 5].map((i) => {
      const at = { x: -5 + i * 2.05, y: 1.45 + i * 1.42, z: d / 2 + 1.1 };
      const part = this.part(
        kit.geo('book-step-' + (i % 7), () => step(COVERS[i % 7])),
        'std',
        at,
      );
      const col = this.solid(new THREE.BoxGeometry(2.7, 0.66, 2.5).translate(0, -0.33, 0), at, { moves: true });
      return { part, col, at, k: 0, i };
    });
    this.left = 0;
    this.up = false;
    this.set(1);
  }
  get out() {
    return this.left > 0;
  }
  hit(el, game) {
    if (this.out) return;
    this.left = STAY;
    this.beat = -1;
    game.audio.sfx('grow');
    game.toast('책이 계단이 됐어! 꼭대기까지 올라가 보자!');
    this.kit.puff(this.aim, [0xc8a0ff, 0xffe066, 0xffffff], 40, { speed: 6, up: 0.8 });
  }
  onContact(p) {
    if (p.pos.distanceTo(this.aim) < 2.6 && this.kit.speed > 2) this.hit('bump', p.game);
  }
  set(dt) {
    const age = STAY - this.left;
    for (const s of this.steps) {
      const want = this.out && age > s.i * 0.28 ? 1 : 0;
      const was = s.k;
      s.k = damp(s.k, want, 8, dt);
      if (was < 0.5 && s.k >= 0.5) this.kit.note(s.i * 2);
      const last = this.left < 5 && this.out ? Math.sin(this.left * 22) * 0.05 : 0;
      s.part.p.set(s.at.x + last, s.at.y, s.at.z - (1 - s.k) * 2.6);
      s.part.s.setScalar(0.35 + 0.65 * s.k);
      s.part.sync();
      s.col.body.position.copy(this.toWorld(s.part.p.x, s.part.p.y, s.part.p.z));
      s.col.enabled = s.k > 0.7;
    }
  }
  sim(dt, game) {
    if (this.left > 0) {
      this.left -= dt;
      if (this.left < 5 && Math.floor(this.left) !== this.beat) {
        this.beat = Math.floor(this.left);
        game.audio.sfx('tick');
      }
    }
    this.set(dt);
    const p = game.player;
    const l = this.toLocal(p.pos);
    const top = p.onGround && l.y > SHELF.h - 0.2 && Math.abs(l.x) < SHELF.w / 2 + 0.5 && Math.abs(l.z) < 1.8;
    if (top && !this.up) {
      if (this.first) {
        this.kit.party(p.pos, 2);
        game.audio.sfx('win');
        game.toast('책장 꼭대기 정복! 똑똑한 슬라임이야!');
      }
      this.finish(game, { coins: 12, again: 1, pos: V().copy(p.pos) });
    }
    this.up = top;
    if (p.pos.distanceTo(this.aim) < 5 && !this.out) this.kit.tip(game, 'books', '마법 책이야! 콩 건드려 볼까?');
  }
  draw(dt, t) {
    this.gl.a = this.out ? 0.12 : 0.34 + Math.sin(t * 2.4) * 0.12;
  }
}
