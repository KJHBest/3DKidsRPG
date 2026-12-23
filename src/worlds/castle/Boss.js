// 보스 "심술 먹구름 대왕": 3페이즈(얼음 갑옷 → 불꽃 망토 → 물·용암 방울 몸)
//   갑옷을 맞는 속성으로 3번 벗긴다 → 어지러워한다 → 밟거나 박치기하면 1피해 → 3피해면 화해
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { getMat, glowSprite, patch } from '../../gfx/materials.js';
import { mesh } from '../../world/entities.js';
import { ELEMENTS } from '../../player/Player.js';
import { C } from './parts.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), _v = V(0, 0, 0), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = V(1, 1, 1), TAU = Math.PI * 2;
export const BOSS_NAME = '심술 먹구름 대왕';
const HP = 3, ARMOR = 3, BODY_R = 2.1;
const PHASES = [
  { need: 'fire', name: '얼음 갑옷', tint: 0xc9e4ff, wave: 0xbfeeff, line: '흥! 내 얼음 갑옷은 절대 안 녹아!', hint: '얼음 갑옷이야! 불의 코인을 먹고 불꽃을 쏘자!' },
  { need: 'water', name: '불꽃 망토', tint: 0xffc3b0, wave: 0xff9a4a, line: '앗 차차! 이번엔 활활 불꽃 망토다!', hint: '불꽃 망토야! 물의 코인을 먹고 물방울을 쏘자!' },
  { need: 'ice', name: '출렁 방울 몸', tint: 0x9fd6ff, wave: 0x6fc8ff, line: '으으… 출렁출렁 방울 몸은 못 잡을걸!', hint: '출렁 방울 몸이야! 얼음 코인을 먹고 꽁꽁 얼리자!' },
];

export class CloudKing {
  /** o:{x,y,z(경기장 중심), r(경기장 반지름), coins:{fire:[x,z],water,ice}, home:[x,z], gate:{x,y,z,w}, onWin(game)} */
  constructor(level, o) {
    this.level = level; this.o = o; this.center = V(o.x, o.y, o.z); this.R = o.r; this.pos = V(o.home[0], o.y, o.home[1]); this.aim = V(0, 0, 0); this.reach = 2.5; this.reacts = ['fire', 'water', 'ice', 'bump'];
    this.active = false; this.state = 'sleep'; this.t = 0; this.clock = 0; this.hp = HP; this.phase = 0; this.armor = ARMOR; this.air = 0; this.nAtk = 0; this.scale = 1; this.touchCd = 0; this.waves = []; this.balls = []; this.mercy = 0;
    this.g = new THREE.Group(); this.g.position.copy(this.pos); level.scene.add(this.g); this.body = new THREE.Group(); this.g.add(this.body); this.sq = 0; this.sv = 0; this.spin = 0;
    this._buildBody(); this._buildArmor(); this._buildFx(); this._face('sleep'); this._syncAim();
  }
  get dizzy() { return this.state === 'dizzy'; }
  get need() { return PHASES[this.phase]?.need; }

