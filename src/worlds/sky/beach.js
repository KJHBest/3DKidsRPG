// 고래 바다 남쪽 모래밭: 들어가 와르르 무너뜨리는 큰 모래성, × 자리 보물 파기, 조개 배 미끄럼, 조개 북
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { Toy, V, Spring, clamp, disc } from '../../world/toys/kit.js';
import { Steps } from '../castle/play/steps.js';
import { flatDisc, flatLine } from '../castle/model/inlay.js';
import { flatStar, starGeo } from './shapes.js';

const { merge, place, cyl, cone, ico, box, bevelBox } = LP;
const SAND = 0xf6cf86;
const SAND2 = 0xffe3a8;
const DARK = 0xd99a5e;

/** 모래 탑: 양동이로 찍은 모양 + 깃발 */
const tower = (r, h, flag) =>
  merge([
    cyl(r * 0.86, r, h, 10, SAND, { top: SAND2, jitter: 0.05 }),
    cyl(r * 1.02, r * 0.9, 0.4, 10, SAND2).translate(0, h, 0),
    ...[0, 1, 2, 3, 4, 5].map((i) => box(0.42, 0.5, 0.42, SAND2).translate(Math.cos(i * 1.047) * r * 0.8, h + 0.4, Math.sin(i * 1.047) * r * 0.8)),
    place(box(0.34, 0.8, 0.1, DARK), { y: h * 0.55, z: r * 0.93 }),
    ...(flag ? [cyl(0.05, 0.05, 1.7, 5, 0xfff6ea).translate(0, h + 0.3, 0), place(cone(0.42, 1.1, 3, flag), { x: 0.55, y: h + 1.6, rz: -Math.PI / 2, sz: 0.2 })] : []),
  ]);
const wall = (w, h) =>
  merge([
    bevelBox(w, h, 0.9, 0.1, SAND, { top: SAND2, jitter: 0.05 }),
    ...Array.from({ length: Math.round(w / 1.1) }, (_, i, l = Math.round(w / 1.1)) => box(0.5, 0.45, 0.9, SAND2).translate((i - (l - 1) / 2) * 1.1, h, 0)),
  ]);

