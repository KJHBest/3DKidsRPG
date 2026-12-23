// 보스 '심술 먹구름 대왕': 싸움의 흐름(잠 → 인사 → 세 단계 → 화해)
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { ELEMENTS } from '../../../player/Player.js';
import { ARMOR, BOSS_NAME, HP, PHASES } from './rules.js';
import { CloudAttacks } from './Attacks.js';
import { Gauge } from './Gauge.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const _v = V(0, 0, 0);

export class CloudKing extends CloudAttacks {
  /**
   * o:{x,y,z(무대 중심), r(무대 반지름), coins:{fire:[x,z],water,ice}, home:[x,z] 잠자는 자리,
   *    enter:[x,z] 싸움 중 되살아날 자리, gate:{x,y,z,w} 싸움 중에만 닫히는 구름 울타리, onWin(game)}
   */
  constructor(level, o) {
    super();
    this.level = level;
    this.o = o;
    this.isBoss = true;
    this.center = V(o.x, o.y, o.z);
    this.R = o.r;
    this.pos = V(o.home[0], o.y, o.home[1]);
    this.aim = V(0, 0, 0);
    this.reach = 2.5;
    this.reacts = ['fire', 'water', 'ice', 'bump'];
    this.active = false;
    this.state = 'sleep';
    this.t = 0;
    this.clock = 0;
    this.hp = HP;
    this.phase = 0;
    this.armor = ARMOR;
    this.air = 0;
    this.nAtk = 0;
    this.scale = 1;
    this.touchCd = 0;
    this.away = 0;
    this.camT = 0;
    this.waves = [];
    this.balls = [];
    this.mercy = 0;
    this.sq = 0;
    this.sv = 0;
    this.g = new THREE.Group();
    this.g.position.copy(this.pos);
    level.scene.add(this.g);
    this.body = new THREE.Group();
    this.g.add(this.body);
    this._buildBody();
    this._buildArmor();
    this._buildFx();
    this.gauge = new Gauge(this);
    this._face('sleep');
    this._syncAim();
  }
  get need() {
    return PHASES[this.phase]?.need;
  }
  get dizzy() {
    return this.state === 'dizzy';
  }
  get fighting() {
    return ['idle', 'windup', 'air', 'land', 'rollup', 'rest'].includes(this.state);
  }
  _syncAim() {
    this.aim.set(this.pos.x, this.pos.y + this.air + 1.7 * this.scale, this.pos.z);
  }

