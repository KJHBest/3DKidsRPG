// 놀이기구 키트 공용 도구: 수학, 안전한 착지 검사, 모양 만들기 도우미
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { getMat, patch } from '../../gfx/materials.js';
import { mesh, starGeo } from '../entities.js';

export { THREE, LP, getMat, mesh, starGeo };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const UP = V(0, 1, 0);
export const DOWN = V(0, -1, 0);
export const TAU = Math.PI * 2;
export const deg = (d) => (d * Math.PI) / 180;
export const { clamp, lerp, smooth } = LP;
export const ease = (t) => t * t * (3 - 2 * t);
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** cur 을 target 쪽으로 최대 step 만큼 */
export const approach = (cur, target, step) => cur + clamp(target - cur, -step, step);
/** 프레임 길이와 무관한 부드러운 따라가기 비율 */
export const damp = (rate, dt) => 1 - Math.exp(-rate * dt);
/** 로컬 y축 회전 */
export const rotY = (x, z, ry) => [x * Math.cos(ry) + z * Math.sin(ry), -x * Math.sin(ry) + z * Math.cos(ry)];
/** 앞(+Z)·위 벡터로 회전을 만든다 */
const _x = V();
const _y = V();
const _m = new THREE.Matrix4();
export function lookQuat(q, forward, up) {
  _x.crossVectors(up, forward).normalize();
  _y.crossVectors(forward, _x).normalize();
  _m.makeBasis(_x, _y, forward);
  return q.setFromRotationMatrix(_m);
}
/** 카메라 기준 입력으로 되돌린다: x 오른쪽, y 앞 */
export function localInput(inp, yaw) {
  const s = Math.sin(yaw);
  const c = Math.cos(yaw);
  return { x: inp.x * c - inp.z * s, y: -inp.x * s - inp.z * c };
}

// ───────────────── 안전한 자리 찾기 ─────────────────
const R = 0.55;
/** (x,z)의 바닥 높이 y가 액체에 잠기는가. floats: 떠 있을 수 있는 액체 종류 */
export function wet(level, x, y, z, floats = []) {
  return level.physics.liquids.some((l) => l.contains(x, z) && y < l.y - 0.05 && y > l.y - 40 && !floats.includes(l.type));
}
/**
 * p 근처에서 슬라임이 안전하게 설 수 있는 자리(슬라임 중심 좌표)를 찾는다. 없으면 null.
 * 물·용암·절벽 끝·가파른 곳·벽 속을 모두 피한다.
 */
