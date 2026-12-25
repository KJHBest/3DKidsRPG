// 고래 푸우와 눈보라: 얼음 자물쇠 셋이 녹으면 눈을 뜨고, 물보라를 뿜어 눈보라 벽을 걷는다
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { U } from '../../../gfx/materials.js';
import { whaleEye, whalePoint } from '../models/whale.js';

const _v = new THREE.Vector3();
const Z_SHAPE = [[-0.5, 0.6], [0.5, 0.6], [0.5, 0.36], [-0.12, -0.36], [0.5, -0.36], [0.5, -0.6], [-0.5, -0.6], [-0.5, -0.36], [0.12, 0.36], [-0.5, 0.36]]; // prettier-ignore

/** 잠든 고래의 표정. id 신호를 need 번 받으면 깨어난다 */
export class SleepingWhale {
  constructor(b, z, { id = 'poo', need = 3, tail, onWake, onSpout } = {}) {
    Object.assign(this, { z, id, need, onWake, onSpout });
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
    /** 꼬리지느러미: 깨어나면 철썩 내리친다 */
    this.tail = b.object(b.mesh(tail, 'std', true));
    this.tail.position.set(-57, 36, z);
    this.slap = 9;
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
    if (this.awake || this.waking) return;
    this.got++;
    game.level.progress('whale');
    if (this.got >= this.need) return this.wake(game);
    this.twitch = 1;
    game.toast(`푸우가 꿈틀! 얼음 자물쇠가 ${this.need - this.got}개 남았어.`);
  }
  spout(game, n, speed, size = 0.45) {
    game.particles.burst({
      pos: _v.copy(this.hole),
      colors: [0xffffff, 0x9fe8ff, 0xffd9f0],
      count: n,
      speed,
      up: 0.9,
      size,
      life: 2,
      gravity: -14,
    });
  }
  /** 깨어나는 장면: 눈이 번쩍 → 꼬리 철썩 → 커다란 물보라가 눈보라를 가운데부터 가른다. 그동안 조작은 쉰다 */
  wake(game) {
    if (this.waking) return;
    this.waking = true;
    this.got = this.need;
    const eye = whalePoint(0.865, 1.2, 0).add(_v.set(0, 0, this.z)).clone();
    const cam = game.camera;
    cam.cinematic({
      pos: new THREE.Vector3(eye.x + 5, eye.y + 1, eye.z + 15),
      look: eye.clone().add(new THREE.Vector3(1, -2, 0)),
      time: 2,
      onEnd: () => cam.cinematic({ pos: new THREE.Vector3(58, 27, -22), look: new THREE.Vector3(-3, 20, -100), time: 3.4 }), // prettier-ignore
    });
    game.audio.sfx('melt');
    game.after(0.85, () => {
      this.awake = 0.001;
      game.audio.sfx('squeak');
      game.audio.sfx('star');
      game.toast('푸우가 눈을 떴어!');
    });
    game.after(2.6, () => {
      this.slap = 0;
      game.audio.sfx('whoosh');
    });
    game.after(3, () => {
      game.audio.sfx('boss_slam');
      cam.shake = 0.4;
    });
    game.after(3.3, () => {
      game.audio.sfx('splash_big');
      game.toast('"푸우우~ 눈보라야, 비켜라!"');
      this.onWake?.(game);
    });
    for (let i = 0; i < 9; i++) game.after(3.3 + i * 0.16, () => this.spout(game, 40, 21, 1.1));
  }
  /** 하다 만 만큼 이어서 한다. 다 녹였으면 장면 없이 이미 깨어 있다 */
  resume(n) {
    this.got = n;
    if (n < this.need) return;
    this.waking = true;
    this.awake = 1;
    this.onWake?.(null);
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
    // 꼬리: 자는 동안 살랑, 깨어나면 크게 들었다가 철썩
    this.slap += dt;
    const s = this.slap;
    const hit = s < 0.32 ? s / 0.32 : s < 0.5 ? 1 - ((s - 0.32) / 0.18) * 2.2 : -1.2 * Math.exp(-(s - 0.5) * 2) * Math.cos((s - 0.5) * 7); // prettier-ignore
    this.tail.rotation.z = -0.75 * hit + Math.sin(t * (this.awake ? 1.6 : 0.5)) * (this.awake ? 0.16 : 0.03) + Math.sin(this.twitch * 18) * 0.12 * this.twitch; // prettier-ignore
    if (this.awake > 0.9 && s > 12) this.slap = 0;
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
    game.level.remember(this.o.key);
    game.level.signal(this.o.link, game);
  }
  /** 전에 녹인 자물쇠는 없는 채로 시작한다 */
  resume() {
    this.active = this.col.enabled = this.g.visible = false;
    this.mark = null;
    this.gone = 1;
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
varying vec2 vU; varying vec3 vW; uniform float uTime;
void main() {
  vU = uv; vec3 p = position;
  p.z += sin(uv.x * 40. + uTime * 1.3 + position.z) * 1.6 * (1. - uv.y);
  vec4 w = modelMatrix * vec4(p, 1.);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FRAG = /* glsl */ `
varying vec2 vU; varying vec3 vW; uniform float uTime, uGap, uTop;
float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float n(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  // 가까이서도 멀리서도 뭉게뭉게: 가는 결은 멀어지면 지운다
  float d = distance(vW, cameraPosition), fine = 1. - smoothstep(70., 190., d);
  float seed = vW.z * .7, cloud = n(vec2(vW.x * .045 - uTime * .5 + seed, vW.y * .1 + uTime * .12));
  float mid = n(vec2(vW.x * .16 - uTime * 1.7, vW.y * .3 + uTime * .4 + seed));
  float streak = smoothstep(.5, .9, n(vec2(vW.x * .07 - uTime * 1.5, vW.y * .9 + seed))) * fine;
  float a = .3 + cloud * .5 + mid * .28 + streak * .22;
  // 위쪽은 너울거리며, 아래쪽은 물 위에서 부드럽게 사라진다
  a *= smoothstep(uTop, uTop * .35, vW.y + (cloud - .5) * 16.) * smoothstep(-.4, 5.5 + mid * 5., vW.y);
  // 옆에서 비스듬히 보면 커튼처럼 겹치지 않게, 가까이서는 화면을 덮지 않게
  float side = abs(normalize(cameraPosition - vW).z);
  a *= mix(.25, 1., smoothstep(.02, .4, side));
  a = min(a, mix(.2, .72, smoothstep(12., 46., d)));
  // 푸우의 물보라가 가운데부터 가른다
  a *= smoothstep(uGap - 26., uGap, abs(vW.x + 2.) + (mid - .5) * 16.);
  gl_FragColor = vec4(mix(vec3(.6, .7, .98), vec3(.93, .96, 1.), clamp(a * .8 + (cloud + streak) * .3 - .1, 0., 1.)), clamp(a, 0., .9));
}`;
const GRAIN = /* glsl */ `
attribute vec3 aSeed; varying float vA; uniform float uTime, uGap; uniform vec3 uBox;
void main() {
  // 카메라를 따라다니는 상자 안에서 옆으로 휙휙 날린다
  float v = 9. + aSeed.y * 9.;
  float x = mod(aSeed.x * 70. - uTime * v - cameraPosition.x, 70.) - 35. + cameraPosition.x;
  float y = .2 + pow(aSeed.y, 1.6) * 9. + sin(uTime * 2. + aSeed.z * 40.) * .5;
  float z = uBox.z + (aSeed.z - .5) * 20.;
  vec4 m = viewMatrix * vec4(x + position.x * (1. + v * .06), y + position.y, z, 1.);
  vA = smoothstep(2., 7., -m.z) * smoothstep(75., 40., -m.z) * smoothstep(uGap - 26., uGap, abs(x)) * smoothstep(35., 24., abs(x - cameraPosition.x));
  gl_Position = projectionMatrix * m;
}`;
const GRAIN_F = /* glsl */ `varying float vA; void main() { gl_FragColor = vec4(1., 1., 1., vA * .7); }`;
/** 바다를 가로막는 눈보라 벽. lift() 하면 가운데부터 갈라진다 */
export class Blizzard {
  constructor(b, o) {
    this.o = o;
    this.on = true;
    this.pos = new THREE.Vector3(o.x, 0, o.z);
    this.uniforms = { uTime: U.uTime, uGap: { value: 0 }, uTop: { value: o.h }, uBox: { value: new THREE.Vector3(o.x, 0, o.z + 9) } }; // prettier-ignore
    const mat = (vertexShader, fragmentShader) =>
      new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.uniforms, vertexShader, fragmentShader }); // prettier-ignore
    const veil = (z) => new THREE.PlaneGeometry(o.w, o.h + 2, 60, 1).translate(0, o.h / 2 - 1, z);
    this.m = new THREE.Mesh(LP.merge([veil(-7), veil(0)]), mat(VERT, FRAG));
    this.m.position.set(o.x, 0, o.z);
    this.m.renderOrder = 4;
    b.object(this.m);
    // 물가로 불어오는 눈알갱이
    const N = 240;
    const R = LP.rng(77);
    const [pos, seed, idx] = [[], [], []];
    for (let i = 0; i < N; i++) {
      const s = [R(), R(), R()];
      const k = R.range(0.02, 0.05);
      for (const [x, y] of [[-3, -1], [3, -1], [3, 1], [-3, 1]]) pos.push(x * k, y * k, 0), seed.push(...s); // prettier-ignore
      idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 3));
    g.setIndex(idx);
    this.grain = new THREE.Mesh(g, mat(GRAIN, GRAIN_F));
    this.grain.frustumCulled = false;
    this.grain.renderOrder = 5;
    b.object(this.grain);
    const at = new THREE.Object3D();
    at.position.set(o.x, -10, o.z);
    const wall = new THREE.BoxGeometry(o.w, 130, 2).translate(0, 65, 0);
    this.col = b.level.physics.addDynamic(wall, at, { entity: this, ghost: true });
    b.entity(this);
  }
  onContact(p) {
    p.game.hint('snow-blizzard', '휘이잉! 눈보라가 너무 세. 고래 푸우를 깨워서 도와 달라고 하자!');
  }
  /** now: 갈라지는 모습 없이 처음부터 걷혀 있다 */
  lift(now) {
    this.on = false;
    this.col.enabled = false;
    if (now) this.m.visible = this.grain.visible = false;
  }
  update(dt, t, game) {
    const g = this.uniforms.uGap;
    this.grain.visible = this.m.visible && Math.abs(game.camera.cam.position.z - this.o.z) < 70;
    if (this.on || !this.m.visible) return;
    g.value += dt * (16 + g.value * 0.9);
    if (g.value > this.o.w / 2 + 40) this.m.visible = this.grain.visible = false;
  }
}
