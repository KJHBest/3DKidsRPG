// 화산섬의 살아 있는 풍경: 물레망치, 나는 아기 용, 거북 발판, 연기, 용암 위 발판 무늬
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { getMat, glowSprite } from '../../gfx/materials.js';
import { group } from './place.js';
import { smokeColumn } from './fx.js';
import { tripHammer } from './models/village.js';
import { babyDragon, rockTurtle, lavaFish } from './models/creatures.js';
import { VOL } from './layout.js';

/** 모루 양옆의 물레망치 둘. 모루를 밟을 때마다 땅! 내려친다. 반환: 치기 함수 */
export function tripHammers(b) {
  const h = tripHammer();
  const arms = [];
  for (const [x, z, ry, s] of [
    [-9.6, 78.5, 2.5, 1.35],
    [9.6, 89.5, -0.6, 1.35],
  ]) {
    const y = b.heightAt(x, z) ?? 5;
    b.add(LP.place(h.frame.clone(), { x, y, z, ry, s }));
    const g = new THREE.Group();
    const arm = b.mesh(h.arm);
    g.position.set(x, y, z);
    g.rotation.y = ry;
    g.scale.setScalar(s);
    arm.position.y = 4.1;
    g.add(arm);
    arms.push({ arm, k: 1, phase: x });
    b.object(g, null, { cull: 130 });
  }
  b.animate((dt, t) => {
    for (const a of arms) {
      a.k = Math.min(1, a.k + dt * 2.2);
      const idle = 0.32 + Math.sin(t * 1.6 + a.phase) * 0.1;
      const hit = a.k < 0.12 ? 1 - a.k / 0.12 : a.k < 0.4 ? 0 : (a.k - 0.4) / 0.6;
      a.arm.rotation.z = -idle * hit;
    }
  });
  return () => arms.forEach((a) => (a.k = 0));
}

/** 하늘을 도는 아기 용들. list: { x, y, z, r, s, speed, color, belly, phase } */
export function flyingDragons(b, list) {
  for (const o of list) {
    const d = babyDragon(o.color, o.belly);
    const g = group(b, [d.body]);
    const wings = [1, -1].map((s) => {
      const hinge = new THREE.Group();
      const m = b.mesh(d.wing);
      hinge.position.set(s * 0.6, 0.5, -0.1);
      hinge.scale.x = s;
      hinge.add(m);
      g.add(hinge);
      return m;
    });
    g.scale.setScalar(o.s ?? 1.4);
    g.rotation.order = 'YXZ';
    b.object(g, (dt, t) => {
      const a = t * (o.speed ?? 0.3) + (o.phase ?? 0);
      g.position.set(o.x + Math.sin(a) * o.r, o.y + Math.sin(a * 2.3) * 2, o.z + Math.cos(a) * o.r);
      g.rotation.set(-Math.cos(a * 2.3) * 0.15, a + Math.PI / 2, -0.28);
      wings.forEach((w) => (w.rotation.z = Math.sin(t * 7 + o.r) * 0.62 + 0.15));
    });
  }
}

/** 바위거북 발판: 두 곳을 오가며 지느러미를 젓는다 */
export function turtle(b, path, o = {}) {
  const r = o.r ?? 2.6;
  const model = rockTurtle(r);
  const mp = b.movingPlatform({ path, geo: model.shell, speed: o.speed ?? 3, wait: o.wait ?? 1.6, glow: 0xffa56a });
  mp.g.add(b.mesh(model.body));
  const fins = [];
  for (const [s, f] of [
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ]) {
    const hinge = new THREE.Group();
    const m = b.mesh(model.flipper);
    hinge.position.set(s * r * 0.72, -0.8, f * 1.4);
    hinge.scale.setScalar(f > 0 ? 1 : 0.7);
    hinge.rotation.y = s > 0 ? -f * 0.45 : Math.PI + f * 0.45;
    hinge.add(m);
    mp.g.add(hinge);
    fins.push(m);
  }
  const a = path[0];
  const c = path[path.length - 1];
  mp.g.rotation.y = Math.atan2(c[0] - a[0], c[2] - a[2]);
  b.animate((dt, t) => {
    if (mp.g.visible) fins.forEach((m, i) => (m.rotation.z = Math.sin(t * 3.2 + (i > 1 ? 1 : 0)) * 0.38));
  });
  return mp;
}

