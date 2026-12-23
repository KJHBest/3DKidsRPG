// 먹구름 대왕의 공격과 몸싸움(고정 스텝)
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { PHASES } from './rules.js';
import { BODY_R } from './Body.js';
import { CloudLook } from './Look.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const FIGHT_CAM = { dist: 12.8, pitch: 0.56 };

export class CloudAttacks extends CloudLook {
  /** 봐주기: 공격에 맞을수록(최대 4번) 다음 공격까지 더 오래 쉬고, 하트가 하나면 일부러 빗맞힌다 */
  _hurtPlayer(pl, x, z) {
    if (pl.invul > 0) return;
    const h = pl.hearts;
    pl.hurt(V(x, 0, z));
    if (pl.hearts < h || pl.state === 'bubble') this.mercy = Math.min(4, this.mercy + 1);
  }
  _rest(base) {
    this.idle = base + this.mercy * 0.9;
  }
  _move(x, z) {
    this.pos.x += x;
    this.pos.z += z;
    const cx = this.pos.x - this.center.x,
      cz = this.pos.z - this.center.z,
      r = Math.hypot(cx, cz),
      max = this.R - 8.5;
    if (r > max) {
      this.pos.x = this.center.x + (cx / r) * max;
      this.pos.z = this.center.z + (cz / r) * max;
    }
  }
  /** 플레이어 바로 앞을 노린다(정통으로 덮치지 않게 2.4m 짧게) */
  _aimJump(pl) {
    const dx = pl.pos.x - this.pos.x,
      dz = pl.pos.z - this.pos.z,
      d = Math.hypot(dx, dz) || 1,
      go = LP.clamp(d - 2.4, 0, 8.5),
      keep = this.pos.clone();
    this._move((dx / d) * go, (dz / d) * go);
    this.to = this.pos.clone();
    this.pos.copy(keep);
    this._go('windup', 'attack');
    this.sv = -5;
    this.mark.visible = true;
    this.mark.position.set(this.to.x, this.center.y + 0.07, this.to.z);
  }
  _land(game, pl) {
    this.air = 0;
    this.mark.visible = false;
    this.sv = -9;
    this._go('land', 'grumpy');
    game.audio.sfx('boss_slam');
    game.camera.shake = 0.55;
    game.particles.burst({
      pos: V(this.pos.x, this.center.y + 0.3, this.pos.z),
      colors: [PHASES[this.phase].wave, 0xffffff],
      count: 34,
      radius: 2,
      speed: 8,
      size: 0.26,
    });
    this.waves.push({ x: this.pos.x, z: this.pos.z, r: 2.3, hit: false, max: pl.hearts <= 1 ? 6 : 13.5 });
    if (this.pendingDizzy) this._dizzy(game);
  }
  _roll(pl) {
    const base = Math.atan2(pl.pos.x - this.pos.x, pl.pos.z - this.pos.z);
    this.sv = 5;
    for (let i = 0; i < 3; i++) {
      if (i === 1 && pl.hearts <= 1) continue;
      const a = base + (i - 1) * 0.62,
        m = this.ballMeshes[this.phase][i];
      m.visible = true;
      this.balls.push({
        m,
        x: this.pos.x + Math.sin(a) * 2.6,
        z: this.pos.z + Math.cos(a) * 2.6,
        vx: Math.sin(a) * 4.6,
        vz: Math.cos(a) * 4.6,
        a,
        t: 0,
      });
    }
  }
  _stepAttacks(dt, game, pl) {
    const y0 = this.center.y,
      feet = pl.pos.y - pl.radius - y0,
      ok = pl.state === 'play';
    this.waves = this.waves.filter((w) => {
      w.r += dt * 6.2;
      if (!w.hit && ok && feet < 0.7 && Math.abs(Math.hypot(pl.pos.x - w.x, pl.pos.z - w.z) - w.r) < 0.5) {
        w.hit = true;
        this._hurtPlayer(pl, w.x, w.z);
      }
      return w.r < w.max;
    });
    this.balls = this.balls.filter((b) => {
      b.t += dt;
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      const d = Math.hypot(pl.pos.x - b.x, pl.pos.z - b.z),
        end = b.t > 4.5 || Math.hypot(b.x - this.center.x, b.z - this.center.z) > this.R - 1.2;
      let pop = end;
      if (ok && d < 1.15 && feet < 1.5) {
        if (feet > 0.75 && pl.vel.y < 0) {
          pl.launch(11);
          game.collectCoin(pl.pos);
          game.audio.sfx('stomp');
        } else this._hurtPlayer(pl, b.x, b.z);
        pop = true;
      } // 밟으면 코인!
      if (pop) {
        b.m.visible = false;
        game.particles.burst({
          pos: V(b.x, y0 + 0.6, b.z),
          colors: [PHASES[this.phase].wave, 0xffffff],
          count: 16,
          speed: 5,
        });
      }
      return !pop;
    });
  }
  /** 몸통 접촉. 정적/동적 콜라이더 대신 원기둥으로 직접 민다(크기가 변하므로) */
  _touch(dt, game, pl, d) {
    if (pl.state !== 'play') return;
    const s = this.scale,
      R = BODY_R * s + pl.radius,
      y = this.center.y + this.air,
      feet = pl.pos.y - pl.radius,
      H = 3.1 * s;
    if (d > R || feet > y + H + 0.3 || pl.pos.y + pl.radius < y) return;
    const above = feet > y + H * 0.62 && pl.vel.y < 0.5;
    if (this.state === 'dizzy') {
      if (this.t > 0.25) this._damage(game);
      return;
    }
    if (above) {
      pl.launch(this.state === 'friend' ? 14 : 12);
      this._push(pl, 5);
      this.sv = -7;
      game.audio.sfx('bounce');
      if (this.fighting && pl.element === this.need) this._peel(game);
      else if (this.fighting) game.hint('bossTop', '아직 갑옷을 입고 있어! 먼저 갑옷을 벗기자!');
      return;
    }
    const nx = (pl.pos.x - this.pos.x) / (d || 1),
      nz = (pl.pos.z - this.pos.z) / (d || 1);
    pl.pos.x = this.pos.x + nx * R;
    pl.pos.z = this.pos.z + nz * R;
    const vn = pl.vel.x * nx + pl.vel.z * nz;
    if (vn < 0) {
      pl.vel.x -= nx * vn;
      pl.vel.z -= nz * vn;
    }
    if (this.fighting && pl.element === this.need) this._peel(game, dt * 1.8);
    else if (this.fighting && this.touchCd <= 0) {
      this.touchCd = 1;
      this.sv = -3;
      this._push(pl, 7);
      game.audio.sfx('bump');
    }
  }

