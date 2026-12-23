// 모든 놀이기구의 공통 뼈대: 다가가면 탑승 → 폴짝 올라타기 → 타는 중 → 안전하게 내리기, 카메라, 보상, 도장
import { THREE, LP, mesh, V, UP, DOWN, TAU, clamp, ease, wrap, damp, safeSpot, safeVel, flight } from './util.js';

const HOP_G = V();
const _p = V();
const _q = new THREE.Quaternion();
const _f = V();

// ───────────────── 타는 곳 표시 ─────────────────
let padGeoCache;
/** 바닥의 점선 고리 + 통통 튀는 화살표. 모든 기구가 같은 모양을 써서 "여기로 가면 탄다"를 배우게 한다 */
function padGeo() {
  if (padGeoCache) return padGeoCache.clone();
  const parts = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    parts.push(LP.place(LP.bevelBox(0.5, 0.09, 0.2, 0.03, i % 2 ? 0xfff3b0 : 0xffc83d), { x: Math.sin(a) * 1.05, z: Math.cos(a) * 1.05, ry: a }));
  }
  const arrow = [[0, -0.55], [0.5, 0.05], [0.2, 0.05], [0.2, 0.55], [-0.2, 0.55], [-0.2, 0.05], [-0.5, 0.05]];
  parts.push(LP.extrude(arrow, 0.2, 0xffd23d, { bevel: 0.05 }).translate(0, 2.75, 0));
  return (padGeoCache = LP.merge(parts)).clone();
}

// ───────────────── 속도선 ─────────────────
/** 빠를 때 슬라임 옆을 스치는 바람 줄기 (월드에 하나) */
class Streaks {
  constructor(level) {
    const g = new THREE.BoxGeometry(0.035, 0.035, 1);
    this.m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, depthWrite: false }), 30);
    this.m.frustumCulled = false;
    this.m.visible = false;
    level.scene.add(this.m);
    const R = LP.rng(5);
    this.s = Array.from({ length: 30 }, () => ({ a: R() * TAU, r: R.range(2.2, 6.5), z: R.range(-16, 16), l: R.range(0.6, 1.5) }));
    this.m4 = new THREE.Matrix4();
  }
  update(dt, pos, vel) {
    const sp = vel.length();
    this.m.visible = sp > 11;
    if (!this.m.visible) return;
    const k = clamp((sp - 11) / 9);
    _f.copy(vel).divideScalar(sp);
    _q.setFromUnitVectors(HOP_G.set(0, 0, 1), _f);
    const sc = V();
    this.s.forEach((s, i) => {
      s.z -= sp * dt * 0.75;
      if (s.z < -16) s.z += 32;
      _p.set(Math.cos(s.a) * s.r, Math.sin(s.a) * s.r, s.z).applyQuaternion(_q).add(pos);
      this.m.setMatrixAt(i, this.m4.compose(_p, _q, sc.set(1, 1, s.l * (0.6 + 2.6 * k))));
    });
    this.m.material.opacity = 0.16 + 0.26 * k;
    this.m.instanceMatrix.needsUpdate = true;
  }
}
export const streaks = (level) => (level._streaks ??= new Streaks(level));

/** 슬라임을 폴짝 뛰어 옮긴다(배에서 내려 물가로 갈 때 등). done(player) 은 도착 뒤에 불린다 */
export function hopTo(player, to, done, o = {}) {
  const from = player.pos.clone();
  const dur = o.dur ?? clamp(0.32 + from.distanceTo(to) * 0.045, 0.3, 1);
  const h = o.h ?? 1.2;
  let t = 0;
  return player.mount({
    label: o.label ?? '',
    canExit: false,
    seat(dt) {
      t += dt / dur;
      const k = Math.min(1, t);
      player.pos.lerpVectors(from, to, k);
      player.pos.y += 4 * h * k * (1 - k);
      if (from.distanceToSquared(to) > 0.3) player.facing = Math.atan2(to.x - from.x, to.z - from.z);
      if (k < 1) return;
      player.unmount(V(0, -1, 0));
      done?.(player);
    },
  });
}

