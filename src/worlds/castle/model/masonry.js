// 돌과 벽돌: 팔레트, 벽돌 벽, 원통, 바닥 타일, 계단, 난간. 함수는 모두 '바닥 y=0, 정면 +Z' 지오메트리를 돌려준다.
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { hedge } from './garden.js';

const { box, cyl, merge, bevelBox } = LP;
const TAU = Math.PI * 2;

/** 성곽 팔레트: 남보라 밤 + 청회색 돌 + 금빛 포인트 */
export const C = {
  stone: 0x8d97b6,
  stoneDk: 0x737da4,
  stoneLt: 0xb9c0d6,
  trim: 0xd6d3e2,
  floor: 0xbdb6cc,
  floorDk: 0x9690b6,
  roof: 0x5a48b8,
  roofLt: 0x8a74e0,
  roofRose: 0xa8487e,
  roofRoseLt: 0xd8709c,
  gold: 0xf2c14e,
  goldLt: 0xffe39a,
  window: 0xffb648,
  windowLt: 0xffe6a0,
  wood: 0x9a6a4a,
  woodDk: 0x6d4638,
  rose: 0xf0568a,
  roseLt: 0xffa3c4,
  roseWh: 0xfff0f2,
  hedge: 0x2f7d6c,
  hedgeLt: 0x68b88c,
  cloth: 0x7a4fd0,
  cream: 0xfff0d2,
  moon: 0xfff1c4,
};

