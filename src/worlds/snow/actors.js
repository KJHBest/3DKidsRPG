// 반짝 설원의 살아 있는 것들: 이동 규칙(미끄럼틀/점프대/경계/맞바람), 고래, 펭귄, 배경 움직임.
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { U, glowSprite, patch } from '../../gfx/materials.js';
import { field, onSlide, isIcy, height } from './terrain.js';
import * as P from './props.js';

const _v = new THREE.Vector3();
const near2 = (p, x, z) => Math.hypot(p.x - x, p.z - z);

// ───────────────────────── 이동 규칙 ─────────────────────────
/** 미끄러운 바닥: WorldBuilder.slippery는 수평 상자만 되므로 비탈용으로 직접 판정한다 */
export function addIce(b) { b.level.slips.push({ y: 0, contains(x, z) { const on = isIcy(x, z); if (on) this.y = height(x, z); return on; } }); }

/** 얼음 미끄럼틀: 내려가는 방향으로 움직일 때만 쑥쑥 밀어 준다(거꾸로 걸어 올라갈 수도 있다) */
export class IceSlide {
  constructor() { this.t = 0; }
  step(dt, game) {
    const p = game.player; this.on = false; if (p.state !== 'play' || !p.onGround || p.pos.z > -98 || p.pos.z < -152) return;
    const f = field(p.pos.x, p.pos.z); if (!onSlide(f) || p.pos.y - p.radius > height(p.pos.x, p.pos.z) + 0.8) return;
    const L = Math.hypot(...f.dir), dx = f.dir[0] / L, dz = f.dir[1] / L, v = p.vel.x * dx + p.vel.z * dz; if (v < 1) return;
    this.on = true; const k = v < 15 ? 0.36 : 0; p.externalV.x += dx * k - (p.pos.x - f.px) * 0.01; p.externalV.z += dz * k - (p.pos.z - f.pz) * 0.01;
  }
  update(dt, t, game) { // 눈보라 꼬리
    if (!this.on || (this.t -= dt) > 0) return; this.t = 0.03; const p = game.player;
    game.particles.burst({ pos: _v.copy(p.pos).setY(p.pos.y - 0.4), colors: [0xffffff, 0xcdefff], count: 2, speed: 3, up: 0.7, size: 0.16, life: 0.6, gravity: -6 });
  }
}
/** 스키 점프대 끝: 밟으면 앞으로 크게 날아오른다 */
export class SkiLaunch {
  constructor(x, y, z, ry, r = 1.9, up = 18) { Object.assign(this, { x, y, z, r, up, dx: -Math.sin(ry), dz: -Math.cos(ry), cool: 0 }); }
  step(dt, game) {
    this.cool -= dt; const p = game.player; if (this.cool > 0 || p.state !== 'play' || !p.onGround || Math.abs(p.pos.y - this.y) > 1.6 || near2(p.pos, this.x, this.z) > this.r) return;
    this.cool = 0.6; p.launch(this.up); p.vel.x = this.dx * 13; p.vel.z = this.dz * 13; game.audio.sfx('bounce'); game.particles.burst({ pos: p.pos, colors: [0xffffff, 0xffc58a, 0xbfeaff], count: 26, speed: 7, up: 0.5 });
  }
}
/** 길 밖 깊은 눈: 투명벽 대신 부드럽게 밀어내고 이유를 말해 준다. 바다 위 높은 하늘은 맞바람이 막는다 */
export class Boundary {
  step(dt, game) {
    const p = game.player; if (p.state !== 'play') return; const { x, y, z } = p.pos;
    if (z < -233 && z > -300 && y > 13) { p.pos.z = Math.max(p.pos.z, Math.min(-233, z + 0.3)); p.vel.z = Math.max(p.vel.z, 3); game.hint('snow-wind', '으앗, 맞바람! 높은 하늘로는 바다를 못 건너.'); }
    if (y > 12 && z < -160 && z > -204) { // 고래 등과 빙하 꼭대기: 넓은 상자로만 제한
      p.pos.x = LP.clamp(x, -52, 44); if (z > -170) { p.pos.z = -170; p.vel.z = Math.min(0, p.vel.z); } return;
    }
    const f = field(x, z), lim = onSlide(f) || f.run < 5 ? 3 : 4.5, over = f.e - lim; if (over <= 0) return;
    const nx = (x - f.px) / f.d, nz = (z - f.pz) / f.d, v = p.vel.x * nx + p.vel.z * nz; p.pos.x -= nx * over; p.pos.z -= nz * over; if (v > 0) { p.vel.x -= nx * v; p.vel.z -= nz * v; }
    if (y - p.radius < height(p.pos.x, p.pos.z) + 1.5) game.hint('snow-edge', '눈이 너무 깊어! 이쪽으로는 못 가겠어.');
  }
}

