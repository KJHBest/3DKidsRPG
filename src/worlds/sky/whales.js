// 하늘 고래들: 멀리 헤엄치는 고래 떼와, 물가에서 낮잠 자는 큰 고래(등에 올라 물줄기를 타면 붕 솟는다)
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { Toy, V, TAU, Spring, clamp } from '../../world/toys/kit.js';
import { mesh } from '../../world/entities.js';

const { merge, place, ico } = LP;
const _v = V();

/** 고래 몸통(앞 +Z, 길이 약 16m, 배 바닥이 y=0). 등은 파랗고 배는 크림색 */
export function whaleBody({ back = 0x5b7fe0, back2 = 0x8fb6ff, belly = 0xfff3e2, asleep = false } = {}) {
  const n = 14;
  const m = 16;
  const pos = [];
  const col = [];
  const [cb, cl, cc] = [back, back2, belly].map((c) => new THREE.Color(c));
  const c = new THREE.Color();
  // [z, 반폭, 반높이, 가운데 높이]
  const rows = [
    [8, 0.2, 0.3, 2.0],
    [7.4, 1.9, 1.5, 2.1],
    [5.6, 3.1, 2.3, 2.5],
    [3, 3.7, 2.75, 2.8],
    [0, 3.6, 2.7, 2.8],
    [-3, 2.8, 2.1, 2.7],
    [-5.6, 1.7, 1.3, 2.8],
    [-7.6, 0.8, 0.75, 3.1],
    [-9, 0.45, 0.4, 3.5],
  ];
  const at = (r, i) => {
    const [z, w, h, y] = rows[r];
    const a = (i / m) * TAU;
    return [Math.sin(a) * w, y + Math.cos(a) * h, z];
  };
  const quad = (p, q, s, t, y) => {
    const k = LP.smooth(-0.15, 0.1, y);
    c.copy(cc)
      .lerp(cb, k)
      .lerp(cl, LP.smooth(0.55, 1, y) * 0.6);
    for (const v of [p, q, s, q, t, s]) {
      pos.push(...v);
      col.push(c.r, c.g, c.b);
    }
  };
  for (let r = 0; r < rows.length - 1; r++)
    for (let i = 0; i < m; i++)
      quad(at(r, i), at(r, i + 1), at(r + 1, i), at(r + 1, i + 1), Math.cos(((i + 0.5) / m) * TAU) + 0.12);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const eyes = [-1, 1].flatMap((s) =>
    asleep
      ? [0, 1, 2].map((i) =>
          place(LP.box(0.12, 0.12, 0.5, 0x2c3a80), {
            x: s * 3.02,
            y: 2.55 - Math.abs(i - 1) * -0.16,
            z: 5.0 + (i - 1) * 0.42,
            rx: (i - 1) * 0.5,
            ry: s * 0.2,
          }),
        )
      : [
          ico(0.42, 1, 0xffffff).translate(s * 2.9, 2.6, 5.1),
          ico(0.27, 1, 0x232c6a).translate(s * 3.17, 2.62, 5.25),
          ico(0.09, 0, 0xffffff).translate(s * 3.36, 2.75, 5.4),
        ],
  );
  return merge([
    g,
    ...eyes,
    ...[-1, 1].map((s) => place(ico(0.42, 1, 0xffa9b8), { x: s * 3.0, y: 1.75, z: 4.6, sx: 0.4 })),
    // 배의 줄무늬
    ...[-1, 0, 1].map((i) => place(LP.box(0.16, 0.1, 5, 0xe9cfc8), { x: i * 0.95, y: 0.02 + Math.abs(i) * 0.1, z: 3.4 })),
    // 등에 핀 별무늬
    ...[
      [1.4, 5.1, 2.2, 0.36],
      [-1.3, 5.15, 0.2, 0.3],
      [0.9, 4.75, -2.2, 0.26],
      [-1.6, 4.6, 3.6, 0.24],
    ].map(([x, y, z, r]) => ico(r, 0, 0xfff2b8).translate(x, y, z)),
  ]);
}
export const whaleFin = (color = 0x5b7fe0) =>
  place(LP.paint(new THREE.IcosahedronGeometry(1, 1).scale(2.1, 0.22, 0.95).translate(1.9, 0, 0), color, { top: 0x8fb6ff }), {
    ry: 0.35,
  });
export const whaleTail = (color = 0x5b7fe0) =>
  merge(
    [-1, 1].map((s) =>
      place(LP.paint(new THREE.IcosahedronGeometry(1, 1).scale(1.9, 0.24, 0.95).translate(1.5, 0, 0), color, { top: 0x8fb6ff }), {
        ry: s > 0 ? 0.6 : Math.PI - 0.6,
      }),
    ),
  );

