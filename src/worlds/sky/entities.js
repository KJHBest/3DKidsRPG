// 별나라 전용 움직임/기믹: 고래, 별등, 떠다니는 발판, 촛불 무리
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { getMat, glowSprite } from '../../gfx/materials.js';
import { mesh, starGeo } from '../../world/entities.js';
import { tint, RAINBOW } from './kit.js';
import { flameGeo, miniStar } from './props.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), _p = V(0, 0, 0), _q = V(0, 0, 0), _l = V(0, 0, 0);
const ease = (t) => t * t * (3 - 2 * t), near = (a, b, r) => a.distanceToSquared(b) < r * r;

// ───────────────── 고래 모델 (머리 +Z, 등 윗면 y=0) ─────────────────
const BACK = 2.35; // 몸 중심에서 등까지의 높이
function whaleBody() {
  const g = new THREE.SphereGeometry(1, 20, 14).rotateX(Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i) * 4.3, y = p.getY(i) * 3.7, z = p.getZ(i) * 8.6;
    if (z < -2) { const k = LP.clamp((-2 - z) / 6.6); x *= 1 - k * 0.45; y = y * (1 - k * 0.45) + k * k * 1.5; } // 꼬리 쪽은 가늘고 위로
    if (z > 5) x *= 1.08;
    p.setXYZ(i, x, Math.min(y, BACK), z);
  }
  return tint(g, (x, y, z) => {
    if (y < -0.75 + Math.max(0, z) * 0.02 + Math.max(0, -z - 2) * 0.22) return Math.floor((Math.atan2(x, -y) + 4) * 7) % 2 ? 0xffeef2 : 0xf3cfe4; // 줄무늬 배
    return new THREE.Color(0x5f6ee8).lerp(new THREE.Color(0xa99cff), LP.clamp((y + 0.8) / 2.8));
  }, 6, 0.05);
}
function whaleDetail() {
  const p = [], skin = (x, y) => V(x, y, 8.62 * Math.sqrt(Math.max(0, 1 - (x / 4.64) ** 2 - (y / 3.7) ** 2))); // 얼굴 표면 위의 점
  for (const s of [-1, 1]) {
    p.push(LP.place(LP.ico(0.62, 2, 0x2b2350, { jitter: 0 }), { x: s * 3.55, y: -0.55, z: 5.2, sx: 0.45 }), LP.place(LP.ico(0.2, 1, 0xffffff), { x: s * 3.86, y: -0.32, z: 5.42 }), LP.place(LP.ico(0.1, 1, 0xffffff), { x: s * 3.86, y: -0.75, z: 5.1 }));
    p.push(LP.place(LP.ico(0.62, 1, 0xff9fc0), { x: s * 3.55, y: -1.55, z: 4.5, sx: 0.3, sy: 0.6 }));
    p.push(LP.paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.05, -1.45], [1.3, -1.62], [2.5, -1.6], [3.2, -1.35], [3.65, -1.0]].map(([x, y]) => skin(s * x, y))), 10, 0.09, 5), 0x4a3f93)); // 웃는 입
  }
  // 등 안장: 양탄자 + 진주 난간
  p.push(LP.box(4.6, 0.14, 7.2, 0xff9fc6).translate(0, BACK - 0.02, 0), LP.box(3.9, 0.17, 6.5, 0xfff0dc).translate(0, BACK - 0.02, 0), LP.place(starGeo(1.5, 0.2, 0xffdd7a), { y: BACK + 0.12, rx: -Math.PI / 2 }));
  for (let i = 0; i < 9; i++) p.push(LP.ico(0.24, 1, RAINBOW[i % 7]).translate(-2.4, BACK + 0.28, -3.4 + i * 0.85));
  for (const z of [-3.6, 3.6]) for (let i = 0; i < 5; i++) p.push(LP.ico(0.24, 1, RAINBOW[(i + 2) % 7]).translate(-1.9 + i * 0.95, BACK + 0.28, z));
  // 머리 위 꽃 화관
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; p.push(LP.place(LP.ico(0.36, 0, [0xffd4e6, 0xffe39a, 0xbfe9ff][i % 3]), { x: Math.cos(a) * 1.35, y: BACK + 0.05, z: 5.2 + Math.sin(a) * 1.0 })); }
  return LP.merge(p);
}
/** 옆구리의 별자리 무늬 */
function whaleStars() {
  const R = LP.rng(12), p = [];
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const z = 2.6 - i * 1.05, y = R.range(-0.7, 1.3), k = Math.sqrt(Math.max(0, 1 - (z / 8.6) ** 2 - (y / 3.7) ** 2)); p.push(LP.place(miniStar(R.range(0.2, 0.4), 0.08, 0xfff2b8), { x: s * 4.36 * k * (z < -2 ? 1 - (-2 - z) / 6.6 * 0.42 : 1), y: y + (z < -2 ? ((-2 - z) / 6.6) ** 2 * 1.5 : 0), z, ry: s * Math.PI / 2 })); }
  return LP.merge(p);
}
const flukeGeo = () => LP.merge([-1, 1].map((s) => LP.paint(LP.extrude([[0, 0.6], [s * 1.6, 0.1], [s * 3.6, -1.7], [s * 2.6, -1.9], [s * 1.2, -1.35], [0, -0.9]], 0.36, 0x8a86f5, { bevel: 0.1 }).rotateX(Math.PI / 2), 0x8a86f5, { jitter: 0.08 })));
const finGeo = (s) => LP.extrude([[0, 0.9], [s * 2.2, 0.5], [s * 4.2, -1.3], [s * 3.2, -1.5], [s * 1.2, -0.9], [0, -0.8]], 0.32, 0x7a7cf0, { bevel: 0.1 }).rotateX(Math.PI / 2);

