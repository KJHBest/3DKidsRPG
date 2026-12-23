// 초록 초원마을의 땅 모양: 중심선(z → 중심x, 반폭, 높이)을 따라 파인 골짜기 + 양옆 산비탈/열린 벼랑
import * as LP from '../../gfx/lowpoly.js';
const { smooth, lerp, clamp, fbm2, noise2 } = LP;

/** [z, 중심 x, 반폭, 바닥 높이]. 절벽(턱)은 CLIFFS가 따로 더한다 */
const LINE = [
  [80, 0, 10, 31.4], [52, 0, 12, 30.6], [27.5, 0, 13, 30], [15, 3, 12.5, 23], [3, 3, 14, 15.6], [-8, 0, 21, 10], [-18, 0, 27, 8], [-42, 1, 26, 8],
  [-53, 6, 15, 8.6], [-63, 13, 5.6, 10], [-77, 13, 5.4, 10.4], [-86, 11, 13, 10], [-97, 0, 22, 9], [-108, 0, 22, 8.4], [-116, 5, 17, 7.6], [-123, 8, 15, 7], [-132, 1, 26, 2.6], [-140, -2, 30, 2], [-150, -3, 29, 2], [-158, -5, 24, 2],
  [-166, -9, 18, 1.1], [-177, -13, 13, 1.2], [-183, -14, 5.6, 1.3], [-189, -13, 6, 1.3], [-194, -9, 13, 1.2], [-205, -5, 14, 1.2], [-212, -2, 19, 1.2], [-221, 0, 25, 1.2],
  [-247, 0, 27, 1.2], [-256, 0, 21, 1.4], [-267, 1, 20, 3.8], [-283, 0, 20, 7.2], [-300, 0, 20, 7.6], [-380, 0, 18, 7.8],
];
/** 진행 방향을 가로지르는 턱: 기준 z(홀수), 높이. 기준선은 격자 단위로 들쭉날쭉하다 */
const CLIFFS = [[-159, 6.4], [-205, 7.4], [-249, 5.9]];
export const FAR_Y = -16;
export const STREAM = { z: -140, half: 5.2, y: 0.85, x0: -33, x1: 33 };
export const POND = { z0: -222, z1: -248, y: 14.35 };
/** 폭포 뒤 비밀 공간, 마을 덩굴 창고 */
const NOOKS = [{ side: -1, z: -140.5, half: 5, deep: 7.5 }, { side: -1, z: -31, half: 3.2, deep: 8 }];
/** 산비탈 대신 하늘로 트인 벼랑 구간 [side, z시작, z끝] */
const OPEN = [[1, -13, -45], [1, -129, -153], [1, -217, -246], [-1, 52, 24]];

export const PATH = [[0, 46], [0, 26], [5, 15], [4, 4], [0, -9], [0, -22], [2, -34], [4, -45], [9, -55], [13, -65], [13, -77], [10, -85], [-1, -91], [-9, -99], [-5, -107], [6, -112], [10, -121], [4, -131], [2, -140], [-1, -149], [-5, -154],
  [-8, -163], [-12, -173], [-14, -184], [-12, -192], [-7, -201], [-3, -208], [0, -220]];
export const PATH2 = [[0, -247], [0, -254], [8, -263], [-5, -273], [0, -282], [0, -290]];

const prof = (z) => {
  if (z >= LINE[0][0]) return LINE[0]; const n = LINE.length;
  for (let i = 0; i < n - 1; i++) { const a = LINE[i], b = LINE[i + 1]; if (z <= a[0] && z >= b[0]) { const t = (a[0] - z) / (a[0] - b[0]), s = lerp(t, t * t * (3 - 2 * t), 0.7); return [z, lerp(a[1], b[1], s), lerp(a[2], b[2], s), lerp(a[3], b[3], t)]; } }
  return LINE[n - 1];
};
/** 트인 정도 0..1 */
const openness = (side, z) => { let o = 0; for (const [s, a, b] of OPEN) if (s === side) o = Math.max(o, smooth(a + 4, a - 4, z) * smooth(b - 4, b + 4, z)); return o; };
const halfWidth = (side, z) => { let w = prof(z)[2]; for (const n of NOOKS) if (n.side === side) w += n.deep * smooth(n.half + 1.2, n.half - 1.2, Math.abs(z - n.z)); return w; };
/** 벼랑 가장자리 x (투명벽/울타리 배치용) */
export const edgeX = (side, z) => prof(z)[1] + side * halfWidth(side, z);
export { openness, OPEN };

export const streamZ = (x) => STREAM.z + Math.sin(x * 0.1) * 1.3;
/** 바닥 높이(산비탈 제외) */
function floorY(x, z) {
  let y = prof(z)[3];
  for (const [zc, h] of CLIFFS) y += z < zc + 2 * Math.round(Math.sin(x * 0.21 + zc + 36) * 0.9) ? h : 0; // 격자 한 칸(2m)에 딱 맞춰 꺾어야 밟고 오를 완만한 면이 안 생긴다
  return y;
}
/** 0..1 : 플레이 공간 가장자리에서 얼마나 벗어났나 → 양수면 산비탈 */
export function outside(x, z) { const p = prof(z), side = x < p[1] ? -1 : 1; return { d: Math.abs(x - p[1]) - halfWidth(side, z), side }; }

