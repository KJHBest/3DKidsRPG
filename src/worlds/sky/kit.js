// 별나라 전용 제작 도구: 유기적인 섬, 구름 치마, 리본(무지개) 스윕, 색칠 도우미
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';

const TAU = Math.PI * 2;
export const RAINBOW = [0xff7f93, 0xffad72, 0xffe082, 0x8fe3a0, 0x7cc8ff, 0xa695ff, 0xe39bff];

/** 면 중심 좌표로 색을 정해 칠한다. fn(x,y,z,ny,r) → 색 */
export function tint(geo, fn, seed = 3, jitter = 0.04) {
  const g = LP.paint(geo, 0xffffff, { jitter: 0 }), p = g.attributes.position, n = g.attributes.normal, col = g.attributes.color, r = LP.rng(seed), c = new THREE.Color();
  for (let i = 0; i < p.count; i += 3) {
    const m = (a, get) => (a[get](i) + a[get](i + 1) + a[get](i + 2)) / 3;
    c.set(fn(m(p, 'getX'), m(p, 'getY'), m(p, 'getZ'), n.getY(i), r())).multiplyScalar(1 + (r() * 2 - 1) * jitter);
    for (let q = 0; q < 3; q++) col.setXYZ(i + q, c.r, c.g, c.b);
  }
  return g;
}
/** 지오메트리와 (있다면) 단순화한 충돌체를 같은 자리에 놓는다. y 생략 = 지형 높이 */
export function put(b, geo, at, o = {}) {
  const p = { ...at, y: at.y ?? (b.heightAt(at.x, at.z) ?? 0) + (at.dy ?? 0) };
  return b.add(LP.place(geo.clone(), p), { ...o, collider: o.collider && LP.place(o.collider.clone(), p) });
}
const fromTris = (v) => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3));

/**
 * 떠 있는 섬. 중심이 평평하고 가장자리는 부드러운 물결 윤곽.
 * o:{x,y,z, r|rx,rz, h(아래 깊이), seed, wobble, height:(dx,dz,k)=>dy, top:(dx,dz,k,ny,r)=>색, lip, side, bottom, cover}
 */
