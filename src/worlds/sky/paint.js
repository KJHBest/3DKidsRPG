// 땅에 그리는 붓: 길, 광장, 고리, 얼룩, 큰 별. 좌표와 색만 돌려주고 칠하는 일은 land.js가 한다.
import { rng, distToPath } from '../../gfx/lowpoly.js';

const hyp = Math.hypot;
export const CREAM = 0xfff1d6;
export const GOLD = 0xffd98a;

/** 지금까지 그린 길과 광장. 풀이 길 위에 나지 않게 offRoad()로 물어본다 */
const paved = [];
const keep = (p) => (paved.push(p), p);
export const offRoad = (x, z, margin = 1) =>
  paved.every((p) => (p.pts ? distToPath(x, z, p.pts).d - p.w / 2 : hyp(x - p.x, z - p.z) - p.r) > margin);

/** 길: 밝은 바탕 + 노란 테두리 */
export const road = (pts, w = 5, color = CREAM, edge = GOLD) => keep({ pts, w, color, edge, edgeW: 0.7, wob: 0.35 });
export const plaza = (x, z, r, color = CREAM, edge = GOLD) => keep({ x, z, r, color, edge, edgeW: 0.8 });
export const band = (x, z, r, w, color) => ({ d: (px, pz) => Math.abs(hyp(px - x, pz - z) - r) - w / 2, color });
/** 풀밭의 밝고 어두운 얼룩: 넓은 땅이 밋밋해 보이지 않게 먼저 깐다 */
export const patches = (s, colors, seed, n = 9) => {
  const R = rng(seed);
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + R() * 0.6;
    const d = R.range(0.35, 0.85);
    return {
      x: s.x + Math.cos(a) * s.rx * d,
      z: s.z + Math.sin(a) * s.rz * d,
      r: R.range(5, 9.5),
      color: colors[i % colors.length],
      wob: 3.4,
      seed: seed + i,
      slope: 0.2,
    };
  });
};
/** 바닥에 그린 큰 별 */
export const star = (x, z, r, color, rot = 0) => ({
  d: (px, pz) => {
    const a = Math.atan2(pz - z, px - x) + Math.PI / 2 + rot;
    const seg = (Math.PI * 2) / 5;
    const q = Math.abs(((((a + seg / 2) % seg) + seg) % seg) - seg / 2) / (seg / 2);
    return hyp(px - x, pz - z) - r * (1 - q * 0.52);
  },
  color,
});
/** 월드를 새로 만들 때 이전 길을 잊는다 */
export const clearRoads = () => (paved.length = 0);
