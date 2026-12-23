// 자동 주행 봇과 길잡이가 함께 쓰는 큰 줄거리
import { onVol, PIT, GROTTO } from './layout.js';

const climb = (from, to, step, r) => {
  const out = [];
  for (let d = from; d <= to; d += step) out.push({ to: onVol(d, r), r: 3 });
  return out;
};

export const route = [
  // 바닷가: 불로 덩굴을 태운다
  { to: [0, 140], element: 'fire' },
  { to: [0, 130], attack: true, r: 1.5 },
  { to: [0, 118], attack: true, r: 2 },
  { to: [0, 107], r: 2 },
  // 온천: 물로 불벽을 끄고 별 1
  { to: [-12, 92], r: 3 },
  { to: [-24, 83], r: 3 },
  { to: [-60, 75], r: 3 },
  { to: [-99, 60], r: 3 },
  { to: [-130, 59.5], r: 3 },
  { to: [-146, 62], element: 'water' },
  { to: [GROTTO.x + 1, 64], r: 1.5, attack: true },
  { to: [GROTTO.x + 1, 69], attack: true, r: 1.4 },
  { to: [GROTTO.x, GROTTO.z + 2], r: 1 },
  { to: [GROTTO.x + 1, 65], r: 1.6 },
  // 마을을 지나 광산으로
  { to: [-130, 59.5], r: 3 },
  { to: [-98, 60], r: 3 },
  { to: [-60, 75], r: 3 },
  { to: [-24, 80], r: 3 },
  { to: [-4, 71], r: 3 },
  { to: [24, 80], r: 3 },
  { to: [60, 73], r: 3 },
  { to: [98, 57.5], r: 3 },
  { to: [118, 55], r: 3 },
  { to: [136, 52], element: 'ice' },
  { to: [140.4, 46.4], attack: true, r: 1.5 },
  { to: [142.4, PIT.y + 3.6, 44.4], double: true, jump: true, r: 1.2 },
  { to: [147, PIT.y + 6.6, 41], double: true, jump: true, r: 1.2 },
  { to: [136, 36], r: 3, allowRespawn: false },
  // 호숫가를 돌아 화산 문으로
  { to: [124, 34], r: 3 },
  { to: [98, 24], r: 3 },
  { to: [86, 8], r: 3 },
  { to: [68, -13], r: 3 },
  { to: [36, -16], r: 3 },
  { to: [4, -18], element: 'fire' },
  { to: [4, -20], attack: true, wait: 0.6 },
  { to: [-4, -19], attack: true, wait: 0.6 },
  { to: [0, -21], r: 1.4, wait: 1.6 },
  { to: [0, -32], r: 1.5 },
  { to: [0, -44], r: 1.5 },
  // 비탈을 동쪽으로 오른다
  ...climb(16, 106, 15, 69),
  { to: onVol(113, 69), element: 'fire' },
  { to: onVol(119, 69), attack: true, r: 1.4 },
  { to: onVol(128, 69), attack: true, r: 2 },
  { to: onVol(144, 66), r: 3 },
  { to: onVol(158, 56), r: 3 },
  ...climb(172, 244, 12, 44),
  { to: onVol(252, 44), element: 'fire' },
  { to: onVol(262, 44), r: 2 },
  { to: onVol(280, 44), r: 2 },
  // 새싹을 키워 별 3
  { to: onVol(291, 45), element: 'water' },
  { to: onVol(293, 44.6), attack: true, r: 1, wait: 1.6 },
  { to: onVol(301, 41.5), double: true, jump: true, r: 1, wait: 1.6 },
  { to: onVol(307.6, 40), double: true, jump: true, r: 1.4 },
  // 분화구로
  { to: onVol(318, 46), r: 2.4 },
  { to: onVol(330, 32), r: 2 },
  { to: onVol(331, 19), r: 2 },
  { to: onVol(331, 10), r: 2 },
  { to: onVol(331, 0.5), r: 1, t: 8 },
];
