// 뼈 찾기: 들썩이는 흙더미를 세 번 파면 뼈가 날아가 커다란 공룡 뼈대에 척 붙는다. 다 모으면 공룡이 춤춘다
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { TAU, limb } from './shape.js';
import { Thing, V, party, reward } from './kit.js';

const BONE = 0xfff6e0;
const SHADE = { top: 0xffffff, jitter: 0.04 };
const rod = (pts, r0, r1) => limb(pts, r0, r1, BONE, { sides: 6, seg: 5, ...SHADE });
const knob = (x, y, z, r) => LP.ico(r, 0, BONE, SHADE).translate(x, y, z);

/** 긴목공룡 뼈대 조각 다섯. 앞은 +Z, 등 높이 6 */
function bones() {
  const spine = [];
  for (let i = 0; i < 7; i++) spine.push(knob(0, 6 + Math.sin(i / 2) * 0.4, -3 + i, 0.5));
  const ribs = [spine, []];
  for (let i = 0; i < 5; i++) {
    for (const s of [-1, 1]) {
      const z = -2 + i * 1.05;
      const w = 1.7 - Math.abs(i - 2) * 0.2;
      ribs[1].push(
        rod(
          [
            [0, 6.2, z],
            [s * w, 5.3, z],
            [s * w * 0.9, 3.8, z + 0.2],
            [s * 0.5, 3.1, z + 0.3],
          ],
          0.22,
          0.12,
        ),
      );
    }
  }
  const legs = [];
  for (const s of [-1, 1]) {
    for (const z of [-2.4, 2.6]) {
      legs.push(
        rod(
          [
            [s * 0.8, 5.6, z],
            [s * 1.6, 3.2, z + 0.3],
            [s * 1.5, 0.4, z],
          ],
          0.4,
          0.26,
        ),
      );
      legs.push(
        knob(s * 1.6, 3.2, z + 0.3, 0.5),
        LP.place(LP.ico(0.6, 0, BONE, SHADE), { x: s * 1.5, y: 0.25, z: z + 0.25, sy: 0.45, sz: 1.4 }),
      );
    }
  }
  const tail = [
    rod(
      [
        [0, 6, -3],
        [0, 4.6, -5.6],
        [0, 2.6, -8],
        [0, 2.2, -10.4],
      ],
      0.45,
      0.1,
    ),
  ];
  for (let i = 0; i < 5; i++) tail.push(LP.place(LP.cone(0.26, 0.9, 4, BONE), { y: 6 - i * 0.8, z: -3.8 - i * 1.25 }));
  const neck = [
    rod(
      [
        [0, 6.2, 3.6],
        [0, 8.4, 5.2],
        [0, 11.2, 6],
      ],
      0.5,
      0.34,
    ),
  ];
  for (let i = 0; i < 4; i++)
    neck.push(LP.place(LP.cone(0.24, 0.8, 4, BONE), { y: 7.2 + i * 1.2, z: 3.6 + i * 0.6, rx: -0.8 }));
  const head = [
    LP.place(LP.ico(1.15, 1, BONE, SHADE), { y: 12, z: 6.6, sy: 0.85, sz: 1.15 }),
    LP.place(LP.ico(0.8, 1, BONE, SHADE), { y: 11.7, z: 7.8, sy: 0.62, sz: 1.2 }),
    LP.place(LP.ico(0.7, 0, BONE), { y: 11, z: 7.6, sy: 0.3, sz: 1.3 }),
    ...[-1, 1].flatMap((s) => [
      LP.place(LP.ico(0.34, 1, 0x4a3a52), { x: s * 0.85, y: 12.25, z: 7.1 }),
      LP.place(LP.ico(0.13, 0, 0xffffff), { x: s * 1.08, y: 12.4, z: 7.32 }),
    ]),
  ];
  return [legs, ribs.flat(), tail, neck, head].map((l) => LP.merge(l));
}
const NAMES = ['다리뼈', '갈비뼈', '꼬리뼈', '목뼈', '머리뼈'];

export class Skeleton extends Thing {
  constructor(b, o) {
    super(b, o.x, null, o.z, 16);
    this.o = o;
    this.n = 0;
    this.hop = 0;
    this.mark = { icon: 'gem', label: '공룡 뼈대' };
    this.frame = new THREE.Group();
    this.frame.rotation.y = o.ry ?? 0;
    this.frame.scale.setScalar(o.s ?? 1.15);
    this.g.add(this.frame);
    this.mesh(LP.cyl(8, 8.6, 0.5, 14, 0x8a5c3c, { top: 0xb07c50, jitter: 0.1 }));
    b.level.physics.addStatic(
      new THREE.CylinderGeometry(8, 8.6, 0.5, 16).translate(this.pos.x, this.pos.y + 0.25, this.pos.z),
    );
    const geos = bones();
    // 아직 못 찾은 자리는 옅은 그림자처럼 보여 준다
    this.ghost = geos.map((g) => b.mesh(LP.paint(g.clone(), 0xd8c29a, { jitter: 0.02 }), 'ghost', false));
    this.parts = geos.map((g) => b.mesh(g));
    this.parts.forEach((m, i) => {
      m.visible = false;
      this.frame.add(m, this.ghost[i]);
    });
    this.frame.position.y = 0.5;
    b.entity(this);
  }
  add(game) {
    const i = this.n++;
    this.parts[i].visible = true;
    this.ghost[i].visible = false;
    this.fresh = { m: this.parts[i], k: 1 };
    game.audio.sfx(this.n < 5 ? 'solve' : 'win');
    game.level.progress('bone');
    party(game, V(this.pos.x, this.pos.y + 6, this.pos.z), 40);
    if (this.n < 5) return void game.toast(`${NAMES[i]} 찾았다! ${this.n}/5`);
    game.toast('뼈대가 완성됐다! 공룡이 덩실덩실!');
    this.dance = true;
    game.after(0.7, () => {
      // 꼬리부터 머리까지 한눈에: 비스듬한 앞에서 춤을 지켜본다
      const a = this.frame.rotation.y + 0.75;
      const { x, y, z } = this.pos;
      const pos = V(x + Math.sin(a) * 21, y + 9, z + Math.cos(a) * 21);
      if (!game.busy) game.camera.cinematic({ pos, look: V(x, y + 6.4, z), time: 3.8 });
    });
    reward(game, 12);
  }
  update(dt, t) {
    if (this.fresh) {
      this.fresh.k = Math.max(0, this.fresh.k - dt * 2);
      this.fresh.m.position.y = this.fresh.k * this.fresh.k * 7;
      if (!this.fresh.k) this.fresh = null;
    }
    if (!this.dance) return;
    this.frame.position.y = 0.5 + Math.abs(Math.sin(t * 4.2)) * 0.7;
    this.frame.rotation.z = Math.sin(t * 4.2) * 0.09;
    this.parts[4].rotation.y = this.parts[3].rotation.y = Math.sin(t * 2.1) * 0.14;
    this.parts[2].rotation.y = Math.sin(t * 6) * 0.1;
  }
}