/**
 * 별고래. 신호가 다 모이기 전에는 멀리서 헤엄치고, 모이면 선착장(path[0])으로 온다.
 * 등에 타면 path 끝까지 데려다주고, 손님이 아래에 있으면 스스로 돌아온다.
 */
export class Whale {
  constructor(level, o) {
    this.o = o; this.id = o.id; this.needs = o.needs; this.n = 0; this.mode = 'roam'; this.curve = new THREE.CatmullRomCurve3(o.path.map((p) => V(...p)), false, 'centripetal'); this.len = this.curve.getLength();
    this.u = 0; this.spd = 0; this.ride = 0; this.time = 0; this.pitch = 0;
    this.g = new THREE.Group(); const body = whaleBody().translate(0, -BACK, 0); this.g.add(mesh(body), mesh(whaleDetail().translate(0, -BACK, 0)), mesh(whaleStars().translate(0, -BACK, 0), 'softglow', false));
    this.tail = mesh(flukeGeo().translate(0, 0, -1.2)); this.tail.position.set(0, -BACK + 1.45, -8.1); this.fins = [-1, 1].map((s) => { const f = mesh(finGeo(s)); f.position.set(s * 3.5, -BACK - 1.7, 2.4); return f; }); this.g.add(this.tail, ...this.fins);
    level.scene.add(this.g); this._roam(0); this._apply(_p);
    const rail = (w, d, x, z) => new THREE.BoxGeometry(w, 0.6, d).translate(x, 0.3, z).toNonIndexed(), strip = (g) => { for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k); return g; };
    this.col = level.physics.addDynamic(LP.merge([body.clone(), new THREE.BoxGeometry(4.6, 0.3, 7.2).translate(0, -0.03, 0).toNonIndexed(), rail(0.4, 7.4, -2.4, 0), rail(4.8, 0.4, 0, -3.65), rail(4.8, 0.4, 0, 3.65)].map(strip)), this.g, { entity: this });
  }
  signal() { if (++this.n >= this.needs) { this.mode = 'come'; this.time = 0; const a = this.g.position.clone(), b = this.curve.getPoint(0), t = this.curve.getTangent(0); this.arrive = new THREE.CubicBezierCurve3(a, a.clone().addScaledVector(_l.set(Math.sin(this.g.rotation.y), 0, Math.cos(this.g.rotation.y)), 30), b.clone().addScaledVector(t, -34).add(V(0, 5, 0)), b); } }
  _roam(dt) { this.time += dt; const { center: [cx, cy, cz], rx, rz, period } = this.o.roam, a = (this.time / period) * 6.283 + (this.o.roam.phase ?? 0); _p.set(cx + Math.cos(a) * rx, cy + Math.sin(a * 3) * 3, cz + Math.sin(a) * rz); _q.set(-Math.sin(a) * rx, Math.cos(a * 3) * 4, Math.cos(a) * rz).normalize(); this._face(_q, 1); return _p; }
  _face(t, k) { const y = Math.atan2(t.x, t.z), d = Math.atan2(Math.sin(y - this.g.rotation.y), Math.cos(y - this.g.rotation.y)); this.g.rotation.y += d * k; this.pitch += (-Math.asin(LP.clamp(t.y, -1, 1)) * 0.35 - this.pitch) * Math.min(1, k); this.g.rotation.x = this.pitch; this.g.rotation.order = 'YXZ'; }
  _apply(p) { this.g.position.copy(p); }
  /** 플레이어가 등 위(공중 포함)에 있는가 */
  _aboard(pl) { _l.copy(pl.pos); this.g.worldToLocal(_l); return pl.state === 'play' && Math.abs(_l.x) < 3 && Math.abs(_l.z) < 4.2 && _l.y > -0.4 && _l.y < 6; }
  step(dt, game) {
    const pl = game.player;
    if (this.mode === 'roam') { this._roam(dt); this._apply(_p); return; }
    if (this.mode === 'come') {
      this.time += dt; const k = Math.min(1, this.time / 5.5), e = ease(k); this.arrive.getPoint(e, _p); this.arrive.getTangent(Math.min(0.999, e), _q); this._face(_q, Math.min(1, dt * 5)); this._apply(_p);
      if (k >= 1) { this.mode = 'dock'; this._face(this.curve.getTangent(0, _q), 1); } return;
    }
    const on = this._aboard(pl); this.ride = on ? this.ride + dt : 0; const midY = (this.o.path[0][1] + this.o.path.at(-1)[1]) / 2;
    const goal = on ? (this.ride > 0.7 ? 1 : this.u) : pl.pos.y > midY ? 1 : 0, left = Math.abs(goal - this.u) * this.len, dir = Math.sign(goal - this.u);
    this.spd += (Math.min(on ? 8.5 : 14, 0.6 + left * 0.9) * (left > 0.02 ? 1 : 0) - this.spd) * Math.min(1, dt * 1.6);
    this.u = LP.clamp(this.u + dir * Math.min(left, this.spd * dt) / this.len); this.time += dt;
    this.curve.getPointAt(this.u, _p); this.curve.getTangentAt(LP.clamp(this.u, 0.001, 0.999), _q); this._face(_q, Math.min(1, dt * 6)); _p.y += Math.sin(this.time * 1.4) * 0.1;
    if (on && !pl.onGround) pl.pos.add(_l.subVectors(_p, this.g.position).setY(0)); // 등에서 뛰어도 뒤처지지 않게
    if (on && this.ride > 0.7 && !this.sung) { this.sung = true; game.toast('별고래 출발! 꼭 잡아~'); game.particles.burst({ pos: _l.copy(_p).setY(_p.y + 1), colors: RAINBOW, count: 40, speed: 8, up: 0.9, glow: 1.4 }); }
    this._apply(_p);
  }
  update(dt, t, game) {
    const w = this.mode === 'dock' ? 1 + this.spd * 0.12 : 1.8; this.beat = (this.beat ?? 0) + dt * w * 1.3; this.tail.rotation.x = Math.sin(this.beat) * 0.38; this.fins.forEach((f, i) => { f.rotation.z = (i ? -1 : 1) * (0.25 + Math.sin(this.beat - 0.8) * 0.32); });
    if (Math.random() < dt * 7) game.particles.burst({ pos: this.g.localToWorld(_l.set((Math.random() - 0.5) * 6, -2, -7)), colors: [0xfff0a8, 0xffc4e4, 0xc4dcff], count: 1, radius: 1.5, speed: 0.6, gravity: -0.6, size: 0.22, glow: 1.6, life: 2.2 });
    this.blow = (this.blow ?? 3) - dt; if (this.blow < 0) { this.blow = 7; game.particles.burst({ pos: this.g.localToWorld(_l.set(0, 0.2, 5.6)), colors: [0xffffff, 0xbfeaff, 0xffe9a8], count: 26, radius: 0.3, speed: 7, up: 1, size: 0.2, gravity: -9, life: 1.3 }); }
  }
}

