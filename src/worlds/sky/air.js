// 하늘의 규칙: 떨어지면 방울이 곧장 데려오기, 달나라의 가벼운 공기
import * as THREE from 'three';
import { LOWG, SEA } from './map.js';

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
    const ground = b.heightAt(x, z);
    if (ground != null && ground < y + 1.5) return;
    const under = ground != null; // 섬 바위 밑으로 빠졌다
    const nearLand = around.some(([ax, az]) => {
      const h = b.heightAt(x + ax, z + az);
      return h != null && h < y;
    });
    const lost = p.vel.y < -11 && y < last - 7 && !nearLand;
    if ((under && y < ground - 3) || lost || y < -9) b.level.killY = y + 1;
  });
}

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
