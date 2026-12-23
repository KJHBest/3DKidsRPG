// ?test 전용: 헤드리스 검증 도구. tools/shot.mjs, tools/route.mjs, tools/audit.mjs 가 사용한다.
import * as THREE from 'three';
import { U } from '../gfx/materials.js';

const TICK = 1 / 60;
const MAX_RIDE = 90; // 봇이 놀이기구 한 번에 태워지는 최대 시간(초)

/** 경로의 한 지점까지 걸어가는 봇. autopilot(dt)이 매 프레임 입력을 만든다 */
class Walker {
  constructor(game, w) {
    this.game = game;
    this.w = w;
    const to = (this.to = w.to); // getter일 수 있으므로 딱 한 번만 읽는다
    this.x = to[0];
    this.z = to.at(-1);
    this.y = to.length === 3 ? to[1] : null;
    this.t = 0;
    this.stuck = 0;
    this.last = Infinity;
    this.shootT = 0;
    this.wantJump = !!w.jump;
    this.wantDouble = !!w.double;
    this.waited = 0;
    this.prevY = game.player.pos.y;
    this.ok = false;
    this.riding = 0;
  }
  _arrived(d) {
    const p = this.game.player;
    if (d >= (this.w.r ?? 0.8)) return false;
    if (this.y != null && Math.abs(p.pos.y - p.radius - this.y) >= 1.1) return false;
    return p.onGround || !!this.w.air;
  }
  input(dt) {
    const w = this.w;
    const p = this.game.player;
    const out = { x: 0, z: 0, jump: false, jumpPressed: false, attack: false, leave: false };
    if (p.mounted) {
      // 일부러 타는 경로(mount:true)가 아니면 곧바로 뛰어내린다. 못 내리는 기구는 끝날 때까지 기다린다
      if (!w.mount && p.mountT > 0.6) out.jumpPressed = true;
      return out;
    }
    if (p.vehicle && !w.drive) {
      out.leave = true;
      return out;
    }
    const dx = this.x - p.pos.x;
    const dz = this.z - p.pos.z;
    const d = Math.hypot(dx, dz);
    // mount:true 는 '끝까지 타고 내리기'가 할 일이다. 고리에 닿기 전에 타 버려도, 멀리 내려도 도착으로 친다
    const arrived = w.mount ? this.riding > 0 : this._arrived(d);
    const holding = w.hold && this.t < w.hold;
    if (arrived || this.waited > 0) {
      this.waited += dt;
      if (this.waited >= (w.wait ?? 0) && (!w.until || w.until(this.game))) this.ok = true;
    }
    if (d > 0.25 && !(arrived && w.wait) && !holding) {
      const k = Math.min(1, d / 0.8);
      out.x = (dx / d) * k;
      out.z = (dz / d) * k;
    }
    if (!holding && p.onGround && this.wantJump) {
      out.jumpPressed = true;
      this.wantJump = false;
    }
    if (d < this.last - 0.02) {
      this.stuck = 0;
      this.last = d;
    } else if (holding || (p.ground && w.ride)) this.stuck = 0;
    else this.stuck += dt;
    if (this.stuck > 0.35 && p.onGround && d > 0.8) {
      out.jumpPressed = true;
      this.wantDouble = true;
      this.stuck = 0;
      this.last = d + 0.5;
    }
    const top = p.jumps === 1 && p.vel.y < 1 && p.vel.y > -6 && this.prevY >= p.pos.y - 0.05;
    if (this.wantDouble && !p.onGround && top) {
      out.jumpPressed = true;
      this.wantDouble = false;
    }
    this.prevY = p.pos.y;
    out.jump = true;
    if (w.attack && (this.shootT -= dt) <= 0) {
      out.attack = true;
      this.shootT = 0.5;
    }
    return out;
  }
  /** 도착하거나 실패할 때까지 돌린다. 반환: null 또는 실패 이유 */
  run() {
    const { game, w } = this;
    const p = game.player;
    const falls = p.respawns ?? 0;
    const limit = w.t ?? 14;
    game.autopilot = (dt) => this.input(dt);
    while (this.t < limit && !this.ok) {
      game.tick(TICK);
      if (p.mounted) {
        this.riding += TICK;
        if (this.riding > MAX_RIDE) return '놀이기구에서 내리지 못함';
        continue; // 타는 동안에는 제한 시간이 흐르지 않는다
      }
      this.t += TICK;
      if (game.state === 'clear') this.ok = true;
      else if ((p.respawns ?? 0) > falls && !w.allowRespawn) return '추락/익사/사망';
    }
    if (!this.ok) return '시간초과(막힘)';
    if (w.element && p.element !== w.element) return `속성 ${w.element} 아님`;
    return null;
  }
}

