// 게임 상태 기계 + 메인 루프 + 진행/점수. UI/오디오/월드를 잇는 허브.
import * as THREE from 'three';
import { Renderer } from './Renderer.js';
import { Input } from './Input.js';
import { Save } from './Save.js';
import { CameraRig } from './CameraRig.js';
import { Level, applyThemeUniforms } from '../world/Level.js';
import { Particles } from '../gfx/Particles.js';
import { U } from '../gfx/materials.js';
import { Player } from '../player/Player.js';
import { Stage } from '../player/Stage.js';
import { UI } from '../ui/UI.js';
import { Audio } from '../audio/Audio.js';
import { WORLDS, loadWorld } from '../worlds/index.js';

const STEP = 1 / 60;
export class Game {
  constructor(canvas) {
    this.canvas = canvas; this.save = new Save(); this.WORLDS = WORLDS; const params = (this.params = new URLSearchParams(location.search)); this.debug = params.has('test');
    const auto = matchMedia('(pointer: coarse)').matches ? 'medium' : 'high'; this.renderer = new Renderer(canvas, params.get('q') ?? this.save.data.settings.quality ?? auto);
    this.input = new Input(canvas); this.camera = new CameraRig(); this.audio = new Audio(this.save.data.settings); this.particles = { burst() {}, update() {}, setAmbient() {}, clear() {} };
    this.state = 'boot'; this.level = null; this.timers = []; this.hintAt = {}; this.player = new Player(this); this.stage = new Stage(this); this.ui = new UI(this); this.applyOutfit(); this.time = 0; this.fps = 60; this._low = 0;
  }
  // ── 화면 전환 ─────────────────────────────────────────
  toTitle() { this._leave(); this.state = 'title'; this.stage.setMode('title'); this.renderer.setView(this.stage.scene, this.stage.camera); this.stage.enter?.(); this.renderer.setGrade(this.stage.grade ?? {}); this.audio.music('title'); this.ui.showTitle(); }
  toMap() { this._leave(); this.state = 'map'; this.stage.setMode('map'); this.renderer.setView(this.stage.scene, this.stage.camera); this.stage.enter?.(); this.renderer.setGrade(this.stage.grade ?? {}); this.audio.music('title'); this.ui.showMap(); }
  /** 꾸미기 방. 월드 플레이 중에도 열 수 있고 닫으면 돌아간다 */
  toShop() { this.shopFrom = this.state === 'play' || this.state === 'pause' ? 'play' : this.state; this.state = 'shop'; this.stage.setMode('shop'); this.renderer.setView(this.stage.scene, this.stage.camera); this.stage.enter?.(); this.renderer.setGrade(this.stage.grade ?? {}); this.ui.showShop(); }
  closeShop() { this.applyOutfit(); this.save.write(); if (this.shopFrom === 'play' && this.level) { applyThemeUniforms(this.level.def.theme); this.renderer.setView(this.level.scene, this.camera.cam); this.renderer.setGrade(this.level.def.theme.grade); this.state = 'play'; this.ui.showHud(); } else if (this.shopFrom === 'map') this.toMap(); else this.toTitle(); }
  pause() { if (this.state !== 'play') return; this.state = 'pause'; this.audio.pause(true); this.ui.showPause(); }
  resume() { if (this.state !== 'pause') return; this.state = 'play'; this.audio.pause(false); this.input.poll(); this.ui.showHud(); }
  restart() { return this.enterWorld(this.level.def.id); }
  _leave() { this.timers.length = 0; if (this.level) { this.level.dispose(); this.level = null; } this.audio.pause(false); }
  isUnlocked(id) { const i = WORLDS.findIndex((w) => w.id === id); return i <= 0 || this.save.world(WORLDS[i - 1].id).cleared || this.params.has('unlock'); }
  async enterWorld(id) {
    this.state = 'loading'; const meta = WORLDS.find((w) => w.id === id); await this.ui.fade(true, meta?.name); const def = await loadWorld(id); this._leave(); this.loadLevel(def); this.state = 'play'; this.ui.setWorld(def); this.ui.showHud(); this.audio.music(id);
    if (!this.debug) { const s = def.spawn; this.camera.yaw = (s.yaw ?? 0) + 0.7; this.camera.pitch = 0.7; }
    await this.ui.fade(false); return def;
  }
  loadLevel(def) {
    const L = (this.level = new Level(this, def)); this.particles = new Particles(L.scene); this.particles.setAmbient(def.theme.ambient); this.player.addTo(L.scene); this.renderer.setView(L.scene, this.camera.cam); this.renderer.setGrade(def.theme.grade);
    const s = def.spawn; this.player.spawn({ x: s.x, y: s.y ?? L.b.heightAt(s.x, s.z) ?? 0, z: s.z }, s.yaw ?? 0); this.player.respawns = 0; this.camera.yaw = s.yaw ?? 0; this.camera.pitch = 0.42; this.camera.snap(this.player, L.physics); L.updateLight(this.player.pos);
    this.ui.setScore(0); this.ui.setCoins(this.save.data.coins); this.ui.setStars(L.starsGot); this.ui.setHearts(this.player.hearts, this.player.maxHearts); this.ui.setElement(null); this.combo = 0; this.comboT = 0; def.onStart?.(this, L);
  }
  applyOutfit() { const o = this.save.data.outfit; this.player.model.setOutfit(o); this.stage.setOutfit(o); }
  // ── 진행 ─────────────────────────────────────────────
  after(sec, fn) { this.timers.push({ t: sec, fn }); }
  addScore(n) { this.level.score += n; this.save.data.score += n; this.ui.setScore(this.level.score, n); }
  collectCoin(p) { this.comboT = 1.2; this.combo++; this.level.coinsGot++; this.save.data.coins++; this.audio.sfx('coin', { combo: this.combo }); this.addScore(10 + Math.min(40, Math.floor(this.combo / 5) * 5)); this.ui.setCoins(this.save.data.coins, this.combo); this.particles.burst({ pos: p, colors: [0xffe066, 0xffffff, 0xffb52e], count: 6, speed: 4, size: 0.11, glow: 1.8, life: 0.45 }); }
  collectStar(s) { this.level.starsGot[s.idx] = true; const w = this.save.world(this.level.def.id); w.stars[s.idx] = true; this.save.write(); this.addScore(500); this.ui.setStars(this.level.starsGot, s.idx); this.audio.sfx('star'); this.player.model.emote('star'); this.toast('별조각 발견!'); this.renderer.flash(0xfff0a0, 0.45); this.particles.burst({ pos: s.pos, colors: [0xffe066, 0xffffff, 0xff9fd0, 0x9fe8ff], count: 60, speed: 9, glow: 2, size: 0.2, life: 1.2 }); }
  onSolved(gate, small) { this.addScore(small ? 50 : 100); if (!small) { this.camera.shake = 0.35; this.audio.sfx('solve'); } this.player.model.emote('happy'); }
  hint(key, msg) { const now = this.time; if ((this.hintAt[key] ?? -99) > now - 9) return; this.hintAt[key] = now; this.ui.hint(msg, key); }
  toast(msg) { this.ui.toast(msg); }
  /** 장치가 열린 곳을 잠깐 비춘다 */
  showSpot(p, ry = 0) { const a = p.clone().add(new THREE.Vector3(Math.sin(ry) * 11, 5, Math.cos(ry) * 11)); const b = p.clone().add(new THREE.Vector3(-Math.sin(ry) * 11, 5, -Math.cos(ry) * 11)); const pos = a.distanceTo(this.player.pos) < b.distanceTo(this.player.pos) ? a : b; this.camera.cinematic({ pos, look: p, time: 2.2 }); }
  clearWorld() {
    if (this.state !== 'play') return; const L = this.level, id = L.def.id, w = this.save.world(id); this.addScore(1000); this.state = 'clear'; this.audio.sfx('clear'); this.player.model.emote('happy'); const first = !w.cleared, best = L.score > w.bestScore;
    w.cleared = true; w.bestScore = Math.max(w.bestScore, L.score); w.bestTime = w.bestTime ? Math.min(w.bestTime, L.time) : L.time; this.save.write();
    const i = WORLDS.findIndex((q) => q.id === id), next = WORLDS[i + 1] ?? null; for (let k = 0; k < 5; k++) this.particles.burst({ pos: this.player.pos, colors: [0xff6b9d, 0xffe066, 0x7dff9f, 0x7fd0ff, 0xc9a8ff], count: 40, speed: 6 + k * 2, up: 0.8, size: 0.22, life: 1.8, gravity: -7 });
    this.clearT = 0; this.ui.showClear({ def: L.def, score: L.score, coins: L.coinsGot, coinsTotal: L.coins.total, stars: [...L.starsGot], time: L.time, first, best, next, ending: !next });
  }
  // ── 루프 ─────────────────────────────────────────────
  start() { let last = performance.now(); const loop = (now) => { requestAnimationFrame(loop); const dt = Math.min(0.1, (now - last) / 1000); last = now; this.frame(dt); }; requestAnimationFrame(loop); document.addEventListener('visibilitychange', () => { if (document.hidden) { this.pause(); this.save.write(); } }); }
  frame(dt) { this.fps += (1 / Math.max(dt, 1e-3) - this.fps) * 0.05; this._autoQuality(dt); this.tick(dt); this.renderer.render(dt); }
  _autoQuality(dt) { // 5초 이상 28fps 미만이면 한 단계 낮춘다 (사용자가 직접 고른 경우 제외)
    if (this.debug || this.save.data.settings.quality || this.state !== 'play') return; this._low = this.fps < 28 ? this._low + dt : 0; if (this._low > 5) { this._low = -5; const n = { high: 'medium', medium: 'low' }[this.renderer.quality]; if (n) { this.renderer.setQuality(n); this.renderer.setView(this.renderer.scene, this.renderer.camera); if (this.level) this.renderer.setGrade(this.level.def.theme.grade); } }
  }
  tick(dt) {
    this.time += dt; U.uTime.value += dt; this.renderer.update(dt); const inp = this.input.poll(); this.lastInput = inp;
    if (inp.pressed.has('Escape')) this.state === 'play' ? this.pause() : this.state === 'pause' ? this.resume() : this.state === 'shop' ? this.closeShop() : 0; if (inp.pressed.has('KeyC') && this.state === 'play') this.toShop();
    if (this.level && (this.state === 'play' || this.state === 'clear')) {
      const n = Math.max(1, Math.ceil(dt / STEP - 1e-3)), h = dt / n, yaw = this.camera.yaw, s = Math.sin(yaw), c = Math.cos(yaw), busy = this.camera.cine || this.state === 'clear' || this.cutscene;
      let w = { x: inp.x * c - inp.y * s, z: -inp.x * s - inp.y * c, jump: inp.jump, jumpPressed: inp.jumpPressed, attack: inp.attack }; if (busy) w = { x: 0, z: 0, jump: false, jumpPressed: false, attack: false }; if (this.autopilot) w = this.autopilot(dt) ?? w;
      for (let i = 0; i < n; i++) { this.level.step(h, w); w.jumpPressed = false; w.attack = false; }
      for (let i = this.timers.length - 1; i >= 0; i--) { const t = this.timers[i]; if ((t.t -= dt) <= 0) { this.timers.splice(i, 1); t.fn(); } }
      if (this.comboT > 0 && (this.comboT -= dt) <= 0) { this.combo = 0; this.ui.setCoins(this.save.data.coins, 0); }
      if (this.level) { this.level.update(dt); this.player.updateVisual(dt); U.uPlayer.value.copy(this.player.pos); if (this.state === 'clear') { this.camera.yaw += dt * 0.5; this.camera.manual = 1; } this.camera.speed = this.save.data.settings.camSpeed; this.camera.update(dt, this.player, inp, this.level.physics); this.level.sky.update(dt, this.camera.cam.position); this.particles.update(dt, this.camera.cam.position); }
    } else if (['title', 'map', 'shop'].includes(this.state)) { this.stage.update(dt); }
    this.ui.update(dt);
  }
}
