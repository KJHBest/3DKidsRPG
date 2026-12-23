// 하늘콩: 물을 주면 우물 밖까지 자라나는 커다란 콩나무. 나선으로 놓인 잎이 계단이 된다
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { P, blade, lathe, limb } from './shape.js';
import { Thing, V, party } from './kit.js';

const N = 7;
const RISE = 1.72;
const R = 5.2;
const TURN = 1.08;
/** i번째 잎의 자리 [dx, dz]와 맨 위에서 내려온 높이 */
export function leafAt(i) {
  const a = -Math.PI / 2 - (N - 1 - i) * TURN;
  return { dx: Math.cos(a) * R, dz: Math.sin(a) * R, down: 0.9 + (N - 1 - i) * RISE };
}
export const LEAVES = N;
const back = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;

function leafGeo(r, seed) {
  const pad = lathe(
    [
      [0.2, -0.34],
      [r * 0.72, -0.26],
      [r, -0.02],
      [r * 0.9, 0.05],
      [0.01, 0],
    ],
    11,
    0x46b85a,
    { top: 0xb6f07a, seed, jitter: 0.07 },
  );
  const veins = [-0.8, 0, 0.8].map((a) =>
    LP.place(LP.box(0.1, 0.05, r * 1.3, 0xe0ffb0), {
      x: Math.sin(a) * r * 0.3,
      y: 0.01,
      z: Math.cos(a) * r * 0.2,
      ry: a,
    }),
  );
  return LP.merge([pad, ...veins]);
}

