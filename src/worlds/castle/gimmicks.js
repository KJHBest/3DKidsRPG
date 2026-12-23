// 달빛 성곽 전용 장치와 배치 도우미
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { glowSprite, glowTexture } from '../../gfx/materials.js';
import { mesh } from '../../world/entities.js';
import * as P from './parts.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;

function swayAttr(g, k = 0.16) { if (g.attributes.aSway) return; g.computeBoundingBox(); const p = g.attributes.position, a = new Float32Array(p.count), y0 = g.boundingBox.min.y; for (let i = 0; i < p.count; i++) a[i] = Math.min(1.4, (p.getY(i) - y0) * k); g.setAttribute('aSway', new THREE.BufferAttribute(a, 1)); }
/** 배치 도우미: 정적 배치 + 보이지 않는 벽 + 불빛을 한곳에서 모아 드로우콜을 아낀다 */
export class Kit {
  constructor(b) { this.b = b; this.ghosts = []; this.halos = new Map(); this.pools = []; this.batch = new Map(); this.far = []; }
  /** geo 배치. 발광/천 재질은 재질별 메시 하나로, o.far는 그림자 없는 원경 메시 하나로 합친다. o.col: 생략=모양 그대로 충돌, false=없음, 지오메트리=대체 충돌체(같은 자리에 놓인다). o.mat, o.cast */
  put(geo, at = {}, o = {}) {
    if (!geo) return; if (o.mat && o.mat !== 'std') { const g = LP.place(geo.clone(), at); if (o.mat === 'foliage') swayAttr(g, o.sway); if (!this.batch.has(o.mat)) this.batch.set(o.mat, []); this.batch.get(o.mat).push(g); return; }
    if (o.far) { this.far.push(LP.place(geo.clone(), at)); return; } const { col, ...rest } = o, proxy = col?.isBufferGeometry ? LP.place(col.clone(), at) : undefined;
    this.b.add(LP.place(geo.clone(), at), { ...rest, collide: col !== false && (rest.mat ?? 'std') === 'std', collider: proxy });
  }
  /** {std, glow} 묶음 배치 */
  set(m, at, o = {}) { this.put(m.std, at, o); this.put(m.glow, at, { mat: o.glow ?? 'softglow', cast: false }); this.put(m.leaf, at, { mat: 'foliage', sway: 0.04 }); }
  /** 카메라는 통과하고 플레이어만 막는 벽 (중심 바닥 기준) */
  ghost(x, y, z, w, h, d, ry = 0) { this.ghosts.push(LP.place(LP.box(w, h, d, 0xffffff), { x, y, z, ry })); }
  /** 원형 난간 위 투명벽. skip(각도)=>true 인 곳은 비운다 */
  rim(cx, y, cz, r, h, skip = () => false, n = 32) { for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU; if (!skip(a)) this.ghost(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r, TAU * r / n * 1.1, h, 0.5, Math.PI / 2 - a); } }
  /** 등불 후광(포인트 스프라이트) */
  halo(x, y, z, size = 3, color = 0xffb95a) { if (!this.halos.has(size)) this.halos.set(size, []); this.halos.get(size).push([x, y, z, new THREE.Color(color)]); }
  /** 바닥에 떨어진 따뜻한 빛 웅덩이 */
  pool(x, y, z, r = 3, color = 0xffa040, k = 0.35) { this.pools.push([x, y, z, r, new THREE.Color(color).multiplyScalar(k)]); }
  _keep(o) { o.userData.keep = true; this.b.scene.add(o); }
  /** 엔티티 메시를 Z 구역별로 묶어, 먼 구역은 통째로 그리지 않는다(드로우콜 절약). build 마지막에 호출 */
  zones(size = 36, view = 72) {
    const { scene, level } = this.b, zones = new Map(); for (const o of [...scene.children]) { if (o.isLight || o.isInstancedMesh || o.userData.keep || o === level.sky?.group || o === level.lights?.sun.target || (!o.isMesh && !o.isGroup)) continue; const i = Math.floor(o.position.z / size); if (!zones.has(i)) { const g = new THREE.Group(); scene.add(g); zones.set(i, g); } zones.get(i).add(o); }
    this.b.animate((dt, t, g) => { const z = g.camera.cam.position.z; for (const [i, grp] of zones) grp.visible = Math.abs((i + 0.5) * size - z) < size / 2 + view; });
  }
  flush() {
    const { b } = this, solo = (list, mat, cast) => { if (list.length) b.object(b.mesh(LP.merge(list), mat, cast)).userData.keep = true; };
    for (const [mat, list] of this.batch) solo(list, mat, mat === 'foliage'); solo(this.far, 'std', false);
    if (this.ghosts.length) { const o = new THREE.Object3D(); b.level.physics.addDynamic(LP.merge(this.ghosts), o, { ghost: true }); }
    for (const [size, list] of this.halos) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap((h) => h.slice(0, 3)), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(list.flatMap((h) => h[3].toArray()), 3));
      this._keep(new THREE.Points(g, new THREE.PointsMaterial({ map: glowTexture(), size, vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })));
    }
    if (this.pools.length) {
      const pos = [], uv = [], col = [];
      for (const [x, y, z, r, c] of this.pools) for (const [u, v] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) { pos.push(x + (u * 2 - 1) * r, y, z + (v * 2 - 1) * r); uv.push(u, v); col.push(c.r, c.g, c.b); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: glowTexture(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3 })); m.renderOrder = 1; this._keep(m);
    }
  }
}

