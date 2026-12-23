// 숨은 동물 사진첩과 나비 고치
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { glowSprite } from '../../gfx/materials.js';
import { TAU, blade, lathe, limb } from './shape.js';
import * as A from './beasts.js';
import { frogGeo } from './choir.js';
import { Thing, V, party, reward } from './kit.js';

/** 아기 공룡 모양. 앞은 +Z */
export function dinoGeo(color = 0x6fd0a0, top = 0xd4f7b8) {
  const spikes = [0, 1, 2, 3, 4].map((i) =>
    LP.place(LP.cone(0.18, 0.5, 4, 0xff9a5c), {
      y: 1.75 - i * 0.26 + (i ? 0 : 0.25),
      z: 0.15 - i * 0.42,
      rx: -0.5 - i * 0.12,
    }),
  );
  return LP.merge([
    LP.place(LP.ico(0.85, 1, color, { top }), { y: 0.95, z: -0.2, sy: 0.95, sz: 1.2 }),
    LP.place(LP.ico(0.62, 1, color, { top }), { y: 1.95, z: 0.62, sz: 1.15 }),
    LP.place(LP.ico(0.55, 1, 0xfff1c8), { y: 0.85, z: 0.3, sy: 1.05 }),
    limb(
      [
        [0, 0.8, -0.9],
        [0, 0.45, -1.7],
        [0.2, 0.5, -2.4],
      ],
      0.45,
      0.08,
      color,
      { sides: 6, seg: 4, top },
    ),
    ...[-1, 1].flatMap((s) => [
      LP.place(LP.ico(0.36, 0, color, { top }), { x: s * 0.55, y: 0.3, z: 0, sz: 1.3 }),
      LP.place(LP.ico(0.18, 1, 0xffffff), { x: s * 0.42, y: 2.15, z: 1, sz: 0.6 }),
      LP.place(LP.ico(0.1, 1, 0x2a2440), { x: s * 0.44, y: 2.16, z: 1.12, sz: 0.6 }),
      LP.place(LP.ico(0.13, 0, 0xff9fb8), { x: s * 0.5, y: 1.86, z: 1.05, sz: 0.4 }),
      LP.place(LP.ico(0.16, 0, color), { x: s * 0.6, y: 1.15, z: 0.65, sz: 1.5 }),
    ]),
    ...spikes,
  ]);
}
const turtle = () => LP.merge([A.turtleShell(1.5), LP.place(A.turtleHead(), { z: 1.5, y: 0.2, s: 0.34 })]);

const KINDS = {
  capybara: { name: '카피바라', geo: () => A.capybara(), s: 1.25, r: 6 },
  sloth: { name: '나무늘보', geo: () => A.sloth(), s: 1.3, r: 7 },
  toucan: { name: '큰부리새', geo: () => A.toucanBody(), s: 1.8, r: 6, lift: 0.7 },
  turtle: { name: '왕거북', geo: turtle, s: 1.1, r: 7 },
  frog: { name: '왕관 개구리', geo: () => frogGeo(0x7fd84f, 0xe6ff9a, true), s: 0.9, r: 6 },
  dino: { name: '아기 공룡', geo: () => dinoGeo(0xff9ab0, 0xffe0d0), s: 1.1, r: 6 },
};
/** 가까이 가면 저절로 찰칵! 여섯 동물을 찾는 사진첩 */
export class Snap extends Thing {
  constructor(b, album, o) {
    const k = KINDS[o.kind];
    super(b, o.x, o.y ?? null, o.z, 4);
    Object.assign(this, { album, k, o, look: 0, pop: 0 });
    this.body = new THREE.Group();
    this.body.scale.setScalar(k.s * (o.s ?? 1));
    this.body.rotation.y = o.ry ?? 0;
    this.body.position.y = (k.lift ?? 0) * k.s;
    this.g.add(this.body);
    this.body.add(b.mesh(k.geo()));
    this.halo = glowSprite(0xfff3a0, 5, 0.35);
    this.halo.position.y = 1.4;
    this.g.add(this.halo);
    this.mark = { icon: 'camera', label: '숨은 동물' };
    b.entity(this);
  }
  update(dt, t, game) {
    this.pop = Math.max(0, this.pop - dt * 1.8);
    const k = Math.sin(t * 2.2 + this.pos.x) * 0.03;
    this.body.scale
      .set(1 - k, 1 + k + Math.sin(this.pop * 12) * this.pop * 0.3, 1 - k)
      .multiplyScalar(this.k.s * (this.o.s ?? 1));
    if (this.taken) return;
    this.halo.material.opacity = 0.25 + Math.sin(t * 3) * 0.12;
    const p = game.player;
    const close = this.near(game, this.k.r, 4) && p.state === 'play' && !game.busy;
    this.look = close ? this.look + dt : 0;
    if (!close && !this.told && this.near(game, 16, 9)) {
      this.told = true;
      game.hint('snap', '바스락! 근처에 숨은 동물이 있어. 가까이 가면 찰칵!');
    }
    if (this.look < 0.35) return;
    this.taken = true;
    this.mark = null;
    this.pop = 1;
    this.halo.visible = false;
    game.renderer.flash(0xffffff, 0.75);
    game.audio.sfx('clack');
    game.audio.sfx('solve');
    party(game, V(this.pos.x, this.pos.y + 2, this.pos.z), 26);
    reward(game, 4, this.pos);
    game.toast(`찰칵! ${this.k.name} 사진! ${++this.album.n}/6`);
    game.level.progress('photo');
  }
}