/** 사각형 단위로 색을 쌓는 작은 지오메트리 빌더 (면 순서는 바깥에서 볼 때 반시계) */
export class Quads {
  constructor(seed = 1) {
    this.p = [];
    this.c = [];
    this.r = LP.rng(seed);
    this.k = new THREE.Color();
  }
  quad(a, b, c, d, color, jitter = 0.08) {
    this.k.set(color).multiplyScalar(1 + (this.r() * 2 - 1) * jitter);
    for (const v of [a, b, c, a, c, d]) {
      this.p.push(...v);
      this.c.push(this.k.r, this.k.g, this.k.b);
    }
  }
  tri(a, b, c, color, jitter = 0.08) {
    this.k.set(color).multiplyScalar(1 + (this.r() * 2 - 1) * jitter);
    for (const v of [a, b, c]) {
      this.p.push(...v);
      this.c.push(this.k.r, this.k.g, this.k.b);
    }
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.computeVertexNormals();
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    return g;
  }
}
/** 벽돌 하나의 색: 대부분 기본색, 가끔 밝거나 짙은 돌. 아래로 갈수록 이끼 낀 듯 어둡다 */
function brickColor(r, o, k) {
  const v = r(),
    c = new THREE.Color(v < 0.12 ? (o.light ?? C.stoneLt) : v < 0.3 ? (o.dark ?? C.stoneDk) : (o.color ?? C.stone));
  return c.lerp(new THREE.Color(o.base ?? 0x46527e), (1 - k) ** 2 * 0.55);
}
/** 벽돌 벽(중심 x,z, 바닥 y=0). o:{bw,bh 벽돌 크기, color,dark,light,base, bottom:바닥 깊이, seed} */
export function brickWall(w, h, d, o = {}) {
  const q = new Quads(o.seed ?? 5),
    bw = o.bw ?? 2,
    bh = o.bh ?? 1.05,
    y0 = o.bottom ?? 0,
    rows = Math.max(1, Math.round((h - y0) / bh)),
    rh = (h - y0) / rows;
  const face = (len, at) => {
    for (let r = 0; r < rows; r++) {
      const ya = y0 + r * rh,
        yb = ya + rh,
        k = (r + 0.5) / rows;
      for (let u = r % 2 ? -bw / 2 : 0; u < len - 0.01; u += bw) {
        const a = Math.max(0, u),
          b = Math.min(len, u + bw);
        if (b - a < 0.05) continue;
        q.quad(at(a, ya), at(b, ya), at(b, yb), at(a, yb), brickColor(q.r, o, k), 0.05);
      }
    }
  };
  const x = w / 2,
    z = d / 2;
  face(w, (u, y) => [-x + u, y, z]);
  face(w, (u, y) => [x - u, y, -z]);
  face(d, (u, y) => [x, y, z - u]);
  face(d, (u, y) => [-x, y, -z + u]);
  q.quad([-x, h, z], [x, h, z], [x, h, -z], [-x, h, -z], o.top ?? C.floor, 0.02);
  return q.build();
}
/** 벽돌 원통. o:{n 변 수, bh, rt 위 반지름, bottom, top:false면 뚜껑 없음} */
export function drum(r, h, o = {}) {
  const q = new Quads(o.seed ?? 7),
    n = o.n ?? 14,
    y0 = o.bottom ?? 0,
    rows = Math.max(1, Math.round((h - y0) / (o.bh ?? 1.3))),
    rt = o.rt ?? r;
  const P = (i, y, rr) => [Math.cos((i / n) * TAU) * rr, y, Math.sin((i / n) * TAU) * rr];
  for (let j = 0; j < rows; j++) {
    const ya = y0 + ((h - y0) * j) / rows,
      yb = y0 + ((h - y0) * (j + 1)) / rows,
      ra = LP.lerp(r, rt, j / rows),
      rb = LP.lerp(r, rt, (j + 1) / rows);
    for (let i = 0; i < n; i++)
      q.quad(
        P(i + 1, ya, ra),
        P(i, ya, ra),
        P(i, yb, rb),
        P(i + 1, yb, rb),
        brickColor(q.r, o, (j + 0.5) / rows),
        0.05,
      );
  }
  if (o.top !== false)
    for (let i = 0; i < n; i++) q.tri([0, h, 0], P(i + 1, h, rt), P(i, h, rt), o.top ?? C.floor, 0.05);
  return q.build();
}
/** 원형 바닥 타일. rings: [[안r, 바깥r, 칸수, 색A, 색B], ...] (윗면만, y=0) */
export function roundFloor(rings, seed = 3) {
  const q = new Quads(seed),
    P = (a, r) => [Math.cos(a) * r, 0, Math.sin(a) * r];
  const N = 96,
    fit = [8, 12, 16, 24, 32, 48],
    k = q.k; // 모든 고리를 96등분에 맞춰 틈이 생기지 않게
  rings.forEach(([r0, r, want, c0, c1], idx) => {
    const n = fit.reduce((b, v) => (Math.abs(v - want) < Math.abs(b - want) ? v : b)),
      sub = N / n,
      r1 = idx === rings.length - 1 ? r * 0.98 : r;
    for (let i = 0; i < n; i++) {
      const c = k
        .set(i % 2 ? c1 : c0)
        .multiplyScalar(1 + (q.r() * 2 - 1) * 0.05)
        .clone();
      for (let j = 0; j < sub; j++) {
        const a = ((i * sub + j) / N) * TAU,
          b = a + TAU / N;
        if (r0 < 0.01) q.tri([0, 0, 0], P(b, r1), P(a, r1), c, 0);
        else q.quad(P(a, r0), P(b, r0), P(b, r1), P(a, r1), c, 0);
      }
    }
  });
  return q.build();
}
/** 사각 포석 바닥(윗면만). pick(i,j,r)=>색 */
export function tileFloor(w, d, size, pick, seed = 4, gap = 0.05) {
  const q = new Quads(seed),
    nx = Math.round(w / size),
    nz = Math.round(d / size),
    sx = w / nx,
    sz = d / nz;
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const c = pick(i, j, q.r);
      if (c == null) continue;
      const x = -w / 2 + i * sx + gap,
        z = -d / 2 + j * sz + gap,
        X = x + sx - gap * 2,
        Z = z + sz - gap * 2,
        y = q.r() * 0.03;
      q.quad([x, y, Z], [X, y, Z], [X, y, z], [x, y, z], c, 0.07);
    }
  return q.build();
}

/** 계단: z=0에서 -Z로 run만큼 가며 rise만큼 오른다 */
export function stairs(w, rise, run, n, color = C.stoneLt) {
  const parts = [];
  for (let i = 0; i < n; i++)
    parts.push(
      box(w, (rise * (i + 1)) / n, run / n + 0.02, i % 2 ? color : C.trim, { jitter: 0.04, seed: i }).translate(
        0,
        0,
        (-(i + 0.5) * run) / n,
      ),
    );
  return merge(parts);
}
export const boxCol = (w, h, d, y = 0) => new THREE.BoxGeometry(w, h, d).toNonIndexed().translate(0, y + h / 2, 0);
/** 항아리 기둥 난간 (길이 X) */
export function balustrade(len) {
  const parts = [box(len, 0.22, 0.7, C.stoneLt), box(len, 0.2, 0.75, C.trim).translate(0, 0.95, 0)],
    n = Math.round(len / 0.75);
  for (let i = 0; i < n; i++)
    parts.push(cyl(0.11, 0.2, 0.75, 6, i % 2 ? C.stoneLt : C.trim).translate(-len / 2 + ((i + 0.5) * len) / n, 0.2, 0));
  for (const s of [-1, 0, 1]) parts.push(bevelBox(0.8, 1.4, 0.9, 0.08, C.stoneLt).translate(s * (len / 2 - 0.4), 0, 0));
  return merge(parts);
}
