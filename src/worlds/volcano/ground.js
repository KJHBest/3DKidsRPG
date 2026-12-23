// 화산 월드의 지형: 용암 바다에서 솟은 현무암 고원들을 "판(pad)"의 합집합으로 만든다.
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { C } from './palette.js';

const { clamp, noise2 } = LP;
export const SEA = -20;
/** 상자 판: 중심(x,z), 반폭(hx,hz), 윗면 높이 y(남쪽 끝) → y1(북쪽 끝), 모서리 둥글기 r, wob=가장자리 울퉁불퉁 */
const PADS = [
  // ① 대장간 마을 + 용암 강 양쪽 둑
  { x: 0, z: -3, hx: 22, hz: 30, y: 0, r: 12 }, { x: -2, z: -46, hx: 25, hz: 20, y: 0, r: 4 }, { x: -2, z: -69, hx: 18, hz: 11, y: 0, r: 7 },
  // ③ 불길 협곡, 증기 계단 두 단
  { x: -12, z: -94, hx: 8, hz: 17, y: 0, r: 3, wob: 0.4 }, { x: -12, z: -117, hx: 8.5, hz: 6, y: 7, r: 3, wob: 0.3 }, { x: -12, z: -132.2, hx: 9, hz: 8, y: 14, r: 4, wob: 0.4 },
  // ④ 협곡의 외딴 바위 둘
  { x: 6, z: -160, hx: 7.5, hz: 7.5, y: 14, r: 6, wob: 0.6 }, { x: -9, z: -188, hx: 6.5, hz: 6.5, y: 15, r: 5, wob: 0.6 },
  // ⑤ 노천 광산: 바닥, 왼쪽 단구, 뒤쪽 경사로, 삭도 승강장
  { x: 3, z: -224, hx: 26, hz: 20, y: 15, r: 8 }, { x: -17, z: -224, hx: 8, hz: 11, y: 18, r: 3, wob: 0.5 }, { x: 8, z: -238, hx: 5, hz: 7, y: 15, y1: 18, r: 0, wob: 0 }, { x: 8, z: -251, hx: 8, hz: 8, y: 18, r: 3, wob: 0.4 },
  // ⑥ 얼어붙은 성문 앞뜰 → 분수 뜰 → 위쪽 뜰 → 화산 기슭
  { x: 0, z: -304, hx: 18, hz: 14, y: 22, r: 6, wob: 0.6 }, { x: 0, z: -327, hx: 12, hz: 11, y: 22, r: 3 }, { x: 0, z: -353, hx: 12, hz: 17.5, y: 29, r: 3, wob: 0.6 },
];
/** 길을 감싸는 절벽 덩어리 (올라갈 일 없는 높은 바위) */
const MESAS = [
  { x: -38, z: -46, hx: 11, hz: 19, y: 15 }, { x: -28, z: -94, hx: 8, hz: 14, y: 10 }, { x: 4, z: -95, hx: 7.5, hz: 12, y: 9 },
  { x: -40, z: -152, hx: 11, hz: 22, y: 27 }, { x: 38, z: -164, hx: 10, hz: 20, y: 24 }, { x: 34, z: -222, hx: 10, hz: 18, y: 25 },
  { x: -13, z: -252, hx: 13, hz: 9, y: 27 }, { x: 31, z: -249, hx: 11, hz: 9, y: 23 },
];
/** 파낸 자리: y까지 깎는다 */
const CUTS = [
  { x: -1, z: -45.8, hx: 27, hz: 14.2, y: -2.6, r: 2, wob: 0.7 }, // 용암 강 바닥 (활공으로도 못 넘는 폭 28m)
  { x: -32, z: -46, hx: 5.5, hz: 3.2, y: -0.2, r: 1, flat: true }, // 폭포 뒤 비밀 굴
  { x: 11, z: 9, hx: 3.4, hz: 2.8, y: -1.8, r: 2, wob: 0.5 }, // 연습 웅덩이
  { x: 25.5, z: -222, hx: 7, hz: 3.2, y: 15, r: 0.5, flat: true }, // 크리스탈 금고
  { x: 11, z: -302, hx: 5.6, hz: 8.2, y: 19.6, r: 2.5, wob: 0.6 }, // 화로 섬 둘레 용암 못
];
const ISLET = { x: 11.5, z: -302, r: 2.6, y: 22 };

