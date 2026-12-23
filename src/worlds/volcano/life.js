// 화산 월드의 움직이는 것들: 엄마 화산(표정·분출), 물레망치, 광차, 거북 발판, 물고기, 아기 용, 열기구, 바퀴
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { glowSprite } from '../../gfx/materials.js';
import { C } from './palette.js';
import * as P from './props.js';
import { smokeColumn } from './fx.js';

const _v = new THREE.Vector3();
const grp = (b, ...parts) => { const g = new THREE.Group(); for (const [geo, mat, cast] of parts) if (geo) g.add(b.mesh(geo, mat ?? 'std', cast ?? (mat ?? 'std') === 'std')); return g; };
/** 플레이어가 d 안에 있을 때만 파티클 */
const close = (game, p, d) => p.distanceToSquared(game.player.pos) < d * d;

/** 엄마 화산 '퐁퐁이': 카메라와 함께 천천히 다가오는 랜드마크. 14초마다 퐁! 하고 분출 */
export function mamaVolcano(b) {
  const m = P.mamaVolcano(), g = grp(b, [m.body, 'std', false], [m.glow, 'softglow', false]), smoke = smokeColumn({ n: 10, h: 64, r: 6, size: 8, speed: 0.035, lean: 22 }), halo = glowSprite(0xff9a58, 78, 0.34);
  smoke.position.y = 60; halo.position.y = 62; g.add(smoke, halo); g.traverse((o) => { o.frustumCulled = false; o.receiveShadow = false; }); let next = 5, squash = 0;
  b.object(g, (dt, t, game) => {
    const c = game.camera.cam.position; g.position.set(84 + c.z * 0.14 + c.x * 0.5, c.y * 0.92 - 36, c.z * 0.84 - 206); g.rotation.y = Math.atan2(c.x - g.position.x, c.z - g.position.z);
    smoke.userData.tick(t); next -= dt; squash = Math.max(0, squash - dt * 0.8);
    if (next < 0) { next = 14; squash = 1; _v.set(g.position.x, g.position.y + 64, g.position.z); game.particles.burst({ pos: _v, colors: [0xffd45a, 0xff7a3a, 0xff9ac0, 0xfff0c0], count: 46, speed: 34, up: 0.82, size: 2.1, glow: 1.7, gravity: -15, life: 3.2, radius: 5, drag: 0.4 }); }
    const w = Math.sin(squash * Math.PI * 3) * squash * 0.06; g.scale.set(1 - w, 1 + w + Math.sin(t * 0.8) * 0.006, 1 - w); halo.material.opacity = 0.3 + squash * 0.35;
  }); return g;
}
/** 물레망치가 모루를 땅! 때린다 */
export function hammer(b, x, y, z, ry) {
  const h = P.tripHammer(); b.add(LP.place(h.frame, { x, y, z, ry })); const g = new THREE.Group(), arm = b.mesh(h.arm); g.position.set(x, y, z); g.rotation.y = ry; arm.position.y = 4.1; g.add(arm); let hit = false;
  const head = new THREE.Vector3(x - Math.cos(ry) * 3.4, y + 2.9, z + Math.sin(ry) * 3.4);
  b.object(g, (dt, t, game) => { const k = (t * 0.55) % 1, a = k < 0.7 ? LP.smooth(0, 0.7, k) : 1 - ((k - 0.7) / 0.1) ** 2; arm.rotation.z = -0.62 * Math.max(0, k < 0.8 ? a : Math.sin((k - 0.8) * 5 * Math.PI) * 0.07); if (k > 0.8 && !hit) { hit = true; if (close(game, head, 45)) game.particles.burst({ pos: head, colors: [0xffe28a, 0xffa43a, 0xffffff], count: 16, speed: 7, up: 0.5, size: 0.13, glow: 2, gravity: -14, life: 0.6 }); } if (k < 0.5) hit = false; });
}
/** 광차가 닫힌 선로를 돈다. pts: [[x,y,z],...] 닫힌 고리 */
export function loopCart(b, pts, speed, load) {
  const c = P.minecart({ load }), g = grp(b, [c.body], [c.glow, 'softglow', false]), v = pts.map((p) => new THREE.Vector3(...p)); v.push(v[0]); const seg = v.slice(1).map((p, i) => p.distanceTo(v[i])), total = seg.reduce((a, s) => a + s, 0); g.rotation.order = 'YXZ';
  b.object(g, (dt, t) => { let d = (t * speed) % total, i = 0; while (d > seg[i]) d -= seg[i++]; g.position.lerpVectors(v[i], v[i + 1], d / seg[i]); g.position.y += 0.2 + Math.abs(Math.sin(t * 11)) * 0.03; const e = v[i + 1], want = Math.atan2(-(e.z - v[i].z), e.x - v[i].x); g.rotation.y += Math.atan2(Math.sin(want - g.rotation.y), Math.cos(want - g.rotation.y)) * Math.min(1, dt * 7); });
  return g;
}
/** 바위거북 발판: path 왕복. 지느러미를 저으며 난다 */
export function turtle(b, path, o = {}) {
  const T = P.rockTurtle(o.r ?? 2.6), mp = b.movingPlatform({ path, geo: T.shell, speed: o.speed ?? 3, wait: o.wait ?? 1.4, glow: 0xffa56a }); mp.g.add(b.mesh(T.body)); const fl = [];
  for (const [s, f] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const h = new THREE.Group(), m = b.mesh(T.flipper); h.position.set(s * (o.r ?? 2.6) * 0.72, -0.8, f * 1.4); h.scale.setScalar(f > 0 ? 1 : 0.7); h.rotation.y = s > 0 ? -f * 0.45 : Math.PI + f * 0.45; h.add(m); mp.g.add(h); fl.push(m); }
  const a = path[0], c = path[path.length - 1], yaw = o.ry ?? Math.atan2(c[0] - a[0], c[2] - a[2]); mp.g.rotation.y = yaw; b.animate((dt, t) => fl.forEach((m, i) => { m.rotation.z = Math.sin(t * 3.2 + (i > 1 ? 1 : 0)) * 0.38; })); return mp;
}
/** 용암에서 포물선으로 뛰는 물고기 */
export function fish(b, x, y, z, o = {}) {
  const m = b.mesh(P.lavaFish()); m.scale.setScalar(o.s ?? 1); let was = false; const L = o.len ?? 5, per = o.period ?? 4, H = o.h ?? 3;
  b.object(m, (dt, t, game) => { const k = ((t + (o.phase ?? 0)) % per) / 1.3, on = k < 1; m.visible = on; if (on) { m.position.set(x + (k - 0.5) * L, y - 0.6 + Math.sin(k * Math.PI) * H, z); m.rotation.z = Math.cos(k * Math.PI) * 1.1; } if (on !== was) { was = on; if (close(game, _v.set(x, y, z), 45)) game.particles.burst({ pos: _v.set(x + (on ? -0.5 : 0.5) * L, y + 0.2, z), colors: [0xffd070, 0xff7a2a], count: 14, speed: 5, up: 0.8, size: 0.17, glow: 1.6 }); } });
}
/** 하늘을 도는 아기 용 */
export function dragon(b, cx, cy, cz, r, o = {}) {
  const D = P.babyDragon(o.color, o.belly), g = grp(b, [D.body]), wings = [1, -1].map((s) => { const h = new THREE.Group(), m = b.mesh(D.wing); h.position.set(s * 0.6, 0.5, -0.1); h.scale.x = s; h.add(m); g.add(h); return m; }); g.scale.setScalar(o.s ?? 1.3); g.rotation.order = 'YXZ';
  b.object(g, (dt, t) => { const a = t * (o.speed ?? 0.35) + (o.phase ?? 0); g.position.set(cx + Math.sin(a) * r, cy + Math.sin(a * 2.3) * 1.6, cz + Math.cos(a) * r); g.rotation.set(-Math.cos(a * 2.3) * 0.15, a + Math.PI / 2, -0.28); wings.forEach((w) => { w.rotation.z = Math.sin(t * 7) * 0.62 + 0.15; }); });
}
/** 떠다니는 열기구 */
export function balloon(b, x, y, z, o = {}) { const m = b.mesh(P.balloon(o.a, o.c), 'std', false); m.scale.setScalar(o.s ?? 1); b.object(m, (dt, t) => { m.position.set(x + Math.sin(t * 0.11 + z) * 6, y + Math.sin(t * 0.4 + x) * 1.4, z); m.rotation.y = t * 0.12; }); }
/** 계속 도는 바퀴 */
export function spinWheel(b, x, y, z, r, speed, ry = 0) { const g = new THREE.Group(), m = b.mesh(P.wheel(r)); g.position.set(x, y, z); g.rotation.y = ry; g.add(m); b.object(g, (dt, t) => { m.rotation.z = t * speed; }); return g; }
/** 펄럭이는 깃발 */
export function banner(b, x, z, color, h, ry = 0, y) { const B = P.banner(h, color); y ??= b.heightAt(x, z); b.add(LP.place(B.pole, { x, y, z, ry }), { collide: false }); const f = b.mesh(B.flag); f.position.set(x, y, z); b.object(f, (dt, t) => { f.rotation.y = ry + Math.sin(t * 1.9 + x) * 0.2; }); }
/** 증기 뿜기 (updraft와 함께): 하얀 뭉게김 + 잔방울 */
export function steam(b, x, y, z, r, h) {
  chimney(b, x, y + 0.2, z, { n: 8, h, r: r * 0.55, size: 0.55, speed: 0.32, lean: 0, color: 0xe8d8ee, top: 0xfff6f0 }); const p = new THREE.Vector3(x, y + 0.5, z);
  b.animate((dt, t, game) => { if (Math.random() < dt * 14 && close(game, p, 60)) game.particles.burst({ pos: p, colors: [0xffffff, 0xffe2d6], count: 1, radius: r * 0.8, speed: 1, up: 0.9, gravity: 5, drag: 0.6, vel: { x: 0, y: 5, z: 0 }, size: 0.14, glow: 1.3, life: h / 8 }); });
}
/** 굴뚝 연기 */
export function chimney(b, x, y, z, o) { const s = smokeColumn({ n: 6, h: 9, r: 0.5, size: 0.85, speed: 0.09, lean: 3, ...o }); s.position.set(x, y, z); b.object(s, (dt, t) => s.userData.tick(t + 100 + x)); }

