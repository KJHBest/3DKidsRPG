// 길을 따라가는 기구: coaster(롤러코스터), rail(짚라인·케이블카·꼬마 기차·고래), slide(미끄럼틀)
import { THREE, LP, V, UP, clamp, lerp, ease, damp, wrap, lookQuat, mesh, rod, ball, bulb, bulbMat, flowMat, bunting, starGeo, Swarm, PASTEL, safeSpot } from './util.js';
import { Ride } from './base.js';
import { Track, frame, circle, square } from './track.js';
import { CARS } from './cars.js';

const { place, merge, box, cyl, ico, bevelBox, torus } = LP;
const F = frame();
const _q = new THREE.Quaternion();
const _v = V();
const _e = new THREE.Euler();

/** 공통: 길 + 칸들 */
class TrackRide extends Ride {
  constructor(b, o, d) {
    const origin = { x: o.x ?? 0, y: o.y ?? 0, z: o.z ?? 0, ry: o.ry ?? 0 };
    super(b, { ...o, x: 0, y: 0, z: 0, ry: 0 }, d);
    this.origin = origin;
    this.side = this.o.side === 'left' ? 1 : -1;
  }
  gy(x, z) {
    return this.b.heightAt(x, z);
  }
  /** 칸 모양 준비. o.car 는 이름, {lead,car,gap,seat} 또는 (LP)=>그 객체 */
  makeCars(n) {
    const c = this.o.car;
    const def = typeof c === 'function' ? c(LP) : typeof c === 'object' ? c : CARS[c]?.(this.o.colors);
    if (!def) throw new Error('모르는 칸 모양: ' + c);
    this.carDef = def;
    this.cars = def.car ? n : 1;
    this.lead = new THREE.Group();
    this.lead.add(mesh(def.lead));
    this.g.add(this.lead);
    this.tail = this.cars > 1 ? new Swarm(this.g, def.car, this.cars - 1) : null;
    this.limbs = (def.limbs ?? []).map((l) => {
      const m = mesh(l.geo);
      m.position.set(...l.at);
      m.rotation.y = l.ry ?? 0;
      this.lead.add(m);
      return { ...l, m };
    });
    this.trainLen = (this.cars - 1) * def.gap;
  }
  /** 칸을 s 위치에 놓는다(앞바퀴·뒷바퀴 두 점을 이어 굽은 길에서도 레일에 붙는다) */
  carPose(s, p, q) {
    const w = 0.85;
    const tr = this.track;
    tr.at(s + w, F);
    _v.copy(F.p);
    p.copy(F.u);
    tr.at(s - w, F);
    const up = p.add(F.u).normalize().clone();
    const t = _v.clone().sub(F.p).normalize();
    p.copy(_v).add(F.p).multiplyScalar(0.5);
    lookQuat(q, t, up);
  }
  setCars(s) {
    this.carPose(s, this.lead.position, this.lead.quaternion);
    if (!this.tail) return;
    const p = V();
    for (let i = 0; i < this.cars - 1; i++) {
      this.carPose(s - (i + 1) * this.carDef.gap, p, _q);
      this.tail.set(i, p, _q);
    }
    this.tail.done();
  }
  seat() {
    const [x, y, z] = this.carDef.seat;
    this.seatQ.copy(this.lead.quaternion);
    this.seatP.set(x, y + 0.55, z).applyQuaternion(this.seatQ).add(this.lead.position);
  }
  poof(p) {
    this.game?.particles.burst({ pos: p, colors: [0xffffff, 0xfff0b0, 0xbfe8ff], count: 26, speed: 5, radius: 1.2, size: 0.22, gravity: 1, life: 0.7 });
  }
  /** 걸어 다니는 슬라임이 칸에 닿으면 톡 밀려난다 (다치지 않는다) */
  nudge(game, sp) {
    const p = game.player;
    if (this.m || sp < 1.5 || p.state !== 'play' || p.mounted) return;
    const c = this.lead.position;
    const dx = p.pos.x - c.x;
    const dz = p.pos.z - c.z;
    const dy = p.pos.y - c.y;
    if (dx * dx + dz * dz > 2.6 || dy < -1 || dy > 2.6 || (this.nudgeT ?? 0) > this.level.time) return;
    this.nudgeT = this.level.time + 0.8;
    const l = Math.hypot(dx, dz) || 1;
    p.vel.set((dx / l) * 9, 9, (dz / l) * 9);
    p.launched = true;
    p.onGround = false;
    game.audio.sfx('squeak');
  }
  radius() {
    return Math.max(...this.track.P.map((p) => p.distanceTo(this.pos))) + 6;
  }
}

/**
 * 거리마다의 속도를 미리 계산한다: 중력으로 빨라지고 느려지지만 vMin 아래로는 내려가지 않고, 끝에서는 브레이크.
 * 프레임 길이와 상관없이 언제나 같은 운행이 된다.
 */
function profile(ride, o) {
  const { gravity, vMin, vMax, climb } = o;
  const total = ride.total;
  const n = Math.ceil(total / 0.5);
  const ds = total / n;
  const v = [o.v0 ?? 1.4];
  const chainAt = [false];
  for (let i = 1; i <= n; i++) {
    ride.track.at(ride.s0 + (i - 0.5) * ds, F);
    const up = F.t.y > 0.12 && F.loop < 0.1;
    const floor = up ? climb : vMin;
    let v2 = v[i - 1] ** 2 - 2 * gravity * F.t.y * ds - 0.0035 * v[i - 1] ** 2 * ds;
    const chain = v2 < floor * floor;
    if (chain) v2 = Math.min(floor * floor, v[i - 1] ** 2 + 2 * 7 * ds);
    v.push(clamp(Math.sqrt(Math.max(v2, 1)), 1.2, vMax));
    chainAt.push(up && chain);
  }
  v[n] = o.vEnd ?? 1.4;
  for (let i = n - 1; i > 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * 11 * ds));
  ride.v = v;
  ride.vds = ds;
  ride.climb = chainAt;
  ride.duration = 0;
  for (let i = 0; i < n; i++) ride.duration += (2 * ds) / (v[i] + v[i + 1]);
}
function speedAt(ride, d) {
  const f = clamp(d / ride.vds, 0, ride.v.length - 1.001);
  const i = Math.floor(f);
  return lerp(ride.v[i], ride.v[i + 1], f - i);
}

