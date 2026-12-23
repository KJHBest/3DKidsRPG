// 먹구름 대왕의 표정과 움직임(매 프레임)
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { ELEMENTS } from '../../../player/Player.js';
import { BOSS_NAME, HP, PHASES } from './rules.js';
import { CloudFx } from './Fx.js';

const TAU = Math.PI * 2;
const _v = new THREE.Vector3();
const _s = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _c = new THREE.Color();
const _white = new THREE.Color(0xffffff);

export class CloudLook extends CloudFx {
  update(dt, t, game) {
    const pl = game.player,
      B = this.body,
      friend = this.state === 'friend' || this.state === 'sorry';
    this.scale += ((friend ? 0.36 : 1 - (HP - this.hp) * 0.05) - this.scale) * Math.min(1, dt * 3);
    this.sv += (-this.sq * 95 - this.sv * 7) * dt;
    this.sq += this.sv * dt;
    const wind = this.state === 'windup' || this.state === 'rollup' ? -0.2 * Math.min(1, this.t * 3) : 0,
      wob = this.state === 'sleep' ? Math.sin(t * 1.6) * 0.05 : Math.sin(t * 3.2) * 0.02,
      k = LP.clamp(this.sq * 0.35 + wind + wob, -0.5, 0.5);
    this.g.position.set(this.pos.x, this.pos.y + this.air, this.pos.z);
    this.g.scale.setScalar(this.scale);
    B.scale.set(1 - k * 0.55, 1 + k, 1 - k * 0.55);
    const want =
        this.state === 'sleep'
          ? 0
          : this.state === 'sorry'
            ? 0.35
            : Math.atan2(pl.pos.x - this.pos.x, pl.pos.z - this.pos.z),
      df = Math.atan2(Math.sin(want - this.g.rotation.y), Math.cos(want - this.g.rotation.y));
    if (this.state !== 'dizzy' && this.state !== 'air') this.g.rotation.y += df * Math.min(1, dt * 3.5);
    B.rotation.z =
      this.state === 'dizzy' ? Math.sin(t * 3.4) * 0.13 : this.state === 'rollup' ? Math.sin(t * 30) * 0.03 : 0;
    B.rotation.x = this.state === 'dizzy' ? Math.cos(t * 2.8) * 0.08 : 0;
    // 표정: 눈동자가 플레이어를 좇고 눈썹이 움직인다
    for (const p of this.pupils) {
      const h = p.userData.h;
      p.position.set(
        h.x + LP.clamp(df, -0.6, 0.6) * 0.2,
        h.y + LP.clamp((pl.pos.y - this.g.position.y - 1.5) * 0.05, -0.13, 0.13),
        h.z,
      );
      p.scale.y = t % 3.7 < 0.12 ? 0.1 : 1;
    }
    for (const b of this.brows) {
      b.rotation.z += (-b.userData.s * -this.browTo - b.rotation.z) * Math.min(1, dt * 9);
      b.position.y += ((this.browTo < 0 ? 2.72 : 2.5) - b.position.y) * Math.min(1, dt * 9);
    }
    this.crown.position.y = 3.05 + Math.abs(this.sq) * 0.5;
    if (friend) this.crown.rotation.z = -0.32;
    this.crown.rotation.y = Math.sin(t * 0.8) * 0.1;
    this.skin.color.lerp(_c.copy(this.tint ?? _white).multiplyScalar(friend ? 1.7 : 1), Math.min(1, dt * 4));
    this.skin.emissive.setScalar(this.state === 'hurt' && this.t < 0.5 ? 0.5 * (0.5 + 0.5 * Math.sin(t * 50)) : 0);
    // 갑옷 조각
    if (this.phase === 2) {
      this.armorG.rotation.y = Math.sin(t * 1.3) * 0.22;
      this.armorG.position.y = Math.sin(t * 2.6) * 0.12 + 0.1;
    }
    for (const m of this.armorSets[Math.min(2, this.phase)]) {
      if (!m.visible) continue;
      m.userData.k += ((m.userData.off ? 0 : 1) - m.userData.k) * Math.min(1, dt * 6);
      const q = Math.max(0.001, m.userData.k);
      m.scale.set(
        1 + (1 - q) * (m.userData.off ? 0.7 : -0.5),
        q * (this.phase === 1 ? 1 + Math.sin(t * 11 + m.id) * 0.1 : 1),
        1 + (1 - q) * (m.userData.off ? 0.7 : -0.5),
      );
      if (m.userData.off && q < 0.03) m.visible = false;
    }
    this.stars.visible = this.state === 'dizzy';
    if (this.stars.visible) this.stars.rotation.y = t * 4;
    if (this.fighting && this.phase === 1 && Math.random() < dt * 20)
      game.particles.burst({
        pos: _v.copy(this.aim),
        colors: ELEMENTS.fire.colors,
        count: 1,
        radius: 2.1,
        speed: 1,
        gravity: 6,
        size: 0.15,
        glow: 2,
      });
    if (this.state === 'sleep' && Math.random() < dt * 0.9)
      game.particles.burst({
        pos: _v.set(this.pos.x + 0.8, this.pos.y + 3.6, this.pos.z + 0.8),
        color: 0xe8e4ff,
        count: 1,
        speed: 0.4,
        gravity: 1.5,
        size: 0.3,
        life: 2.2,
        glow: 1.1,
      });
    // 착지 예고 원
    if (this.mark.visible) {
      const p = this.state === 'windup' ? Math.min(1, this.t / 0.4) : 1;
      this.mark.scale.setScalar(2.9 * p);
      this.mark.position.y = this.center.y + 0.07;
      this.markIn.scale.setScalar(this.state === 'air' ? Math.min(1, this.t / 1.25) : 0.3 + 0.1 * Math.sin(t * 14));
    }
    // 정답 코인 빛기둥
    const need = this.need,
      show = this.fighting && need && pl.element !== need;
    this.beam.visible = !!show;
    if (show) {
      const [x, z] = this.o.coins[need];
      this.beam.position.set(x, this.center.y, z);
      this.beam.material.uniforms.c.value.set(ELEMENTS[need].color);
      this.beam.material.uniforms.t.value = t;
    }
    this._drawAttacks(t);
    this.gauge.update(dt, t, game);
    if (this.fence.visible) this.fence.scale.y = 1 + Math.sin(t * 2) * 0.05;
    // 말풍선 정리: 시간이 지나거나, 친구가 된 뒤엔 가까울 때만
    if (this.sayT < 90 && this.sayT > 0 && (this.sayT -= dt) <= 0) game.ui?.speech(null, null, this);
    if (this.state === 'friend') {
      const near = pl.pos.distanceTo(this.pos) < 4;
      if (near && !this.near)
        game.ui?.speech(BOSS_NAME, ['와줘서 고마워! 우리 이제 친구지?', '무지개 문을 열어 뒀어. 또 놀러 와!'], this);
      if (!near && this.near !== false && this.t > 2.5) game.ui?.speech(null, null, this);
      this.near = near || (this.t < 2.5 ? undefined : false);
      if (Math.floor(t * 0.7) !== Math.floor((t - dt) * 0.7)) this.sv = 4;
    }
  }
  _drawAttacks(t) {
    let n = 0;
    const col = _c.set(PHASES[Math.min(2, this.phase)].wave);
    this.waveMesh.material.color.copy(col);
    this.waveMesh.material.emissive.copy(col);
    for (const w of this.waves)
      for (let i = 0; i < 36 && n < 72; i++) {
        const a = (i / 36) * TAU,
          x = w.x + Math.cos(a) * w.r,
          z = w.z + Math.sin(a) * w.r;
        if (Math.hypot(x - this.center.x, z - this.center.z) > this.R - 0.4) continue;
        const s =
          (1.05 + Math.sin(i * 2.3 + t * 12) * 0.22) *
          Math.min(1, (w.max + 0.5 - w.r) / 3) *
          (0.6 + Math.min(1, w.r / 9) * 0.7);
        this.waveMesh.setMatrixAt(
          n++,
          _m.compose(_v.set(x, this.center.y + 0.2, z), _q.identity(), _s.set(s, s * 1.1, s)),
        );
      }
    this.waveMesh.count = n;
    this.waveMesh.instanceMatrix.needsUpdate = true;
    for (const b of this.balls) {
      b.m.position.set(b.x, this.center.y + 0.72 + Math.abs(Math.sin(b.t * 4)) * 0.35, b.z);
      b.m.rotation.set(0, b.a, 0);
      b.m.rotateX(((b.t * 1.2) % 0.5) - 0.25);
    }
  }
}
