// 황금 사막의 지형 설계도: 진행 방향(-Z)을 따라 중심선/바닥 높이/폭을 표로 적고, 높이 함수로 만든다.
import { fbm2, noise2, smooth, lerp } from '../../gfx/lowpoly.js';

/** [z, 값] 표를 부드럽게 보간 (z는 내림차순) */
const key = (table) => (z) => {
  if (z >= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) if (z >= table[i][0]) { const [z0, a] = table[i - 1], [z1, b] = table[i]; return lerp(a, b, smooth(z0, z1, z)); }
  return table.at(-1)[1];
};

export const centerX = key([[60, 12], [30, 8], [8, 2], [-12, -4], [-34, -4], [-52, 0], [-138, 0], [-156, 5], [-170, 0]]);
export const floorY = key([[60, 12], [44, 10.6], [30, 10], [8, 6.4], [-12, 2.6], [-34, 2], [-52, 1.4], [-112, 1.6], [-138, 2.2], [-156, 4], [-168, 6], [-172, 6], [-222, 11.5], [-254, 11.5], [-256, 20]]);
export const halfW = key([[60, 10], [30, 9], [8, 10], [-10, 18], [-36, 18], [-50, 20], [-92, 20], [-104, 22], [-129, 21.5], [-146, 6.2], [-160, 5.6], [-168, 11], [-173, 20], [-221, 20], [-234, 16], [-254, 16.5], [-258, 27], [-294, 31], [-302, 50], [-390, 52]]);
/** 0 = 완만한 사구, 1 = 층층이 붉은 절벽 */
const cliffK = key([[-42, 0], [-49, 1]]);

export const LAKE = { x: 0, z: -72, rx: 21, rz: 17, y: 0.55 };
export const POOL = { z0: -237, z1: -252.5, y: 10.9 };
export const CHASM = { z0: -172.5, z1: -221.5, y: -38 };
const inAlley = (x, z) => (x > 6 && x < 36 && Math.abs(z + 156) <= 6.2) || Math.hypot(x - 35, z + 156) < 12.5; // 협곡 샛길 + 비밀 무덤
const inGrotto = (x, z) => x > 10 && x < 42 && Math.abs(z + 246) <= 8.2; // 연못 옆 물길 동굴

export function height(x, z) {
  const cx = centerX(z), side = x > cx ? 1 : -1, d = Math.abs(x - cx) - halfW(z), k = cliffK(z), base = floorY(z);
  const chasm = z < CHASM.z0 && z > CHASM.z1;
  if (inAlley(x, z)) return 4 + fbm2(x * 0.2, z * 0.2, 5, 2) * 0.3;
  if (inGrotto(x, z)) return x < 29 ? 8.4 : 17;
  // 바깥: 사구 능선 또는 절벽. 해가 왼쪽에서 비추므로 왼쪽 절벽을 낮게 해 길에 빛을 들인다
  const ridge = Math.abs(Math.sin(x * 0.045 + z * 0.021 + noise2(x * 0.02, z * 0.02, 4) * 2.2));
  const dune = 6.5 * smooth(0, 30, d) + smooth(4, 26, d) * (1 - ridge) * 5;
  const top = (side < 0 ? 9.5 : 15) + noise2(x * 0.09, z * 0.09, 8) * 2.4;
  const cliff = smooth(3.2, 6, d) * top + smooth(4, 40, d) * (1 - ridge) * 7;
  const outer = d > 0 ? lerp(dune, cliff, k) + smooth(30, 110, d) * (4 + (1 - ridge) * 9 + fbm2(x * 0.012, z * 0.012, 6, 2) * 8) : 0;
  if (chasm && d < 3) return CHASM.y;
  let y = base + outer;
  if (z > -50) y += fbm2(x * 0.09, z * 0.09, 2, 2) * 0.55;
  const inside = d < 1.5;
  if (inside) { // 오아시스 호수와 얼음 연못
    const e = Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz); y -= 4.4 * smooth(1.04, 0.72, e);
    const isle = Math.hypot(x - 12, z + 71); y = Math.max(y, 1.7 - Math.max(0, isle - 3) * 0.75);
    if (z < POOL.z0 && z > POOL.z1 && d < 0) y = 8.4;
  }
  return y;
}

/** 지형 색: 길은 밝게, 사구는 금빛, 절벽 윗면 단면은 장밋빛 바위 */
export function color(x, y, z, slope, r) {
  const cx = centerX(z), d = Math.abs(x - cx) - halfW(z), n = noise2(x * 0.07, z * 0.07, 3);
  if (slope > 0.42) return n > 0 ? 0xcf7f68 : 0xdd9a7c;
  if (z < -50 && z > -95 && d < 3 && y < 2.4) return y < 0.2 ? 0xe8d6a2 : y < 1.0 ? 0xf8e2aa : r < 0.55 ? 0xaebb62 : 0xc6c877;
  if (z < -223 && z > -256 && d < 1) return y < 11 ? 0x9fd0c0 : r < 0.5 ? 0xf3d6a4 : 0xeccb95;
  if (z < -255 && z > -297 && d < 0) return Math.abs(x) < 5 ? (r < 0.5 ? 0xffebc2 : 0xfbe2b4) : r < 0.5 ? 0xf3d3a0 : 0xecc692;
  if (z <= -297 && Math.abs(x) < 16) return r < 0.5 ? 0xeccb95 : 0xe3bd88;
  const path = Math.abs(x - cx) - n * 1.6 + (r - 0.5) * 0.7; // 길 가장자리는 두 단계로 옅어진다
  return path < 2.8 ? 0xffeab8 : path < 4.2 ? 0xfee0a4 : slope > 0.13 ? 0xf2bb76 : n > 0.15 ? 0xfdd592 : 0xf9ca80;
}

// ───────────────────────── 층암 절벽의 윤곽선 ─────────────────────────
/** 길 왼쪽(-1)/오른쪽(+1) 가장자리를 z0→z1로 따라간 점들 */
export const edge = (side, z0, z1, inset = 0.1) => { const out = []; for (let z = z0; z >= z1; z -= 1.5) out.push([centerX(z) + side * (halfW(z) - inset), z]); return out; };
/** 비밀 무덤을 한 바퀴 도는 호 (북쪽 입구 → 안쪽 → 남쪽 입구) */
const tomb = Array.from({ length: 15 }, (_, i) => { const a = -2.68 + (i / 14) * 5.36; return [35 + Math.cos(a) * 7.9, -156 - Math.sin(a) * 7.9]; });
export const CLIFFS = [
  { side: -1, pts: [[-66, -47.5], [-24, -47.5], ...edge(-1, -50, -172.5)] }, { side: -1, pts: edge(-1, -222.5, -253) }, { side: -1, pts: edge(-1, -257, -297) },
  { side: 1, pts: [[66, -47.5], [24, -47.5], ...edge(1, -50, -150), [centerX(-152.4) + halfW(-152.4), -152.4], ...tomb.map(([x, z]) => [x, z]), [centerX(-159.6) + halfW(-159.6), -159.6], ...edge(1, -162, -172.5)] },
  { side: 1, pts: [...edge(1, -222.5, -241), [18, -242], [36.5, -242], [36.5, -250], [18, -250]] }, { side: 1, pts: edge(1, -257, -297) },
];