export class Beanstalk extends Thing {
  /** o:{x, z, top(닿을 높이), onGrown(game)} 마지막 잎은 북쪽(-Z)으로 뻗어 테두리에 닿는다 */
  constructor(b, o) {
    super(b, o.x, b.heightAt(o.x, o.z), o.z, 24);
    Object.assign(this, { o, reacts: ['water'], active: true, reach: 1.8, k: 0, grown: false, isGate: true });
    this.aim = this.pos.clone().setY(this.pos.y + 0.9);
    this.bud = this.mesh(
      LP.merge([
        LP.cyl(1.5, 1.9, 0.35, 11, 0x9a6a4c, { top: 0xc89468 }),
        limb(
          [
            [0, 0.2, 0],
            [0.3, 0.9, 0],
            [0, 1.5, 0],
          ],
          0.17,
          0.1,
          0x6fd45a,
        ),
        LP.place(LP.ico(0.5, 1, 0x9df06a, { top: 0xe0ffb0 }), { y: 1.75, sy: 1.2 }),
        ...[0, 2, 4].map((a) =>
          LP.place(blade({ len: 1.2, w: 0.4, arch: 0.4, droop: 0.5, color: 0x4bb862, top: 0xb6f07a }), {
            y: 0.6,
            ry: a,
          }),
        ),
      ]),
    );
    this.height = o.top - this.pos.y;
    this.stem = this.mesh(this._stemGeo());
    this.stem.visible = false;
    this.leaves = [];
    for (let i = 0; i < N; i++) {
      const { dx, dz, down } = leafAt(i);
      const col = new THREE.CylinderGeometry(2, 1.6, 0.36, 12).translate(0, -0.18, 0);
      this._leaf(leafGeo(2.05, i), col, [dx, this.height - down, dz]);
    }
    this._bridge();
  }
  _stemGeo() {
    const parts = [];
    for (const s of [0, 2.1, 4.2]) {
      const pts = [];
      for (let i = 0; i <= 12; i++) {
        const a = s + i * 0.62;
        pts.push([Math.cos(a) * (0.75 - i * 0.03), (i / 12) * (this.height + 5), Math.sin(a) * (0.75 - i * 0.03)]);
      }
      parts.push(limb(pts, 0.62, 0.26, 0x3fae56, { sides: 7, seg: 26, top: 0x9fe86e }));
    }
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      parts.push(
        LP.place(blade({ len: 2.2, w: 0.7, arch: 0.7, droop: 1.2, color: 0x3fae56, top: 0xc6f58a }), {
          x: Math.cos(a) * 0.6,
          y: 1.5 + i * 1.6,
          z: Math.sin(a) * 0.6,
          ry: -a + Math.PI / 2,
        }),
      );
    }
    for (let i = 0; i < 6; i++)
      parts.push(
        LP.ico(0.55, 1, i % 2 ? 0xffd24d : P.magentaTop).translate(
          Math.cos(i * 1.05) * 1.2,
          this.height + 3.4 + (i % 3),
          Math.sin(i * 1.05) * 1.2,
        ),
      );
    return LP.merge(parts);
  }
  _leaf(geo, col, at) {
    const g = new THREE.Group();
    g.position.set(at[0], -4, at[2]);
    g.add(this.b.mesh(geo));
    g.visible = false;
    this.g.add(g);
    const c = this.level.physics.addDynamic(col, g, { entity: this });
    c.enabled = false;
    this.leaves.push({ g, c, y: at[1] });
  }
  /** 우물 테두리로 건너가는 긴 잎 */
  _bridge() {
    const len = 11;
    const g = LP.merge([
      lathe(
        [
          [0.2, -0.3],
          [1.4, -0.24],
          [1.7, 0],
          [0.01, 0.04],
        ],
        11,
        0x46b85a,
        { top: 0xc6f58a },
      ).scale(1.15, 1, len / 3.4),
      LP.box(0.14, 0.06, len * 0.9, 0xe8ffc0).translate(0, 0.02, 0),
    ]);
    const col = new THREE.BoxGeometry(3.4, 0.34, len).translate(0, -0.17, 0);
    this._leaf(g, col, [0, this.height + 0.1, -R - 1.4 - len / 2]);
  }
  hit(el, game) {
    if (!this.active) return;
    this.active = false;
    this.k = 0.001;
    this.bud.visible = false;
    this.stem.visible = true;
    this.stem.scale.set(0.2, 0.01, 0.2);
    for (const l of this.leaves) l.g.visible = true;
    game.audio.sfx('grow');
    game.toast('쑥쑥! 하늘콩이 자란다!');
    party(game, this.aim, 60);
    game.onSolved(this, true);
  }
  /** 다시 들어왔을 때나 시험할 때 곧바로 다 자라게 */
  finish(game) {
    this.grown = true;
    for (const l of this.leaves) l.c.enabled = true;
    this.o.onGrown?.(game);
  }
  step(dt, game) {
    if (!this.k || this.grown) return;
    this.k = Math.min(1, this.k + dt / 2.6);
    this.leaves.forEach((l, i) => {
      const t = LP.clamp(this.k * 2 - i * 0.12);
      l.g.position.y = LP.lerp(-1.5, l.y, back(t));
      l.g.scale.setScalar(Math.max(0.05, t));
    });
    if (this.k >= 1) this.finish(game);
  }
  update(dt, t, game) {
    if (this.active) {
      this.bud.rotation.z = Math.sin(t * 2) * 0.07;
      if (!this.near(game, 3.4)) return;
      if (game.player.element === 'water') this.hit('water', game);
      else game.hint('beanstalk', '목마른 하늘콩이야! 물 슬라임이 물을 주면 하늘까지 자랄 거야.');
      return;
    }
    const e = back(Math.min(1, this.k * 1.15));
    this.stem.scale.set(0.3 + 0.7 * e, Math.max(0.02, e), 0.3 + 0.7 * e);
    if (this.k < 1 && this.b.level.time % 0.1 < dt) {
      game.particles.burst({
        pos: V(this.pos.x, this.pos.y + this.height * this.k, this.pos.z),
        colors: [0xb6f07a, 0xffffff, 0xff9ccf],
        count: 6,
        speed: 5,
        size: 0.18,
      });
    }
  }
}