// ───────────────── 레일 모양 ─────────────────
const TRACKS = {
  /** 쇠 레일: 굵은 등뼈 관 + 양쪽 레일 + 갈비 침목 */
  steel(tr, c) {
    const S = tr.rings_();
    const rail = c.rail ?? 0xfff0d2;
    const spine = c.spine ?? 0xff6fa0;
    const parts = [tr.sweep(circle(0.1, 5, 0.72, -0.08), rail, { rings: S }), tr.sweep(circle(0.1, 5, -0.72, -0.08), rail, { rings: S }), tr.sweep(circle(0.25, 7, 0, -0.72), spine, { rings: S })];
    const tie = merge([rod([0, -0.62, 0], [0.72, -0.12, 0], 0.06, c.tie ?? 0xffd45c, 4), rod([0, -0.62, 0], [-0.72, -0.12, 0], 0.06, c.tie ?? 0xffd45c, 4), rod([-0.72, -0.12, 0], [0.72, -0.12, 0], 0.05, c.tie ?? 0xffd45c, 4)]);
    ties(tr, tie, 1.7, parts);
    return { parts, depth: 0.95 };
  },
  /** 나무 레일: 널빤지 침목 + 쇠 띠 */
  wood(tr, c) {
    const S = tr.rings_();
    const w = c.spine ?? 0xa9713f;
    const parts = [];
    for (const x of [0.74, -0.74]) parts.push(tr.sweep(square(0.2, 0.22, x, -0.3), w, { rings: S }), tr.sweep(square(0.13, 0.1, x, -0.14), c.rail ?? 0x8a86a0, { rings: S }));
    ties(tr, box(2.15, 0.13, 0.36, c.tie ?? 0xc98f55).translate(0, -0.52, 0), 1.15, parts);
    return { parts, depth: 0.55 };
  },
  /** 물길 */
  flume(tr, c) {
    const S = tr.rings_();
    const a = c.spine ?? 0x9a6238;
    const parts = [tr.sweep([[1.5, 0.85], [1.28, 0.85], [1.12, -0.12], [-1.12, -0.12], [-1.28, 0.85], [-1.5, 0.85], [-1.34, -0.34], [1.34, -0.34]], [c.rail ?? 0xd9a566, 0xb98350, 0x7a5a4a, 0xb98350, c.rail ?? 0xd9a566, a, a, a], { rings: S })];
    ties(tr, box(3.05, 0.2, 0.3, c.tie ?? 0x7a5236).translate(0, -0.52, 0), 2.6, parts);
    return { parts, depth: 0.55, water: tr.sweep([[1.17, 0.22], [-1.17, 0.22]], c.water ?? 0x59c8f2, { rings: S, open: true, jitter: 0.02 }) };
  },
  /** 얼음 봅슬레이 길 */
  ice(tr, c) {
    const S = tr.rings_();
    const i = c.rail ?? 0xd8f3ff;
    const o = c.spine ?? 0x8fd0f4;
    return { parts: [tr.sweep([[1.85, 0.8], [1.55, 0.86], [1.15, 0.12], [0.6, -0.1], [-0.6, -0.1], [-1.15, 0.12], [-1.55, 0.86], [-1.85, 0.8], [-1.2, -0.42], [1.2, -0.42]], [0xffffff, i, i, 0xf4fcff, i, i, 0xffffff, o, o, o], { rings: S, jitter: 0.05 })], depth: 0.45 };
  },
  /** 무지개 띠 */
  rainbow(tr) {
    const S = tr.rings_();
    const cols = [0xff7a86, 0xffb45c, 0xffe574, 0x86e08c, 0x74c4ff, 0xb79bff];
    const parts = cols.map((k, i) => tr.sweep(square(0.4, 0.16, 1.0 - i * 0.4, -0.16), k, { rings: S, jitter: 0.02 }));
    for (const x of [1.26, -1.26]) parts.push(tr.sweep(circle(0.09, 5, x, -0.02), 0xffffff, { rings: S }));
    return { parts, depth: 0.25 };
  },
};
function ties(tr, geo, every, parts) {
  const n = Math.floor(tr.len / every);
  for (let i = 0; i < n; i++) parts.push(tr.put(geo.clone(), (i + 0.5) * (tr.len / n)));
}

/** 땅에서 레일까지 기둥. 다른 레일·길을 뚫지 않는 자리만 고른다 */
function pillars(ride, tr, style, depth, o) {
  const parts = [];
  const { b } = ride;
  const every = o.pillarEvery ?? 9;
  const n = Math.max(1, Math.floor(tr.len / every));
  const c = o.track?.post ?? (style === 'wood' || style === 'flume' ? 0x9a6a42 : style === 'ice' ? 0xa8dcf6 : 0xf2ecff);
  for (let i = 0; i < n; i++) {
    let done = false;
    for (const ds of [0, 1.6, -1.6, 3, -3]) {
      const s = ((i + 0.5) / n) * tr.len + ds;
      tr.at(s, F);
      if (done || F.u.y < 0.55 || F.loop > 0.15 || (o.pillarOk && !o.pillarOk(F.p.x, F.p.z))) continue;
      const y1 = F.p.y - depth * F.u.y;
      const x = F.p.x - F.u.x * depth;
      const z = F.p.z - F.u.z * depth;
      const g = b.heightAt(x, z);
      if (g == null || y1 - g < 0.7 || y1 - g > 60 || tr.under(x, z, y1)) continue;
      done = true;
      const h = y1 - g + 0.4;
      const ry = Math.atan2(F.t.x, F.t.z);
      if (style === 'wood' || style === 'flume') {
        const w = 0.85 + h * 0.07;
        for (const k of [-1, 1]) parts.push(place(rod([k * w, -0.4, 0], [k * 0.78, h - 0.4, 0], [0.17, 0.13], c, 5, { seed: i }), { x, y: g, z, ry }));
        const m = Math.floor(h / 3.2);
        for (let j = 0; j <= m; j++) {
          const ya = (j / (m + 1)) * h;
          const yb = ((j + 1) / (m + 1)) * h - 0.4;
          const wa = lerp(w, 0.78, ya / h);
          const wb = lerp(w, 0.78, yb / h);
          parts.push(place(merge([rod([-wa, ya, 0], [wb, yb, 0], 0.08, 0xc08a56, 4), rod([-wb, yb, 0], [wb, yb, 0], 0.09, 0xc08a56, 4)]), { x, y: g, z, ry }));
        }
      } else {
        const r = clamp(0.2 + h * 0.012, 0.2, 0.5);
        parts.push(place(merge([cyl(r, r * 1.35, h, 7, c, { top: 0xffffff, topMix: 0.25 }), cyl(r * 2, r * 2.5, 0.55, 7, 0xb9b2d2), cyl(r * 1.5, r * 1.1, 0.35, 7, o.track?.spine ?? 0xff6fa0).translate(0, h - 0.4, 0)]), { x, y: g - 0.35, z, ry }));
      }
      ride.level.physics.addWall(new THREE.CylinderGeometry(0.4, 0.5, Math.min(h, 4), 6).translate(x, g + Math.min(h, 4) / 2 - 0.3, z));
    }
  }
  // 고리를 받치는 문 모양 기둥
  for (const r of tr.rings) {
    const mid = r.p.clone().addScaledVector(r.side, r.shift / 2);
    const top = r.r * 2 - r.r * 0.05 + 0.75;
    const half = r.shift / 2 + 2.3;
    const legs = [];
    for (const k of [-1, 1]) {
      const p = mid.clone().addScaledVector(r.side, k * half);
      const g = b.heightAt(p.x, p.z);
      if (g == null) continue;
      const foot = p.clone().addScaledVector(r.side, k * 1.4).setY(g - 0.3);
      legs.push(rod(foot, p.clone().setY(r.p.y + top), [0.4, 0.28], c, 7));
      ride.level.physics.addWall(new THREE.CylinderGeometry(0.4, 0.5, 4, 6).translate(foot.x, foot.y + 2, foot.z));
    }
    if (legs.length < 2) continue;
    legs.push(rod(mid.clone().addScaledVector(r.side, -half).setY(r.p.y + top), mid.clone().addScaledVector(r.side, half).setY(r.p.y + top), 0.3, o.track?.spine ?? 0xff6fa0, 7));
    legs.push(place(starGeo(1.1, 0.35, 0xffe04a), { x: mid.x, y: r.p.y + top + 1.1, z: mid.z, ry: Math.atan2(r.d.x, r.d.z) }));
    parts.push(...legs);
  }
  return parts;
}