// ───────────────────────── 고래 '푸우' ─────────────────────────
const zGeo = () => LP.extrude([[-0.5, 0.6], [0.5, 0.6], [0.5, 0.36], [-0.12, -0.36], [0.5, -0.36], [0.5, -0.6], [-0.5, -0.6], [-0.5, -0.36], [0.12, 0.36], [-0.5, 0.36]], 0.22, 0xf3ecff);
export class SleepingWhale {
  /** z: 고래 몸의 중심 z */
  constructor(b, z) {
    this.z = z; this.awake = 0; this.blink = 3; this.eyes = []; const E = P.whaleEye();
    for (const s of [1, -1]) {
      const p = P.whalePoint(0.865, s * 1.2, -0.75), g = new THREE.Group(); g.position.set(p.x, p.y, z + p.z); g.rotation.set(0, s > 0 ? 0.32 : Math.PI - 0.32, 0.45 * s); g.scale.setScalar(1.55);
      const ball = b.mesh(E.ball, 'softglow', false), lid = b.mesh(E.lid, 'std', false), lash = b.mesh(E.lash, 'std', false); ball.visible = false; g.add(ball, lid, lash); g.userData.far = 2.2; b.object(g); this.eyes.push({ ball, lid, lash });
    }
    this.hole = P.whalePoint(0.72, 0, 0).add(new THREE.Vector3(0, 0, z)); const nose = P.whalePoint(0.97, 0.4, 0); this.nose = new THREE.Vector3(nose.x, nose.y + 2, z + 4);
    this.zs = [0, 1, 2].map(() => { const m = b.object(b.mesh(zGeo(), 'softglow', false)); m.userData.far = 2.2; return m; });
  }
  wake(game) {
    if (this.awake) return; this.awake = 0.001; game.audio.sfx('melt'); game.toast('고래 푸우가 눈을 떴어! "푸우~ 고마워!"');
    for (let i = 0; i < 5; i++) game.after(0.4 + i * 0.18, () => game.particles.burst({ pos: _v.copy(this.hole), colors: [0xffffff, 0x9fe8ff, 0xffd9f0], count: 36, speed: 15, up: 0.9, size: 0.45, life: 1.6, gravity: -14 }));
  }
  update(dt, t, game) {
    if (this.awake) { // 눈 뜨기 + 가끔 깜빡임
      this.awake = Math.min(1, this.awake + dt * 0.7); this.blink -= dt; if (this.blink < -0.16) this.blink = 2.6; const shut = this.blink < 0 ? 1 : 0;
      for (const e of this.eyes) { e.lid.rotation.x = -1.85 * this.awake * (1 - shut); e.lash.visible = this.awake < 0.25; e.ball.visible = true; }
    }
    this.zs.forEach((m, i) => { const k = (t * 0.16 + i / 3) % 1; m.visible = !this.awake; m.position.set(this.nose.x + 1 + k * 5 + Math.sin(t + i * 2) * 0.6, this.nose.y + k * 8, this.nose.z); m.rotation.z = Math.sin(t * 1.3 + i) * 0.25; m.scale.setScalar(0.5 + Math.sin(k * Math.PI) * 1.5); });
    if (Math.abs(game.player.pos.z - this.z) < 120 && Math.random() < dt * (this.awake ? 26 : 9)) game.particles.burst({ pos: _v.copy(this.hole).setY(this.hole.y + 0.6), colors: [0xffffff, 0xbfeaff], count: 2, speed: this.awake ? 11 : 6, up: 0.95, size: 0.34, life: 1.4, gravity: -7, radius: 0.5 });
  }
}

