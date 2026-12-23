// ?test 전용: 헤드리스 검증 도구. tools/shot.mjs, tools/route.mjs 가 사용한다.
import * as THREE from 'three';
export function installTestApi(game) {
  const T = (game.test = {
    errors: [],
    async load(id) { await game.enterWorld(id); T.sim(0.3); return { entities: game.level.entities.length, coins: game.level.coins.total, stars: game.level.b.stars }; },
    sim(sec) { const n = Math.round(sec * 60); for (let i = 0; i < n; i++) game.tick(1 / 60); },
    render() { const i = game.renderer.gl.info; i.autoReset = false; i.reset(); game.renderer.render(1 / 60); return { calls: i.render.calls, tris: i.render.triangles }; },
    /** o:{at:[x,y?,z] 플레이어 순간이동, yaw,pitch,dist | cam:[x,y,z], look:[x,y,z], element, sim} */
    view(o) {
      const p = game.player; if (o.at) { const [x, y, z] = o.at.length === 3 ? o.at : [o.at[0], null, o.at[1]]; p.pos.set(x, (y ?? (game.level.b.heightAt(x, z) ?? 0)) + p.radius + 0.05, z); p.vel.set(0, 0, 0); p.safe = [p.pos.clone()]; p.state = 'play'; p.model.setBubble?.(false); }
      if (o.element !== undefined) p.setElement(o.element, true); if (o.face != null) p.facing = o.face; const c = game.camera; c.cine = c.blend = null; if (o.yaw != null) c.yaw = o.yaw; c.pitch = o.pitch ?? 0.42; c.dist = o.dist ?? 10.5; c.snap(p, game.level.physics); T.sim(o.sim ?? 0.8);
      if (o.yaw != null) c.yaw = o.yaw; c.pitch = o.pitch ?? 0.42; c.blend = null; c.snap(p, game.level.physics); if (o.cam) { c.cam.position.set(...o.cam); c.cam.lookAt(new THREE.Vector3(...(o.look ?? [p.pos.x, p.pos.y, p.pos.z]))); game.level.sky.update(0, c.cam.position); } game.renderer.flash(0xffffff, 0); return T.render();
    },
    /**
     * 자동 주행. def.route: [{to:[x,z] | [x,y,z], r?(도착반경 .8), jump?:true(출발 즉시 점프), double?:true(정점에서 2단), wait?:sec, element?:'fire'(보유 확인),
     *   attack?:true(도착까지 0.5초마다 발사), until?:(game)=>bool(도착 후 조건 대기), t?:제한시간(기본 14)}]
     * 막히면 자동으로 점프/2단점프한다. 물에 빠지거나 추락(respawn)하면 실패.
     */
    route(def = game.level.def, from = 0, upto = Infinity) {
      const p = game.player, log = []; const list = def.route ?? []; let time = 0;
      for (let i = from; i < Math.min(list.length, upto); i++) {
        const w = list[i], to = w.to; const x = to[0], z = to.length === 3 ? to[2] : to[1], y = to.length === 3 ? to[1] : null, lim = w.t ?? 14; let t = 0, stuck = 0, last = Infinity, atk = 0, wantJ = !!w.jump, dj = !!w.double, waited = 0, prevY = p.pos.y; const r0 = p.respawns ?? 0; let ok = false;
        game.autopilot = (dt) => {
          const dx = x - p.pos.x, dz = z - p.pos.z, d = Math.hypot(dx, dz), arrived = d < (w.r ?? 0.8) && (y == null || Math.abs(p.pos.y - p.radius - y) < 1.1) && (p.onGround || w.air); const out = { x: 0, z: 0, jump: false, jumpPressed: false, attack: false };
          if (arrived || waited > 0) { waited += dt; if (waited >= (w.wait ?? 0) && (!w.until || w.until(game))) ok = true; } if (d > 0.25 && !(arrived && w.wait)) { const k = Math.min(1, d / 0.8); out.x = dx / d * k; out.z = dz / d * k; }
          if (w.hold && t < w.hold) { out.x = out.z = 0; } else if (p.onGround && wantJ) { out.jumpPressed = true; wantJ = false; }
          if (d < last - 0.02) { stuck = 0; last = d; } else if ((w.hold && t < w.hold) || (p.ground && w.ride)) stuck = 0; else stuck += dt; if (stuck > 0.35 && p.onGround && d > 0.8) { out.jumpPressed = true; dj = true; stuck = 0; last = d + 0.5; }
          if (dj && !p.onGround && p.jumps === 1 && p.vel.y < 1 && prevY >= p.pos.y - 0.05 && p.vel.y > -6) { out.jumpPressed = true; dj = !!w.double && false; } prevY = p.pos.y;
          out.jump = true; if (w.attack && (atk -= dt) <= 0) { out.attack = true; atk = 0.5; } return out;
        };
        while (t < lim && !ok) { game.tick(1 / 60); t += 1 / 60; if (game.state === 'clear') { ok = true; break; } if ((p.respawns ?? 0) > r0 && !w.allowRespawn) break; }
        time += t; const rec = { i, to, t: +t.toFixed(1), at: p.pos.toArray().map((v) => +v.toFixed(1)), el: p.element, hearts: p.hearts }; log.push(rec);
        if (!ok || (w.element && p.element !== w.element)) { game.autopilot = null; return { ok: false, failed: i, why: !ok ? ((p.respawns ?? 0) > r0 ? '추락/익사/사망' : '시간초과(막힘)') : `속성 ${w.element} 아님`, step: rec, log: log.slice(-4), time: +time.toFixed(0) }; }
        if (game.state === 'clear') break;
      }
      game.autopilot = null; return { ok: true, cleared: game.state === 'clear', steps: log.length, time: +time.toFixed(0), coins: `${game.level.coins.got}/${game.level.coins.total}`, stars: game.level.starsGot };
    },
  });
}