export function safeSpot(level, p, o = {}) {
  const ph = level.physics;
  const { maxR = 7, up = 2.4, down = 6 } = o;
  const from = V();
  for (const r of [0, 0.8, 1.6, 2.6, 3.8, 5.2, 7, 9, 12, 15]) {
    if (r > maxR) break;
    const n = r ? 10 : 1;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + r;
      const x = p.x + Math.cos(a) * r;
      const z = p.z + Math.sin(a) * r;
      const h = ph.raycast(from.set(x, p.y + up, z), DOWN, up + down, { staticOnly: true });
      if (!h || h.normal.y < 0.82 || h.point.y < level.killY + 2 || wet(level, x, h.point.y, z)) continue;
      if (o.ok && !o.ok(x, z)) continue;
      const c = V(x, h.point.y + R + 0.06, z);
      const c0 = c.clone();
      ph.collideSphere(c, R);
      if (c.distanceTo(c0) > 0.3) continue;
      let edge = false;
      for (const [dx, dz] of [[0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]]) {
        const e = ph.raycast(from.set(x + dx, h.point.y + 1, z + dz), DOWN, 2.2, { staticOnly: true });
        if (!e) edge = true;
      }
      if (!edge) return c0;
    }
  }
  return null;
}
/** 지금 속도로 뛰어내리면 어디에 떨어지나. {ok, p, t}. ok=false 면 물·용암·낭떠러지 */
export function flight(level, pos, vel, o = {}) {
  const p = pos.clone();
  const v = vel.clone();
  const d = V();
  const dir = V();
  const h = 0.05;
  for (let t = 0; t < 8; t += h) {
    v.y = Math.max(-26, v.y - (v.y > 0 ? 30 : 40) * h);
    d.copy(v).multiplyScalar(h);
    const len = d.length();
    const hit = level.physics.raycast(p, dir.copy(d).divideScalar(len || 1), len + R);
    if (hit) {
      if (hit.normal.y > 0.6) return { ok: !wet(level, hit.point.x, hit.point.y, hit.point.z, o.floats), p: hit.point, t };
      v.x = 0;
      v.z = 0;
      v.y = Math.min(v.y, 0);
      continue;
    }
    p.add(d);
    const pool = level.physics.liquids.find((l) => l.contains(p.x, p.z) && p.y - R < l.y);
    if (pool) return { ok: !!o.floats?.includes(pool.type), p, t };
    if (p.y < level.killY + 1) return { ok: false, p, t };
  }
  return { ok: false, p, t: 8 };
}
/** 안전한 곳에 떨어질 때까지 수평 속도를 줄인다. 어떻게 해도 위험하면 null */
export function safeVel(level, pos, vel, o) {
  for (const k of [1, 0.8, 0.6, 0.4, 0.2, 0, -0.3]) {
    const v = V(vel.x * k, vel.y, vel.z * k);
    if (flight(level, pos, v, o).ok) return v;
  }
  return null;
}
/** from→to 를 정확히 지나는 포물선. apex: 두 점 중 높은 곳보다 얼마나 더 높이 올라가나 */
export function arc(from, to, apex, g = 22) {
  const top = Math.max(from.y, to.y) + apex;
  const up = Math.sqrt((2 * (top - from.y)) / g);
  const down = Math.sqrt((2 * (top - to.y)) / g);
  const T = up + down;
  const vy = g * up;
  return {
    T,
    vel: V((to.x - from.x) / T, vy, (to.z - from.z) / T),
    at: (t, out) => out.set(lerp(from.x, to.x, t / T), from.y + vy * t - 0.5 * g * t * t, lerp(from.z, to.z, t / T)),
    velAt: (t, out) => out.set((to.x - from.x) / T, vy - g * t, (to.z - from.z) / T),
  };
}

// ───────────────── 모양 만들기 ─────────────────
/** 회전체. pts: [[반지름, 높이], ...] 아래에서 위로 */
export const lathe = (pts, seg, color, o) => LP.paint(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0001), y)), seg), color, o);
/** 두 점을 잇는 둥근 막대 */
export function rod(a, b, r, color, seg = 6, o) {
  const A = Array.isArray(a) ? V(...a) : a;
  const B = Array.isArray(b) ? V(...b) : b;
  const d = B.clone().sub(A);
  const len = d.length();
  const g = new THREE.CylinderGeometry(Array.isArray(r) ? r[1] : r, Array.isArray(r) ? r[0] : r, len, seg).translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.divideScalar(len || 1)));
  return LP.paint(g.translate(A.x, A.y, A.z), color, o);
}
/** 점들을 부드럽게 잇는 관 */
export function tube(pts, r, color, o = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => (Array.isArray(p) ? V(...p) : p)), !!o.closed);
  return LP.paint(new THREE.TubeGeometry(c, o.n ?? pts.length * 3, r, o.seg ?? 6, !!o.closed), color, o);
}
/** 찌그러뜨린 공 (sx,sy,sz 반지름) */
export const ball = (sx, sy, sz, color, detail = 1, o) => LP.paint(new THREE.IcosahedronGeometry(1, detail).scale(sx, sy, sz), color, o);
/** 하트 모양 판 */
export function heart(s, d, color, o) {
  const p = [];
  for (let i = 0; i < 14; i++) {
    const a = (-i / 14) * TAU;
    p.push([s * 0.062 * 16 * Math.sin(a) ** 3, s * 0.062 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]);
  }
  return LP.extrude(p, d, color, o);
}
/** 반지름 r 원 위에 n번 반복 */
export const around = (n, fn, off = 0) => Array.from({ length: n }, (_, i) => fn((i / n) * TAU + off, i)).flat();
/** 삼각 깃발 줄: a→b 로 살짝 늘어진다 */
export function bunting(a, b, n, colors, s = 0.5) {
  const out = [];
  const A = V(...a);
  const B = V(...b);
  const at = (t) => A.clone().lerp(B, t).setY(lerp(A.y, B.y, t) - Math.sin(t * Math.PI) * A.distanceTo(B) * 0.09);
  const ry = Math.atan2(-(B.z - A.z), B.x - A.x);
  for (let i = 0; i < n; i++) {
    const p0 = at(i / n);
    const p1 = at((i + 1) / n);
    out.push(rod(p0, p1, 0.025, 0xfff4dc, 3));
    const m = p0.lerp(p1, 0.5);
    out.push(LP.place(LP.extrude([[-s * 0.42, 0], [0, -s], [s * 0.42, 0]], 0.04, colors[i % colors.length]), { x: m.x, y: m.y, z: m.z, ry }));
  }
  return out;
}
/** 전구 알갱이 */
export const bulb = (x, y, z, color = 0xffe9a0, r = 0.13) => LP.ico(r, 0, color).translate(x, y, z);

