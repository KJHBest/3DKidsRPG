// 빙글빙글 도는 기구: 대관람차, 회전목마, 회전 그네, 찻잔
import { THREE, LP, V, UP, TAU, clamp, lerp, ease, damp, approach, localInput, rod, ball, bulb, bulbMat, bunting, starGeo, heart, lathe, around, Swarm, PASTEL } from './util.js';
import { Ride } from './base.js';
import { ANIMALS } from './animals.js';

const { place, merge, box, cyl, bevelBox, torus } = LP;
const _p = V();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const Y = (a) => _q.setFromAxisAngle(UP, a);

/** 계단 두 단이 둘린 둥근 받침 (윗면 y=h) */
export function plinth(r, h, top, side, n = 20) {
  return [
    cyl(r, r, 0.14, n, top, { jitter: 0.03 }).translate(0, h - 0.14, 0),
    cyl(r - 0.08, r + 0.05, h - 0.12, n, side).translate(0, 0, 0),
    cyl(r + 0.75, r + 0.9, h * 0.5, n, top, { jitter: 0.03 }),
  ];
}
/** 줄무늬 지붕 */
export function canopy(r, h, colors, n = 12, y = 0, lip = 0.55) {
  const parts = [];
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * TAU;
    const a1 = ((i + 1) / n) * TAU;
    const c = colors[i % colors.length];
    const g = new THREE.BufferGeometry();
    const P = (a, k, yy) => [Math.sin(a) * r * k, yy, Math.cos(a) * r * k];
    const m0 = P(a0, 0.55, y + h * 0.58);
    const m1 = P(a1, 0.55, y + h * 0.58);
    const e0 = P(a0, 1, y);
    const e1 = P(a1, 1, y);
    const d0 = P(a0, 1.02, y - lip);
    const d1 = P(a1, 1.02, y - lip);
    const dm = P((a0 + a1) / 2, 1.02, y - lip * 1.5);
    const top = [0, y + h, 0];
    const under = [0, y + 0.1, 0];
    g.setAttribute('position', new THREE.Float32BufferAttribute([top, m0, m1, m0, e0, e1, m0, e1, m1, e0, d0, d1, e0, d1, e1, d0, dm, d1, d1, d0, e0, d1, e0, e1, d1, dm, d0, under, e1, e0].flat(), 3));
    parts.push(LP.paint(g, c, { jitter: 0.03, seed: i }));
  }
  return parts;
}

