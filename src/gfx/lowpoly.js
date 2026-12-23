// 로우폴리 지오메트리 도구 모음: 모든 프롭은 "비인덱스 + 면 단위 버텍스 컬러" 지오메트리로 통일한다.
import * as THREE from 'three';
import { mergeGeometries } from 'three-addons';

/** 꺾인 점들을 지나는 부드러운 길(약 step m 간격의 점 목록). 길 칠하기·distToPath·코인 줄에 같이 쓴다. */
export function curve(pts, step = 4) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const n = Math.max(1, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let s = 0; s < n; s++) {
      const t = s / n;
      out.push(
        [0, 1].map(
          (k) =>
            0.5 *
            (2 * p1[k] +
              (p2[k] - p0[k]) * t +
              (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t +
              (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t),
        ),
      );
    }
  }
  out.push([...pts[pts.length - 1]]);
  return out;
}

// ───────────────────────── 난수 / 노이즈 ─────────────────────────
export function rng(seed = 1) {
  let a = (seed * 2654435761) >>> 0;
  const f = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.range = (lo, hi) => lo + (hi - lo) * f();
  f.int = (lo, hi) => Math.floor(f.range(lo, hi + 1));
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  return f;
}
const hash2 = (x, z, s) => {
  let h = Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263) + Math.imul(s | 0, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** 값 노이즈, -1..1 */
export function noise2(x, z, seed = 0) {
  const xi = Math.floor(x),
    zi = Math.floor(z);
  const u = x - xi,
    v = z - zi;
  const su = u * u * (3 - 2 * u),
    sv = v * v * (3 - 2 * v);
  const a = hash2(xi, zi, seed),
    b = hash2(xi + 1, zi, seed);
  const c = hash2(xi, zi + 1, seed),
    d = hash2(xi + 1, zi + 1, seed);
  return (a + (b - a) * su + (c - a) * sv + (a - b - c + d) * su * sv) * 2 - 1;
}
export function fbm2(x, z, seed = 0, oct = 4) {
  let s = 0,
    a = 0.5,
    f = 1;
  for (let i = 0; i < oct; i++) {
    s += a * noise2(x * f, z * f, seed + i * 17);
    a *= 0.5;
    f *= 2.03;
  }
  return s;
}
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** 점(x,z)에서 폴리라인 [[x,z,...],...] 까지의 최단거리와 진행도 {d, t, i, x, z}. 길 조각(sculpt)에 사용 */
export function distToPath(x, z, pts) {
  let best = { d: Infinity, t: 0, i: 0, x: 0, z: 0 };
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i],
      [bx, bz] = pts[i + 1];
    const dx = bx - ax,
      dz = bz - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1));
    const px = ax + dx * t,
      pz = az + dz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < best.d) best = { d, t, i, x: px, z: pz };
  }
  return best;
}

// ───────────────────────── 지오메트리 정규화/채색 ─────────────────────────
const _c = new THREE.Color(),
  _c2 = new THREE.Color(),
  _v = new THREE.Vector3();
/**
 * 지오메트리를 면 단위로 칠한다. 반환값은 비인덱스 + flat normal + color.
 * @param color 기본색 (hex/string/Color)
 * @param o.top 위쪽으로 갈수록 섞일 색   o.topMix 최대 섞임(기본 1)
 * @param o.jitter 면별 명도 흔들림(기본 .05)  o.seed 난수 시드
 * @param o.up 윗면(노멀 y>.6)에만 칠할 색 (눈 쌓임, 이끼 등)
 */