export function isle(b, o) {
  const rx = o.rx ?? o.r, rz = o.rz ?? o.r, seed = o.seed ?? 1, H = o.h ?? Math.min(rx, rz) * 0.85, wob = o.wobble ?? 0.05;
  const n = o.n ?? Math.round(16 + Math.max(rx, rz) * 1.3), rings = o.rings ?? Math.max(3, Math.round(Math.min(rx, rz) / 1.9));
  const edge = (a) => 1 + wob * (Math.sin(a * 3 + seed) * 0.6 + Math.sin(a * 5 + seed * 2.3) * 0.4);
  const height = o.height ?? (() => 0);
  // 윗면: 안쪽 정점을 살짝 흔들어 방사형 무늬를 지운다
  const top = (i, j) => {
    const q = j % n, jit = i > 0 && i < rings ? 1 : 0;
    const a = ((q + jit * LP.noise2(i * 7.3, q * 3.7, seed) * 0.42) / n) * TAU, k = (i + jit * LP.noise2(q * 5.1, i * 2.9, seed + 4) * 0.36) / rings;
    const x = Math.cos(a) * rx * k * edge(a), z = Math.sin(a) * rz * k * edge(a);
    return [x, height(x, z, k), z];
  };
  // 옆면~바닥: [반경 배율, 깊이]
  const LV = [[1, 0], [1.045, -0.3], [1.035, -0.95], [0.93, -1.35], [0.8, -H * 0.36], [0.52, -H * 0.66], [0.22, -H * 0.9]];
  const side = (l, j) => {
    const q = j % n, a = (q / n) * TAU, w = l > 2 ? 1 + LP.noise2(q * 0.9, l * 3.3, seed) * 0.2 : 1, [k, d] = LV[l];
    const x = Math.cos(a) * rx * k * edge(a) * w, z = Math.sin(a) * rz * k * edge(a) * w;
    return [x, (l < 3 ? height(Math.cos(a) * rx, Math.sin(a) * rz, 1) : 0) + d + (l > 2 ? LP.noise2(q * 1.3, l, seed + 9) * H * 0.07 : 0), z];
  };
  const T = [], S = [], quad = (arr, A, B, C, D) => arr.push(...A, ...B, ...C, ...A, ...C, ...D);
  for (let j = 0; j < n; j++) {
    T.push(...top(0, 0), ...top(1, j + 1), ...top(1, j));
    for (let i = 1; i < rings; i++) (i + j) & 1 ? quad(T, top(i, j), top(i, j + 1), top(i + 1, j + 1), top(i + 1, j)) : quad(T, top(i, j + 1), top(i + 1, j + 1), top(i + 1, j), top(i, j));
    for (let l = 0; l < LV.length - 1; l++) quad(S, side(l, j), side(l, j + 1), side(l + 1, j + 1), side(l + 1, j));
    S.push(...side(LV.length - 1, j), ...side(LV.length - 1, j + 1), 0, -H, 0);
  }
  const at = { x: o.x, y: o.y, z: o.z }, cs = new THREE.Color(o.side), cb = new THREE.Color(o.bottom ?? o.side), c = new THREE.Color();
  const topCol = typeof o.top === 'function' ? o.top : () => o.top;
  b.add(LP.place(tint(fromTris(T), (x, y, z, ny, r) => topCol(x, z, Math.hypot(x / rx, z / rz), ny, r), seed, 0.035), at));
  b.add(LP.place(tint(fromTris(S), (x, y, z) => (y > -1.25 + Math.min(0, height(x, z, 1)) ? o.lip ?? o.top : c.copy(cs).lerp(cb, LP.clamp(-y / H))), seed + 1, 0.07), at));
  b.terrains.push({ at: (x, z) => { const dx = x - o.x, dz = z - o.z, k = Math.hypot(dx / rx, dz / rz) / edge(Math.atan2(dz / rz, dx / rx)); return k < 0.985 ? o.y + height(dx, dz, k) : null; } });
  if (o.puffs !== 0) cloudSkirt(b, { ...o, rx, rz, H });
  return o;
}
const SUN = new THREE.Vector3(0.5, 0.72, 0.48).normalize();
/** 구름 전용 채색: 빛을 직접 구워 넣어(재질 softglow) 바위가 아닌 솜처럼 보인다 */
export function fluff(geo, light = 0xfff0f0, dark = 0xb98cf0) {
  const g = LP.paint(geo, light, { jitter: 0 }), n = g.attributes.normal, col = g.attributes.color, a = new THREE.Color(dark), b = new THREE.Color(light), c = new THREE.Color();
  for (let i = 0; i < n.count; i++) { const k = n.getX(i) * SUN.x + n.getY(i) * SUN.y + n.getZ(i) * SUN.z; c.copy(a).lerp(b, LP.smooth(-0.75, 0.7, k)).multiplyScalar(0.9); col.setXYZ(i, c.r, c.g, c.b); }
  return g;
}
/** 섬 아래를 감싸는 뭉게구름 (충돌 없음) */
function cloudSkirt(b, { x, y, z, rx, rz, H, seed = 1, puffs = 1, puffTop, puffBottom }) {
  const R = LP.rng(seed * 13 + 5), n = Math.round((rx + rz) * 0.85 * puffs), list = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + R.range(-0.12, 0.12), low = i % 3 === 2, k = low ? R.range(0.55, 0.75) : R.range(0.9, 1.0), s = R.range(0.75, 1.25) * (1 + Math.min(rx, rz) * 0.11);
    const g = LP.roughen(new THREE.IcosahedronGeometry(s, 1), s * 0.07, i + seed).scale(1.25, 0.82, 1.25);
    list.push(fluff(g.translate(Math.cos(a) * rx * k, (low ? -H * 0.45 : -1.75 - s * 0.62) - R() * 0.5, Math.sin(a) * rz * k), puffTop, puffBottom));
  }
  b.add(LP.place(LP.merge(list), { x, y, z }), { mat: 'softglow', collide: false, cast: false });
}
/** 디딤 구름: 작은 섬의 축약형 */
export function cloudStep(b, x, y, z, r, seed = 1, top = 0xfff1ea) {
  return isle(b, { x, y, z, r, h: r * 0.75, seed, top: (dx, dz, k) => (k > 0.72 ? 0xffd9e4 : top), lip: 0xffe4ea, side: 0xe6c8f0, bottom: 0xcfa6f6, puffs: 1.35, height: (dx, dz, k) => -k * k * 0.12 });
}

/**
 * 색 띠 리본. at(t)→Vector3 중심선, side(t)→단위벡터(띠가 나열되는 방향). thick>0이면 두께가 있는 다리.
 * 구간 순서대로 정점이 쌓이므로 drawRange로 "자라나는 무지개"를 만들 수 있다.
 */
