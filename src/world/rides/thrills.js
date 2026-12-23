// 흔들리고 솟구치고 날아가는 기구: 바이킹, 자이로드롭, 그네, 시소, 대포, 열기구
import { THREE, LP, V, UP, TAU, clamp, lerp, ease, damp, approach, lookQuat, arc, rod, ball, bulb, bulbMat, bunting, starGeo, heart, lathe, around, doll, deg, PASTEL } from './util.js';
import { Ride, FlyMeter } from './base.js';
import { plinth, canopy } from './spinners.js';
import { eyes } from './cars.js';

const { place, merge, box, cyl, cone, ico, bevelBox, torus } = LP;
const _p = V();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();

/** 단면 목록을 이어 만든 선체. rows: [[점,...], ...], colors: 줄마다 색 */
export function loft(rows, colors, o = {}) {
  const parts = [];
  for (let e = 0; e < rows[0].length - 1; e++) {
    const v = [];
    for (let i = 0; i < rows.length - 1; i++) {
      const a = rows[i][e];
      const b = rows[i][e + 1];
      const c = rows[i + 1][e + 1];
      const d = rows[i + 1][e];
      v.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(o.flip ? flip(v) : v, 3));
    parts.push(LP.paint(g, colors[e % colors.length], { jitter: 0.04, seed: e }));
  }
  return parts;
}
function flip(v) {
  const o = v.slice();
  for (let i = 0; i < o.length; i += 9) for (let k = 0; k < 3; k++) [o[i + 3 + k], o[i + 6 + k]] = [o[i + 6 + k], o[i + 3 + k]];
  return o;
}
/** 색동 회전체 (열기구 풍선) */
export function gores(profile, n, colors) {
  const parts = [];
  for (let i = 0; i < n; i++) {
    const v = [];
    const P = ([r, y], k) => [Math.sin((k / n) * TAU) * r, y, Math.cos((k / n) * TAU) * r];
    for (let j = 0; j < profile.length - 1; j++) {
      const a = P(profile[j], i);
      const b = P(profile[j], i + 1);
      const c = P(profile[j + 1], i + 1);
      const d = P(profile[j + 1], i);
      v.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    parts.push(LP.paint(g, colors[i % colors.length], { jitter: 0.03, seed: i }));
  }
  return parts;
}

// ───────────────── 바이킹 ─────────────────
export class PirateShip extends Ride {
  /** o:{time(20초), max(최대 각도° 72), ship(geo: 회전축이 원점, 바닥 y≈-7.4, 앞 +Z), seat:[x,y,z], colors:{hull,trim,frame}, launch:false(날아가기 끔), flyQuest} */
  constructor(b, o) {
    super(b, o, { label: '바이킹', time: 20, max: 72, landmark: true, bonus: 12, launch: true, boardR: 1.8, tip: '높이 올라갔을 때 점프하면 멀리 날아가!' });
    o = this.o;
    const c = { hull: 0xb8673a, trim: 0xffd45c, frame: 0xf4efff, accent: 0xff7a92, ...o.colors };
    this.H = 9.6;
    const { H } = this;
    const st = [];
    for (const x of [-2.5, 2.5]) {
      for (const z of [-1, 1]) st.push(rod([x * 1.12, 0, z * 5], [x, H, z * 0.35], [0.4, 0.28], c.frame, 8), place(cyl(0.8, 1, 0.45, 8, 0xc9b8e8), { x: x * 1.12, z: z * 5 }));
      st.push(rod([x * 1.06, H * 0.36, -3.25], [x * 1.06, H * 0.36, 3.25], 0.16, c.accent, 6));
      st.push(place(cyl(0.7, 0.7, 0.5, 12, c.trim).rotateZ(Math.PI / 2), { x: x + (x > 0 ? 0.45 : 0.05), y: H }), place(starGeo(0.55, 0.2, 0xffe04a), { x: x + Math.sign(x) * 0.55, y: H, ry: Math.PI / 2 }));
    }
    st.push(rod([-2.7, H, 0], [2.7, H, 0], 0.26, 0xc9b8e8, 9));
    st.push(...bunting([-2.5, H + 0.2, -0.2], [-2.8, 0.9, -5], 9, PASTEL, 0.5), ...bunting([2.5, H + 0.2, 0.2], [2.8, 0.9, 5], 9, PASTEL, 0.5));
    // 승강장
    const deck = 1.15;
    st.push(bevelBox(3, deck, 4.2, 0.1, 0xffe9c8).translate(4.2, 0, 0), box(3.1, 0.16, 4.3, c.accent).translate(4.2, deck - 0.32, 0));
    const ramp = () => place(box(2.4, 0.24, 2.9, 0xffd9a0).translate(0, -0.24, 1.45), { x: 5.7, y: deck, ry: Math.PI / 2, rx: Math.atan2(deck, 2.6) });
    st.push(ramp());
    this.solid(box(3, deck, 4.2, 0).translate(4.2, 0, 0));
    this.solid(ramp());
    for (const x of [-2.8, 2.8]) for (const z of [-5, 5]) this.post(x, z, 0.6, 3);
    this.body(st);
    // 배
    this.arm = new THREE.Group();
    this.arm.position.y = H;
    this.g.add(this.arm);
    this.body(o.ship ?? PirateShip.ship(c), { to: this.arm });
    const lights = [];
    for (const x of [-2.55, 2.55]) for (let i = 1; i < 9; i++) for (const z of [-1, 1]) lights.push(bulb(x * lerp(1.12, 1, i / 9) * 1.12, (H * i) / 9, z * lerp(5, 0.35, i / 9), PASTEL[i % 6], 0.14));
    this.body(lights, { mat: bulbMat(), cast: false });
    this.seatAt = V(...(o.seat ?? [0, -5.35, 2.5]));
    this.th = 0;
    this.w = 1.62;
    this.cycles = Math.max(3, Math.round((o.time * this.w) / Math.PI));
    this.T = (this.cycles * Math.PI) / this.w;
    this.duration = this.T + 3;
    this.meter = new FlyMeter();
    this.pad(this.world(4.2, deck, 0), { exit: this.world(9.6, 0, 0), from: this.world(9.4, 0, 0) });
    this.view = { ...this.view, dist: 17, pitch: 0.12, rate: 0.9, focus: this.world(0, 5, 0), ...o.cam };
    this.reach(13);
    this.arm.rotation.x = 0.05;
  }
  static ship(c) {
    const rows = [];
    const top = [];
    const N = 10;
    const at = (t) => {
      const k = Math.abs(t);
      return { z: t * 4.5, w: 1.45 * (1 - 0.86 * k ** 2.8), low: 0.95 * k ** 2.4, hi: 1.55 + 1.35 * k ** 2.2 };
    };
    for (let i = 0; i <= N; i++) {
      const s = at((i / N) * 2 - 1);
      const h = s.hi - s.low;
      rows.push([[s.w * 1.06, s.hi + 0.16, s.z], [s.w, s.hi, s.z], [s.w * 0.95, s.low + h * 0.55, s.z], [s.w * 0.68, s.low + h * 0.2, s.z], [0, s.low, s.z], [-s.w * 0.68, s.low + h * 0.2, s.z], [-s.w * 0.95, s.low + h * 0.55, s.z], [-s.w, s.hi, s.z], [-s.w * 1.06, s.hi + 0.16, s.z]]);
      top.push([[s.w * 0.86, s.hi + 0.16, s.z], [s.w * 0.84, Math.max(0.85, s.low + 0.3), s.z], [-s.w * 0.84, Math.max(0.85, s.low + 0.3), s.z], [-s.w * 0.86, s.hi + 0.16, s.z]]);
    }
    const dark = new THREE.Color(c.hull).multiplyScalar(0.8).getHex();
    const parts = [...loft(rows, [c.trim, c.hull, c.accent, dark, dark, c.accent, c.hull, c.trim], { flip: true }), ...loft(top, [0xe8b27a, 0xd99a62, 0xe8b27a])];
    // 뱃전 윗면
    const rim = rows.map((r, i) => [r[0], top[i][0]]);
    const rim2 = rows.map((r, i) => [top[i][3], r[8]]);
    parts.push(...loft(rim, [c.trim]), ...loft(rim2, [c.trim]));
    for (const z of [-2.3, -1.1, 0.1, 1.3, 2.4]) {
      parts.push(bevelBox(1.9, 0.18, 0.55, 0.05, 0xfff0d8).translate(0, 1.12, z), place(bevelBox(1.9, 0.6, 0.14, 0.05, 0xfff0d8), { y: 1.2, z: z - 0.32, rx: -0.12 }));
      parts.push(place(cyl(0.05, 0.05, 1.9, 5, c.trim).translate(0, -0.95, 0).rotateZ(Math.PI / 2), { y: 1.72, z: z + 0.42 }));
    }
    for (const [x, z, k] of [[-0.5, -2.35, 0xffa3c8], [0.5, -1.15, 0x9be36a], [-0.5, 0.05, 0x8fd0ff], [0.5, 1.25, 0xffe066]]) parts.push(place(doll(k, 0.95), { x, y: 1.28, z }));
    // 뱃머리 장식: 별을 문 아기 용
    parts.push(rod([0, 2.6, 4.1], [0, 3.9, 4.75], [0.34, 0.26], c.accent, 8), place(ball(0.52, 0.46, 0.66, c.accent, 1), { y: 4.15, z: 5.0 }), ...eyes(0.24, 4.4, 5.3, 0.14), ...[-1, 1].map((s) => place(cone(0.11, 0.42, 5, c.trim), { x: s * 0.24, y: 4.5, z: 4.72, rx: -0.5 })), place(ball(0.36, 0.22, 0.36, 0xffc0cc), { y: 4.0, z: 5.45 }));
    parts.push(rod([0, 2.6, -4.1], [0, 3.9, -4.7], [0.3, 0.12], c.accent, 7), place(starGeo(0.6, 0.18, c.trim), { y: 4.2, z: -4.75, ry: Math.PI / 2 }));
    for (const s of [-1, 1]) for (const z of [-2.4, -0.8, 0.8, 2.4]) parts.push(place(cyl(0.27, 0.27, 0.12, 10, c.trim).rotateZ(Math.PI / 2), { x: s * 1.38 + 0.06, y: 1.05, z }), place(cyl(0.17, 0.17, 0.16, 8, 0x6a5a88).rotateZ(Math.PI / 2), { x: s * 1.39 + 0.08, y: 1.05, z }));
    for (const g of parts) g.translate(0, -7.5, 0);
    // 매다는 팔 + 돛 깃발
    for (const x of [-1.42, 1.42]) for (const z of [-1, 1]) parts.push(rod([x * 1.02, -5.95, z * 2.2], [x, 0, z * 0.25], 0.13, 0xffffff, 6));
    parts.push(rod([-1.7, 0, 0], [1.7, 0, 0], 0.4, c.trim, 10));
    parts.push(place(LP.extrude([[-1.15, 0], [1.15, 0], [1.0, -1.9], [0, -2.25], [-1.0, -1.9]], 0.08, 0xfff8ee), { y: -0.55 }), place(heart(0.62, 0.16, 0xff7a92), { y: -1.45 }));
    return merge(parts);
  }
  env(t) {
    const up = 0.62;
    const k = t / this.T;
    const a = k < up ? ease(clamp(k / up)) * 0.92 + 0.08 : k < 0.82 ? 1 : 1 - ease(clamp((k - 0.82) / 0.18));
    return a * deg(this.o.max);
  }
  move(dt, game) {
    if (this.phase === 'ride') {
      this.rt += dt;
      const old = this.th;
      this.amp = this.env(this.rt);
      this.th = this.amp * Math.sin(this.w * this.rt);
      this.thV = (this.th - old) / dt;
      if (Math.sign(old) !== Math.sign(this.th) && this.amp > 0.35) game.audio.sfx('whoosh');
      const hi = Math.abs(this.th) > this.amp * 0.86 && this.amp > 0.75;
      if (hi && !this.hi) game.player.model.emote?.('wheee');
      this.hi = hi;
      if (this.rt >= this.T) this.finish(game);
    } else {
      const idle = this.m ? 0 : 0.06 * Math.sin(this.level.time * 1.1);
      this.th = approach(this.th, idle, dt * 0.6);
      this.rt = 0;
    }
    this.arm.rotation.x = -this.th;
    this.meter.step(dt, game);
  }
  onBoard() {
    this.rt = 0;
    this.amp = 0;
  }
  seat() {
    _q.setFromEuler(_e.set(-this.th, 0, 0));
    this.seatP.copy(this.seatAt).applyQuaternion(_q);
    this.seatP.y += this.H;
    this.world(this.seatP.x, this.seatP.y, this.seatP.z, this.seatP);
    this.seatQ.setFromAxisAngle(UP, this.ry).multiply(_q);
  }
  /** 높이 올라갔을수록 바깥으로 멀리 */
  jumpVel(out) {
    const k = clamp(Math.abs(this.th) / deg(this.o.max));
    const dir = Math.sign(this.th) || 1;
    if (this.o.launch === false || k < 0.35) return out.set(0, 9, 0).add(V(5, 0, 0).applyAxisAngle(UP, this.ry));
    return out.set(0, 9 + 10 * k, dir * (5 + 12 * k)).applyAxisAngle(UP, this.ry);
  }
  onJump(game, p) {
    const k = Math.abs(this.th) / deg(this.o.max);
    if (this.o.launch === false || k < 0.35) return;
    if (k > 0.8) {
      game.toast('최고 타이밍! 날아라!');
      game.audio.sfx('firework');
      game.particles.burst({ pos: p.pos, colors: PASTEL, count: 50, speed: 9, glow: 1.6, size: 0.2, life: 1.2 });
    }
    this.meter.start(game, p.pos, { done: (d) => game.toast(`${d.toFixed(0)}m 날았다!`) });
    this.complete(game);
    if (this.o.flyQuest && k > 0.8) this.level.progress(this.o.flyQuest);
  }
}

// ───────────────── 자이로드롭 ─────────────────
export class DropTower extends Ride {
  /** o:{h(높이 24), colors:{main,trim,light}, twice:true(두 번째 작은 낙하), top(geo: 꼭대기 장식, 바닥 y=0), seats(8)} */
  constructor(b, o) {
    super(b, o, { label: '자이로드롭', h: 24, landmark: true, bonus: 12, twice: true, tip: '올라간다, 올라간다… 마음의 준비!' });
    o = this.o;
    const c = { main: 0xb79bff, trim: 0xffd45c, light: 0xfff6ea, seat: 0xff8fb4, ...o.colors };
    const { h } = o;
    const st = [...plinth(4.2, 0.4, 0xffe9c8, 0xc9a6e8, 20)];
    const segs = Math.round((h + 4) / 3.5);
    for (let i = 0; i < segs; i++) st.push(cyl(0.95, 0.95, (h + 4) / segs, 8, i % 2 ? c.light : c.main, { jitter: 0.02 }).translate(0, 0.35 + (i * (h + 4)) / segs, 0));
    for (let i = 0; i <= segs; i++) st.push(cyl(1.12, 1.12, 0.22, 8, c.trim).translate(0, 0.3 + (i * (h + 4)) / segs, 0));
    st.push(...around(4, (a) => [rod([Math.sin(a + 0.4) * 1.3, 0.3, Math.cos(a + 0.4) * 1.3], [Math.sin(a + 0.4) * 0.9, 3.4, Math.cos(a + 0.4) * 0.9], [0.24, 0.14], c.trim, 6)]));
    const cap = o.top ?? merge([...canopy(2.7, 2.4, [c.main, c.light], 12, 0.7, 0.6), cyl(2.3, 1.2, 0.7, 12, c.trim), place(starGeo(1.25, 0.4, 0xffe04a), { y: 4.3 })]);
    st.push(place(cap, { y: h + 4.3 }));
    this.body(st);
    this.solid(cyl(4.95, 5.1, 0.2, 20, 0));
    this.solid(cyl(4.2, 4.2, 0.35, 20, 0));
    this.post(0, 0, 1.3, 6);
    const L = [];
    const rows = Math.round(h / 1.6);
    for (let i = 0; i < rows; i++) for (let k = 0; k < 4; k++) L.push(bulb(Math.sin((k * TAU) / 4 + i * 0.26) * 1.02, 2 + i * 1.6, Math.cos((k * TAU) / 4 + i * 0.26) * 1.02, PASTEL[i % 6], 0.17));
    this.body(L, { mat: bulbMat(), cast: false });
    // 의자 고리
    const n = o.seats ?? 8;
    this.ring = new THREE.Group();
    this.g.add(this.ring);
    const rg = [torus(1.75, 0.34, 8, 20, c.main).rotateX(Math.PI / 2).translate(0, 0.6, 0), torus(1.78, 0.12, 5, 24, c.trim).rotateX(Math.PI / 2).translate(0, 1.55, 0)];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const k = i % 2 ? c.seat : c.trim;
      const s = merge([bevelBox(1.05, 0.22, 0.85, 0.07, k).translate(0, 0.2, 0.05), place(bevelBox(1.05, 1.35, 0.24, 0.1, k), { y: 0.3, z: -0.36 }), rod([-0.42, 1.55, -0.25], [-0.42, 0.75, 0.42], 0.06, 0xffffff, 5), rod([0.42, 1.55, -0.25], [0.42, 0.75, 0.42], 0.06, 0xffffff, 5), rod([-0.42, 0.75, 0.42], [0.42, 0.75, 0.42], 0.07, 0xffffff, 5), ...(i && i % 2 ? [doll(PASTEL[(i + 2) % 6], 0.95).translate(0, 0.42, 0.05)] : [])]);
      rg.push(place(s, { x: Math.sin(a) * 2.25, z: Math.cos(a) * 2.25, ry: a }));
    }
    this.body(rg, { to: this.ring });
    this.y0 = 0.75;
    this.y = this.y0;
    this._plan();
    this.pad(this.world(0, 0.35, 3.75), { exit: this.world(0, 0, 6.8) });
    this.view = { ...this.view, dist: 13, pitch: 0.2, rate: 1.2, ...o.cam };
    this.reach(h + 8);
  }
  hitPad(p, extra = 0) {
    const d = Math.hypot(p.pos.x - this.pos.x, p.pos.z - this.pos.z);
    const dy = p.pos.y - p.radius - this.pos.y;
    if (d < 4.1 + extra * 2 && dy > -1 && dy < 2) return this.pads[0];
    return super.hitPad(p, extra);
  }
  /** 구간별 높이 함수: [길이(초), y(t)] */
  _plan() {
    const { h, twice } = this.o;
    const y0 = this.y0;
    const seg = [];
    const drop = (from) => {
      const g = 27;
      const yb = y0 + (from - y0) * 0.3;
      const t1 = Math.sqrt((2 * (from - yb)) / g);
      const vb = g * t1;
      const t2 = (2 * (yb - y0)) / vb;
      seg.push({ k: 'drop', d: t1, y: (t) => from - 0.5 * g * t * t }, { k: 'brake', d: t2, y: (t) => yb - vb * t + (0.5 * vb * t * t) / t2 });
      seg.push({ k: 'bob', d: 0.9, y: (t) => y0 + Math.sin(t * 9) * 0.45 * Math.exp(-t * 3) * (1 - t / 0.9) });
    };
    const up = h / 5.6;
    seg.push({ k: 'up', d: up, y: (t) => lerp(y0, h, lerp(t / up, ease(t / up), 0.6)) });
    seg.push({ k: 'hold', d: 2.4, y: (t) => h + Math.sin(t * 2.6) * 0.08 });
    drop(h);
    if (twice) {
      const h2 = h * 0.5;
      seg.push({ k: 'pop', d: 1.1, y: (t) => lerp(y0, h2, 1 - (1 - t / 1.1) ** 2) });
      drop(h2);
    }
    this.seg = seg;
    this.duration = seg.reduce((a, s) => a + s.d, 0) + 2;
  }
  onBoard(game) {
    const p = game.player.pos;
    const a = Math.atan2(p.x - this.pos.x, p.z - this.pos.z) - this.ry;
    const n = this.o.seats ?? 8;
    // 인형이 앉지 않은 짝수 자리
    this.sa = (Math.round((a / TAU) * (n / 2)) * 2 * TAU) / n;
    this.si = 0;
    this.st = 0;
    this.outAt = this.world(Math.sin(this.sa) * 6.8, 0, Math.cos(this.sa) * 6.8);
  }
  exitSpot() {
    return super.exitSpot(this.outAt);
  }
  move(dt, game) {
    if (this.phase === 'ride') {
      this.st += dt;
      while (this.si < this.seg.length && this.st >= this.seg[this.si].d) {
        this.st -= this.seg[this.si].d;
        this.si++;
        const k = this.seg[this.si]?.k;
        if (k === 'hold') {
          game.toast('셋… 둘… 하나…');
          for (let i = 0; i < 3; i++) game.after(i * 0.75, () => this.m && game.audio.sfx('tick'));
        }
        if (k === 'drop') {
          game.audio.sfx('whoosh');
          game.player.model.emote?.('wheee');
        }
        if (k === 'brake') game.camera.shake = 0.3;
        if (k === 'bob') {
          game.audio.sfx('bounce');
          game.particles.burst({ pos: this.world(0, 1, 0), colors: [0xffffff, 0xffe9c8], count: 26, speed: 8, up: 0.1, radius: 2.5, size: 0.24, gravity: -2, life: 0.7 });
        }
        if (k === 'pop') game.audio.sfx('cannon', { v: 0.4 });
      }
      if (this.si >= this.seg.length) {
        this.y = this.y0;
        this.finish(game);
      } else this.y = this.seg[this.si].y(this.st);
      if (this.seg[this.si]?.k === 'up' && (this.cT = (this.cT ?? 0) - dt) <= 0) {
        this.cT = 0.3;
        game.audio.sfx('clack', { v: 0.6 });
      }
    } else if (!this.m) this.y += (this.y0 - this.y) * damp(1.2, dt);
    this.ring.position.y = this.y;
  }
  seat() {
    this.seatP.set(Math.sin(this.sa) * 2.32, this.y + 0.42 + 0.55, Math.cos(this.sa) * 2.32);
    this.world(this.seatP.x, this.seatP.y, this.seatP.z, this.seatP);
    this.seatQ.setFromAxisAngle(UP, this.sa + this.ry);
  }
  jumpVel(out) {
    return out.set(Math.sin(this.sa + this.ry) * 6, 9, Math.cos(this.sa + this.ry) * 6);
  }
  look() {
    if (!this.m) return;
    const k = clamp(this.y / this.o.h);
    this.view.yaw = this.o.cam?.yaw ?? this.sa + this.ry;
    this.view.pitch = lerp(0.18, 0.42, k);
    this.view.dist = lerp(12, 15, k);
  }
}