  // ── 모델 ─────────────────────────────────────────────
  _buildBody() {
    const base = 0x6a6ba8, light = 0xbdbdec, B = this.body;
    this.skin = patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { rim: 1.6 }); const M = (g, cast = true) => { const m = mesh(g, this.skin, cast); m.receiveShadow = true; B.add(m); return m; };
    const blob = LP.roughen(new THREE.IcosahedronGeometry(BODY_R, 4), 0.045, 3).scale(1.06, 0.86, 1), p = blob.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.max(-1.35, p.getY(i)));
    const parts = [LP.paint(blob.translate(0, 1.35, 0), base, { top: light, topMix: 0.85, jitter: 0.04 })];
    for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + 0.28, r = 0.62 + ((i * 7) % 5) * 0.08, front = Math.sin(a) > 0.75; parts.push(LP.paint(LP.roughen(new THREE.IcosahedronGeometry(front ? r * 0.75 : r, 1), 0.05, i), base, { top: light, topMix: 0.6, seed: i }).translate(Math.cos(a) * 1.95, front ? 0.28 : 0.42, Math.sin(a) * 1.8)); } // 구름 치마
    for (const [x, y, z, r] of [[-1.55, 2.25, -0.35, 0.62], [1.55, 2.25, -0.35, 0.62], [-0.95, 2.8, -0.55, 0.66], [0.95, 2.8, -0.55, 0.66], [0, 2.7, -1.05, 0.8]]) parts.push(LP.paint(LP.roughen(new THREE.IcosahedronGeometry(r, 1), 0.05, r * 9), 0x8483c0, { top: 0xd0cff4, seed: 5 }).translate(x, y, z)); // 뭉게 머리
    M(LP.merge(parts));
    const cheeks = LP.merge([-1, 1].map((s) => LP.place(LP.ico(0.3, 1, 0xff9ab8), { x: s * 1.18, y: 1.32, z: 1.62, sz: 0.3, ry: s * 0.6 }))); B.add(mesh(cheeks, 'std', false));
    // 눈
    const white = LP.merge([-1, 1].map((s) => LP.place(LP.ico(0.47, 2, 0xffffff, { jitter: 0.01 }), { x: s * 0.66, y: 1.95, z: 1.72, sz: 0.42, ry: s * 0.32 }))); this.eyes = new THREE.Group(); this.eyes.add(mesh(white, 'std', false)); B.add(this.eyes);
    this.pupils = [-1, 1].map((s) => { const m = mesh(LP.merge([LP.place(LP.ico(0.25, 1, 0x241c4a, { jitter: 0 }), { sz: 0.35 }), LP.place(LP.ico(0.085, 0, 0xffffff), { x: 0.07, y: 0.1, z: 0.08 })]), 'softglow', false); m.userData.h = V(s * 0.62, 1.93, 1.94); m.position.copy(m.userData.h); this.eyes.add(m); return m; });
    const lid = (g, y = 1.92) => { const m = mesh(LP.merge([-1, 1].map((s) => LP.place(g.clone(), { x: s * 0.66, y, z: 1.95, ry: s * 0.28 }))), new THREE.MeshBasicMaterial({ color: 0x241c4a }), false); m.visible = false; B.add(m); return m; };
    this.happyEyes = lid(LP.paint(new THREE.TorusGeometry(0.27, 0.065, 4, 8, Math.PI), 0), 1.84); this.sleepEyes = lid(LP.box(0.6, 0.09, 0.08, 0));
    this.dizzyEyes = lid(LP.merge([0.8, -0.8].map((a) => LP.place(LP.box(0.62, 0.11, 0.08, 0).translate(0, -0.055, 0), { rz: a, z: 0.05 }))));
    // 눈썹
    this.brows = [-1, 1].map((s) => { const m = mesh(LP.bevelBox(0.92, 0.24, 0.26, 0.07, 0x38316e).translate(0, -0.12, 0), 'std', false); m.position.set(s * 0.68, 2.52, 1.75); m.rotation.order = 'YXZ'; m.rotation.y = s * 0.3; m.userData.s = s; B.add(m); return m; });
    // 입 모양 4종
    const dark = 0x3a1f4a, mouth = (g) => { const m = mesh(g, 'std', false); m.position.set(0, 1.27, 2.07); m.visible = false; B.add(m); return m; }, arc = (r, up, t = 0.09) => LP.paint(new THREE.TorusGeometry(r, t, 5, 9, Math.PI), dark).rotateZ(up ? Math.PI : 0);
    this.mouths = {
      frown: mouth(LP.merge([arc(0.44, false).translate(0, -0.2, 0), LP.place(LP.cone(0.12, 0.27, 4, 0xffffff), { x: 0.24, y: 0.14, rx: Math.PI, z: 0.06 }), LP.place(LP.cone(0.12, 0.27, 4, 0xffffff), { x: -0.24, y: 0.14, rx: Math.PI, z: 0.06 })])),
      shout: mouth(LP.merge([LP.place(LP.ico(0.44, 1, dark), { sz: 0.3, sy: 0.85 }), LP.place(LP.ico(0.24, 1, 0xff7a9a), { y: -0.18, z: 0.09, sz: 0.3, sy: 0.6 }), LP.box(0.4, 0.11, 0.1, 0xffffff).translate(0, 0.2, 0.08)])),
      wobble: mouth(LP.merge([-2, -1, 0, 1, 2].map((i) => LP.place(LP.box(0.24, 0.09, 0.1, dark), { x: i * 0.17, y: (i % 2 ? 0.07 : -0.03), rz: i % 2 ? 0.5 : -0.5 })))),
      smile: mouth(LP.merge([arc(0.34, true).translate(0, 0.12, 0)])),
    };
    // 삐뚤어진 왕관
    const cr = [LP.cyl(0.98, 0.88, 0.42, 10, C.gold, { jitter: 0.06 })]; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + Math.PI / 2; cr.push(LP.place(LP.cone(0.3, 0.72, 4, C.gold, { top: C.goldLt }), { x: Math.cos(a) * 0.78, z: Math.sin(a) * 0.78, y: 0.36 }), LP.ico(0.13, 1, C.goldLt).translate(Math.cos(a) * 0.78, 1.14, Math.sin(a) * 0.78), LP.place(LP.ico(0.15, 0, i % 2 ? 0x6fd0ff : 0xff5c86), { x: Math.cos(a) * 0.95, z: Math.sin(a) * 0.95, y: 0.2 })); }
    this.crown = mesh(LP.merge(cr)); this.crown.position.set(0.12, 3.05, -0.1); this.crown.rotation.set(-0.08, 0, -0.16); B.add(this.crown);
    // 친구가 되면 머리에 꽂아 줄 장미
    this.flower = mesh(LP.merge([LP.ico(0.34, 0, C.rose), ...[0, 1, 2, 3, 4].map((i) => LP.place(LP.ico(0.32, 0, C.roseLt), { x: Math.cos(i * 1.257) * 0.36, y: Math.sin(i * 1.257) * 0.36, sz: 0.4 }))])); this.flower.position.set(-1.2, 2.75, 0.9); this.flower.visible = false; B.add(this.flower);
  }
  /** 갑옷 조각은 페이즈마다 3덩이. 맞을 때마다 한 덩이씩 떨어진다 */
  _buildArmor() {
    const R = LP.rng(12), sector = (k, n, fn) => { const a = []; for (let i = 0; i < n; i++) a.push(fn(k * TAU / 3 + (i / (n - 1) - 0.5) * 1.75 + Math.PI * 1.5, i)); return LP.merge(a); };
    const low = (a) => (Math.sin(a) > 0.72 ? 0.55 : 1); // 얼굴 앞 조각은 낮게
    const ice = [0, 1, 2].map((k) => mesh(LP.merge([sector(k, 6, (a, i) => LP.place(LP.merge([LP.cyl(0.34, 0.42, 0.9 + (i % 2) * 0.5, 6, 0x8fdcff, { top: 0xe8fbff }), LP.cone(0.34, 0.6, 6, 0xffffff).translate(0, 0.9 + (i % 2) * 0.5, 0)]), { x: Math.cos(a) * 2.05, z: Math.sin(a) * 1.95, y: 0.1, ry: Math.PI / 2 - a, rx: 0.32, s: low(a) })), sector(k, 3, (a) => LP.place(LP.cone(0.36, 1.15, 5, 0xc9f3ff), { x: Math.cos(a) * 1.55, z: Math.sin(a) * 1.5 - 0.2, y: 2.25, ry: Math.PI / 2 - a, rx: 0.6 }))]), 'ice'));
    const flame = (s) => LP.merge([[0xff5a1e, 1, 0], [0xffb03a, 0.62, 0.16], [0xffeb9a, 0.34, 0.3]].map(([c, k, z]) => LP.paint(LP.roughen(new THREE.ConeGeometry(0.42 * k * s, 1.5 * k * s, 6, 2), 0.05), c).translate(0, 0.7 * k * s, z * s)));
    const fire = [0, 1, 2].map((k) => mesh(LP.merge([sector(k, 6, (a, i) => LP.place(flame(0.9 + (i % 2) * 0.35), { x: Math.cos(a) * 2.2, z: Math.sin(a) * 2.05, y: 0.1, ry: Math.PI / 2 - a, rx: 0.25, s: low(a) })), sector(k, 3, (a) => LP.place(flame(0.95), { x: Math.cos(a) * 1.45, z: Math.sin(a) * 1.45 - 0.25, y: 2.35, ry: Math.PI / 2 - a, rx: 0.5 }))]), 'softglow', false));
    const drop = (r, c, l) => LP.merge([LP.ico(r, 1, c, { top: l }), LP.cone(r * 0.72, r * 1.3, 7, l).translate(0, r * 0.62, 0)]);
    const back = (a) => { const d = Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2)); return Math.abs(d) < 1.05 ? Math.PI / 2 + (d < 0 ? -1 : 1) * (1.05 + Math.abs(d) * 0.3) : a; }; // 얼굴 앞 부채꼴은 비운다
    const wet = [0, 1, 2].map((k) => mesh(LP.merge([sector(k, 4, (a0, i, a = back(a0)) => LP.place(i % 2 ? drop(0.36, 0xff6a2e, 0xffd070) : drop(0.44, 0x3f9dff, 0xbdeaff), { x: Math.cos(a) * 3.05, z: Math.sin(a) * 3, y: 1 + (i % 3) * 0.75, rz: R.range(-0.3, 0.3) })), sector(k, 5, (a0, i, a = back(a0)) => LP.place(LP.ico(0.6, 1, i % 2 ? 0x4aa8ff : 0x7fd0ff), { x: Math.cos(a) * 2.4, z: Math.sin(a) * 2.25, y: 0.36, sy: 0.7 }))]), 'softglow', false));
    this.armorSets = [ice, fire, wet]; this.armorG = new THREE.Group(); this.body.add(this.armorG); for (const set of this.armorSets) for (const m of set) { m.visible = false; m.userData.k = 1; this.armorG.add(m); }
  }
  /** 충격파, 굴러가는 방울, 착지 예고 원, 정답 코인 빛기둥, 어지럼 별 */
  _buildFx() {
    const L = this.level, add = (m, v = false) => { m.visible = v; L.scene.add(m); return m; };
    this.waveMesh = new THREE.InstancedMesh(LP.merge([LP.ico(0.5, 1, 0xffffff, { jitter: 0.1 })]), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x7088c0, emissiveIntensity: 0.35 }), 72); this.waveMesh.frustumCulled = false; this.waveMesh.count = 0; L.scene.add(this.waveMesh);
    this.ballMeshes = [0, 1, 2].map((ph) => [0, 1, 2].map(() => { const c = [[0xa8e8ff, 0xffffff], [0xff6a2e, 0xffd070], [0x3f9dff, 0xc8f0ff]][ph], g = LP.merge([LP.ico(0.72, 1, c[0], { top: c[1], jitter: 0.08 }), ...[-1, 1].map((s) => LP.ico(0.11, 1, 0x241c4a).translate(s * 0.25, 0.14, 0.64)), LP.box(0.24, 0.06, 0.08, 0x241c4a).translate(0, -0.12, 0.68)]); return add(mesh(g, ph ? 'softglow' : 'std')); }));
    this.mark = add(new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff6a8a, transparent: true, opacity: 0.8, depthWrite: false }))); this.markIn = new THREE.Mesh(new THREE.CircleGeometry(0.82, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff6a8a, transparent: true, opacity: 0.25, depthWrite: false })); this.mark.add(this.markIn); this.mark.position.y = this.center.y + 0.07;
    this.beam = add(new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 14, 14, 1, true).translate(0, 7, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(0xffffff) }, t: { value: 0 } }, vertexShader: 'varying float y; varying float a; void main(){ y=uv.y; a=uv.x; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float y,a; uniform vec3 c; uniform float t; void main(){ float s=.6+.4*sin(a*50.+t*3.); gl_FragColor=vec4(c*s*pow(1.-y,1.6)*.75,1.); }' })));
    this.stars = new THREE.Group(); for (let i = 0; i < 4; i++) { const m = mesh(LP.ico(0.24, 0, 0xffe14a), 'glow', false); m.position.set(Math.cos(i * TAU / 4) * 1.6, 0, Math.sin(i * TAU / 4) * 1.6); this.stars.add(m); } this.stars.position.y = 4.5; this.stars.visible = false; this.body.add(this.stars);
    this.zzz = glowSprite(0xffe27a, 3, 0); this.zzz.position.y = 3; this.body.add(this.zzz);
    // 싸움 중에만 닫히는 구름 울타리
    const w = this.o.gate, puffs = []; for (let i = 0; i < 9; i++) puffs.push(LP.paint(LP.roughen(new THREE.IcosahedronGeometry(0.5 + (i % 3) * 0.1, 1), 0.05, i), 0x6f72ac, { top: 0xc4c6ea }).translate((i / 8 - 0.5) * w.w, 0.25 + (i % 2) * 0.35, 0)); this.fence = add(mesh(LP.merge(puffs))); this.fence.position.set(w.x, w.y, w.z);
    const a = new THREE.Object3D(); a.position.copy(this.fence.position); this.fenceCol = L.physics.addDynamic(new THREE.BoxGeometry(w.w + 2, 14, 0.8).translate(0, 7, 0), a, { entity: this, ghost: true }); this.fenceCol.enabled = false;
  }
  _face(kind) {
    this.mood = kind; const eyes = { sleep: 'sleepEyes', dizzy: 'dizzyEyes', happy: 'happyEyes', hurt: 'dizzyEyes' }[kind]; this.eyes.visible = !eyes; for (const k of ['sleepEyes', 'dizzyEyes', 'happyEyes']) this[k].visible = k === eyes;
    const m = { sleep: 'wobble', grumpy: 'frown', attack: 'shout', dizzy: 'wobble', hurt: 'shout', sad: 'frown', happy: 'smile' }[kind]; for (const k in this.mouths) this.mouths[k].visible = k === m;
    this.browTo = { sleep: 0, grumpy: 0.42, attack: 0.62, dizzy: -0.3, hurt: -0.45, sad: -0.5, happy: -0.12 }[kind];
  }
  _syncAim() { this.aim.set(this.pos.x, this.pos.y + this.air + 1.7 * this.scale, this.pos.z); }

  // ── 진행 ─────────────────────────────────────────────
  _go(state, face) { this.state = state; this.t = 0; if (face) this._face(face); }
  _say(game, line) { game.ui?.speech(BOSS_NAME, [line], this); this.sayT = 3.4; }
  _start(game) {
    this._go('intro', 'grumpy'); this.fence.visible = true; this.fenceCol.enabled = true; this.v = 5; game.ui?.setBoss?.(BOSS_NAME, this.hp, HP); game.audio.music?.('boss'); game.audio.sfx('boss_slam');
    this._say(game, '누구야! 내 낮잠을 깨운 게!'); game.camera.cinematic({ pos: V(this.pos.x + 3.5, this.pos.y + 3.4, this.pos.z + 10.5), look: V(this.pos.x, this.pos.y + 2.3, this.pos.z), time: 3 }); this.sv = 6;
  }
  _setPhase(game) {
    const P = PHASES[this.phase]; this.armor = ARMOR; for (const [i, set] of this.armorSets.entries()) for (const m of set) { m.visible = i === this.phase; m.userData.k = 0; m.userData.off = false; }
    this.tint = new THREE.Color(P.tint); this._say(game, P.line); game.audio.sfx({ fire: 'freeze', water: 'ignite', ice: 'splash' }[P.need]); game.particles.burst({ pos: this.aim, colors: [P.wave, 0xffffff], count: 50, radius: 1.8, speed: 8, size: 0.26, glow: 1.6 });
    game.after(1.2, () => { if (this.state !== 'friend') game.toast(P.hint); });
  }
  /** 갑옷 조각 떼기 */
  _peel(game, n = 1) {
    if (this.state === 'dizzy' || this.armor <= 0) return; const before = Math.ceil(this.armor); this.armor -= n; const after = Math.max(0, Math.ceil(this.armor)); this.sv = -4;
    if (after < before) { this.armorSets[this.phase].slice(after, before).forEach((m) => { m.userData.off = true; }); game.audio.sfx({ fire: 'melt', water: 'extinguish', ice: 'freeze' }[this.need]); game.particles.burst({ pos: this.aim, colors: [PHASES[this.phase].wave, 0xffffff], count: 30, radius: 1.8, speed: 8, size: 0.24 }); game.camera.shake = 0.3; game.addScore(30); }
    if (this.armor <= 0.001) { this.armor = 0; if (this.air > 0.4) this.pendingDizzy = true; else this._dizzy(game); }
  }
  _dizzy(game) { this.pendingDizzy = false; this.air = 0; this.mark.visible = false; this._go('dizzy', 'dizzy'); game.toast('어질어질! 지금이야, 콩 박치기하거나 밟아!'); game.audio.sfx('bump'); }
  /** 속성탄에 맞음 */
  hit(el, game) {
    if (this.state === 'dizzy') { if (game.player.pos.distanceTo(this.aim) < 4.6) this._damage(game); else { this.sv = -2; game.hint('bossNear', '가까이 가서 콩! 박치기하거나 머리를 밟아!'); } return; }
    if (!this.fighting) return; if (el === this.need) this._peel(game); else { game.audio.sfx('gate_hit'); this.sv = -1.5; game.hint('bossEl', `통통 튕겨냈어! ${ELEMENTS[this.need].name} 코인이 필요해!`); }
  }
  _damage(game) {
    if (this.state !== 'dizzy') return; const pl = game.player; this.hp--; this._go('hurt', 'hurt'); this.sv = -9; game.audio.sfx('boss_hit'); game.camera.shake = 0.7; game.renderer.flash(0xffffff, 0.35); game.addScore(300); game.ui?.setBoss?.(BOSS_NAME, this.hp, HP);
    game.particles.burst({ pos: this.aim, colors: [0xffe066, 0xffffff, 0xc9a8ff], count: 60, radius: 1.5, speed: 11, size: 0.28, glow: 1.8 }); this._push(pl, 7); pl.launch(9); pl.invul = Math.max(pl.invul, 1.4); // 맞힌 뒤에는 잠깐 안전
    if (pl.hearts < pl.maxHearts) { pl.hearts++; game.ui?.setHearts(pl.hearts, pl.maxHearts); game.audio.sfx('heart'); } this._clearAttacks();
  }
  _clearAttacks() { this.waves.length = 0; for (const b of this.balls) b.m.visible = false; this.balls.length = 0; this.mark.visible = false; }
  _push(pl, v) { _v.set(pl.pos.x - this.pos.x, 0, pl.pos.z - this.pos.z); if (_v.lengthSq() < 0.01) _v.set(0, 0, 1); _v.normalize(); pl.vel.x = _v.x * v; pl.vel.z = _v.z * v; }
  get fighting() { return ['idle', 'windup', 'air', 'land', 'rollup', 'rest'].includes(this.state); }

  /** 고정 스텝: 이동/공격/접촉 판정 */
  step(dt, game) {
    const pl = game.player, y0 = this.center.y; this.t += dt; this.clock += dt; this.touchCd -= dt; const T = this.t, dx = pl.pos.x - this.pos.x, dz = pl.pos.z - this.pos.z, d = Math.hypot(dx, dz), inside = Math.hypot(pl.pos.x - this.center.x, pl.pos.z - this.center.z) < this.R && pl.pos.y > y0 - 0.5;
    this.active = this.fighting || this.state === 'dizzy'; if (pl.state === 'bubble') this._clearAttacks();
    switch (this.state) {
      case 'sleep': if (inside && pl.pos.z < this.o.gate.z - 2.5) this._start(game); break;
      case 'intro': if (T > 3.1) { this._setPhase(game); this._go('idle', 'grumpy'); this.idle = 3.2; } break;
      case 'idle': // 통통 튀며 플레이어에게 슬금슬금
        if (d > 4.5 && inside) this._move(dx / d * 1.5 * dt, dz / d * 1.5 * dt); if (Math.floor(T * 1.6) !== Math.floor((T - dt) * 1.6)) this.sv = 2.2;
        if (T > this.idle && inside && pl.state === 'play') { this.nAtk++; if (this.nAtk % 2) this._aimJump(pl); else { this._go('rollup', 'attack'); this.sv = -3; } } break;
      case 'windup': if (T > 1.15) { this._go('air', 'attack'); this.from = this.pos.clone(); this.sv = 7; game.audio.sfx('jump2'); } break;
      case 'air': { const k = Math.min(1, T / 1.25); this.pos.x = LP.lerp(this.from.x, this.to.x, k); this.pos.z = LP.lerp(this.from.z, this.to.z, k); this.air = Math.sin(k * Math.PI) ** 0.85 * 5.2; if (k >= 1) this._land(game, pl); break; }
      case 'land': if (T > 1) { this._go('idle', 'grumpy'); this._rest(2.7); } break;
      case 'rollup': if (T > 1) { this._roll(pl); this._go('rest', 'grumpy'); } break;
      case 'rest': if (T > 1.6) { this._go('idle', 'grumpy'); this._rest(2.4); } break;
      case 'dizzy': if (T > 10) { this.armor = 1; const m = this.armorSets[this.phase][0]; m.userData.off = false; m.visible = true; this._go('idle', 'grumpy'); this.idle = 2; this._say(game, '휴, 정신 차렸다! 메롱~'); } break;
      case 'hurt': if (T > 1.7) { if (this.hp <= 0) this._lose(game); else { this.phase++; this._setPhase(game); this._go('idle', 'grumpy'); this._rest(3.4); } } break;
    }
    this._stepAttacks(dt, game, pl); this._touch(dt, game, pl, d); this._syncAim();
  }
  /** 봐주기: 공격에 맞을수록(최대 4번) 다음 공격까지 더 오래 쉬고, 하트가 하나면 일부러 빗맞힌다 */
  _hurtPlayer(pl, x, z) { if (pl.invul > 0) return; const h = pl.hearts; pl.hurt(V(x, 0, z)); if (pl.hearts < h || pl.state === 'bubble') this.mercy = Math.min(4, this.mercy + 1); }
  _rest(base) { this.idle = base + this.mercy * 0.9; }
  _move(x, z) { this.pos.x += x; this.pos.z += z; const cx = this.pos.x - this.center.x, cz = this.pos.z - this.center.z, r = Math.hypot(cx, cz), max = this.R - 8.5; if (r > max) { this.pos.x = this.center.x + cx / r * max; this.pos.z = this.center.z + cz / r * max; } }
  /** 플레이어 바로 앞을 노린다(정통으로 덮치지 않게 2.4m 짧게) */
  _aimJump(pl) {
    const dx = pl.pos.x - this.pos.x, dz = pl.pos.z - this.pos.z, d = Math.hypot(dx, dz) || 1, go = LP.clamp(d - 2.4, 0, 8.5), keep = this.pos.clone(); this._move(dx / d * go, dz / d * go); this.to = this.pos.clone(); this.pos.copy(keep);
    this._go('windup', 'attack'); this.sv = -5; this.mark.visible = true; this.mark.position.set(this.to.x, this.center.y + 0.07, this.to.z);
  }
  _land(game, pl) {
    this.air = 0; this.mark.visible = false; this.sv = -9; this._go('land', 'grumpy'); game.audio.sfx('boss_slam'); game.camera.shake = 0.55; game.particles.burst({ pos: V(this.pos.x, this.center.y + 0.3, this.pos.z), colors: [PHASES[this.phase].wave, 0xffffff], count: 34, radius: 2, speed: 8, size: 0.26 });
    this.waves.push({ x: this.pos.x, z: this.pos.z, r: 2.3, hit: false, max: pl.hearts <= 1 ? 6 : 13.5 }); if (this.pendingDizzy) this._dizzy(game);
  }
  _roll(pl) {
    const base = Math.atan2(pl.pos.x - this.pos.x, pl.pos.z - this.pos.z); this.sv = 5;
    for (let i = 0; i < 3; i++) { if (i === 1 && pl.hearts <= 1) continue; const a = base + (i - 1) * 0.62, m = this.ballMeshes[this.phase][i]; m.visible = true; this.balls.push({ m, x: this.pos.x + Math.sin(a) * 2.6, z: this.pos.z + Math.cos(a) * 2.6, vx: Math.sin(a) * 4.6, vz: Math.cos(a) * 4.6, a, t: 0 }); }
  }
  _stepAttacks(dt, game, pl) {
    const y0 = this.center.y, feet = pl.pos.y - pl.radius - y0, ok = pl.state === 'play';
    this.waves = this.waves.filter((w) => { w.r += dt * 6.2; if (!w.hit && ok && feet < 0.7 && Math.abs(Math.hypot(pl.pos.x - w.x, pl.pos.z - w.z) - w.r) < 0.5) { w.hit = true; this._hurtPlayer(pl, w.x, w.z); } return w.r < w.max; });
    this.balls = this.balls.filter((b) => {
      b.t += dt; b.x += b.vx * dt; b.z += b.vz * dt; const d = Math.hypot(pl.pos.x - b.x, pl.pos.z - b.z), end = b.t > 4.5 || Math.hypot(b.x - this.center.x, b.z - this.center.z) > this.R - 1.2; let pop = end;
      if (ok && d < 1.15 && feet < 1.5) { if (feet > 0.75 && pl.vel.y < 0) { pl.launch(11); game.collectCoin(pl.pos); game.audio.sfx('stomp'); } else this._hurtPlayer(pl, b.x, b.z); pop = true; } // 밟으면 코인!
      if (pop) { b.m.visible = false; game.particles.burst({ pos: V(b.x, y0 + 0.6, b.z), colors: [PHASES[this.phase].wave, 0xffffff], count: 16, speed: 5 }); } return !pop;
    });
  }
  /** 몸통 접촉. 정적/동적 콜라이더 대신 원기둥으로 직접 민다(크기가 변하므로) */
  _touch(dt, game, pl, d) {
    if (pl.state !== 'play') return; const s = this.scale, R = BODY_R * s + pl.radius, y = this.center.y + this.air, feet = pl.pos.y - pl.radius, H = 3.1 * s; if (d > R || feet > y + H + 0.3 || pl.pos.y + pl.radius < y) return;
    const above = feet > y + H * 0.62 && pl.vel.y < 0.5; if (this.state === 'dizzy') { if (this.t > 0.25) this._damage(game); return; }
    if (above) { pl.launch(this.state === 'friend' ? 14 : 12); this._push(pl, 5); this.sv = -7; game.audio.sfx('bounce'); if (this.fighting && pl.element === this.need) this._peel(game); else if (this.fighting) game.hint('bossTop', '아직 갑옷을 입고 있어! 먼저 갑옷을 벗기자!'); return; }
    const nx = (pl.pos.x - this.pos.x) / (d || 1), nz = (pl.pos.z - this.pos.z) / (d || 1); pl.pos.x = this.pos.x + nx * R; pl.pos.z = this.pos.z + nz * R; const vn = pl.vel.x * nx + pl.vel.z * nz; if (vn < 0) { pl.vel.x -= nx * vn; pl.vel.z -= nz * vn; }
    if (this.fighting && pl.element === this.need) this._peel(game, dt * 1.8); else if (this.fighting && this.touchCd <= 0) { this.touchCd = 1; this.sv = -3; this._push(pl, 7); game.audio.sfx('bump'); }
  }

  // ── 화해 ─────────────────────────────────────────────
  _lose(game) {
    this._go('sorry', 'sad'); this._clearAttacks(); this.beam.visible = false; game.ui?.setBoss?.(null); game.audio.music?.('castle'); for (const s of this.armorSets) for (const m of s) m.visible = false; this.tint = new THREE.Color(0xd8e6ff);
    game.particles.burst({ pos: this.aim, colors: [0xc9c4f2, 0xffffff, 0xffd0e4], count: 90, radius: 2, speed: 9, size: 0.4, grow: 1, gravity: 2, life: 1.6 }); game.ui?.speech(BOSS_NAME, ['미안해… 나도 친구가 갖고 싶었어.'], this); this.sayT = 99;
    game.camera.cinematic({ pos: V(this.pos.x + 2, this.pos.y + 1.9, this.pos.z + 5.4), look: V(this.pos.x, this.pos.y + 0.8, this.pos.z), time: 4.2 }); game.player.hearts = game.player.maxHearts; game.ui?.setHearts(game.player.hearts, game.player.maxHearts);
    game.after(2.6, () => { this._go('friend', 'happy'); this.flower.visible = true; this.sv = 6; game.audio.sfx('heart'); game.particles.burst({ pos: this.aim, colors: [0xff8fb0, 0xffc4e0, 0xffffff], count: 40, speed: 5, size: 0.2, gravity: 1, life: 1.4 }); });
    game.after(4.3, () => { this.fence.visible = false; this.fenceCol.enabled = false; this.o.onWin?.(game); });
  }

  // ── 연출(렌더 프레임) ─────────────────────────────────
  update(dt, t, game) {
    const pl = game.player, B = this.body, friend = this.state === 'friend' || this.state === 'sorry'; this.scale += ((friend ? 0.36 : 1 - (HP - this.hp) * 0.05) - this.scale) * Math.min(1, dt * 3);
    this.sv += (-this.sq * 95 - this.sv * 7) * dt; this.sq += this.sv * dt; const wind = this.state === 'windup' || this.state === 'rollup' ? -0.2 * Math.min(1, this.t * 3) : 0, wob = this.state === 'sleep' ? Math.sin(t * 1.6) * 0.05 : Math.sin(t * 3.2) * 0.02, k = LP.clamp(this.sq * 0.35 + wind + wob, -0.5, 0.5);
    this.g.position.set(this.pos.x, this.pos.y + this.air, this.pos.z); this.g.scale.setScalar(this.scale); B.scale.set(1 - k * 0.55, 1 + k, 1 - k * 0.55);
    const want = this.state === 'sleep' ? 0 : this.state === 'sorry' ? 0.35 : Math.atan2(pl.pos.x - this.pos.x, pl.pos.z - this.pos.z), df = Math.atan2(Math.sin(want - this.g.rotation.y), Math.cos(want - this.g.rotation.y)); if (this.state !== 'dizzy' && this.state !== 'air') this.g.rotation.y += df * Math.min(1, dt * 3.5);
    B.rotation.z = this.state === 'dizzy' ? Math.sin(t * 3.4) * 0.13 : this.state === 'rollup' ? Math.sin(t * 30) * 0.03 : 0; B.rotation.x = this.state === 'dizzy' ? Math.cos(t * 2.8) * 0.08 : 0;
    // 표정: 눈동자가 플레이어를 좇고 눈썹이 움직인다
    for (const p of this.pupils) { const h = p.userData.h; p.position.set(h.x + LP.clamp(df, -0.6, 0.6) * 0.2, h.y + LP.clamp((pl.pos.y - this.g.position.y - 1.5) * 0.05, -0.13, 0.13), h.z); p.scale.y = (t % 3.7) < 0.12 ? 0.1 : 1; }
    for (const b of this.brows) { b.rotation.z += (-b.userData.s * -this.browTo - b.rotation.z) * Math.min(1, dt * 9); b.position.y += ((this.browTo < 0 ? 2.72 : 2.5) - b.position.y) * Math.min(1, dt * 9); }
    this.crown.position.y = 3.05 + Math.abs(this.sq) * 0.5; if (friend) this.crown.rotation.z = -0.32; this.crown.rotation.y = Math.sin(t * 0.8) * 0.1;
    this.skin.color.lerp(_c.copy(this.tint ?? _white).multiplyScalar(friend ? 1.5 : 1), Math.min(1, dt * 4)); this.skin.emissive.setScalar(this.state === 'hurt' && this.t < 0.5 ? 0.5 * (0.5 + 0.5 * Math.sin(t * 50)) : 0);
    // 갑옷 조각
    if (this.phase === 2) { this.armorG.rotation.y = Math.sin(t * 1.3) * 0.22; this.armorG.position.y = Math.sin(t * 2.6) * 0.12 + 0.1; } for (const m of this.armorSets[Math.min(2, this.phase)]) { if (!m.visible) continue; m.userData.k += ((m.userData.off ? 0 : 1) - m.userData.k) * Math.min(1, dt * 6); const q = Math.max(0.001, m.userData.k); m.scale.set(1 + (1 - q) * (m.userData.off ? 0.7 : -0.5), q * (this.phase === 1 ? 1 + Math.sin(t * 11 + m.id) * 0.1 : 1), 1 + (1 - q) * (m.userData.off ? 0.7 : -0.5)); if (m.userData.off && q < 0.03) m.visible = false; }
    this.stars.visible = this.state === 'dizzy'; if (this.stars.visible) this.stars.rotation.y = t * 4;
    if (this.fighting && this.phase === 1 && Math.random() < dt * 20) game.particles.burst({ pos: _v.copy(this.aim), colors: ELEMENTS.fire.colors, count: 1, radius: 2.1, speed: 1, gravity: 6, size: 0.15, glow: 2 });
    if (this.state === 'sleep' && Math.random() < dt * 0.9) game.particles.burst({ pos: _v.set(this.pos.x + 0.8, this.pos.y + 3.6, this.pos.z + 0.8), color: 0xe8e4ff, count: 1, speed: 0.4, gravity: 1.5, size: 0.3, life: 2.2, glow: 1.1 });
    // 착지 예고 원
    if (this.mark.visible) { const p = this.state === 'windup' ? Math.min(1, this.t / 0.4) : 1; this.mark.scale.setScalar(2.9 * p); this.mark.position.y = this.center.y + 0.07; this.markIn.scale.setScalar(this.state === 'air' ? Math.min(1, this.t / 1.25) : 0.3 + 0.1 * Math.sin(t * 14)); }
    // 정답 코인 빛기둥
    const need = this.need, show = this.fighting && need && pl.element !== need; this.beam.visible = !!show; if (show) { const [x, z] = this.o.coins[need]; this.beam.position.set(x, this.center.y, z); this.beam.material.uniforms.c.value.set(ELEMENTS[need].color); this.beam.material.uniforms.t.value = t; }
    this._drawAttacks(t); if (this.fence.visible) this.fence.scale.y = 1 + Math.sin(t * 2) * 0.05;
    // 말풍선 정리: 시간이 지나거나, 친구가 된 뒤엔 가까울 때만
    if (this.sayT < 90 && this.sayT > 0 && (this.sayT -= dt) <= 0) game.ui?.speech(null, null, this);
    if (this.state === 'friend') { const near = pl.pos.distanceTo(this.pos) < 4; if (near && !this.near) game.ui?.speech(BOSS_NAME, ['와줘서 고마워! 우리 이제 친구지?', '무지개 문 열어뒀어. 별나라에서 만나!'], this); if (!near && this.near !== false && this.t > 2.5) game.ui?.speech(null, null, this); this.near = near || (this.t < 2.5 ? undefined : false); if (Math.floor(t * 0.7) !== Math.floor((t - dt) * 0.7)) this.sv = 4; }
  }
  _drawAttacks(t) {
    let n = 0; const col = _c.set(PHASES[Math.min(2, this.phase)].wave); this.waveMesh.material.color.copy(col); this.waveMesh.material.emissive.copy(col);
    for (const w of this.waves) for (let i = 0; i < 36 && n < 72; i++) { const a = i / 36 * TAU, x = w.x + Math.cos(a) * w.r, z = w.z + Math.sin(a) * w.r; if (Math.hypot(x - this.center.x, z - this.center.z) > this.R - 0.4) continue; const s = (1.05 + Math.sin(i * 2.3 + t * 12) * 0.22) * Math.min(1, (w.max + 0.5 - w.r) / 3) * (0.6 + Math.min(1, w.r / 9) * 0.7); this.waveMesh.setMatrixAt(n++, _m.compose(_v.set(x, this.center.y + 0.2, z), _q.identity(), _s.set(s, s * 1.1, s))); }
    this.waveMesh.count = n; this.waveMesh.instanceMatrix.needsUpdate = true;
    for (const b of this.balls) { b.m.position.set(b.x, this.center.y + 0.72 + Math.abs(Math.sin(b.t * 4)) * 0.35, b.z); b.m.rotation.set(0, b.a, 0); b.m.rotateX(b.t * 1.2 % 0.5 - 0.25); }
  }
}
const _c = new THREE.Color(), _white = new THREE.Color(0xffffff);