/**
 * 멀리 있는 게임플레이 물체를 구역(24m) 단위로 숨겨 드로우콜을 아낀다.
 * level.scene에 직접 놓인 '위치가 있는' 물체만 대상. keep=항상 보이는 것
 */
export function zoneCull(game, level, keep, range = 100) {
  // 인스턴스 산포(풀·자갈)는 묶음 중심까지의 거리로
  const scatters = level.scene.children.filter((o) => o.isInstancedMesh && o.frustumCulled); for (const o of scatters) o.computeBoundingSphere();
  const zones = new Map(); for (const o of [...level.scene.children]) {
    if (o.isLight || keep.has(o) || o === level.sky.group || o === level.lights.sun.target || o === game.player.model.group || o === game.player.shadow || o.position.lengthSq() < 1e-6) continue;
    const k = Math.round(o.position.z / 24); if (!zones.has(k)) { const g = new THREE.Group(); g.userData.z = k * 24; zones.set(k, g); level.scene.add(g); } zones.get(k).add(o);
  }
  level.animated.push((dt, t, gm) => { const z = gm.camera.cam.position.z; for (const g of zones.values()) { const d = z - g.userData.z; g.visible = d < range && d > -40; } for (const o of scatters) o.visible = Math.abs(z - o.boundingSphere.center.z) < range; });
}
