// 스케이트와 자국: 호수 얼음 위에서는 점점 빨라지고 빛나는 줄이 남는다. 눈밭에는 발자국이 찍힌다
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import * as L from '../layout.js';

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _c = new THREE.Color();

/** 같은 무늬를 바닥에 차례로 찍고, 오래된 것부터 옅어지며 사라진다 */
class Stamps {
  constructor(b, geo, mat, n, life, fade = null) {
    this.fade = fade && new THREE.Color(fade);
    this.n = n;
    this.life = life;
    this.list = [];
    this.at = 0;
    this.mesh = new THREE.InstancedMesh(geo, mat, n);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.renderOrder = 2;
    b.object(this.mesh);
  }
  add(x, y, z, ry, sx, sz, color) {
    this.list[this.at] = { x, y, z, ry, sx, sz, color, t: 0 };
    this.at = (this.at + 1) % this.n;
  }
  update(dt) {
    let k = 0;
    for (const s of this.list) {
      if (!s || (s.t += dt) > this.life) continue;
      const a = Math.min(1, (this.life - s.t) / (this.life * 0.6));
      _m.compose(_p.set(s.x, s.y, s.z), _q.setFromEuler(_e.set(0, s.ry, 0)), _s.set(s.sx * (this.fade ? 1 : a), 1, s.sz));
      this.mesh.setMatrixAt(k, _m);
      if (this.fade) _c.set(s.color).lerp(this.fade, 1 - a);
      else _c.set(s.color).multiplyScalar(0.4 + a * 0.6);
      this.mesh.setColorAt(k, _c);
      k++;
    }
    this.mesh.count = k;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}
const quad = () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

/** 호수 얼음: 방향키를 누르고 있으면 걷기보다 훨씬 빠르게 미끄러진다 */
export class Skating {
  /** rough: 눈이 깔려 미끄러지지 않는 자리 [[x,z]...] (낚시 구멍 둘레) */
  constructor(b, rough = []) {
    const { LAKE } = L;
    const self = this;
    this.pos = new THREE.Vector3(LAKE.x, LAKE.y, LAKE.z);
    this.snowy = (x, z) => rough.some((q) => Math.hypot(x - q[0], z - q[1]) < 4.4);
    this.speed = 0;
    this.far = 0;
    const glow = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false });
    this.lines = new Stamps(b, quad(), glow, 150, 5);
    b.level.slips.push({
      y: LAKE.y,
      contains: (x, z) => self.on && L.dist(x, z, LAKE) < LAKE.r && !self.snowy(x, z),
    });
    b.entity(this);
  }
  step(dt, game) {
    const p = game.player;
    this.on = false;
    const { x, y, z } = p.pos;
    if (L.dist(x, z, L.LAKE) > L.LAKE.r - 1 || y > L.LAKE.y + 1.2) return;
    if (p.state !== 'play' || p.mounted || p.vehicle || !p.onGround) return;
    this.on = true;
    const v = Math.hypot(p.vel.x, p.vel.z);
    this.speed = v;
    if (v > 2.5 && v < 13.5) {
      // 가고 있는 쪽이 아니라 바라보는 쪽으로 밀어 줘야 방향을 바꾸기 쉽다
      const f = p.facing;
      const push = (v < 7.5 ? 5 : 14) * dt;
      if (
        (game.lastInput?.x || game.lastInput?.y || game.autopilot) &&
        Math.cos(f) * p.vel.z + Math.sin(f) * p.vel.x > 0 &&
        !this.snowy(x, z)
      ) {
        p.externalV.x += Math.sin(f) * push;
        p.externalV.z += Math.cos(f) * push;
      }
    }
    if (v > 11.5) game.hint('snow-skate', '우와, 쌩쌩! 얼음에 빛나는 줄이 그려져!');
  }
  update(dt, t, game) {
    const p = game.player.pos;
    this.lines.update(dt);
    if (!this.on || this.speed < 4) {
      this.last = null;
      return;
    }
    this.last ??= p.clone();
    const dx = p.x - this.last.x;
    const dz = p.z - this.last.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.5) return;
    this.far += d;
    const ry = Math.atan2(dx, dz);
    const color = _c.setHSL((this.far * 0.012) % 1, 0.75, 0.72).getHex();
    for (const s of [-0.22, 0.22]) {
      const x = (p.x + this.last.x) / 2 + Math.cos(ry) * s;
      const z = (p.z + this.last.z) / 2 - Math.sin(ry) * s;
      this.lines.add(x, L.LAKE.y + 0.05, z, ry, 0.13, d * 1.15, color);
    }
    this.last.copy(p);
    if (Math.random() < 0.3) game.particles.burst({ pos: p, colors: [0xffffff, 0xcdf6ff], count: 1, speed: 2, up: 0.6, size: 0.12, life: 0.5, gravity: -6 }); // prettier-ignore
  }
}
/** 눈 위는 파랗게, 온천은 발그레, 동굴은 진보라로 찍힌다 */
const tone = (p) => (L.dist(p.x, p.z, L.SPRING) < 30 ? 0xb8706c : L.dist(p.x, p.z, L.CAVE) < 29 ? 0x4a36a8 : 0x4f86ea);
/** 눈밭에 남는 말랑 발자국 */
export class Footprints {
  constructor(b) {
    this.b = b;
    // 가운데는 파랗게 눌리고 앞쪽 테두리는 하얗게 밀려난 자국. 20초 동안 남는다
    const dent = LP.paint(new THREE.CircleGeometry(0.5, 10).rotateX(-Math.PI / 2), 0xffffff, { jitter: 0 });
    const mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.5, depthWrite: false });
    this.prints = new Stamps(b, dent, mat, 190, 20, 0xc4d6fa);
    this.last = new THREE.Vector3(1e6, 0, 0);
    b.entity(this);
  }
  update(dt, t, game) {
    this.prints.update(dt);
    const p = game.player;
    if (!p.onGround || p.ground || p.mounted || p.floating || p.vehicle || p.normal.y < 0.93) return;
    if (p.pos.distanceTo(this.last) < 1.05 || L.dist(p.pos.x, p.pos.z, L.LAKE) < L.LAKE.r) return;
    this.last.copy(p.pos);
    if (L.POOLS.some(([x, z, r]) => Math.hypot(p.pos.x - x, p.pos.z - z) < r + 0.6)) return;
    const y = this.b.heightAt(p.pos.x, p.pos.z);
    if (y == null || Math.abs(p.pos.y - p.radius - y) > 0.4) return;
    this.prints.add(p.pos.x, y + 0.06, p.pos.z, p.facing, 1.02, 0.86, tone(p.pos));
  }
}
