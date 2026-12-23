// 떠 있는 섬 만들기: 매끈한 가장자리로 오려 낸 땅 + 아래로 매달린 바위(또는 둥근 행성) + 구름 치마
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { edge, topOf, rimPoint } from './map.js';
import { softCloud } from './shapes.js';

const { smooth, noise2 } = LP;
const TAU = Math.PI * 2;

/** 다각형을 k번째 값의 0에서 [안(음수), 밖]으로 가른다 */
function split(poly, k) {
  const inside = [];
  const outside = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    (a[k] < 0 ? inside : outside).push(a);
    if (a[k] < 0 === b[k] < 0) continue;
    const t = a[k] / (a[k] - b[k]);
    const m = a.map((v, q) => v + (b[q] - v) * t);
    inside.push(m);
    outside.push(m);
  }
  return [inside, outside];
}
/** paint 목록 → [{d:(x,z)=>거리, color}] (테두리 색은 넓은 층으로 먼저 깐다) */
function layersOf(paint) {
  const out = [];
  for (const p of paint ?? []) {
    const base =
      p.d ?? (p.pts ? (x, z) => LP.distToPath(x, z, p.pts).d - (p.w ?? 5) / 2 : (x, z) => Math.hypot(x - p.x, z - p.z) - p.r);
    const d = p.wob ? (x, z) => base(x, z) + noise2(x * 0.13, z * 0.13, p.seed ?? 5) * p.wob : base;
    const slope = p.slope ?? 0.45;
    if (p.edge != null) out.push({ d: (x, z) => d(x, z) - (p.edgeW ?? 1), color: p.edge, slope });
    out.push({ d, color: p.color, slope });
  }
  return out;
}

/** 윗면: 네모 격자를 섬 가장자리와 길 경계에서 잘라 칠한다. 반환: 높이 함수 */
function topSurface(b, s, o) {
  const seg = o.seg ?? 2.5;
  const nx = Math.ceil((s.rx * 2.3) / seg);
  const nz = Math.ceil((s.rz * 2.3) / seg);
  const x0 = s.x - (nx * seg) / 2;
  const z0 = s.z - (nz * seg) / 2;
  const layers = layersOf(o.paint);
  const grid = [];
  for (let j = 0; j <= nz; j++) {
    for (let i = 0; i <= nx; i++) {
      const x = x0 + i * seg;
      const z = z0 + j * seg;
      const e = edge(s, x, z);
      grid.push([x, topOf(s, x, z), z, e, ...(e < seg * 2 ? layers.map((l) => l.d(x, z)) : layers.map(() => 1))]);
    }
  }
  const at = (i, j) => grid[j * (nx + 1) + i];
  const R = LP.rng(s.seed);
  const c = new THREE.Color();
  const pos = [];
  const col = [];
  const a = new THREE.Vector3();
  const u = new THREE.Vector3();
  const emit = (poly, color, shade) => {
    c.set(color).multiplyScalar(shade);
    for (let i = 1; i < poly.length - 1; i++) {
      for (const v of [poly[0], poly[i], poly[i + 1]]) {
        pos.push(v[0], v[1], v[2]);
        col.push(c.r, c.g, c.b);
      }
    }
  };
  const tri = (p, q, r) => {
    if (p[3] >= 0 && q[3] >= 0 && r[3] >= 0) return;
    a.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
    u.set(r[0] - p[0], r[1] - p[1], r[2] - p[2]);
    const slope = 1 - a.cross(u).normalize().y;
    const luck = R();
    const shade = 1 + (R() - 0.5) * (o.jitter ?? 0.08);
    const mid = [0, 1, 2, 3].map((k) => (p[k] + q[k] + r[k]) / 3);
    let parts = [{ v: split([p, q, r], 3)[0], color: null }];
    layers.forEach((l, k) => {
      if (slope > l.slope || Math.min(p[4 + k], q[4 + k], r[4 + k]) >= 0) return;
      parts = parts.flatMap((part) => {
        const [inside, outside] = split(part.v, 4 + k);
        return [
          { v: outside, color: part.color },
          { v: inside, color: l.color },
        ].filter((f) => f.v.length > 2);
      });
    });
    for (const f of parts) emit(f.v, f.color ?? o.color(mid[0], mid[1], mid[2], slope, luck, mid[3]), shade);
  };
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const [p, q, r, t] = [at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)];
      if ((i + j) & 1) {
        tri(p, r, q);
        tri(t, q, r);
      } else {
        tri(p, t, q);
        tri(p, r, t);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  b.add(g, { far: true, cast: o.cast ?? false });
  return (x, z) => {
    if (edge(s, x, z) > -0.3) return null;
    const fx = (x - x0) / seg;
    const fz = (z - z0) / seg;
    const i = Math.floor(fx);
    const j = Math.floor(fz);
    const m = fx - i;
    const n = fz - j;
    const [h00, h10, h01, h11] = [at(i, j)[1], at(i + 1, j)[1], at(i, j + 1)[1], at(i + 1, j + 1)[1]];
    if ((i + j) & 1)
      return m + n < 1 ? h00 + (h10 - h00) * m + (h01 - h00) * n : h11 + (h01 - h11) * (1 - m) + (h10 - h11) * (1 - n);
    return m > n ? h00 + (h10 - h00) * m + (h11 - h10) * n : h00 + (h11 - h01) * m + (h01 - h00) * n;
  };
}