// ───────────────── 기구 공통 ─────────────────
export class Ride {
  /**
   * o 공통 옵션: x,y,z,ry, id, label, icon, mark:false, quest, bonus(첫 완주 코인), cam:{dist,pitch,yaw,follow},
   *   locked:true(같은 id의 신호가 오면 풀림) | when:(game)=>bool, lockedHint, exit:[x,y,z], boardR, landmark, onBoard, onFinish
   * d: 기구별 기본값
   */
  constructor(b, o, d = {}) {
    this.b = b;
    this.level = b.level;
    this.o = o = { boardR: 1.7, bonus: 8, ...d, ...o };
    this.pos = V(o.x ?? 0, o.y ?? b.heightAt(o.x ?? 0, o.z ?? 0) ?? 0, o.z ?? 0);
    this.ry = o.ry ?? 0;
    this.id = o.id;
    this.label = o.label;
    this.g = new THREE.Group();
    this.g.position.copy(this.pos);
    this.g.rotation.y = this.ry;
    this.level.scene.add(this.g);
    if (o.mark !== false) this.mark = { icon: o.icon ?? 'ride', label: this.label };
    this.size = o.size ?? 10;
    this.phase = 'idle';
    this.locked = !!o.locked;
    this.cool = 0;
    this.armed = true;
    this.t = 0;
    /** 탄 횟수 / 끝까지 탄 횟수 (봇 route 의 until 에 쓴다) */
    this.rides = 0;
    this.finished = 0;
    this.pads = [];
    this.vel = V();
    this.seatP = V();
    this.seatQ = new THREE.Quaternion();
    this.view = { dist: 13, pitch: 0.36, yaw: null, focus: null, rate: 1.6, ...o.cam };
    this.m = null;
    const L = this.level;
    L.rides ??= {};
    L.rides[o.id ?? o.label] = this;
    L.rideList ??= [];
    L.rideList.push(this);
  }

  // ── 만들 때 쓰는 도우미 ────────────────────────────
  /** 로컬 좌표 → 월드 좌표 */
  world(x, y, z, out = V()) {
    return out.set(x, y, z).applyAxisAngle(UP, this.ry).add(this.pos);
  }
  /** 움직이지 않는 부분(로컬 좌표). 기구 그룹에 메쉬 하나로 넣는다 */
  body(parts, o = {}) {
    const geo = Array.isArray(parts) ? LP.merge(parts) : parts;
    const m = mesh(geo, o.mat ?? 'std', o.cast ?? true);
    (o.to ?? this.g).add(m);
    return m;
  }
  /** 밟을 수 있는 고정 바닥(로컬 좌표) */
  solid(geo) {
    this.level.physics.addStatic(LP.place(geo.clone(), { x: this.pos.x, y: this.pos.y, z: this.pos.z, ry: this.ry }));
  }
  /** 부딪히기만 하는 기둥(카메라는 통과) */
  post(x, z, r, h, y = 0) {
    this.level.physics.addWall(LP.place(new THREE.CylinderGeometry(r, r, h, 8).translate(0, h / 2 + y, 0), { x: this.pos.x, y: this.pos.y, z: this.pos.z, ry: this.ry }).translate(...this._off(x, z)));
  }
  _off(x, z) {
    const w = this.world(x, 0, z);
    return [w.x - this.pos.x, 0, w.z - this.pos.z];
  }
  /** 타는 곳(월드 좌표 바닥). exit: 내리는 곳 */
  pad(p, o = {}) {
    const m = mesh(padGeo(), 'softglow', false);
    m.position.copy(this.g.worldToLocal(p.clone()));
    this.g.add(m);
    const pad = { p: p.clone(), m, base: m.position.y, exit: o.exit ?? null, from: o.from ?? null, i: this.pads.length };
    this.pads.push(pad);
    return pad;
  }
  /** 큰 기구는 안개 끝까지 보이게, 작은 기구는 거리 숨김 */
  reach(radius) {
    const { def } = this.level;
    const far = def.cullEntity ?? 130;
    const see = (def.theme?.fog?.far ?? 200) * 1.15;
    this.size = this.o.size ?? (this.o.landmark ? radius + Math.max(0, see - far) : radius);
  }

  // ── 상태 ───────────────────────────────────────
  get riding() {
    return !!this.m;
  }
  signal(game) {
    if (!this.locked) return;
    this.locked = false;
    game.audio.sfx('solve');
    game.toast(`${this.label} 출발 준비 끝!`);
  }
  open(game) {
    return !this.locked && (!this.o.when || this.o.when(game));
  }
  /** 지금 이 자리에서 탈 수 있는가 (움직이는 탈것은 정류장에 있을 때만) */
  ready() {
    return true;
  }
  /** 자식 기구가 덮어쓴다 */
  move() {}
  /** 앉은 자리 → this.seatP(슬라임 중심), this.seatQ */
  seat() {}
  onRide() {}
  look() {}