  // ── 진행 ─────────────────────────────────────────────
  _go(state, face) {
    this.state = state;
    this.t = 0;
    if (face) this._face(face);
  }
  _say(game, line) {
    game.ui?.speech(BOSS_NAME, [line], this);
    this.sayT = 3.4;
  }
  _start(game) {
    this._go('intro', 'grumpy');
    this._fence(true);
    this._homeIn(game);
    game.ui?.setBoss?.(BOSS_NAME, this.hp, HP);
    game.audio.music?.('boss');
    game.audio.sfx('boss_slam');
    this._say(game, '누구야! 내 낮잠을 깨운 게!');
    game.camera.cinematic({
      pos: V(this.pos.x + 3.5, this.pos.y + 3.4, this.pos.z + 11.5),
      look: V(this.pos.x, this.pos.y + 2.9, this.pos.z),
      time: 3,
    });
    this.sv = 6;
    this.camWas = game.camera.dist;
    this.camT = 2.5;
  }
  _setPhase(game) {
    const P = PHASES[this.phase];
    this.armor = ARMOR;
    for (const [i, set] of this.armorSets.entries())
      for (const m of set) {
        m.visible = i === this.phase;
        m.userData.k = 0;
        m.userData.off = false;
      }
    this.tint = new THREE.Color(P.tint);
    this._say(game, P.line);
    game.audio.sfx({ fire: 'freeze', water: 'ignite', ice: 'splash' }[P.need]);
    game.particles.burst({
      pos: this.aim,
      colors: [P.wave, 0xffffff],
      count: 50,
      radius: 1.8,
      speed: 8,
      size: 0.26,
      glow: 1.6,
    });
    game.after(1.2, () => {
      if (this.state !== 'friend') game.toast(P.hint);
    });
  }
  /** 갑옷 조각 떼기 */
  _peel(game, n = 1) {
    if (this.state === 'dizzy' || this.armor <= 0) return;
    const before = Math.ceil(this.armor);
    this.armor -= n;
    const after = Math.max(0, Math.ceil(this.armor));
    this.sv = -4;
    if (after < before) {
      this.armorSets[this.phase].slice(after, before).forEach((m) => {
        m.userData.off = true;
      });
      game.audio.sfx({ fire: 'melt', water: 'extinguish', ice: 'freeze' }[this.need]);
      game.particles.burst({
        pos: this.aim,
        colors: [PHASES[this.phase].wave, 0xffffff],
        count: 30,
        radius: 1.8,
        speed: 8,
        size: 0.24,
      });
      game.camera.shake = 0.3;
      game.addScore(30);
    }
    if (this.armor <= 0.001) {
      this.armor = 0;
      if (this.air > 0.4) this.pendingDizzy = true;
      else this._dizzy(game);
    }
  }
  _dizzy(game) {
    this.pendingDizzy = false;
    this.air = 0;
    this.mark.visible = false;
    this._go('dizzy', 'dizzy');
    game.toast('어질어질! 지금이야, 콩 박치기하거나 밟아!');
    game.audio.sfx('bump');
  }
  /** 속성탄에 맞음 */
  hit(el, game) {
    if (this.state === 'dizzy') {
      if (game.player.pos.distanceTo(this.aim) < 4.6) this._damage(game);
      else {
        this.sv = -2;
        game.hint('bossNear', '가까이 가서 콩! 박치기하거나 머리를 밟아!');
      }
      return;
    }
    if (!this.fighting) return;
    if (el === this.need) this._peel(game);
    else {
      game.audio.sfx('gate_hit');
      this.sv = -1.5;
      game.hint('bossEl', `통통 튕겨냈어! ${ELEMENTS[this.need].name} 코인이 필요해!`);
    }
  }
  _damage(game) {
    if (this.state !== 'dizzy') return;
    const pl = game.player;
    this.hp--;
    this._go('hurt', 'hurt');
    this.sv = -9;
    game.audio.sfx('boss_hit');
    game.camera.shake = 0.7;
    game.renderer.flash(0xffffff, 0.35);
    game.addScore(300);
    game.ui?.setBoss?.(BOSS_NAME, this.hp, HP);
    game.particles.burst({
      pos: this.aim,
      colors: [0xffe066, 0xffffff, 0xc9a8ff],
      count: 60,
      radius: 1.5,
      speed: 11,
      size: 0.28,
      glow: 1.8,
    });
    this._push(pl, 7);
    pl.launch(9);
    pl.invul = Math.max(pl.invul, 1.4); // 맞힌 뒤에는 잠깐 안전
    if (pl.hearts < pl.maxHearts) {
      pl.hearts++;
      game.ui?.setHearts(pl.hearts, pl.maxHearts);
      game.audio.sfx('heart');
    }
    this._clearAttacks();
  }
  _clearAttacks() {
    this.waves.length = 0;
    for (const b of this.balls) b.m.visible = false;
    this.balls.length = 0;
    this.mark.visible = false;
  }
  _push(pl, v) {
    _v.set(pl.pos.x - this.pos.x, 0, pl.pos.z - this.pos.z);
    if (_v.lengthSq() < 0.01) _v.set(0, 0, 1);
    _v.normalize();
    pl.vel.x = _v.x * v;
    pl.vel.z = _v.z * v;
  }

