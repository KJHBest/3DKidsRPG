// 붉은 바위: 두께가 들쭉날쭉한 지층 탑, 구멍 뚫린 아치, 얼굴 바위
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { C, TAU, at, tris } from './geo.js';

/** 아래는 어두운 자줏빛, 위로 갈수록 밝은 살구빛 */
const LAYERS = [0x8f4a56, 0xa9525a, 0xbd6256, 0xcc7458, 0xdc8a62, 0xe89f74, 0xf2b88a, 0xf9d2a6];
const PALE = 0xffe3bd;

/** 높이 h 를 0.6~2.6m 지층으로 나눈다. 단단한 층은 튀어나오고 무른 층은 파인다 */
function layersOf(h, R) {
  const list = [];
  let y = -1.2;
  let hard = R() < 0.5;
  while (y < h - 0.5) {
    const thick = Math.min(hard ? R.range(1.2, 2.6) : R.range(0.6, 1.3), h - y);
    const t = LP.clamp((y + thick / 2) / h);
    const deep = Math.min(LAYERS.length - 1, Math.floor(t * LAYERS.length + R.range(-0.4, 0.9)));
    const pale = !hard && R() < 0.3 && t > 0.25;
    list.push({
      y0: y,
      y1: y + thick,
      out: hard ? R.range(0.98, 1.07) : R.range(0.86, 0.94),
      c: pale ? PALE : LAYERS[Math.max(0, deep)],
    });
    y += thick;
    hard = !hard;
  }
  return list;
}

/**
 * 바위 탑. r 바닥 반지름, h 높이, taper 위로 갈수록 좁아지는 정도, seg 변의 수.
 * sx, sz 로 길쭉하게. 꼭대기는 평평해서 올라설 수 있다
 */
export function mesa({ r = 8, h = 16, seed = 1, seg = 12, taper = 0.24, sx = 1, sz = 1 } = {}) {
  const R = LP.rng(seed);
  const ring = Array.from({ length: seg }, (_, i) => 0.92 + 0.16 * Math.sin(i * 2.4 + seed) + R.range(-0.1, 0.1));
  const point = (i, out, y) => {
    const q = i % seg;
    const a = (q / seg) * TAU;
    const wob = 1 + LP.noise2(q * 1.3 + seed, y * 0.35, seed) * 0.07;
    const k = r * ring[q] * out * wob * (1 - taper * LP.clamp(y / h));
    return [Math.cos(a) * k * sx, y, Math.sin(a) * k * sz];
  };
  const by = new Map();
  const quad = (a, b, c, d, color) => {
    if (!by.has(color)) by.set(color, []);
    by.get(color).push(a, c, b, a, d, c);
  };
  const list = layersOf(h, R);
  list.forEach((l, j) => {
    const next = list[j + 1];
    for (let i = 0; i < seg; i++) {
      quad(
        point(i, l.out, l.y0),
        point(i + 1, l.out, l.y0),
        point(i + 1, l.out * 0.98, l.y1),
        point(i, l.out * 0.98, l.y1),
        l.c,
      );
      if (next) {
        const lip = next.out > l.out ? 0x9c5058 : 0xf0b088;
        quad(
          point(i, l.out * 0.98, l.y1),
          point(i + 1, l.out * 0.98, l.y1),
          point(i + 1, next.out, l.y1),
          point(i, next.out, l.y1),
          lip,
        );
      }
    }
  });
  const top = list[list.length - 1];
  const cap = [];
  for (let i = 0; i < seg; i++)
    cap.push([0, top.y1 + 0.35, 0], point(i + 1, top.out * 0.98, top.y1), point(i, top.out * 0.98, top.y1));
  const parts = [...by].map(([c, v], i) => tris(v, c, { jitter: 0.07, seed: seed + i }));
  parts.push(tris(cap, 0xffdca4, { jitter: 0.05, seed }));
  // 밑동을 감추는 모래 비탈
  const skirt = [];
  for (let i = 0; i < seg; i++) {
    const a = point(i, 1.32, -0.7);
    const b = point(i + 1, 1.32, -0.7);
    const c = point(i + 1, 0.95, 1.1 + (i % 3) * 0.35);
    const d = point(i, 0.95, 1.1 + ((i + 2) % 3) * 0.35);
    skirt.push(a, c, b, a, d, c);
  }
  parts.push(tris(skirt, 0xeaa57a, { jitter: 0.06, seed }));
  return LP.merge(parts);
}

/** 부딪히는 몸: 울퉁불퉁한 턱에 끼지 않게 매끈한 기둥 */
export const mesaBody = ({ r, h, taper = 0.24, sx = 1, sz = 1 }) =>
  new THREE.CylinderGeometry(r * (1 - taper) * 0.98, r * 1.02, h + 1.2, 14)
    .scale(sx, 1, sz)
    .translate(0, (h - 1.2) / 2, 0);

