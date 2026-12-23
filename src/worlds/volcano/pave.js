// 길 바닥: 구역마다 재질이 다르다. 널빤지·온천 돌판·뼈·석회 계단·침목과 레일·재와 불씨 금·현무암
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { ROADS } from './layout.js';
import { zoneAt } from './ground.js';

const TAU = Math.PI * 2;
/** 길을 step 간격으로 걸으며 자리·방향·지나온 거리를 준다 */
function walk(pts, step, fn) {
  let left = step / 2;
  let gone = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1];
    const [dx, dz] = [pts[i][0] - ax, pts[i][1] - az];
    const l = Math.hypot(dx, dz);
    if (!l) continue;
    for (; left < l; left += step) fn(ax + (dx * left) / l, az + (dz * left) / l, dx / l, dz / l, gone + left);
    left -= l;
    gone += l;
  }
}

/** 땅에 붙는 납작한 조각들을 모아 24m 칸마다 한 덩어리로 굽는다 */
class Tiles {
  constructor(b) {
    this.b = b;
    this.R = LP.rng(909);
    this.cells = new Map();
    this.c = new THREE.Color();
  }
  y(x, z) {
    return this.b.heightAt(x, z) ?? 0;
  }
  cell(x, z) {
    const k = Math.floor(x / 24) + '|' + Math.floor(z / 24);
    if (!this.cells.has(k)) this.cells.set(k, { p: [], c: [] });
    return this.cells.get(k);
  }
  /** 볼록한 다각형 돌판. ring: [[x, z], ...], lift: 땅에서 뜬 높이 */
  slab(ring, hex, lift = 0.07) {
    const n = ring.length;
    // 윗면이 하늘을 보도록 도는 방향을 맞춘다
    const area = ring.reduce((s, [x, z], i) => s + x * ring[(i + 1) % n][1] - ring[(i + 1) % n][0] * z, 0);
    if (area < 0) ring = [...ring].reverse();
    const mx = ring.reduce((s, p) => s + p[0], 0) / n;
    const mz = ring.reduce((s, p) => s + p[1], 0) / n;
    const out = this.cell(mx, mz);
    const shade = 1 + (this.R() - 0.5) * 0.16;
    this.c.set(hex).multiplyScalar(shade);
    const top = ring.map(([x, z]) => [x, this.y(x, z) + lift, z]);
    const mid = [mx, this.y(mx, mz) + lift + 0.02, mz];
    const push = (a, q, r, k) => {
      out.p.push(...a, ...q, ...r);
      for (let i = 0; i < 3; i++) out.c.push(this.c.r * k, this.c.g * k, this.c.b * k);
    };
    top.forEach((a, i) => {
      const q = top[(i + 1) % n];
      push(mid, q, a, 1);
      // 옆면: 두께가 보여야 돌판 같다
      if (lift < 0.1) return;
      const [a0, q0] = [a, q].map(([x, y, z]) => [x, y - lift - 0.05, z]);
      push(a, q, a0, 0.7);
      push(q, q0, a0, 0.7);
    });
  }
  /** 둥글둥글한 돌: 가운데, 방향, 반길이 둘, 변 수 */
  stone(x, z, dx, dz, w, l, n, hex, lift) {
    const { R } = this;
    const phase = R() * TAU;
    const ring = Array.from({ length: n }, (_, i) => {
      const a = phase - (i / n) * TAU;
      const [u, v] = [Math.cos(a) * w * R.range(0.86, 1.1), Math.sin(a) * l * R.range(0.86, 1.1)];
      return [x + dz * u + dx * v, z - dx * u + dz * v];
    });
    this.slab(ring, hex, lift);
  }
  bake() {
    for (const { p, c } of this.cells.values()) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
      g.computeVertexNormals();
      this.b.add(g, { collide: false });
    }
  }
}