const sdBox = (x, z, p) => { const r = p.r ?? 5, dx = Math.abs(x - p.x) - p.hx + r, dz = Math.abs(z - p.z) - p.hz + r; return Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0) - r; };
const FLOOR = SEA - 13; // 격자 한 칸이 잘려도 단면이 바다 위로 드러나지 않게 깊이 내린다
export function groundHeight(x, z) {
  let h = FLOOR; const w = noise2(x * 0.16, z * 0.16, 3) * 0.9 + noise2(x * 0.4, z * 0.4, 8) * 0.5;
  for (const p of PADS) { const d = sdBox(x, z, p) - w * (p.wob ?? 1) - 0.3; const y = p.y1 == null ? p.y : LP.lerp(p.y, p.y1, clamp((p.z + p.hz - z) / (p.hz * 2))); h = Math.max(h, d <= 0 ? y : y - d * 5.5); }
  for (const m of MESAS) { const d = sdBox(x, z, m) - w * 1.6; const y = m.y + noise2(x * 0.22, z * 0.22, 5) * 2.2; h = Math.max(h, d <= 0 ? y : y - d * (d < 1.5 ? 3 : 6)); }
  for (const c of CUTS) { const d = sdBox(x, z, c) + (c.flat ? 0 : (noise2(x * 0.3, z * 0.3, 12) + noise2(x * 0.11, z * 0.11, 13)) * (c.wob ?? 0.9)); if (d < (c.flat ? 0.4 : 3)) h = Math.min(h, c.flat ? c.y : c.y + Math.max(0, d + 0.8) * 3.2); }
  const di = Math.hypot(x - ISLET.x, z - ISLET.z) - ISLET.r; if (di < 1.6) h = Math.max(h, di <= 0 ? ISLET.y : ISLET.y - di * 2.6);
  return h <= FLOOR ? null : h;
}

const _a = new THREE.Color(), _b = new THREE.Color(), HOT = new THREE.Color(C.hot), DEEP = new THREE.Color(C.deep);
/** 길에서 밝고, 절벽은 지층 무늬, 바다/용암에 가까우면 붉게 물든다 */
export function groundColor(path, lavaAt) {
  return (x, y, z, s) => {
    if (s > 0.36) { // 절벽: 남색→자주 지층
      const band = Math.sin(y * 1.15 + noise2(x * 0.1, z * 0.1, 4) * 2.4); _a.set(C.basaltDark).lerp(_b.set(C.basalt), 0.45 + band * 0.4);
      if (y < -4) _a.lerp(DEEP, clamp((-4 - y) / 9) * 0.7); if (y < -13) _a.lerp(HOT, clamp((-13 - y) / 7) * 0.75); return _a;
    }
    const d = LP.distToPath(x, z, path).d + noise2(x * 0.5, z * 0.5, 9) * 1.1;
    _a.set(d < 2.7 ? C.path : d < 3.9 ? C.pathEdge : noise2(x * 0.12, z * 0.12, 6) > 0.1 ? C.ash : C.ashWarm);
    const l = lavaAt(x, z, y); if (l > 0) _a.lerp(_b.set(C.ember), l * 0.65); return _a;
  };
}

