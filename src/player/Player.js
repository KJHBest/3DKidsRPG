// 슬라임 컨트롤러: 이동/점프/2단점프/활공/속성/액체/피격/부활
import * as THREE from 'three';
import { SlimeModel } from './SlimeModel.js';
import { glowTexture } from '../gfx/materials.js';

export const TUNE = {
  radius: 0.55,
  speed: 8,
  accel: 55,
  airAccel: 26,
  gravity: 30,
  fall: 40,
  jump: 12.4,
  jump2: 11.4,
  maxFall: 26,
  coyote: 0.18,
  buffer: 0.18,
  glideFall: 2.6,
};
export const ELEMENTS = {
  fire: { name: '불', color: 0xff6a2b, light: 0xffc24a, colors: [0xff5a1f, 0xffa52e, 0xffe066] },
  water: { name: '물', color: 0x2f9bff, light: 0x9be8ff, colors: [0x2f8bff, 0x6fd3ff, 0xd8f7ff] },
  ice: { name: '얼음', color: 0x8fe9ff, light: 0xffffff, colors: [0xa8f0ff, 0xffffff, 0x7fc8ff] },
};
/** 이 액체 위에 설 수 있는 속성 */
const FLOAT = { water: ['water', 'ice'], lava: ['fire', 'ice'] };
const STUCK = 0.3; // 공중에서 이만큼 안 움직이면 끼인 것: 점프를 다시 채워 준다
const RESCUE = 1.5; // 그래도 이만큼 못 나오면 안전한 땅으로 데려간다
const REMOUNT = 1.2; // 방금 내린 놀이기구에 곧바로 다시 앉지 않게
const LONG_TRIP = 30; // 이보다 먼 부활은 방울을 터뜨렸다가 새 자리에서 내려온다
const UP = new THREE.Vector3(0, 1, 0);
const _v = new THREE.Vector3();
const _w = new THREE.Vector3();
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const finite = (v) => Number.isFinite(v.x + v.y + v.z);