/** 길 위를 넘는 바위 아치. 발은 x=±w/2, 가장 높은 안쪽 천장 h */
export function arch({ w = 26, h = 12, t = 3.4, seed = 1 } = {}) {
  const R = LP.rng(seed);
  const pts = [
    [-w / 2 - 1.5, -2, 0],
    [-w / 2, h * 0.42, R.range(-1, 1)],
    [-w * 0.3, h * 0.92 + t * 0.5, 0],
    [w * 0.05, h + t, R.range(-1, 1)],
    [w * 0.34, h * 0.86 + t * 0.5, 0],
    [w / 2, h * 0.36, R.range(-1, 1)],
    [w / 2 + 2, -2, 0],
  ].map((p) => new THREE.Vector3(...p));
  const line = new THREE.CatmullRomCurve3(pts);
  const n = 26;
  const seg = 8;
  const g = new THREE.TubeGeometry(line, n, 1, seg);
  const p = g.attributes.position;
  const m = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    line.getPointAt(i / n, m);
    const foot = 1 + Math.pow(Math.abs(i / n - 0.5) * 2, 2) * 0.9;
    const k = t * foot * (i % 2 ? 0.92 : 1.06) * R.range(0.94, 1.06);
    for (let j = 0; j <= seg; j++) {
      const q = i * (seg + 1) + j;
      const wob = j % seg === 0 ? 1 : 1 + LP.noise2(i * 0.9, j * 1.7, seed) * 0.12;
      p.setXYZ(
        q,
        m.x + (p.getX(q) - m.x) * k * wob,
        m.y + (p.getY(q) - m.y) * k * 0.86 * wob,
        m.z + (p.getZ(q) - m.z) * k * 1.15 * wob,
      );
    }
  }
  const out = LP.paint(g, 0xffffff, { jitter: 0 });
  return stripe(out, h + t * 1.8, seed);
}

/** 면마다 높이에 따라 지층 색을 입힌다 */
export function stripe(geo, h, seed = 1) {
  const R = LP.rng(seed + 40);
  const list = layersOf(h, R);
  const p = geo.attributes.position;
  const n = geo.attributes.normal;
  const col = geo.attributes.color;
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i += 3) {
    const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
    const l = list.find((q) => y < q.y1) ?? list[list.length - 1];
    c.set(n.getY(i) > 0.62 ? 0xffd9a2 : l.c).multiplyScalar(1 + (R() - 0.5) * 0.12);
    for (let q = 0; q < 3; q++) col.setXYZ(i + q, c.r, c.g, c.b);
  }
  return geo;
}

/** 밑동에 흩어진 돌무더기 */
export function rubble({ r = 3, n = 6, seed = 1 } = {}) {
  const R = LP.rng(seed);
  const parts = [];
  for (let i = 0; i < n; i++) {
    const a = R() * TAU;
    const d = Math.sqrt(R()) * r;
    const s = R.range(0.35, 1.1);
    parts.push(
      at(LP.rock(s, LAYERS[2 + (i % 4)], { seed: seed + i, up: 0xffdcae }), {
        x: Math.cos(a) * d,
        z: Math.sin(a) * d,
        y: -0.15,
        ry: a,
      }),
    );
  }
  return LP.merge(parts);
}

/** 바위에 새겨진 거대한 슬라임 얼굴. 반쯤 모래에 묻혀 있다 */
export function stoneFace({ r = 9, seed = 1, sleepy = false } = {}) {
  const head = LP.roughen(new THREE.IcosahedronGeometry(r, 3).scale(1.12, 0.86, 0.9), 0.35, seed);
  const parts = [stripe(LP.paint(head.translate(0, r * 0.28, 0), 0xffffff), r * 1.2, seed)];
  const dark = 0x5d2f45;
  for (const s of [-1, 1]) {
    const eye = new THREE.IcosahedronGeometry(r * 0.17, 1);
    if (sleepy) eye.scale(1.5, 0.22, 0.5);
    else eye.scale(0.85, 1.25, 0.5);
    parts.push(LP.paint(eye.translate(s * r * 0.4, r * 0.48, r * 0.83), dark));
    parts.push(
      LP.paint(
        new THREE.IcosahedronGeometry(r * 0.13, 1).scale(1.4, 0.8, 0.5).translate(s * r * 0.66, r * 0.24, r * 0.74),
        0xf08a78,
      ),
    );
  }
  const smile = new THREE.TorusGeometry(r * 0.15, r * 0.035, 5, 9, Math.PI);
  parts.push(at(LP.paint(smile, dark), { y: r * 0.32, z: r * 0.92, rz: Math.PI }));
  // 이마의 금빛 문장과 부서진 왕관
  parts.push(at(LP.torus(r * 0.13, r * 0.04, 5, 12, C.gold), { y: r * 0.82, z: r * 0.72, rx: -0.5 }));
  for (let i = -2; i <= 2; i++) {
    const tall = i % 2 ? 0.2 : 0.32;
    parts.push(
      at(LP.cone(r * 0.13, r * tall, 4, i % 2 ? C.gold : C.teal), {
        x: i * r * 0.26,
        y: r * (1.08 - Math.abs(i) * 0.05),
        z: r * 0.18,
        rz: -i * 0.12,
      }),
    );
  }
  return LP.merge(parts);
}
