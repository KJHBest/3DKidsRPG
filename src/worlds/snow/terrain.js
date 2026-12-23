// 반짝 설원의 지형: 길(폴리라인)을 따라 골짜기를 새기는 높이 함수와 색, 그리고 경계 처리에 쓰는 거리장.
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';

/** 바다 수면 높이와 바다 구간(z) */
export const SEA = { y: 0, z0: -232, z1: -316 };
/** 분수 절벽 두 단: [절벽 아래 z, 절벽 위 z, 높이차] — 2단 점프(4.6m)로는 못 넘는다 */
export const TERRACE = { base: 4, step: 6.6, z1: -388, z2: -410 };
export const LOOKOUT_Y = TERRACE.base + TERRACE.step * 2;
/** 전망대에서 내려다보이는 궁전 앞뜰의 높이 */
export const COURT_Y = 4;

// 길목 노드: [x, z, 바닥 높이, 길 반폭, 벽 높이, 벽이 솟는 데 걸리는 거리]
const MAIN = [
  [0, 42, 26, 9, 8, 10], [0, 30, 26, 12, 7, 10], [0, 4, 20, 22, 8, 12], [0, -18, 20, 16, 9, 5], [0, -30, 20, 5, 10, 3], // 마을 전망대 → 마을 → 마을 문
  [-8, -46, 21.6, 8, 8, 5], [-18, -64, 24.6, 10, 6, 8], [-10, -82, 27.6, 9, 6, 8], [2, -95, 29.4, 10, 4, 6], // 소나무 숲 → 언덕 꼭대기
  [8, -104, 28.4, 6.5, 3, 4], [16, -120, 20.6, 6.5, 5, 4], [9, -136, 11.6, 7, 8, 4], [6, -149, 4.6, 10, 10, 4], // 얼음 미끄럼틀
  [6, -158, 3, 11, 13, 3], [6, -167, 3, 7, 15, 3], [-1, -181, 3.2, 9, 14, 3], [7, -196, 3, 9, 14, 3], [6, -207, 3, 7, 15, 3], [2, -218, 3, 7.5, 13, 3], // 고래 협곡
  [0, -229, 1.6, 15, 9, 7], [0, -272, 0, 40, 6, 10], [0, -318, 1.4, 14, 11, 6], // 바다
  [4, -326, 2, 8, 13, 3], [16, -340, 3, 8, 13, 3], [12, -356, 3.6, 8, 14, 3], [0, -370, 4, 11, 17, 4], [0, -386, 4, 12.5, 18, 4], // 수정 협곡
  [0, -400, 4, 13, 15, 4], [0, -416, 4, 14, 9, 5], [0, -450, 4, 18, 9, 8], [0, -476, 4, 22, 9, 7], [0, -500, 4, 28, 9, 8], [0, -540, 4, 34, 10, 10], // 분수 계단 → 전망대 → 궁전
];
/** 고래 등으로 오르는 샛길 */
const WHALE_TRAIL = [[-4, -181, 3.2, 4, 8, 3], [-18, -177, 7, 3.6, 8, 3], [-34, -177, 11.5, 3.6, 7, 3], [-45, -184, 15.5, 3.8, 6, 3], [-39, -195, 18.5, 4, 5, 3], [-28, -192.5, 20.6, 4.5, 3, 3], [-19, -190, 23.4, 4.5, 2, 3]];
const SLIDE = { i0: 8.7, i1: 11.9 }; // MAIN 노드 번호로 나타낸 미끄럼틀 구간
export const POND = { x: 12, z: -1, r: 6.4 };
const CREVASSE = { z0: -349, z1: -345 };

const lerpNode = (a, b, t, k) => a[k] + (b[k] - a[k]) * t;
function probe(x, z, pts) {
  const p = LP.distToPath(x, z, pts), a = pts[p.i], b = pts[p.i + 1], g = (k) => lerpNode(a, b, p.t, k);
  return { d: p.d, u: p.i + p.t, px: p.x, pz: p.z, y: g(2), w: g(3), h: g(4), run: g(5), dir: [b[0] - a[0], b[1] - a[1]] };
}
/** 그 지점을 지배하는 길 정보. e = 길 가장자리에서 벗어난 거리(음수면 길 안) */
export function field(x, z) {
  const m = probe(x, z, MAIN); m.e = m.d - m.w; m.trail = false;
  if (z < -160 && z > -206) { const s = probe(x, z, WHALE_TRAIL); s.e = s.d - s.w; s.trail = true; if (s.e < m.e) return s; }
  return m;
}
/** 길 노드 번호 u(소수 가능)에서 옆으로 떨어진 점. side ±1(+1 = 진행 방향 오른쪽), off = 길 가장자리에서의 거리 */
export function along(u, side = 0, off = 0, pts = MAIN) {
  const i = Math.min(pts.length - 2, Math.floor(u)), t = u - i, a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, w = lerpNode(a, b, t, 3), k = side * (w + off);
  return { x: lerpNode(a, b, t, 0) - dz * k, z: lerpNode(a, b, t, 1) + dx * k, y: lerpNode(a, b, t, 2), w, face: Math.atan2(dz * side, -dx * side), dx, dz };
}
export const onTrail = (u, side = 0, off = 0) => along(u, side, off, WHALE_TRAIL);
const terraceY = (z) => TERRACE.base + TERRACE.step * (LP.clamp((TERRACE.z1 - z) / 2) + LP.clamp((TERRACE.z2 - z) / 2)) - (LOOKOUT_Y - COURT_Y) * LP.smooth(-420, -458, z);
const onPond = (x, z) => Math.hypot(x - POND.x, z - POND.z) < POND.r;
export const onSlide = (f) => !f.trail && f.u > SLIDE.i0 && f.u < SLIDE.i1 && f.e < 0.2;
/** 미끄러운 얼음 바닥인가 */
export const isIcy = (x, z) => onPond(x, z) || (z < -98 && z > -152 && onSlide(field(x, z)));

