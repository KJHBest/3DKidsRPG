// 고래 푸우와 눈보라: 얼음 자물쇠 셋이 녹으면 눈을 뜨고, 물보라를 뿜어 눈보라 벽을 걷는다
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { U } from '../../../gfx/materials.js';
import { whaleEye, whalePoint } from '../models/whale.js';

const _v = new THREE.Vector3();
const Z_SHAPE = [[-0.5, 0.6], [0.5, 0.6], [0.5, 0.36], [-0.12, -0.36], [0.5, -0.36], [0.5, -0.6], [-0.5, -0.6], [-0.5, -0.36], [0.12, 0.36], [-0.5, 0.36]]; // prettier-ignore

/** 잠든 고래의 표정. id 신호를 need 번 받으면 깨어난다 */
export class SleepingWhale {
  constructor(b, z, { id = 'poo', need = 3, onWake } = {}) {
    Object.assign(this, { z, id, need, onWake });
    this.got = 0;
    this.awake = 0;
    this.blink = 3;
    this.eyes = [];
    const E = whaleEye();
    for (const s of [1, -1]) {
      const p = whalePoint(0.865, s * 1.2, -0.75);
      const g = new THREE.Group();
      g.position.set(p.x, p.y, z + p.z);
      g.rotation.set(0, s > 0 ? 0.32 : Math.PI - 0.32, 0.45 * s);
      g.scale.setScalar(1.55);
      const ball = b.mesh(E.ball, 'softglow', false);
      const lid = b.mesh(E.lid, 'std', false);
      const lash = b.mesh(E.lash, 'std', false);
      ball.visible = false;
      g.add(ball, lid, lash);
      b.object(g);
      this.eyes.push({ ball, lid, lash });
    }
    this.hole = whalePoint(0.72, 0, 0).add(new THREE.Vector3(0, 0, z));
    const nose = whalePoint(0.97, 0.4, 0);
    this.nose = new THREE.Vector3(nose.x, nose.y + 2, z + 4);
    const zed = LP.extrude(Z_SHAPE, 0.22, 0xf3ecff);
    this.zs = [0, 1, 2].map(() => b.object(b.mesh(zed, 'softglow', false)));
    /** 지도에 보이는 자리 */
    this.pos = this.hole.clone();
    this.mark = { icon: 'star', label: '고래 푸우' };
  }
  signal(game) {
    if (this.awake) return;
    this.got++;
    game.level.progress('whale');
    if (this.got >= this.need) return this.wake(game);
    this.twitch = 1;
    game.toast(`푸우가 꿈틀! 얼음 자물쇠가 ${this.need - this.got}개 남았어.`);
  }
  spout(game, n, speed) {
    game.particles.burst({
      pos: _v.copy(this.hole),
      colors: [0xffffff, 0x9fe8ff, 0xffd9f0],
      count: n,
      speed,
      up: 0.9,
      size: 0.45,
      life: 1.6,
      gravity: -14,
    });
  }
  wake(game) {
    this.awake = 0.001;
    game.audio.sfx('melt');
    game.toast('푸우가 눈을 떴어! "푸우우~ 눈보라야, 비켜라!"');
    for (let i = 0; i < 6; i++) game.after(0.4 + i * 0.2, () => this.spout(game, 36, 15));
    game.after(1.2, () => game.audio.sfx('splash_big'));
    this.onWake?.(game);
  }
  update(dt, t, game) {
    if (this.awake) {
      this.awake = Math.min(1, this.awake + dt * 0.7);
      this.blink -= dt;
      if (this.blink < -0.16) this.blink = 2.6;
      const open = this.blink < 0 ? 0 : 1;
      for (const e of this.eyes) {
        e.lid.rotation.x = -1.85 * this.awake * open;
        e.lash.visible = this.awake < 0.25;
        e.ball.visible = true;
      }
    }
    this.twitch = Math.max(0, (this.twitch ?? 0) - dt);
    this.zs.forEach((m, i) => {
      const k = (t * 0.16 + i / 3) % 1;
      m.visible = !this.awake;
      m.position.set(this.nose.x + 1 + k * 5 + Math.sin(t + i * 2) * 0.6, this.nose.y + k * 8, this.nose.z);
      m.rotation.z = Math.sin(t * 1.3 + i) * 0.25;
      m.scale.setScalar(0.5 + Math.sin(k * Math.PI) * 1.5);
    });
    const near = Math.hypot(game.player.pos.x - this.hole.x, game.player.pos.z - this.z) < 120;
    if (near && Math.random() < dt * (this.awake ? 24 : 7)) {
      game.particles.burst({
        pos: _v.copy(this.hole).setY(this.hole.y + 0.6),
        colors: [0xffffff, 0xbfeaff],
        count: 2,
        speed: this.awake ? 11 : 6,
        up: 0.95,
        size: 0.34,
        life: 1.4,
        gravity: -7,
        radius: 0.5,
      });
    }
  }
}