/** 고치를 깨우면 나비가 나와 온실의 큰 꽃으로 날아간다 */
export class Cocoon extends Thing {
  constructor(b, flower, o) {
    super(b, o.x, null, o.z, 4);
    Object.assign(this, { flower, o, reacts: ['fire', 'water', 'ice', 'bump'], active: true, reach: 1.5, pop: 0 });
    this.aim = this.pos.clone().setY(this.pos.y + 1.5);
    this.mark = { icon: 'mark', label: '나비 고치' };
    this.mesh(
      LP.merge([
        limb(
          [
            [-1.4, 0, 0],
            [-1.3, 2.2, 0],
            [-0.4, 3.4, 0],
            [0.4, 3.2, 0],
          ],
          0.2,
          0.09,
          0x9a6a4c,
          { sides: 5, seg: 7, top: 0xc09468 },
        ),
        ...[0, 1, 2, 3].map((i) =>
          LP.place(blade({ len: 1.1, w: 0.36, arch: 0.3, droop: 0.5, color: 0x4bb862, top: 0xc6f58a }), {
            x: -0.9 + i * 0.4,
            y: 3 + i * 0.12,
            ry: i * 1.6,
          }),
        ),
      ]),
    );
    this.bag = new THREE.Group();
    this.bag.position.set(0.3, 3.1, 0);
    this.bag.add(
      b.mesh(
        LP.merge([
          lathe(
            [
              [0.1, -2.2],
              [0.5, -1.9],
              [0.66, -1.2],
              [0.5, -0.5],
              [0.1, 0],
            ],
            8,
            o.color,
            { top: 0xffffff, topMix: 0.6 },
          ),
          ...[-1.7, -1.2, -0.7].map((y, i) =>
            LP.torus(0.56 - Math.abs(y + 1.2) * 0.2, 0.06, 5, 9, 0xfff3c0)
              .rotateX(Math.PI / 2 + 0.2 * (i - 1))
              .translate(0, y, 0),
          ),
        ]),
      ),
    );
    this.g.add(this.bag);
    this.col = b.level.physics.addDynamic(new THREE.CylinderGeometry(0.6, 0.6, 2.4, 8).translate(0.3, 1.4, 0), this.g, {
      entity: this,
    });
    this.fly = new THREE.Group();
    this.wings = [-1, 1].map((s) => {
      const m = b.mesh(LP.paint(A.butterflyWing(s), o.color, { top: 0xffffff, topMix: 0.4 }), 'softglow', false);
      m.scale.setScalar(4.2);
      this.fly.add(m);
      return m;
    });
    this.fly.visible = false;
    this.g.add(this.fly);
    b.entity(this);
  }
  onContact(p) {
    this.hit('bump', p.game);
  }
  hit(el, game) {
    if (!this.active) return;
    this.active = false;
    this.mark = null;
    this.t0 = this.level.time;
    this.bag.visible = false;
    this.fly.visible = true;
    this.col.enabled = false;
    this.cull = false;
    game.audio.sfx('pop');
    game.audio.sfx('grow');
    party(game, this.aim, 30);
    this.flower.wake(game, this);
  }
  update(dt, t, game) {
    if (this.active) {
      this.bag.rotation.z =
        Math.sin(t * 2.6 + this.pos.x) * 0.12 * (1 + (Math.sin(t * 0.9 + this.pos.z) > 0.6 ? 2 : 0));
      if (this.near(game, 6)) game.hint('cocoon', '고치가 꿈틀꿈틀! 톡 건드려서 나비를 깨워 줘.');
      return;
    }
    const f = this.flower;
    const s = Math.min(1, (this.level.time - this.t0) / 3.5);
    const k = LP.smooth(0, 1, s);
    const a = t * 0.7 + this.o.i * 1.257;
    const to = V(f.pos.x + Math.cos(a) * 5, f.pos.y + 5 + Math.sin(a * 2) * 0.8, f.pos.z + Math.sin(a) * 5);
    const at = V(this.pos.x, this.pos.y + 2, this.pos.z).lerp(to, k);
    at.y += Math.sin(k * Math.PI) * 5;
    this.fly.position.copy(at).sub(this.pos);
    this.fly.rotation.set(0.3, -a, 0, 'YXZ');
    const flap = Math.sin(t * 10 + this.o.i) * 0.8;
    this.wings[0].rotation.z = -0.3 - flap;
    this.wings[1].rotation.z = 0.3 + flap;
  }
}
/** 나비가 다섯 마리 모이면 피는 무지개 꽃 */
export class RainbowFlower extends Thing {
  constructor(b, o) {
    super(b, o.x, null, o.z, 10);
    this.o = o;
    this.n = 0;
    this.k = 0;
    this.mesh(
      LP.merge([
        limb(
          [
            [0, 0, 0],
            [0.3, 1.6, 0],
            [0, 3, 0],
          ],
          0.5,
          0.34,
          0x4bb862,
          { sides: 7, seg: 5, top: 0xb6f07a },
        ),
        ...[0, 1, 2, 3, 4].map((i) =>
          LP.place(blade({ len: 3.2, w: 0.9, arch: 1.3, droop: 1.2, color: 0x3fae56, top: 0xb6f07a }), {
            ry: i * 1.257,
          }),
        ),
        LP.cyl(1.2, 0.7, 0.8, 11, 0xffb84d, { top: 0xfff0a0 }).translate(0, 2.9, 0),
      ]),
      'foliage',
    );
    this.petals = [0xff6f91, 0xff9a4d, 0xffd84d, 0x7fdc6a, 0x5fc8ff].flatMap((c, i) =>
      [0, 1].map((h) => {
        const hub = new THREE.Group();
        hub.position.y = 3.3;
        hub.rotation.y = ((i + h * 5) / 10) * TAU;
        const m = b.mesh(
          blade({
            len: 4.2,
            w: 1.1,
            arch: 0.6,
            droop: 0.4,
            fold: 0.4,
            tipPow: 0.7,
            color: c,
            top: 0xffffff,
            topMix: 0.45,
          }),
          'foliage',
        );
        m.position.z = 0.7;
        hub.add(m);
        this.g.add(hub);
        return { m, i };
      }),
    );
    b.level.physics.addStatic(
      new THREE.CylinderGeometry(0.9, 0.7, 3.4, 8).translate(this.pos.x, this.pos.y + 1.7, this.pos.z),
    );
    b.entity(this);
  }
  wake(game) {
    this.n++;
    game.level.progress('butterfly');
    reward(game, 3);
    // 나비가 꽃에 닿을 무렵 온실의 꽃을 잠깐 보여 준다
    game.after(1.5, () => this._show(game, this.n < 5 ? 2.4 : 4.2));
    if (this.n < 5) return void game.toast(`나비가 깨어났어! ${this.n}/5`);
    game.after(3.4, () => {
      game.toast('무지개 꽃이 활짝 피었다!');
      game.audio.sfx('win');
      party(game, V(this.pos.x, this.pos.y + 5, this.pos.z), 80);
      this.o.onBloom?.(game);
    });
  }
  _show(game, time) {
    if (game.busy || game.player.state !== 'play' || game.player.mounted || game.player.vehicle) return;
    const [vx, vz] = this.o.view;
    const { x, y, z } = this.pos;
    game.camera.cinematic({ pos: V(vx, y + 6.4, vz), look: V(x, y + 4.4, z), time });
  }
  update(dt, t) {
    this.k += (this.n / 5 - this.k) * Math.min(1, dt * 0.9);
    for (const { m, i } of this.petals) {
      const k = LP.clamp(this.k * 5 - i * 0.6, 0, 1);
      m.rotation.x = LP.lerp(-1.45, -0.18, k) + Math.sin(t * 1.5 + i) * 0.03;
    }
  }
}