  step(dt, game) {
    this.game = game;
    if (!this.settled) this._settle();
    this.cool -= dt;
    const p = game.player;
    if (this.m && p.mounted !== this.m) this._clear();
    if (this.off && !this.m) return;
    this.move(dt, game);
    if (!this.m) this._tryBoard(game, p, dt);
  }
  /** 만들 때는 몰랐던 소품·발판 위라면 실제 바닥에 타는 곳을 맞춘다 */
  _settle() {
    this.settled = true;
    for (const q of this.pads) {
      const h = this.level.physics.raycast(_p.copy(q.p).setY(q.p.y + 2.2), DOWN, 5, { staticOnly: true });
      if (!h || Math.abs(h.point.y - q.p.y) < 0.02) continue;
      q.base += h.point.y - q.p.y;
      q.p.y = h.point.y;
    }
  }
  /** 걸어서 타러 올 때 먼저 들를 자리(경사로 앞 등). 봇 route 에 쓴다 */
  entry(i = 0) {
    const q = this.pads[i];
    if (q.from) return q.from.clone();
    const d = V(q.p.x - this.pos.x, 0, q.p.z - this.pos.z);
    if (d.lengthSq() < 0.1) d.set(Math.sin(this.ry), 0, Math.cos(this.ry));
    return q.p.clone().addScaledVector(d.normalize(), this.o.boardR + 1.8);
  }
  _inside(p, q, r) {
    const dy = p.pos.y - p.radius - q.y;
    return Math.hypot(p.pos.x - q.x, p.pos.z - q.z) < r && dy > -1.2 && dy < 2.2;
  }
  /** 이 거리 안이면 탄다. 자식이 더 넓은 범위(회전목마 전체 등)로 바꿀 수 있다 */
  hitPad(p, extra = 0) {
    return this.pads.find((q) => this._inside(p, q.p, this.o.boardR + extra)) ?? null;
  }
  _tryBoard(game, p, dt) {
    // 방울을 타고 타는 곳에 돌아왔을 때 곧바로 다시 태우지 않는다
    if (p.state === 'bubble') this.armed = false;
    const pad = this.hitPad(p, this.armed ? 0 : 0.6);
    if (!this.armed) {
      // 바로 위 공중은 아직 '떠난' 것이 아니다 (열기구에서 뛰어내려 제자리로 떨어질 때)
      const over = this.pads.some((q) => Math.hypot(p.pos.x - q.p.x, p.pos.z - q.p.z) < this.o.boardR + 0.6 && p.pos.y > q.p.y);
      if (!pad && !over && this.cool <= 0 && p.state === 'play') this.armed = true;
      return;
    }
    if (!pad || this.cool > 0 || p.state !== 'play' || p.mounted || p.vehicle || game.state !== 'play') return;
    if ((this.level._rideCool ?? 0) > this.level.time) return;
    if (!this.open(game)) {
      game.hint('ridelock' + this.label, this.o.lockedHint ?? `${this.label}, 아직은 탈 수 없어. 조금 이따 다시 와 봐!`);
      return;
    }
    if (!this.ready(pad, dt, game)) return;
    this.board(game, pad);
  }
  board(game, pad) {
    const p = game.player;
    const self = this;
    this.game = game;
    this.padAt = pad;
    this.from = p.pos.clone();
    this.home = p.pos.clone();
    this.t = 0;
    this.hop = 0;
    this.phase = 'ride';
    this.rescue = false;
    const m = {
      label: this.label,
      cam: { dist: this.view.dist, pitch: this.view.pitch, follow: 0 },
      get canExit() {
        return self.phase === 'ride' && self.canJump();
      },
      seat: (dt, inp, pl) => this._seat(dt, inp, pl),
      exitVel: () => this._jumpOff(game),
      onExit: (pl) => this._onExit(game, pl),
    };
    this.m = m;
    if (!p.mount(m)) {
      this.m = null;
      this.phase = 'idle';
      return false;
    }
    this.phase = 'board';
    this.rides++;
    this.onBoard?.(game);
    this.o.onBoard?.(game, this);
    this.seat();
    this.hopDur = clamp(0.34 + this.from.distanceTo(this.seatP) * 0.05, 0.34, 0.95);
    game.audio.sfx('ride_start');
    p.model.emote?.('happy');
    if (this.o.tip && !this.tipped) {
      this.tipped = true;
      game.after(0.8, () => this.m && game.hint('tip' + this.label, this.o.tip));
    }
    return true;
  }
  canJump() {
    return true;
  }
  _seat(dt, inp, p) {
    this.inp = inp;
    this.seat(dt);
    if (this.phase === 'board') {
      this.hop += dt / this.hopDur;
      const k = Math.min(1, this.hop);
      p.pos.lerpVectors(this.from, this.seatP, k);
      p.pos.y += 4 * 1.1 * k * (1 - k);
      const d = V(this.seatP.x - this.from.x, 0, this.seatP.z - this.from.z);
      if (d.lengthSq() > 0.2) p.facing = Math.atan2(d.x, d.z);
      if (k < 1) return;
      this.phase = 'ride';
      this.t = 0;
      this.onRide(this.game);
      return;
    }
    if (this.phase === 'leave') {
      this.hop += dt / this.hopDur;
      const k = Math.min(1, this.hop);
      p.quat = null;
      p.pos.lerpVectors(this.from, this.to, k);
      p.pos.y += 4 * 1.3 * k * (1 - k);
      if (k < 1) return;
      p.vel.set(0, 0, 0);
      p.unmount(V(0, -2, 0));
      return;
    }
    this.vel.subVectors(this.seatP, p.pos).divideScalar(dt);
    p.pos.copy(this.seatP);
    p.quat = this.seatQ;
    _f.set(0, 0, 1).applyQuaternion(this.seatQ);
    if (Math.hypot(_f.x, _f.z) > 0.05) p.facing = Math.atan2(_f.x, _f.z);
  }
  /** 다 탔다. at: 내릴 자리(없으면 탄 자리 근처) */
  finish(game, at) {
    if (this.phase !== 'ride') return;
    this.phase = 'leave';
    this.hop = 0;
    this.from = game.player.pos.clone();
    this.to = this.exitSpot(at);
    this.hopDur = clamp(0.4 + this.from.distanceTo(this.to) * 0.05, 0.45, 1.3);
    game.player.facing = Math.atan2(this.to.x - this.from.x, this.to.z - this.from.z);
    this.complete(game);
  }
  exitSpot(at) {
    const e = this.o.exit;
    const want = at ?? this.padAt?.exit ?? (e ? V(e[0], e.length === 3 ? e[1] : (this.b.heightAt(e[0], e[1]) ?? this.pos.y), e[e.length - 1]) : null) ?? this.beside();
    return (want && safeSpot(this.level, want)) ?? safeSpot(this.level, this.home) ?? this.home.clone();
  }
  /** 타는 곳 고리 바로 바깥 */
  beside() {
    const q = this.padAt?.p ?? this.home;
    const d = V(q.x - this.pos.x, 0, q.z - this.pos.z);
    if (d.lengthSq() < 0.1) d.set(Math.sin(this.ry), 0, Math.cos(this.ry));
    d.normalize().multiplyScalar(this.o.boardR + 1.1);
    return V(q.x + d.x, q.y, q.z + d.z);
  }
  /** 끝까지 탔을 때의 보상: 도장, 첫 완주 코인, 할 일 */
  complete(game) {
    this.finished++;
    game.audio.sfx('ride_end');
    game.player.model.emote?.('happy');
    if (this.finished === 1) {
      const list = this.level.rideList.filter((r) => r.stamp !== false);
      const n = list.filter((r) => r.finished > 0).length;
      game.toast(`도장 꾹! ${this.label} (${n}/${list.length})`);
      for (let i = 0; i < this.o.bonus; i++) game.after(0.25 + i * 0.07, () => game.collectCoin(game.player.pos));
      game.particles.burst({ pos: game.player.pos, colors: [0xff7fae, 0xffe066, 0x7fdc8a, 0x6fc8ff], count: 40, speed: 7, up: 0.8, size: 0.18, life: 1.2, gravity: -8 });
    }
    if (this.o.quest && (this.finished === 1 || this.o.questEach)) this.level.progress(this.o.quest);
    this.o.onFinish?.(game, this);
  }
  /** 타는 중에 뛰어내릴 때의 속도 (자식이 덮어쓴다) */
  jumpVel(out) {
    const v = this.vel;
    const h = Math.hypot(v.x, v.z);
    const k = h > 9 ? 9 / h : 1;
    return out.set(v.x * k * 0.7, 10, v.z * k * 0.7);
  }
  _jumpOff(game) {
    const v = safeVel(this.level, game.player.pos, this.jumpVel(V()), { floats: this.floats(game.player) });
    this.jumped = true;
    if (!v) this.rescue = true;
    return v ?? V(0, 6, 0);
  }
  floats(p) {
    return { water: ['water'], fire: ['lava'], ice: ['water', 'lava'] }[p.element] ?? [];
  }
  _onExit(game, p) {
    const jumped = this.jumped;
    const ride = this.phase;
    if (jumped && !this.rescue) {
      // 공중에서 vel 은 금방 줄지만 ride(관성)는 그대로라서 계산한 포물선대로 난다
      p.ride.set(p.vel.x, 0, p.vel.z);
      p.vel.x = 0;
      p.vel.z = 0;
    }
    this._clear();
    p.safe = [safeSpot(this.level, this.home) ?? this.home.clone()];
    if (jumped && ride === 'ride') this.onJump?.(game, p);
    if (this.rescue) {
      this.rescue = false;
      p.bubbleTo(p.safe[0], { msg: '아래가 위험해서 방울이 데려다줬어!' });
    }
  }
  _clear() {
    this.m = null;
    this.jumped = false;
    this.phase = 'idle';
    this.cool = 1.5;
    this.armed = false;
    this.level._rideCool = this.level.time + 0.8;
    this.onLeave?.();
  }

