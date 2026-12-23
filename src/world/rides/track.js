// 레일·미끄럼틀·케이블이 함께 쓰는 "길": 제어점 → 같은 간격 표본(위치·위쪽·진행방향) + 단면 뽑기
import { THREE, LP, V, UP, TAU, clamp, lerp, deg, wrap, lookQuat, rotY } from './util.js';

const _a = V();
const _b = V();

/** 제어점 목록을 펼친다. 항목: [x,y,z] 또는 [x,y,z,{bank(도), loop(반지름), shift(고리 옆 이동), stop(이름)}] */
function expand(items, origin, heightAt, rise = 0) {
  const out = [];
  const pts = items.map((it) => {
    const [x, z] = rotY(it[0], it[2], origin.ry);
    const y = it[1] ?? (heightAt?.(x + origin.x, z + origin.z) ?? origin.y) + rise - origin.y;
    return { p: V(x + origin.x, y + origin.y, z + origin.z), o: it[3] ?? {} };
  });
  pts.forEach(({ p, o }, i) => {
    if (!o.loop) {
      out.push({ p, up: UP.clone(), bank: o.bank != null ? deg(o.bank) : null, o, loop: 0, src: i });
      return;
    }
    // 고리: 앞 점에서 들어오는 방향 그대로 한 바퀴 돌아 옆으로 shift 만큼 비켜 나온다
    const prev = pts[(i - 1 + pts.length) % pts.length].p;
    const d = _a.subVectors(p, prev).setY(0).normalize().clone();
    const side = V(d.z, 0, -d.x);
    const r = o.loop;
    const n = 12;
    for (let k = 0; k <= n; k++) {
      const a = (k / n) * TAU;
      const rr = r * (1 - 0.1 * (1 - Math.cos(a)) * 0.5);
      const q = p.clone().addScaledVector(d, Math.sin(a) * rr).addScaledVector(side, (o.shift ?? 3.4) * (k / n));
      q.y += r * (1 - Math.cos(a));
      const up = d.clone().multiplyScalar(-Math.sin(a)).setY(Math.cos(a));
      out.push({ p: q, up, bank: 0, o: {}, loop: k === 0 || k === n ? 0.5 : 1, src: i, ring: k === 0 ? { p, d, side, r, shift: o.shift ?? 3.4 } : null });
    }
  });
  return out;
}