/** 잠든 별등: 손을 대면 깨어나 신호(link)를 보낸다. ready()가 false면 아직 잠겨 있다 */
export class StarLamp {
  constructor(level, o) {
    this.o = o; this.pos = V(o.x, o.y, o.z); this.lit = 0; this.done = false; const c = o.color;
    this.g = new THREE.Group(); this.g.position.copy(this.pos); this.g.rotation.y = o.ry ?? 0; level.scene.add(this.g);
    const legs = [0, 1, 2, 3].map((i) => LP.place(LP.cyl(0.07, 0.09, 1.9, 5, 0xffd56b), { x: Math.cos(i * 1.571 + 0.785) * 0.78, y: 1.05, z: Math.sin(i * 1.571 + 0.785) * 0.78 }));
    this.g.add(mesh(LP.merge([LP.cyl(1.25, 1.5, 0.3, 10, 0xfff0e2), LP.cyl(0.95, 1.1, 0.75, 10, c, { jitter: 0.08 }).translate(0, 0.3, 0), ...legs, LP.cyl(0.15, 1.15, 0.7, 8, c).translate(0, 2.95, 0), LP.ico(0.2, 1, 0xffe27a).translate(0, 3.8, 0)])));
    this.star = new THREE.Group(); this.star.position.y = 1.95; this.body = mesh(starGeo(0.62, 0.34, 0x9a92b8)); this.star.add(this.body);
    const face = (open) => LP.merge([-1, 1].flatMap((s) => [LP.place(open ? LP.ico(0.075, 1, 0x3a2a55) : LP.box(0.15, 0.035, 0.04, 0x3a2a55), { x: s * 0.17, y: 0.04, z: 0.25, rz: open ? 0 : s * 0.25 }), LP.ico(0.06, 0, 0xff9fb8).translate(s * 0.27, -0.08, 0.23)]));
    this.sleep = mesh(face(false), 'std', false); this.awake = mesh(face(true), 'std', false); this.awake.visible = false; this.star.add(this.sleep, this.awake); this.g.add(this.star);
    this.halo = glowSprite(0xffdf80, 5, 0); this.halo.position.y = 1.95; this.g.add(this.halo); this.col = level.physics.addDynamic(new THREE.CylinderGeometry(1.05, 1.4, 3.4, 10).translate(0, 1.7, 0), this.g, { entity: this });
  }
  update(dt, t, game) {
    const pl = game.player;
    if (!this.done) {
      this.star.position.y = 1.95 + Math.sin(t * 1.5) * 0.05; this.star.rotation.z = Math.sin(t * 1.1) * 0.12;
      if (pl.state === 'play' && Math.hypot(pl.pos.x - this.pos.x, pl.pos.z - this.pos.z) < 2.8 && Math.abs(pl.pos.y - this.pos.y - 0.8) < 2.4) { if (this.o.ready?.() ?? true) this.wake(game); else game.hint('lamp' + this.o.name, this.o.locked); } return;
    }
    this.lit = Math.min(1, this.lit + dt * 1.6); this.star.rotation.y = t * 1.4; this.star.position.y = 1.95 + Math.sin(t * 2.4) * 0.12; this.star.scale.setScalar(1 + Math.sin(this.lit * Math.PI) * 0.6); this.halo.material.opacity = this.lit * (0.42 + Math.sin(t * 3) * 0.06);
  }
  wake(game) {
    this.done = true; this.star.remove(this.body); this.body.geometry.dispose(); this.body = mesh(starGeo(0.62, 0.34, 0xffdf5a), 'softglow', false); this.star.add(this.body); this.sleep.visible = false; this.awake.visible = true;
    game.audio.sfx('ignite'); game.toast(`${this.o.name} 별등이 깨어났어!`); game.particles.burst({ pos: _l.copy(this.pos).setY(this.pos.y + 2), colors: RAINBOW, count: 50, speed: 8, glow: 1.6, up: 0.6, size: 0.2, life: 1.3 }); game.onSolved(this, true); game.level.signal(this.o.link, game); this.o.onWake?.(game);
  }
}
/** 두 지점을 잇는 무지개가 자라난다 */
export class GrowingRainbow {
  constructor(level, geo) { this.m = new THREE.Mesh(geo, getMat('softglow')); this.m.visible = false; this.n = geo.attributes.position.count; this.k = -1; level.scene.add(this.m); }
  start() { this.k = 0; this.m.visible = true; }
  update(dt) { if (this.k < 0 || this.k >= 1) return; this.k = Math.min(1, this.k + dt * 0.5); this.m.geometry.setDrawRange(0, Math.floor(this.n / 6 * ease(this.k)) * 6); }
}
/** 나룻배: 올라타면 건너편으로 출발하고, 비어 있으면 손님이 있는 쪽으로 마중 나온다 */
export class Ferry {
  constructor(level, o) {
    this.o = o; this.a = V(...o.path[0]); this.b = V(...o.path[1]); this.len = this.a.distanceTo(this.b); this.u = 0; this.goal = 0; this.spd = 0; this.ride = 0; this.t = 0;
    this.g = new THREE.Group(); this.g.position.copy(this.a); this.g.add(mesh(o.geo)); if (o.deco) this.g.add(mesh(o.deco)); level.scene.add(this.g); this.col = level.physics.addDynamic(o.geo, this.g, { entity: this });
  }
  step(dt, game) {
    const pl = game.player, g = this.g.position, on = pl.state === 'play' && Math.abs(pl.pos.x - g.x) < 3.1 && Math.abs(pl.pos.z - g.z) < 1.9 && pl.pos.y > g.y && pl.pos.y < g.y + 6; this.t += dt;
    if (on) { const was = this.ride; this.ride += dt; if (was < 0.45 && this.ride >= 0.45) this.goal = this.u < 0.5 ? 1 : 0; } else { this.ride = 0; if (pl.onGround) this.goal = pl.pos.distanceToSquared(this.a) < pl.pos.distanceToSquared(this.b) ? 0 : 1; }
    const left = Math.abs(this.goal - this.u) * this.len; this.spd += (left > 0.02 ? Math.min(4, 0.5 + left * 1.6) - this.spd : -this.spd) * Math.min(1, dt * 3); this.u = LP.clamp(this.u + Math.sign(this.goal - this.u) * Math.min(left, this.spd * dt) / this.len);
    _p.lerpVectors(this.a, this.b, this.u); _p.y += Math.sin(this.t * 1.5) * 0.06; if (on && !pl.onGround) { pl.pos.x += _p.x - g.x; pl.pos.z += _p.z - g.z; } g.copy(_p);
  }
}
/** 둥실둥실 떠 있는 발판 */
export class Floaty {
  constructor(level, o) { this.o = o; this.t = o.phase ?? 0; this.g = new THREE.Group(); this.g.position.set(o.x, o.y, o.z); this.g.rotation.y = o.ry ?? 0; this.g.add(mesh(o.geo)); level.scene.add(this.g); this.sink = 0; this.col = level.physics.addDynamic(o.collider ?? o.geo, this.g, { entity: this }); }
  step(dt, game) { this.t += dt; const on = game.player.ground === this.col; this.sink += ((on ? 0.22 : 0) - this.sink) * Math.min(1, dt * 6); this.g.position.y = this.o.y + Math.sin(this.t * 1.1) * (this.o.amp ?? 0.15) - this.sink; }
}
/** 촛불 무리 (인스턴싱). out()하면 모두 꺼진다 */
export class Flames {
  constructor(level, pts) { this.pts = pts; this.k = 1; this.lit = true; this.m = new THREE.InstancedMesh(flameGeo(), getMat('glow'), pts.length); this.m.frustumCulled = false; level.scene.add(this.m); this.d = new THREE.Object3D(); }
  out(game) { this.lit = false; for (const [x, y, z] of this.pts) game.particles.burst({ pos: _l.set(x, y + 0.4, z), colors: [0xffffff, 0xd9d2ea], count: 5, radius: 0.15, speed: 1, gravity: 3, size: 0.24, grow: 1.4, life: 1.4 }); }
  update(dt, t) {
    if (!this.lit && this.k <= 0) return; if (!this.lit) this.k = Math.max(0, this.k - dt * 2);
    this.pts.forEach(([x, y, z, s = 1], i) => { const d = this.d; d.position.set(x, y, z); d.rotation.set(0, t + i, Math.sin(t * 7 + i * 2) * 0.12); d.scale.set(s * this.k, s * this.k * (1 + Math.sin(t * 11 + i * 1.7) * 0.18), s * this.k); d.updateMatrix(); this.m.setMatrixAt(i, d.matrix); }); this.m.instanceMatrix.needsUpdate = true;
  }
}