export class Player {
  constructor(game) {
    this.game = game;
    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.radius = TUNE.radius;
    this.facing = 0;
    this.onGround = false;
    this.ground = null;
    this.normal = new THREE.Vector3(0, 1, 0);
    this.element = null;
    this.hearts = 3;
    this.maxHearts = 3;
    this.invul = 0; // 맞은 뒤 깜빡이는 시간
    this.shield = 0; // 연출 중·내린 직후: 깜빡이지 않고 조용히 지켜 준다
    this.state = 'play';
    this.stateT = 0;
    this.coyote = 0;
    this.buffer = 0;
    this.jumps = 0;
    this.gliding = false;
    this.slip = 0;
    this.checkpoint = new THREE.Vector3();
    this.checkYaw = 0;
    this.safe = [];
    this.safeT = 0;
    this.floating = null;
    this.attackCd = 0;
    this.jumpHeld = false;
    this.externalV = new THREE.Vector3();
    this.ride = new THREE.Vector3();
    this.stuck = { t: 0, n: 0, at: new THREE.Vector3() };
    this.model = new SlimeModel();
    this.trailT = 0;
    this.floeT = 0;
    this.shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        map: glowTexture(),
        color: 0x101830,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
      }),
    );
    this.shadow.renderOrder = 2;
    this.mounted = null;
    this.vehicle = null;
    this.quat = null;
    this.mountT = 0;
  }
  // ── 놀이기구 / 탈것 ──────────────────────────────────
  /**
   * 놀이기구에 앉는다. m: { seat(dt, inp, player): 매 스텝 player.pos/facing(필요하면 player.quat)을 정한다,
   *   canExit?(기본 true: 점프로 내림), exitVel?():Vector3, onExit?(player), label?, cam?:{dist,pitch,follow} }
   * 끝나면 놀이기구가 player.unmount(속도)를 부른다. 타는 동안에도 코인·별·속성탄은 그대로 작동하고 다치지 않는다.
   * 방금 내린 것과 같은 m은 1.2초 동안 거절한다(false).
   */
  mount(m) {
    if (this.state !== 'play' || this.mounted) return false;
    if (m === this.lastMount && this.offT < REMOUNT) return false;
    this.dismount();
    this.mounted = m;
    this.mountT = 0;
    this.vel.set(0, 0, 0);
    this.ride.set(0, 0, 0);
    this.onGround = false;
    this.ground = null;
    this.floating = null;
    this.gliding = false;
    this.jumps = 0;
    this.buffer = 0;
    this.game.guide?.busy();
    this.game.ui?.setRide?.({ label: m.label ?? '', kind: 'ride', canExit: m.canExit !== false });
    return true;
  }
  /** v: 내릴 때의 속도(기본: 살짝 폴짝) */
  unmount(v) {
    const m = this.mounted;
    if (!m) return;
    this.mounted = null;
    this.lastMount = m;
    this.offT = 0;
    this.quat = null;
    this.vel.copy(v && finite(v) ? v : _v.set(0, 8, 0));
    this.ride.set(0, 0, 0);
    this.onGround = false;
    this.jumps = 1;
    this.coyote = 0;
    this.buffer = 0;
    this.launched = this.vel.y > 0;
    this.shield = Math.max(this.shield, 0.8);
    this.newPlace = true;
    this._unstick();
    m.onExit?.(this);
    this.game.guide?.busy();
    if (!this.mounted) this.game.ui?.setRide?.(null);
  }
  /**
   * 직접 모는 탈것. v: { label, tune:{speed,accel,jump,jump2,jumps,turn,fly…}(TUNE 덮어쓰기), floats?:['water','lava'], seatY, obj:Object3D(바퀴가 y=0),
   *   zone?:{x,z,r}(이 밖으로 못 나감), onDrive?(player,dt), onExit?(player), cam? }
   */
  drive(v) {
    if (this.state !== 'play' || this.mounted || this.vehicle) return false;
    if (v === this.lastMount && this.offT < REMOUNT) return false;
    this.vehicle = v;
    v.T = { ...TUNE, jumps: 2, turn: 14, ...v.tune };
    this.game.guide?.busy();
    this.game.ui?.setRide?.({ label: v.label ?? '', kind: 'vehicle', canExit: true });
    return true;
  }
  /** 탈것에서 내린다 (R키 / 화면의 내리기 버튼) */
  dismount() {
    const v = this.vehicle;
    if (!v) return;
    this.vehicle = null;
    this.lastMount = v;
    this.offT = 0;
    v.onExit?.(this);
    if (!this.mounted && this.state === 'play') {
      this.vel.y = 8;
      this.onGround = false;
      this.jumps = 1;
      this.shield = Math.max(this.shield, 0.8);
    }
    this.game.guide?.busy();
    this.game.ui?.setRide?.(null);
  }

  addTo(scene) {
    scene.add(this.model.group, this.shadow);
  }
  spawn(p, yaw = 0) {
    this.pos.set(p.x, p.y + this.radius + 0.05, p.z);
    this.vel.set(0, 0, 0);
    this.facing = yaw + Math.PI;
    this.checkpoint.copy(this.pos);
    this.checkYaw = yaw;
    this.mounted = this.vehicle = this.quat = null;
    this.game.ui?.setRide?.(null);
    this.setElement(null, true);
    this.hearts = this.maxHearts;
    this.state = 'play';
    this.safe = [this.pos.clone()];
    this.invul = 0;
    this.shield = 0;
    this.lastMount = null;
    this.offT = 0;
    this.newPlace = false;
    this.launched = false;
    this.slip = 0;
    this.gliding = false;
    this.onGround = false;
    this.ground = null;
    this.floating = null;
    this._unstick();
    this.model.setBubble?.(false);
    this.ride.set(0, 0, 0);
    this.model.group.visible = true;
  }
  setElement(el, silent) {
    this.element = el;
    this.model.setElement(el);
    if (el && !silent) {
      const E = ELEMENTS[el];
      this.game.particles.burst({
        pos: this.pos,
        colors: E.colors,
        count: 40,
        speed: 8,
        size: 0.2,
        glow: 2,
        gravity: el === 'fire' ? 4 : -10,
        life: 0.9,
      });
      this.game.audio.sfx('element_' + el);
      this.game.renderer.flash(E.light, 0.35);
      this.model.emote('power');
    }
    this.game.ui?.setElement(el);
  }
  setCheckpoint(p, yaw) {
    this.checkpoint.set(p.x, p.y + this.radius + 0.05, p.z);
    if (yaw != null) this.checkYaw = yaw;
  }
  hurt(from, dmg = 1, opts = {}) {
    if (this.invul > 0 || this.shield > 0 || this.state !== 'play' || this.mounted) return false;
    this.hearts -= dmg;
    this.invul = 1.6;
    this.game.audio.sfx('hurt');
    this.game.camera.shake = 0.6;
    this.model.emote('hurt');
    this.game.ui?.setHearts(this.hearts, this.maxHearts);
    this.game.particles.burst({ pos: this.pos, color: 0xff8fa8, count: 14, speed: 6 });
    if (from && !opts.noKnock) {
      _v.subVectors(this.pos, from).setY(0).normalize();
      this.vel.set(_v.x * 9, 7, _v.z * 9);
      this.onGround = false;
    }
    if (this.hearts <= 0)
      this.bubbleTo(this.checkpoint, { heal: true, yaw: this.checkYaw, msg: '괜찮아! 다시 해보자!' });
    return true;
  }
  /** 방울에 싸여 지정 위치로 돌아간다 (죽음 대신). o:{heal, msg, yaw(도착하면 바라볼 방향)} */
  bubbleTo(p, o = {}) {
    if (this.state === 'bubble') return;
    if (this.mounted) this.unmount();
    this.dismount();
    const to = finite(p) ? p.clone() : this.checkpoint.clone();
    const from = finite(this.pos) ? this.pos.clone() : to.clone();
    const far = Math.hypot(to.x - from.x, to.z - from.z) > LONG_TRIP;
    this.state = 'bubble';
    this.stateT = 0;
    this.vel.set(0, 0, 0);
    this.ride.set(0, 0, 0);
    this.onGround = false;
    this.ground = null;
    this.floating = null;
    this.gliding = false;
    this.jumps = 0;
    this.buffer = 0;
    this._unstick();
    this.bubble = { ...o, from, to, far, camYaw: this.game.camera.yaw };
    this.respawns = (this.respawns ?? 0) + 1;
    this.game.audio.sfx('bubble');
    this.model.setBubble?.(true);
  }
  /** 마지막으로 켠 깃발로 돌아간다(일시정지 메뉴의 '깃발로 돌아가기'용) */
  toCheckpoint() {
    this.bubbleTo(this.checkpoint, { heal: true, yaw: this.checkYaw });
  }
  _bubbleStep(dt) {
    const g = this.game;
    const b = this.bubble;
    this.stateT += dt;
    const k = Math.min(1, this.stateT / 1.1);
    const e = k * k * (3 - 2 * k);
    if (b.far) {
      // 먼 길: 위로 떠오르고 → 하얗게 번쩍 → 새 자리 위에서 내려온다
      if (k > 0.5 && !b.moved) {
        b.moved = true;
        this.pos.copy(b.to);
        this._face(b.yaw);
        g.camera.snap(this, g.level.physics);
        g.renderer.flash(0xffffff, 0.9);
      }
      this.pos.copy(b.moved ? b.to : b.from);
      this.pos.y += Math.sin(k * Math.PI) * 3.5;
    } else {
      this.pos.lerpVectors(b.from, b.to, e);
      this.pos.y += Math.sin(k * Math.PI) * 3.5;
      if (b.yaw != null) {
        g.camera.yaw = b.camYaw + wrap(b.yaw - b.camYaw) * e;
        g.camera.manual = 1;
      }
    }
    if (k < 1) return;
    this.state = 'play';
    this.pos.copy(b.to);
    this.vel.set(0, 0, 0);
    this._face(b.yaw);
    this.invul = 1.5;
    this.model.setBubble?.(false);
    g.audio.sfx('pop');
    if (b.heal) {
      this.hearts = this.maxHearts;
      g.ui?.setHearts(this.hearts, this.maxHearts);
      this.safe = [this.pos.clone()];
    }
    if (b.msg) g.toast(b.msg);
  }
  /** 카메라와 슬라임을 같은 쪽으로 (yaw가 없으면 그대로) */
  _face(yaw) {
    if (yaw == null) return;
    this.facing = yaw + Math.PI;
    this.game.camera.yaw = yaw;
  }

  // ── 끼임 구조 ───────────────────────────────────────
  _unstick() {
    this.stuck.t = 0;
    this.stuck.n = 0;
    this.stuck.at.copy(this.pos);
  }
  /** 바닥도 아니고 떠 있지도 않은데 움직이지 않으면 바위 틈에 낀 것 */
  _checkStuck(dt) {
    const s = this.stuck;
    if (this.onGround || this.floating || this.vehicle?.T.fly) {
      s.n = 0;
      s.t = 0;
      s.at.copy(this.pos);
      return;
    }
    if (s.at.distanceToSquared(this.pos) > 0.15 * 0.15) {
      s.t = 0;
      s.at.copy(this.pos);
      return;
    }
    const before = s.t;
    s.t += dt;
    if (s.t < STUCK) return;
    if (before < STUCK) s.n++;
    this.jumps = 0; // 다시 뛸 수 있게
    this.coyote = TUNE.coyote;
    if (s.t > RESCUE || s.n > 3) this.bubbleTo(this.safe[0] ?? this.checkpoint, { msg: '영차! 틈에서 꺼내 줬어!' });
  }

  _liquidAt() {
    for (const l of this.game.level.physics.liquids)
      if (l.contains(this.pos.x, this.pos.z) && this.pos.y - this.radius < l.y + 0.15 && this.pos.y > l.y - 6) return l;
    return null;
  }
  /** 고정 스텝. inp: {x,z(월드 방향), jump(누름유지), jumpPressed, attack} */
  step(dt, inp) {
    if (!(dt > 0)) return;
    const g = this.game;
    const ph = g.level.physics;
    const car = this.vehicle;
    const T = car?.T ?? TUNE;
    if (!finite(this.pos) || !finite(this.vel) || !Number.isFinite(this.facing)) return this._recover();
    this.invul = Math.max(0, this.invul - dt);
    this.shield = Math.max(0, this.shield - dt);
    this.offT += dt;
    this.attackCd = Math.max(0, this.attackCd - dt);
    if (this.state === 'bubble') return this._bubbleStep(dt);
    if (this.state !== 'play') return;
    if (this.mounted) return this._rideStep(dt, inp);
    if (car && inp.leave) return this.dismount();
    this._carry(dt);
    this._walk(dt, inp, T, car);
    // ── 점프
    this.coyote = this.onGround ? T.coyote : Math.max(0, this.coyote - dt);
    this.buffer = inp.jumpPressed ? T.buffer : Math.max(0, this.buffer - dt);
    if (this.buffer > 0) {
      const soon = !this.onGround && this._landingSoon(inp.jumpPressed);
      if (this.coyote > 0) this._jump(T.jump, 1);
      else if (this.jumps < (car ? T.jumps : 2) && !soon) this._jump(T.jump2, 2);
    }
    // ── 중력/활공
    this.gliding = !!this.game.save.data.outfit.wings && inp.jump && this.vel.y < 0 && !this.onGround && this.jumps > 0;
    const grav = this.vel.y > 0 ? (inp.jump || this.launched ? T.gravity : T.gravity * 2) : T.fall;
    this.vel.y -= grav * dt;
    if (this.vel.y < 0) this.launched = false;
    this.vel.y = Math.max(this.vel.y, this.gliding ? -T.glideFall : -T.maxFall);
    if (T.fly && inp.jump && !this.onGround) this.vel.y = Math.min(T.fly, this.vel.y + 62 * dt);
    this.vel.add(this.externalV);
    this.externalV.set(0, 0, 0);
    // ── 이동 + 충돌 (2 서브스텝)
    const wasGround = this.onGround,
      vy0 = this.vel.y;
    this.onGround = false;
    this.ground = null;
    this.slip = 0;
    this.floating = null;
    for (let s = 0; s < 2; s++) {
      this.pos.addScaledVector(this.vel, dt / 2);
      for (const c of ph.collideSphere(this.pos, this.radius)) {
        const n = c.normal;
        if (n.y > 0.6) {
          if (this.vel.y <= 0.01) {
            this.onGround = true;
            this.ground = c.collider;
            this.normal.copy(n);
            if (this.vel.y < 0) this.vel.y = 0;
          }
        } else {
          const d = this.vel.dot(n);
          if (d < 0) {
            if (n.y > 0) {
              const y = this.vel.y;
              this.vel.addScaledVector(n, -d);
              this.vel.y = Math.min(this.vel.y, Math.max(y, 0));
            } else this.vel.addScaledVector(n, -d);
          }
        }
        c.collider?.entity?.onContact?.(this, n);
      }
      const l = this._liquidAt();
      if (l) {
        if (car?.floats?.includes(l.type) || FLOAT[l.type].includes(this.element)) {
          const top = l.y + (this.element === 'ice' ? 0.12 : -0.05);
          if (this.pos.y - this.radius < top) {
            this.pos.y = top + this.radius;
            if (this.vel.y <= 0) {
              this.vel.y = 0;
              this.onGround = true;
              this.normal.copy(UP);
              this.floating = l;
            }
          }
        } else if (this.pos.y < l.y + 0.1) return this._splash(l);
      }
    }
    if (this.state !== 'play' || this.mounted) return; // 부딪힌 것이 방울·탑승을 시작시켰다
    // 내리막 붙기
    if (wasGround && !this.onGround && this.vel.y <= 0 && this.coyote > 0 && this.jumps === 0) {
      const h = ph.ground(this.pos.x, this.pos.y, this.pos.z, this.radius + 0.35);
      if (h && h.normal.y > 0.6) {
        this.pos.y = h.point.y + (this.radius / Math.max(0.7, h.normal.y)) * 0.999;
        this.onGround = true;
        this.ground = h.collider;
        this.vel.y = 0;
      }
    }
    if (this.onGround) {
      if (!wasGround) this._land(vy0);
      this.jumps = 0;
      this.safeT -= dt;
      if (this.newPlace && this._steady()) {
        // 놀이기구로 멀리 왔다: 예전 자리로 되돌아가지 않게 안전 지점을 새로 시작한다
        this.newPlace = false;
        this.safe = [];
        this.safeT = 0;
      }
      if (this.safeT <= 0 && this._steady()) {
        this.safeT = 0.25;
        this.safe.push(this.pos.clone());
        if (this.safe.length > 5) this.safe.shift();
      }
      if (this.floating && !(car && this.element === 'ice')) this._floatFx(dt);
    } else if (this.jumps === 0 && this.coyote <= 0) this.jumps = 1;
    if (inp.attack) this.attack();
    this._checkStuck(dt);
    if (this.state !== 'play') return;
    if (car) {
      if (car.zone) {
        const dx = this.pos.x - car.zone.x,
          dz = this.pos.z - car.zone.z,
          d = Math.hypot(dx, dz);
        if (d > car.zone.r) {
          this.pos.x -= (dx / d) * (d - car.zone.r);
          this.pos.z -= (dz / d) * (d - car.zone.r);
          g.hint('ridezone', '여기까지만 탈 수 있어! R키나 내리기 버튼으로 내려봐.');
        }
      }
      car.onDrive?.(this, dt);
    }
    if (this.pos.y < g.level.killY) {
      g.audio.sfx('fall');
      this.bubbleTo(this.safe[0] ?? this.checkpoint);
    }
  }
  /** 흔들리지 않는 진짜 땅 위인가 */
  _steady() {
    return this.onGround && !this.ground && !this.floating && this.normal.y > 0.85;
  }
  /** 위치나 속도가 숫자가 아니게 되면 화면이 통째로 깨지므로 깃발로 되돌린다 */
  _recover() {
    const p = finite(this.checkpoint) ? this.checkpoint : _v.set(0, 5, 0);
    this.mounted = null;
    this.quat = null;
    this.dismount();
    this.pos.copy(p);
    this.facing = this.checkYaw + Math.PI;
    this.vel.set(0, 0, 0);
    this.ride.set(0, 0, 0);
    this.externalV.set(0, 0, 0);
    this.safe = [this.pos.clone()];
    this.state = 'play';
    this.model.setBubble?.(false);
  }
  _rideStep(dt, inp) {
    const m = this.mounted;
    this.mountT += dt;
    if (inp.attack) this.attack();
    const off = (inp.jumpPressed || inp.leave) && m.canExit !== false && this.mountT > 0.4;
    if (off) return this.unmount(m.exitVel?.());
    _w.copy(this.pos);
    m.seat(dt, inp, this);
    if (!finite(this.pos)) {
      this.pos.copy(_w);
      return this.unmount();
    }
    if (this.mounted === m) this.vel.subVectors(this.pos, _w).divideScalar(dt).clampLength(0, 60);
  }
  /** 움직이는 발판에 실려가기. 발판에서 뛰면 발판의 속도를 물려받는다 */
  _carry(dt) {
    if (!this.onGround) {
      this.pos.x += this.ride.x * dt;
      this.pos.z += this.ride.z * dt;
      return;
    }
    this.ride.set(0, 0, 0);
    if (!this.ground?.enabled) return;
    _v.copy(this.pos);
    this.ground.carry(this.pos);
    this.ride.subVectors(this.pos, _v).divideScalar(dt);
    if (this.ride.lengthSq() > 400) this.ride.set(0, 0, 0);
  }
  _walk(dt, inp, T, car) {
    const grip = this.onGround ? T.accel * (this.slip ? 0.16 : 1) : T.airAccel;
    const dx = inp.x * T.speed - this.vel.x;
    const dz = inp.z * T.speed - this.vel.z;
    const dl = Math.hypot(dx, dz);
    if (dl > 0) {
      const m = Math.min(1, (grip * dt) / dl);
      this.vel.x += dx * m;
      this.vel.z += dz * m;
    }
    if (Math.hypot(inp.x, inp.z) <= 0.1) return;
    const turn = wrap(Math.atan2(inp.x, inp.z) - this.facing);
    this.facing += turn * Math.min(1, dt * (car ? T.turn : 14));
  }
  /**
   * 떨어지는 중이고 곧 땅에 닿는가. 그렇다면 2단 점프를 쓰지 않고 기다렸다가 땅에서 크게 뛴다.
   * 누른 순간 한 번만 재고, 기다리는 동안에는 그 결과를 쓴다
   */
  _landingSoon(fresh) {
    if (!fresh) return this.waitLand;
    this.waitLand = false;
    if (this.vel.y > -0.5 || this.jumps === 0) return false;
    const t = TUNE.buffer - 0.03;
    const drop = Math.min(0.75, -this.vel.y * t + 0.5 * TUNE.fall * t * t);
    const h = this.game.level.physics.ground(this.pos.x, this.pos.y, this.pos.z, this.radius + drop);
    this.waitLand = !!h && h.normal.y > 0.6 && !h.collider?.entity?.o?.power;
    return this.waitLand;
  }
  _jump(v, n) {
    this.vel.y = v;
    this.onGround = false;
    this.coyote = 0;
    this.buffer = 0;
    this.jumps = n;
    this.ground = null;
    this.launched = false;
    this.game.audio.sfx(n === 2 ? 'jump2' : 'jump');
    this.model.jump?.(n);
    this.game.particles.burst({
      pos: _v.copy(this.pos).setY(this.pos.y - 0.4),
      color: n === 2 ? 0xffffff : 0xfff3d0,
      count: n === 2 ? 10 : 7,
      speed: 3,
      size: 0.11,
      up: 0,
      gravity: -2,
      life: 0.45,
    });
  }
  /** 바운스 패드/적 밟기/상승기류 등 외부 발사 */
  launch(vy, resetJumps = true) {
    if (this.mounted || this.state !== 'play') return;
    this.vel.y = vy;
    this.onGround = false;
    this.coyote = 0;
    this.launched = true;
    if (resetJumps) this.jumps = 1;
    this.model.jump?.(1);
  }
  _land(vy) {
    this.model.land?.(Math.min(1, -vy / 20));
    if (vy < -5) {
      this.game.audio.sfx('land', { v: Math.min(1, -vy / 20) });
      this.game.particles.burst({
        pos: _v.copy(this.pos).setY(this.pos.y - 0.45),
        color: 0xfff3d8,
        count: Math.min(16, 4 - vy * 0.6),
        speed: 3.5,
        size: 0.12,
        up: 0.05,
        gravity: -3,
        life: 0.5,
      });
    }
  }
  _splash(l) {
    const lava = l.type === 'lava';
    this.game.audio.sfx(lava ? 'sizzle' : 'splash');
    this.game.particles.burst({
      pos: _v.set(this.pos.x, l.y + 0.1, this.pos.z),
      colors: lava ? [0xffd24a, 0xff5a1f] : [0xffffff, 0x8fe3ff],
      count: 30,
      speed: 7,
      up: 0.8,
      size: 0.18,
      glow: lava ? 2 : 1.2,
    });
    this.game.hint(
      lava ? 'lava' : 'water',
      lava ? '앗 뜨거워! 불이나 얼음 슬라임이면 건널 수 있어!' : '풍덩! 물이나 얼음 슬라임이면 물 위를 건널 수 있어!',
    );
    if (lava) {
      this.hurt(null, 1, { noKnock: true });
      if (this.state === 'bubble') return;
    }
    this.bubbleTo(this.safe[0] ?? this.checkpoint);
  }
  _floatFx(dt) {
    this.floeT -= dt;
    if (this.floeT > 0) return;
    const l = this.floating;
    this.floeT = this.element === 'ice' ? 0.12 : 0.16;
    if (this.element === 'ice') this.game.level.floe?.(this.pos.x, l.y, this.pos.z, l.type);
    else if (Math.hypot(this.vel.x, this.vel.z) > 1)
      this.game.particles.burst({
        pos: _v.set(this.pos.x, l.y + 0.05, this.pos.z),
        color: l.type === 'lava' ? 0xffb03a : 0xeafcff,
        count: 3,
        speed: 2.4,
        size: 0.12,
        up: 0.5,
        life: 0.5,
        glow: l.type === 'lava' ? 2 : 1.1,
      });
  }
  /** 속성탄 발사(가까운 반응 대상 자동 조준). 속성이 없으면 통통 박치기 */
  attack() {
    if (this.attackCd > 0) return;
    this.attackCd = 0.35;
    this.model.attack?.();
    this.game.level.fire(this);
  }
  /** 렌더 프레임마다 */
  updateVisual(dt) {
    const sp = Math.hypot(this.vel.x, this.vel.z),
      m = this.model;
    if (this.quat) {
      m.group.quaternion.copy(this.quat);
      m.group.position.copy(_v.set(0, -this.radius, 0).applyQuaternion(this.quat)).add(this.pos);
    } else {
      m.group.position.set(this.pos.x, this.pos.y - this.radius, this.pos.z);
      m.group.rotation.set(0, this.facing, 0);
    }
    if (this.vehicle) {
      const o = this.vehicle.obj;
      o.position.copy(m.group.position);
      o.rotation.y = this.facing;
      m.group.position.y += this.vehicle.seatY ?? 0.6;
    }
    m.update(dt, {
      speed: this.state === 'play' && !this.mounted && !this.vehicle ? sp : 0,
      vy: this.mounted ? 0 : this.vel.y,
      onGround: this.onGround || !!this.mounted,
      gliding: this.gliding,
      floating: !!this.floating,
      element: this.element,
      state: this.state,
      riding: !!this.mounted || !!this.vehicle,
    });
    m.group.visible = this.invul <= 0 || this.state !== 'play' || Math.sin(this.invul * 32) > -0.35;
    const h = this.game.level?.physics.ground(this.pos.x, this.pos.y, this.pos.z, 30);
    let gy = h ? h.point.y : null;
    const l = this.game.level?.physics.liquids.find((q) => q.contains(this.pos.x, this.pos.z));
    if (l && (gy == null || gy < l.y)) gy = l.y + 0.1;
    this.shadow.visible = gy != null && this.state === 'play' && !this.mounted;
    if (this.shadow.visible) {
      const d = this.pos.y - this.radius - gy,
        k = Math.max(0.35, 1 - d * 0.09);
      this.shadow.position.set(this.pos.x, gy + 0.04, this.pos.z);
      this.shadow.scale.setScalar(2.5 * k);
      this.shadow.material.opacity = 0.62 * k;
      if (h && gy === h.point.y) this.shadow.quaternion.setFromUnitVectors(UP, h.normal);
      else this.shadow.quaternion.identity();
    }
    // 속성 잔상
    if (this.element && this.state === 'play') {
      this.trailT -= dt;
      if (this.trailT <= 0) {
        this.trailT = sp > 1 ? 0.05 : 0.16;
        const E = ELEMENTS[this.element];
        this.game.particles.burst({
          pos: _v.copy(this.pos).setY(this.pos.y - 0.1),
          colors: E.colors,
          count: 1,
          radius: 0.5,
          speed: 0.6,
          size: 0.12,
          gravity: this.element === 'fire' ? 5 : this.element === 'ice' ? -1.5 : -7,
          life: 0.7,
          glow: 1.8,
        });
      }
    }
  }
}