export function paint(geo, color, o = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
  g.morphAttributes = {};
  g.computeVertexNormals();
  g.computeBoundingBox();
  const { min, max } = g.boundingBox;
  const p = g.attributes.position,
    n = g.attributes.normal;
  const col = new Float32Array(p.count * 3);
  const r = rng(o.seed ?? 7);
  const j = o.jitter ?? 0.05;
  const base = new THREE.Color(color);
  const top = o.top != null ? new THREE.Color(o.top) : null;
  const up = o.up != null ? new THREE.Color(o.up) : null;
  for (let i = 0; i < p.count; i += 3) {
    const cy = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
    _c.copy(base);
    if (top) _c.lerp(top, clamp((cy - min.y) / (max.y - min.y || 1)) * (o.topMix ?? 1));
    if (up && n.getY(i) > (o.upLimit ?? 0.6)) _c.copy(up);
    const k = 1 + (r() * 2 - 1) * j;
    _c.multiplyScalar(k);
    for (let q = 0; q < 3; q++) {
      col[(i + q) * 3] = _c.r;
      col[(i + q) * 3 + 1] = _c.g;
      col[(i + q) * 3 + 2] = _c.b;
    }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
const _m = new THREE.Matrix4(),
  _q = new THREE.Quaternion(),
  _e = new THREE.Euler(),
  _s = new THREE.Vector3();
/** 이동/회전/스케일을 지오메트리에 굽는다(원본 변형). 회전은 라디안, 순서 YXZ */
export function place(geo, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, sx = 1, sy = 1, sz = 1 } = {}) {
  _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(s * sx, s * sy, s * sz));
  geo.applyMatrix4(_m);
  return geo;
}
/** 같은 위치의 정점은 같은 방향으로 흔들어 면이 갈라지지 않게 거칠게 만든다 */
export function roughen(geo, amt = 0.1, seed = 1) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const kx = Math.round(x * 97),
      ky = Math.round(y * 89),
      kz = Math.round(z * 83);
    p.setXYZ(
      i,
      x + (hash2(kx + ky * 7, kz, seed) - 0.5) * 2 * amt,
      y + (hash2(ky + kz * 5, kx, seed + 1) - 0.5) * 2 * amt,
      z + (hash2(kz + kx * 3, ky, seed + 2) - 0.5) * 2 * amt,
    );
  }
  geo.computeVertexNormals();
  return geo;
}
/** paint()된 지오메트리들을 하나로 합친다 */
export const merge = (list) => mergeGeometries(list.filter(Boolean), false);

// ───────────────────────── 기본 도형 (모두 paint 적용, 바닥 y=0 기준) ─────────────────────────
export const box = (w, h, d, color, o) => paint(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), color, o);
export const cyl = (rt, rb, h, seg, color, o) =>
  paint(new THREE.CylinderGeometry(rt, rb, h, seg).translate(0, h / 2, 0), color, o);
export const cone = (r, h, seg, color, o) => paint(new THREE.ConeGeometry(r, h, seg).translate(0, h / 2, 0), color, o);
export const ico = (r, detail, color, o) => paint(new THREE.IcosahedronGeometry(r, detail), color, o); // 중심 기준
export const torus = (r, t, a, b, color, o) => paint(new THREE.TorusGeometry(r, t, a, b), color, o); // 중심 기준, XY평면
/** 모서리를 깎은 박스 (바닥 y=0) */
export function bevelBox(w, h, d, bevel, color, o) {
  const s = new THREE.Shape();
  const x = w / 2,
    z = d / 2,
    b = Math.min(bevel, x * 0.9, z * 0.9, h * 0.45);
  s.moveTo(-x + b, -z + b);
  s.lineTo(x - b, -z + b);
  s.lineTo(x - b, z - b);
  s.lineTo(-x + b, z - b);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth: h - 2 * b,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 1,
  });
  g.rotateX(-Math.PI / 2).translate(0, b, 0);
  return paint(g, color, o);
}
/** 2D 점 배열 [[x,y],...] 을 두께 d로 뽑는다 (XY평면, z 중심) */
export function extrude(points, d, color, o = {}) {
  const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, {
    depth: d,
    bevelEnabled: !!o.bevel,
    bevelThickness: o.bevel,
    bevelSize: o.bevel,
    bevelSegments: 1,
  });
  g.translate(0, 0, -d / 2);
  return paint(g, color, o);
}