// ───────────────── 그네 ─────────────────
export class Swing extends Ride {
  /** o:{h(4.6), rope(3.6), color, trim, time(24초), power(1), seatGeo, frame:false(나뭇가지 등에 직접 맬 때)} 앞은 +Z */
  constructor(b, o) {
    super(b, o, { label: '그네', h: 4.8, rope: 3.7, color: 0xff8fb4, trim: 0xffd45c, time: 24, power: 1, boardR: 1.5, bonus: 5, tip: '흔들리는 쪽으로 방향키를 밀면 높이 올라가. 앞으로 올라갈 때 점프!' });
    o = this.o;
    const { h, rope } = o;
    const st = [];
    if (o.frame !== false) {
      for (const x of [-1.9, 1.9]) {
        for (const z of [-1, 1]) st.push(rod([x * 1.12, 0, z * 1.6], [x, h, z * 0.12], [0.18, 0.13], o.color, 7));
        st.push(rod([x * 1.06, h * 0.45, -0.95], [x * 1.06, h * 0.45, 0.95], 0.09, o.trim, 5), ball(0.3, 0.3, 0.3, o.trim).translate(x, h + 0.08, 0));
        this.post(x * 1.08, 1.2, 0.25, 2);
        this.post(x * 1.08, -1.2, 0.25, 2);
      }
      st.push(rod([-2.05, h, 0], [2.05, h, 0], 0.16, o.color, 8), ...bunting([-1.9, h - 0.1, 0.18], [1.9, h - 0.1, 0.18], 8, PASTEL, 0.36));
      this.body(st);
    }
    this.arm = new THREE.Group();
    this.arm.position.y = h;
    this.g.add(this.arm);
    this.body(o.seatGeo ?? [...[-0.62, 0.62].map((x) => rod([x, 0, 0], [x, -rope, 0], 0.04, 0xf4e8d0, 4)), bevelBox(1.5, 0.16, 0.7, 0.05, o.trim).translate(0, -rope - 0.1, 0), ...[-0.62, 0.62].map((x) => ico(0.12, 0, o.color).translate(x, -rope + 0.1, 0))], { to: this.arm });
    this.th = 0;
    this.v = 0;
    this.meter = new FlyMeter();
    this.pad(this.world(0, 0, 0.9), { exit: this.world(0, 0, -2.6) });
    this.view = { ...this.view, dist: 11, pitch: 0.25, rate: 1.1, yaw: this.ry + Math.PI * 0.78, focus: this.world(0, 2.2, 0), ...o.cam };
    this.reach(5);
    this.duration = o.time + 6;
    this.best = 0;
  }
  onBoard() {
    this.rt = 0;
    this.v = 0.6;
  }
  move(dt, game) {
    const g = 15 / this.o.rope;
    let push = 0;
    if (this.phase === 'ride') {
      this.rt += dt;
      const amp = Math.sqrt(this.v * this.v + 2 * g * (1 - Math.cos(this.th)));
      const lim = 2 * Math.sqrt(g) * Math.sin(1.28 / 2);
      const free = 2 * Math.sqrt(g) * Math.sin(0.72 / 2);
      const inp = this.inp ?? { x: 0, z: 0 };
      const f = inp.x * Math.sin(this.ry) + inp.z * Math.cos(this.ry);
      const out = this.rt > this.o.time;
      if (!out && Math.abs(f) > 0.3 && Math.sign(f) === Math.sign(this.v) && amp < lim) push = Math.sign(this.v) * 1.15;
      else if (!out && amp < free) push = Math.sign(this.v || 1) * 0.55;
      if (Math.sign(this.v) !== Math.sign(this.oldV ?? this.v)) game.audio.sfx('squeak', { v: 0.5 });
      this.oldV = this.v;
      if (out && amp < 0.45 && Math.abs(this.th) < 0.12) this.finish(game);
    }
    const drag = this.phase === 'ride' ? (this.rt > this.o.time ? 1.1 : 0.06) : 1.2;
    this.v += (-g * Math.sin(this.th) - this.v * drag + push) * dt;
    this.th += this.v * dt;
    if (!this.m) this.v += Math.sin(this.level.time * 1.7) * 0.12 * dt;
    this.arm.rotation.x = -this.th;
    this.meter.step(dt, game);
  }
  seat() {
    _q.setFromEuler(_e.set(-this.th, 0, 0));
    this.seatP.set(0, -this.o.rope + 0.06 + 0.55, 0).applyQuaternion(_q);
    this.seatP.y += this.o.h;
    this.world(this.seatP.x, this.seatP.y, this.seatP.z, this.seatP);
    this.seatQ.setFromAxisAngle(UP, this.ry).multiply(_q);
  }
  jumpVel(out) {
    const v = this.v * this.o.rope;
    const fly = clamp(Math.abs(v) / 9) * this.o.power;
    return out.set(0, 8.5 + Math.max(0, v * Math.sin(this.th)) * 1.3 + fly * 3, Math.sign(v) * (2 + fly * 13) * Math.cos(this.th)).applyAxisAngle(UP, this.ry);
  }
  onJump(game, p) {
    const v = Math.abs(this.v * this.o.rope);
    const good = v > 3.5 && this.th * this.v > 0 && Math.abs(this.th) > 0.35;
    if (good) {
      game.toast('좋은 타이밍!');
      game.audio.sfx('whoosh');
    }
    this.meter.start(game, p.pos, {
      done: (d) => {
        if (d < 3) return;
        const rec = d > this.best;
        this.best = Math.max(this.best, d);
        game.toast(rec ? `${d.toFixed(0)}m! 새 기록이야!` : `${d.toFixed(0)}m 날았다!`);
      },
    });
    if (v > 2.5 || good) this.complete(game);
  }
}