/** 도개교 + 쇠창살: 같은 id의 화로 신호가 needs번 오면 다리가 내려오고 창살이 올라간다 */
export class DrawBridge {
  constructor(level, o) {
    this.id = o.id; this.needs = o.needs ?? 2; this.n = 0; this.t = 0; this.o = o; this.len = o.len ?? 13.4; this.w = o.w ?? 5.6; this.pos = V(o.x, o.y, o.z);
    this.up = -1.33; this.g = new THREE.Group(); this.g.position.copy(this.pos); this.g.rotation.x = this.up; level.scene.add(this.g);
    const parts = [], n = 14; for (let i = 0; i < n; i++) parts.push(LP.box(this.w, 0.3, this.len / n - 0.05, i % 3 ? P.C.wood : 0xb07d58, { seed: i, jitter: 0.1 }).translate(0, -0.3, (i + 0.5) * this.len / n));
    for (const s of [-1, 1]) parts.push(LP.box(0.3, 0.22, this.len, P.C.gold, { jitter: 0.03 }).translate(s * (this.w / 2 - 0.15), 0, this.len / 2)); // 금테
    parts.push(LP.place(P.roseWindow(1.5).std, { rx: Math.PI / 2, y: -0.42, z: this.len * 0.55 })); // 올라가 있을 때 보이는 밑면 문장
    this.g.add(mesh(LP.merge(parts))); this.col = level.physics.addDynamic(new THREE.BoxGeometry(this.w, 0.3, this.len).translate(0, -0.15, this.len / 2), this.g, { entity: this });
    // 신호 보석: 밝혀진 화로 수를 문 위에 보여준다
    this.gems = []; for (let i = 0; i < this.needs; i++) { const m = mesh(LP.ico(0.5, 0, 0xffffff), new THREE.MeshBasicMaterial({ color: 0x4a4080 })); m.position.set(o.x + (i - (this.needs - 1) / 2) * 2, o.y + 14.4, o.z + 0.9); level.scene.add(m); this.gems.push(m); }
    // 사슬
    this.chains = [-1, 1].map((s) => { const m = mesh(LP.box(0.14, 1, 0.14, 0x6d68a0, { jitter: 0.2 }).translate(0, -0.5, 0)); m.userData.s = s; level.scene.add(m); return m; });
    // 쇠창살 문
    const bars = [], bw = o.gateW ?? 5.6, bh = o.gateH ?? 6.5; for (let i = 0; i <= 6; i++) bars.push(LP.box(0.16, bh, 0.16, 0x565292, { jitter: 0.1, seed: i }).translate((i / 6 - 0.5) * bw, 0, 0)); for (let i = 0; i < 5; i++) bars.push(LP.box(bw, 0.16, 0.22, P.C.gold).translate(0, 0.7 + i * bh / 5.2, 0));
    this.port = new THREE.Group(); this.port.position.set(o.x, o.y, o.z - 3); this.port.add(mesh(LP.merge(bars))); level.scene.add(this.port); this.bh = bh;
    this.block = level.physics.addDynamic(new THREE.BoxGeometry(bw + 3, 26, 0.8).translate(0, 7, 0), this._anchor(o.x, o.y, o.z - 3), { entity: this, ghost: true });
    this._chains();
  }
  _anchor(x, y, z) { const a = new THREE.Object3D(); a.position.set(x, y, z); return a; }
  _chains() { for (const m of this.chains) { const s = m.userData.s, top = V(this.pos.x + s * (this.w / 2 + 0.3), this.pos.y + 11.5, this.pos.z + 0.4), end = V(s * (this.w / 2 - 0.15), 0.1, this.len * 0.86).applyEuler(this.g.rotation).add(this.pos), d = end.clone().sub(top); m.position.copy(top); m.quaternion.setFromUnitVectors(V(0, -1, 0), d.clone().normalize()); m.scale.y = d.length(); } }
  onContact(p) { if (this.n < this.needs) p.game.hint('bridge', '굳게 닫힌 성문이야. 화로를 모두 켜야 해!'); }
  signal(game) {
    if (this.n >= this.needs) return; this.gems[this.n].material.color.set(0xffb040).multiplyScalar(2); this.n++;
    if (this.n < this.needs) { game.toast(`화로 ${this.n}/${this.needs} — 하나만 더!`); return; }
    this.t = 0.001; this.block.enabled = false; game.audio.sfx('door'); game.toast('쿠구궁! 도개교가 내려온다!');
    game.camera.cinematic({ pos: V(this.pos.x + 9, this.pos.y + 7, this.pos.z + 27), look: V(this.pos.x, this.pos.y + 5, this.pos.z), time: 3.4 });
  }
  step(dt, game) {
    if (!(this.t > 0 && this.t < 1)) return; const was = this.t; this.t = Math.min(1, this.t + dt * 0.55);
    const k = this.t, drop = k * k * (2.2 - 1.2 * k), rock = k > 0.86 ? Math.sin((k - 0.86) / 0.14 * Math.PI) * 0.05 : 0; // 끝에서 한 번 통 튄다
    this.g.rotation.x = this.up * (1 - Math.min(1, drop * 1.06)) - rock; if (was < 0.86 && this.t >= 0.86) { game.camera.shake = 0.5; game.audio.sfx('boss_slam'); game.particles.burst({ pos: V(this.pos.x, this.pos.y + 0.2, this.pos.z + this.len), colors: [0xffffff, 0xb9b0e6], count: 40, radius: 2.5, speed: 6, size: 0.26 }); }
    if (this.t >= 1) this.g.rotation.x = 0;
  }
  update() { if (this.t > 0) { this.port.position.y = this.pos.y + Math.min(1, this.t * 1.3) * (this.bh - 0.4); if (this.t < 1) this._chains(); else if (!this.done) { this.done = true; this._chains(); } } }
}