// ───────────────────────── 공용 프롭 ─────────────────────────
export function rock(size = 1, color = 0x8d93a6, o = {}) {
  const g = new THREE.IcosahedronGeometry(size, 1);
  roughen(g, size * 0.16, o.seed ?? 3);
  g.scale(1, o.flat ?? 0.72, 1).translate(0, size * 0.42, 0);
  return paint(g, color, { jitter: 0.08, ...o });
}
/** 둥근 활엽수 */
export function tree(o = {}) {
  const { h = 4, leaf = 0x59c94f, leafTop = 0xb6f06a, trunk = 0x8a5a3c, seed = 1, r = 1.5 } = o;
  const R = rng(seed),
    parts = [];
  parts.push(place(cyl(0.16, 0.3, h * 0.62, 6, trunk, { seed }), { rz: R.range(-0.06, 0.06) }));
  const blobs = [
    [0, h * 0.72, 0, 1],
    [r * 0.55, h * 0.6, r * 0.2, 0.66],
    [-r * 0.5, h * 0.64, -r * 0.25, 0.7],
    [0.1, h * 0.98, -0.1, 0.68],
  ];
  for (const [x, y, z, k] of blobs) {
    const g = roughen(new THREE.IcosahedronGeometry(r * k, 1), r * k * 0.09, seed + k * 10);
    parts.push(paint(g.translate(x, y, z), leaf, { top: leafTop, topMix: 0.85, jitter: 0.07, seed }));
  }
  return merge(parts);
}
export function pine(o = {}) {
  const {
    h = 5,
    leaf = 0x2f8f6a,
    leafTop = 0x63c78c,
    trunk = 0x6b4a3a,
    snow = null,
    seed = 1,
    layers = 4,
    r = 1.6,
  } = o;
  const parts = [cyl(0.16, 0.26, h * 0.3, 6, trunk)];
  for (let i = 0; i < layers; i++) {
    const k = i / layers;
    const g = roughen(new THREE.ConeGeometry(r * (1 - k * 0.72), h * 0.42, 8), 0.07, seed + i);
    g.translate(0, h * (0.36 + k * 0.62), 0).rotateY(i * 0.7 + seed);
    parts.push(paint(g, leaf, { top: snow ?? leafTop, topMix: snow != null ? 1 : 0.6, jitter: 0.06, seed: seed + i }));
  }
  return merge(parts);
}
export function palm(o = {}) {
  const { h = 5.5, leaf = 0x3fb45a, leafTop = 0x9be36a, trunk = 0xb0804f, seed = 1, fronds = 8, len = 2.6 } = o;
  const parts = [];
  const seg = 7;
  for (let i = 0; i < seg; i++) {
    const t = i / seg;
    parts.push(
      place(cyl(0.2 - t * 0.05, 0.27 - t * 0.05, h / seg + 0.05, 6, i % 2 ? trunk : 0x9a6c40), {
        x: t * t * 0.9,
        y: t * h,
        rz: -t * 0.24,
      }),
    );
  }
  for (let i = 0; i < fronds; i++) {
    const a = (i / fronds) * Math.PI * 2 + seed;
    const g = new THREE.BufferGeometry();
    const v = [],
      n = 5;
    const at = (k) => {
      const t = k / n;
      return [t * len, Math.sin(t * 2.2) * 0.75 - t * t * 1.5, 0.42 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.12))];
    };
    for (let k = 0; k < n; k++) {
      const [x0, y0, w0] = at(k),
        [x1, y1, w1] = at(k + 1);
      for (const s of [1, -1]) {
        const A = [x0, y0, 0],
          B = [x1, y1, 0],
          C = [x0, y0 - w0 * 0.45, s * w0],
          D = [x1, y1 - w1 * 0.45, s * w1];
        const q = s > 0 ? [A, C, B, B, C, D] : [A, B, C, B, D, C];
        for (const p of q) v.push(...p);
        for (const p of q.slice().reverse()) v.push(p[0], p[1] - 0.02, p[2]);
      }
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    parts.push(place(paint(g, leaf, { top: leafTop, jitter: 0.09, seed: i }), { x: 0.82, y: h - 0.05, ry: a }));
  }
  for (let i = 0; i < 3; i++)
    parts.push(ico(0.2, 0, 0x7a4a2a).translate(0.82 + Math.cos(i * 2.1) * 0.25, h - 0.2, Math.sin(i * 2.1) * 0.25));
  return merge(parts);
}
export function bush(o = {}) {
  const { r = 0.7, leaf = 0x4fbf57, leafTop = 0xa5ea6a, seed = 1, berry = null } = o;
  const R = rng(seed),
    parts = [];
  for (let i = 0; i < 3; i++) {
    const k = R.range(0.6, 1),
      g = roughen(new THREE.IcosahedronGeometry(r * k, 1), r * 0.08, seed + i);
    parts.push(
      paint(g.translate((i - 1) * r * 0.7, r * 0.5 * k, R.range(-0.3, 0.3) * r), leaf, { top: leafTop, seed: i }),
    );
  }
  if (berry != null)
    for (let i = 0; i < 5; i++)
      parts.push(ico(r * 0.12, 0, berry).translate(R.range(-1, 1) * r, r * R.range(0.5, 1), R.range(0.3, 0.7) * r));
  return merge(parts);
}
export function flower(o = {}) {
  const { color = 0xff7eb6, center = 0xffe066, stem = 0x4caf50, h = 0.55, petals = 5, r = 0.17 } = o;
  const parts = [cyl(0.025, 0.035, h, 4, stem)];
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2;
    parts.push(
      paint(
        new THREE.IcosahedronGeometry(r * 0.72, 0)
          .scale(1, 0.35, 0.8)
          .translate(r * 0.85, 0, 0)
          .rotateY(a)
          .translate(0, h, 0),
        color,
        { seed: i },
      ),
    );
  }
  parts.push(ico(r * 0.45, 0, center).translate(0, h + 0.03, 0));
  return merge(parts);
}
export function mushroom(o = {}) {
  const { h = 1, r = 0.7, cap = 0xff5d6c, dot = 0xfff4e0, stem = 0xfff0d8, seed = 1 } = o;
  const R = rng(seed);
  const capG = new THREE.SphereGeometry(r, 9, 5, 0, Math.PI * 2, 0, Math.PI * 0.55).scale(1, 0.8, 1).translate(0, h, 0);
  const parts = [
    cyl(r * 0.24, r * 0.34, h * 1.02, 7, stem),
    paint(capG, cap, { seed }),
    place(cyl(r * 0.9, r * 0.3, r * 0.14, 9, 0xffdcc0), { y: h - r * 0.2 }),
  ];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.28 + R(),
      t = R.range(0.25, 1.1);
    parts.push(
      paint(
        new THREE.IcosahedronGeometry(r * R.range(0.1, 0.17), 0).translate(
          Math.cos(a) * Math.sin(t) * r,
          h + Math.cos(t) * r * 0.8,
          Math.sin(a) * Math.sin(t) * r,
        ),
        dot,
      ),
    );
  }
  return merge(parts);
}
/** 크리스탈 군집 (mat:'glow' 또는 'std') */
export function crystal(o = {}) {
  const { h = 2, color = 0x7de3ff, top = 0xffffff, n = 5, seed = 1 } = o;
  const R = rng(seed),
    parts = [];
  for (let i = 0; i < n; i++) {
    const k = i === 0 ? 1 : R.range(0.35, 0.7),
      a = R() * 6.28,
      hh = h * k,
      rr = 0.2 * h * k * 0.75;
    const g = merge([
      cyl(rr, rr * 0.75, hh * 0.72, 6, color, { top, topMix: 0.5 }),
      place(cone(rr, hh * 0.28, 6, top), { y: hh * 0.72 }),
    ]);
    parts.push(
      place(g, {
        x: i ? Math.cos(a) * 0.24 * h : 0,
        z: i ? Math.sin(a) * 0.24 * h : 0,
        rz: i ? -Math.cos(a) * 0.45 : 0.05,
        rx: i ? Math.sin(a) * 0.45 : 0,
      }),
    );
  }
  return merge(parts);
}
export function cloud(o = {}) {
  const { s = 1, color = 0xffffff, bottom = 0xdfeaff, seed = 1, n = 6 } = o;
  const R = rng(seed),
    parts = [];
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1)) * 2 - 1,
      r = (1.15 - Math.abs(t) * 0.6) * R.range(0.8, 1.15) * s;
    const g = roughen(new THREE.IcosahedronGeometry(r, 1), 0.08 * s, seed + i).scale(1.2, 0.75, 1);
    parts.push(
      paint(g.translate(t * 2.6 * s, r * 0.35, R.range(-0.7, 0.7) * s), bottom, { top: color, jitter: 0.015 }),
    );
  }
  return merge(parts);
}