/** 승강장 + 오르막 + 별 문. 반환: 타는 곳(월드) */
function station(ride, tr, s0, len, sgn, o) {
  const parts = [];
  const bulbs = [];
  const st = o.stationColors ?? {};
  const deck = st.deck ?? 0xffe9c8;
  const trim = st.trim ?? 0xff7fae;
  tr.at(s0, F);
  const t = F.t.clone().setY(0).normalize();
  const x = V().crossVectors(UP, t).normalize().multiplyScalar(sgn);
  const base = F.p.clone();
  const top = base.y + 0.08;
  const ry = Math.atan2(t.x, t.z);
  const inner = o.inner ?? 1.3;
  const W = 3.6;
  const L = len + 5;
  const mid = base.clone().addScaledVector(t, -len / 2).addScaledVector(x, inner + W / 2);
  const lows = [-1, 0, 1].map((k) => ride.gy(mid.x + t.x * k * L * 0.4, mid.z + t.z * k * L * 0.4)).filter((v) => v != null);
  const g = lows.length ? Math.min(...lows) : top - 0.6;
  const h = clamp(top - g + 0.3, 0.4, 30);
  const slab = place(bevelBox(W, 0.4, L, 0.08, deck), { x: mid.x, y: top - 0.4, z: mid.z, ry });
  parts.push(slab, place(box(W + 0.12, 0.16, L + 0.12, trim), { x: mid.x, y: top - 0.32, z: mid.z, ry }));
  if (h > 0.5) parts.push(place(box(W - 0.4, h - 0.3, L - 0.4, st.side ?? 0xc7a6e0, { top: 0xffffff, topMix: 0.2 }), { x: mid.x, y: top - h, z: mid.z, ry }));
  const solid = [place(box(W, h, L, deck), { x: mid.x, y: top - h, z: mid.z, ry })];
  // 뒤쪽 오르막
  const rear = mid.clone().addScaledVector(t, -L / 2);
  const gr = ride.gy(rear.x - t.x * 3, rear.z - t.z * 3);
  let from = mid.clone().addScaledVector(x, W / 2 + 2);
  if (o.ramp !== false && gr != null && top - gr > 0.35) {
    const dh = top - gr + 0.25;
    const run = dh / 0.5;
    const len2 = Math.hypot(run, dh);
    const ramp = place(box(W - 0.5, 0.3, len2, st.ramp ?? 0xffd9a0).translate(0, -0.3, -len2 / 2), { x: rear.x, y: top, z: rear.z, ry, rx: -Math.atan2(dh, run) });
    parts.push(ramp);
    solid.push(ramp.clone());
    from = rear.clone().addScaledVector(t, -run - 1.5).setY(gr);
  }
  for (const s of solid) ride.level.physics.addStatic(s);
  // 별 문: 선로 위 아치
  const ax = base.clone().addScaledVector(t, 3.2);
  const arch = [];
  for (const k of [-1, 1]) arch.push(place(cyl(0.22, 0.28, 4.3, 7, trim), { x: k * 2.15 }), place(ball(0.36, 0.36, 0.36, 0xffd45c), { x: k * 2.15, y: 4.5 }));
  arch.push(place(new Track([[-2.15, 4.2, 0], [-1.2, 5.1, 0], [0, 5.4, 0], [1.2, 5.1, 0], [2.15, 4.2, 0]]).sweep(square(0.3, 0.85), [0xffffff, trim, 0xffffff, trim], {})));
  arch.push(starGeo(0.85, 0.5, 0xffe04a).translate(0, 5.6, 0));
  const gBase = ride.gy(ax.x, ax.z);
  const drop = gBase == null ? 0.3 : Math.max(0, base.y - gBase) + 0.3;
  if (drop > 0.5) for (const k of [-1, 1]) arch.push(place(cyl(0.28, 0.32, drop, 7, trim), { x: k * 2.15, y: -drop }));
  parts.push(...arch.map((q) => place(q, { x: ax.x, y: base.y, z: ax.z, ry })));
  for (let i = 0; i < 9; i++) {
    const a = lerp(-1, 1, i / 8);
    const p = V(a * 2, 4.55 + (1 - a * a) * 1.05, 0.24).applyAxisAngle(UP, ry).add(V(ax.x, base.y, ax.z));
    bulbs.push(bulb(p.x, p.y, p.z, PASTEL[i % 6], 0.12));
  }
  // 승강장 뒤편 깃발 기둥과 삼각 깃발
  const P = [];
  const poles = Math.max(2, Math.round(L / 5));
  for (let i = 0; i <= poles; i++) {
    const p = mid.clone().addScaledVector(t, (i / poles - 0.5) * (L - 0.6)).addScaledVector(x, W / 2 - 0.2);
    parts.push(place(cyl(0.07, 0.09, 2.7, 5, 0xffffff), { x: p.x, y: top, z: p.z }));
    bulbs.push(bulb(p.x, top + 2.8, p.z, 0xffe9a0, 0.17));
    P.push([p.x, top + 2.55, p.z]);
  }
  for (let i = 0; i < P.length - 1; i++) parts.push(...bunting(P[i], P[i + 1], 6, PASTEL, 0.42));
  const pad = base.clone().addScaledVector(x, inner + 1.45).setY(top);
  const exit = mid.clone().addScaledVector(t, -L * 0.25).setY(top);
  return { parts, bulbs, pad, exit, from, t, x };
}