export class Track {
  /** o:{closed, origin:{x,y,z,ry}, ground:(x,z)=>y (땅을 따라가는 기찻길), lift(땅에서 띄울 높이), rise(y 를 null 로 둔 점을 땅에서 띄울 높이), autoBank} */
  constructor(items, o = {}) {
    this.closed = !!o.closed;
    const origin = { x: 0, y: 0, z: 0, ry: 0, ...o.origin };
    const cps = expand(items, origin, o.heightAt, o.rise);
    this.rings = cps.filter((c) => c.ring).map((c) => c.ring);
    const n = cps.length;
    const curve = new THREE.CatmullRomCurve3(cps.map((c) => c.p), this.closed, 'centripetal');
    const segs = this.closed ? n : n - 1;
    const SUB = 16;
    const raw = [];
    for (let i = 0; i <= segs * SUB; i++) {
      const u = i / SUB;
      const k = Math.min(Math.floor(u), segs - 1);
      const f = u - k;
      const A = cps[k];
      const B = cps[(k + 1) % n];
      const p = curve.getPoint(i / (segs * SUB));
      if (o.ground) p.y = (o.ground(p.x, p.z) ?? p.y) + (o.lift ?? 0.2);
      raw.push({ p, up: A.up.clone().lerp(B.up, f), bank: A.bank == null && B.bank == null ? null : lerp(A.bank ?? 0, B.bank ?? 0, f * f * (3 - 2 * f)), loop: lerp(A.loop, B.loop, f), src: A.src + (f > 0.5 ? 1 : 0), u });
    }
    if (o.ground) for (let pass = 0; pass < 6; pass++) for (let i = 1; i < raw.length - 1; i++) raw[i].p.y = (raw[i - 1].p.y + raw[i].p.y * 2 + raw[i + 1].p.y) / 4;
    // 같은 간격으로 다시 나누기
    const acc = [0];
    for (let i = 1; i < raw.length; i++) acc.push(acc[i - 1] + raw[i].p.distanceTo(raw[i - 1].p));
    this.len = acc[acc.length - 1];
    this.n = Math.max(8, Math.round(this.len / 0.5));
    this.ds = this.len / this.n;
    this.P = [];
    this.U = [];
    this.T = [];
    this.loop = [];
    const bank = [];
    let j = 0;
    for (let i = 0; i <= this.n; i++) {
      const s = i * this.ds;
      while (j < acc.length - 2 && acc[j + 1] < s) j++;
      const f = clamp((s - acc[j]) / (acc[j + 1] - acc[j] || 1));
      this.P.push(raw[j].p.clone().lerp(raw[j + 1].p, f));
      this.U.push(raw[j].up.clone().lerp(raw[j + 1].up, f));
      this.loop.push(lerp(raw[j].loop, raw[j + 1].loop, f));
      bank.push(raw[j].bank);
    }
    if (this.closed) this.P[this.n].copy(this.P[0]);
    for (let i = 0; i <= this.n; i++) this.T.push(V().subVectors(this.P[this._i(i + 1)], this.P[this._i(i - 1)]).normalize());
    this._heads();
    this._bank(bank, o.autoBank ?? 0);
    // 제어점(원래 번호) → 길 위의 거리
    this.at0 = items.map((_, i) => {
      const k = cps.findIndex((c) => c.src === i);
      return acc[Math.min(k * SUB, acc.length - 1)];
    });
    this.stops = items.map((it, i) => (it[3]?.stop ? { name: it[3].stop, s: this.at0[i], pad: it[3].pad, side: it[3].side } : null)).filter(Boolean);
  }
  _i(i) {
    if (this.closed) return ((i % this.n) + this.n) % this.n;
    return clamp(i, 0, this.n);
  }
  /** 카메라용 진행 방향: 고리와 수직 구간에서는 돌지 않고 앞뒤를 부드럽게 잇는다 */
  _heads() {
    const { n } = this;
    const h = new Array(n + 1).fill(null);
    for (let i = 0; i <= n; i++) if (this.loop[i] < 0.02 && Math.hypot(this.T[i].x, this.T[i].z) > 0.35) h[i] = Math.atan2(-this.T[i].x, -this.T[i].z);
    let last = h.find((v) => v != null) ?? 0;
    for (let i = 0; i <= n; i++) {
      if (h[i] == null) continue;
      h[i] = last + wrap(h[i] - last);
      last = h[i];
    }
    const known = h.map((v, i) => (v == null ? -1 : i)).filter((i) => i >= 0);
    let k = 0;
    for (let i = 0; i <= n; i++) {
      while (k < known.length - 2 && known[k + 1] < i) k++;
      const a = known[k] ?? 0;
      const b = known[k + 1] ?? a;
      if (h[i] == null) h[i] = lerp(h[a] ?? 0, h[b] ?? h[a] ?? 0, a === b ? 0 : clamp((i - a) / (b - a)));
    }
    this.head = h;
  }
  /** 굽은 곳에서 안쪽으로 기울이기. auto: 0(없음)~1 */
  _bank(explicit, auto) {
    const { n } = this;
    const b = [];
    const w = 6;
    for (let i = 0; i <= n; i++) {
      if (explicit[i] != null) {
        b.push(explicit[i]);
        continue;
      }
      const a = this.T[this._i(i - w)];
      const c = this.T[this._i(i + w)];
      const turn = Math.hypot(a.x, a.z) > 0.3 && Math.hypot(c.x, c.z) > 0.3 ? wrap(Math.atan2(c.x, c.z) - Math.atan2(a.x, a.z)) : 0;
      b.push(clamp(-turn * 1.5, -1, 1) * auto * (1 - Math.min(1, this.loop[i] * 2)));
    }
    for (let pass = 0; pass < 10; pass++) {
      const c = b.slice();
      for (let i = 0; i <= n; i++) b[i] = (c[this._i(i - 2)] + c[this._i(i - 1)] + c[i] + c[this._i(i + 1)] + c[this._i(i + 2)]) / 5;
    }
    this.U.forEach((u, i) => {
      const t = this.T[i];
      u.addScaledVector(t, -u.dot(t));
      if (u.lengthSq() < 1e-4) u.set(0, 1, 0).addScaledVector(t, -t.y);
      u.normalize().applyAxisAngle(t, b[i]);
    });
  }
  /** 거리 s의 자세. out: {p,t,u,x(왼쪽)} */
  at(s, out) {
    const q = this.closed ? ((s % this.len) + this.len) % this.len : clamp(s, 0, this.len);
    const f = q / this.ds;
    const i = Math.min(Math.floor(f), this.n - 1);
    const k = f - i;
    out.p.lerpVectors(this.P[i], this.P[i + 1], k);
    out.t.lerpVectors(this.T[i], this.T[i + 1], k).normalize();
    out.u.lerpVectors(this.U[i], this.U[i + 1], k);
    out.u.addScaledVector(out.t, -out.u.dot(out.t)).normalize();
    out.x.crossVectors(out.u, out.t);
    out.loop = this.loop[i];
    return out;
  }
  heading(s) {
    const q = this.closed ? ((s % this.len) + this.len) % this.len : clamp(s, 0, this.len);
    const i = Math.min(Math.floor(q / this.ds), this.n);
    return this.head[i];
  }
  /** 굽은 정도에 맞춘 표본 거리들 (모양 만들기용) */
  rings_(from = 0, to = this.len, fine = 0.16) {
    const out = [from];
    let s = from;
    const A = frame();
    const B = frame();
    while (s < to - 1e-3) {
      this.at(s, A);
      let d = 3.2;
      while (d > 0.8) {
        this.at(Math.min(s + d, to), B);
        if (A.t.angleTo(B.t) < fine && A.u.angleTo(B.u) < fine * 1.4) break;
        d *= 0.75;
      }
      s = Math.min(to, s + d);
      if (to - s < 0.4) s = to;
      out.push(s);
    }
    return out;
  }
  /**
   * 단면을 길을 따라 뽑는다. profile: 닫힌 다각형 [[왼쪽+, 위+], ...] 반시계(진행 방향을 바라볼 때 시계)…
   * colors: 변마다 다른 색 배열 또는 한 색. open: 마지막 변을 잇지 않는다
   */
  sweep(profile, colors, o = {}) {
    const S = o.rings ?? this.rings_(o.from, o.to, o.fine);
    const F = frame();
    const rows = S.map((s) => {
      this.at(s, F);
      return profile.map(([x, y]) => F.p.clone().addScaledVector(F.x, x).addScaledVector(F.u, y));
    });
    const m = profile.length;
    const edges = o.open ? m - 1 : m;
    const parts = [];
    const byColor = new Map();
    for (let e = 0; e < edges; e++) {
      const c = Array.isArray(colors) ? colors[e % colors.length] : colors;
      if (c == null) continue;
      if (!byColor.has(c)) byColor.set(c, []);
      const v = byColor.get(c);
      for (let i = 0; i < rows.length - 1; i++) {
        const a = rows[i][e];
        const b = rows[i][(e + 1) % m];
        const c1 = rows[i + 1][(e + 1) % m];
        const d = rows[i + 1][e];
        v.push(a.x, a.y, a.z, b.x, b.y, b.z, c1.x, c1.y, c1.z, a.x, a.y, a.z, c1.x, c1.y, c1.z, d.x, d.y, d.z);
      }
    }
    for (const [c, v] of byColor) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      parts.push(LP.paint(g, c, { jitter: o.jitter ?? 0.035, seed: o.seed }));
    }
    return LP.merge(parts);
  }
  /** 길 위의 자세로 지오메트리를 놓는다 (로컬 +Z=앞, +Y=위) */
  put(geo, s, { x = 0, y = 0, upright = false } = {}) {
    const F = this.at(s, frame());
    const u = upright ? UP.clone() : F.u;
    const t = upright ? _b.copy(F.t).setY(0).normalize().clone() : F.t;
    const q = lookQuat(new THREE.Quaternion(), t, u);
    const p = F.p.addScaledVector(F.x, x).addScaledVector(F.u, y);
    return geo.applyMatrix4(new THREE.Matrix4().compose(p, q, V(1, 1, 1)));
  }
  /** (x,z) 근처에서 y보다 낮게 지나가는 길이 있는가 — 기둥이 길을 뚫지 않게 */
  under(x, z, y, r = 2.2) {
    for (const p of this.P) if (p.y < y - 1.5 && (p.x - x) ** 2 + (p.z - z) ** 2 < r * r) return true;
    return false;
  }
}
export const frame = () => ({ p: V(), t: V(0, 0, 1), u: V(0, 1, 0), x: V(1, 0, 0), loop: 0 });
/** 원형 단면 */
export const circle = (r, n, x = 0, y = 0) => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * TAU + 0.4) * r, y + Math.sin((i / n) * TAU + 0.4) * r]);
export const square = (w, h, x = 0, y = 0) => [[x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2], [x - w / 2, y - h / 2]];