// ───────────────── 대관람차 ─────────────────
export class FerrisWheel extends Ride {
  /** o:{r(바퀴 반지름 11), n(칸 수 10), period(한 바퀴 초 34), color, trim, cabin(geo: 매다는 점이 원점, 바닥 y=-2.4), cabins:[색], stand:true(칸 지붕에 설 수 있음)} */
  constructor(b, o) {
    super(b, o, { label: '대관람차', r: 11, n: 10, period: 34, color: 0xff8fb8, trim: 0xffe27a, frame: 0xf4efff, landmark: true, boardR: 1.9, bonus: 12, stand: true, tip: '꼭대기에 올라가면 멀리까지 보여!' });
    o = this.o;
    const { r, n } = o;
    this.hub = r + 3.5;
    const deckH = 0.9;
    // 받침과 다리
    const st = [];
    for (const z of [-1, 1]) {
      for (const x of [-1, 1]) st.push(rod([x * r * 0.46, 0, z * 3.1], [x * 0.25, this.hub, z * 1.75], [0.42, 0.26], o.frame, 8));
      st.push(rod([-r * 0.27, this.hub * 0.42, z * 2.55], [r * 0.27, this.hub * 0.42, z * 2.55], 0.17, o.color, 7));
      st.push(place(cyl(0.95, 0.95, 0.4, 14, o.trim).rotateX(Math.PI / 2), { y: this.hub, z: z * 1.95 - (z > 0 ? 0.2 : -0.2) + (z < 0 ? -0.4 : 0) }));
      for (const x of [-1, 1]) st.push(place(cyl(0.9, 1.1, 0.5, 8, 0xc9b8e8), { x: x * r * 0.46, z: z * 3.1 }));
    }
    st.push(rod([0, this.hub, -2.1], [0, this.hub, 2.1], 0.34, 0xc9b8e8, 9));
    st.push(place(starGeo(0.7, 0.3, 0xffe04a), { y: this.hub, z: 2.35 }), place(starGeo(0.7, 0.3, 0xffe04a), { y: this.hub, z: -2.35 }));
    // 승강장: 바퀴 앞쪽(+Z)
    st.push(bevelBox(6.4, deckH, 3.2, 0.1, 0xffe9c8).translate(0, 0, 3.4), box(6.5, 0.16, 3.3, o.color).translate(0, deckH - 0.3, 3.4));
    st.push(place(box(3.4, 0.2, 2.3, 0xffd9a0).translate(0, -0.2, 1.15), { y: deckH, z: 5, rx: Math.atan2(deckH, 2.1) }));
    for (const x of [-3, 3]) for (const z of [2, 4.8]) st.push(place(cyl(0.07, 0.09, 1.4, 5, 0xffffff), { x, y: deckH, z }), ball(0.15, 0.15, 0.15, o.trim).translate(x, deckH + 1.45, z));
    st.push(...bunting([-3, deckH + 1.3, 2], [-3, deckH + 1.3, 4.8], 5, PASTEL, 0.36), ...bunting([3, deckH + 1.3, 2], [3, deckH + 1.3, 4.8], 5, PASTEL, 0.36));
    this.body(st);
    this.solid(box(6.4, deckH, 3.2, 0).translate(0, 0, 3.4));
    this.solid(place(box(3.4, 0.2, 2.3, 0).translate(0, -0.2, 1.15), { y: deckH, z: 5, rx: Math.atan2(deckH, 2.1) }));
    for (const x of [-1, 1]) for (const z of [-1, 1]) this.post(x * r * 0.46, z * 3.1, 0.6, 3);
    // 바퀴
    this.wheel = new THREE.Group();
    this.wheel.position.y = this.hub;
    this.g.add(this.wheel);
    const w = [];
    const bulbs = [];
    for (const z of [-1.25, 1.25]) {
      w.push(torus(r, 0.17, 6, n * 4, o.color).translate(0, 0, z), torus(r * 0.62, 0.11, 5, n * 3, o.trim).translate(0, 0, z), torus(1.2, 0.2, 6, 16, o.trim).translate(0, 0, z));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        const a2 = ((i + 0.5) / n) * TAU;
        const c = PASTEL[i % 6];
        w.push(rod([Math.cos(a) * 1.1, Math.sin(a) * 1.1, z], [Math.cos(a) * r, Math.sin(a) * r, z], 0.1, o.frame, 5));
        w.push(rod([Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, z], [Math.cos(a2) * r, Math.sin(a2) * r, z], 0.06, c, 4), rod([Math.cos(a + TAU / n) * r * 0.62, Math.sin(a + TAU / n) * r * 0.62, z], [Math.cos(a2) * r, Math.sin(a2) * r, z], 0.06, c, 4));
      }
      for (let i = 0; i < n * 3; i++) {
        const a = (i / (n * 3)) * TAU;
        bulbs.push(bulb(Math.cos(a) * (r + 0.2), Math.sin(a) * (r + 0.2), z * 1.08, i % 3 ? 0xfff0b0 : PASTEL[(i / 3) % 6 | 0], 0.16));
      }
    }
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      w.push(rod([Math.cos(a) * r, Math.sin(a) * r, -1.4], [Math.cos(a) * r, Math.sin(a) * r, 1.4], 0.12, 0xc9b8e8, 6));
    }
    this.body(w, { to: this.wheel });
    this.body(bulbs, { to: this.wheel, mat: bulbMat(), cast: false });
    // 칸
    const cab = o.cabin ?? FerrisWheel.cabin();
    this.cabs = new Swarm(this.g, cab, n);
    if (!o.cabin || o.cabins) this.cabs.tint(o.cabins ?? [0xffc2d6, 0xffdcae, 0xfff2b8, 0xc8f2cc, 0xbfe6ff, 0xdccfff]);
    this.roofs = [];
    if (o.stand) {
      for (let i = 0; i < n; i++) {
        const a = new THREE.Object3D();
        this.g.add(a);
        this.roofs.push({ a, c: this.level.physics.addDynamic(new THREE.CylinderGeometry(1.05, 1.25, 0.3, 8).translate(0, -0.25, 0), a, { entity: this, ghost: true }) });
      }
    }
    this.w = TAU / o.period;
    this.a = 0;
    this.sp = this.w;
    this.pad(this.world(0, deckH, 3.7));
    this.view.dist = o.cam?.dist ?? 13;
    this.reach(r * 2 + 6);
    this.pos = this.world(0, 0, 0);
    this.duration = o.period + 5;
    this._place();
  }
  /** 기본 칸: 동글동글한 컵 모양 */
  static cabin() {
    const w = 0xffffff;
    return merge([
      lathe([[1.18, 0], [1.1, 0.16], [0.6, 0.42], [0, 0.5]], 10, 0xff9dbd).translate(0, -0.55, 0),
      ...around(5, (a) => [rod([Math.sin(a) * 0.96, -1.75, Math.cos(a) * 0.96], [Math.sin(a) * 1.02, -0.5, Math.cos(a) * 1.02], 0.06, w, 5)], 0.63),
      lathe([[0, -0.1], [0.72, 0], [1.02, 0.2], [1.12, 0.72], [1.18, 0.82], [1.02, 0.82], [0.92, 0.3], [0, 0.26]], 10, w).translate(0, -2.55, 0),
      torus(1.12, 0.09, 5, 14, 0xffd45c).rotateX(Math.PI / 2).translate(0, -1.74, 0),
      place(heart(0.34, 0.14, 0xff7a9c), { y: -2.12, z: 1.08 }),
      place(heart(0.34, 0.14, 0xff7a9c), { y: -2.12, z: -1.08 }),
      cyl(0.09, 0.09, 0.5, 6, 0xffd45c).translate(0, -0.2, 0),
    ]);
  }
  _cab(i, out) {
    const a = this.a + (i / this.o.n) * TAU;
    return out.set(Math.sin(a) * this.o.r, this.hub - Math.cos(a) * this.o.r, 0);
  }
  _place() {
    this.wheel.rotation.z = this.a;
    const sway = Math.sin(this.level.time * 1.3) * 0.03;
    for (let i = 0; i < this.o.n; i++) {
      this._cab(i, _p);
      this.cabs.set(i, _p, _q.setFromEuler(_e.set(0, 0, sway * (i % 2 ? 1 : -1))));
      if (this.roofs[i]) this.roofs[i].a.position.copy(_p);
    }
    this.cabs.done();
  }
  /** 가장 아래에 가까운 칸 */
  _nearest() {
    let best = 0;
    let d = 9;
    for (let i = 0; i < this.o.n; i++) {
      const a = Math.atan2(Math.sin(this.a + (i / this.o.n) * TAU), Math.cos(this.a + (i / this.o.n) * TAU));
      if (Math.abs(a) < d) {
        d = Math.abs(a);
        best = i;
      }
    }
    return { i: best, d };
  }
  ready() {
    return this._nearest().d < (TAU / this.o.n) * 0.42;
  }
  onBoard() {
    this.i = this._nearest().i;
    this.gone = 0;
    this.topped = false;
  }
  move(dt, game) {
    // 손님이 오르내릴 때는 멈추고, 꼭대기에서는 천천히
    let want = this.w;
    if (this.phase === 'board' || this.phase === 'leave') want = 0;
    if (this.phase === 'ride') {
      const high = -Math.cos(this.a + (this.i / this.o.n) * TAU);
      if (high > 0.93) want = this.w * 0.42;
      if (high > 0.97 && !this.topped) {
        this.topped = true;
        game.toast('꼭대기야! 세상이 한눈에 보여!');
        game.audio.sfx('zone');
        game.player.model.emote?.('happy');
        this.o.onTop?.(game, this);
      }
    }
    this.sp = approach(this.sp, want, dt * 0.35);
    if (this.phase === 'board' || this.phase === 'leave') this.sp = 0;
    this.a += this.sp * dt;
    if (this.phase === 'ride') {
      this.gone += this.sp * dt;
      if (this.gone > TAU - 0.5 && Math.cos(this.a + (this.i / this.o.n) * TAU) > 0.9995) this.finish(game);
      else if (this.gone > TAU + 0.1) this.finish(game);
    }
    this._place();
  }
  seat() {
    this._cab(this.i, this.seatP);
    this.seatP.y += -2.28 + 0.55;
    this.world(this.seatP.x, this.seatP.y, this.seatP.z, this.seatP);
    this.seatQ.setFromAxisAngle(UP, this.ry);
  }
  look() {
    if (!this.m) return;
    const high = clamp(-Math.cos(this.a + (this.i / this.o.n) * TAU));
    this.view.yaw = this.o.cam?.yaw ?? this.ry + 0.35;
    this.view.rate = 0.9;
    this.view.dist = lerp(this.o.cam?.dist ?? 12, 17, high);
    this.view.pitch = lerp(0.25, 0.32, high);
  }
}