// ───────────────── 시소 ─────────────────
export class Seesaw extends Ride {
  /** o:{len(7), color, trim, power(23: 약 9m), to:[x,y,z](있으면 그곳까지 정확히 날아감), weight(geo), coins(머리 위 코인 수)} 앉는 쪽은 +Z */
  constructor(b, o) {
    super(b, o, { label: '슈웅 시소', len: 7, color: 0x6fc8ff, trim: 0xffd45c, power: 23, boardR: 1.6, bonus: 5, coins: 0, tip: '쿵! 하면 하늘로 슝 올라가!' });
    o = this.o;
    const L = o.len;
    const piv = 1.15;
    this.piv = piv;
    this.body([place(cone(1.2, piv + 0.35, 6, o.trim), {}), cyl(1.35, 1.5, 0.22, 10, 0xffe9c8), rod([-1, piv, 0], [1, piv, 0], 0.16, 0xffffff, 7), cyl(0.1, 0.14, 0.01, 5, 0xffffff)]);
    this.post(0, 0, 0.6, piv);
    this.plank = new THREE.Group();
    this.plank.position.y = piv;
    this.g.add(this.plank);
    const p = [];
    for (let i = 0; i < 7; i++) p.push(bevelBox(1.5, 0.2, L / 7 - 0.03, 0.05, i % 2 ? 0xffffff : o.color).translate(0, 0.02, (i - 3) * (L / 7)));
    p.push(...[-1, 1].flatMap((s) => [rod([-0.5, 0.2, s * (L / 2 - 1.3)], [-0.5, 0.85, s * (L / 2 - 1.3)], 0.06, o.trim, 5), rod([0.5, 0.2, s * (L / 2 - 1.3)], [0.5, 0.85, s * (L / 2 - 1.3)], 0.06, o.trim, 5), rod([-0.6, 0.85, s * (L / 2 - 1.3)], [0.6, 0.85, s * (L / 2 - 1.3)], 0.07, o.trim, 6)]));
    this.body(p, { to: this.plank });
    // 쿵 하고 떨어지는 친구
    this.w = this.body(o.weight ?? Seesaw.buddy());
    this.lo = Math.asin(clamp((piv - 0.25) / (L / 2), 0, 0.5));
    this.a = this.lo;
    this.meter = new FlyMeter();
    const z = Math.cos(this.lo) * (L / 2 - 0.7);
    this.pad(this.world(0, 0, L / 2 + 0.3), { exit: this.world(0, 0, L / 2 + 3) });
    this.z = z;
    this.view = { ...this.view, dist: 14, pitch: 0.2, yaw: this.ry + 1.1, rate: 1, ...o.cam };
    this.reach(6);
    this.duration = 3.4;
    this.bt = 0;
    if (o.coins) for (let i = 0; i < o.coins; i++) b.coin(...this.world(0, 3 + (i * (o.power ** 2 / 60 - 2.5)) / o.coins, z).toArray());
    this._weight(0);
  }
  static buddy() {
    return merge([
      ball(1.05, 0.85, 1.05, 0xffb454, 2, { top: 0xffe0a0, topMix: 0.6 }).translate(0, 0.78, 0),
      ...eyes(0.34, 1.0, 0.86, 0.17),
      ...[-1, 1].map((s) => ball(0.16, 0.1, 0.08, 0xff8f8f).translate(s * 0.62, 0.76, 0.84)),
      place(torus(0.16, 0.04, 4, 8, 0x5a3f3e), { y: 0.72, z: 0.98, rz: Math.PI, sy: 0.7 }),
      place(cone(0.3, 0.45, 6, 0xff7a92), { y: 1.55 }),
      ico(0.12, 1, 0xffffff).translate(0, 2.02, 0),
      cyl(0.36, 0.36, 0.1, 10, 0xffffff).translate(0, 1.55, 0),
    ]);
  }
  /** 친구 위치: k 0 기다림(발판 끝 위 공중에서 통통) → 1 쿵 */
  _weight(k) {
    const z = -(this.o.len / 2 - 0.7);
    const rest = this.piv + Math.sin(this.a) * (this.o.len / 2 - 0.7) + 0.2;
    this.w.position.set(0, rest + k, z);
  }
  onRide() {
    this.rt = 0;
    this.shot = false;
  }
  move(dt, game) {
    if (this.phase === 'ride') {
      this.rt += dt;
      const t = this.rt;
      if (!this.shot) {
        // 폴짝 뛰어올랐다가 쿵
        const k = clamp((t - 0.35) / 0.85);
        this._weight(3.4 * 4 * k * (1 - k));
        this.w.rotation.y = k * TAU;
        if (t >= 1.2) {
          this.shot = true;
          game.audio.sfx('bounce');
          game.audio.sfx('boss_slam');
          game.camera.shake = 0.4;
          game.particles.burst({ pos: this.world(0, 0.4, -this.z), colors: [0xffffff, 0xffe9c8], count: 24, speed: 7, up: 0.2, radius: 1, size: 0.22, life: 0.7 });
          this._shoot(game);
        }
      } else if (this.fly) {
        this.ft += dt;
        if (this.ft >= this.fly.T) this.finish(game, V(...this.o.to));
      }
    }
    const want = this.shot ? -this.lo : this.lo;
    if (!this.m && this.shot && (this.bt += dt) > 1.6) {
      this.shot = false;
      this.bt = 0;
    }
    this.a = approach(this.a, want, dt * (this.shot ? 7 : 0.9));
    this.plank.rotation.x = this.a;
    if (!(this.phase === 'ride' && !this.shot)) {
      this._weight(this.m || this.shot ? 0 : Math.abs(Math.sin(this.level.time * 3)) * 0.18);
      this.w.rotation.y = 0;
    }
    this.meter.step(dt, game);
  }
  _shoot(game) {
    const p = game.player;
    if (this.o.to) {
      this.fly = arc(p.pos.clone(), V(this.o.to[0], this.o.to[1] + 0.6, this.o.to[2]), 6);
      this.ft = 0;
      return;
    }
    this.complete(game);
    p.unmount(V(0, this.o.power, 0));
    p.launched = true;
  }
  onLeave() {
    this.fly = null;
    this.bt = 0;
  }
  canJump() {
    return !this.fly;
  }
  seat() {
    if (this.fly) {
      this.fly.at(Math.min(this.ft, this.fly.T), this.seatP);
      this.seatQ.setFromEuler(_e.set((this.ft / this.fly.T) * TAU, Math.atan2(this.fly.vel.x, this.fly.vel.z), 0, 'YXZ'));
      return;
    }
    const d = this.o.len / 2 - 0.7;
    this.seatP.set(0, this.piv - Math.sin(this.a) * d + 0.25 * Math.cos(this.a) + 0.55, Math.cos(this.a) * d);
    this.world(this.seatP.x, this.seatP.y, this.seatP.z, this.seatP);
    this.seatQ.setFromAxisAngle(UP, this.ry + Math.PI);
  }
  look() {
    if (this.fly) this.view.yaw = Math.atan2(-this.fly.vel.x, -this.fly.vel.z);
  }
}