export function ribbon({ at, side, width, thick = 0, colors = RAINBOW, segs = 24, t0 = 0, t1 = 1 }) {
  const v = [], col = [], c = new THREE.Color(), m = colors.length, rows = [], T = new THREE.Vector3(), N = new THREE.Vector3();
  for (let s = 0; s <= segs; s++) {
    const t = t0 + (t1 - t0) * (s / segs), p = at(t), sd = side(t);
    T.subVectors(at(Math.min(1, t + 0.004)), at(Math.max(0, t - 0.004))); N.crossVectors(sd, T).normalize();
    const row = [];
    for (let k = 0; k <= m; k++) { const e = p.clone().addScaledVector(sd, (k / m - 0.5) * width); row.push([e, e.clone().addScaledVector(N, -Math.max(thick, 0.02))]); }
    rows.push(row);
  }
  const quad = (A, B, C, D, hex, k = 1) => { c.set(hex).multiplyScalar(k); for (const p of [A, B, C, A, C, D]) { v.push(p.x, p.y, p.z); col.push(c.r, c.g, c.b); } };
  for (let s = 0; s < segs; s++) {
    const a = rows[s], d = rows[s + 1], sh = 1 + (s % 2 ? 0.035 : -0.02);
    for (let k = 0; k < m; k++) { quad(a[k][0], a[k + 1][0], d[k + 1][0], d[k][0], colors[k], sh); quad(a[k][1], d[k][1], d[k + 1][1], a[k + 1][1], colors[k], thick ? 0.72 : sh); }
    if (thick) { quad(a[0][0], d[0][0], d[0][1], a[0][1], colors[0], 0.9); quad(a[m][0], a[m][1], d[m][1], d[m][0], colors[m - 1], 0.9); }
  }
  const g = fromTris(v); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  return g;
}
/** 두 점을 잇는 세로 무지개 (a,b: Vector3, h: 솟는 높이) */
export function rainbowArc(a, b, h, width = 1.6, segs = 30, colors = RAINBOW) {
  const at = (t) => new THREE.Vector3().lerpVectors(a, b, t).add(new THREE.Vector3(0, Math.sin(t * Math.PI) * h, 0));
  const flat = new THREE.Vector3().subVectors(b, a).setY(0).normalize(), nrm = new THREE.Vector3(-flat.z, 0, flat.x);
  const side = (t) => new THREE.Vector3().subVectors(at(Math.min(1, t + 0.01)), at(Math.max(0, t - 0.01))).normalize().cross(nrm).negate();
  return ribbon({ at, side, width, segs, colors });
}

/** 바닥에 밀착한 길: 제어점을 부드럽게 잇고 지형 높이를 따라간다. colors는 가로 방향 띠 */
export function walkway(b, pts, width = 3.4, colors = [0xffcf8a, 0xffeccd, 0xffe3bd, 0xffeccd, 0xffcf8a], o = {}) {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), !!o.closed), segs = Math.max(4, Math.round(curve.getLength() / 1.1));
  const m = curve.getPoint(0.5), mid = b.heightAt(m.x, m.z) ?? 0;
  const at = (t) => { const p = curve.getPoint(t); p.y = (b.heightAt(p.x, p.z) ?? mid) + (o.lift ?? 0.06); return p; };
  const side = (t) => { const d = curve.getTangent(t).setY(0).normalize(); return new THREE.Vector3(-d.z, 0, d.x); };
  b.add(ribbon({ at, side, width, segs, colors, thick: 0.12 }), { collide: false, cast: false });
  if (!o.closed) for (const t of [0, 1]) { const p = at(t); b.add(LP.merge([LP.cyl(width / 2, width / 2, 0.1, 18, colors[0]).translate(p.x, p.y - 0.12, p.z), LP.cyl(width * 0.3, width * 0.3, 0.1, 16, colors[2]).translate(p.x, p.y - 0.105, p.z)]), { collide: false, cast: false }); } // 둥근 끝
}
/** b.object과 같지만 카메라에서 멀면 그리지 않는다 (작은 움직이는 소품용) */
export function smallObject(b, obj, fn, dist = 115) {
  return b.object(obj, (dt, t, g, o) => { fn(dt, t, g, o); o.visible = o.position.distanceToSquared(g.camera.cam.position) < dist * dist; });
}