// ───────────────── 회전목마 ─────────────────
export class Carousel extends Ride {
  /** o:{r(4.8), n(동물 수 8), animals:['horse','unicorn',...] 또는 [geo], laps(3), colors:[지붕 두 색], trim} */
  constructor(b, o) {
    super(b, o, { label: '회전목마', r: 4.8, n: 8, animals: ['horse', 'unicorn'], laps: 3, colors: [0xff86b0, 0xfff3e0], trim: 0xffd45c, floor: 0xffe9c8, landmark: false, bonus: 10, tip: '빙글빙글! 동물 친구와 함께 돌아보자.' });
    o = this.o;
    const { r } = o;
    this.top = 0.55;
    this.body([...plinth(r + 0.35, this.top - 0.06, o.floor, 0xc9a6e8, 24)]);
    this.solid(cyl(r + 1.05, r + 1.2, 0.26, 24, 0));
    this.spin = new THREE.Group();
    this.g.add(this.spin);
    const H = 4.7;
    const sp = [
      cyl(r, r, 0.12, 24, 0xfff6e4, { jitter: 0.04 }).translate(0, this.top - 0.06, 0),
      ...[1.6, r - 0.25].map((q) => torus(q, 0.06, 4, 28, o.trim).rotateX(Math.PI / 2).translate(0, this.top + 0.07, 0)),
      cyl(1.05, 1.2, H, 12, o.colors[0], { top: o.colors[1], topMix: 0.5 }).translate(0, this.top, 0),
      ...[0.9, 2.4, 3.9].map((y) => cyl(1.3, 1.3, 0.22, 12, o.trim).translate(0, this.top + y, 0)),
      ...around(6, (a, i) => [place(heart(0.36, 0.14, PASTEL[i % 6]), { x: Math.sin(a) * 1.18, z: Math.cos(a) * 1.18, y: this.top + 1.7, ry: a }), place(starGeo(0.32, 0.12, 0xffe88a), { x: Math.sin(a + 0.5) * 1.16, z: Math.cos(a + 0.5) * 1.16, y: this.top + 3.2, ry: a + 0.5 })]),
      ...canopy(r + 0.75, 2.0, o.colors, 16, this.top + H, 0.62),
      lathe([[0.6, 0], [0.7, 0.3], [0.2, 0.6], [0.3, 0.85], [0, 1.2]], 8, o.trim).translate(0, this.top + H + 1.85, 0),
      place(starGeo(0.55, 0.2, 0xffe04a), { y: this.top + H + 3.55 }),
    ];
    this.body(sp, { to: this.spin });
    const bulbs = around(24, (a, i) => [bulb(Math.sin(a) * (r + 0.82), this.top + H + 0.03, Math.cos(a) * (r + 0.82), PASTEL[i % 6], 0.14)]);
    bulbs.push(...around(12, (a) => [bulb(Math.sin(a) * 1.36, this.top + 2.5, Math.cos(a) * 1.36, 0xfff0b0, 0.1), bulb(Math.sin(a) * 1.36, this.top + 4, Math.cos(a) * 1.36, 0xfff0b0, 0.1)]));
    this.body(bulbs, { to: this.spin, mat: bulbMat(), cast: false });
    this.floor = this.level.physics.addDynamic(new THREE.CylinderGeometry(r + 0.05, r + 0.05, 0.3, 24).translate(0, this.top - 0.15, 0), this.spin, { entity: this });
    this.post(0, 0, 1.3, H);
    // 동물: 종류마다 인스턴스 하나
    const kinds = o.animals.map((k) => (typeof k === 'string' ? ANIMALS[k](o) : { geo: k, seat: k.userData?.seat ?? 1.25 }));
    this.beasts = [];
    const per = kinds.map(() => 0);
    for (let i = 0; i < o.n; i++) per[i % kinds.length]++;
    this.swarms = kinds.map((k, j) => new Swarm(this.spin, merge([k.geo, cyl(0.05, 0.05, H, 6, o.trim).translate(0, -1.6, k.pole ?? 0.35)]), per[j]));
    const idx = kinds.map(() => 0);
    const R = [r * 0.76];
    for (let i = 0; i < o.n; i++) {
      const k = i % kinds.length;
      this.beasts.push({ k, j: idx[k]++, a: (i / o.n) * TAU, r: R[0], ph: i * 2.2, seat: kinds[k].seat, p: V(), q: new THREE.Quaternion() });
    }
    this.a = 0;
    this.sp = 0.25;
    this.full = TAU * o.laps;
    this.pad(this.world(0, 0.26, r + 1.5));
    this.view = { ...this.view, dist: 14.5, pitch: 0.24, rate: 1, focus: this.world(0, 2.3, 0), ...o.cam };
    this.reach(r + 3);
    this.duration = 8 + this.full / 0.85;
    this._place();
  }
  _place() {
    this.spin.rotation.y = this.a;
    for (const e of this.beasts) {
      const y = this.top + 0.75 + Math.sin(this.a * 3 + e.ph) * 0.34;
      e.p.set(Math.sin(e.a) * e.r, y, Math.cos(e.a) * e.r);
      e.q.setFromEuler(_e.set(-Math.cos(this.a * 3 + e.ph) * 0.1, e.a + Math.PI / 2, 0, 'YXZ'));
      this.swarms[e.k].set(e.j, e.p, e.q);
    }
    for (const s of this.swarms) s.done();
  }
  hitPad(p, extra = 0) {
    // 원판 가까이 어디서든 탈 수 있다
    const d = Math.hypot(p.pos.x - this.pos.x, p.pos.z - this.pos.z);
    const dy = p.pos.y - p.radius - this.pos.y;
    if (d < this.o.r + 0.35 + extra * 2 && dy > -1 && dy < 2.4) return this.pads[0];
    return super.hitPad(p, extra);
  }
  onBoard(game) {
    const p = game.player.pos;
    let best = null;
    let d = 1e9;
    for (const e of this.beasts) {
      const w = this.spin.localToWorld(_p.copy(e.p));
      const q = w.distanceTo(p);
      if (q < d) {
        d = q;
        best = e;
      }
    }
    this.e = best;
    this.gone = 0;
    // 탄 자리에서 바깥으로 내린다
    const a = Math.atan2(p.x - this.pos.x, p.z - this.pos.z);
    this.outAt = V(this.pos.x + Math.sin(a) * (this.o.r + 2.4), this.pos.y, this.pos.z + Math.cos(a) * (this.o.r + 2.4));
  }
  exitSpot() {
    return super.exitSpot(this.outAt);
  }
  move(dt, game) {
    let want = 0.25;
    if (this.phase === 'board' || this.phase === 'leave') want = 0;
    if (this.phase === 'ride') {
      const left = this.full - this.gone;
      want = Math.min(0.95, 0.12 + Math.sqrt(2 * 0.35 * Math.max(0, left)));
      this.noteT = (this.noteT ?? 0) - dt;
      if (this.noteT <= 0) {
        this.noteT = 0.36;
        this.note = ((this.note ?? -1) + 1) % 16;
        game.audio.sfx('note', { n: [0, 4, 7, 4, 9, 7, 4, 7, 5, 9, 12, 9, 7, 4, 2, 4][this.note], v: 0.5 });
      }
    }
    this.sp = approach(this.sp, want, dt * 0.5);
    this.a += this.sp * dt;
    if (this.phase === 'ride') {
      this.gone += this.sp * dt;
      if (this.gone >= this.full) this.finish(game);
    }
    this._place();
  }
  seat() {
    const e = this.e;
    this.spin.rotation.y = this.a;
    this.seatP.set(0, e.seat + 0.42, 0).applyQuaternion(e.q).add(e.p).applyAxisAngle(UP, this.a);
    this.world(this.seatP.x, this.seatP.y, this.seatP.z, this.seatP);
    this.seatQ.setFromAxisAngle(UP, this.a + this.ry).multiply(e.q);
  }
}

