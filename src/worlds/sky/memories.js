// 추억 고리: 일곱 세상의 작은 모형. 다가가면 잠에서 깨어나 쑥 자라고 추억의 불빛이 켜진다.
// 일곱을 모두 깨우면 가운데 별섬으로 가는 별 징검다리가 놓인다.
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { mesh } from '../../world/entities.js';
import { Toy, V, Spring, clamp, TAU, disc, PARTY } from '../../world/toys/kit.js';
import { ISLES, MEMORY } from './map.js';
import { MemoryHelper } from './helpers.js';
import { starSlab, lathe, flatStar, blob } from './shapes.js';

const { merge, place, cyl, cone, box, ico, bevelBox, pine, palm, tree, mushroom, crystal } = LP;
const NAME = {
  meadow: '초원의 풍차가 다시 돌아가!',
  desert: '사막의 뜨거운 모래바람, 기억나?',
  snow: '눈사람 친구가 손을 흔들어!',
  amazon: '커다란 버섯 숲을 뛰어다녔지!',
  volcano: '화산이 보글보글! 이제 안 무서워!',
  castle: '성곽의 불빛이 반짝반짝!',
  park: '놀이공원 풍선이 둥실둥실!',
};
const windmill = () =>
  merge([
    lathe(
      [
        [1.5, 0],
        [1.0, 3.4],
        [1.05, 3.6],
      ],
      8,
      0xfff3dc,
    ),
    cone(1.35, 1.5, 8, 0xff8a7a).translate(0, 3.6, 0),
    box(0.8, 1.3, 0.2, 0x9a6a4a).translate(0, 0, 1.4),
    place(tree({ h: 2.4, seed: 3 }), { x: -2.6, z: 0.6, s: 0.8 }),
    place(LP.flower({ seed: 2 }), { x: 2.2, z: 1.2, s: 1.6 }),
  ]);
const sails = () =>
  merge(
    [0, 1, 2, 3].map((i) =>
      merge([box(0.12, 2.1, 0.08, 0xc98d5c), box(0.75, 1.5, 0.05, 0xffffff).translate(0.35, 0.5, 0)]).rotateZ((i * Math.PI) / 2),
    ),
  );
const pyramid = () =>
  merge([
    cone(2.7, 3.2, 4, 0xf5c26a, { top: 0xffe6a8 }),
    place(box(0.8, 1.1, 0.4, 0x9a5a3a), { x: 1.0, z: 1.0, ry: Math.PI / 4 }),
    place(palm({ h: 3, seed: 2 }), { x: -2.4, z: 1.8, s: 0.8 }),
    place(cyl(0.35, 0.4, 1.6, 7, 0x5fb86a), { x: 2.5, z: -1.2 }),
    place(cyl(0.2, 0.2, 0.7, 6, 0x5fb86a), { x: 2.95, y: 0.8, z: -1.2 }),
  ]);
const snowman = () =>
  merge([
    blob(1.25, 0, 1.0, 0, 0xffffff),
    blob(0.9, 0, 2.6, 0, 0xffffff),
    place(cone(0.16, 0.8, 5, 0xffa04a), { y: 2.6, z: 0.8, rx: Math.PI / 2 }),
    ...[-1, 1].map((s) => ico(0.12, 0, 0x33406a).translate(s * 0.32, 2.85, 0.8)),
    LP.torus(0.72, 0.17, 5, 12, 0xff6b7a)
      .rotateX(Math.PI / 2)
      .translate(0, 1.95, 0),
    cyl(0.5, 0.5, 0.7, 8, 0x5a63b8).translate(0, 3.35, 0),
    cyl(0.85, 0.85, 0.1, 10, 0x5a63b8).translate(0, 3.35, 0),
    place(pine({ h: 3, seed: 4 }), { x: -2.6, z: -0.8 }),
    place(pine({ h: 2.2, seed: 5 }), { x: 2.6, z: -0.4 }),
  ]);
const jungle = () =>
  merge([
    place(mushroom({ h: 3, r: 1.7, color: 0xff7a5c, seed: 2 }), {}),
    place(mushroom({ h: 1.8, r: 1.1, color: 0xffc04a, seed: 3 }), { x: 2.2, z: 1 }),
    place(palm({ h: 3.4, seed: 7 }), { x: -2.3, z: -0.6 }),
    place(LP.bush({ seed: 3 }), { x: -1.4, z: 1.9 }),
  ]);
