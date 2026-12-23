// 도개교와 쇠창살: 같은 id의 화로 신호가 needs번 오면 다리가 내려오고 창살이 올라간다
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { mesh } from '../../world/entities.js';
import * as P from './parts.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const { C } = P;

function plank(w, len) {
  const n = 14;
  const parts = [];
  for (let i = 0; i < n; i++) {
    const board = LP.box(w, 0.3, len / n - 0.05, i % 3 ? C.wood : 0xb07d58, { seed: i, jitter: 0.1 });
    parts.push(board.translate(0, -0.3, ((i + 0.5) * len) / n));
  }
  for (const s of [-1, 1]) {
    parts.push(LP.box(0.36, 0.24, len, C.gold, { jitter: 0.03 }).translate(s * (w / 2 - 0.18), 0, len / 2));
  }
  // 올라가 있을 때 보이는 밑면의 문장
  parts.push(LP.place(P.roseWindow(2.1).std, { rx: Math.PI / 2, y: -0.42, z: len * 0.55 }));
  return LP.merge(parts);
}
function bars(w, h) {
  const parts = [];
  for (let i = 0; i <= 9; i++) {
    parts.push(LP.box(0.2, h, 0.2, 0x565292, { jitter: 0.1, seed: i }).translate((i / 9 - 0.5) * w, 0, 0));
  }
  for (let i = 0; i < 5; i++) parts.push(LP.box(w, 0.2, 0.26, C.gold).translate(0, 0.7 + (i * h) / 5.2, 0));
  return LP.merge(parts);
}

export class DrawBridge {
  /** o:{id, needs, x,y,z(경첩, 다리는 +Z로 눕는다), len, w, gateW, gateH, gemY} */
  constructor(level, o) {
    this.id = o.id;
    this.o = o;
    this.isBridge = true;
    this.mark = { icon: 'lock', label: '도개교' };
    this.needs = o.needs ?? 2;
    this.n = 0;
    this.t = 0;
    this.len = o.len;
    this.w = o.w;
    this.pos = V(o.x, o.y, o.z);
    this.up = -1.38;
    this.g = new THREE.Group();
    this.g.position.copy(this.pos);
    this.g.rotation.x = this.up;
    this.g.add(mesh(plank(this.w, this.len)));
    level.scene.add(this.g);
    const deck = new THREE.BoxGeometry(this.w, 0.3, this.len).translate(0, -0.15, this.len / 2);
    this.col = level.physics.addDynamic(deck, this.g, { entity: this });
    // 밝힌 화로 수를 문 위 보석으로 보여 준다
    this.gems = Array.from({ length: this.needs }, (_, i) => {
      const m = mesh(LP.ico(0.6, 0, 0xffffff), new THREE.MeshBasicMaterial({ color: 0x4a4080 }));
      m.position.set(o.x + (i - (this.needs - 1) / 2) * 7, o.y + o.gemY, o.z + 0.9);
      level.scene.add(m);
      return m;
    });
    this.chains = [-1, 1].map((s) => {
      const m = mesh(LP.box(0.18, 1, 0.18, 0x6d68a0, { jitter: 0.2 }).translate(0, -0.5, 0));
      m.userData.s = s;
      level.scene.add(m);
      return m;
    });
    this.port = new THREE.Group();
    this.port.position.set(o.x, o.y, o.z - 3);
    this.port.add(mesh(bars(o.gateW, o.gateH)));
    level.scene.add(this.port);
    const block = new THREE.Object3D();
    block.position.set(o.x, o.y - 4, o.z - 3);
    const wall = new THREE.BoxGeometry(o.gateW + 3, 34, 0.9).translate(0, 17, 0);
    this.block = level.physics.addDynamic(wall, block, { entity: this, ghost: true });
    this._chains();
  }
  get open() {
    return this.t > 0;
  }
  _chains() {
    for (const m of this.chains) {
      const s = m.userData.s;
      const top = V(this.pos.x + s * (this.w / 2 + 0.3), this.pos.y + 11.5, this.pos.z + 0.4);
      const end = V(s * (this.w / 2 - 0.15), 0.1, this.len * 0.86)
        .applyEuler(this.g.rotation)
        .add(this.pos);
      const d = end.sub(top);
      m.position.copy(top);
      m.scale.y = d.length();
      m.quaternion.setFromUnitVectors(V(0, -1, 0), d.normalize());
    }
  }
  onContact(p) {
    if (this.n < this.needs) p.game.hint('bridge', '굳게 닫힌 성문이야. 다리목 화로 두 개를 모두 켜 보자!');
  }
  signal(game) {
    if (this.n >= this.needs) return;
    this.gems[this.n].material.color.set(0xffb040).multiplyScalar(2);
    this.n++;
    if (this.n < this.needs) {
      game.toast(`화로 ${this.n}/${this.needs}! 하나만 더!`);
      return;
    }
    this.t = 0.001;
    this.block.enabled = false;
    game.audio.sfx('door');
    game.toast('쿠구궁! 도개교가 내려온다!');
    const { x, y, z } = this.pos;
    // 해자 가장자리에서 비스듬히: 내려오는 다리와 열린 성문, 슬라임이 한 화면에
    game.camera.cinematic({ pos: V(x + 13, y + 10, z + 29), look: V(x - 1, y + 4, z + 9), time: 3.6 });
  }
  step(dt, game) {
    if (!(this.t > 0 && this.t < 1)) return;
    const was = this.t;
    this.t = Math.min(1, this.t + dt * 0.5);
    const k = this.t;
    const drop = k * k * (2.2 - 1.2 * k);
    const rock = k > 0.86 ? Math.sin(((k - 0.86) / 0.14) * Math.PI) * 0.05 : 0; // 끝에서 한 번 통 튄다
    this.g.rotation.x = k >= 1 ? 0 : this.up * (1 - Math.min(1, drop * 1.06)) - rock;
    if (was >= 0.86 || k < 0.86) return;
    game.camera.shake = 0.5;
    game.audio.sfx('boss_slam');
    game.particles.burst({
      pos: V(this.pos.x, this.pos.y + 0.2, this.pos.z + this.len),
      colors: [0xffffff, 0xb9b0e6],
      count: 50,
      radius: 3.5,
      speed: 6,
      size: 0.3,
    });
  }
  update() {
    if (!this.t || this.done) return;
    this.port.position.y = this.pos.y + Math.min(1, this.t * 1.3) * (this.o.gateH - 0.5);
    this._chains();
    this.done = this.t >= 1;
  }
}
