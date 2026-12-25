// 게임 상태 기계 + 메인 루프 + 진행/점수. UI/오디오/월드를 잇는 허브.
import * as THREE from 'three';
import { Offline } from './Offline.js';
import { Renderer, down, UP, deviceQuality } from './Renderer.js';
import { Input } from './Input.js';
import { Save } from './Save.js';
import { CameraRig } from './CameraRig.js';
import { Guide } from './Guide.js';
import { Level, applyThemeUniforms } from '../world/Level.js';
import { Particles } from '../gfx/Particles.js';
import { U, warmMeshes } from '../gfx/materials.js';
import { Player } from '../player/Player.js';
import { cleanOutfit } from '../player/cosmetics.js';
import { Stage } from '../player/Stage.js';
import { UI } from '../ui/UI.js';
import { Audio } from '../audio/Audio.js';
import { WORLDS, loadWorld } from '../worlds/index.js';
import { captureMap } from '../world/mapImage.js';

const STEP = 1 / 60;
const SAVE_EVERY = 3; // 코인을 모으는 동안 이 간격(초)으로 저장한다
const BONUS = { clear: 100, star: 50, coins: 100 }; // 처음 한 번만 주는 코인
const STAR_COINS = [0xffe066, 0xffffff, 0xff9fd0, 0x9fe8ff];
const PARTY = [0xff6b9d, 0xffe066, 0x7dff9f, 0x7fd0ff, 0xc9a8ff];
const IDLE = { x: 0, z: 0, jump: false, jumpPressed: false, attack: false, leave: false };
const NO_PARTICLES = { burst() {}, update() {}, setAmbient() {}, clear() {} };

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.save = new Save();
    cleanOutfit(this.save.data.outfit);
    this.WORLDS = WORLDS;
    const params = (this.params = new URLSearchParams(location.search));
    this.debug = params.has('test');
    const set = this.save.data.settings;
    this.renderer = new Renderer(canvas, params.get('q') ?? set.quality ?? set.autoQuality ?? deviceQuality());
    this.renderer.onQuality = (q) => this.level?.setQuality(q);
    this.input = new Input(canvas);
    this.camera = new CameraRig();
    this.audio = new Audio(set);
    this.particles = NO_PARTICLES;
    this.state = 'boot';
    this.level = null;
    this.timers = [];
    this.hintAt = {};
    this.guide = null;
    /** 큰 줄거리에서 다음에 갈 곳(Vector3) — 미니맵 화살표용. 없으면 null */
    this.guideTarget = null;
    this.player = new Player(this);
    this.stage = new Stage(this);
    this.offline = new Offline(this);
    this.ui = new UI(this);
    this.applyOutfit();
    this.time = 0;
    this.fps = 60;
    this.saveT = 0;
    this.hot = 0; // 음악의 신나는 정도(놀이기구)
    this.owed = 0; // 지갑에는 이미 들어왔지만 화면에서는 아직 날아오는 중인 코인
    this.meter = { t: 0, n: 0, wait: 0, bad: 0, good: 0, raised: false };
  }

  // ── 화면 전환 ─────────────────────────────────────────
  toTitle() {
    this._leave();
    this.state = 'title';
    this._showStage('title');
    this.audio.music('title');
    this.ui.showTitle();
  }
  toMap() {
    this._leave();
    this.state = 'map';
    this._showStage('map');
    this.audio.music('title');
    this.ui.showMap();
  }
  /** 꾸미기 방. 월드 플레이 중에도 열 수 있고 닫으면 돌아간다 */
  toShop() {
    this.shopFrom = this.state === 'play' || this.state === 'pause' ? 'play' : this.state;
    this.state = 'shop';
    this.audio.pause(false); // 일시정지에서 왔어도 음악은 제 크기로
    this._showStage('shop');
    this.ui.showShop();
  }
  closeShop() {
    this.applyOutfit();
    this.save.write();
    if (this.shopFrom === 'play' && this.level) {
      applyThemeUniforms(this.level.def.theme, this.renderer.q.view);
      this.renderer.setView(this.level.scene, this.camera.cam);
      this.renderer.setGrade(this.level.def.theme.grade);
      this.state = 'play';
      this.audio.pause(false);
      this.input.poll(); // 상점에서 누르던 키가 점프·공격으로 이어지지 않게 버린다
      this._settle();
      this.ui.showHud();
    } else if (this.shopFrom === 'map') this.toMap();
    else this.toTitle();
  }
  _showStage(mode) {
    U.uFade.value.x = 0;
    this.stage.setMode(mode);
    this.renderer.setView(this.stage.scene, this.stage.camera);
    this.stage.enter?.();
    this.renderer.setGrade(this.stage.grade ?? {});
  }
  pause() {
    if (this.state !== 'play') return;
    this.state = 'pause';
    this.audio.pause(true);
    this.ui.showPause();
  }
  resume() {
    if (this.state !== 'pause') return;
    this.state = 'play';
    this.audio.pause(false);
    this.input.poll();
    this._settle();
    this.ui.showHud();
  }
  restart() {
    return this.enterWorld(this.level.def.id);
  }
  _leave() {
    this.timers.length = 0;
    this.owed = 0;
    this.guide = null;
    this.guideTarget = null;
    this.spot = null;
    this.cutscene = false;
    this.hot = 0;
    this.audio.setIntensity(0);
    if (this.level) {
      this.level.dispose();
      this.level = null;
      this.particles = NO_PARTICLES;
      this.save.write();
    }
    this.audio.pause(false);
  }
  /** free 월드(놀이공원)는 언제나 열려 있고, 나머지는 바로 앞의 free 아닌 월드를 깨면 열린다 */
  isUnlocked(id) {
    const i = WORLDS.findIndex((w) => w.id === id);
    if (i <= 0 || WORLDS[i].free || this.params.has('unlock')) return true;
    let p = i - 1;
    while (p > 0 && WORLDS[p].free) p--;
    // 이미 깬 세상은 앞 세상의 기록이 망가졌어도 잠그지 않는다
    return this.save.world(WORLDS[p].id).cleared || this.save.world(id).cleared;
  }
  /** 클리어 뒤에 권할 다음 세상. 놀이공원은 순서에 끼지 않는다 */
  _nextWorld(id) {
    const i = WORLDS.findIndex((w) => w.id === id);
    const story = WORLDS.filter((w) => !w.free);
    if (WORLDS[i]?.free) return story.find((w) => !this.save.world(w.id).cleared) ?? story[0];
    return WORLDS.slice(i + 1).find((w) => !w.free) ?? null;
  }
  /** 곧 들어갈 것 같은 세상의 코드를 미리 받아 둔다(못 받으면 들어갈 때 다시 받는다) */
  prepare(id) {
    loadWorld(id).catch(() => {});
  }
  async enterWorld(id) {
    this.state = 'loading';
    const meta = WORLDS.find((w) => w.id === id);
    await this.ui.fade(true, meta?.name);
    const def = await loadWorld(id);
    if (meta) def.name = meta.name; // 지도·커튼·클리어 화면이 모두 같은 이름을 쓴다
    this._leave();
    this.loadLevel(def);
    if (!this.debug) await this._warmUp();
    this.state = 'play';
    this.ui.setWorld(def);
    this.ui.showHud();
    this.audio.music(id);
    this._settle(2);
    await this.ui.fade(false);
    return def;
  }
  /** 커튼이 덮인 동안 셰이더와 지오메트리를 미리 준비한다. 준비 중에는 화면을 그리지 않는다 */
  async _warmUp() {
    const L = this.level;
    const restore = L.revealAll();
    this.warming = true;
    try {
      await this.renderer.warmUp(L.scene, this.camera.cam, warmMeshes());
    } finally {
      this.warming = false;
      restore();
    }
  }
  loadLevel(def) {
    const L = (this.level = new Level(this, def));
    this.particles = new Particles(L.scene);
    this.particles.setAmbient(def.theme.ambient);
    this.player.addTo(L.scene);
    this.renderer.setView(L.scene, this.camera.cam);
    this.renderer.setGrade(def.theme.grade);
    const s = def.spawn;
    this.player.spawn({ x: s.x, y: s.y ?? L.b.heightAt(s.x, s.z) ?? 0, z: s.z }, s.yaw ?? 0);
    this.player.respawns = 0;
    this.camera.yaw = s.yaw ?? 0;
    this.camera.pitch = s.pitch ?? 0.3;
    this.camera.snap(this.player, L.physics);
    L.updateLight(this.player.pos);
    L.nameCheckpoints(); // 경로가 살아 있는 레벨을 참조할 수 있으므로 this.level이 정해진 뒤에
    this.guide = new Guide(this, L);
    this.combo = 0;
    this.comboT = 0;
    this.owed = 0;
    this.ui.setScore(0);
    this.ui.setCoins(this.save.data.coins);
    this.ui.setStars(this.starList());
    this.ui.setHearts(this.player.hearts, this.player.maxHearts);
    this.ui.setElement(null);
    this.ui.setQuests?.(L.quests);
    def.onStart?.(this, L);
    if (L.goal && !def.free) this.after(9, () => this._tellGoal(def));
  }
  /** 아직 깨지 않은 세상에서는 어디까지 가면 되는지 처음에 한 번 알려 준다 */
  _tellGoal(def) {
    if (this.level?.def !== def || this.save.world(def.id).cleared) return;
    if (this.playing) return void this.after(9, () => this._tellGoal(def));
    this.hint('goal', '이 세상 끝에 있는 무지개 문까지 가 보자! 가는 길에 별조각 3개도 찾아봐.');
  }
  applyOutfit() {
    const o = this.save.data.outfit;
    this.player.model.setOutfit(o);
    this.stage.setOutfit(o);
  }

  // ── 진행 ─────────────────────────────────────────────
  /** 연출·클리어처럼 조작이 막힌 동안. 적은 멈추고 슬라임은 다치지 않는다 */
  get busy() {
    return !!(this.camera.cine || this.cutscene || this.state === 'clear');
  }
  /** 지금 하고 있는 미니게임(없으면 null) */
  get playing() {
    return this.level?.b.toy.kit.playing ?? null;
  }
  after(sec, fn) {
    this.timers.push({ t: sec, fn });
  }
  _runTimers(dt) {
    const due = [];
    for (const t of this.timers) if ((t.t -= dt) <= 0) due.push(t);
    if (!due.length) return;
    this.timers = this.timers.filter((t) => t.t > 0);
    const L = this.level;
    for (const t of due) if (this.level === L) t.fn();
  }
  addScore(n) {
    this.level.score += n;
    this.save.data.score += n;
    this.save.dirty = true;
    this.guide?.busy();
    this.ui.setScore(this.level.score, n);
  }
  _coinFx(p) {
    this.comboT = 1.2;
    this.combo++;
    this.audio.sfx('coin', { combo: this.combo });
    this.ui.setCoins(this.save.data.coins - this.owed, this.combo);
    this.particles.burst({
      pos: p,
      colors: [0xffe066, 0xffffff, 0xffb52e],
      count: 6,
      speed: 4,
      size: 0.11,
      glow: 1.8,
      life: 0.45,
    });
  }
  collectCoin(p) {
    this.level.coinsGot++;
    this.save.data.coins++;
    this._coinFx(p);
    this.addScore(10 + Math.min(40, Math.floor(this.combo / 5) * 5));
  }
  /** 보너스 코인 n개: 지갑에는 바로 넣고(도중에 나가도 잃지 않게), 화면에서는 차르륵 쌓인다 */
  giveCoins(n) {
    if (!(n > 0)) return;
    this.save.data.coins += n;
    this.save.dirty = true;
    this.owed += n;
    const steps = Math.min(n, 24);
    let left = n;
    for (let i = 0; i < steps; i++) {
      const part = Math.round(left / (steps - i));
      left -= part;
      this.after(0.3 + i * 0.05, () => {
        this.owed -= part;
        this._coinFx(this.player.pos);
      });
    }
  }
  /** 저장된 별 + 이번에 얻은 별 */
  starList() {
    const saved = this.save.world(this.level.def.id).stars;
    return this.level.starsGot.map((on, i) => on || saved[i]);
  }
  collectStar(s) {
    const L = this.level;
    const w = this.save.world(L.def.id);
    const fresh = !w.stars[s.idx];
    L.starsGot[s.idx] = true;
    w.stars[s.idx] = true;
    this.save.write();
    this.audio.sfx('star');
    this.player.model.emote('star');
    if (!fresh) {
      this.addScore(100);
      this.toast('전에 찾은 별조각이야! 점수만 받을게');
      this.particles.burst({ pos: s.pos, colors: STAR_COINS, count: 20, speed: 6, glow: 1.4, size: 0.14, life: 0.9 });
      return;
    }
    L.newStars[s.idx] = true;
    this.addScore(500);
    this.ui.setStars(this.starList(), s.idx);
    this.toast(`별조각 발견! 코인 ${BONUS.star}개도 받아!`);
    this.giveCoins(BONUS.star);
    this.renderer.flash(0xfff0a0, 0.45);
    this.particles.burst({ pos: s.pos, colors: STAR_COINS, count: 60, speed: 9, glow: 2, size: 0.2, life: 1.2 });
  }
  /** 길 위의 코인을 하나도 빠짐없이 모았다 */
  allCoins() {
    const w = this.save.world(this.level.def.id);
    const first = !w.allCoins;
    w.allCoins = true;
    this.save.write();
    this.addScore(500);
    this.audio.sfx('quest');
    this.player.model.emote('happy');
    this.toast(first ? `코인을 전부 모았어! 보너스 ${BONUS.coins}개!` : '코인을 전부 모았어! 대단해!');
    if (first) this.giveCoins(BONUS.coins);
  }
  onSolved(gate, small) {
    this.addScore(small ? 50 : 100);
    if (!small) {
      this.camera.shake = 0.35;
      this.audio.sfx('solve');
    }
    this.player.model.emote('happy');
  }
  /** 할 일이 진행되거나 끝났을 때 */
  onQuest(q) {
    this.guide?.busy();
    this.ui.questProgress?.(q);
    const L = this.level;
    const w = this.save.world(L.def.id);
    if (!q.done) {
      this.audio.sfx('tick');
      (w.steps ??= {})[q.id] = q.n; // 나갔다 와도 이어서 할 수 있게
      this.save.write();
      return;
    }
    w.quests[q.id] = true;
    if (w.steps) delete w.steps[q.id];
    this.audio.sfx('quest');
    this.player.model.emote('happy');
    this.toast(`${q.title} 완료!`);
    this.addScore(300);
    this.giveCoins(q.reward);
    this.particles.burst({
      pos: this.player.pos,
      colors: PARTY,
      count: 50,
      speed: 8,
      up: 0.8,
      size: 0.2,
      glow: 1.6,
    });
    if (!w.perfect && L.quests.every((v) => w.quests[v.id])) {
      w.perfect = true;
      this.after(2, () => this.ui.worldPerfect?.(L.def));
    }
    this.save.write();
  }
  /** 꾸미기를 선물로 얻는다. key: 'hat:conductor' */
  giveItem(key) {
    if (this.save.data.owned.includes(key)) return false;
    this.save.data.owned.push(key);
    this.save.write();
    this.ui.gotItem?.(key);
    return true;
  }

  // ── 지도 · 순간이동 ───────────────────────────────────
  /** 위에서 내려다본 월드 그림(처음 부를 때 한 번 그림). {canvas, x0,z0,x1,z1} */
  getMap() {
    return this.level && (this.level.map ??= captureMap(this));
  }
  /** 켜 둔 체크포인트로 순간이동 */
  warpTo(cp) {
    if (!this.level || !cp?.on) return false;
    if (this.state === 'pause') this.resume();
    const p = this.player;
    if (p.mounted) p.unmount();
    p.dismount();
    const at = cp.spot ?? cp.pos;
    p.state = 'play';
    p.model.setBubble?.(false);
    p.pos.set(at.x, at.y + p.radius + 0.3, at.z);
    p.vel.set(0, 0, 0);
    p.ride.set(0, 0, 0);
    p.safe = [p.pos.clone()];
    p.setCheckpoint(at, cp.yaw);
    p.invul = 1;
    this.guide?.busy();
    this.spot = null;
    this.camera.yaw = cp.yaw ?? this.camera.yaw;
    p.facing = this.camera.yaw + Math.PI;
    this.camera.snap(p, this.level.physics);
    this.level.refresh();
    this.renderer.flash(0xffffff, 0.8);
    this.audio.sfx('warp');
    this.particles.burst({ pos: p.pos, colors: [0xffffff, 0xc9a8ff, 0x9fe8ff], count: 40, speed: 7, glow: 1.8 });
    return true;
  }
  hint(key, msg) {
    const now = this.time;
    if ((this.hintAt[key] ?? -99) > now - 9) return;
    this.hintAt[key] = now;
    this.ui.hint(msg, key);
  }
  toast(msg) {
    this.ui.toast(msg);
  }
  /** 장치가 열린 곳을 잠깐 비춘다. 공중이면 착지한 뒤에, 놀이기구·탈것을 타는 중이면 생략한다 */
  showSpot(p, ry = 0) {
    this.spot = { p: p.clone(), ry, wait: 1.5 };
  }
  _runSpot(dt) {
    const s = this.spot;
    const pl = this.player;
    if (!s || this.busy) return;
    if (pl.mounted || pl.vehicle || pl.state !== 'play') {
      this.spot = null;
      return;
    }
    s.wait -= dt;
    if (!pl.onGround && s.wait > 0) return;
    this.spot = null;
    const side = new THREE.Vector3(Math.sin(s.ry) * 11, 5, Math.cos(s.ry) * 11);
    const a = s.p.clone().add(side);
    const b = s.p.clone().add(side.set(-side.x, 5, -side.z));
    const pos = a.distanceTo(pl.pos) < b.distanceTo(pl.pos) ? a : b;
    this.camera.cinematic({ pos, look: s.p, time: 2.2 });
  }
  clearWorld() {
    if (this.state !== 'play') return;
    const L = this.level;
    const id = L.def.id;
    const w = this.save.world(id);
    this.addScore(1000);
    this.state = 'clear';
    this.audio.sfx('clear');
    this.player.model.emote('happy');
    const first = !w.cleared;
    const best = L.score > w.bestScore;
    w.cleared = true;
    if (w.woke) w.woke = w.woke.filter((k) => !k.startsWith('plot:')); // 다음에 오면 줄거리를 새로 논다
    w.bestScore = Math.max(w.bestScore, L.score);
    w.bestTime = w.bestTime ? Math.min(w.bestTime, L.time) : L.time;
    if (first) this.giveCoins(BONUS.clear);
    this.save.write();
    for (let k = 0; k < 5; k++) {
      this.particles.burst({
        pos: this.player.pos,
        colors: PARTY,
        count: 40,
        speed: 6 + k * 2,
        up: 0.8,
        size: 0.22,
        life: 1.8,
        gravity: -7,
      });
    }
    const next = this._nextWorld(id);
    this.ui.showClear({
      def: L.def,
      score: L.score,
      coins: L.coins.got, // 길 위의 코인만: 분모와 같은 것을 센다
      coinsTotal: L.coins.total,
      extraCoins: L.coinsGot - L.coins.got, // 상자·적·놀이에서 얻은 것
      bonus: { clear: first ? BONUS.clear : 0, stars: L.newStars.filter(Boolean).length * BONUS.star },
      stars: this.starList(),
      newStars: [...L.newStars],
      time: L.time,
      first,
      best,
      next,
      ending: !next,
    });
  }

  // ── 루프 ─────────────────────────────────────────────
  start() {
    let last = performance.now();
    const loop = (now) => {
      requestAnimationFrame(loop);
      const real = (now - last) / 1000;
      last = now;
      if (!(real > 0)) return; // 같은 시각이나 거꾸로 간 시계
      this.frame(Math.min(0.1, real), real);
    };
    requestAnimationFrame(loop);
    this._watchTab();
  }
  /** 다른 앱·탭으로 가면 소리를 끄고 저장한다 */
  _watchTab() {
    const away = () => {
      this.pause();
      this.save.write();
      this.audio.suspend?.(true);
    };
    const back = () => {
      if (!document.hidden) this.audio.suspend?.(false);
    };
    document.addEventListener('visibilitychange', () => (document.hidden ? away() : back()));
    addEventListener('pagehide', away);
    addEventListener('pageshow', back);
    addEventListener('blur', () => this.pause());
    addEventListener('focus', back);
  }
  frame(dt, real = dt) {
    this.fps += (1 / Math.max(real, 1e-3) - this.fps) * 0.05;
    this._autoQuality(real);
    this.tick(dt);
    if (!this.warming) this.renderer.render(dt);
  }
  /** 월드에 막 들어왔거나 화면이 바뀐 직후의 느린 프레임은 재지 않는다 */
  _settle(sec = 1) {
    Object.assign(this.meter, { t: 0, n: 0, wait: sec });
  }
  /**
   * 자동 품질(직접 고르지 않았을 때만). 실제로 흐른 시간으로 2초씩 잰다.
   * 18fps 미만이면 곧바로 가장 가볍게, 28fps 미만이 두 번 이어지면 한 단계 낮춘다.
   * 한참 여유로우면 딱 한 번만 한 단계 올려 본다. 결과는 저장해 다음 접속의 시작 단계로 쓴다.
   */
  _autoQuality(real) {
    const m = this.meter;
    const set = this.save.data.settings;
    if (this.debug || set.quality || this.state !== 'play') return;
    if (real > 1) return this._settle(); // 잠깐 멈췄던 것(탭 전환 등)
    if (m.wait > 0) {
      m.wait -= real;
      return;
    }
    m.t += real;
    m.n++;
    if (m.t < 2) return;
    const fps = m.n / m.t;
    m.t = m.n = 0;
    m.bad = fps < 28 ? m.bad + 1 : 0;
    m.good = fps > 55 ? m.good + 1 : 0;
    const now = this.renderer.quality;
    let next = null;
    if (fps < 18) next = now === 'low' || now === 'mini' ? down(now) : 'low';
    else if (m.bad >= 2) next = down(now);
    else if (m.good >= 20 && !m.raised && now !== deviceQuality()) {
      m.raised = true;
      next = UP[now];
    }
    if (!next || next === now) return;
    this._setAuto(next);
  }
  _setAuto(name) {
    this.meter.bad = this.meter.good = 0;
    this.save.data.settings.autoQuality = name;
    this.save.write();
    this.renderer.setQuality(name);
    this._settle(1.5);
  }

  _keys(inp) {
    if (inp.pressed.has('Escape')) {
      if (this.state === 'play') this.pause();
      else if (this.state === 'pause') this.resume();
      else if (this.state === 'shop') this.closeShop();
    }
    if (this.state !== 'play') return;
    if (inp.pressed.has('KeyC')) this.toShop();
    else if (inp.pressed.has('KeyM')) this.ui.openWorldMap?.();
  }
  /** 화면 기준 입력을 월드 방향으로 */
  _move(inp, dt) {
    const s = Math.sin(this.camera.yaw);
    const c = Math.cos(this.camera.yaw);
    let w = {
      x: inp.x * c - inp.y * s,
      z: -inp.x * s - inp.y * c,
      jump: inp.jump,
      jumpPressed: inp.jumpPressed,
      attack: inp.attack,
      leave: inp.leave,
    };
    if (this.busy) w = { ...IDLE };
    if (this.autopilot) w = this.autopilot(dt) ?? w;
    return w;
  }
  _play(dt, inp) {
    const n = Math.max(1, Math.ceil(dt / STEP - 1e-3));
    const w = this._move(inp, dt);
    if (this.busy) this.player.shield = Math.max(this.player.shield, 1);
    for (let i = 0; i < n; i++) {
      this.level.step(dt / n, w);
      w.jumpPressed = false;
      w.attack = false;
      w.leave = false;
    }
    this._runTimers(dt);
    if (this.comboT > 0 && (this.comboT -= dt) <= 0) {
      this.combo = 0;
      this.ui.setCoins(this.save.data.coins - this.owed, 0);
    }
    if (this.save.dirty && (this.saveT -= dt) <= 0) {
      this.saveT = SAVE_EVERY;
      this.save.write();
    }
    if (this.level) this._show(dt, inp);
  }
  _show(dt, inp) {
    const L = this.level;
    this._runSpot(dt);
    this._excite(dt);
    L.update(dt);
    this.guide?.update(dt);
    if (this.level !== L) return;
    this.player.updateVisual(dt);
    if (this.state === 'clear') {
      this.camera.yaw += dt * 0.5;
      this.camera.manual = 1;
    }
    this.camera.speed = this.save.data.settings.camSpeed;
    this.camera.update(dt, this.player, inp, L.physics);
    const eye = this.camera.cam.position;
    L.sky.update(dt, eye);
    this.particles.update(dt, eye);
    this._seeThrough();
  }
  /** 빠른 놀이기구나 탈것을 타면 음악이 신나지고, 내리면 가라앉는다 */
  _excite(dt) {
    const p = this.player;
    const fast = Math.min(1, p.vel.length() / 11);
    const want = p.mounted || p.vehicle ? 0.25 + 0.75 * fast : 0;
    this.hot += (want - this.hot) * Math.min(1, dt * (want > this.hot ? 1.2 : 0.35));
    const next = this.hot < 0.08 ? 0 : this.hot;
    const now = this.audio.intensity;
    if (Math.abs(next - now) >= 0.1 || (!next && now)) this.audio.setIntensity(next);
  }
  /** 카메라와 슬라임 사이를 가리는 물체를 점무늬로 비운다. 연출 중에는 끈다 */
  _seeThrough() {
    const p = this.player;
    const riding = p.mounted || p.vehicle;
    U.uPlayer.value.copy(p.pos);
    U.uFade.value.set(this.camera.cine || this.camera.blend ? 0 : 1, riding ? 1.5 : 1.2, riding ? 2.6 : 1.7);
  }
  tick(dt) {
    if (!(dt > 0)) return;
    this.time += dt;
    U.uTime.value += dt;
    this.renderer.update(dt);
    const inp = this.input.poll();
    this.lastInput = inp;
    this._keys(inp);
    if (this.level && (this.state === 'play' || this.state === 'clear')) this._play(dt, inp);
    else if (['title', 'map', 'shop'].includes(this.state)) this.stage.update(dt);
    this.ui.update(dt);
  }
}