/** 하늘을 도는 고래 떼 */
export function skyWhales(b) {
  const list = [
    { r: 214, y: 62, s: 2.3, sp: 0.022, a: 0.6, c: 0x6f8df0 },
    { r: 232, y: 50, s: 1.4, sp: 0.022, a: 0.78, c: 0xf29ab8 },
    { r: 205, y: 20, s: 1.7, sp: -0.027, a: 3.4, c: 0x58b8c8 },
  ];
  for (const o of list) {
    const g = new THREE.Group();
    const fins = [-1, 1].map((s) => {
      const f = mesh(whaleFin(o.c), 'std', false);
      f.position.set(s * 2.9, 2.0, 2.4);
      return f;
    });
    const tail = whaleTail(o.c).translate(0, 3.5, -8.8);
    g.add(mesh(merge([whaleBody({ back: o.c, back2: 0xd8e6ff }), tail]), 'std', false), ...fins);
    fins[0].rotation.y = Math.PI;
    g.scale.setScalar(o.s);
    b.object(g, (dt, t) => {
      const a = o.a + t * o.sp;
      g.position.set(Math.cos(a) * o.r * 0.95, o.y + Math.sin(t * 0.4 + o.a) * 4, Math.sin(a) * o.r - 15);
      const dir = Math.sign(o.sp);
      g.rotation.set(Math.sin(t * 0.4 + o.a) * 0.05, -a + (dir > 0 ? 0 : Math.PI), 0);
      const flap = Math.sin(t * 1.3 + o.a);
      fins[1].rotation.z = flap * 0.35;
      fins[0].rotation.z = -flap * 0.35;
    });
  }
}

/** 낮잠 자는 고래. 꼬리 → 등으로 걸어 올라가고, 숨구멍 물줄기가 몇 초마다 솟는다 */
export class SleepingWhale extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 14, aimY: 5 });
    this.wake = 70;
    this.part(whaleBody({ asleep: true }));
    this.tail = this.part(whaleTail(), 'std', { y: 3.2, z: -8.6 });
    this.fins = [-1, 1].map((s) => this.part(whaleFin(), 'std', { x: s * 3.0, y: 1.1, z: 2.6, ry: s < 0 ? Math.PI : 0 }));
    this.jet = this.part(
      kit.geo('sky-jet', () =>
        merge([LP.cyl(0.95, 0.5, 1, 9, 0x7fd8ff, { top: 0xffffff }), LP.cyl(0.6, 0.3, 1.02, 7, 0xffffff)]),
      ),
      'glass',
      { y: 5.3, z: 2.2 },
    );
    this.hole = this.part(LP.merge([LP.torus(0.95, 0.2, 5, 14, 0x3f5fc0).rotateX(Math.PI / 2)]), 'std', { y: 5.42, z: 2.2 });
    this.bubble = this.part(
      kit.geo('sky-snot', () => LP.paint(new THREE.IcosahedronGeometry(1, 2), 0xdff4ff, { jitter: 0 })),
      'glass',
      { y: 2.2, z: 8.6 },
    );
    const hull = (r, h, z, y) => this.solid(new THREE.CylinderGeometry(r * 0.72, r, h, 12).translate(0, h / 2, 0), { y, z });
    hull(3.6, 5.45, 2.6, 0);
    hull(3.5, 5.3, -0.6, 0);
    hull(2.8, 4.6, -3.4, 0);
    hull(1.8, 3.95, -5.8, 0);
    hull(1.3, 3.55, -7.6, 0);
    this.solid(new THREE.BoxGeometry(5.6, 0.4, 2).translate(0, 3.2, -9));
    this.w = new Spring(60, 4);
    this.t = 0;
    this.up = 0;
  }
  sim(dt, game) {
    this.t = (this.t + dt) % 4.6;
    const on = this.t > 2.4;
    if (on && !this.was) {
      const p = game.player.pos;
      if (this.flat(p) < 26) game.audio.sfx('splash');
      this.w.v = 2;
    }
    this.was = on;
    this.up = clamp(this.up + (on ? dt * 5 : -dt * 4));
    const p = game.player;
    if (!on || p.state !== 'play' || p.mounted || this.up < 0.4) return;
    const l = this.toLocal(p.pos);
    if (Math.hypot(l.x, l.z - 2.2) > 1.25 || l.y < 5 || l.y > 15) return;
    if (p.vel.y < 13) {
      if (p.vel.y < 6) {
        game.audio.sfx('splash_big');
        this.kit.puff(p.pos, [0xffffff, 0x9fe6ff], 20, { speed: 6, up: 1.2 });
        if (this.first) this.finish(game, { coins: 8, again: 0, pos: p.pos });
      }
      p.launch(19);
    }
  }
  onContact(p, n) {
    if (n.y > 0.5) this.tip(p.game, 'nap', '쉿, 고래가 자고 있어. 숨구멍에 서면 붕 떠올라!');
  }
  draw(dt, t) {
    this.w.step(dt);
    const h = 0.05 + this.up * (8.2 + Math.sin(t * 13) * 0.3);
    this.jet.s.set(0.4 + this.up * 0.7, h, 0.4 + this.up * 0.7);
    this.jet.r.y = t * 4;
    this.jet.sync();
    this.tail.r.x = Math.sin(t * 0.9) * 0.1;
    this.tail.sync();
    this.fins.forEach((f, i) => {
      f.r.z = Math.sin(t * 0.9 + 1) * 0.12 * (i ? 1 : -1);
      f.sync();
    });
    const k = 0.35 + ((t * 0.35) % 1) * 0.85;
    this.bubble.s.setScalar(k);
    this.bubble.p.y = 2.2 + k * 0.4;
    this.bubble.sync();
  }
}