/** 들어갈 수 있는 모래성. 가운데 별을 밟으면 와르르 무너지며 붕 뜨고, 잠시 뒤 쑥쑥 다시 자란다 */
class SandCastle extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 8, aimY: 2 });
    const S = 4.6;
    this.list = [];
    const add = (geo, x, z, ry, col) => {
      const part = this.part(geo, 'std', { x, z, ry });
      this.list.push({ part, wall: this.solid(col, { x, z, ry }), k: 1, w: new Spring(150, 9), d: Math.hypot(x, z) });
    };
    const post = (r, h) => new THREE.CylinderGeometry(r * 0.9, r, h, 10).translate(0, h / 2, 0);
    const slab = (w, h) => new THREE.BoxGeometry(w, h, 0.9).translate(0, h / 2, 0);
    const flags = [0xff7f8a, 0x6fc4ff, 0xffd45a, 0xb08cf0];
    [
      [-S, -S, 4.6],
      [S, -S, 4.6],
      [-S, S, 3.6],
      [S, S, 3.6],
    ].forEach(([x, z, h], i) => add(tower(1.35, h, flags[i]), x, z, 0, post(1.35, h)));
    add(wall(6.9, 2.5), 0, -S, 0, slab(6.9, 2.5));
    add(wall(6.9, 2.1), -S, 0, Math.PI / 2, slab(6.9, 2.1));
    add(wall(6.9, 2.1), S, 0, Math.PI / 2, slab(6.9, 2.1));
    for (const s of [-1, 1]) add(wall(1.7, 2.1), s * 2.6, S, 0, slab(1.7, 2.1));
    add(merge([tower(1.7, 3.4), tower(1.1, 2.6, 0xff9f45).translate(0, 3.6, 0)]), 0, -S - 1.1, 0, post(1.7, 6));
    // 문 위의 모래 아치
    this.arch = this.part(LP.torus(1.95, 0.42, 6, 14, SAND2).translate(0, 1.7, 0), 'std', { z: S });
    this.part(merge([cyl(6.9, 7.6, 0.16, 22, 0xe8b06c), cyl(1.6, 1.75, 0.26, 14, 0xff9f8a)]));
    this.star = this.part(place(flatStar(1.1, 0xffe27a, 0.2).rotateX(-Math.PI / 2), {}), 'glow', { y: 0.34 });
    this.solid(disc(6.9, 0.16, 0.4, 20));
    this.solid(disc(1.6, 0.26, 0.3, 14));
    this.down = 0;
    this.armed = true;
  }
  sim(dt, game) {
    const p = game.player;
    if (this.down <= 0 && this.flat(p.pos) > 2) this.armed = true; // 별에서 내려왔다 와야 다시 무너진다
    if (this.down > 0) {
      this.down -= dt;
      // 다시 자랄 때 벽 속에 끼지 않게, 벽 자리에 서 있으면 기다린다
      if (this.down <= 0) {
        const l = this.toLocal(p.pos);
        if (Math.max(Math.abs(l.x), Math.abs(l.z)) > 3.6 && this.flat(p.pos) < 9 && l.y < 6) this.down = 0.3;
        else this._rise(game);
      }
      return;
    }
    if (p.state !== 'play' || p.mounted || p.vehicle || !p.onGround || !this.armed || this.flat(p.pos) > 1.35 || !this.level_(p, -0.3, 1.2)) {
      if (this.flat(p.pos) < 11) this.tip(game, 'sandcastle', '모래성 안에 반짝이는 별이 있어! 밟아 볼까?');
      return;
    }
    this._fall(game);
  }
  _fall(game) {
    this.down = 5.5;
    this.armed = false;
    game.player.launch(17);
    game.audio.sfx('crate');
    game.audio.sfx('splash_big');
    game.camera.shake = Math.max(game.camera.shake, 0.5);
    for (const q of this.list) {
      q.wall.enabled = false;
      game.after(q.d * 0.05, () => {
        q.off = true;
        this.kit.puff(this.toWorld(q.part.p.x, 1.2, q.part.p.z), [SAND, SAND2, 0xffffff], 14, { speed: 6, up: 1, size: 0.42, gravity: 12 });
        this.kit.sfx('drum', { n: q.part.p.x > 0 ? 1 : 0 });
      });
    }
    game.toast('와르르! 모래성이 무너졌어!');
    this.finish(game, { coins: 10, again: 3, pos: V(this.pos.x, this.pos.y + 1.5, this.pos.z) });
  }
  _rise(game) {
    this.list.forEach((q, i) =>
      game.after(i * 0.12, () => {
        q.off = false;
        q.w.v = 4;
        this.kit.note(i);
        this.kit.puff(this.toWorld(q.part.p.x, 0.4, q.part.p.z), [SAND, SAND2], 10, { speed: 3, up: 1.2, size: 0.34 });
      }),
    );
    game.after(1.5, () => this.list.forEach((q) => (q.wall.enabled = true)));
  }
  draw(dt, t) {
    let low = 1;
    for (const q of this.list) {
      q.w.step(dt);
      const to = q.off ? 0.13 : 1;
      if (q.k === to && Math.abs(q.w.x) < 0.002) {
        low = Math.min(low, q.k);
        continue;
      }
      q.k += (to - q.k) * Math.min(1, dt * (q.off ? 9 : 5));
      if (Math.abs(q.k - to) < 0.003) q.k = to;
      low = Math.min(low, q.k);
      const wide = 1 + (1 - q.k) * 0.42;
      q.part.s.set(wide, Math.max(0.08, q.k + clamp(q.w.x, -0.2, 0.3)), wide);
      q.part.sync();
    }
    this.arch.s.set(1, Math.max(0.05, low), 1);
    this.arch.sync();
    this.star.r.y = t * 0.8;
    this.star.p.y = 0.36 + Math.sin(t * 3) * 0.05;
    this.star.sync();
  }
}

