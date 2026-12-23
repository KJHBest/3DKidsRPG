// 아마존 지형: 높이/색/영역 정의. 레이아웃 숫자는 전부 여기에 모아 둔다.
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';

const { smooth, clamp, lerp, noise2, fbm2, distToPath } = LP;
export const WATER = 0, PLATEAU = 28, CLIFF_Z = -118;
/** 플레이어가 걷는 흙길 */
export const PATHS = {
  gorge: [[0, 100], [0, 88], [-9, 74], [-10, 62], [2, 50], [9, 40], [9, 30], [7, 14]],
  floor: [[-1, -20], [-1, -30], [5, -42], [4, -52]],
  floorLoop: [[4, -46], [18, -56], [24, -74], [12, -94], [-6, -104], [-14, -106]],
  plateau: [[0, -117], [2, -128], [2, -138], [0, -150], [0, -172]],
};
const STREAM = [[-21, -108], [-31, -92], [-33, -70], [-29, -48], [-25, -30], [-24, -18]];
const UPSTREAM = [[-22, -112], [-22, -122], [-17, -134], [-19, -150], [-30, -160]];
export const CAVE = { x: -22, w: 5, z1: CLIFF_Z - 11 };
export const POOL = { x: -21, z: -109, r: 9 };
const boxD = (x, z, x0, x1, z0, z1) => Math.max(x0 - x, x - x1, z0 - z, z - z1); // 사각 영역까지의 부호 거리(대략)

export const riverZ = (x) => -4 + 6 * Math.sin(x * 0.045 + 0.4) - 6 * Math.sin(0.4);
const riverD = (x, z) => Math.abs(z - riverZ(x)) - 16.5 - 1.6 * noise2(x * 0.16, z > riverZ(x) ? 3 : 9, 4);
const lagoonD = (x, z) => 97.5 + 1.5 * noise2(x * 0.18, 1, 6) - z; // 출발 호수(남쪽)
const cliffZ = (x) => (Math.abs(x - CAVE.x) < CAVE.w ? CAVE.z1 : CLIFF_Z + 1.4 * noise2(x * 0.21, 2, 8));

/** 걸을 수 있는 열린 공간까지의 부호 거리 (음수 = 안쪽) */
export function openD(x, z) {
  if (z < cliffZ(x) + 1) return Math.abs(x) - (z < -172 ? 24 : 21) - 1.5 * noise2(z * 0.15, x > 0 ? 1 : 5, 3); // 고원
  const gorge = distToPath(x, z, PATHS.gorge).d - 5.6 - 1.4 * noise2(x * 0.17, z * 0.17, 5);
  const shore = Math.max(Math.abs(x) - 15, 89 - z), bank = boxD(x, z, -27, 27, 11, 24), floor = boxD(x, z, -35, 33, -118, -16), cave = boxD(x, z, CAVE.x - CAVE.w, CAVE.x + CAVE.w, CAVE.z1, -114);
  return Math.min(gorge, cave, shore, bank, floor, riverD(x, z) + 1, lagoonD(x, z) + 1);
}
export const streamD = (x, z) => Math.min(distToPath(x, z, STREAM).d - 2.6 - noise2(x * 0.3, z * 0.3, 2) * 0.6, Math.hypot(x - POOL.x, z - POOL.z) - POOL.r);
const upstreamD = (x, z) => distToPath(x, z, UPSTREAM).d - 2.6;

function lowland(x, z) {
  const d = openD(x, z), n = fbm2(x * 0.07, z * 0.07, 2, 3);
  let y = 1.25 + n * 0.55 + smooth(-0.5, 7.5, d) * (12 + n * 5) + smooth(7, 34, d) * 7;
  y += smooth(10, 26, Math.max(Math.abs(x) - 12, 0)) * smooth(-3, -9, d) * 0.5; // 가장자리로 갈수록 살짝 높게
  const wet = Math.min(riverD(x, z), lagoonD(x, z)); y = lerp(y, -3.2, smooth(1.5, -4.5, wet));
  if (z > -118 - 0 && z < -14) y = lerp(y, -1.7, smooth(0.9, -2.2, streamD(x, z)));
  return y;
}
function plateau(x, z) {
  const d = openD(x, Math.min(z, CLIFF_Z - 3)), n = fbm2(x * 0.09, z * 0.09, 12, 3);
  let y = PLATEAU + n * 0.35 * smooth(0, 6, Math.abs(x)) + smooth(0, 8, d) * (11 + n * 5) + smooth(8, 30, d) * 8;
  return lerp(y, PLATEAU - 1.9, smooth(0.6, -1.8, upstreamD(x, z)));
}
export function height(x, z) {
  if (Math.abs(x - CAVE.x) < CAVE.w && z < CLIFF_Z + 2 && z > CAVE.z1) return 1; // 폭포 뒤 동굴 바닥
  const cz = cliffZ(x), k = clamp((cz + 1 - z) / 2); if (k <= 0) return lowland(x, z); const p = plateau(x, z); return k >= 1 ? p : lerp(Math.min(p, lowland(x, z)), p, k);
}