export function height(x, z) {
  const f = field(x, z), wob = LP.fbm2(x * 0.11, z * 0.11, 4, 3);
  let y = z < -384 ? terraceY(z) : z > 4 ? 20 + 6 * LP.smooth(17, 31, z) : f.y;
  const e = f.e + wob * (f.run > 4 ? 2.2 : 1.1); // 벽 윤곽을 들쭉날쭉하게
  y += LP.clamp(e / f.run) * f.h; // 벽
  const out = Math.max(0, f.e - f.run); y += Math.min(14, out * 0.34) + Math.min(1, out / 6) * LP.fbm2(x * 0.06, z * 0.06, 9, 3) * 7; // 벽 너머 설산
  if (z < -34 && z > -104 && f.e > 0) y = Math.min(y, 30.5 + Math.max(0, Math.abs(x - 5) - 11) * 0.6); // 전망대에서 고래가 보이도록 능선을 낮춘다
  if (f.e < 0) { // 길바닥
    if (onSlide(f)) y += (f.d / f.w) ** 2 * 1.5; // 반원통 미끄럼틀
    else if (z > -384) y += wob * 0.5 * LP.smooth(0, -3, f.e) * (Math.hypot(x - POND.x, z - POND.z) < POND.r + 3 ? 0 : 1);
  }
  if (onPond(x, z)) y -= 0.35;
  if (z < CREVASSE.z1 && z > CREVASSE.z0 && f.e < 12) y = -26; // 크레바스
  // 바다: 앞뒤 해변에서 부드럽게 물속으로
  const sea = LP.smooth(-229, -239, z) * LP.smooth(-321, -311, z); if (sea > 0) y = LP.lerp(y, -3.6 + wob, sea);
  return y;
}

// ───────────────────────── 색 ─────────────────────────
const K = Object.fromEntries(Object.entries({ snow: 0xd2d9f4, snowHi: 0xe4e9fa, shade: 0xb2bbec, path: 0xfdf3ea, rock: 0x7d78b8, iceLo: 0x5c8fd8, iceHi: 0xaedcf8, violet: 0x8577d2, violetHi: 0xc0b4f6, slide: 0x92d2f4, slideHi: 0xc9eeff, deep: 0x3f50a8, bed: 0x6f8ed0, wet: 0xa9b6e2 }).map(([k, v]) => [k, new THREE.Color(v)]));
const out = new THREE.Color();
export function color(x, y, z, slope, r) {
  if (y < -5) return out.copy(K.deep).lerp(K.iceLo, LP.clamp((y + 26) / 24));
  if (z < SEA.z0 + 6 && z > SEA.z1 - 6 && y < 0.35) return out.copy(K.wet).lerp(K.bed, LP.clamp(-y / 1.6));
  const f = field(x, z);
  if (onPond(x, z)) return out.copy(K.slide).lerp(K.slideHi, r * 0.5);
  if (onSlide(f)) return out.copy(K.slide).lerp(K.slideHi, LP.clamp(0.25 + LP.noise2(f.u * 7, f.d * 0.9, 3) * 0.6 + r * 0.2));
  if (slope > (f.e > f.run + 1 ? 0.45 : 0.3)) { // 절벽: 지층 무늬가 있는 얼음 (마을 쪽은 보랏빛 바위)
    const band = 0.5 + 0.5 * LP.noise2(y * 0.55 + x * 0.05, z * 0.05, 8);
    if (z > -98) return out.copy(K.rock).lerp(K.shade, band * 0.55 + LP.smooth(0.55, 0.3, slope) * 0.4);
    if (z < -318) return out.copy(K.violet).lerp(K.violetHi, band * 0.9);
    return out.copy(K.iceLo).lerp(K.iceHi, band);
  }
  out.copy(K.snow).lerp(K.snowHi, LP.clamp(0.5 + LP.noise2(x * 0.13, z * 0.13, 5) * 0.5));
  if (f.e > 0) return out.lerp(K.shade, 0.25 + r * 0.15);
  const c = LP.smooth(f.w * 0.55, f.w * 0.2, f.d + LP.noise2(x * 0.3, z * 0.3, 2)); // 발길이 다져진 길은 더 밝고 따뜻하게
  return out.lerp(K.path, c * 0.9);
}