/** 고래 꼬리·지느러미를 붙잡고 있는 커다란 얼음 자물쇠. 불로 녹인다 */
export class IceLock {
  constructor(b, o) {
    this.o = o;
    this.reacts = ['fire'];
    this.active = true;
    this.isGate = true;
    this.hp = 1;
    this.pos = new THREE.Vector3(o.x, o.y ?? b.heightAt(o.x, o.z), o.z);
    this.aim = this.pos.clone().setY(this.pos.y + 1.8);
    this.reach = 2.6;
    this.size = 4;
    this.mark = { icon: 'lock', label: '얼음 자물쇠' };
    this.g = new THREE.Group();
    this.g.position.copy(this.pos);
    this.g.rotation.y = o.ry ?? 0;
    this.ice = b.mesh(lockIce(), 'ice');
    this.core = b.mesh(lockCore(), 'softglow', false);
    this.g.add(this.ice, this.core);
    b.scene.add(this.g);
    this.col = b.level.physics.addDynamic(new THREE.CylinderGeometry(1.5, 1.9, 4, 8).translate(0, 2, 0), this.g, {
      entity: this,
    });
    b.entity(this);
    this.cull = true;
  }
  melt(game, n) {
    if (!this.active) return;
    this.hp -= n;
    game.particles.burst({
      pos: this.aim,
      colors: [0xbfeaff, 0x8fd4fa, 0xffffff],
      count: 5,
      radius: 1.2,
      speed: 3,
      gravity: -13,
      size: 0.16,
    });
    if (this.hp > 0.01) return;
    this.active = false;
    this.mark = null;
    this.col.enabled = false;
    this.gone = 0;
    game.audio.sfx('melt');
    game.onSolved(this);
    game.particles.burst({
      pos: this.aim,
      colors: [0xffffff, 0x9fe4ff, 0xffd76a],
      count: 46,
      speed: 8,
      up: 0.6,
      size: 0.24,
      life: 1.2,
      gravity: -9,
    });
    game.level.signal(this.o.link, game);
  }
  hit(el, game) {
    game.audio.sfx('gate_hit');
    this.melt(game, 0.5);
  }
  update(dt, t, game) {
    const p = game.player;
    if (this.active) {
      const d = p.pos.distanceTo(this.pos);
      if (d < 3.4 && p.element === 'fire') this.melt(game, dt * 1.4);
      else if (d < 4.4) game.hint('snow-lock', '푸우를 붙잡은 얼음 자물쇠야. 불로 녹여 줘!');
      this.core.scale.setScalar(1 + Math.sin(t * 3) * 0.05);
      return;
    }
    if (this.gone >= 1) return;
    this.gone = Math.min(1, this.gone + dt * 1.4);
    this.ice.scale.set(1 - this.gone * 0.6, Math.max(0.01, 1 - this.gone), 1 - this.gone * 0.6);
    this.core.position.y = this.gone * 5;
    this.core.scale.setScalar(Math.max(0.01, 1 - this.gone));
    if (this.gone >= 1) this.g.visible = false;
  }
}
/** 반투명 얼음 덩어리 + 위로 솟은 고리 */
function lockIce() {
  const list = [LP.roughen(new THREE.IcosahedronGeometry(1.75, 1), 0.14, 4).scale(1, 1.05, 0.8).translate(0, 1.6, 0)];
  const out = list.map((g) => LP.paint(g, 0x6cc6f6, { top: 0xe6fbff, jitter: 0.08 }));
  out.push(LP.torus(1.05, 0.3, 6, 12, 0xa6e6ff).translate(0, 3.3, 0));
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    out.push(
      LP.place(LP.cone(0.5, 2 + (i % 3) * 0.6, 5, 0x86d4fa, { top: 0xf0fdff }), {
        x: Math.cos(a) * 1.7,
        z: Math.sin(a) * 1.4,
        rz: -Math.cos(a) * 0.5,
        rx: Math.sin(a) * 0.5,
      }),
    );
  }
  return LP.merge(out);
}
/** 안에서 빛나는 열쇠 구멍 */
function lockCore() {
  const hole = (z) => [
    LP.paint(new THREE.CylinderGeometry(0.42, 0.42, 0.2, 10).rotateX(Math.PI / 2).translate(0, 1.95, z), 0xffc45a),
    LP.box(0.36, 0.95, 0.2, 0xffc45a).translate(0, 0.95, z),
  ];
  return LP.merge([...hole(1.42), ...hole(-1.42)]);
}