// ───────────────── 색 ─────────────────
const C = (h) => new THREE.Color(h), _c = new THREE.Color();
const COL = { path: C(0xe0c592), pathEdge: C(0xa9bd7c), moss: C(0x62b07c), mossDark: C(0x358777), mossBlue: C(0x2f7588), hill: C(0x2b6f68), cliff: C(0x6d8088), cliffDark: C(0x4b5f74), sand: C(0xdccb9c), mud: C(0x4f8c80), flag: C(0xc3c6ac) };
/** 점에서 가장 가까운 길까지의 거리 */
export const pathD = (x, z) => (z < CLIFF_Z ? distToPath(x, z, PATHS.plateau).d : z > 8 ? distToPath(x, z, PATHS.gorge).d : Math.min(distToPath(x, z, PATHS.floor).d, distToPath(x, z, PATHS.floorLoop).d + 0.9));
export function color(x, y, z, s, r) {
  if (s > 0.42) return _c.copy(COL.cliffDark).lerp(COL.cliff, clamp(y / 26 + r * 0.4)).lerp(COL.hill, z > CLIFF_Z + 3 ? 0.8 * smooth(-0.3, 0.35, noise2(x * 0.13, z * 0.13 + y * 0.12, 21)) : 0.12);
  if (y < 0.3 && z > CLIFF_Z && s < 0.3 && Math.abs(x) < 40 && openD(x, z) < 1.2) return _c.copy(COL.mud).lerp(COL.sand, smooth(-1.2, 0.1, y));
  if (y > 5 && z > CLIFF_Z) return _c.copy(COL.hill).lerp(COL.mossDark, r * 0.7);
  const n = noise2(x * 0.09, z * 0.09, 31) + (r - 0.5) * 0.3, d = pathD(x, z) + noise2(x * 0.6, z * 0.6, 9) * 0.5;
  _c.copy(COL.mossDark).lerp(COL.moss, smooth(-0.35, 0.45, n)).lerp(COL.mossBlue, smooth(0.2, 0.7, noise2(x * 0.06, z * 0.06, 77)) * 0.55);
  _c.lerp(COL.pathEdge, smooth(4.6, 2.6, d) * 0.75); _c.lerp(COL.sand, z > CLIFF_Z ? smooth(0.95, 0.35, y) * 0.75 * smooth(2, 0.5, openD(x, z)) * smooth(44, 38, Math.abs(x)) : 0); return _c.lerp(z < CLIFF_Z ? COL.flag : COL.path, smooth(2.9, 1.9, d) * 0.9);
}

// ───────────────── 바깥 세상 ─────────────────
/** 안개 너머로 이어지는 나무 바다(수관층). 강줄기는 비워 둔다 */
export function canopySea() {
  const v = [], S = 9, at = (i, j) => { const x = i * S + (j % 2) * S * 0.5, z = j * S, far = Math.max(Math.abs(x) - 84, z - 150, -246 - z, 0), river = smooth(14, 34, Math.abs(z - riverZ(clamp(x, -90, 90)))); const bump = (Math.abs(noise2(i * 0.93, j * 0.93, 5)) * 9 + 3 * noise2(i * 0.2, j * 0.2, 8)); const base = z < -118 ? 30 : 13; return [x, lerp(-4, base + bump + smooth(0, 90, far) * 14, z > 98 && z < 138 ? smooth(98, 90, z) + smooth(130, 138, z) : river), z]; };
  const inside = (p) => Math.abs(p[0]) < 80 && p[2] < 147 && p[2] > -243;
  for (let j = -44; j < 32; j++) for (let i = -30; i < 30; i++) { const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1); for (const t of [[a, c, b], [b, c, d]]) if (!t.every(inside)) v.push(...t[0], ...t[1], ...t[2]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); return LP.paint(g, 0x1c6f5c, { top: 0x4fb274, topMix: 0.9, jitter: 0.12 });
}