export function height(x, z) {
  const { d, side } = outside(x, z); let y = floorY(x, z);
  const pathD = Math.min(LP.distToPath(x, z, PATH).d, LP.distToPath(x, z, PATH2).d);
  y += fbm2(x * 0.09, z * 0.09, 2, 2) * 0.55 * smooth(1.5, 6, pathD);
  y += 2.2 * smooth(8, 2.5, Math.hypot(x + 19, z + 45)); // 풍차 언덕
  y += 4.2 * smooth(8.5, 2.6, Math.hypot(x - 6, z + 100)); // 꽃동산 전망 둔덕
  // 물길: 시냇물과 연못
  if (z < -126 && z > -154) y -= 3.1 * smooth(STREAM.half, STREAM.half - 2.6, Math.abs(z - streamZ(x))) * smooth(-34, -31, x);
  if (z < -216 && z > -252) y -= 3 * smooth(POND.z0 + 1 + noise2(x * 0.2, 0, 4) * 1.5, POND.z0 - 3, z) * smooth(POND.z1 - 1.2, POND.z1 + 0.6, z) * smooth(1, -3, d);
  const end = Math.max(0, z - 58), out = Math.max(d, end); if (out <= 0) return y;
  // 닫힌 쪽: 가파른 절벽 → 숲 언덕 → 먼 땅으로 내려감
  const bump = fbm2(x * 0.06, z * 0.06, 9, 3), rim = (z > -60 ? 7.4 : z > -160 ? 8.6 : 9.4) + bump * 4;
  const closed = lerp(y + smooth(0, 3.6, out) * rim + smooth(5, 22, out) * (7 + bump * 11), FAR_Y, smooth(24, 50, out));
  if (end > d) return closed;
  const o = openness(side, z); if (o <= 0) return closed;
  const ledge = lerp(y, FAR_Y + 2 + noise2(x * 0.1, z * 0.1, 5) * 4, smooth(0.8, 9, out) * 0.85 + smooth(9, 40, out) * 0.15);
  return lerp(closed, ledge, o);
}
/** 먼 배경 땅: 플레이 지형 밑은 비우고, 멀수록 산이 솟는다 */
export function farHeight(x, z) {
  if (Math.abs(x) < 74 && z < 99 && z > -361) return null;
  const r = Math.max(Math.abs(x) - 84, z - 110, -376 - z, 0);
  return FAR_Y - 1 + fbm2(x * 0.018, z * 0.018, 3, 3) * 9 * smooth(0, 40, r) + Math.max(0, fbm2(x * 0.012, z * 0.012, 8, 3) + 0.42) * 85 * smooth(60, 260, r);
}

const GRASS = [0x8ed35c, 0xa6dd66, 0x77c456], ROCK = [0xf2dcb2, 0xe6c49c, 0xf7e6c2, 0xdcb597];
const mix = (() => { let T; return (THREE, a, b, t) => { T ??= { a: new THREE.Color(), b: new THREE.Color() }; return T.a.set(a).lerp(T.b.set(b), clamp(t)).clone(); }; })();
/** 면 색: 길(크림) / 풀(연두 얼룩) / 절벽(지층) / 물가 모래 */
export const makeColor = (THREE) => (x, y, z, slope, r) => {
  const { d } = outside(x, z), n = fbm2(x * 0.07, z * 0.07, 21, 2), water = (z < -128 && z > -152 && y < STREAM.y + 0.35) || (z < -220 && z > -250 && y < POND.y + 0.3 && y > POND.y - 6 && d < 3);
  if (water) return y < STREAM.y - 0.8 && z > -156 || (z < -216 && y < POND.y - 1) ? 0xcfd79a : 0xf5e4b2;
  if (slope > 0.4) { const k = Math.floor((y + n * 2.4) / 1.5), c = mix(THREE, ROCK[((k % 4) + 4) % 4], 0xc9a7c2, slope > 0.75 ? 0.16 : 0.03), f = smooth(-160, -164, z) * smooth(-210, -204, z); return f > 0 ? mix(THREE, c, 0x7fb58a, f * (0.55 + n * 0.5)) : c; }
  const pd = Math.min(LP.distToPath(x, z, PATH).d, LP.distToPath(x, z, PATH2).d) + n * 1.4 + (r - 0.5) * 0.6, plaza = Math.hypot(x + 1, z + 28) + n * 2;
  if (d < 2 && (pd < 1.55 || plaza < 6.4)) return r > 0.8 ? 0xe6cd9a : r < 0.15 ? 0xfbeec8 : 0xf3dfae;
  if (d < 2 && (pd < 2.3 || plaza < 7.2)) return 0xcfe084;
  const forest = smooth(-160, -166, z) * smooth(-207, -202, z), root = smooth(-248, -252, z);
  let c = n > 0.12 ? mix(THREE, GRASS[0], GRASS[1], n * 3) : mix(THREE, GRASS[0], GRASS[2], -n * 2.4 + 0.25);
  if (forest > 0) c = mix(THREE, c, n > 0 ? 0x62b565 : 0x4fa46a, forest * 0.75);
  if (root > 0) c = mix(THREE, c, 0x9be88f, root * 0.6);
  if (d > 4) c = mix(THREE, c, 0x55ab58, 0.45);
  return c;
};
export const farColor = (THREE) => (x, y, z, s, r) => y > 38 ? 0xf4f7ea : y > 22 || s > 0.35 ? mix(THREE, 0x9fb8b4, 0xc9c0b4, r) : mix(THREE, 0x7cc46c, 0xa9d97a, fbm2(x * 0.03, z * 0.03, 4, 2) + 0.4);