  // ── 무대 지키기 ─────────────────────────────────────
  _fence(on) {
    this.fence.visible = on;
    this.fenceCol.enabled = on;
  }
  /** 싸움 중에 방울이 되어도 무대 안에서 다시 시작한다 */
  _homeIn(game) {
    const [x, z] = this.o.enter;
    game.player.setCheckpoint(V(x, this.center.y, z), 0);
  }
  /** 싸우다 무대 밖으로 나갔다: 울타리를 열고 기다린다. 갑옷과 하트는 그대로 */
  _watchOut(dt, game, inside) {
    const pl = game.player;
    if (this.state === 'wait') {
      if (!inside || pl.state !== 'play') return;
      this._fence(true);
      this._homeIn(game);
      this._go('idle', 'grumpy');
      this.idle = 2.6;
      this.camT = 2.5;
      this._say(game, '어, 다시 왔네! 자, 계속하자!');
      return;
    }
    if (!this.fighting && this.state !== 'dizzy') return;
    this.away = inside ? 0 : this.away + dt;
    if (this.away < 2) return;
    this.away = 0;
    this.air = 0;
    this._clearAttacks();
    this._fence(false);
    this._go('wait', 'grumpy');
    if (this.armor <= 0) this._regrow();
    this._say(game, '어디 갔어? 여기서 기다릴게!');
  }
  /** 갑옷 한 조각이 다시 생긴다 */
  _regrow() {
    this.armor = 1;
    this.pendingDizzy = false;
    const m = this.armorSets[this.phase][0];
    m.userData.off = false;
    m.visible = true;
  }
  /** 싸우는 동안 카메라는 멀찍이, 조금 위에서, 늘 대왕 쪽을 본다 */
  _camera(dt, game) {
    const c = game.camera;
    if (c.cine || !(this.fighting || this.state === 'dizzy')) return;
    if (this.camT > 0) {
      this.camT -= dt;
      c.dist += (FIGHT_CAM.dist - c.dist) * Math.min(1, dt * 3);
    }
    if (c.manual > 0) return;
    c.pitch += (FIGHT_CAM.pitch - c.pitch) * Math.min(1, dt * 2);
    const p = game.player.pos;
    const d = Math.hypot(p.x - this.pos.x, p.z - this.pos.z);
    if (d < 3.4) return;
    const want = Math.atan2(p.x - this.pos.x, p.z - this.pos.z);
    c.yaw += wrap(want - c.yaw) * Math.min(1, dt * 2.4);
  }
}
