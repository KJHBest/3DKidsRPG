// 3인칭 추적 카메라: 드래그 회전, 이동방향 자동 정렬, 지형 충돌 회피, 연출(cinematic)
import * as THREE from 'three';

const _t = new THREE.Vector3();
const _d = new THREE.Vector3();
const _o = new THREE.Vector3();
const _side = new THREE.Vector3();
const _want = new THREE.Vector3();
const _q = new THREE.Quaternion();
const LOOK_UP = 1.1;
const BODY = 0.42; // 카메라 몸통 반지름: 이만큼은 늘 벽과 땅에서 떨어진다
const STATIC = { staticOnly: true };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const ease = (k) => k * k * (3 - 2 * k);
const { clamp } = THREE.MathUtils;

export class CameraRig {
  constructor() {
    this.cam = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 900);
    this.yaw = 0;
    this.pitch = 0.42;
    this.dist = 9.8;
    this.curDist = 9.8;
    this.rideDist = 0;
    this.target = new THREE.Vector3();
    this.manual = 0;
    this.shake = 0;
    this.cine = null;
    this.blend = null;
    this.speed = 1;
    this.fovKick = 0;
  }
  snap(player, physics = null) {
    this.target.copy(player.pos);
    this.curDist = this.dist;
    this.cine = null;
    this.blend = null;
    this.update(0, player, null, physics);
  }
  /** 연출: {pos:Vector3, look:Vector3, time:sec, onEnd} — 카메라를 부드럽게 옮겨 보여주고 복귀 */
  cinematic(c) {
    this.cine = { t: 0, ...c, from: this.cam.position.clone(), fromLook: this.target.clone() };
  }
  update(dt, player, input, physics) {
    if (this.cine) return this._cine(dt);
    this._steer(dt, player, input);
    this._follow(dt, player);
    this._place(dt, physics);
    if (this.blend) this._blendBack(dt);
    this._fov(dt, player);
  }

  _cine(dt) {
    const c = this.cine;
    c.t += dt;
    const e = ease(Math.min(1, c.t / Math.min(1.1, c.time * 0.4)));
    this.cam.position.lerpVectors(c.from, c.pos, e);
    this.cam.lookAt(_t.lerpVectors(c.fromLook, c.look, e));
    if (c.t < c.time) return;
    this.cine = null;
    this.blend = { t: 0, pos: this.cam.position.clone(), quat: this.cam.quaternion.clone() };
    c.onEnd?.();
  }
  /** 손으로 돌리기 + 이동방향 자동 정렬 */
  _steer(dt, player, input) {
    if (input && (input.lookX || input.lookY)) {
      this.yaw -= input.lookX * 0.0052 * this.speed;
      this.pitch += input.lookY * 0.0036 * this.speed;
      this.manual = 1.6;
    }
    if (input?.zoom) this.dist = clamp(this.dist + input.zoom * 0.9, 5, 17);
    this.pitch = clamp(this.pitch, -0.12, 1.25);
    this.manual = Math.max(0, this.manual - dt);

    const rc = player.mounted?.cam ?? player.vehicle?.cam; // 놀이기구별 카메라 {dist,pitch,follow}
    const extra = rc?.dist ? rc.dist - this.dist : 0;
    this.rideDist += (extra - this.rideDist) * Math.min(1, dt * 2);

    const sp = Math.hypot(player.vel.x, player.vel.z);
    if (this.manual || sp <= 2) return;
    // 이동방향으로 천천히 정렬 (뒤로 달릴 땐 약하게)
    const diff = wrap(Math.atan2(-player.vel.x, -player.vel.z) - this.yaw);
    const pull = Math.max(0, Math.cos(diff * 0.55)) * Math.min(1, sp / 8);
    this.yaw += diff * Math.min(1, dt * (rc?.follow ?? 1.25)) * pull;
    this.pitch += ((rc?.pitch ?? 0.42) - this.pitch) * Math.min(1, dt * 0.5);
  }
  _follow(dt, player) {
    const p = player.pos;
    const k = dt ? 1 - Math.exp(-dt * 11) : 1;
    const ky = dt ? 1 - Math.exp(-dt * (player.onGround ? 7 : 4)) : 1;
    this.target.x += (p.x - this.target.x) * k;
    this.target.z += (p.z - this.target.z) * k;
    this.target.y += (p.y - this.target.y) * (Math.abs(p.y - this.target.y) > 4 ? k : ky);
  }
  /** 슬라임에서 카메라 자리까지 막힘없이 물러날 수 있는 거리. 양옆 광선도 함께 보아 모서리에 파묻히지 않게 한다 */
  _room(physics, full) {
    let want = full;
    const hit = physics.raycast(_t, _d, full + 0.5, STATIC);
    if (hit) want = Math.max(2.2, hit.distance - 0.5);
    _side.set(_d.z, 0, -_d.x).normalize();
    for (const s of [-0.7, 0.7]) {
      // 시작점은 슬라임 바로 위라 비어 있고, 끝점만 옆으로 벌린다
      _want.copy(_d).multiplyScalar(want).addScaledVector(_side, s);
      const far = _want.length();
      const h = physics.raycast(_o.copy(_t), _want.divideScalar(far), far, STATIC);
      if (h) want = Math.max(2.2, Math.min(want, h.distance + 0.6)); // 옆 벽은 살짝만 당긴다
    }
    return want;
  }
  _place(dt, physics) {
    _t.copy(this.target);
    _t.y += 1.15;
    const cp = Math.cos(this.pitch);
    _d.set(Math.sin(this.yaw) * cp, Math.sin(this.pitch), Math.cos(this.yaw) * cp);
    const full = this.dist + this.rideDist;
    const want = physics ? this._room(physics, full) : full;
    const rate = want < this.curDist ? dt * 14 : dt * 2.5;
    this.curDist += (want - this.curDist) * (dt ? Math.min(1, rate) : 1);
    _want.copy(_t).addScaledVector(_d, this.curDist);
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt * 1.6);
      const s = this.shake * this.shake * 0.7;
      _want.x += (Math.random() - 0.5) * s;
      _want.y += (Math.random() - 0.5) * s;
    }
    if (physics) this._clear(physics);
    // 슬라임을 화면 중앙보다 조금 아래에 두어 하늘과 랜드마크가 보이게 한다
    this.cam.position.copy(_want);
    _t.y += LOOK_UP * clamp((this.curDist - 2.5) / 6, 0, 1);
    this.cam.lookAt(_t);
  }
  /** 내리막·모서리에서 땅과 벽 속으로 들어가지 않게 자리(_want)를 밀어낸다 */
  _clear(physics) {
    if (this.curDist > 3) {
      const top = _o.copy(_want);
      top.y += 1.2;
      const g = physics.raycast(top, DOWN, 2, STATIC);
      if (g) _want.y = Math.max(_want.y, g.point.y + 0.8);
    }
    physics.pushStatic(_want, BODY);
  }
  _blendBack(dt) {
    const b = this.blend;
    b.t += dt / 0.6;
    const k = Math.min(1, b.t);
    const e = ease(k);
    this.cam.position.lerpVectors(b.pos, this.cam.position, e);
    this.cam.quaternion.slerpQuaternions(b.quat, _q.copy(this.cam.quaternion), e);
    if (k >= 1) this.blend = null;
  }
  _fov(dt, player) {
    const sp = Math.hypot(player.vel.x, player.vel.z);
    const kick = sp > 9 ? Math.min(13, 5 + (sp - 9) * 0.5) : 0;
    this.fovKick += (kick - this.fovKick) * Math.min(1, dt * 4);
    const portrait = this.cam.aspect < 0.8 ? 14 : 0;
    const fov = 55 + this.fovKick + portrait;
    if (Math.abs(fov - this.cam.fov) <= 0.05) return;
    this.cam.fov = fov;
    this.cam.updateProjectionMatrix();
  }
}
const DOWN = new THREE.Vector3(0, -1, 0);
