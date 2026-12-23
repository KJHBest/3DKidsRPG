// 엄마 화산 '퐁퐁이': 남쪽 벽의 커다란 얼굴. 눈을 깜빡이고, 발가락을 간지럽히면 까르르 웃으며 불꽃을 뿜는다
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { Toy, V, damp, back } from '../../../world/toys/kit.js';
import { arcLine } from '../models/base.js';
import { VOL } from '../layout.js';

const INK = 0x33204e;
const PINK = 0xff8a96;
const TILT = -0.635; // 얼굴이 붙는 벽의 기울기
const FACE = { y: 27.6, z: -64.6 }; // 얼굴 가운데(월드)

const oval = (w, h, d, color, o) => LP.paint(new THREE.SphereGeometry(1, 12, 8).scale(w, h, d), color, o);
const eyeOpen = () =>
  LP.merge([
    oval(2.5, 3.6, 0.8, INK, { jitter: 0.01 }),
    LP.place(oval(0.95, 1.2, 0.35, 0xffffff, { jitter: 0 }), { x: -0.7, y: 1.4, z: 0.62 }),
    LP.place(oval(0.5, 0.6, 0.3, 0xffc48a, { jitter: 0 }), { x: 0.8, y: -1.3, z: 0.7 }),
  ]);
const eyeHappy = () => arcLine(2.6, 0.75, 1, INK);
const cheek = () => oval(3, 2, 0.7, PINK, { jitter: 0.02 });
const mouth = () => {
  const lip = new THREE.Shape();
  lip.moveTo(-4.6, 0.6);
  lip.quadraticCurveTo(0, -0.7, 4.6, 0.6);
  lip.quadraticCurveTo(3.4, -4.6, 0, -4.8);
  lip.quadraticCurveTo(-3.4, -4.6, -4.6, 0.6);
  const hole = new THREE.ExtrudeGeometry(lip, { depth: 0.6, bevelEnabled: false, curveSegments: 7 });
  const tongue = LP.place(oval(2.5, 1.3, 0.5, 0xff7a6a, { top: 0xffb08a }), { y: -3.3, z: 0.5 });
  return LP.merge([LP.paint(hole, INK, { jitter: 0.01 }), tongue]);
};
/** 바위 발: 발가락 셋에 분홍 젤리 */
const foot = () => {
  const parts = [
    LP.paint(LP.roughen(new THREE.IcosahedronGeometry(3, 1), 0.18).scale(1.1, 0.75, 1), 0xa87aa8, { top: 0xc99ab8 }),
  ];
  for (let i = -1; i <= 1; i++) {
    const toe = LP.paint(LP.roughen(new THREE.IcosahedronGeometry(1.15, 1), 0.06), 0xb888b0, { top: 0xd8aac4 });
    parts.push(LP.place(toe, { x: i * 1.75, y: 0.1, z: 2.5 - Math.abs(i) * 0.4 }));
    parts.push(LP.place(oval(0.62, 0.62, 0.25, PINK), { x: i * 1.8, y: 0.2, z: 3.55 - Math.abs(i) * 0.4 }));
  }
  return LP.merge(parts);
};