/** × 표시된 모래. 폴짝 세 번이면 보물이 퐁 */
const PRIZES = [
  ['반짝반짝 금화가 나왔어!', () => merge([cyl(0.7, 0.7, 0.2, 14, 0xffc83c).rotateX(Math.PI / 2), place(flatStar(0.45, 0xfff0b0, 0.3), {})])],
  ['와, 커다란 조개야!', () => merge([...[0, 1, 2, 3, 4].map((i) => place(cone(0.32, 1.3, 5, i % 2 ? 0xffd9c8 : 0xff9f94), { x: Math.sin((i - 2) * 0.4) * 0.6, y: Math.cos((i - 2) * 0.4) * 0.4 - 0.4, rz: Math.PI - (i - 2) * 0.4 }))])],
  ['별 모양 보석이다!', () => starGeo(0.8, 0.4, 0x6fd8ff)],
  ['옛날 해적의 왕관이야!', () => merge([cyl(0.7, 0.62, 0.5, 10, 0xffc83c), ...[0, 1, 2, 3, 4].flatMap((i) => [cone(0.2, 0.6, 4, 0xffd45a).translate(Math.cos(i * 1.257) * 0.56, 0.5, Math.sin(i * 1.257) * 0.56), ico(0.12, 0, 0xff6f8c).translate(Math.cos(i * 1.257) * 0.66, 0.25, Math.sin(i * 1.257) * 0.66)])])],
];
class DigSpot extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 2 });
    this.part(kit.geo('dig-mound', () => merge([cyl(1.5, 1.95, 0.22, 14, 0xe8b06c, { top: 0xffdca0 }), flatDisc(1.25, 0xc98a5a, 16).translate(0, 0.2, 0)])));
    this.mark = this.part(
      kit.geo('dig-x', () => merge([flatLine([-0.75, -0.75], [0.75, 0.75], 0.36, 0xff5f6c), flatLine([0.75, -0.75], [-0.75, 0.75], 0.36, 0xff5f6c)])),
      'std',
      { y: 0.25 },
    );
    this.solid(disc(1.7, 0.22, 0.4, 12));
    this.part(
      kit.geo('dig-spade', () => merge([cyl(0.06, 0.06, 1.4, 5, 0xb98350).translate(0, 0.5, 0), box(0.5, 0.12, 0.12, 0xff9f45).translate(0, 1.9, 0), place(bevelBox(0.55, 0.7, 0.1, 0.05, 0x6fc4ff), { y: -0.05 })])),
      'std',
      { x: 1.75, z: -0.9, rz: -0.25 },
    );
    this.prize = this.part(PRIZES[o.i][1](), 'std');
    this.prize.show(false);
    this.n = 0;
    this.k = -1;
    this.rest = 0;
    this.air = 0;
  }
  sim(dt) {
    if (this.rest > 0 && (this.rest -= dt) <= 0) {
      this.n = 0;
      this.mark.show(true);
      this.mark.s.setScalar(1);
      this.mark.sync();
    }
    this.air = this.kit.game.player.onGround ? 0 : this.air + dt;
  }
  onContact(p, n) {
    if (n.y < 0.5 || this.flat(p.pos) > 1.8) return;
    const game = p.game;
    if (this.rest > 0) return;
    this.tip(game, 'dig', '× 표시다! 폴짝폴짝 세 번 뛰어서 파 보자!');
    if (this.air < 0.2) return;
    this.air = 0;
    this.n++;
    game.audio.sfx('stomp');
    this.kit.note(this.n * 2);
    this.kit.puff(V(this.pos.x, this.pos.y + 0.4, this.pos.z), [SAND, SAND2, DARK], 16 + this.n * 8, { speed: 6, up: 1.4, size: 0.34, gravity: 14 });
    this.mark.s.setScalar(1 - this.n * 0.22);
    this.mark.sync();
    if (this.n < 3) return;
    this.rest = 25;
    this.k = 0;
    this.mark.show(false);
    this.prize.show(true);
    p.launch(9);
    game.audio.sfx('win');
    game.toast(PRIZES[this.o.i][0]);
    this.kit.party(this.aim, 1);
    this.finish(game, { coins: 5, again: 2 });
  }
  draw(dt, t) {
    if (this.k < 0) return;
    this.k += dt;
    const up = Math.min(1, this.k * 2.2);
    this.prize.p.y = 0.3 + up * 2.4 + Math.sin(t * 3) * 0.1;
    this.prize.r.y = this.k * 2.6;
    this.prize.s.setScalar(this.k > 5 ? Math.max(0.01, 1 - (this.k - 5) * 2) : up * 1.3);
    this.prize.sync();
    if (this.k < 5.5) return;
    this.k = -1;
    this.prize.show(false);
  }
}