/** 달 회전목마: 분수 위 하늘에 뜬 금빛 고리에 초승달 곤돌라 세 개가 매달려 돈다 */
export class MoonCarousel {
  constructor(level, o) {
    this.o = o; this.pos = V(o.x, o.y, o.z); this.r = o.r ?? 6; this.n = o.n ?? 3; this.a = 0; this.w = o.speed ?? 0.4; this.g = new THREE.Group(); this.g.position.copy(this.pos); level.scene.add(this.g);
    const ringY = 10,  parts = [LP.paint(new THREE.TorusGeometry(this.r, 0.16, 5, 30).rotateX(Math.PI / 2).translate(0, ringY, 0), P.C.gold), LP.paint(new THREE.TorusGeometry(this.r * 0.55, 0.1, 5, 24).rotateX(Math.PI / 2).translate(0, ringY + 0.6, 0), P.C.goldLt)], pads = [];
    for (let i = 0; i < this.n; i++) {
      const a = i / this.n * TAU, at = { x: Math.cos(a) * this.r, z: Math.sin(a) * this.r, ry: -a }; pads.push(LP.place(new THREE.CylinderGeometry(1.8, 1.7, 0.4, 12).translate(0, -0.2, 0), at)); parts.push(LP.place(P.moonPad(1.8), at));
      const cres = []; for (let k = 0; k <= 12; k++) { const q = -2.05 + k / 12 * 4.1; cres.push([Math.cos(q) * 2.3, Math.sin(q) * 2.3]); } for (let k = 12; k >= 0; k--) { const q = -1.95 + k / 12 * 3.9; cres.push([Math.cos(q) * 1.85 - 0.45, Math.sin(q) * 2.05]); }
      parts.push(LP.place(LP.extrude(cres, 0.24, P.C.gold).rotateY(-Math.PI / 2).translate(0, 2.05, -0.1), at)); for (const s of [-1, 1]) parts.push(LP.place(LP.cyl(0.035, 0.035, ringY - 4, 4, P.C.goldLt).translate(s * 0.25, 4, 0.9), at)); // 초승달 등받이와 줄
    }
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; parts.push(LP.place(LP.cone(0.22, 0.6, 4, i % 2 ? P.C.rose : P.C.cream).rotateX(Math.PI), { x: Math.cos(a) * this.r, z: Math.sin(a) * this.r, y: ringY - 0.05 })); }
    this.g.add(mesh(LP.merge(parts))); const s = glowSprite(0xffd98a, this.r * 2.2, 0.2); s.position.y = ringY; this.g.add(s);
    this.col = level.physics.addDynamic(LP.merge(pads.map((p) => LP.paint(p, 0xffffff))), this.g, { entity: this });
  }
  step(dt) { this.a = (this.a + this.w * dt) % TAU; this.g.rotation.y = -this.a; }
  /** 월드 각도 want(라디안)에 가장 먼저 도착할 곤돌라까지 남은 각도(진행 방향) */
  angleTo(want) { let best = TAU; for (let i = 0; i < this.n; i++) { const d = ((want - (this.a + i / this.n * TAU)) % TAU + TAU) % TAU; best = Math.min(best, d); } return best; }
}