// ───────────────── 롤러코스터 ─────────────────
export class Coaster extends TrackRide {
  /**
   * o:{path(월드 또는 x,z,ry 기준 [x,y,z,{bank,loop,shift}]), closed(기본 true), car, cars, track:{style,rail,spine,tie,post}, side,
   *   gravity, vMin, vMax, lift(오르막 속도), coins, laps}
   * 첫 점→둘째 점은 곧고 평평하게(승강장이 놓인다)
   */
  constructor(b, o) {
    super(b, o, { label: '롤러코스터', car: 'classic', cars: 4, closed: true, gravity: 15, vMin: 7, vMax: 25, lift: 7, landmark: true, bonus: 15, laps: 1, coins: 0, autoBank: 0.7, tip: '꽉 잡아! 점프하면 중간에 내릴 수 있어.' });
    o = this.o;
    const tr = (this.track = new Track(o.path, { closed: o.closed, origin: this.origin, autoBank: o.autoBank, rise: 1.1, heightAt: (x, z) => b.heightAt(x, z) }));
    this.makeCars(o.cars);
    this.s0 = this.trainLen + 2.2;
    this.s = this.s0;
    const style = o.track?.style ?? { mine: 'wood', log: 'flume', sled: 'ice' }[o.car] ?? 'steel';
    const T = TRACKS[style](tr, o.track ?? {});
    const inner = { steel: 1.3, wood: 1.35, flume: 1.75, ice: 2.05, rainbow: 1.6 }[style];
    const parts = [...T.parts, ...pillars(this, tr, style, T.depth, o)];
    let padP;
    let exit = null;
    let from = null;
    if (o.station !== false) {
      const st = station(this, tr, this.s0, this.trainLen, this.side, { ...o, inner });
      parts.push(...st.parts);
      this.body(st.bulbs, { mat: bulbMat(), cast: false });
      padP = st.pad;
      exit = st.exit;
      from = st.from;
    } else {
      tr.at(this.s0, F);
      padP = F.p.clone().addScaledVector(F.x, this.side * 2.4);
      padP.y = b.heightAt(padP.x, padP.z) ?? padP.y;
    }
    this.body(parts);
    if (T.water) this.body(T.water, { mat: flowMat(), cast: false });
    this.splash = style === 'flume';
    this.pos = padP.clone();
    this.pad(padP, { exit, from });
    this.total = o.closed ? tr.len * o.laps : tr.len - this.s0 - 1.6;
    profile(this, { ...o, climb: o.lift });
    this.reach(this.radius());
    this.coins(o.coins);
    this.setCars(this.s);
    this.done = 0;
    this.go = false;
    this.clackT = 0;
  }
  /** 레일을 따라 코인. from,to: 0..1 */
  coins(n, from = 0.08, to = 0.95) {
    const [x, y] = this.carDef.seat;
    for (let i = 0; i < n; i++) {
      this.track.at(this.s0 + this.total * lerp(from, to, n === 1 ? 0.5 : i / (n - 1)), F);
      const p = F.p.addScaledVector(F.u, y + 0.75).addScaledVector(F.x, x);
      this.b.coin(p.x, p.y, p.z);
    }
    return this;
  }
  onRide(game) {
    this.go = true;
    this.done = 0;
    game.audio.sfx(this.o.car === 'train' ? 'whistle' : 'bell');
  }
  onLeave() {
    this.view.pitch = 0.36;
  }
  ready(pad, dt) {
    if (!this.go) return true;
    // 혼자 달리는 중이면 정류장으로 불러온다
    this.call = (this.call ?? 0) + dt;
    if (this.call > 0.7) this._home(true);
    return false;
  }
  _home(poof) {
    if (poof) this.poof(this.lead.position);
    this.go = false;
    this.done = 0;
    this.call = 0;
    this.s = this.s0;
    this.setCars(this.s);
    if (poof) this.poof(this.lead.position);
  }
  move(dt, game) {
    if (!this.go) return;
    if (this.phase === 'leave') return;
    const sp = speedAt(this, this.done);
    this.sp = sp;
    this.done += sp * dt;
    this.s = this.s0 + this.done;
    if (this.done >= this.total) {
      this.done = this.total;
      this.s = this.s0 + this.total;
      this.setCars(this.s);
      if (this.m) {
        let at = null;
        if (!this.o.closed) {
          this.track.at(this.track.len, F);
          const e = this.o.end;
          at = e ? V(...e) : F.p.clone().addScaledVector(F.x, this.side * 3).addScaledVector(F.t, 1.5);
        }
        this.finish(game, at);
      }
      this.endT = 1.4;
      this.go = false;
      return;
    }
    this.setCars(this.s);
    this.nudge(game, sp);
    this._sounds(dt, game, sp);
  }
  step(dt, game) {
    if (this.endT > 0 && !this.m && (this.endT -= dt) <= 0) this._home(!this.o.closed);
    super.step(dt, game);
  }
  _sounds(dt, game, sp) {
    if (!this.m) return;
    const i = Math.min(this.climb.length - 1, Math.round(this.done / this.vds));
    this.clackT -= sp * dt;
    if (this.clackT <= 0) {
      this.clackT = this.climb[i] ? 0.85 : 3.4;
      game.audio.sfx('clack', { v: this.climb[i] ? 1 : 0.4 });
    }
    this.track.at(this.s, F);
    const drop = F.t.y < -0.3;
    if ((drop && !this.wasDrop) || (F.loop > 0.5 && !this.wasLoop)) {
      game.audio.sfx('whoosh');
      game.player.model.emote?.('wheee');
    }
    if (this.splash && this.wasDrop && F.t.y > -0.12 && sp > 11) {
      game.audio.sfx('splash_big');
      game.particles.burst({ pos: F.p, colors: [0xffffff, 0x8fe3ff, 0x59c8f2], count: 60, speed: 11, up: 0.75, radius: 1.4, size: 0.24, life: 1 });
      this.wasDrop = false;
      return;
    }
    this.wasDrop = drop || (this.wasDrop && F.t.y < -0.12);
    this.wasLoop = F.loop > 0.5;
  }
  look(dt, t, game) {
    if (!this.m) return;
    const tr = this.track;
    tr.at(this.s + 2, F);
    this.view.yaw = tr.heading(this.s + 5);
    this.view.rate = 3;
    const slope = F.loop > 0.1 ? 0 : Math.asin(clamp(F.t.y, -1, 1));
    this.view.pitch = clamp(0.34 - slope * 0.5, 0, 0.8);
    this.view.dist = F.loop > 0.02 ? 16 : 12;
    if (this.phase === 'ride' && this.sp > 14 && Math.random() < dt * 14) game.particles.burst({ pos: this.lead.position, colors: this.splash ? [0xffffff, 0x9fe6ff] : [0xffe066, 0xff9fd0, 0x9fe8ff], count: 1, radius: 1, speed: 2, size: 0.12, gravity: -3, glow: 1.5, life: 0.7 });
  }
}