/** 흙더미. 박치기·점프·속성탄 무엇이든 세 번 */
export class Dig extends Thing {
  constructor(b, skeleton, [x, z]) {
    super(b, x, null, z, 3);
    Object.assign(this, {
      skeleton,
      reacts: ['fire', 'water', 'ice', 'bump'],
      active: true,
      reach: 1.5,
      left: 3,
      pop: 0,
    });
    this.mark = { icon: 'mark', label: '들썩이는 흙더미' };
    this.pile = this.mesh(
      LP.merge([
        LP.place(LP.ico(1.5, 1, 0xb98352, { top: 0xe0b078, jitter: 0.1 }), { sy: 0.62 }),
        ...[0, 1, 2, 3, 4].map((i) =>
          LP.place(LP.rock(0.4, 0xd9a878, { seed: i }), {
            x: Math.cos((i / 5) * TAU) * 1.5,
            z: Math.sin((i / 5) * TAU) * 1.5,
            y: 0.05,
          }),
        ),
        LP.place(
          rod(
            [
              [-0.3, 0, 0],
              [0, 0.8, 0],
              [0.1, 1.5, 0.1],
            ],
            0.16,
            0.13,
          ),
          { rz: -0.35 },
        ),
        knob(0.62, 1.42, 0.05, 0.24),
        knob(0.36, 1.56, 0.12, 0.22),
      ]),
    );
    this.col = b.level.physics.addDynamic(new THREE.CylinderGeometry(0.9, 1.5, 0.95, 9).translate(0, 0.42, 0), this.g, {
      entity: this,
    });
    b.entity(this);
  }
  onContact(p, n) {
    if (n.y > 0.5 && this.active && this.level.time > (this.cool ?? 0)) {
      p.launch(10);
      this.hit('bump', p.game);
    }
  }
  hit(el, game) {
    if (!this.active || this.level.time < (this.cool ?? 0)) return;
    this.cool = this.level.time + 0.22;
    this.pop = 1;
    game.audio.sfx('crate');
    game.particles.burst({
      pos: this.aim,
      colors: [0xb98352, 0xe0b078, 0x8a5f3a],
      count: 16,
      speed: 6,
      up: 0.8,
      size: 0.22,
    });
    if (--this.left > 0) return;
    this.active = false;
    this.mark = null;
    this.col.enabled = false;
    this.pile.visible = false;
    this.fly = 0.001;
    this.bone = this.mesh(
      LP.merge([
        rod(
          [
            [0, -0.8, 0],
            [0, 0.8, 0],
          ],
          0.2,
          0.2,
        ),
        knob(-0.2, 0.85, 0, 0.3),
        knob(0.2, 0.85, 0, 0.3),
        knob(-0.2, -0.85, 0, 0.3),
        knob(0.2, -0.85, 0, 0.3),
      ]),
    );
    // 화면이 다른 곳을 비추는 사이에 다 파도 뼈가 멈추지 않게
    this.cull = this.off = false;
    this.farSwitch?.set(false);
  }
  update(dt, t, game) {
    if (this.active) {
      this.pop = Math.max(0, this.pop - dt * 4);
      const k = Math.max(0, Math.sin(t * 2.2 + this.pos.x)) ** 8 * 0.14 + this.pop * 0.35;
      this.pile.scale.set(1 + k * 0.6, 1 - k * 0.6 + (3 - this.left) * -0.12, 1 + k * 0.6);
      if (this.near(game, 7)) game.hint('dig', '흙더미가 들썩들썩! 세 번 박치기해서 파 봐.');
      return;
    }
    if (!this.fly) return;
    this.fly = Math.min(1, this.fly + dt / 1.5);
    const to = this.skeleton.pos;
    const k = LP.smooth(0, 1, this.fly);
    this.bone.position.set(
      (to.x - this.pos.x) * k,
      1 + (to.y + 5 - this.pos.y) * k + Math.sin(k * Math.PI) * 9,
      (to.z - this.pos.z) * k,
    );
    this.bone.rotation.set(t * 7, t * 3, 0);
    if (this.fly < 1) return;
    this.fly = 0;
    this.g.visible = false;
    this.skeleton.add(game);
  }
}