  // ── 매 프레임 ───────────────────────────────────
  update(dt, t, game) {
    const show = !this.m && !this.locked;
    for (const q of this.pads) {
      q.m.visible = show && (this.padOn ? this.padOn(q) : true);
      if (!q.m.visible) continue;
      q.m.rotation.y = t * 1.3 + q.i;
      q.m.position.y = q.base + 0.06 + Math.abs(Math.sin(t * 2.6)) * 0.16;
    }
    this.look(dt, t, game);
    if (this.m) {
      this._camera(dt, game);
      streaks(this.level).update(dt, game.player.pos, this.vel);
      this.wasRiding = true;
    } else if (this.wasRiding) {
      this.wasRiding = false;
      streaks(this.level).m.visible = false;
    }
  }
  /**
   * 카메라: 기구가 원하는 방향(view.yaw)으로만 천천히 돌린다. 손으로 돌리면 그쪽이 우선.
   * view.focus(Vector3)가 있으면 슬라임 대신 그 점을 바라봐서 빙글빙글 도는 기구에서도 화면이 가만히 있다.
   */
  _camera(dt, game) {
    const c = game.camera;
    const v = this.view;
    this.m.cam.dist = v.dist;
    if (c.manual <= dt + 0.002) {
      c.manual = dt + 0.001;
      const k = damp(v.rate, dt);
      if (v.yaw != null) c.yaw += clamp(wrap(v.yaw - c.yaw) * k, -1.8 * dt, 1.8 * dt);
      c.pitch += (v.pitch - c.pitch) * k;
    }
    this.focusK = this.phase === 'ride' ? Math.min(1, (this.focusK ?? 0) + dt * 1.1) : 0;
    if (!v.focus || !this.focusK || c.cine) return;
    const p = game.player.pos;
    const e = ease(this.focusK);
    const want = _p.lerpVectors(p, v.focus, e);
    this.focusAt ??= want.clone();
    if (this.focusK <= dt * 1.2) this.focusAt.copy(c.target);
    this.focusAt.lerp(want, damp(6, dt));
    // CameraRig 이 곧바로 슬라임 쪽으로 당기는 만큼 미리 되돌려 둔다
    const back = Math.exp(11 * dt);
    c.target.x = p.x + (this.focusAt.x - p.x) * back;
    c.target.z = p.z + (this.focusAt.z - p.z) * back;
    const dy = this.focusAt.y - p.y;
    const soft = dy * Math.exp(4 * dt);
    c.target.y = p.y + (Math.abs(soft) > 4 ? dy * back : soft);
  }
}

/** 뛰어서 날아간 거리 재기 (바이킹·그네·시소) */
export class FlyMeter {
  start(game, from, o = {}) {
    this.on = { from: from.clone(), t: 0, ...o };
    this.r0 = game.player.respawns ?? 0;
  }
  step(dt, game) {
    const f = this.on;
    if (!f) return;
    const p = game.player;
    f.t += dt;
    if ((p.respawns ?? 0) > this.r0 || p.mounted || f.t > 9) {
      this.on = null;
      return;
    }
    if (f.t > 0.2 && p.onGround) {
      this.on = null;
      const d = Math.hypot(p.pos.x - f.from.x, p.pos.z - f.from.z);
      f.done?.(d, game);
    }
  }
}
export { flight };
