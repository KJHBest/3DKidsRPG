// 섬과 섬을 잇는 길: 무지개 다리, 구름 징검돌
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { softCloud, flatStar } from './shapes.js';

const PASTEL = [0xff8f96, 0xffbd73, 0xffe88a, 0x92e3a0, 0x86ccff, 0xbda6ff];
const CREAM = 0xfff4e2;

/** 섬 위에 겹치는 끝은 땅 바로 위로 붙인다. 섬 가장자리 턱(0.24m)이 다리를 뚫지 않게 그 근처는 더 띄운다 */
function floorUnder(b, x, z, [tx, tz], half) {
  let top = -Infinity;
  let rim = false;
  for (const along of [-2.4, 0, 2.4]) {
    for (const across of [-half, 0, half]) {
      const h = b.heightAt(x + tx * along - tz * across, z + tz * along + tx * across);
      if (h == null) rim = true;
      else top = Math.max(top, h);
    }
  }
  return top + (rim ? 0.36 : 0.07);
}

/** 다리 가운데 선. t 0..1 → {x,y,z} */
function deckLine(b, from, to, o) {
  const y0 = o.y0 ?? b.heightAt(from[0], from[1]);
  const y1 = o.y1 ?? b.heightAt(to[0], to[1]);
  const dx = to[0] - from[0];
  const dz = to[1] - from[1];
  const len = Math.hypot(dx, dz);
  const bow = o.bow ?? 0;
  const [nx, nz] = [-dz / len, dx / len];
  const n = Math.max(8, Math.round(len / 2.2));
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const s = Math.sin(t * Math.PI);
    const x = from[0] + dx * t + nx * bow * s;
    const z = from[1] + dz * t + nz * bow * s;
    const ease = t + (LP.smooth(0, 1, t) - t) * 0.35;
    const y = y0 + (y1 - y0) * ease + (o.arch ?? 1.4) * s;
    pts.push({ x, z, y: Math.max(y, floorUnder(b, x, z, [dx / len, dz / len], (o.w ?? 7) / 2)) });
  }
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)];
    const c = pts[Math.min(n, i + 1)];
    const l = Math.hypot(c.x - a.x, c.z - a.z);
    p.nx = -(c.z - a.z) / l;
    p.nz = (c.x - a.x) / l;
    p.ry = Math.atan2(c.x - a.x, c.z - a.z);
  });
  return pts;
}

/**
 * 넓은 무지개 다리. from,to: [x,z] (섬 안쪽 3m쯤에서 시작). o:{w 폭 7, arch 가운데 솟음, bow 옆으로 휨, y0,y1}
 * 옆에는 낮은 턱과 보이지 않는 벽이 있어 걷다가 떨어지지 않는다(점프로는 넘을 수 있다).
 */
