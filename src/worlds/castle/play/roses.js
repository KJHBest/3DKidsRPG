// 잠자는 장미 봉오리: 톡 건드리면 활짝 피고, 핀 꽃을 밟으면 높이 통! 다섯을 다 깨우면 별 정자의 울타리가 내려간다
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { mesh } from '../../../world/entities.js';
import { Toy, Spring, clamp, disc } from '../../../world/toys/kit.js';
import * as P from '../parts.js';

const COLORS = [
  [0xf0568a, 0xffb0cc],
  [0xff8f5a, 0xffd8a0],
  [0xb07cf0, 0xe4ccff],
  [0x5fa8f0, 0xc8ecff],
  [0xffd04a, 0xfff2b8],
];
const petal = (r, c, l) =>
  LP.paint(new THREE.IcosahedronGeometry(r, 1).scale(1, 0.24, 0.72), c, { top: l, topMix: 0.8 });

function bed() {
  const leaf = (a) =>
    LP.place(
      LP.paint(new THREE.IcosahedronGeometry(1, 0).scale(1.3, 0.1, 0.55).translate(1.3, 0, 0), 0x2f8a68, {
        top: 0x74cf96,
      }),
      {
        ry: a,
        rz: 0.16,
        y: 0.1,
      },
    );
  return LP.merge([0, 1.25, 2.5, 3.75, 5].map(leaf).concat(LP.cyl(0.7, 0.9, 0.3, 9, 0x3f9a70)));
}
/** 잠든 봉오리(감은 눈) */
function bud([c, l]) {
  const parts = [];
  for (let i = 0; i < 6; i++) {
    const p = petal(1.05, c, l).rotateZ(1.32).translate(0.52, 1.25, 0);
    parts.push(LP.place(p, { ry: (i / 6) * 6.283 }));
  }
  parts.push(LP.ico(0.62, 1, l).translate(0, 1.9, 0));
  for (const s of [-1, 1]) parts.push(LP.box(0.26, 0.06, 0.08, 0x5a2a4a).translate(s * 0.28, 1.35, 1.02));
  return LP.merge(parts);
}
function bloom([c, l]) {
  const parts = [LP.ico(0.62, 1, 0xffe08a, { top: 0xfff6d0 }).scale(1, 0.6, 1).translate(0, 0.86, 0)];
  for (const [n, d, y, tilt, r] of [
    [7, 1.5, 0.62, 0.22, 1],
    [6, 0.98, 0.86, 0.55, 0.8],
  ]) {
    for (let i = 0; i < n; i++) {
      const p = petal(r, c, l).rotateZ(tilt).translate(d, y, 0);
      parts.push(LP.place(p, { ry: (i / n) * 6.283 + tilt }));
    }
  }
  for (const s of [-1, 1]) parts.push(LP.ico(0.09, 0, 0x5a2a4a).translate(s * 0.2, 1.02, 0.5));
  return LP.merge(parts);
}