/** 용암에서 포물선으로 뛰는 물고기들 */
export function jumpingFish(b, list) {
  const geo = lavaFish();
  list.forEach(([x, y, z, s = 1, len = 5, h = 3], i) => {
    const m = b.mesh(geo);
    m.scale.setScalar(s);
    m.position.set(x, y, z);
    b.object(
      m,
      (dt, t, game) => {
        const k = ((t + i * 1.7) % (3.4 + i * 0.6)) / 1.3;
        const on = k < 1;
        if (on !== m.userData.on && m.position.distanceToSquared(game.player.pos) < 2000) {
          const pos = new THREE.Vector3(x + (on ? -0.5 : 0.5) * len, y + 0.2, z);
          game.particles.burst({
            pos,
            colors: [0xffd070, 0xff7a2a],
            count: 12,
            speed: 5,
            up: 0.8,
            size: 0.17,
            glow: 1.6,
          });
        }
        m.userData.on = on;
        m.scale.setScalar(on ? s : 0.001);
        if (!on) return;
        m.position.set(x + (k - 0.5) * len, y - 0.6 + Math.sin(k * Math.PI) * h, z);
        m.rotation.z = Math.cos(k * Math.PI) * 1.1;
      },
      { cull: 110 },
    );
  });
}

/** 분화구에서 피어오르는 커다란 연기와 불빛 */
export function craterSmoke(b) {
  const g = new THREE.Group();
  g.position.set(VOL.cx, VOL.top, VOL.cz);
  const smoke = smokeColumn({ n: 11, h: 74, r: 9, size: 8.5, speed: 0.03, lean: 34, color: 0x8d7fd0, top: 0xffc2b4 });
  smoke.position.y = 16;
  smoke.castShadow = smoke.receiveShadow = false;
  const halo = glowSprite(0xff8a4a, 74, 0.34);
  halo.position.y = 10;
  g.add(smoke, halo);
  b.object(g, (dt, t) => {
    smoke.userData.tick(t);
    halo.material.opacity = 0.3 + Math.sin(t * 0.9) * 0.05;
  });
}

/** 불 슬라임이 용암 위에 떠 있을 때 발밑에 식은 바위 판과 밝은 고리를 보여 준다 */
export function lavaRaft(b) {
  const g = new THREE.Group();
  const plate = LP.merge([
    LP.cyl(1.25, 1.35, 0.1, 9, 0x3a2f5c, { jitter: 0.12 }),
    LP.cyl(0.95, 1.05, 0.05, 9, 0x5a4a86).translate(0, 0.08, 0),
  ]);
  const ringGeo = LP.paint(new THREE.TorusGeometry(1.5, 0.09, 4, 18).rotateX(Math.PI / 2), 0xffd884);
  const disc = new THREE.Mesh(plate, getMat('std'));
  const wave = new THREE.Mesh(ringGeo, getMat('glow'));
  g.add(disc, wave);
  g.visible = false;
  b.object(g, (dt, t, game) => {
    const p = game.player;
    const on = p.floating?.type === 'lava' && p.element === 'fire' && !p.vehicle;
    g.visible = on;
    if (!on) return;
    g.position.set(p.pos.x, p.floating.y + 0.06, p.pos.z);
    disc.rotation.y = t * 0.4;
    const k = (t * 0.9) % 1;
    wave.scale.set(0.9 + k * 0.5, 1 - k * 0.8, 0.9 + k * 0.5);
  });
}