const bone = () =>
  LP.merge([
    LP.cyl(0.09, 0.09, 1, 6, 0xfff0d2).rotateZ(Math.PI / 2).translate(0.5, 0, 0),
    ...[-0.55, 0.55].flatMap((x) => [-0.1, 0.1].map((z) => LP.ico(0.15, 0, 0xfff6e2).translate(x, 0, z))),
  ]);

export function pave(b) {
  const T = new Tiles(b);
  const { R } = T;
  const cracks = [];
  const off = (x, z, dx, dz, s) => [x + dz * s, z - dx * s];
  const wood = [0x8a6a5c, 0x9c7a66, 0x75584f];
  const LOOK = {
    /** 검은 모래 위의 널빤지 길 */
    beach: { step: 0.92, lay: (x, z, dx, dz, i) => {
      if (LP.noise2(i * 0.31, 2.2, 5) < -0.5) return;
      const [w, turn, s] = [R.range(1.75, 2.15), R.range(-0.08, 0.08), R.range(-0.16, 0.16)];
      const [ux, uz] = [dz * Math.cos(turn) + dx * Math.sin(turn), -dx * Math.cos(turn) + dz * Math.sin(turn)];
      const [vx, vz] = [-uz, ux];
      const at = (a, c) => [x + ux * (a + s) + vx * c, z + uz * (a + s) + vz * c];
      T.slab([at(-w, -0.34), at(-w, 0.34), at(w, 0.34), at(w, -0.34)], wood[i % 3], 0.13);
    } },
    /** 마을: 둥근 자갈돌이 드문드문 */
    village: { step: 1.5, lay: (x, z, dx, dz, i) => {
      for (const s of [-1, 0, 1]) {
        if (R() < 0.3) continue;
        const [px, pz] = off(x, z, dx, dz, s * 1.35 + (i % 2) * 0.6 - 0.3);
        T.stone(px, pz, dx, dz, R.range(0.4, 0.62), R.range(0.4, 0.62), 6, [0xe8c8ae, 0xd0a894, 0xf4dcc2][(i + s + 3) % 3]);
      }
    } },
    /** 온천: 물에 젖은 넓은 돌판 */
    spring: { step: 1.75, lay: (x, z, dx, dz, i) => {
      for (const s of [-1, 1]) {
        const [px, pz] = off(x, z, dx, dz, s * 1.02 + (i % 2 ? 0.25 : -0.25));
        T.stone(px + dx * s * 0.2, pz + dz * s * 0.2, dx, dz, 0.94, 0.82, 6, [0x7fc0b8, 0x9ad4c4, 0x6aa8ac, 0xc4e4d4][(i * 3 + s + 1) % 4], 0.1);
      }
    } },
    /** 용 둥지: 다져진 황토에 뼈 */
    nest: { step: 2.1, lay: (x, z, dx, dz, i) => {
      const s = i % 2 ? 1 : -1;
      const [px, pz] = off(x, z, dx, dz, s * R.range(1.5, 2.3));
      if (i % 3 < 2) b.prop(bone(), { x: px, z: pz, dy: 0.1, ry: Math.atan2(dx, dz) + R.range(-0.5, 0.5), s: R.range(0.8, 1.35) }, { collide: false });
      const [qx, qz] = off(x, z, dx, dz, R.range(-1, 1));
      T.stone(qx, qz, dx, dz, R.range(0.5, 1), R.range(0.3, 0.5), 5, i % 2 ? 0xc88a4c : 0xe0ab62);
    } },
    /** 간헐천: 얇은 석회 단이 겹겹이 */
    geyser: { step: 1.5, lay: (x, z, dx, dz, i) => {
      const w = 2.05 + LP.noise2(i * 0.4, 7, 2) * 0.5;
      const ring = [];
      for (let k = 0; k <= 6; k++) {
        const u = (k / 6) * 2 - 1;
        const bow = (1 - u * u) * 0.55;
        ring.push([x + dz * u * w + dx * bow, z - dx * u * w + dz * bow]);
      }
      const back = ring.map(([a, c]) => [a - dx * 0.92, c - dz * 0.92]).reverse();
      // 볼록하지 않은 띠라서 네모 조각으로 나눠 깐다
      const hex = [0xfff4da, 0xb8e8dc, 0xf4dcae][i % 3];
      for (let k = 0; k < 6; k++) T.slab([ring[k], ring[k + 1], back[5 - k], back[6 - k]], hex, 0.12);
    } },
    /** 광산: 침목과 레일 */
    mine: { step: 1.15, lay: (x, z, dx, dz, i) => {
      const at = (a, c) => [x + dz * a + dx * c, z - dx * a + dz * c];
      const w = R.range(1.3, 1.5);
      T.slab([at(-w, -0.22), at(-w, 0.22), at(w, 0.22), at(w, -0.22)], wood[i % 3], 0.12);
      for (const s of [-0.85, 0.85]) T.slab([at(s - 0.08, -0.6), at(s - 0.08, 0.6), at(s + 0.08, 0.6), at(s + 0.08, -0.6)], 0xa8c8ea, 0.22);
    } },
    /** 재의 숲: 재 위에 불씨 금 */
    forest: { step: 2.3, lay: (x, z, dx, dz, i) => {
      const [px, pz] = off(x, z, dx, dz, R.range(-1.6, 1.6));
      T.stone(px, pz, dx, dz, R.range(0.35, 0.8), R.range(0.35, 0.7), 5, [0x4a3a48, 0x6a4a50, 0xc8583a][i % 3]);
      if (i % 3 === 0) cracks.push([px, pz, R.range(2.4, 4), Math.atan2(dx, dz) + R.range(-1.2, 1.2)]);
    } },
    /** 경주장: 검은 유리 조각과 주황 점선 */
    race: { step: 2, lay: (x, z, dx, dz, i) => {
      const [px, pz] = off(x, z, dx, dz, i % 2 ? 1.1 : -1.1);
      T.stone(px, pz, dx, dz, 0.95, 0.8, 5, [0x3c4470, 0x59659c, 0x2c3052][i % 3]);
    } },
    /** 화산과 호숫가: 육각 현무암, 사이로 용암빛 금 */
    volcano: { step: 1.56, lay: (x, z, dx, dz, i) => {
      for (const s of [-1, 0, 1]) {
        const [px, pz] = off(x, z, dx, dz, s * 1.42 + (i % 2) * 0.71 - 0.35);
        if (R() < 0.16) continue;
        const ring = Array.from({ length: 6 }, (_, k) => {
          const a = (-k / 6) * TAU;
          return [px + dz * Math.cos(a) * 0.76 + dx * Math.sin(a) * 0.86, pz - dx * Math.cos(a) * 0.76 + dz * Math.sin(a) * 0.86];
        });
        T.slab(ring, [0x57466a, 0x6b557a, 0x493a5c, 0x7c6484][(i * 2 + s + 1) % 4], 0.1);
      }
      if (i % 7 === 3) cracks.push([x, z, R.range(3.4, 5.5), Math.atan2(dx, dz) + R.range(-0.7, 0.7)]);
    } },
  };
  LOOK.base = LOOK.village;
  for (const [name, { pts }] of Object.entries(ROADS)) {
    const own = name === 'climb' || name === 'gate' || name.endsWith('Lake') ? 'volcano' : null;
    let at = 0;
    let i = 0;
    walk(pts, 0.25, (x, z, dx, dz, s) => {
      const look = LOOK[own ?? zoneAt(x, z)];
      if (s < at) return;
      at = s + look.step;
      i++;
      // 물·용암 위와 가파른 곳, 광장에는 깔지 않는다
      const y = b.heightAt(x, z);
      if (y == null || y < (z > 120 ? 0.2 : 1.1) || z > 166.5 || Math.hypot(x, z - 84) < 22 || Math.abs((b.heightAt(x + dx, z + dz) ?? y) - y) > 0.9) return;
      look.lay(x, z, dx, dz, i);
    });
  }
  T.bake();
  // 길 위의 불씨 금은 땅의 금(veins)과 한 덩어리로 굽는다
  return cracks;
}