// ───────────────────────── 펭귄 ─────────────────────────
/** 말하는 펭귄 (Npc와 같은 규칙: 가까이 가면 말풍선) */
export class PenguinNpc {
  constructor(b, o) { Object.assign(this, o); this.pos = new THREE.Vector3(o.x, o.y ?? b.heightAt(o.x, o.z), o.z); this.m = b.object(b.mesh(P.penguin(o.look), 'std')); this.m.position.copy(this.pos); this.m.scale.setScalar(o.s ?? 1); this.m.rotation.y = this.ry = o.ry ?? 0; this.near = false; b.level.physics.addDynamic(new THREE.CylinderGeometry(0.6, 0.6, 1.8, 8).translate(0, 0.9, 0), new THREE.Object3D().translateX(this.pos.x).translateY(this.pos.y).translateZ(this.pos.z), { ghost: true }); }
  update(dt, t, game) {
    const p = game.player.pos, d = p.distanceTo(this.pos), want = d < 8 ? Math.atan2(p.x - this.pos.x, p.z - this.pos.z) : this.ry, df = Math.atan2(Math.sin(want - this.m.rotation.y), Math.cos(want - this.m.rotation.y));
    this.m.rotation.y += df * Math.min(1, dt * 5); this.m.rotation.z = Math.sin(t * 5) * (d < 8 ? 0.12 : 0.04); this.m.position.y = this.pos.y + (d < 4 ? Math.abs(Math.sin(t * 6)) * 0.18 : 0);
    if (d < 3.6 && !this.near) { this.near = true; game.ui?.speech(this.name, this.lines, this); game.audio.sfx('talk'); } else if (d > 5.2 && this.near) { this.near = false; game.ui?.speech(null, null, this); }
  }
}
/** 원을 그리며 스케이트 타는 펭귄 */
export function skater(b, o) {
  const m = b.mesh(P.penguin(o.look), 'std'); m.scale.setScalar(o.s ?? 0.8);
  return b.object(m, (dt, t) => { const a = t * o.speed + o.phase, r = o.r + Math.sin(t * 0.7 + o.phase) * 0.5; m.position.set(o.x + Math.cos(a) * r, o.y, o.z + Math.sin(a) * r); m.rotation.y = -a + (o.speed > 0 ? 0 : Math.PI); m.rotation.z = Math.sign(o.speed) * -0.22; m.rotation.x = Math.sin(t * 3 + o.phase) * 0.08; });
}
/** 제자리에서 뒤뚱거리거나 폴짝 뛰는 펭귄 */
export function waddler(b, o) {
  const m = b.mesh(P.penguin(o.look), 'std', o.cast ?? true), y = o.y ?? b.heightAt(o.x, o.z), ph = o.x * 1.7 + o.z; m.scale.setScalar(o.s ?? 0.9);
  return b.object(m, (dt, t, g) => { const k = (t * 0.6 + ph) % 4, hop = k < 0.8 ? Math.abs(Math.sin(k * Math.PI * 2.5)) * 0.4 : 0; m.position.set(o.x, y + hop + (o.bob ? Math.sin(t * 1.1 + ph) * 0.12 : 0), o.z); m.rotation.z = Math.sin(t * 3.4 + ph) * 0.1; m.rotation.y = (o.ry ?? 0) + Math.sin(t * 0.5 + ph) * 0.5; });
}
/** 배로 미끄러지며 왕복하는 펭귄: a→b ([x,z]), 끝에서 돌아선다 */
export function bellySlider(b, from, to, speed = 0.16, look) {
  const m = b.mesh(P.penguin(look), 'std'); m.scale.setScalar(0.85);
  return b.object(m, (dt, t) => { const c = (t * speed) % 2, k = c < 1 ? c : 2 - c, e = k * k * (3 - 2 * k), x = LP.lerp(from[0], to[0], e), z = LP.lerp(from[1], to[1], e); m.position.set(x, Math.max(0.05, b.heightAt(x, z) ?? 0) + 0.45, z); m.rotation.set(1.35, Math.atan2(to[0] - from[0], to[1] - from[1]) + (c < 1 ? 0 : Math.PI), Math.sin(t * 6) * 0.1, 'YXZ'); });
}