const volcano = () =>
  merge([
    lathe(
      [
        [2.7, 0],
        [1.7, 1.6],
        [0.95, 3.0],
        [0.7, 3.1],
        [0.4, 2.6],
        [0, 2.5],
      ],
      9,
      0x5a4058,
      { top: 0x8a5a68 },
    ),
    ...[0, 1, 2].map((i) =>
      place(box(0.34, 2.3, 0.14, 0xff8a3a), {
        x: Math.cos(i * 2.1 + 1) * 1.55,
        z: Math.sin(i * 2.1 + 1) * 1.55,
        y: 0.6,
        ry: -(i * 2.1 + 1) + Math.PI / 2,
        rx: -0.5,
      }),
    ),
    place(crystal({ h: 1.6, color: 0xff7a4a, seed: 2 }), { x: 2.6, z: 1.2 }),
  ]);
const castle = () => {
  const tower = (x, z, h, c) =>
    place(
      merge([
        cyl(0.62, 0.72, h, 8, 0xd6dcf4),
        cyl(0.78, 0.78, 0.2, 8, 0xb0bae0).translate(0, h, 0),
        cone(0.85, 1.5, 8, c).translate(0, h + 0.2, 0),
      ]),
      { x, z },
    );
  return merge([
    bevelBox(3, 1.9, 2.2, 0.1, 0xc3cbea),
    tower(-1.6, 0.9, 2.6, 0x6a7ae0),
    tower(1.6, 0.9, 2.6, 0x6a7ae0),
    tower(0, -0.6, 4, 0xe07aa8),
    box(0.9, 1.3, 0.2, 0x5a4a7a).translate(0, 0, 1.1),
  ]);
};
const tent = () =>
  merge([
    cyl(1.9, 1.9, 1.5, 12, 0xfff3e2),
    ...Array.from({ length: 12 }, (_, i) =>
      LP.paint(
        new THREE.ConeGeometry(2.3, 1.7, 1, 1, true, (i / 12) * TAU, TAU / 12).translate(0, 2.35, 0),
        i % 2 ? 0xff7a94 : 0xffffff,
      ),
    ),
    place(flatStar(0.5, 0xffe07a), { y: 3.5 }),
    ...[
      [-2.4, 1.6, 0xffb45c],
      [2.4, 1.4, 0x6fc4ff],
      [2.7, 0.2, 0xb79bff],
    ].flatMap(([x, z, c]) => [cyl(0.03, 0.03, 2, 4, 0xffffff).translate(x, 0, z), ico(0.5, 1, c).translate(x, 2.4, z)]),
  ]);
const LABEL = {
  meadow: '초원의 추억',
  desert: '사막의 추억',
  snow: '눈 나라의 추억',
  amazon: '버섯 숲의 추억',
  volcano: '화산의 추억',
  castle: '성의 추억',
  park: '놀이공원의 추억',
};
const MODEL = { meadow: windmill, desert: pyramid, snow: snowman, amazon: jungle, volcano, castle, park: tent };
const GLOW = {
  meadow: 0xa8f08a,
  desert: 0xffd27a,
  snow: 0xd8f0ff,
  amazon: 0x8af0a0,
  volcano: 0xff9a5a,
  castle: 0xb8c4ff,
  park: 0xffa8c8,
};

