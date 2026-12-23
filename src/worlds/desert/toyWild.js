// 사막만의 놀이 ⑤: 돌아다니는 모래 회오리, 다가가면 사라지는 신기루, 나를 쳐다보는 석상
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { Spring, Toy, clamp, damp, wrap } from '../../world/toys/kit.js';
import { guardian } from './propsStatues.js';
import { C } from './geo.js';

/** 소용돌이 깔때기: 비스듬히 감긴 띠 세 줄 */
function funnel(h, r0, r1) {
  const v = [];
  const uv = [];
  const n = 60;
  for (let q = 0; q < 3; q++) {
    const at = (i, k) => {
      const t = i / n;
      const a = t * 13 + (q / 3) * 6.283;
      const r = LP.lerp(r0, r1, t * t * 0.7 + t * 0.3);
      return [Math.cos(a) * r, t * h + k * h * 0.075, Math.sin(a) * r];
    };
    for (let i = 0; i < n; i++) {
      for (const [d, k] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 0],
        [1, 1],
        [0, 1],
      ]) {
        v.push(...at(i + d, k));
        uv.push((i + d) / n, k);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

/** 모래 회오리: 길을 따라 돌아다닌다. 들어가면 빙글빙글 떠올랐다가 휙 날아간다 */
class DustDevil {
  constructor(b, o) {
    this.b = b;
    this.o = { h: 11, r: 2.6, speed: 3.4, ...o };
    this.path = LP.curve([...o.path, o.path[0]], 3);
    this.d = (o.phase ?? 0) * this.path.length;
    this.g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({
      color: o.color ?? 0xffe9c4,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.mesh = new THREE.Mesh(funnel(this.o.h, 0.5, this.o.r * 1.25), mat);
    this.mesh.renderOrder = 2;
    this.g.add(this.mesh);
    b.level.scene.add(this.g);
    this.pos = this.g.position;
    this.cull = true;
    this.size = this.o.h;
    this.mark = { icon: 'ride', label: '모래 회오리' };
    this.rides = 0;
    this.inside = 0;
    this.cool = 0;
    this.step(0.016, b.game);
  }
  step(dt, game) {
    this.d = (this.d + (dt * this.o.speed) / 3) % (this.path.length - 1);
    const i = Math.floor(this.d);
    const k = this.d - i;
    const [ax, az] = this.path[i];
    const [bx, bz] = this.path[i + 1];
    const x = LP.lerp(ax, bx, k);
    const z = LP.lerp(az, bz, k);
    this.pos.set(x, this.b.heightAt(x, z) ?? 0, z);
    this.cool -= dt;
    const p = game?.player;
    if (!p || p.state !== 'play' || p.mounted || p.vehicle || this.cool > 0) return;
    const dx = p.pos.x - x;
    const dz = p.pos.z - z;
    const up = p.pos.y - this.pos.y;
    if (Math.hypot(dx, dz) > this.o.r || up < -1 || up > this.o.h) {
      this.inside = 0;
      return;
    }
    if (!this.inside) {
      game.audio.sfx('whoosh');
      game.hint('devil', '모래 회오리다! 빙글빙글 하늘로!');
    }
    this.inside += dt;
    // 가운데로 끌어당기며 돌리고, 꼭대기에서 휙 던져 준다
    p.vel.x += (-dx * 9 - dz * 22) * dt;
    p.vel.z += (-dz * 9 + dx * 22) * dt;
    p.vel.y = Math.min(8.5, p.vel.y + 80 * dt);
    p.jumps = 1;
    p.launched = true;
    if (up < this.o.h - 1.5) return;
    this.cool = 1.6;
    this.inside = 0;
    p.launch(13);
    game.audio.sfx('jump');
    this.rides++;
    if (this.rides === 1) this.b.toy.kit.coins(p.pos, this.o.coins ?? 6);
    this.o.onRide?.(game, this);
  }
  update(dt, t, game) {
    this.mesh.rotation.y = -t * 5.5;
    this.mesh.rotation.x = Math.sin(t * 1.4) * 0.07;
    this.mesh.rotation.z = Math.cos(t * 1.1) * 0.07;
    if (Math.random() < dt * 14) {
      game.particles.burst({
        pos: this.pos,
        colors: [0xffe9c4, 0xf2c48a],
        count: 2,
        radius: 1.5,
        speed: 4,
        up: 0.9,
        size: 0.24,
        gravity: 2,
        life: 1,
      });
    }
  }
}
export const dustDevil = (b, o) => b.entity(new DustDevil(b, o));

// ───────────────────────── 신기루 ─────────────────────────
const mirageGeo = () => {
  const parts = [LP.cyl(3.4, 3.8, 0.1, 18, 0x6fe8ee)];
  for (const [x, z, h] of [
    [-2.8, -1.8, 5.2],
    [2.9, -1.2, 4.2],
    [0.6, -3, 6],
  ])
    parts.push(LP.place(LP.palm({ h, seed: h | 0, leaf: 0x7fe8c0, leafTop: 0xd4ffd8, trunk: 0xe0b0d8 }), { x, z }));
  parts.push(LP.place(LP.ico(1, 1, 0xffb0dc).scale(1.4, 0.9, 1.4), { y: 0.7, z: 0.4 }));
  return LP.merge(parts);
};
/** 멀리서만 보이는 신기루. 다가가면 스르르 사라지고 코인을 남긴 뒤 다음 자리에 나타난다 */
class Mirage extends Toy {
  constructor(kit, o) {
    super(kit, { ...o, x: o.spots[0][0], z: o.spots[0][1], y: 0 }, { size: 9 });
    this.always = true;
    this.body = this.part(kit.geo('mirage', mirageGeo), 'glass');
    this.body.world = true;
    this.i = 0;
    this.k = 0;
    this.gone = 0;
    this.seenBy = 0;
    this.spot();
  }
  spot() {
    const [x, z] = this.o.spots[this.i];
    this.pos.set(x, this.kit.ground(x, z) ?? 0, z);
  }
  sim(dt, game) {
    const p = game.player;
    const d = this.flat(p.pos);
    if (this.gone > 0) {
      this.gone -= dt;
      if (this.gone <= 0) {
        this.i = (this.i + 1) % this.o.spots.length;
        this.spot();
      }
      return;
    }
    if (d > 8 || p.mounted || this.k < 0.5) return;
    this.gone = 2.2;
    this.seenBy++;
    game.audio.sfx('warp');
    this.kit.puff(this.pos.clone().setY(this.pos.y + 2), [0x9ff0ff, 0xffd0f0, 0xffffff], 34, {
      radius: 3,
      speed: 5,
      gravity: 1.5,
      glow: 1.5,
    });
    this.kit.coins(this.pos.clone().setY(this.pos.y + 1), 3);
    const left = this.o.need - this.seenBy;
    if (left > 0) game.toast(`앗, 신기루였어! 저쪽에 또 보여! (${this.seenBy}/${this.o.need})`);
    else if (left === 0) {
      game.toast('신기루를 다 쫓아냈어! 눈이 정말 좋은걸?');
      this.finish(game, { coins: 10, pos: p.pos });
    }
  }
  draw(dt, t) {
    this.k = damp(this.k, this.gone > 0 ? 0 : 1, this.gone > 0 ? 7 : 1.6, dt);
    const w = Math.sin(t * 2.4) * 0.05;
    this.body.p.set(this.pos.x, this.pos.y + 0.4 + w * 2, this.pos.z);
    this.body.s.set(this.k * (1 + w), Math.max(0.001, this.k * (1 - w * 1.4)), this.k * (1 + w));
    this.body.sync();
  }
}
export function mirage(b, o) {
  const { kit } = b.toy;
  kit.boot();
  return kit.add(new Mirage(kit, { need: 4, ...o }));
}

// ───────────────────────── 쳐다보는 석상 ─────────────────────────
class Watcher extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 3.4, aimY: 1.4 });
    this.reacts = ['bump', 'fire', 'water', 'ice'];
    this.active = true;
    this.reach = 1.8;
    this.body = this.part(kit.geo('watch-' + (o.gold ? 1 : 0), () => guardian({ seed: 3, gold: o.gold })));
    this.part(
      kit.geo('watch-base', () => LP.bevelBox(2.6, 0.5, 2.6, 0.12, C.stoneLo, { up: C.stoneHi })),
      'std',
      { y: -0.35 },
    );
    this.solid(new THREE.CylinderGeometry(0.9, 1.15, 3.2, 9).translate(0, 1.6, 0));
    this.w = new Spring(150, 6);
    this.a = 0;
    this.cool = 0;
  }
  onContact(p) {
    if (this.kit.speed > 2.5) this.hop(p.game);
  }
  hit(el, game) {
    this.hop(game);
  }
  hop(game) {
    if (this.cool > 0) return;
    this.cool = 0.8;
    this.w.v = 5;
    game.audio.sfx('squeak', { v: 0.7 });
    this.kit.puff(this.toWorld(0, 2.6, 0), [0xffe066, 0xffffff], 10);
    this.finish(game, { coins: this.o.coins ?? 2, again: 0 });
  }
  sim(dt, game) {
    this.cool -= dt;
    if (this.flat(game.player.pos) < 7) this.tip(game, 'watcher', '어라? 석상이 자꾸 나를 쳐다봐!');
  }
  draw(dt, t, game) {
    const p = game.player.pos;
    const near = this.flat(p) < 24;
    const want = near ? clamp(wrap(Math.atan2(p.x - this.pos.x, p.z - this.pos.z) - this.ry), -2.6, 2.6) : 0;
    this.a = damp(this.a, want, 4, dt);
    const springy = this.w.step(dt);
    if (Math.abs(this.a - this.body.r.y) < 0.003 && !springy) return;
    this.body.r.y = this.a;
    this.body.p.y = 0.12 + Math.max(0, this.w.x) * 2.2;
    this.body.s.set(1 - this.w.x * 0.3, 1 + this.w.x * 0.5, 1 - this.w.x * 0.3);
    this.body.sync();
  }
}
export function watchers(b, list) {
  const { kit } = b.toy;
  kit.boot();
  return list.map((o) => kit.add(new Watcher(kit, kit.at(o))));
}