/** 부채꼴 조개. 윗면 +Y, 뾰족한 쪽 -Z */
function scallop(r, c1, c2, h = 0.4) {
  const n = 9;
  const parts = [];
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n - 0.5) * 2.5;
    parts.push(place(LP.paint(new THREE.CylinderGeometry(r * 0.155, r * 0.05, r * 1.6, 6).rotateX(Math.PI / 2).translate(0, 0, r * 0.62), i % 2 ? c1 : c2, { top: 0xffffff, topMix: 0.12 }), { y: h * 0.5, z: -r * 0.6, ry: a, sy: 1.1 }));
  }
  parts.push(place(bevelBox(r * 0.7, h * 0.8, r * 0.35, 0.06, c1), { z: -r * 0.66 }));
  return merge(parts);
}

/** 조개 배: 계단으로 올라가 뱃머리 미끄럼을 타고 내려온다 */
function shellBoat(b, x, z, ry) {
  const y = b.heightAt(x, z);
  const [c1, c2] = [0xff9fb0, 0xffd9c8];
  const hull = [];
  const n = 11;
  for (let i = 0; i < n; i++) {
    const a = (i / (n - 1) - 0.5) * 2.7 + Math.PI;
    // 부챗살 조개껍데기로 두른 뱃전
    hull.push(place(LP.paint(new THREE.CylinderGeometry(0.95, 0.5, 3.2, 7).translate(0, 1.6, 0), i % 2 ? c1 : c2, { top: 0xffffff, topMix: 0.4 }), { x: Math.sin(a) * 3.3, z: Math.cos(a) * 3.5, ry: a, rx: 0.32 }));
  }
  const parts = [
    ...hull,
    cyl(3.3, 2.6, 0.5, 14, 0xfff0d8).translate(0, 2, 0),
    cyl(2.6, 2.9, 2, 12, 0xffc0a8),
    cyl(0.14, 0.18, 6, 7, 0xb98350).translate(0, 2.5, -0.6),
    place(LP.extrude([[0, 0], [2.6, 0.6], [0.2, 3.6]], 0.22, 0xffd45a), { x: 0.1, y: 4, z: -0.6 }),
    place(LP.extrude([[0, 0], [-1.7, 0.6], [-0.2, 2.8]], 0.22, 0xff7f8a), { x: -0.1, y: 4, z: -0.6 }),
    place(starGeo(0.45, 0.2, 0xffe27a), { y: 8.8, z: -0.6 }),
  ];
  // 옆 계단
  const steps = [];
  for (let i = 0; i < 4; i++) {
    const h = 0.62 * (i + 1);
    const at = { x: 6.2 - i * 0.95 };
    parts.push(place(bevelBox(1.05, h, 2.2, 0.06, i % 2 ? 0xfff0d8 : 0xffd98a), at));
    steps.push(place(new THREE.BoxGeometry(1.05, h, 2.2).translate(0, h / 2, 0), at));
  }
  // 미끄럼: 앞쪽(+Z)으로 물결처럼 흘러내린다
  const [L, H] = [6.4, 2.5];
  const len = Math.hypot(L, H);
  const slope = { y: H, z: 2.9, rx: Math.atan2(H, L) };
  const chute = (c, w, h, yy) => place(box(w, h, len, c).translate(0, yy, len / 2), slope);
  parts.push(chute(0x6fd0ff, 2.2, 0.2, -0.2), chute(0xbdeeff, 1.2, 0.05, 0));
  for (const s of [-1, 1]) parts.push(place(box(0.28, 0.6, len, 0xffffff).translate(s * 1.2, -0.2, len / 2), slope));
  b.add(place(merge(parts), { x, y, z, ry }), { far: true, collide: false });
  const solid = [
    new THREE.CylinderGeometry(3.3, 2.9, 2.5, 14).translate(0, 1.25, 0),
    ...steps,
    chute(0, 2.2, 0.2, -0.2),
    ...[-1, 1].map((s) => place(new THREE.BoxGeometry(0.28, 0.7, len).translate(s * 1.2, 0.1, len / 2), slope)),
  ];
  solid.forEach((g) => b.level.physics.addStatic(place(g, { x, y, z, ry })));
  return { x, y, z, ry, slope: H / L, len: L };
}