export function rainbowBridge(b, from, to, o = {}) {
  const w = o.w ?? 7;
  const pts = deckLine(b, from, to, o);
  const pos = [];
  const col = [];
  const c = new THREE.Color();
  const quad = (p, q, r, s, color) => {
    c.set(color);
    for (const v of [p, q, r, q, s, r]) {
      pos.push(...v);
      col.push(c.r, c.g, c.b);
    }
  };
  const side = (p, k, y) => [p.x + p.nx * k, p.y + y, p.z + p.nz * k];
  const half = w / 2;
  const edge = half + 0.42;
  // 옆으로 자른 모양: [거리, 높이] 사이마다 색 하나
  const strip = [
    [-edge, -0.75],
    [-edge, 0.34],
    [-half, 0.34],
    [-half, 0],
  ];
  const cols = [CREAM, CREAM, CREAM];
  PASTEL.forEach((color, i) => {
    strip.push([-half + ((i + 1) / 6) * w, 0]);
    cols.push(color);
  });
  strip.push([half, 0.34], [edge, 0.34], [edge, -0.75], [-edge, -0.75]);
  cols.push(CREAM, CREAM, CREAM, 0xc9b8f0);
  for (let i = 0; i < pts.length - 1; i++) {
    for (let k = 0; k < cols.length; k++) {
      const [a, d] = [strip[k], strip[k + 1]];
      quad(
        side(pts[i], a[0], a[1]),
        side(pts[i], d[0], d[1]),
        side(pts[i + 1], a[0], a[1]),
        side(pts[i + 1], d[0], d[1]),
        cols[k],
      );
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  b.add(g, { far: true, cast: false });
  railing(b, pts, half);
  b.terrains.push({ at: (x, z) => deckHeight(pts, x, z, half) });
  const at = (t) => {
    const f = LP.clamp(t) * (pts.length - 1);
    const i = Math.min(pts.length - 2, Math.floor(f));
    const [p, q] = [pts[i], pts[i + 1]];
    const k = f - i;
    return { x: LP.lerp(p.x, q.x, k), y: LP.lerp(p.y, q.y, k), z: LP.lerp(p.z, q.z, k), ry: p.ry };
  };
  if (o.coins) {
    for (let i = 0; i < o.coins; i++) {
      const p = at((i + 0.5) / o.coins);
      b.coin(p.x, p.y + 0.9, p.z);
    }
  }
  return { at, pts };
}

/** 난간: 보이지 않는 벽 + 별이 달린 기둥과 구름 받침 */
function railing(b, pts, half) {
  const posts = [];
  const puffs = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [p, q] = [pts[i], pts[i + 1]];
    const mid = { x: (p.x + q.x) / 2, y: Math.min(p.y, q.y), z: (p.z + q.z) / 2 };
    const len = Math.hypot(q.x - p.x, q.z - p.z) + 0.3;
    const open = i < 2 || i > pts.length - 4;
    for (const s of [-1, 1]) {
      const k = (half + 0.2) * s;
      if (!open) b.wall(mid.x + p.nx * k, mid.y - 0.3, mid.z + p.nz * k, 0.5, 1.9, len, p.ry);
    }
    if (i % 4 === 1)
      for (const s of [-1, 1])
        posts.push({ x: p.x + p.nx * (half + 0.2) * s, y: p.y + 0.3, z: p.z + p.nz * (half + 0.2) * s, ry: p.ry });
    if (i % 5 === 3) puffs.push({ x: p.x, y: p.y - 3.1, z: p.z, ry: p.ry + Math.PI / 2 });
  }
  b.scatter(LP.merge([LP.cyl(0.1, 0.14, 1.1, 6, CREAM), LP.place(flatStar(0.34, 0xffdf6e), { y: 1.35 })]), posts, {
    cast: true,
    far: 92,
  });
  b.scatter(softCloud({ r: 2.3, n: 4, seed: 9, spread: 1.15, detail: 1 }), puffs, { mat: 'cloud', far: 240 });
}
function deckHeight(pts, x, z, half) {
  let best = null;
  for (let i = 0; i < pts.length - 1; i++) {
    const [p, q] = [pts[i], pts[i + 1]];
    const dx = q.x - p.x;
    const dz = q.z - p.z;
    const t = ((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz);
    if (t < -0.02 || t > 1.02) continue;
    const d = Math.abs((x - p.x) * p.nx + (z - p.z) * p.nz);
    if (d > half) continue;
    const y = p.y + (q.y - p.y) * t;
    if (best == null || y > best) best = y;
  }
  return best;
}

/** 폭신한 구름 발판 하나 (윗면이 평평한 원). y는 밟는 높이 */
export function cloudStep(b, x, y, z, r = 3, o = {}) {
  const g = softCloud({
    r: r * 0.62,
    n: 5,
    seed: o.seed ?? Math.round(x + z),
    light: o.light ?? 0xffffff,
    dark: o.dark ?? 0xa9b4f0,
  });
  g.computeBoundingBox();
  const top = g.boundingBox.max.y;
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, Math.min(p.getY(i), top * 0.62));
  b.add(LP.place(g, { x, y: y - top * 0.62, z, ry: o.ry ?? 0, sz: 1.25 }), { mat: 'cloud', far: true, collide: false });
  b.level.physics.addStatic(new THREE.CylinderGeometry(r, r * 0.8, 1, 12).translate(x, y - 0.5, z));
  b.terrains.push({ at: (px, pz) => (Math.hypot(px - x, pz - z) < r - 0.2 ? y : null) });
}
/** 구름 징검돌 길. from,to: [x,y,z]. 사이에 n개를 살짝 지그재그로 놓는다 */
export function cloudPath(b, from, to, n, o = {}) {
  const dx = to[0] - from[0];
  const dz = to[2] - from[2];
  const l = Math.hypot(dx, dz);
  const out = [];
  for (let i = 1; i <= n; i++) {
    const t = i / (n + 1);
    const k = (i % 2 ? 1 : -1) * (o.zig ?? 1.6);
    const at = [from[0] + dx * t - (dz / l) * k, from[1] + (to[1] - from[1]) * t, from[2] + dz * t + (dx / l) * k];
    cloudStep(b, ...at, o.r ?? 2.9, { seed: i * 7 + n, ...o });
    if (o.coins !== false) b.coin(at[0], at[1] + 0.9, at[2]);
    out.push(at);
  }
  return out;
}