/** 아랫면: 가장자리 턱 → 매달린 바위. ball이면 매끈한 반구 */
function underside(b, s, o) {
  const n = s.small ? 22 : 46;
  const R = LP.rng(s.seed + 7);
  const wob = Array.from({ length: n }, () => R.range(0.86, 1.12));
  const D = s.deep;
  const ball = s.under === 'ball';
  const rows = [
    [0.965, 0, -0.5],
    [0.975, 0.24, 0],
    [1.012, 0.2, 0],
    [1.03, -0.7, 0],
    [1.0, -1.9, 0],
  ];
  if (ball) for (let i = 1; i <= 7; i++) rows.push([Math.cos((i / 7) * 1.5), -2 - Math.sin((i / 7) * 1.5) * D, 0.0]);
  else rows.push([0.93, -D * 0.2, 1], [0.7, -D * 0.42, 1], [0.5, -D * 0.6, 1.4], [0.26, -D * 0.84, 1.6], [0.03, -D, 0]);
  const pts = rows.map(([k, y, w], r) =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * TAU;
      const f = w > 0 ? 1 + (wob[(i + r) % n] - 1) * w : 1;
      const [x, z] = rimPoint(s, a, k * f);
      const [ex, ez] = rimPoint(s, a, 0.99);
      const base = r < 5 ? topOf(s, ex, ez) : s.y;
      return [x, base + y + (w > 0 ? (wob[(i * 3 + r) % n] - 1) * D * 0.25 : w), z];
    }),
  );
  const lip = [];
  const rock = [];
  for (let r = 0; r < rows.length - 1; r++) {
    for (let i = 0; i < n; i++) {
      const [p, q] = [pts[r][i], pts[r][(i + 1) % n]];
      const [v, w] = [pts[r + 1][i], pts[r + 1][(i + 1) % n]];
      (r < 4 ? lip : rock).push(...p, ...q, ...w, ...p, ...w, ...v);
    }
  }
  const geo = (v) => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  b.add(LP.paint(geo(lip), o.lip ?? 0xfff3df, { jitter: 0.05, seed: s.seed }), { far: true, cast: false });
  b.add(LP.paint(geo(rock), o.deep ?? 0x3b3478, { top: o.side ?? 0x7d6bb8, jitter: 0.1, seed: s.seed }), {
    far: true,
    collide: false,
    cast: false,
  });
}

/** 섬 허리에 걸린 구름 뭉치. 떠 있다는 느낌을 주고 바위와 하늘의 경계를 부드럽게 한다 */
function skirt(b, s, o) {
  const R = LP.rng(s.seed + 40);
  const n = o.skirt ?? (s.small ? 3 : 9);
  const parts = [];
  const shapes = [0, 1, 2].map((i) =>
    softCloud({
      r: 1,
      seed: s.seed * 3 + i,
      n: s.small ? 3 : 4,
      detail: 1,
      light: o.cloud ?? 0xfff2e6,
      dark: o.cloudShade ?? 0x8f9be0,
      flat: true,
    }),
  );
  for (let i = 0; i < n; i++) {
    const a = ((i + R() * 0.6) / n) * TAU;
    const size = s.small ? R.range(1.6, 2.4) : R.range(3.4, 6.4);
    const [x, z] = rimPoint(s, a, s.small ? 0.92 : R.range(0.93, 1.0));
    parts.push(LP.place(shapes[i % 3].clone(), { x, y: s.y - (s.small ? 3 : R.range(5, 9)), z, ry: -a + Math.PI / 2, s: size }));
  }
  b.add(LP.merge(parts), { mat: 'cloud', far: true });
}

/**
 * 섬 하나를 세운다. s: map.js의 섬, o: { color(x,y,z,slope,r,edge), paint, lip, side, deep(바위 색), skirt, cloud, seg }
 * 땅 높이는 b.heightAt 으로 바로 쓸 수 있다.
 */
export function buildIsle(b, s, o) {
  const at = topSurface(b, s, o);
  b.terrains.push({ at: (x, z) => (Math.abs(x - s.x) > s.rx * 1.2 || Math.abs(z - s.z) > s.rz * 1.2 ? null : at(x, z)) });
  underside(b, s, o);
  skirt(b, s, o);
  return s;
}

/** 두 색을 노이즈로 섞는 바탕색. rock: 비탈 색 */
export function blend(list, rock, o = {}) {
  const cols = list.map((c) => new THREE.Color(c));
  const stone = new THREE.Color(rock);
  const out = new THREE.Color();
  return (x, y, z, slope, luck) => {
    if (slope > (o.steep ?? 0.3)) return out.copy(stone).offsetHSL(0, 0, (luck - 0.5) * 0.06);
    const k = LP.clamp(LP.fbm2(x * 0.035, z * 0.035, o.seed ?? 4, 3) * 0.9 + 0.5 + (luck - 0.5) * 0.25) * (cols.length - 1);
    const i = Math.min(cols.length - 2, Math.floor(k));
    out.copy(cols[i]).lerp(cols[i + 1], smooth(0.15, 0.85, k - i));
    return slope > 0.12 ? out.lerp(stone, smooth(0.12, o.steep ?? 0.3, slope) * 0.6) : out;
  };
}
