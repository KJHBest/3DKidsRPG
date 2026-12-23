// 하나의 월드 인스턴스: 씬/조명/하늘/물리/엔티티의 수명 관리
import * as THREE from 'three';
import { Physics } from '../core/Physics.js';
import { Sky } from '../gfx/Sky.js';
import { U } from '../gfx/materials.js';
import { WorldBuilder } from './WorldBuilder.js';
import { Shot } from './entities.js';

const _v = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3();
export function applyThemeUniforms(th) {
  U.uSunDir.value.set(...(th.sun.dir ?? [0.5, 0.8, 0.3])).normalize(); U.uSunColor.value.set(th.sun.color ?? 0xfff0d0);
  U.uFogColor.value.set(th.fog.color); U.uFogGlow.value.set(th.fog.glow ?? th.fog.color); U.uFogRange.value.set(th.fog.near ?? 45, th.fog.far ?? 190);
  U.uFogHeight.value.set(...(th.fog.height ?? [-6, 10, 0])); U.uRimColor.value.set(th.rim?.color ?? 0xfff2d8); U.uRim.value = th.rim?.strength ?? 0.35; U.uWind.value = th.wind ?? 0.35;
}
export function makeLights(th, scene, shadowSize, span = 34) {
  const hemi = new THREE.HemisphereLight(th.hemi.sky, th.hemi.ground, th.hemi.intensity ?? 1.4); scene.add(hemi);
  const sun = new THREE.DirectionalLight(th.sun.color ?? 0xffffff, th.sun.intensity ?? 2.6);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(shadowSize); const c = sun.shadow.camera; c.left = c.bottom = -span; c.right = c.top = span; c.near = 1; c.far = 170; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; sun.shadow.intensity = th.sun.shadow ?? 0.85;
  scene.add(sun, sun.target); return { hemi, sun, span };
}
export class Level {
  constructor(game, def) {
    this.game = game; this.def = def; this.scene = new THREE.Scene(); this.physics = new Physics(); this.entities = []; this.reactors = []; this.shots = []; this.animated = []; this.slips = []; this.killY = def.killY ?? -18; this.time = 0; this.score = 0; this.coinsGot = 0; this.starsGot = [false, false, false]; this.zones = []; this.zone = null; this.quests = []; this.culls = []; this.cullT = 0;
    applyThemeUniforms(def.theme); this.lights = makeLights(def.theme, this.scene, game.renderer.q.shadow); this.sky = new Sky(def.theme); this.scene.add(this.sky.group);
    this.b = new WorldBuilder(game, this); def.build(this.b); this.b.finish();
  }
  // ── 거리 숨김 ── 큰 월드에서 먼 것은 그리지도 계산하지도 않는다
  /** 제자리에 있는 물체를 등록. 표면까지의 거리가 far를 넘으면 숨긴다 */
  cullable(obj, far) { if (!Number.isFinite(far)) return null; const c = { obj, far, off: false, s: null }; this.culls.push(c); return c; }
  _cull(eye) {
    for (const c of this.culls) { if (!c.s) { const bs = c.obj.isInstancedMesh ? (c.obj.computeBoundingSphere(), c.obj.boundingSphere) : new THREE.Box3().setFromObject(c.obj).getBoundingSphere(new THREE.Sphere()); c.s = bs.clone(); if (c.obj.isInstancedMesh) c.s.applyMatrix4(c.obj.matrixWorld); } const off = c.s.center.distanceTo(eye) - c.s.radius > c.far + (c.off ? 0 : 6); if (off !== c.off) { c.off = off; c.obj.visible = !off; } }
    const far = this.def.cullEntity ?? 130; for (const e of this.entities) { const o = e.g; if (!o?.isObject3D || e.cull === false) continue; const d = (e.pos?.isVector3 ? e.pos : o.position).distanceTo(eye) - (e.size ?? 4), off = d > far + (e.off ? 0 : 6); if (off === !!e.off) continue; e.off = off; if (off) { e._parent = o.parent; o.removeFromParent(); } else e._parent?.add(o); }
  }
  // ── 구역 · 할 일 ─────────────────────────────────────
  _zones(p) {
    let best = null; for (const z of this.zones) { const d = Math.hypot(p.x - z.x, p.z - z.z) / z.r; if (d < 1 && (!best || d < best.d)) best = { z, d }; } const z = best?.z ?? this.zone; if (z === this.zone) return; this.zone = z; const first = !z.seen; z.seen = true; this.game.ui?.zone?.(z, first); if (first) { this.game.audio.sfx('zone'); this.game.addScore(50); }
  }
  /** 할 일 진행. 이미 끝났거나 없는 id면 무시 */
  progress(id, n = 1) { const q = this.quests.find((v) => v.id === id); if (!q || q.done) return; q.n = Math.min(q.need, q.n + n); q.done = q.n >= q.need; this.game.onQuest(q); }
  addEntity(e) { this.entities.push(e); if (e.reacts) this.reactors.push(e); }
  /** 신호 전달: link id가 같은 Door 등 signal()을 가진 엔티티로 */
  signal(id, game) { for (const e of this.entities) if (e.id === id && e.signal) e.signal(game); }
  floe(x, y, z) { if (this.floes.add(x, y, z)) { this.game.audio.sfx('floe'); this.game.particles.burst({ pos: _v.set(x, y + 0.1, z), color: 0xe8fbff, count: 4, speed: 2.5, size: 0.1, radius: 0.7 }); } }
  /** 벽 너머의 장치는 조준하지 않는다 */
  _sees(from, e, d) { const h = this.physics.raycast(_a.copy(from).setY(from.y + 0.4), _b.subVectors(e.aim, _a).normalize(), d, { staticOnly: true }); return !h || h.distance > d - (e.reach ?? 1.2) - 0.9; }
  fire(pl) {
    const fx = Math.sin(pl.facing), fz = Math.cos(pl.facing), el = pl.element; let best = null, bs = 1e9;
    for (const e of this.reactors) {
      if (!e.active || !e.reacts.includes(el ?? 'bump')) continue; _v.subVectors(e.aim, pl.pos); const d = _v.length(); if (d > (el ? 17 : 3.2)) continue;
      const dot = (_v.x * fx + _v.z * fz) / (Math.hypot(_v.x, _v.z) || 1); if (dot < 0.25 && d > 3) continue; if (el && !this._sees(pl.pos, e, d)) continue; const s = d * (1.6 - dot); if (s < bs) { bs = s; best = e; }
    }
    if (!el) { pl.vel.x += fx * 7; pl.vel.z += fz * 7; this.game.audio.sfx('bump'); if (best) best.hit('bump', this.game); return; }
    this.game.audio.sfx('shoot_' + el); const dir = best ? _v.subVectors(best.aim, pl.pos).normalize().clone() : new THREE.Vector3(fx, 0.05, fz); if (best) pl.facing = Math.atan2(dir.x, dir.z);
    new Shot(this, el, pl.pos.clone().add(new THREE.Vector3(fx * 0.6, 0.2, fz * 0.6)), dir, best);
  }
  step(dt, inp) {
    const g = this.game, pl = g.player; this.time += dt;
    for (const e of this.entities) e.step?.(dt, g);
    this.physics.syncDynamics();
    pl.slip = this.slips.some((s) => s.contains(pl.pos.x, pl.pos.z) && Math.abs(pl.pos.y - pl.radius - s.y) < 1.2) ? 1 : 0;
    pl.step(dt, inp);
  }
  update(dt) {
    const g = this.game, t = this.time; if ((this.cullT -= dt) <= 0) { this.cullT = 0.15; this._cull(g.camera.cam.position); this._zones(g.player.pos); }
    for (const e of this.entities) if (!e.off) e.update?.(dt, t, g); for (const f of this.animated) f(dt, t, g);
    this.shots = this.shots.filter((s) => s.update(dt, t, g)); this.updateLight(g.player.pos);
  }
  updateLight(p) {
    const { sun, span } = this.lights, tx = (span * 2) / sun.shadow.mapSize.x * 4, d = U.uSunDir.value; // 텍셀 스냅으로 그림자 떨림 방지
    const x = Math.round(p.x / tx) * tx, y = Math.round(p.y / tx) * tx, z = Math.round(p.z / tx) * tx; sun.target.position.set(x, y, z); sun.position.set(x + d.x * 80, y + d.y * 80, z + d.z * 80); sun.target.updateMatrixWorld();
  }
  dispose() { for (const e of this.entities) if (e.off) this.scene.add(e.g); for (const e of this.entities) e.m?.dispose?.(); this.scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.material?.isShaderMaterial || o.isSprite) o.material.dispose(); }); this.lights.sun.dispose(); this.physics.dispose(); }
}