export class Rosebud extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 3, aimY: 1.2 });
    this.mark = { icon: 'flower', label: '잠자는 장미' };
    this.i = o.i ?? 0;
    this.key = 'rose' + this.i;
    const c = COLORS[this.i % COLORS.length];
    this.c = c;
    this.part(kit.geo('rose-bed', bed));
    this.closed = this.part(kit.geo('rose-bud-' + this.i, () => bud(c)));
    this.opened = this.part(kit.geo('rose-open-' + this.i, () => bloom(c)));
    this.opened.show(false);
    this.solid(disc(1.35, 1, 0.4));
    this.gl = this.halo(c[1], 5, 0.18, { y: 1.3 });
    this.reacts = ['bump', 'fire', 'water', 'ice'];
    this.active = true;
    this.reach = 2;
    this.awake = false;
    this.w = new Spring(130, 7);
    this.k = 0;
  }
  hit(el, game) {
    if (this.awake) this.w.v -= 3;
    else this.rouse(game);
  }
  onContact(p, n) {
    if (!this.awake) return this.rouse(p.game);
    if (n.y < 0.4 || p.mounted) return;
    p.launch(19);
    this.w.v = -7;
    p.game.audio.sfx('bounce');
    this.kit.puff(this.aim, this.c, 14, { speed: 6, up: 0.8 });
  }
  rouse(game) {
    this.awake = true;
    this.opened.show(true);
    this.closed.show(false);
    this.w.v = 6;
    this.mark = null;
    this.level.remember(this.key);
    const g = this.kit.group(this.o.group);
    g.n = (g.n ?? 0) + 1;
    game.audio.sfx('grow');
    this.kit.note(g.n * 2);
    this.kit.puff(this.aim, [...this.c, 0xffffff], 40, { speed: 7, up: 0.7, size: 0.24, gravity: -5, life: 1.4 });
    this.finish(game, { coins: 3 });
    const need = this.o.of ?? 5;
    game.toast(g.n >= need ? '장미가 모두 깨어났어! 가운데 정자가 열렸다!' : `아함~ 잘 잤다! 장미 ${g.n}/${need}`);
    if (g.n === need && this.o.opens) this.level.signal(this.o.opens, game);
  }
  /** 전에 깨운 장미는 핀 채로 시작한다 */
  resume() {
    this.awake = true;
    this.first = false;
    this.mark = null;
    this.opened.show(true);
    this.closed.show(false);
    const g = this.kit.group(this.o.group);
    g.n = (g.n ?? 0) + 1;
  }
  draw(dt, t) {
    this.w.step(dt);
    const x = clamp(this.w.x, -0.4, 0.4);
    const p = this.awake ? this.opened : this.closed;
    const breathe = this.awake ? 0 : Math.sin(t * 1.7 + this.i) * 0.035;
    this.k = this.awake ? Math.min(1, this.k + dt * 3) : 1;
    p.s.set(this.k * (1 - x * 0.5), 1 + x + breathe, this.k * (1 - x * 0.5));
    p.sync();
    this.gl.a = this.awake ? 0.34 : 0.16 + Math.sin(t * 2 + this.i) * 0.06;
  }
}

/** 별 정자를 감싼 둥근 울타리. 신호를 받으면 땅속으로 스르르 내려간다 */
export class RoseCage extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 8, aimY: 2 });
    this.r = o.r ?? 5.4;
    this.g = new THREE.Group();
    this.g.position.copy(this.pos);
    const n = 9;
    const w = (6.283 * this.r) / n;
    const parts = [];
    const cols = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283;
      const at = { x: Math.cos(a) * this.r, z: Math.sin(a) * this.r, ry: Math.PI / 2 - a };
      parts.push(LP.place(P.hedge(w + 0.5, 4.6, 1.3, i + 2), at));
      for (const [u, y] of [
        [-1, 3.4],
        [0.9, 2.2],
        [0, 4.5],
      ]) {
        const bloomAt = LP.place(
          P.roseBloom(0.42, i % 2 ? P.C.rose : P.C.roseWh, P.C.roseLt, true).translate(u, y, 0.8),
          at,
        );
        parts.push(bloomAt);
      }
      cols.push(LP.place(new THREE.BoxGeometry(w + 0.4, 16, 1.2).translate(0, 7, 0), at));
    }
    this.g.add(mesh(LP.merge(parts)));
    this.level.scene.add(this.g);
    const flat = cols.map((c) => LP.paint(c, 0xffffff));
    this.col = this.level.physics.addDynamic(LP.merge(flat), this.g, { entity: this });
    this.t = 0;
    this.always = true;
  }
  onContact(p) {
    if (!this.t) this.kit.tip(p.game, 'cage', '장미 울타리로 막혀 있어. 미로에서 잠자는 장미 다섯을 깨우자!');
  }
  signal(game) {
    if (this.t) return;
    this.t = 0.001;
    this.col.enabled = false;
    game.audio.sfx('solve');
    game.showSpot?.(this.aim, Math.PI);
  }
  /** 전에 연 울타리: 처음부터 내려가 있다 */
  resume() {
    this.t = 1;
    this.col.enabled = false;
    this.g.visible = false;
  }
  draw(dt) {
    if (!this.t || this.t >= 1) return;
    this.t = Math.min(1, this.t + dt * 0.45);
    this.g.position.y = this.pos.y - this.t * this.t * 6.4;
    this.g.visible = this.t < 1;
  }
}