  /** 고정 스텝: 이동/공격/접촉 판정 */
  step(dt, game) {
    const pl = game.player,
      y0 = this.center.y;
    // 연출 중이거나 미니게임을 하는 동안에는 대왕도 얌전히 기다린다
    if ((game.busy || game.playing) && (this.fighting || this.state === 'dizzy')) return this._clearAttacks();
    this.t += dt;
    this.clock += dt;
    this.touchCd -= dt;
    const T = this.t,
      dx = pl.pos.x - this.pos.x,
      dz = pl.pos.z - this.pos.z,
      d = Math.hypot(dx, dz),
      inside = Math.hypot(pl.pos.x - this.center.x, pl.pos.z - this.center.z) < this.R && pl.pos.y > y0 - 0.5;
    this.active = this.fighting || this.state === 'dizzy';
    if (pl.state === 'bubble') this._clearAttacks();
    this._watchOut(dt, game, inside);
    this._camera(dt, game);
    switch (this.state) {
      case 'sleep':
        if (d < 24 && inside && pl.pos.z < this.o.gate.z - 4 && !game.busy && !game.playing) this._start(game);
        break;
      case 'intro':
        if (T > 3.1) {
          this._setPhase(game);
          this._go('idle', 'grumpy');
          this.idle = 3.2;
        }
        break;
      case 'idle': // 통통 튀며 플레이어에게 슬금슬금
        if (d > 4.5 && inside) this._move((dx / d) * 1.5 * dt, (dz / d) * 1.5 * dt);
        if (Math.floor(T * 1.6) !== Math.floor((T - dt) * 1.6)) this.sv = 2.2;
        if (T > this.idle && inside && pl.state === 'play') {
          this.nAtk++;
          if (this.nAtk % 2) this._aimJump(pl);
          else {
            this._go('rollup', 'attack');
            this.sv = -3;
          }
        }
        break;
      case 'windup':
        if (T > 1.15) {
          this._go('air', 'attack');
          this.from = this.pos.clone();
          this.sv = 7;
          game.audio.sfx('jump2');
        }
        break;
      case 'air': {
        const k = Math.min(1, T / 1.25);
        this.pos.x = LP.lerp(this.from.x, this.to.x, k);
        this.pos.z = LP.lerp(this.from.z, this.to.z, k);
        this.air = Math.sin(k * Math.PI) ** 0.85 * 5.2;
        if (k >= 1) this._land(game, pl);
        break;
      }
      case 'land':
        if (T > 1) {
          this._go('idle', 'grumpy');
          this._rest(2.7);
        }
        break;
      case 'rollup':
        if (T > 1) {
          this._roll(pl);
          this._go('rest', 'grumpy');
        }
        break;
      case 'rest':
        if (T > 1.6) {
          this._go('idle', 'grumpy');
          this._rest(2.4);
        }
        break;
      case 'dizzy':
        if (T > 10) {
          this._regrow();
          this._go('idle', 'grumpy');
          this.idle = 2;
          this._say(game, '휴, 정신 차렸다! 메롱~');
        }
        break;
      case 'hurt':
        if (T > 1.7) {
          if (this.hp <= 0) this._lose(game);
          else {
            this.phase++;
            this._setPhase(game);
            this._go('idle', 'grumpy');
            this._rest(3.4);
          }
        }
        break;
    }
    this._stepAttacks(dt, game, pl);
    this._touch(dt, game, pl, d);
    this._syncAim();
  }

  _lose(game) {
    game.camera.dist = this.camWas ?? 9.8;
    this._go('sorry', 'sad');
    this._clearAttacks();
    this.beam.visible = false;
    game.ui?.setBoss?.(null);
    game.audio.music?.('castle');
    for (const s of this.armorSets) for (const m of s) m.visible = false;
    this.tint = new THREE.Color(0xd8e6ff);
    game.particles.burst({
      pos: this.aim,
      colors: [0xc9c4f2, 0xffffff, 0xffd0e4],
      count: 90,
      radius: 2,
      speed: 9,
      size: 0.4,
      grow: 1,
      gravity: 2,
      life: 1.6,
    });
    game.ui?.speech(BOSS_NAME, ['미안해… 나도 친구가 갖고 싶었어.'], this);
    this.sayT = 99;
    game.camera.cinematic({
      pos: V(this.pos.x + 2, this.pos.y + 1.9, this.pos.z + 5.4),
      look: V(this.pos.x, this.pos.y + 0.8, this.pos.z),
      time: 4.2,
    });
    game.player.hearts = game.player.maxHearts;
    game.ui?.setHearts(game.player.hearts, game.player.maxHearts);
    game.after(2.6, () => {
      this._go('friend', 'happy');
      this.flower.visible = true;
      this.sv = 6;
      game.audio.sfx('heart');
      game.particles.burst({
        pos: this.aim,
        colors: [0xff8fb0, 0xffc4e0, 0xffffff],
        count: 40,
        speed: 5,
        size: 0.2,
        gravity: 1,
        life: 1.4,
      });
    });
    game.after(4.3, () => {
      this._fence(false);
      this.o.onWin?.(game);
    });
  }
}