// ───────────────── 회전 그네 ─────────────────
export class SwingRide extends Ride {
  /** o:{r(의자 매단 반지름 4.6), n(10), h(높이 9), chain(4.6), time(16초), colors, trim, chair(geo: 매단 점이 원점)} */
  constructor(b, o) {
    super(b, o, { label: '회전 그네', r: 4.6, n: 10, h: 9, chain: 4.6, time: 16, colors: [0x6fc8ff, 0xfff3e0], trim: 0xffd45c, landmark: true, bonus: 10, tip: '빠르게 돌면 의자가 하늘로 떠올라!' });
    o = this.o;
    const { r, h, n } = o;
    this.body([
      ...plinth(3, 0.55, 0xffe9c8, 0xc9a6e8, 18),
      cyl(0.75, 1.15, h - 0.6, 12, 0xffffff, { top: o.colors[0], topMix: 0.5 }).translate(0, 0.5, 0),
      ...[1.2, 3.2, 5.2].map((y, i) => cyl(1.25 - i * 0.12, 1.3 - i * 0.12, 0.3, 12, o.trim).translate(0, y, 0)),
      ...around(6, (a, i) => [place(starGeo(0.42, 0.14, PASTEL[i]), { x: Math.sin(a) * 1.1, z: Math.cos(a) * 1.1, y: 2.4, ry: a })]),
    ]);
    this.solid(cyl(3.75, 3.9, 0.28, 18, 0));
    this.solid(cyl(3, 3, 0.55, 18, 0));
    this.post(0, 0, 1.3, 6);
    this.spin = new THREE.Group();
    this.g.add(this.spin);
    const R = r + 0.9;
    this.body(
      [
        ...canopy(R, 1.9, o.colors, 16, 0.35, 0.7),
        cyl(R * 0.98, R * 0.7, 0.35, 20, 0xfff3e0),
        cyl(R * 0.7, 0.9, 1.0, 14, o.colors[0]).translate(0, -1.0, 0),
        torus(R, 0.13, 5, 28, o.trim).rotateX(Math.PI / 2).translate(0, 0.32, 0),
        lathe([[0.5, 0], [0.65, 0.3], [0.2, 0.6], [0, 1.1]], 8, o.trim).translate(0, 2.15, 0),
      ],
      { to: this.spin },
    );
    this.body([...around(24, (a, i) => [bulb(Math.sin(a) * (R + 0.12), 0.3, Math.cos(a) * (R + 0.12), PASTEL[i % 6], 0.15)]), ...around(10, (a) => [bulb(Math.sin(a) * R * 0.72, -0.12, Math.cos(a) * R * 0.72, 0xfff0b0, 0.12)])], { to: this.spin, mat: bulbMat(), cast: false });
    const L = o.chain;
    const chair =
      o.chair ??
      merge([
        ...[-0.42, 0.42].flatMap((x) => [rod([x * 0.4, 0, 0], [x, -L + 0.75, 0.05], 0.025, 0xe8e2f4, 3)]),
        ...[-0.42, 0.42].flatMap((x) => [rod([x, -L + 0.75, 0.3], [x, -L + 0.75, -0.42], 0.045, o.trim, 5), rod([x, -L, 0.3], [x, -L + 0.75, 0.3], 0.04, o.trim, 4), rod([x, -L + 0.75, 0.05], [x, -L, -0.4], 0.04, o.trim, 4)]),
        bevelBox(1.0, 0.14, 0.85, 0.05, 0xffffff).translate(0, -L - 0.08, 0),
        place(bevelBox(1.0, 0.7, 0.14, 0.05, 0xffffff), { y: -L, z: -0.42, rx: -0.15 }),
      ]);
    this.chairs = new Swarm(this.spin, chair, n);
    this.chairs.tint(o.chairs ?? [0xff9dbd, 0xffcf90, 0xfff09a, 0xa8ecb0, 0xa3d8ff, 0xcdbcff]);
    this.a = 0;
    this.sp = 0;
    this.f = 0.05;
    this.i = 0;
    this.pad(this.world(0, 0.28, 3.4 + 1.1));
    this.pads[0].exit = this.world(0, 0, 8.4);
    this.view = { ...this.view, dist: 19, pitch: 0.16, rate: 1, focus: this.world(0, 4.4, 0), ...o.cam };
    this.reach(R + L + 3);
    this.duration = o.time + 9;
    this._place();
  }
  hitPad(p, extra = 0) {
    const d = Math.hypot(p.pos.x - this.pos.x, p.pos.z - this.pos.z);
    const dy = p.pos.y - p.radius - this.pos.y;
    if (d < 4.7 + extra * 2 && dy > -1 && dy < 2) return this.pads[0];
    return super.hitPad(p, extra);
  }
  get lift() {
    return ease(clamp((this.sp - 0.2) / 1.3)) * 2.2;
  }
  _chair(i, p, q) {
    const a = (i / this.o.n) * TAU;
    p.set(Math.sin(a) * this.o.r, 0, Math.cos(a) * this.o.r);
    q.setFromEuler(_e.set(0, a + Math.PI / 2, 0, 'YXZ'));
    // 바깥으로 벌어지는 각도
    return q.premultiply(new THREE.Quaternion().setFromAxisAngle(V(Math.cos(a), 0, -Math.sin(a)), -this.f));
  }
  _place() {
    this.spin.position.y = this.o.h + this.lift - 0.4;
    this.spin.rotation.set(Math.sin(this.a) * 0.045 * clamp(this.sp), this.a, Math.cos(this.a) * 0.045 * clamp(this.sp));
    for (let i = 0; i < this.o.n; i++) {
      this._chair(i, _p, _q);
      this.chairs.set(i, _p, _q);
    }
    this.chairs.done();
  }
  onBoard(game) {
    const p = game.player.pos;
    const want = Math.atan2(p.x - this.pos.x, p.z - this.pos.z) - this.ry - this.a;
    this.i = (Math.round((want / TAU) * this.o.n) % this.o.n + this.o.n) % this.o.n;
    this.rt = 0;
  }
  move(dt, game) {
    let want = 0;
    if (this.phase === 'ride') {
      this.rt += dt;
      const T = this.o.time;
      want = this.rt < T ? 1.65 : 0;
      if (this.rt < T && (this.wT = (this.wT ?? 0) - dt) <= 0) {
        this.wT = 1.9;
        game.audio.sfx('whoosh');
      }
      if (this.rt >= T && this.sp < 0.05 && this.f < 0.16) this.finish(game);
    } else if (!this.m) want = 0.12;
    this.sp = approach(this.sp, want, dt * (want ? 0.42 : 0.5));
    this.a += this.sp * dt;
    // 원심력 ω²(r+L·sinφ)/g 로 벌어진다
    const out = Math.atan((this.sp ** 2 * (this.o.r + this.o.chain * Math.sin(this.f))) / 9.5);
    this.f += (Math.min(out, 1.15) + 0.03 - this.f) * damp(1.8, dt);
    this._place();
  }
  seat() {
    this.spin.updateMatrixWorld(true);
    this._chair(this.i, _p, this.seatQ);
    this.seatP.set(0, -this.o.chain + 0.62, 0.02).applyQuaternion(this.seatQ).add(_p);
    this.spin.localToWorld(this.seatP);
    this.seatQ.premultiply(this.spin.getWorldQuaternion(_q));
  }
}