/** 배 미끄럼: 올라서면 쭉 미끄러지며 물보라가 튄다 */
class BoatSlide extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 9 });
    this.t = 0;
  }
  sim(dt, game) {
    const p = game.player;
    const l = this.toLocal(p.pos).clone();
    const on = p.state === 'play' && !p.mounted && Math.abs(l.x) < 1.1 && l.z > 3 && l.z < 9.2 && l.y < 3.8 && p.onGround;
    if (!on) {
      if (this.t > 0.35 && l.z >= 8.6) {
        game.audio.sfx('splash');
        this.kit.puff(p.pos, [0x9fe6ff, 0xffffff, SAND2], 30, { speed: 6, up: 1.2, size: 0.3 });
        this.finish(game, { coins: 4, again: 1, pos: p.pos.clone() });
      }
      this.t = 0;
      return;
    }
    if (!this.t) game.audio.sfx('whoosh');
    this.t += dt;
    const v = Math.min(13, 6 + this.t * 11);
    const [s, c] = [Math.sin(this.ry), Math.cos(this.ry)];
    const now = p.vel.x * s + p.vel.z * c;
    if (now < v) {
      p.vel.x += (v - now) * s * Math.min(1, dt * 10);
      p.vel.z += (v - now) * c * Math.min(1, dt * 10);
    }
    if ((this.drip = (this.drip ?? 0) - dt) < 0) {
      this.drip = 0.06;
      this.kit.puff(p.pos, [0x9fe6ff, 0xffffff], 3, { speed: 2.5, up: 1, size: 0.24 });
    }
  }
}

export function buildBeach(b) {
  b.toy.kit.boot();
  const kit = b.toy.kit;
  kit.add(new SandCastle(kit, kit.at({ x: 134, z: -92, ry: 0.1 })));
  [
    [143.5, -83],
    [120.5, -86.5],
    [155.5, -80.5],
    [104.5, -91.5],
  ].forEach(([x, z], i) => kit.add(new DigSpot(kit, kit.at({ x, z, i, ry: i }))));
  const boat = shellBoat(b, 160, -66, -1.9);
  kit.add(new BoatSlide(kit, boat));
  // 조개 북 다섯: 폴짝 밟으면 둥둥
  const cols = [
    [0xff7a78, 0xffb8a4],
    [0xffab2e, 0xffd878],
    [0x46cc98, 0x9cecc8],
    [0x46a8f4, 0xa0d6ff],
    [0xa874ec, 0xd6b8ff],
  ];
  const c = [110.5, -84];
  const spots = cols.map(([c1, c2], i) => {
    const a = Math.PI * (0.06 + i * 0.22);
    const [x, z] = [c[0] + Math.cos(a) * 6.4, c[1] - 6.6 + Math.sin(a) * 6.4];
    return { x, z, ry: Math.atan2(c[0] - x, c[1] - 6.6 - z) + Math.PI, geo: scallop(1.75, c1, c2), c: 0xffffff };
  });
  kit.add(
    new Steps(kit, kit.at({
      x: c[0],
      z: c[1] - 4,
      spots,
      r: 1.3,
      sink: 0.14,
      hold: 4,
      tune: (i) => i * 2,
      touch: (game, s) => {
        game.audio.sfx('drum', { n: s.i });
        if (game.player.vel.y <= 0.5) game.player.launch(8.5);
        kit.puff(V(s.x, s.y + 0.6, s.z), [cols[s.i][0], 0xffffff], 14, { speed: 5, up: 1.1, glow: 1.4 });
      },
      tip: '조개 북이야! 다섯 개를 모두 둥둥 울려 보자!',
      tipKey: 'shelldrum',
      all: { msg: '둥둥 딱! 멋진 바다 연주야!', coins: 6 },
    })),
  );
}