// ───────────────── 대포 ─────────────────
export class Cannon extends Ride {
  /** o:{to:[x,y,z] 또는 [x,z] 착지점(바닥), apex(가장 높은 점까지 더 올라갈 높이), color, trim, coins(궤적 위 코인), geo:{base,barrel}, ring:false(착지 과녁 끄기)} */
  constructor(b, o) {
    const [tx, tz] = [o.to[0], o.to.at(-1)];
    const to = V(tx, (o.to.length === 3 ? o.to[1] : null) ?? b.heightAt(tx, tz) ?? 0, tz); // [x, null, z] 도 땅 높이로
    const y = o.y ?? b.heightAt(o.x, o.z) ?? 0;
    super(b, { ...o, ry: Math.atan2(to.x - o.x, to.z - o.z) }, { label: '슈웅 대포', color: 0xff7a92, trim: 0xffd45c, coins: 0, boardR: 1.9, bonus: 6 });
    o = this.o;
    this.to = to;
    const dist = Math.hypot(to.x - o.x, to.z - o.z);
    this.apex = o.apex ?? 5 + dist * 0.13;
    this.pivY = 1.35;
    // 포신 끝에서 출발하는 포물선: 각도와 출발점을 두 번 맞춘다
    const land = to.clone().setY(to.y + 0.62);
    const piv = V(o.x, y + this.pivY, o.z);
    let from = piv.clone().setY(piv.y + 2);
    for (let i = 0; i < 4; i++) {
      this.path = arc(from, land, this.apex);
      from = this.path.vel.clone().normalize().multiplyScalar(2.3).add(piv);
    }
    this.path = arc(from, land, this.apex);
    const v = this.path.vel;
    this.aim = Math.atan2(v.y, Math.hypot(v.x, v.z));
    this.duration = this.path.T + 4;
    const base = o.geo?.base ?? merge([
      ...plinth(1.9, 0.3, 0xffe9c8, 0xc9a6e8, 14),
      ...[-1, 1].flatMap((s) => [place(bevelBox(0.35, 1.45, 1.5, 0.1, o.trim), { x: s * 0.98, y: 0.25 }), place(cyl(0.72, 0.72, 0.24, 12, 0xffffff).translate(0, -0.12, 0).rotateZ(Math.PI / 2), { x: s * 1.3, y: 0.95 }), place(starGeo(0.45, 0.32, o.color), { x: s * 1.34, y: 0.95, ry: Math.PI / 2 })]),
    ]);
    this.body(base);
    this.solid(cyl(2.6, 2.8, 0.16, 14, 0));
    this.barrel = new THREE.Group();
    this.barrel.position.y = this.pivY;
    this.g.add(this.barrel);
    this.body(
      o.geo?.barrel ??
        merge([
          lathe([[0, -1.1], [0.55, -1.0], [0.9, -0.55], [0.98, 0.1], [0.86, 1.5], [0.92, 1.62], [1.08, 1.75], [1.08, 2.05], [0.78, 2.05], [0.74, 1.2], [0, 1.1]], 14, o.color).rotateX(Math.PI / 2),
          torus(0.99, 0.1, 6, 18, o.trim).translate(0, 0, 0.1),
          torus(0.9, 0.09, 6, 18, 0xffffff).translate(0, 0, 1.15),
          torus(1.08, 0.12, 6, 18, o.trim).translate(0, 0, 1.92),
          ...eyes(0.42, 0.78, 0.72, 0.2),
          rod([0, 0.62, -0.95], [0, 1.15, -1.25], 0.05, 0xf4e8d0, 5),
        ]),
      { to: this.barrel },
    );
    this.spark = this.body([ico(0.16, 1, 0xffe066).translate(0, 1.2, -1.27)], { to: this.barrel, mat: 'glow', cast: false });
    this.spark.visible = false;
    this.elev = 0.35;
    this.barrel.rotation.x = -this.elev;
    this.pad(this.world(0, 0.16, -2.6), { exit: to.clone() });
    // 착지 과녁
    if (o.ring !== false) {
      const w = [];
      [[2.6, o.color], [1.95, 0xffffff], [1.3, o.color], [0.65, o.trim]].forEach(([r, c], i) => w.push(cyl(r, r, 0.05 + i * 0.02, 18, c, { jitter: 0.02 })));
      w.push(...around(3, (a, i) => [place(merge([cyl(0.05, 0.07, 2, 5, 0xffffff), LP.extrude([[0, 2], [0.8, 1.72], [0, 1.4]], 0.05, PASTEL[i * 2])]), { x: Math.sin(a) * 2.9, z: Math.cos(a) * 2.9, ry: a })]));
      const m = this.body(w);
      m.position.copy(this.g.worldToLocal(to.clone())).y += 0.04;
    }
    if (o.coins) for (let i = 0; i < o.coins; i++) this.b.coin(...this.path.at(this.path.T * lerp(0.12, 0.9, o.coins === 1 ? 0.5 : i / (o.coins - 1)), _p).toArray());
    this.view = { ...this.view, dist: 13, pitch: 0.3, rate: 2.4, yaw: this.ry + Math.PI, ...o.cam };
    this.reach(dist + 8);
    this.ft = -1;
  }
  onBoard() {
    this.ft = -1;
    this.rt = 0;
    this.fired = false;
  }
  canJump() {
    return !this.fired;
  }
  onRide(game) {
    game.audio.sfx('clack');
  }
  move(dt, game) {
    let want = 0.35;
    if (this.phase === 'ride' && !this.fired) {
      this.rt += dt;
      want = this.aim;
      this.spark.visible = this.rt > 0.7;
      const n = Math.floor(this.rt / 0.45);
      if (n !== this.tk) {
        this.tk = n;
        if (this.rt > 0.7) game.audio.sfx('tick');
      }
      if (this.rt >= 2) this._fire(game);
    } else if (this.phase === 'ride') {
      want = this.aim;
      this.ft += dt;
      if (this.ft >= this.path.T) {
        this.ft = this.path.T;
        game.audio.sfx('bounce');
        game.particles.burst({ pos: this.to, colors: [0xffffff, 0xffe066, this.o.color], count: 34, speed: 7, up: 0.3, radius: 1, size: 0.2, life: 0.8 });
        this.finish(game, this.to);
      }
    } else if (this.phase === 'board') want = 1.35;
    this.elev += clamp(want - this.elev, -dt * 1.6, dt * 1.6);
    this.kick = Math.max(0, (this.kick ?? 0) - dt * 3);
    this.barrel.rotation.x = -this.elev;
    this.barrel.scale.z = 1 - this.kick * 0.25;
  }
  _fire(game) {
    this.fired = true;
    this.ft = 0;
    this.kick = 1;
    this.spark.visible = false;
    this.elev = this.aim;
    game.audio.sfx('cannon');
    game.camera.shake = 0.6;
    game.player.model.emote?.('wheee');
    const p = this.path.at(0, _p);
    game.particles.burst({ pos: p, colors: [0xffffff, 0xf0e8ff, 0xffe9c8], count: 46, speed: 9, radius: 0.6, size: 0.42, grow: 1, gravity: 1, drag: 3, life: 1 });
    game.particles.burst({ pos: p, colors: [0xffe066, 0xff9a3c], count: 24, speed: 14, size: 0.18, glow: 2, life: 0.5 });
  }
  onLeave() {
    this.spark.visible = false;
    this.fired = false;
  }
  seat() {
    if (this.fired) {
      const t = Math.min(this.ft, this.path.T);
      this.path.at(t, this.seatP);
      this.path.velAt(t, _p).normalize();
      lookQuat(this.seatQ, _p.clone(), Math.abs(_p.y) > 0.98 ? V(Math.sin(this.ry), 0, Math.cos(this.ry)) : UP);
      const spin = clamp((t / this.path.T - 0.25) / 0.5);
      this.seatQ.multiply(_q.setFromAxisAngle(V(1, 0, 0), ease(spin) * TAU));
      return;
    }
    _q.setFromEuler(_e.set(-this.elev, 0, 0));
    this.seatP.set(0, 0.35, 1.75).applyQuaternion(_q);
    this.seatP.y += this.pivY;
    this.world(this.seatP.x, this.seatP.y, this.seatP.z, this.seatP);
    this.seatQ.setFromAxisAngle(UP, this.ry);
  }
  look(dt, t, game) {
    if (!this.m || !this.fired) return;
    if (this.phase === 'ride' && Math.random() < dt * 45) game.particles.burst({ pos: this.seatP, colors: PASTEL, count: 1, speed: 1, size: 0.2, gravity: -1, glow: 1.4, life: 1 });
    this.view.pitch = clamp(0.35 - clamp(this.vel.y / 40, -0.5, 0.5) * 0.5, 0.1, 0.7);
    this.view.dist = 15;
  }
}