// ───────────────── 이동용 레일 ─────────────────
const RAIL_STYLE = { zip: 'rope', gondola: 'rope', train: 'rail', mine: 'rail', whale: 'none', carpet: 'none', cloud: 'none', duck: 'none' };
export class Rail extends TrackRide {
  /**
   * o:{path:[..., [x,y,z,{stop:'이름', pad:[x,y,z], side}]], mode:'pingpong'|'oneway'|'loop', car, cars, line:'rope'|'rail'|'none', ground:true(땅을 따라감),
   *   speed, dwell(정류장 쉬는 시간), run:true(손님이 없어도 돈다), coins}
   */
  constructor(b, o) {
    super(b, o, { label: '꼬마 열차', car: 'zip', cars: 3, speed: 12, dwell: 1.8, coins: 0, bonus: 6, autoBank: 0.15, tip: null });
    o = this.o;
    const closed = o.mode === 'loop' || !!o.closed;
    this.mode = o.mode ?? 'pingpong';
    this.line = o.line ?? RAIL_STYLE[o.car] ?? 'none';
    let path = o.path;
    if (this.line === 'rope' && path.length === 2) {
      const up = (it) => [it[0], it[1] ?? (b.heightAt(it[0], it[2]) ?? 0) + this._hang() + 0.2, it[2], it[3]];
      path = [up(path[0]), up(path[1])];
      const [p, q] = path;
      const d = Math.hypot(p[0] - q[0], p[2] - q[2]);
      path = [p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - d * 0.035, (p[2] + q[2]) / 2], q];
    }
    const ground = o.ground ?? this.line === 'rail';
    const tr = (this.track = new Track(path, { closed, origin: this.origin, autoBank: this.line === 'rail' ? 0 : 0.15, ground: ground ? (x, z) => b.heightAt(x, z) : null, lift: 0.42, rise: (this.line === 'rope' ? this._hang() + 0.2 : 0.35), heightAt: (x, z) => b.heightAt(x, z) }));
    this.makeCars(o.cars);
    const pad0 = this.trainLen + 1.4;
    let stops = tr.stops;
    if (!closed && !stops.some((s) => s.s < 1)) stops = [{ name: '출발', s: 0 }, ...stops];
    if (!closed && !stops.some((s) => s.s > tr.len - 1)) stops = [...stops, { name: '도착', s: tr.len }];
    if (closed && !stops.length) stops = [{ name: '정류장', s: 0 }];
    this.stops = stops.map((s) => ({ ...s, s: closed ? s.s : clamp(s.s, pad0, tr.len - 1.4) }));
    this._line(tr);
    // 정류장 타는 곳
    const hang = this.carDef.hang ?? 0;
    for (const st of this.stops) {
      tr.at(st.s, F);
      const sgn = st.side === 'left' ? 1 : st.side === 'right' ? -1 : this.side;
      const off = st.pad ? 0 : hang ? (o.car === 'zip' ? 0 : 2.5) : 2.9;
      const flat = F.x.clone().setY(0).normalize();
      const p = st.pad ? V(...st.pad) : F.p.clone().addScaledVector(flat, sgn * off);
      if (!st.pad) {
        const want = F.p.y - (hang ? hang + 0.15 : 0.2);
        const g = b.heightAt(p.x, p.z);
        p.y = g != null && Math.abs(g - want) < 3 ? g : want;
        if (p.y !== g && o.deck !== false) this._deck(p, g, sgn * (off ? 1 : 0), flat);
      }
      const away = st.pad || !off ? flat.clone().multiplyScalar(sgn * 2.9) : flat.clone().multiplyScalar(sgn * 2.4);
      this.pad(p, { exit: p.clone().add(away) });
    }
    this.pos = this.pads[0].p.clone();
    this.reach(this.radius());
    this.i = 0;
    this.dir = 1;
    this.s = this.stops[0].s;
    this.flip = 0;
    this.roll = 0;
    this.rollV = 0;
    this.wait = 1;
    this.setCars(this.s);
    if (o.coins) this.coins(o.coins);
    this.duration = tr.len / o.speed + (this.stops.length - 1) * o.dwell + 2;
  }
  _hang() {
    return CARS[this.o.car]?.(this.o.colors ?? {})?.hang ?? 0;
  }
  /** 공중·물 위 정류장에는 원두막 같은 발판을 세운다 */
  _deck(p, g, side, flat) {
    const c = p.clone().addScaledVector(flat, side * 1.2);
    const foot = g ?? p.y - 9;
    const h = p.y - foot;
    const at = { x: c.x, y: p.y, z: c.z };
    const parts = [place(cyl(3.1, 2.8, 0.45, 12, 0xffe9c8).translate(0, -0.45, 0), at), place(cyl(3.2, 3.2, 0.16, 12, 0xff7fae).translate(0, -0.4, 0), at)];
    for (let i = 0; i < 4; i++) {
      const a = (i + 0.5) * (Math.PI / 2);
      const [x, z] = [Math.sin(a) * 2.2, Math.cos(a) * 2.2];
      parts.push(place(rod([x * 1.25, -h - 0.4, z * 1.25], [x, -0.3, z], [0.3, 0.22], 0xb98350, 6), at));
    }
    this.body(parts);
    this.level.physics.addStatic(place(new THREE.CylinderGeometry(3.1, 2.8, 0.45, 12).translate(0, -0.225, 0), at));
  }
  get stopName() {
    return this.stops[this.i].name;
  }
  _line(tr) {
    const { o, b } = this;
    const parts = [];
    if (this.line === 'rail') {
      const S = tr.rings_();
      for (const x of [0.62, -0.62]) parts.push(tr.sweep(square(0.13, 0.14, x, -0.07), o.track?.rail ?? 0xa8a2c0, { rings: S }));
      ties(tr, bevelBox(1.75, 0.16, 0.42, 0.04, o.track?.tie ?? 0xb07a4a).translate(0, -0.3, 0), 1.25, parts);
      for (const st of this.stops) {
        tr.at(st.s, F);
        const p = F.p.clone().addScaledVector(F.x, -this.side * 1.9);
        const g = b.heightAt(p.x, p.z) ?? p.y;
        parts.push(...signPost(p.x, g, p.z, Math.atan2(F.x.x * this.side, F.x.z * this.side), o.track?.sign ?? 0xff7fae));
      }
    }
    if (this.line === 'rope') {
      parts.push(tr.sweep(circle(0.055, 4), o.track?.rope ?? 0x6a6480));
      const hang = this.carDef.hang ?? 2.2;
      const c = o.track?.post ?? 0xffffff;
      const marks = [0.4, ...tr.at0.slice(1, -1).filter((s) => s > 3 && s < tr.len - 3), tr.len - 0.4];
      if (o.path.length === 2) marks.splice(1, marks.length - 2);
      for (const s of marks) {
        tr.at(s, F);
        const x = F.x.clone().setY(0).normalize();
        const w = o.car === 'zip' ? 1.5 : 2.0;
        const ends = [];
        for (const k of [-1, 1]) {
          const topP = F.p.clone().addScaledVector(x, k * w).setY(F.p.y + 0.35);
          const foot = F.p.clone().addScaledVector(x, k * (w + 0.7));
          const g = b.heightAt(foot.x, foot.z);
          foot.y = g != null && g < F.p.y && F.p.y - g < 60 ? g - 0.3 : F.p.y - hang - 0.6;
          parts.push(rod(foot, topP, [0.22, 0.14], c, 6), ico(0.24, 1, o.track?.sign ?? 0xffd45c).translate(topP.x, topP.y + 0.1, topP.z));
          this.level.physics.addWall(new THREE.CylinderGeometry(0.28, 0.35, 3, 6).translate(foot.x, foot.y + 1.5, foot.z));
          ends.push(topP);
        }
        parts.push(rod(ends[0], ends[1], 0.13, o.track?.sign ?? 0xff7fae, 6), rod(F.p.clone().setY(F.p.y + 0.4), F.p, 0.08, 0x6a6480, 5));
      }
    }
    if (parts.length) this.body(parts);
  }
  coins(n, from = 0.1, to = 0.92) {
    const y = this.carDef.seat[1] + 0.75;
    for (let i = 0; i < n; i++) {
      this.track.at(this.track.len * lerp(from, to, n === 1 ? 0.5 : i / (n - 1)), F);
      this.b.coin(F.p.x, F.p.y + y, F.p.z);
    }
    return this;
  }
  /** 매달리거나 나는 탈것은 위아래를 유지하고 살짝 흔들린다 */
  setCars(s) {
    const c = this.carDef;
    if (!c.upright) return super.setCars(s);
    this.track.at(s, F);
    const h = Math.atan2(F.t.x, F.t.z) + this.flip;
    const pitch = -Math.asin(clamp(F.t.y, -1, 1)) * (this.flip > 1.5 ? -1 : 1) * (c.hang ? 0 : 0.6);
    this.lead.position.copy(F.p);
    this.lead.quaternion.setFromEuler(_e.set(pitch + (this.swing ?? 0), h, this.roll, 'YXZ'));
    if (!c.hang) this.lead.position.y += Math.sin(this.level.time * 1.6) * 0.14;
  }
  padOn(q) {
    return this.mode !== 'oneway' || q.i === 0;
  }
  ready(pad, dt) {
    if (this.mode === 'oneway' && pad.i !== 0) return false;
    if (this.atStop === pad.i) {
      this.call = 0;
      return true;
    }
    this.call = (this.call ?? 0) + dt;
    if (this.call > 0.6) this._warp(pad.i);
    return false;
  }
  _warp(i) {
    this.poof(this.lead.position);
    this.i = i;
    this.atStop = i;
    this.s = this.stops[i].s;
    this.wait = 1.2;
    this.flip = 0;
    this.call = 0;
    this.setCars(this.s);
    this.poof(this.lead.position);
  }
  onRide(game) {
    const last = this.stops.length - 1;
    this.start = this.i;
    this.hops = 0;
    if (this.mode !== 'loop') this.dir = this.i === last ? -1 : 1;
    this.wait = 0.25;
    game.audio.sfx({ zip: 'whoosh', gondola: 'bell', train: 'whistle' }[this.o.car] ?? 'ride_start');
  }
  /** 다음 정류장까지 남은 거리 */
  _next() {
    const n = this.stops.length;
    const L = this.track.len;
    if (this.mode === 'loop') {
      const j = (this.i + 1) % n;
      let d = this.stops[j].s - this.stops[this.i].s;
      if (d <= 0.01) d += L;
      return { j, d };
    }
    const j = clamp(this.i + this.dir, 0, n - 1);
    return { j, d: Math.abs(this.stops[j].s - this.stops[this.i].s) };
  }
  move(dt, game) {
    const c = this.carDef;
    this.vNow ??= 0;
    const active = this.phase === 'ride' || (!this.m && (this.o.run || !this.parkedOk()));
    if (this.atStop == null && this.gone == null) this.atStop = this.i;
    const wantFlip = c.upright && this.dir < 0 && this.line !== 'rail' ? Math.PI : 0;
    if (this.o.run && !this.m && this.wait <= 0 && this.atStop != null && this.mode !== 'loop') {
      const last = this.stops.length - 1;
      if (this.i >= last) this.dir = -1;
      if (this.i <= 0) this.dir = 1;
    }
    this.flip += clamp(wantFlip - this.flip, -dt * 4, dt * 4);
    if (active) {
      if (this.wait > 0) {
        this.wait -= dt;
        this.vNow = 0;
        if (this.wait <= 0) this._depart(game);
      } else if (this.atStop != null) this._depart(game);
      else this._travel(dt, game);
    } else this.vNow = 0;
    // 흔들림: 출발·정지·굽이에 반응하는 용수철
    const k = c.sway ?? 0;
    if (k) {
      const acc = (this.vNow - (this.vOld ?? 0)) / dt;
      this.vOld = this.vNow;
      this.swingV = (this.swingV ?? 0) + (-(this.swing ?? 0) * 22 - (this.swingV ?? 0) * 1.6 + clamp(acc, -8, 8) * 0.22 * k) * dt;
      this.swing = clamp((this.swing ?? 0) + this.swingV * dt, -0.5, 0.5);
      this.track.at(this.s, F);
      const turn = clamp(wrap(this.track.heading(this.s + 2) - this.track.heading(this.s - 2)) * this.vNow * 0.09 * this.dir, -0.5, 0.5);
      const lean = c.hang ? turn : -turn;
      this.roll += (lean * k + Math.sin(this.level.time * 1.1) * 0.04 * k - this.roll) * damp(3, dt);
    }
    this.setCars(this.s);
    if (this.phase !== 'ride') this.nudge(game, this.vNow);
  }
  parkedOk() {
    return this.atStop != null;
  }
  _depart(game) {
    const { j, d } = this._next();
    if (d < 0.01) return;
    this.leg = { j, d, done: 0 };
    this.atStop = null;
    this.gone = true;
    this.wait = 0;
    if (this.m && this.stops.length > 2) game.toast(`다음 정류장: ${this.stops[j].name}`);
  }
  _travel(dt, game) {
    const g = this.leg;
    const a = 7;
    const v = Math.min(this.o.speed, Math.sqrt(1 + 2 * a * g.done), Math.sqrt(0.5 + 2 * a * Math.max(0, g.d - g.done)));
    this.vNow = v;
    g.done = Math.min(g.d, g.done + v * dt);
    this.s = this.stops[this.i].s + g.done * (this.mode === 'loop' ? 1 : this.dir);
    if (this.m && (this.clackT = (this.clackT ?? 0) - v * dt) <= 0) {
      this.clackT = this.line === 'none' ? 14 : 2.6;
      game.audio.sfx(this.line === 'none' ? 'whoosh' : 'clack', { v: 0.4 });
    }
    if (g.done < g.d) return;
    this.i = g.j;
    this.s = this.stops[this.i].s;
    this.atStop = this.i;
    this.gone = null;
    this.wait = this.o.dwell;
    this.hops = (this.hops ?? 0) + 1;
    if (!this.m) return;
    game.audio.sfx('bell');
    const n = this.stops.length;
    const end = this.mode === 'loop' ? this.hops >= n * (this.o.laps ?? 1) : this.i === 0 || this.i === n - 1;
    if (end) this.finish(game, this.pads[this.i].exit);
    else game.toast(`${this.stops[this.i].name}! 내리려면 점프!`);
  }
  onLeave() {
    if (this.mode === 'oneway') this.backT = 1.5;
  }
  step(dt, game) {
    this.game = game;
    if (this.backT > 0 && !this.m && (this.backT -= dt) <= 0) this._warp(0);
    super.step(dt, game);
  }
  exitSpot(at) {
    return super.exitSpot(at ?? this.pads[this.i].exit);
  }
  look(dt, t) {
    for (const l of this.limbs) l.m.rotation[l.axis] = (l.base ?? 0) + Math.sin(t * 2.2 - (l.axis === 'x' ? 1 : 0)) * l.amp;
    if (!this.m) return;
    const sign = this.mode === 'loop' ? 1 : this.dir;
    this.view.yaw = this.track.heading(this.s + 4 * sign) + (sign < 0 ? Math.PI : 0);
    this.view.rate = 2.2;
    this.view.pitch = this.o.cam?.pitch ?? 0.4;
    this.view.dist = this.o.cam?.dist ?? (this.line === 'none' ? 15 : 12.5);
  }
}
/** 정류장 팻말 */
function signPost(x, y, z, ry, color) {
  return [
    place(merge([cyl(0.09, 0.12, 2.5, 6, 0xffffff), place(cyl(0.62, 0.62, 0.16, 12, color).rotateX(Math.PI / 2), { y: 2.75, z: 0.08 }), place(cyl(0.48, 0.48, 0.2, 12, 0xfff6e0).rotateX(Math.PI / 2), { y: 2.75, z: 0.1 }), place(starGeo(0.26, 0.24, 0xffc83d), { y: 2.75, z: 0.02 }), ico(0.16, 1, 0xffd45c).translate(0, 3.45, 0)]), { x, y, z, ry }),
  ];
}