class Memory extends Toy {
  constructor(kit, o, ring) {
    super(kit, o, { size: 5, aimY: 2 });
    this.ring = ring;
    this.mark = { icon: 'sparkle', label: LABEL[o.world] };
    this.awake = false;
    this.k = 0;
    this.w = new Spring(120, 7);
    this.body = this.part(MODEL[o.world](), 'std', { s: 0.55 });
    this.mill = o.world === 'meadow' ? this.part(sails(), 'std', { y: 3.3, z: 1.2 }) : null;
    this.part(
      kit.geo('mem-plinth', () =>
        merge([
          cyl(3.4, 3.7, 0.32, 14, 0xfff3dc),
          LP.torus(3.3, 0.14, 5, 20, 0xffcf6a)
            .rotateX(Math.PI / 2)
            .translate(0, 0.34, 0),
        ]),
      ),
    );
    this.orb = this.part(
      kit.geo('mem-orb', () => ico(0.42, 1, 0xffffff)),
      'glow',
      { y: 5.6, color: GLOW[o.world] },
    );
    this.orb.show(false);
    this.solid(disc(3.4, 0.32, 0.5, 14));
    this.solid(disc(1.7, 3, 0.4, 10));
    this.pose(0);
  }
  sim(dt, game) {
    const p = game.player;
    // 섬에 발을 들이면 깨어난다. 폴짝폴짝 뛰는 중이거나 구름차로 낮게 떠 있어도 된다
    if (this.awake || p.state !== 'play' || p.mounted || this.flat(p.pos) > 8.5 || !this.level_(p, -1.5, 6)) return;
    this.awake = true;
    this.mark = null;
    this.level.remember(this.o.world);
    this.w.v = 5;
    game.audio.sfx('star');
    this.kit.note(this.ring.n * 2);
    this.kit.puff(this.aim, [GLOW[this.o.world], ...PARTY], 34, { speed: 7, up: 0.9, glow: 1.6 });
    game.toast(NAME[this.o.world]);
    this.finish(game, { coins: 3 });
    this.ring.wake(game, this.pos);
  }
  /** 전에 깨운 섬은 깨어 있는 채로 시작한다 */
  resume() {
    this.awake = true;
    this.mark = null;
    this.first = false;
    this.k = 1;
  }
  pose(t) {
    const x = clamp(this.w.x, -0.4, 0.5);
    const s = 0.55 + this.k * 0.5;
    const sway = this.awake ? Math.sin(t * 2.2 + this.pos.x) * 0.025 : 0;
    this.body.s.set(s * (1 - x * 0.35), s * (1 + x + sway), s * (1 - x * 0.35));
    this.body.p.y = 0.32;
    this.body.sync();
    if (this.mill) {
      this.mill.p.set(0, 0.32 + 3.35 * this.body.s.y, 1.25 * s);
      this.mill.s.setScalar(s);
      this.mill.r.z = this.spin ?? 0;
      this.mill.sync();
    }
  }
  draw(dt, t) {
    this.w.step(dt);
    if (this.awake) {
      this.k = Math.min(1, this.k + dt * 1.6);
      this.spin = (this.spin ?? 0) + dt * 1.6;
      if (!this.orb.on) this.orb.show(true);
      this.orb.p.y = 5.6 + Math.sin(t * 2 + this.pos.z) * 0.2;
      this.orb.r.y = t;
      this.orb.sync();
    }
    this.pose(t);
  }
}

/** 고리 전체: 몇 개 깨웠는지 세고, 모두 깨우면 가운데로 가는 징검다리를 놓는다 */
class Ring {
  constructor(b) {
    this.n = 0;
    this.k = 0;
    this.cull = false;
    this.pos = V(ISLES.memory.x, ISLES.memory.y, ISLES.memory.z);
    const from = MEMORY[3];
    const c = ISLES.memory;
    this.steps = [0.4, 0.58].map((t, i) => {
      const g = new THREE.Group();
      g.add(mesh(starSlab(2.7, 0.5, i ? 0xffd9a0 : 0xffb8c4).translate(0, -0.25, 0)));
      g.position.set(LP.lerp(from.x, c.x, t), LP.lerp(from.y, c.y, t) + 0.2, LP.lerp(from.z, c.z, t));
      g.visible = false;
      b.scene.add(g);
      const col = b.level.physics.addDynamic(new THREE.CylinderGeometry(2.2, 2, 0.5, 10).translate(0, -0.25, 0), g, {
        entity: this,
      });
      col.enabled = false;
      return { g, col };
    });
  }
  /** 깨어 있는 섬의 수는 할 일의 숫자와 늘 같다. 다 했으면 길도 열려 있다 */
  resume(memories, done) {
    for (const m of memories) if (done.includes(m.o.world)) m.resume();
    this.n = done.length;
    if (this.n === memories.length) this.open();
  }
  open() {
    this.steps.forEach((s) => (s.col.enabled = s.g.visible = true));
  }
  wake(game, at) {
    if (this.n < MEMORY.length - 1) this.helper.woke(game, at);
    if (++this.n < MEMORY.length) return;
    game.toast('추억을 모두 깨웠어! 가운데 별섬으로 가는 길이 생겼어!');
    game.audio.sfx('solve');
    this.open();
    game.showSpot?.(this.steps[0].g.position.clone(), 0);
  }
  update(dt, t) {
    if (this.n < MEMORY.length) return;
    this.k = Math.min(1, this.k + dt * 1.5);
    this.steps.forEach((s, i) => s.g.scale.setScalar(LP.smooth(i * 0.3, 0.7 + i * 0.3, this.k) + 0.001));
  }
}
export function memoryRing(b) {
  b.toy.kit.boot();
  const ring = b.entity(new Ring(b));
  ring.helper = b.entity(new MemoryHelper(b));
  const memories = MEMORY.map((s) =>
    b.toy.kit.add(
      new Memory(b.toy.kit, b.toy.kit.at({ x: s.x, z: s.z, world: s.world, ry: Math.PI / 2 - s.a, quest: 'memory' }), ring),
    ),
  );
  ring.resume(memories, b.resumed('memory', MEMORY.map((s) => s.world)));
}
