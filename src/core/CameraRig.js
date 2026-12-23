// 3인칭 추적 카메라: 드래그 회전, 이동방향 자동 정렬, 지형 충돌 회피, 연출(cinematic)
import * as THREE from 'three';
const _t = new THREE.Vector3(), _d = new THREE.Vector3(), _want = new THREE.Vector3();
const DOWN = new THREE.Vector3(0, -1, 0), _q = new THREE.Quaternion(), LOOK_UP = 1.1;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export class CameraRig {
  constructor() {
    this.cam = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 900);
    this.yaw = 0; this.pitch = 0.42; this.dist = 9.8; this.curDist = 9.8; this.target = new THREE.Vector3(); this.manual = 0; this.shake = 0; this.cine = null; this.speed = 1;
    this.fovKick = 0;
  }
  snap(player, physics = null) { this.target.copy(player.pos); this.curDist = this.dist; this.cine = null; this.update(0, player, null, physics); }
  /** 연출: {pos:Vector3, look:Vector3, time:sec, onEnd} — 카메라를 부드럽게 옮겨 보여주고 복귀 */
  cinematic(c) { this.cine = { t: 0, ...c, from: this.cam.position.clone(), fromLook: this.target.clone() }; }
  update(dt, player, input, physics) {
    if (this.cine) {
      const c = this.cine; c.t += dt; const k = Math.min(1, c.t / Math.min(1.1, c.time * 0.4)), e = k * k * (3 - 2 * k);
      this.cam.position.lerpVectors(c.from, c.pos, e); this.cam.lookAt(_t.lerpVectors(c.fromLook, c.look, e));
      if (c.t >= c.time) { this.cine = null; this.blend = { t: 0, pos: this.cam.position.clone(), quat: this.cam.quaternion.clone() }; c.onEnd?.(); }
      return;
    }
    if (input && (input.lookX || input.lookY)) { this.yaw -= input.lookX * 0.0052 * this.speed; this.pitch += input.lookY * 0.0036 * this.speed; this.manual = 1.6; }
    if (input?.zoom) this.dist = THREE.MathUtils.clamp(this.dist + input.zoom * 0.9, 5, 17);
    this.pitch = THREE.MathUtils.clamp(this.pitch, -0.12, 1.25);
    this.manual = Math.max(0, this.manual - dt);
    const sp = Math.hypot(player.vel.x, player.vel.z), rc = player.mounted?.cam ?? player.vehicle?.cam; // 놀이기구별 카메라 {dist,pitch,follow}
    this.rideDist = (this.rideDist ?? 0) + ((rc?.dist ? rc.dist - this.dist : 0) - (this.rideDist ?? 0)) * Math.min(1, dt * 2); const dist0 = this.dist + this.rideDist;
    if (!this.manual && sp > 2) { // 이동방향으로 천천히 정렬 (뒤로 달릴 땐 약하게)
      const want = Math.atan2(-player.vel.x, -player.vel.z), diff = wrap(want - this.yaw);
      this.yaw += diff * Math.min(1, dt * (rc?.follow ?? 1.25)) * Math.max(0, Math.cos(diff * 0.55)) * Math.min(1, sp / 8);
      this.pitch += ((rc?.pitch ?? 0.42) - this.pitch) * Math.min(1, dt * 0.5);
    }
    const k = dt ? 1 - Math.exp(-dt * 11) : 1, ky = dt ? 1 - Math.exp(-dt * (player.onGround ? 7 : 4)) : 1;
    this.target.x += (player.pos.x - this.target.x) * k; this.target.z += (player.pos.z - this.target.z) * k;
    this.target.y += (player.pos.y - this.target.y) * (Math.abs(player.pos.y - this.target.y) > 4 ? k : ky);
    _t.copy(this.target); _t.y += 1.15;
    const cp = Math.cos(this.pitch);
    _d.set(Math.sin(this.yaw) * cp, Math.sin(this.pitch), Math.cos(this.yaw) * cp);
    let want = dist0;
    if (physics) { const h = physics.raycast(_t, _d, dist0 + 0.5, { staticOnly: true }); if (h) want = Math.max(2.2, h.distance - 0.5); }
    this.curDist += (want - this.curDist) * (want < this.curDist ? Math.min(1, dt * 14 || 1) : Math.min(1, dt * 2.5 || 1));
    _want.copy(_t).addScaledVector(_d, this.curDist);
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 1.6); const s = this.shake * this.shake * 0.7; _want.x += (Math.random() - 0.5) * s; _want.y += (Math.random() - 0.5) * s; }
    if (physics && this.curDist > 3) { const g = physics.raycast(_d.copy(_want).setY(_want.y + 1.2), DOWN, 2, { staticOnly: true }); if (g && g.distance < 2) _want.y = Math.max(_want.y, g.point.y + 0.8); } // 내리막에서 땅속으로 들어가지 않게
    // 슬라임을 화면 중앙보다 조금 아래에 두어 하늘과 랜드마크가 보이게 한다
    this.cam.position.copy(_want); _t.y += LOOK_UP * THREE.MathUtils.clamp((this.curDist - 2.5) / 6, 0, 1); this.cam.lookAt(_t);
    if (this.blend) { const b = this.blend; b.t += dt / 0.6; const k = Math.min(1, b.t), e = k * k * (3 - 2 * k); this.cam.position.lerpVectors(b.pos, this.cam.position, e); this.cam.quaternion.slerpQuaternions(b.quat, _q.copy(this.cam.quaternion), e); if (k >= 1) this.blend = null; }
    this.fovKick += ((sp > 9 ? Math.min(13, 5 + (sp - 9) * 0.5) : 0) - this.fovKick) * Math.min(1, dt * 4);
    const portrait = this.cam.aspect < 0.8 ? 14 : 0, fov = 55 + this.fovKick + portrait;
    if (Math.abs(fov - this.cam.fov) > 0.05) { this.cam.fov = fov; this.cam.updateProjectionMatrix(); }
  }
}
