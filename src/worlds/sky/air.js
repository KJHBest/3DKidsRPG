// 하늘의 규칙: 떨어지면 방울이 곧장 데려오기, 달나라의 가벼운 공기
import * as THREE from 'three';
import { ISLES, LOWG, SEA } from './map.js';

/** 발아래에 섬이 없는 채로 떨어지면 추락 높이를 끌어올려 바로 방울에 태운다 */
export function catchFalls(b) {
  const around = [
    [14, 0],
    [-14, 0],
    [0, 14],
    [0, -14],
  ];
  let last = 0;
  b.animate((dt, t, game) => {
    const p = game.player;
    const { x, y, z } = p.pos;
    if (p.onGround) last = y;
    b.level.killY = SEA + 6;
    if (p.state !== 'play' || p.onGround || p.mounted || p.vehicle) return;
    // 머리 위에 뜬 바위가 있어도 발밑에 땅이 있으면 떨어지는 중이 아니다
    let ground = null;
    for (const land of b.terrains) {
      const h = land.at(x, z);
      if (h == null) continue;
      if (h < y + 1.5) return;
      ground = ground == null ? h : Math.min(ground, h);
    }
    const under = ground != null; // 섬 바위 밑으로 빠졌다
    const nearLand = around.some(([ax, az]) => {
      const h = b.heightAt(x + ax, z + az);
      return h != null && h < y;
    });
    const lost = p.vel.y < -11 && y < last - 7 && !nearLand;
    if ((under && y < ground - 3) || lost || y < -9) b.level.killY = y + 1;
  });
}

/** 방울에 실려 돌아오면 섬 가운데를 바라보게 돌리고, 누르고 있던 방향키를 잠깐 잊어서 또 떨어지지 않게 한다 */
export class SafeLanding {
  constructor() {
    this.cull = false;
    this.pos = new THREE.Vector3();
    this.hold = 0;
  }
  update() {}
  step(dt, game) {
    const p = game.player;
    if (p.state === 'bubble') {
      const q = p.bubble;
      if (q && this.trip !== q) {
        this.trip = q;
        const near = Object.values(ISLES).sort((a, b) => far(a, q.to) - far(b, q.to))[0];
        q.yaw ??= Math.atan2(-(near.x - q.to.x), -(near.z - q.to.z));
      }
      this.hold = HOLD;
      return;
    }
    if (this.hold <= 0 || p.state !== 'play' || p.mounted) return;
    this.hold -= dt;
    p.vel.x = p.vel.z = 0;
  }
}
const HOLD = 0.6;
const far = (s, q) => Math.hypot(s.x - q.x, s.z - q.z) - s.rx + Math.abs(s.y - q.y) * 0.5;

/** 달나라: 뜬 동안 중력을 덜어 준다. 붕~ 높이 뛰고 천천히 내려온다 */
export class MoonAir {
  constructor(b) {
    this.pos = new THREE.Vector3(LOWG.x, 16, LOWG.z);
    this.cull = false;
    this.k = 0;
    this.was = null;
  }
  inside(p) {
    return p.y > 6 && p.y < 62 && Math.hypot(p.x - LOWG.x, p.z - LOWG.z) < LOWG.r;
  }
  update() {}
  step(dt, game) {
    const p = game.player;
    const free = p.state === 'play' && !p.mounted && !p.vehicle && !p.onGround && this.inside(p.pos);
    if (!free) {
      this.was = null;
      if (p.onGround && !this.inside(p.pos)) this.told = false;
      return;
    }
    if (this.was != null) {
      const fell = this.was - p.vel.y;
      if (fell > 0 && fell < 3) p.externalV.y += fell * 0.62;
    }
    this.was = p.vel.y + p.externalV.y;
    if (!this.told && p.vel.y > 4) {
      this.told = true;
      game.hint('moon', '달나라는 몸이 가벼워! 붕붕 높이 뛰어 봐.');
    }
  }
}