// ───────────────────────── 배경 움직임 ─────────────────────────
/** 굴뚝 연기: 플레이어 근처 굴뚝만 */
export function chimneySmoke(b, spots) {
  let i = 0; b.animate((dt, t, game) => { if (game.player.pos.z < -60 || Math.random() > dt * 14) return; const s = spots[i++ % spots.length]; game.particles.burst({ pos: _v.set(...s), colors: [0xcfc6ec, 0xe6def8], count: 1, radius: 0.15, speed: 0.5, vel: { x: 0.5, y: 1.6, z: 0 }, gravity: 0.5, size: 0.34, grow: 2, life: 3, drag: 0.2 }); });
}
/** 모닥불 불꽃 */
export function flame(b, x, y, z, s = 1) {
  const geo = LP.merge([[0xff6a24, 1, 0], [0xffb040, 0.66, 0.12], [0xfff0b0, 0.36, 0.22]].map(([c, k, dz]) => LP.paint(LP.roughen(new THREE.ConeGeometry(0.6 * k, 1.9 * k, 6, 3), 0.09 * k).translate(0, 0.95 * k, dz), c))), g = new THREE.Group(), halo = glowSprite(0xff9a4a, 7 * s, 0.4), f = b.mesh(geo, 'softglow', false);
  halo.position.y = 1.1; g.add(f, halo); g.position.set(x, y, z); g.scale.setScalar(s);
  b.object(g, (dt, t, game) => { f.scale.set(1 + Math.sin(t * 9) * 0.1, 1 + Math.sin(t * 12) * 0.18, 1); f.rotation.y = t * 1.3; halo.material.opacity = 0.36 + Math.sin(t * 11) * 0.05; if (Math.random() < dt * 6 && game.player.pos.distanceTo(g.position) < 50) game.particles.burst({ pos: _v.set(x, y + 1.2, z), colors: [0xffc060, 0xff8030], count: 1, radius: 0.3, speed: 1, gravity: 4, size: 0.09, glow: 2, life: 1.3 }); });
}
/** 바람에 흔들리는 랜턴 줄 */
export function swingingLanterns(b, a, c, i) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...c), d = B.clone().sub(A), g = new THREE.Group(), m = P.lanternString(d.length()); g.add(b.mesh(m.std, 'std', false), b.mesh(m.soft, 'softglow', false));
  g.position.copy(A).add(B).multiplyScalar(0.5); g.rotation.order = 'YXZ'; g.rotation.y = Math.atan2(-d.z, d.x); b.object(g, (dt, t) => { g.rotation.x = Math.sin(t * 1.4 + i) * 0.16; });
}
/** 하늘을 떠도는 열기구 */
export function driftingBalloon(b, o) {
  const m = P.balloon(o.a, o.b), g = new THREE.Group(); g.add(b.mesh(m.std, 'std', false), b.mesh(m.soft, 'softglow', false)); g.scale.setScalar(o.s ?? 1); g.userData.far = 3;
  b.object(g, (dt, t) => { g.position.set(o.x + Math.sin(t * 0.07 + o.x) * 9, o.y + Math.sin(t * 0.4 + o.x) * 1.4, o.z + Math.cos(t * 0.05 + o.x) * 6); g.rotation.set(Math.sin(t * 0.6) * 0.04, t * 0.05, Math.sin(t * 0.5 + 1) * 0.04); });
}
/** 물결에 까딱이는 빙산 장식 (충돌 없음) */
export function bobbingBerg(b, geo, x, y, z, ph) { const m = b.mesh(geo, 'std', false); b.object(m, (dt, t) => { m.position.set(x, y + Math.sin(t * 0.8 + ph) * 0.16, z); m.rotation.set(Math.sin(t * 0.6 + ph) * 0.03, ph, Math.cos(t * 0.5 + ph) * 0.03); }); }
/** 오로라 커튼: 지평선 가까이 드리운 빛의 장막. 하늘 셰이더의 오로라는 위쪽에만 있어 플레이 시점에서 잘 안 보이기 때문 */
export function auroraCurtain(b, { x, y, z, w = 200, h = 34, ry = 0, seed = 0, k = 0.55, lo = 0x5cf5cc, hi = 0xb06bff }) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 48, 1).translate(0, h / 2, 0), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uLo: { value: new THREE.Color(lo) }, uHi: { value: new THREE.Color(hi) }, uK: { value: k }, uS: { value: seed } },
    vertexShader: 'varying vec2 vU; uniform float uTime, uS; void main(){ vU = uv; vec3 p = position; float a = uv.x * 9. + uS; p.z += sin(a + uTime * .22) * 13. + sin(a * 2.3 - uTime * .17) * 5.; p.y += sin(a * .8 + uTime * .15) * 4.; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
    fragmentShader: 'varying vec2 vU; uniform float uTime, uK, uS; uniform vec3 uLo, uHi; float h(float n){ return fract(sin(n * 91.7) * 4375.5); } float n(float x){ float i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(h(i), h(i+1.), f); } void main(){ float r = n(vU.x * 46. + uS + uTime * .35) * .55 + n(vU.x * 13. - uTime * .2 + uS) * .6; float a = smoothstep(0., .1, vU.y) * pow(1. - vU.y, 1.5) * r * smoothstep(0., .18, vU.x) * smoothstep(1., .82, vU.x); gl_FragColor = vec4(mix(uLo, uHi, smoothstep(.02, .62, vU.y + r * .12)) * a * uK * 1.7, 1.); }',
  }));
  m.position.set(x, y, z); m.rotation.y = ry; m.renderOrder = 3; m.userData.far = 9; b.object(m);
}
/** 별똥별: 몇 초마다 하늘을 가로지른다 */
export function shootingStar(b) {
  const geo = LP.paint(new THREE.ConeGeometry(0.5, 26, 4).rotateZ(Math.PI / 2), 0xfff4d8), m = b.mesh(geo, 'softglow', false); m.userData.far = 9; let n = 0;
  b.object(m, (dt, t, game) => { const T = 9, k = (t % T) / 0.9, i = Math.floor(t / T); if (i !== n) n = i; m.visible = k < 1; if (!m.visible) return; const s = LP.noise2(i * 3.7, 1, 2), p = game.camera.cam.position; m.position.set(p.x - 60 + s * 70 + k * 90, p.y + 105 - k * 34, p.z - 190); m.rotation.z = -0.36; m.scale.setScalar(Math.sin(k * Math.PI)); });
}
/** 길동무 눈요정: 작은 빛들이 정해진 자리 주위를 맴돈다 */
export function snowSprites(b, spots) {
  const geo = LP.ico(0.13, 0, 0xdff6ff); for (const [x, z, h = 2] of spots) { const y = (b.heightAt(x, z) ?? 0) + h, g = new THREE.Group(), ms = [0, 1, 2].map(() => { const m = b.mesh(geo, 'glow', false); g.add(m); return m; }); g.position.set(x, y, z); b.object(g, (dt, t) => ms.forEach((m, i) => { const a = t * (0.7 + i * 0.25) + i * 2.1 + x; m.position.set(Math.cos(a) * (1.2 + i * 0.4), Math.sin(t * 1.7 + i * 2) * 0.6, Math.sin(a) * (1.2 + i * 0.4)); })); }
}
/** 화로 신호를 받을 때마다 궁전 창에 불이 켜진다 */
export class PalaceLights {
  constructor(b, id, soft, at) { this.id = id; this.n = 0; this.k = 0; this.mat = patch(new THREE.MeshBasicMaterial({ vertexColors: true, color: 0x4a4a9a }), { rim: 0 }); this.m = b.object(b.mesh(soft, this.mat, false)); this.m.position.set(...at); this.m.userData.far = 3; this.halo = glowSprite(0xffb060, 34, 0); this.halo.position.set(at[0], at[1] + 9, at[2] + 9); b.object(this.halo); }
  signal() { this.n++; }
  update(dt) { const want = Math.min(1, this.n / 2); if (Math.abs(want - this.k) < 0.002) return; this.k += (want - this.k) * Math.min(1, dt * 1.6); this.mat.color.setRGB(LP.lerp(0.42, 1.25, this.k), LP.lerp(0.42, 1.2, this.k), LP.lerp(0.8, 1.15, this.k)); this.halo.material.opacity = 0.34 * this.k; }
}
/** 안개 너머 물체 끄기: 멀리 있는 개체/청크를 렌더 레이어에서 빼서 드로우콜을 아낀다(물리·로직은 그대로) */
export class FarCuller {
  constructor(b, game) { this.b = b; this.game = game; this.at = new THREE.Vector3(1e9, 0, 0); b.scene.onBeforeRender = (r, s, cam) => this.cull(cam.position); }
  _collect() {
    const { game, b } = this, skip = new Set([b.level.sky.group, game.player.model.group, game.player.shadow, game.particles.mesh, game.particles.ambient]); this.list = [];
    for (const o of b.scene.children) {
      if (o.isLight || skip.has(o) || o.frustumCulled === false || o.type === 'Object3D') continue; let s = null;
      if (o.geometry && o.position.lengthSq() === 0) { o.geometry.computeBoundingSphere(); s = o.geometry.boundingSphere; if (s.radius > 60) continue; } // 원경 덩어리는 항상 보인다
      this.list.push({ o, c: s ? s.center : o.position, far: (s ? 300 : 120) * (o.userData.far ?? 1), off: false });
    }
  }
  cull(p) {
    if (this.list && this.at.distanceToSquared(p) < 16) return; if (!this.list) this._collect(); this.at.copy(p);
    for (const e of this.list) { const off = Math.hypot(e.c.x - p.x, e.c.z - p.z) > e.far; if (off !== e.off) { e.off = off; e.o.traverse((c) => c.layers.set(off ? 1 : 0)); } }
  }
}