// ───────────────── 미끄럼틀 ─────────────────
export class Slide extends TrackRide {
  /**
   * o:{path(높은 곳→낮은 곳, 물길 바닥 높이), style:'water'|'plain'|'rainbow'|'ice', color, trim, lift:[x,z]|[x,y,z] (아래에서 방울을 타고 올라가 바로 미끄러진다),
   *   coins, vMin, vMax, end:[x,y,z], pillars}
   */
  constructor(b, o) {
    super(b, o, { label: '미끄럼틀', style: 'water', color: 0xff8fb4, trim: 0xffe27a, vMin: 7, vMax: 17, gravity: 13, coins: 12, bonus: 8, autoBank: 0.85, landmark: true, tip: '왼쪽 오른쪽으로 기울이면 코인을 주울 수 있어!' });
    o = this.o;
    const tr = (this.track = new Track(o.path, { origin: this.origin, autoBank: o.autoBank, rise: 0.4, heightAt: (x, z) => b.heightAt(x, z) }));
    const W = (this.w = 1.75);
    const inner = [];
    const N = 8;
    for (let i = 0; i <= N; i++) {
      const a = lerp(-1.32, 1.32, i / N);
      inner.push([Math.sin(a) * W, W - Math.cos(a) * W]);
    }
    // 바깥은 오른쪽→왼쪽, 안쪽은 왼쪽→오른쪽: 닫힌 반시계 단면
    const lip = 0.16;
    const outer = inner.map(([x, y]) => [x * 1.1, y - lip + (y > 1 ? lip : 0)]);
    const shell = [...outer, ...inner.slice().reverse()];
    const rainbow = [0xff7a86, 0xffb45c, 0xffe574, 0x86e08c, 0x74c4ff, 0xb79bff, 0xff9fd0, 0xffb45c];
    const light = new THREE.Color(o.color).lerp(new THREE.Color(0xffffff), 0.45).getHex();
    const cols = [];
    for (let i = 0; i < N; i++) cols.push(o.color);
    cols.push(o.trim);
    for (let i = 0; i < N; i++) cols.push(o.style === 'rainbow' ? rainbow[i] : o.style === 'ice' ? (i % 2 ? 0xe4f7ff : 0xd0eeff) : light);
    cols.push(o.trim);
    const S = tr.rings_();
    const parts = [tr.sweep(shell, cols, { rings: S })];
    for (const k of [0, N]) parts.push(tr.sweep(circle(0.13, 5, inner[k][0] * 1.05, inner[k][1] + 0.05), o.trim, { rings: S }));
    // 띠 장식
    ties(tr, cutTop(torus(W * 1.13, 0.1, 4, 14, o.trim).translate(0, W, 0), 0.95), 7, parts);
    if (o.pillars !== false) parts.push(...pillars(this, tr, 'steel', 0.3, { ...o, track: { post: o.post ?? 0xffffff, spine: o.trim } }));
    // 출발 문
    tr.at(0.4, F);
    const ry0 = Math.atan2(F.t.x, F.t.z);
    const gate = [];
    for (const k of [-1, 1]) gate.push(place(cyl(0.2, 0.24, 3.9, 7, o.color), { x: k * 2.15 }), ball(0.32, 0.32, 0.32, o.trim).translate(k * 2.15, 4.05, 0));
    gate.push(place(new Track([[-2.15, 3.7, 0], [0, 4.7, 0], [2.15, 3.7, 0]]).sweep(square(0.3, 0.7), [0xffffff, o.color, 0xffffff, o.color])));
    gate.push(starGeo(0.6, 0.45, 0xffe04a).translate(0, 4.75, 0));
    const p0 = F.p.clone();
    parts.push(...gate.map((g) => place(g, { x: p0.x, y: p0.y, z: p0.z, ry: ry0 })));
    // 출발 발판
    const g0 = b.heightAt(p0.x - F.t.x * 2, p0.z - F.t.z * 2);
    this.deckY = p0.y + 0.05;
    const deckAt = p0.clone().addScaledVector(F.t.clone().setY(0).normalize(), -1.7);
    if (o.deck !== false) {
      const deck = place(cyl(2.3, 2.1, 0.4, 12, 0xffe9c8).translate(0, -0.4, 0), { x: deckAt.x, y: this.deckY, z: deckAt.z });
      parts.push(deck, place(cyl(2.4, 2.4, 0.14, 12, o.trim).translate(0, -0.34, 0), { x: deckAt.x, y: this.deckY, z: deckAt.z }));
      this.level.physics.addStatic(place(new THREE.CylinderGeometry(2.3, 2.1, 0.4, 12).translate(0, -0.2, 0), { x: deckAt.x, y: this.deckY, z: deckAt.z }));
      const gd = b.heightAt(deckAt.x, deckAt.z);
      const rise = gd == null ? 9 : this.deckY - gd;
      if (rise < 1.4) {
        // 땅에 가까우면 둘레를 완만하게 깎아 걸어 올라올 수 있게
        const h = rise + 0.35;
        parts.push(place(cyl(2.35, 2.35 + h * 1.9, h, 14, 0xffd9a0).translate(0, -h - 0.02, 0), { x: deckAt.x, y: this.deckY, z: deckAt.z }));
        this.level.physics.addStatic(place(new THREE.CylinderGeometry(2.35, 2.35 + h * 1.9, h, 14).translate(0, -h / 2 - 0.01, 0), { x: deckAt.x, y: this.deckY, z: deckAt.z }));
      }
      if (g0 != null && this.deckY - g0 > 1.2) parts.push(place(cyl(0.6, 0.85, this.deckY - g0, 9, 0xffffff, { top: o.color, topMix: 0.4 }), { x: deckAt.x, y: g0 - 0.2, z: deckAt.z }));
    }
    this.body(parts);
    if (o.style === 'water' || o.style === 'flume') {
      const wy = 0.14;
      const wx = Math.sqrt(W * W - (W - wy) ** 2);
      this.body(tr.sweep([[wx, wy + 0.03], [wx * 0.4, wy - 0.04], [-wx * 0.4, wy - 0.04], [-wx, wy + 0.03]], 0x59c8f2, { rings: S, open: true, jitter: 0.02 }), { mat: flowMat(), cast: false });
    }
    // 타는 곳: 위 발판, 그리고 lift 가 있으면 아래에도
    const padTop = deckAt.clone().setY(this.deckY);
    this.top = padTop;
    if (o.lift) {
      const l = o.lift;
      const y = l.length === 3 ? l[1] : (b.heightAt(l[0], l[1]) ?? 0);
      this.liftPad = this.pad(V(l[0], y, l[l.length - 1]));
      this.pos = this.liftPad.p.clone();
    } else this.pos = padTop.clone();
    if (o.deck !== false || !o.lift) this.pad(padTop);
    this.total = tr.len;
    profile(this, { ...o, climb: 5, v0: 4, vEnd: 6 });
    this.reach(this.radius());
    this._coins(o.coins);
    this.s = 0;
    this.a = 0;
    this.av = 0;
  }
  get s0() {
    return 0;
  }
  _coins(n) {
    const R = LP.rng(this.o.seed ?? 12);
    let a = 0;
    for (let i = 0; i < n; i++) {
      if (i % 3 === 0) a = R.range(-0.85, 0.85);
      this.track.at(this.track.len * lerp(0.08, 0.93, n === 1 ? 0.5 : i / (n - 1)), F);
      const p = this._point(a, 0.85, V());
      this.b.coin(p.x, p.y, p.z);
    }
  }
  /** 현재 F 단면에서 각도 a, 바닥에서 h 떨어진 점 */
  _point(a, h, out) {
    const r = this.w - h;
    return out.copy(F.p).addScaledVector(F.u, this.w - Math.cos(a) * r).addScaledVector(F.x, Math.sin(a) * r);
  }
  onBoard() {
    this.s = 0;
    this.d = 0;
    this.a = 0;
    this.av = 0;
    this.rise = this.padAt === this.liftPad && this.liftPad ? 0 : null;
    this.blend = 1;
    if (this.rise != null) this.riseDur = clamp(Math.abs(this.top.y - this.liftPad.p.y) / 9, 1.4, 4);
  }
  onRide(game) {
    if (this.rise != null) {
      game.audio.sfx('bubble');
      game.player.model.setBubble?.(true);
    } else game.audio.sfx('whoosh');
  }
  onLeave() {
    this.game.player.model.setBubble?.(false);
  }
  move(dt, game) {
    if (this.phase !== 'ride') return;
    if (this.rise != null) {
      this.rise += dt / this.riseDur;
      if (this.rise < 1) return;
      this.rise = null;
      game.player.model.setBubble?.(false);
      game.audio.sfx('pop');
      game.audio.sfx('whoosh');
    }
    const v = Math.max(3.5, speedAt(this, this.s));
    this.s += v * dt;
    this.blend = Math.max(0, this.blend - dt * 1.8);
    // 좌우 기울이기: 입력 + 원심력 + 가운데로 돌아오는 힘
    const yaw = this.track.heading(this.s);
    const inp = this.inp ?? { x: 0, z: 0 };
    const right = inp.x * Math.cos(yaw) - inp.z * Math.sin(yaw);
    this.av += (-right * 7.6 - Math.sin(this.a) * 9 - this.av * 3.2) * dt;
    this.a = clamp(this.a + this.av * dt, -1.05, 1.05);
    if (Math.abs(this.a) >= 1.05) this.av *= -0.3;
    if (this.s >= this.track.len - 0.2) {
      this.track.at(this.track.len, F);
      const e = this.o.end;
      const at = e ? V(...e) : F.p.clone().addScaledVector(F.t.clone().setY(0).normalize(), 3.4);
      const dry = safeSpot(this.level, at, { maxR: 12, down: 9 });
      if (this.o.style === 'water') {
        game.audio.sfx('splash_big');
        game.particles.burst({ pos: F.p, colors: [0xffffff, 0x8fe3ff], count: 50, speed: 9, up: 0.7, radius: 1, size: 0.22, life: 1 });
      }
      this.finish(game, dry ?? at);
    }
  }
  seat() {
    if (this.rise != null) {
      const k = ease(clamp(this.phase === 'ride' ? this.rise : 0));
      const a = this.liftPad.p;
      this.seatP.set(lerp(a.x, this.top.x, ease(clamp((k - 0.55) / 0.45))), lerp(a.y + 0.8, this.top.y + 1.4, clamp(k * 1.25)), lerp(a.z, this.top.z, ease(clamp((k - 0.55) / 0.45))));
      this.seatQ.setFromAxisAngle(UP, this.track.heading(0) + Math.PI);
      return;
    }
    this.track.at(this.s, F);
    this._point(this.a, 0.55, this.seatP);
    // 위 발판에서 물길로 매끄럽게 넘어간다
    if (this.blend > 0) this.seatP.lerp(_v.set(this.top.x, this.top.y + 1.4 + 0.5 * Math.sin(this.blend * Math.PI), this.top.z), ease(this.blend));
    const up = F.u.clone().multiplyScalar(Math.cos(this.a)).addScaledVector(F.x, -Math.sin(this.a));
    const f = F.t.clone().addScaledVector(F.x, this.av * 0.12).normalize();
    f.addScaledVector(up, -f.dot(up)).normalize();
    lookQuat(this.seatQ, f, up);
  }
  jumpVel(out) {
    return super.jumpVel(out).setY(9);
  }
  look(dt, t, game) {
    if (!this.m) return;
    this.track.at(this.s + 1.5, F);
    const up = this.rise != null;
    this.view.yaw = this.track.heading(up ? 0 : this.s + 5);
    this.view.rate = 3;
    this.view.pitch = up ? 0.3 : clamp(0.42 - Math.asin(clamp(F.t.y, -1, 1)) * 0.45, 0.2, 0.85);
    this.view.dist = up ? 14 : 9.5;
    if (!up && this.phase === 'ride' && Math.random() < dt * 30) {
      const water = this.o.style === 'water';
      game.particles.burst({ pos: _v.copy(this.seatP).addScaledVector(F.u, -0.4), colors: water ? [0xffffff, 0xaeeaff] : [0xffffff, this.o.trim], count: 2, speed: 3, up: 0.6, size: 0.13, life: 0.5, radius: 0.4 });
    }
  }
}
/** 높이 y 위쪽 삼각형을 잘라낸다 (물길을 감싸는 반쪽 고리) */
function cutTop(g, y) {
  const p = g.attributes.position;
  const keep = [];
  for (let i = 0; i < p.count; i += 3) if (Math.max(p.getY(i), p.getY(i + 1), p.getY(i + 2)) < y) keep.push(i, i + 1, i + 2);
  const out = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'color']) {
    const a = g.attributes[k];
    const v = new Float32Array(keep.length * 3);
    keep.forEach((s, i) => v.set([a.getX(s), a.getY(s), a.getZ(s)], i * 3));
    out.setAttribute(k, new THREE.BufferAttribute(v, 3));
  }
  return out;
}