let bulbM;
/** 반짝이는 전구 재질(블룸). 드로우콜 하나로 물결치듯 깜빡인다 */
export const bulbMat = () => (bulbM ??= patch(new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.35, 1.35, 1.35) }), {
  rim: 0,
  key: 'bulb',
  fragment: 'outgoingLight *= .72 + .42 * sin(uTime * 5. + floor((vWPos.x + vWPos.z) * 1.3) * 1.7 + vWPos.y * 1.9);',
}));
let flowM;
/** 흐르는 물띠 재질 (통나무 물길·워터슬라이드) */
export const flowMat = () => (flowM ??= patch(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a86c8, emissiveIntensity: 0.25 }), {
  rim: 2,
  key: 'flow',
  fragment: `{ float w = vWPos.y * 2.6 + uTime * 7.; float a = sin(w + sin(vWPos.x * 1.7 + vWPos.z * 1.3) * 1.6) * .5 + .5; float b = sin(w * .53 + vWPos.x * 2.1 - vWPos.z * 1.9 + uTime * 2.) * .5 + .5;
    outgoingLight = mix(outgoingLight, vec3(1.05), smoothstep(.72, .95, a * .7 + b * .45) * .75); }`,
}));

// ───────────────── 작은 손님 인형 ─────────────────
/** 기구에 같이 타는 작은 슬라임 인형 (바닥 y=0, +Z를 본다) */
export function doll(color = 0xffa3c8, s = 1) {
  const top = new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.35);
  const parts = [LP.paint(new THREE.SphereGeometry(0.42, 8, 6).scale(1, 0.86, 1).translate(0, 0.34, 0), color, { top, jitter: 0.03 })];
  for (const k of [-1, 1]) {
    parts.push(LP.ico(0.065, 0, 0x2a2440).translate(k * 0.15, 0.42, 0.37));
    parts.push(LP.ico(0.05, 0, 0xff7d9c).translate(k * 0.26, 0.31, 0.32));
  }
  parts.push(LP.cone(0.05, 0.2, 4, 0x7be05a).translate(0, 0.68, 0));
  return LP.place(LP.merge(parts), { s });
}
export const PASTEL = [0xff7fae, 0xffb454, 0xffe066, 0x7fdc8a, 0x6fc8ff, 0xb79bff];

/** 여러 자리에 같은 모양을 두는 움직이는 인스턴스. set(i, pos, quat, s) 후 done() */
export class Swarm {
  constructor(parent, geo, n, mat = 'std', cast = true) {
    this.m = new THREE.InstancedMesh(geo, typeof mat === 'string' ? getMat(mat) : mat, n);
    this.m.castShadow = cast;
    this.m.receiveShadow = mat === 'std';
    this.m.frustumCulled = false;
    this.m4 = new THREE.Matrix4();
    this.sc = V(1, 1, 1);
    for (let i = 0; i < n; i++) this.m.setMatrixAt(i, this.m4.identity());
    parent.add(this.m);
  }
  set(i, p, q, s = 1) {
    this.m.setMatrixAt(i, this.m4.compose(p, q, this.sc.setScalar(s)));
  }
  tint(colors) {
    const c = new THREE.Color();
    for (let i = 0; i < this.m.count; i++) this.m.setColorAt(i, c.set(colors[i % colors.length]));
    return this;
  }
  done() {
    this.m.instanceMatrix.needsUpdate = true;
  }
}