export function installTestApi(game) {
  const T = (game.test = {
    errors: [],
    async load(id) {
      const t0 = performance.now();
      await game.enterWorld(id);
      const buildMs = Math.round(performance.now() - t0);
      T.sim(0.3);
      const L = game.level;
      return { entities: L.entities.length, coins: L.coins.total, stars: L.b.stars, buildMs };
    },
    sim(sec) {
      const n = Math.round(sec * 60);
      for (let i = 0; i < n; i++) game.tick(TICK);
    },
    render() {
      const i = game.renderer.gl.info;
      i.autoReset = false;
      i.reset();
      game.renderer.render(TICK);
      return { calls: i.render.calls, tris: i.render.triangles };
    },
    /** 플레이어를 옮긴다. at:[x,z] 또는 [x,y,z] */
    place(at) {
      const p = game.player;
      const [x, y, z] = at.length === 3 ? at : [at[0], null, at[1]];
      if (p.mounted) p.unmount();
      p.dismount();
      p.pos.set(x, (y ?? game.level.b.heightAt(x, z) ?? 0) + p.radius + 0.05, z);
      p.vel.set(0, 0, 0);
      p.ride.set(0, 0, 0);
      p.safe = [p.pos.clone()];
      p.state = 'play';
      p.model.setBubble?.(false);
      game.level.refresh();
    },
    /** o:{at:[x,y?,z] 플레이어 순간이동, yaw,pitch,dist | cam:[x,y,z], look:[x,y,z], element, sim} */
    view(o) {
      const p = game.player;
      const L = game.level;
      const c = game.camera;
      if (o.at) T.place(o.at);
      if (o.element !== undefined) p.setElement(o.element, true);
      if (o.face != null) p.facing = o.face;
      const aim = () => {
        c.cine = c.blend = null;
        if (o.yaw != null) c.yaw = o.yaw;
        c.pitch = o.pitch ?? 0.42;
        c.snap(p, L.physics);
      };
      c.dist = o.dist ?? 10.5;
      aim();
      T.sim(o.sim ?? 0.8);
      aim();
      game._seeThrough();
      if (o.cam) {
        c.cam.position.set(...o.cam);
        c.cam.lookAt(new THREE.Vector3(...(o.look ?? p.pos.toArray())));
        L.sky.update(0, c.cam.position);
        U.uFade.value.x = 0;
      }
      L._cull(c.cam.position);
      L.coins._fill(c.cam.position);
      game.renderer.flash(0xffffff, 0);
      return T.render();
    },
    /**
     * 자동 주행. def.route: [{to:[x,z] | [x,y,z], r?(도착반경 .8), jump?:true(출발 즉시 점프), double?:true(정점에서 2단), wait?:sec, element?:'fire'(보유 확인),
     *   attack?:true(도착까지 0.5초마다 발사), until?:(game)=>bool(도착 후 조건 대기), t?:제한시간(기본 14),
     *   air?:true(공중 도착 인정), ride?:true(움직이는 발판 위에서는 기다림), hold?:sec(출발 전 대기), allowRespawn?:true,
     *   mount?:true(이 구간에서 놀이기구를 끝까지 탄다. 없으면 봇은 실수로 탄 기구에서 바로 뛰어내린다), drive?:true(탈것을 몰고 간다)}]
     * 막히면 자동으로 점프/2단점프한다. 물에 빠지거나 추락(respawn)하면 실패.
     */
    route(def = game.level.def, from = 0, upto = Infinity) {
      const p = game.player;
      const list = def.route ?? [];
      const log = [];
      let time = 0;
      let rides = 0;
      const end = (extra) => {
        game.autopilot = null;
        return { ...extra, steps: log.length, time: +time.toFixed(0), rides, ...T.progress() };
      };
      for (let i = from; i < Math.min(list.length, upto); i++) {
        const w = new Walker(game, list[i]);
        const why = w.run();
        time += w.t + w.riding;
        if (w.riding) rides++;
        const rec = {
          i,
          to: w.to,
          t: +w.t.toFixed(1),
          at: p.pos.toArray().map((v) => +v.toFixed(1)),
          el: p.element,
          hearts: p.hearts,
        };
        log.push(rec);
        if (why) return end({ ok: false, failed: i, why, step: rec, log: log.slice(-4) });
        if (game.state === 'clear') break;
      }
      return end({ ok: true, cleared: game.state === 'clear' });
    },
    /** 지금까지의 진행 요약 */
    progress() {
      const L = game.level;
      const flags = L.checkpoints;
      return {
        coins: `${L.coins.got}/${L.coins.total}`,
        stars: L.starsGot,
        flags: `${flags.filter((c) => c.on).length}/${flags.length}`,
        darkFlags: flags.filter((c) => !c.on).map((c) => [Math.round(c.pos.x), Math.round(c.pos.z)]),
        zones: `${L.zones.filter((z) => z.seen).length}/${L.zones.length}`,
        quests: `${L.quests.filter((q) => q.done).length}/${L.quests.length}`,
      };
    },
  });
}