// ───────────────── 찻잔 ─────────────────
export class Teacups extends Ride {
  /** o:{n(5), r(원판 6), time(18초), colors:[찻잔 색], floor} */
  constructor(b, o) {
    super(b, o, { label: '빙글빙글 찻잔', n: 5, r: 6, time: 18, colors: [0xffb3cb, 0xffd9a0, 0xb8f0c0, 0xaedcff, 0xd6c4ff], floor: 0xfff0d8, trim: 0xffd45c, landmark: false, bonus: 10, tip: '왼쪽이나 오른쪽을 꾹 누르면 찻잔이 더 빨리 돌아!' });
    o = this.o;
    const { r, n } = o;
    this.top = 0.4;
    this.body(plinth(r + 0.25, this.top - 0.05, 0xffe9c8, 0xc9a6e8, 28));
    this.solid(cyl(r + 1, r + 1.15, 0.19, 28, 0));
    this.spin = new THREE.Group();
    this.g.add(this.spin);
    this.body(
      [
        cyl(r, r, 0.1, 28, o.floor, { jitter: 0.03 }).translate(0, this.top - 0.05, 0),
        torus(r - 0.3, 0.07, 4, 32, o.trim).rotateX(Math.PI / 2).translate(0, this.top + 0.06, 0),
        ...around(n * 2, (a, i) => [place(starGeo(0.34, 0.05, PASTEL[i % 6]).rotateX(-Math.PI / 2), { x: Math.sin(a) * r * 0.32, z: Math.cos(a) * r * 0.32, y: this.top + 0.08 })]),
        // 가운데 큰 찻주전자
        ball(1.25, 1.05, 1.25, 0xffffff, 2, { top: 0xffd6e4 }).translate(0, this.top + 1.0, 0),
        lathe([[0.75, 0], [0.7, 0.14], [0.2, 0.32], [0, 0.34]], 12, 0xff8fb4).translate(0, this.top + 1.88, 0),
        ball(0.2, 0.2, 0.2, o.trim).translate(0, this.top + 2.35, 0),
        rod([0.95, this.top + 0.9, 0], [1.95, this.top + 1.75, 0], [0.3, 0.16], 0xffffff, 8),
        torus(0.55, 0.13, 6, 12, 0xffffff).translate(-1.4, this.top + 1.05, 0),
        place(heart(0.5, 0.2, 0xff7a9c), { y: this.top + 1.0, z: 1.2 }),
        place(heart(0.5, 0.2, 0xff7a9c), { y: this.top + 1.0, z: -1.2 }),
      ],
      { to: this.spin },
    );
    this.floorC = this.level.physics.addDynamic(new THREE.CylinderGeometry(r + 0.03, r + 0.03, 0.3, 24).translate(0, this.top - 0.15, 0), this.spin, { entity: this });
    this.post(0, 0, 1.2, 2.6);
    const cup = merge([
      lathe([[0, 0], [1.55, 0.05], [1.75, 0.2], [1.6, 0.22], [0.9, 0.14], [0, 0.14]], 14, 0xffffff),
      lathe([[0.7, 0.12], [1.05, 0.4], [1.3, 1.0], [1.38, 1.42], [1.24, 1.42], [1.12, 0.95], [0.86, 0.5], [0, 0.48]], 14, 0xffffff),
      torus(1.31, 0.07, 5, 18, o.trim).rotateX(Math.PI / 2).translate(0, 1.43, 0),
      place(torus(0.36, 0.1, 6, 10, 0xffffff), { x: 1.55, y: 0.9 }),
      cyl(0.12, 0.16, 0.55, 8, o.trim).translate(0, 0.48, 0),
      cyl(0.42, 0.42, 0.1, 12, o.trim).translate(0, 1.02, 0),
      ...around(4, (a) => [place(heart(0.22, 0.08, 0xff7a9c), { x: Math.sin(a + 0.78) * 1.3, z: Math.cos(a + 0.78) * 1.3, y: 0.98, ry: a + 0.78 })]),
    ]);
    this.cups = new Swarm(this.spin, cup, n);
    this.cups.tint(o.colors);
    this.cupA = Array.from({ length: n }, (_, i) => i * 1.3);
    this.a = 0;
    this.sp = 0.12;
    this.cs = 0.5;
    this.i = 0;
    this.pad(this.world(0, 0.19, r + 1.6));
    this.view = { ...this.view, dist: 15, pitch: 0.55, rate: 1, focus: this.world(0, 1.2, 0), ...o.cam };
    this.reach(r + 2);
    this.duration = o.time + 5;
    this._place();
  }
  hitPad(p, extra = 0) {
    const d = Math.hypot(p.pos.x - this.pos.x, p.pos.z - this.pos.z);
    const dy = p.pos.y - p.radius - this.pos.y;
    if (d < this.o.r + 0.3 + extra * 2 && dy > -1 && dy < 2.2) return this.pads[0];
    return super.hitPad(p, extra);
  }
  _cup(i, out) {
    const a = (i / this.o.n) * TAU;
    return out.set(Math.sin(a) * this.o.r * 0.64, this.top + 0.05, Math.cos(a) * this.o.r * 0.64);
  }
  _place() {
    this.spin.rotation.y = this.a;
    for (let i = 0; i < this.o.n; i++) this.cups.set(i, this._cup(i, _p), Y(this.cupA[i]));
    this.cups.done();
  }
  onBoard(game) {
    let d = 1e9;
    for (let i = 0; i < this.o.n; i++) {
      const q = this.spin.localToWorld(this._cup(i, _p)).distanceTo(game.player.pos);
      if (q < d) {
        d = q;
        this.i = i;
      }
    }
    const p = game.player.pos;
    const a = Math.atan2(p.x - this.pos.x, p.z - this.pos.z);
    this.outAt = V(this.pos.x + Math.sin(a) * (this.o.r + 2.3), this.pos.y, this.pos.z + Math.cos(a) * (this.o.r + 2.3));
    this.rt = 0;
    this.turns = 0;
    this.cs = 0.5;
  }
  exitSpot() {
    return super.exitSpot(this.outAt);
  }
  move(dt, game) {
    const riding = this.phase === 'ride';
    let want = riding ? 0.75 : this.m ? 0 : 0.12;
    let spin = riding ? 1.6 * Math.sign(this.cs || 1) : 0.4;
    if (riding) {
      this.rt += dt;
      const x = localInput(this.inp ?? { x: 0, z: 0 }, game.camera.yaw).x;
      if (Math.abs(x) > 0.3) spin = x * 9;
      const left = this.o.time - this.rt;
      if (left < 2.5) {
        want = 0;
        spin = 0;
      }
      this.turns += Math.abs(this.cs * dt) / TAU;
      if (Math.abs(this.cs) > 5) {
        if ((this.wT = (this.wT ?? 0) - dt) <= 0) {
          this.wT = 0.7;
          game.audio.sfx('spin');
          game.particles.burst({ pos: this.seatP, colors: PASTEL, count: 8, speed: 5, up: 0.7, size: 0.16, glow: 1.4, life: 0.8 });
        }
      }
      if (left <= 0) {
        const t = Math.round(this.turns);
        game.toast(t > 14 ? `어질어질! ${t}바퀴나 돌았어!` : `${t}바퀴 돌았어!`);
        this.finish(game);
      }
    }
    this.sp = approach(this.sp, want, dt * 0.6);
    this.cs = approach(this.cs, spin, dt * 6);
    this.a += this.sp * dt;
    for (let i = 0; i < this.o.n; i++) this.cupA[i] += (riding && i === this.i ? this.cs : this.sp * (i % 2 ? 3 : -2.4)) * dt;
    this._place();
  }
  seat() {
    this._cup(this.i, this.seatP);
    const c = this.cupA[this.i];
    this.seatP.x += Math.sin(c) * -0.55;
    this.seatP.z += Math.cos(c) * -0.55;
    this.seatP.y += 0.5 + 0.55;
    this.seatP.applyAxisAngle(UP, this.a);
    this.world(this.seatP.x, this.seatP.y, this.seatP.z, this.seatP);
    this.seatQ.setFromAxisAngle(UP, this.a + c + this.ry);
  }
}