export class MamaVolcano extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 12, aimY: 1 });
    this.far = 420;
    this.wake = 260; // 출발지에서도 인사를 볼 수 있게
    this.reacts = ['bump', 'fire', 'water', 'ice'];
    this.active = true;
    this.reach = 3.4;
    this.laugh = 0;
    this.k = 0;
    this.blinkT = 2;
    const g = (name, make) => kit.geo('mama-' + name, make);
    const f = (geo, x, y, z = 0, ry = 0) => {
      const p = this.part(geo);
      p.world = true;
      const local = V(x, y, z).applyEuler(new THREE.Euler(TILT, 0, 0));
      p.p.set(local.x, FACE.y + local.y, FACE.z + local.z);
      p.r.set(TILT, ry, 0, 'YXZ');
      return p.sync();
    };
    const open = g('eye', eyeOpen);
    const happy = g('happy', eyeHappy);
    this.eyes = [-1, 1].map((s) => f(open, s * 7.6, 3, 0.3));
    this.smile = [-1, 1].map((s) => f(happy, s * 7.6, 2.2, 0.5));
    this.smile.forEach((p) => p.show(false));
    const ch = g('cheek', cheek);
    for (const s of [-1, 1]) f(ch, s * 13, -2.6, 0.1);
    this.mouth = f(g('mouth', mouth), 0, -2.4, 0.2);
    this.feet = [-1, 1].map((s) => {
      const p = this.part(g('foot', foot), 'std', { x: s * 8.5, y: 1.1, ry: s * 0.12 });
      this.solid(new THREE.IcosahedronGeometry(3, 1).scale(1.05, 0.72, 1.25), { x: s * 8.5, y: 1.1, z: 0.5 });
      return p;
    });
    this.top = V(VOL.cx, VOL.top + 8, VOL.cz);
    this.mark = { icon: 'star', label: '엄마 화산' };
  }
  onContact(p) {
    this.tickle(p.game);
  }
  hit(el, game) {
    this.tickle(game);
  }
  tickle(game) {
    if (this.laugh > 0) return;
    this.laugh = 3.6;
    game.audio.sfx('squeak');
    [4, 6, 8, 6, 9].forEach((n, i) => game.after(0.15 + i * 0.16, () => this.kit.note(n)));
    game.after(0.7, () => this.pop(game));
    game.toast('까르르! 간지러워!');
    this._show(game, 3.6);
    this.finish(game, { coins: this.o.coins ?? 10, again: 1 });
  }
  /** 앞마당 문 쪽으로 물러나 웃는 얼굴과 분화구의 불꽃을 함께 올려다본다 */
  _show(game, time) {
    const p = game.player;
    if (game.busy || p.mounted || p.vehicle || p.state !== 'play') return;
    game.camera.cinematic({ pos: V(0, 19, -17), look: V(0, 29.5, FACE.z), time });
  }
  /** 반가워서 눈을 감고 웃으며 작은 불꽃을 쏜다(할 일과는 상관없다) */
  wave(game, sec = 3) {
    this.laugh = Math.max(this.laugh, sec);
    game.audio.sfx('squeak');
    [6, 8, 9].forEach((n, i) => game.after(0.1 + i * 0.16, () => this.kit.note(n)));
    game.after(0.3, () => this.pop(game, 0));
  }
  /** 분화구에서 불꽃과 별이 솟는다 */
  pop(game, shake = 0.35) {
    game.audio.sfx('cannon');
    game.camera.shake = Math.max(game.camera.shake, shake);
    for (const [n, speed, size] of [
      [50, 26, 1.1],
      [30, 18, 0.7],
    ]) {
      game.particles.burst({
        pos: this.top,
        colors: [0xffd45a, 0xff7a3a, 0xff9ac0, 0xfff0c0, 0x9ff0dc],
        count: n,
        speed,
        up: 0.86,
        size,
        glow: 1.7,
        gravity: -13,
        life: 3,
        radius: 4,
      });
    }
  }
  sim(dt, game) {
    this.laugh = Math.max(0, this.laugh - dt);
    // 섬에 막 도착한 아이에게 눈을 깜빡이고 '펑!' 인사한다
    if (!this.hello && game.player.state === 'play') {
      this.met = (this.met ?? 0) + dt;
      if (this.met > 2) {
        this.hello = true;
        if (game.player.pos.z > 140) {
          this.blinkT = 0;
          game.after(0.25, () => this.pop(game, 0));
          game.after(0.9, () => this.wave(game, 2.2));
        }
      }
    }
  }
  draw(dt, t) {
    const happy = this.laugh > 0;
    this.k = damp(this.k, happy ? 1 : 0, 9, dt);
    this.blinkT -= dt;
    if (this.blinkT < -0.16) this.blinkT = 2.4 + (Math.sin(t * 7.3) + 1) * 1.6;
    const shut = this.blinkT < 0 ? 0.08 : 1;
    for (const p of this.eyes) {
      p.show(this.k < 0.5);
      p.s.y = damp(p.s.y, shut, 30, dt);
      p.sync();
    }
    for (const p of this.smile) {
      p.show(this.k >= 0.5);
      p.s.setScalar(back(Math.min(1, this.k)));
      p.sync();
    }
    const giggle = happy ? Math.sin(t * 22) * 0.12 : Math.sin(t * 1.3) * 0.03;
    this.mouth.s.set(1 + giggle * 0.3, 0.8 + this.k * 0.5 + giggle, 1);
    this.mouth.sync();
    this.feet.forEach((p, i) => {
      p.r.x = happy ? Math.sin(t * 18 + i * 2) * 0.16 : 0;
      p.sync();
    });
  }
}
