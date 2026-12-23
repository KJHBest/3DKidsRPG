// 설원에 사는 것들: 말하는 펭귄, 스케이트 타는 펭귄, 물범, 굴뚝 연기, 랜턴 줄, 눈요정
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { penguin, seal } from './models/creatures.js';
import { lanternString } from './models/village.js';

const _v = new THREE.Vector3();
const { lerp } = LP;
const NEAR = 120;

/** 말하는 펭귄. 가까이 가면 말풍선을 띄운다 */
export class PenguinNpc {
  constructor(b, o) {
    this.o = o;
    this.pos = new THREE.Vector3(o.x, o.y ?? b.heightAt(o.x, o.z), o.z);
    this.g = new THREE.Group();
    this.g.add(b.mesh(penguin(o.look), 'std'));
    this.g.position.copy(this.pos);
    this.g.scale.setScalar(o.s ?? 1);
    this.ry = o.ry ?? 0;
    this.g.rotation.y = this.ry;
    this.near = false;
    this.cull = true;
    this.size = 2;
    this.mark = { icon: 'npc', label: o.name };
    b.scene.add(this.g);
    const at = new THREE.Object3D();
    at.position.copy(this.pos);
    const body = new THREE.CylinderGeometry(0.6, 0.6, 1.8, 8).translate(0, 0.9, 0);
    b.level.physics.addDynamic(body, at, { ghost: true });
    b.entity(this);
    this.cull = true;
  }
  update(dt, t, game) {
    const p = game.player.pos;
    const d = p.distanceTo(this.pos);
    const want = d < 8 ? Math.atan2(p.x - this.pos.x, p.z - this.pos.z) : this.ry;
    const turn = want - this.g.rotation.y;
    this.g.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 5);
    this.g.rotation.z = Math.sin(t * 5) * (d < 8 ? 0.12 : 0.04);
    this.g.position.y = this.pos.y + (d < 4 ? Math.abs(Math.sin(t * 6)) * 0.18 : 0);
    if (d < 3.6 && !this.near && !game.playing) {
      this.near = true;
      game.ui?.speech(this.o.name, this.o.lines, this);
      game.audio.sfx('talk');
    } else if (d > 5.2 && this.near) {
      this.near = false;
      game.ui?.speech(null, null, this);
    }
  }
}
/** 원을 그리며 스케이트 타는 펭귄 */
export function skater(b, o) {
  const m = b.mesh(penguin(o.look), 'std');
  m.scale.setScalar(o.s ?? 0.8);
  m.position.set(o.x, o.y, o.z);
  return b.object(
    m,
    (dt, t) => {
      const a = t * o.speed + o.phase;
      const r = o.r + Math.sin(t * 0.7 + o.phase) * 0.5;
      m.position.set(o.x + Math.cos(a) * r, o.y, o.z + Math.sin(a) * r);
      m.rotation.y = -a + (o.speed > 0 ? 0 : Math.PI);
      m.rotation.z = Math.sign(o.speed) * -0.22;
      m.rotation.x = Math.sin(t * 3 + o.phase) * 0.08;
    },
    { cull: NEAR },
  );
}
/** 제자리에서 뒤뚱거리거나 폴짝 뛰는 펭귄 */
export function waddler(b, o) {
  const m = b.mesh(penguin(o.look), 'std', o.cast ?? true);
  const y = o.y ?? b.heightAt(o.x, o.z);
  const ph = o.x * 1.7 + o.z;
  m.scale.setScalar(o.s ?? 0.9);
  m.position.set(o.x, y, o.z);
  return b.object(
    m,
    (dt, t) => {
      const k = (t * 0.6 + ph) % 4;
      const hop = k < 0.8 && k > 0 ? Math.abs(Math.sin(k * Math.PI * 2.5)) * 0.4 : 0;
      m.position.y = y + hop + (o.bob ? Math.sin(t * 1.1 + ph) * 0.12 : 0);
      m.rotation.z = Math.sin(t * 3.4 + ph) * 0.1;
      m.rotation.y = (o.ry ?? 0) + Math.sin(t * 0.5 + ph) * 0.5;
    },
    { cull: NEAR },
  );
}
/** 배로 미끄러지며 왕복하는 펭귄: from→to ([x,z]) */
export function bellySlider(b, from, to, speed = 0.16, look) {
  const m = b.mesh(penguin(look), 'std');
  m.scale.setScalar(0.85);
  m.position.set(from[0], b.heightAt(...from), from[1]);
  const face = Math.atan2(to[0] - from[0], to[1] - from[1]);
  return b.object(
    m,
    (dt, t) => {
      const c = (t * speed) % 2;
      const k = c < 1 ? c : 2 - c;
      const e = k * k * (3 - 2 * k);
      const x = lerp(from[0], to[0], e);
      const z = lerp(from[1], to[1], e);
      m.position.set(x, Math.max(0.05, b.heightAt(x, z) ?? 0) + 0.45, z);
      m.rotation.set(1.35, face + (c < 1 ? 0 : Math.PI), Math.sin(t * 6) * 0.1, 'YXZ');
    },
    { cull: NEAR },
  );
}
/** 숨 쉬며 졸고 있는 물범 */
export function sleepySeal(b, o) {
  const m = b.mesh(seal(), 'std');
  m.position.set(o.x, o.y ?? b.heightAt(o.x, o.z), o.z);
  m.rotation.y = o.ry ?? 0;
  m.scale.setScalar(o.s ?? 1);
  return b.object(
    m,
    (dt, t) => {
      m.rotation.z = Math.sin(t * 1.2 + o.x) * 0.07;
      m.scale.y = (o.s ?? 1) * (1 + Math.sin(t * 2 + o.x) * 0.04);
    },
    { cull: NEAR },
  );
}
/** 굴뚝 연기: 가까운 굴뚝만 */
export function chimneySmoke(b, spots) {
  let i = 0;
  b.animate((dt, t, game) => {
    if (Math.random() > dt * 14) return;
    const s = spots[i++ % spots.length];
    if (Math.hypot(game.player.pos.x - s[0], game.player.pos.z - s[2]) > 80) return;
    game.particles.burst({
      pos: _v.set(...s),
      colors: [0xcfc6ec, 0xe6def8],
      count: 1,
      radius: 0.15,
      speed: 0.5,
      vel: { x: 0.5, y: 1.6, z: 0 },
      gravity: 0.5,
      size: 0.45,
      grow: 2,
      life: 3,
      drag: 0.2,
    });
  });
}
/** 두 점 사이에 늘어진 랜턴 줄. 많이 걸리므로 다른 장식과 함께 한 덩어리로 합친다 */
export function lanternLine(b, a, c, sag) {
  const d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const len = Math.hypot(...d);
  const m = lanternString(len, sag ?? len * 0.09, Math.round(len / 2.4));
  const at = { x: a[0] + d[0] / 2, y: a[1] + d[1] / 2, z: a[2] + d[2] / 2, ry: Math.atan2(-d[2], d[0]) };
  b.prop(m.std, at, { collide: false, cast: false });
  b.prop(m.soft, at, { mat: 'softglow', collide: false });
}
/** 길동무 눈요정: 작은 빛 셋이 자리 주위를 맴돈다 */
export function snowSprites(b, spots, color = 0xdff6ff) {
  const geo = LP.ico(0.14, 0, color);
  for (const [x, z, h = 2] of spots) {
    const g = new THREE.Group();
    const ms = [0, 1, 2].map(() => {
      const m = b.mesh(geo, 'glow', false);
      g.add(m);
      return m;
    });
    g.position.set(x, (b.heightAt(x, z) ?? 0) + h, z);
    b.object(
      g,
      (dt, t) => {
        ms.forEach((m, i) => {
          const a = t * (0.7 + i * 0.25) + i * 2.1 + x;
          const r = 1.2 + i * 0.4;
          m.position.set(Math.cos(a) * r, Math.sin(t * 1.7 + i * 2) * 0.6, Math.sin(a) * r);
        });
      },
      { cull: 70 },
    );
  }
}