/** 아기 화산(나선 길). 중심(cx,cz), a는 길을 따라 도는 각(시작점이 남서쪽 ROT, 동쪽으로 돈다). 한 바퀴에 y0→y1 */
const ROT = -0.62;
export class SpiralCone {
  constructor(cx, cz, y0, y1) { Object.assign(this, { cx, cz, y0, y1, hw: 2.9, gap: [Math.PI - 0.1, Math.PI + 0.1], pool: 8.2 }); }
  R(a) { return 23 - 8 * a / (Math.PI * 2); }
  Y(a) { return LP.lerp(this.y0, this.y1, clamp((a - 0.95) / (Math.PI * 2 - 1.15))); }
  at(a, off = 0) { const r = this.R(a) + off; return [this.cx + Math.sin(a + ROT) * r, this.Y(a), this.cz + Math.cos(a + ROT) * r]; }
  /** 길 위 각 a의 월드 방향(소품 ry) */
  dir(a) { return a + ROT; }
  /** 코인/소품 배치용 높이 */
  heightAt(x, z) {
    const dx = x - this.cx, dz = z - this.cz, r = Math.hypot(dx, dz), a = (Math.atan2(dx, dz) - ROT + Math.PI * 2) % (Math.PI * 2), d = r - this.R(a);
    if (r < 3.8) return this.y1; if (r < this.pool) return null; if (Math.abs(d) < this.hw) return a > this.gap[0] && a < this.gap[1] ? null : this.Y(a); return d < -this.hw - 1.4 ? this.y1 : null;
  }
  build(b) {
    const N = 90, T = Math.PI * 2, tops = [], edges = [], cliffs = [], walls = [], rim = [], inner = [], { hw } = this, jit = (i, k, m) => noise2((i % N) * 0.9, k * 3.7, 21) * m;
    const P = (a, r, y) => [this.cx + Math.sin(a + ROT) * r, y, this.cz + Math.cos(a + ROT) * r];
    const quad = (list, A, B, D, E) => list.push(...A, ...B, ...D, ...A, ...D, ...E); // A→B→D→E 반시계
    for (let i = 0; i < N; i++) {
      const a0 = i / N * T, a1 = (i + 1) / N * T, r0 = this.R(a0), r1 = this.R(a1), y0 = this.Y(a0), y1 = this.Y(a1), hole = a0 >= this.gap[0] - 0.01 && a1 <= this.gap[1] + 0.01;
      const strip = (list, k0, k1, lift = 0) => quad(list, P(a0, r0 + k0, y0 + lift), P(a0, r0 + k1, y0 + lift), P(a1, r1 + k1, y1 + lift), P(a1, r1 + k0, y1 + lift));
      if (!hole) { strip(tops, -hw + 0.7, hw - 0.7); strip(edges, -hw, -hw + 0.7); strip(edges, hw - 0.7, hw); }
      // 바깥 절벽 (구멍 구간은 길 안쪽 벽만 남긴다)
      const lv = [0, 3, 8, 15, 26, 40, 66], out = (j, r, y, l) => { const q = hole ? -hw : hw; return P(j / N * T, r + q + (l ? lv[l] * 0.17 + jit(j, l, 0.9) : 0), y - lv[l]); };
      for (let l = 0; l < lv.length - 1; l++) quad(cliffs, out(i, r0, y0, l + 1), out(i + 1, r1, y1, l + 1), out(i + 1, r1, y1, l), out(i, r0, y0, l));
      if (!hole) for (const [a, r, y, f] of [[a0, r0, y0, 1], [a1, r1, y1, -1]]) if (Math.abs(a - (f > 0 ? this.gap[1] : this.gap[0])) < 0.05 || (f > 0 && i === 0)) { const q = [P(a, r - hw, y - 60), P(a, r + hw + 8, y - 60), P(a, r + hw, y), P(a, r - hw, y)]; f > 0 ? quad(cliffs, q[1], q[0], q[3], q[2]) : quad(cliffs, ...q); quad(cliffs, ...(f > 0 ? [q[0], q[1], q[2], q[3]] : [q[1], q[0], q[3], q[2]])); }
      // 안쪽 벽 → 분화구 테두리 → 용암 못
      const wl = (j, r, y, k) => P(j / N * T, r - hw - k * 1.4 + (k > 0 && k < 1 ? jit(j, k * 9, 0.45) : 0), LP.lerp(y, this.y1, k)); for (const [k0, k1] of [[0, 0.35], [0.35, 0.7], [0.7, 1]]) quad(walls, wl(i, r0, y0, k0), wl(i + 1, r1, y1, k0), wl(i + 1, r1, y1, k1), wl(i, r0, y0, k1));
      if (i % 3 === 0) { // 테두리 바닥: 3칸씩 묶어 큼직한 판으로
        const pt = (j, k) => { const a = j / N * T; return P(a, LP.lerp(this.pool, this.R(a) - hw - 1.4, k ? LP.clamp(k + (k < 1 ? noise2(j % N, k * 9, 5) * 0.16 : 0)) : 0), this.y1); };
        for (const [k0, k1] of [[0, 0.45], [0.45, 1]]) { quad(rim, pt(i, k0), pt(i, k1), pt(i + 1.5, k1), pt(i + 1.5, k0)); quad(rim, pt(i + 1.5, k0), pt(i + 1.5, k1), pt(i + 3, k1), pt(i + 3, k0)); }
      } quad(inner, P(a0, this.pool, this.y1), P(a1, this.pool, this.y1), P(a1, this.pool - 1.2, this.y1 - 6), P(a0, this.pool - 1.2, this.y1 - 6));
    }
    const mk = (v, c, o) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); b.add(LP.paint(g, c, o)); };
    mk(tops, C.path, { jitter: 0.07 }); mk(edges, C.pathEdge, { jitter: 0.1 }); mk(cliffs, C.hot, { top: C.basalt, jitter: 0.09 }); mk(walls, C.basalt, { top: 0x9a628e, jitter: 0.08 }); mk(rim, C.ashWarm, { jitter: 0.08 }); mk(inner, C.ember, { top: C.hot, jitter: 0.1 });
    // 분화구 한가운데 섬과 다리
    b.add(LP.place(LP.cyl(4, 2.6, 7, 11, C.basaltDark, { up: C.path, top: C.basalt, jitter: 0.08 }), { x: this.cx, y: this.y1 - 7, z: this.cz })); b.add(LP.place(LP.bevelBox(3.4, 0.7, 5.6, 0.12, C.pathEdge, { jitter: 0.08 }), { x: this.cx, y: this.y1 - 0.68, z: this.cz + 6.1 }));
    b.terrains.push({ at: (x, z) => this.heightAt(x, z) });
  }
}