// ───────────────── 열기구 ─────────────────
export class Balloon extends Ride {
  /** o:{h(올라갈 높이 22) 또는 top:[x,y,z], to:[x,y,z](꼭대기에서 내려 줄 바닥. 없으면 구경하고 내려온다), stay(5초), colors:[], basket, speed(4), coins} */
  constructor(b, o) {
    super(b, o, { label: '열기구', h: 22, stay: 5, speed: 4.2, colors: [0xff8fb4, 0xfff3e0, 0xffc25c, 0xfff3e0, 0x7fd0ff, 0xfff3e0], landmark: true, bonus: 8, boardR: 1.9, coins: 0, tip: '천천히 올라가면서 경치를 구경해 봐.' });
    o = this.o;
    const p = this.pos;
    this.a = p.clone();
    this.z = o.top ? V(...o.top) : o.to ? V(p.x + (o.to[0] - p.x) * 0.8, o.to[1] + 1.2, p.z + (o.to[2] - p.z) * 0.8) : V(p.x, p.y + o.h, p.z);
    // 바구니가 닿는 거리에서 멈추도록 착지점 쪽 2.6m 앞에 선다
    if (o.to && !o.top) {
      const d = V(p.x - o.to[0], 0, p.z - o.to[2]);
      const l = d.length() || 1;
      this.z.set(o.to[0] + (d.x / l) * Math.min(3.4, l), o.to[1] + 0.9, o.to[2] + (d.z / l) * Math.min(3.4, l));
    }
    this.ship = new THREE.Group();
    this.g.add(this.ship);
    const w = 0xc98b52;
    const env = gores([[0.75, 4.3], [1.5, 5.3], [2.75, 7.0], [3.35, 8.8], [3.2, 10.3], [2.3, 11.6], [1.05, 12.35], [0, 12.55]], 12, o.colors);
    const parts = [
      ...env,
      torus(3.38, 0.12, 5, 24, 0xffd45c).rotateX(Math.PI / 2).translate(0, 8.8, 0),
      torus(0.78, 0.1, 5, 14, 0xffd45c).rotateX(Math.PI / 2).translate(0, 4.3, 0),
      ...around(6, (a, i) => [place(i % 2 ? heart(0.55, 0.14, 0xff7a92) : starGeo(0.6, 0.14, 0xffe04a), { x: Math.sin(a) * 3.4, z: Math.cos(a) * 3.4, y: 8.8, ry: a })]),
      ...around(8, (a) => [rod([Math.sin(a) * 1.12, 1.5, Math.cos(a) * 1.12], [Math.sin(a) * 0.78, 4.35, Math.cos(a) * 0.78], 0.035, 0xf4e8d0, 4)]),
      ...(o.basket ? [o.basket] : [
        lathe([[0, 0.02], [0.95, 0], [1.08, 0.35], [1.16, 1.15], [1.24, 1.3], [1.24, 1.42], [1.02, 1.42], [0.96, 0.32], [0, 0.3]], 12, w, { jitter: 0.09 }),
        torus(1.13, 0.13, 6, 16, 0xffd45c).rotateX(Math.PI / 2).translate(0, 1.4, 0),
        torus(1.12, 0.06, 5, 16, 0xa9713f).rotateX(Math.PI / 2).translate(0, 0.62, 0),
        ...around(6, (a, i) => [place(ball(0.2, 0.32, 0.2, i % 2 ? 0xffe9c8 : 0xffb454), { x: Math.sin(a + 0.4) * 1.3, z: Math.cos(a + 0.4) * 1.3, y: 0.85 })]),
      ]),
      cyl(0.25, 0.32, 0.35, 8, 0x8a86a0).translate(0, 3.1, 0),
    ];
    this.body(parts, { to: this.ship });
    this.flame = this.body([cone(0.26, 0.9, 6, 0xffb03a).translate(0, 3.45, 0), cone(0.14, 0.6, 6, 0xfff0a0).translate(0, 3.45, 0)], { to: this.ship, mat: 'glow', cast: false });
    this.body([...plinth(2, 0.22, 0xffe9c8, 0xc9a6e8, 16), ...around(3, (a) => [place(cyl(0.12, 0.16, 0.6, 6, 0xffd45c), { x: Math.sin(a) * 2.3, z: Math.cos(a) * 2.3 })])]);
    this.solid(cyl(2.7, 2.9, 0.12, 16, 0));
    this.solid(cyl(2, 2, 0.17, 16, 0));
    this.k = 0;
    this.y0 = 0.25;
    this.travel = this.a.distanceTo(this.z) / o.speed + 1.5;
    this.duration = o.to ? this.travel + 3 : this.travel * 2 + o.stay + 3;
    this.pad(this.world(0, 0.17, 2.0));
    this.view = { ...this.view, dist: 17, pitch: 0.18, rate: 0.8, ...o.cam };
    this.reach(this.a.distanceTo(this.z) + 14);
    for (let i = 0; i < o.coins; i++) {
      const e = ease((i + 1) / (o.coins + 1));
      const a = i * 0.9;
      b.coin(lerp(this.a.x, this.z.x, e) + Math.sin(a) * 1.9, lerp(this.a.y, this.z.y, e) + 1.2, lerp(this.a.z, this.z.z, e) + Math.cos(a) * 1.9);
    }
    this.mode = 'wait';
    this._place();
  }
  hitPad(p, extra = 0) {
    if (this._inside(p, this.pos, 2.4 + extra)) return this.pads[0];
    return super.hitPad(p, extra);
  }
  ready() {
    return this.k <= 0.001;
  }
  padOn() {
    return this.k <= 0.001;
  }
  _at(out) {
    const e = ease(this.k);
    out.lerpVectors(this.a, this.z, e);
    // 땅에서 먼저 떠오른 뒤 옆으로 간다
    out.x = lerp(this.a.x, this.z.x, ease(clamp((this.k - 0.15) / 0.85)));
    out.z = lerp(this.a.z, this.z.z, ease(clamp((this.k - 0.15) / 0.85)));
    out.y += this.y0 + Math.sin(this.level.time * 1.3) * 0.1 * Math.min(1, 0.3 + this.k * 4);
    return out;
  }
  _place() {
    this.g.worldToLocal(this._at(this.ship.position));
    this.ship.rotation.set(Math.sin(this.level.time * 0.9) * 0.025, 0, Math.cos(this.level.time * 0.7) * 0.025);
  }
  onRide(game) {
    this.mode = 'up';
    game.audio.sfx('ignite');
  }
  move(dt, game) {
    const riding = this.phase === 'ride';
    if (this.mode === 'up') {
      this.k = Math.min(1, this.k + dt / this.travel);
      if (riding && (this.burnT = (this.burnT ?? 0) - dt) <= 0) {
        this.burnT = 2.6;
        game.audio.sfx('whoosh', { v: 0.4 });
      }
      if (this.k >= 1) {
        this.mode = 'top';
        this.wait = this.o.stay;
        if (riding) {
          if (this.o.to) this.finish(game, V(...this.o.to));
          else game.toast('와, 구름이랑 인사할 수 있겠다!');
        }
      }
      if (!this.m && this.k < 0.9) this.mode = 'down';
    } else if (this.mode === 'top') {
      this.wait -= dt;
      if (this.wait <= 0 || (!this.m && this.phase === 'idle')) this.mode = 'down';
    } else if (this.mode === 'down') {
      this.k = Math.max(0, this.k - dt / (this.travel * (this.m ? 0.85 : 0.5)));
      if (this.k <= 0) {
        this.mode = 'wait';
        if (riding) this.finish(game);
      }
    }
    this._place();
  }
  seat() {
    this._at(this.seatP);
    this.seatP.y += 1.45;
    this.seatQ.setFromAxisAngle(UP, this.ry);
  }
  jumpVel(out) {
    return out.set(this.vel.x, 11, this.vel.z);
  }
  look(dt, t) {
    this.flame.scale.set(1, (this.mode === 'up' ? 1.15 : 0.45) + Math.sin(t * 17) * 0.14, 1);
    this.flame.position.y = 3.45 * (1 - this.flame.scale.y);
  }
}