const VERT = /* glsl */ `
varying vec2 vU; varying float vF; uniform float uTime;
void main() {
  vU = uv; vec3 p = position;
  p.z += sin(uv.x * 40. + uTime * 1.3) * 1.6 * (1. - uv.y);
  vec4 m = modelViewMatrix * vec4(p, 1.);
  vF = smoothstep(260., 40., -m.z);
  gl_Position = projectionMatrix * m;
}`;
const FRAG = /* glsl */ `
varying vec2 vU; varying float vF; uniform float uTime, uK;
float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float n(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  vec2 p = vec2(vU.x * 70. - uTime * 2.6, vU.y * 7. + uTime * .5);
  float a = n(p) * .6 + n(p * 2.7 + 9.) * .4;
  float streak = smoothstep(.55, .9, n(vec2(vU.x * 26. - uTime * 3.4, vU.y * 30.)));
  a = (.35 + a * .75 + streak * .35) * smoothstep(1., .1, vU.y) * uK * (.35 + .65 * vF);
  gl_FragColor = vec4(mix(vec3(.62, .66, .95), vec3(1.), a), clamp(a, 0., .93));
}`;
/** 바다를 가로막는 눈보라 벽. lift() 하면 걷힌다 */
export class Blizzard {
  constructor(b, o) {
    this.o = o;
    this.k = 1;
    this.on = true;
    this.pos = new THREE.Vector3(o.x, 0, o.z);
    this.uniforms = { uTime: U.uTime, uK: { value: 1 } };
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: this.uniforms,
      vertexShader: VERT,
      fragmentShader: FRAG,
    });
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(o.w, o.h, 90, 1).translate(0, o.h / 2, 0), mat);
    this.m.position.set(o.x, o.y, o.z);
    this.m.renderOrder = 4;
    b.object(this.m);
    const at = new THREE.Object3D();
    at.position.set(o.x, -10, o.z);
    const wall = new THREE.BoxGeometry(o.w, 130, 2).translate(0, 65, 0);
    this.col = b.level.physics.addDynamic(wall, at, { entity: this, ghost: true });
    b.entity(this);
  }
  onContact(p) {
    p.game.hint('snow-blizzard', '휘이잉! 눈보라가 너무 세. 고래 푸우를 깨워서 도와 달라고 하자!');
  }
  lift() {
    this.on = false;
    this.col.enabled = false;
  }
  update(dt) {
    if (this.on || this.k <= 0) return;
    this.k = Math.max(0, this.k - dt * 0.45);
    this.uniforms.uK.value = this.k;
    this.m.scale.y = 1 + (1 - this.k) * 0.8;
    this.m.visible = this.k > 0;
  }
}
