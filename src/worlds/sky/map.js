// 별나라 배치도: 섬의 자리·크기·높낮이. 다른 파일은 모두 여기 좌표를 쓴다.
import * as LP from '../../gfx/lowpoly.js';

const { smooth, noise2 } = LP;
const TAU = Math.PI * 2;
const hyp = Math.hypot;

/** 구름바다 높이(이 아래로는 아무것도 없다) */
export const SEA = -34;

/** 가장자리 모양: 각도 a에서의 반지름 배율 */
const lobes =
  (...list) =>
  (a) =>
    1 + list.reduce((s, [k, amp, ph]) => s + Math.cos(a * k + ph) * amp, 0);
/** 길쭉한 언덕 하나 */
const hill = (x, z, r0, r1, h) => (px, pz) => smooth(r1, r0, hyp(px - x, pz - z)) * h;
/** 고리 모양 둔덕 (한쪽만 트임). gap: 트인 방향의 각도, w: 트인 폭 */
const ringWall = (cx, cz, r, wide, h, gap, w) => (x, z) => {
  const dx = x - cx;
  const dz = z - cz;
  const d = hyp(dx, dz);
  const along = dx * Math.cos(gap) + dz * Math.sin(gap);
  const side = Math.abs(-dx * Math.sin(gap) + dz * Math.cos(gap));
  const open = along > 0 ? smooth(w * 0.5, w * 0.5 + 1.6, side) : 1;
  return smooth(r - 0.2, r + 2.2, d) * smooth(r + wide + 2.6, r + wide, d) * h * open;
};

/** 별등이 있는 자리들 */
export const COURT = { x: -132, z: -62, r: 9.5, gap: 0.32 }; // 유리 정원의 얼음 뜰
export const CRATER = { x: 134, z: 44, r: 10, gap: 2.55 }; // 달의 큰 분화구
export const ROCK = { x: 124, z: -58, r: 6.4, top: 7.4 }; // 고래 바다 가운데 바위
export const LAGOON = { x: 116, z: -50, r: 31, water: 1.1 };
/** 달 점프가 되는 곳 */
export const LOWG = { x: 122, z: 80, r: 31 };

const courtWall = ringWall(COURT.x, COURT.z, COURT.r, 2.6, 8, COURT.gap, 7);
const craterWall = ringWall(CRATER.x, CRATER.z, CRATER.r, 2.4, 7.5, CRATER.gap, 7.5);
const craters = [
  [104, 48, 4.6, 0.8],
  [150, 74, 5.5, 1],
  [98, 74, 3.4, 0.6],
  [134, 100, 4.2, 0.8],
  [146, 58, 3, 0.6],
];
/** 얕은 달 구덩이들: 가운데는 파이고 테두리는 봉긋 */
const dimples = (x, z) =>
  craters.reduce((s, [cx, cz, r, h]) => {
    const q = hyp(x - cx, z - cz) / r;
    return s + smooth(1, 0.55, q) * -h + smooth(0.6, 1, q) * smooth(1.5, 1, q) * h * 0.6;
  }, 0);

/**
 * 섬 목록. x,z 가운데 · y 기준 높이 · rx,rz 반지름 · rim 가장자리 모양 · h(x,z) 더할 높이(월드 좌표)
 * under: 'rock'(뾰족한 바위) | 'ball'(행성처럼 둥근 아랫면) · deep 아랫면 깊이
 */
export const ISLES = {
  ranch: {
    x: 0,
    z: 136,
    y: 0,
    rx: 57,
    rz: 43,
    deep: 30,
    seed: 11,
    rim: lobes([2, 0.03, 1], [3, 0.05, 0.4], [5, 0.02, 2]),
    h: (x, z) =>
      hill(-37, 124, 5, 17, 5)(x, z) +
      hill(-8, 170, 2, 9, 0.8)(x, z) +
      noise2(x * 0.07, z * 0.07, 3) * 0.35 * smooth(6, 12, Math.abs(x)) * smooth(9, 13, hyp(x - 27, z - 159)),
  },
  village: {
    x: 0,
    z: 28,
    y: 6,
    rx: 54,
    rz: 54,
    deep: 42,
    seed: 5,
    rim: lobes([5, 0.045, Math.PI / 2], [3, 0.02, 1]),
    h: (x, z) => smooth(21, 18, hyp(x, z - 30)) * 0.7 + smooth(-3, -13, z) * smooth(12, 7, Math.abs(x)) * 3,
  },
  music: {
    x: -122,
    z: 84,
    y: 12,
    rx: 41,
    rz: 41,
    deep: 34,
    seed: 21,
    under: 'ball',
    rim: lobes([2, 0.004, 0]),
    h: (x, z) => smooth(33, 11, hyp(x + 122, z - 84)) * 5.2,
  },
  moon: {
    x: 124,
    z: 68,
    y: 16,
    rx: 45,
    rz: 45,
    deep: 36,
    seed: 31,
    under: 'ball',
    rim: lobes([3, 0.015, 0.7]),
    h: (x, z) => craterWall(x, z) + dimples(x, z) + hill(156, 92, 3, 14, 4.5)(x, z),
  },
  whale: {
    x: 122,
    z: -52,
    y: 2,
    rx: 53,
    rz: 53,
    deep: 34,
    seed: 41,
    rim: lobes([2, 0.02, 0.3], [4, 0.035, 1.2]),
    h: (x, z) => {
      const d = hyp(x - LAGOON.x, z - LAGOON.z);
      const rock = smooth(ROCK.r + 1.3, ROCK.r - 0.5, hyp(x - ROCK.x, z - ROCK.z));
      const bed = -6 * smooth(LAGOON.r, LAGOON.r - 9, d);
      return bed + (ROCK.top - 2 - bed) * rock + hill(152, -96, 3, 13, 5)(x, z);
    },
  },
  glass: {
    x: -122,
    z: -44,
    y: 4,
    rx: 46,
    rz: 45,
    deep: 36,
    seed: 51,
    rim: lobes([3, 0.04, 2], [6, 0.02, 0]),
    h: (x, z) => courtWall(x, z) + hill(-150, -26, 4, 15, 4.5)(x, z) + noise2(x * 0.06, z * 0.06, 8) * 0.3,
  },
  observatory: {
    x: 0,
    z: -92,
    y: 14,
    rx: 41,
    rz: 40,
    deep: 40,
    seed: 61,
    rim: lobes([4, 0.03, 0.5], [3, 0.02, 0]),
    h: (x, z) => smooth(-68, -90, z) * 9,
  },
  candy: {
    x: 96,
    z: -142,
    y: 8,
    rx: 30,
    rz: 29,
    deep: 24,
    seed: 71,
    rim: lobes([6, 0.03, 0], [2, 0.02, 1]),
    h: () => 0,
  },
  wish: {
    x: 0,
    z: -184,
    y: 32,
    rx: 36,
    rz: 33,
    deep: 44,
    seed: 81,
    rim: lobes([5, 0.05, -Math.PI / 2]),
    h: (x, z) => hill(0, -201, 4, 13, 3)(x, z),
  },
};

/** 추억 고리: 가운데 섬을 둘러싼 작은 섬 일곱. 0번이 남쪽 입구, 가운데로 갈수록 높아졌다가 내려온다 */
export const RING = { x: -98, z: -142, r: 26, y: 8 };
export const MEMORY = ['meadow', 'desert', 'snow', 'amazon', 'volcano', 'castle', 'park'].map((id, i) => {
  const a = Math.PI / 2 + (i / 7) * TAU;
  const spot = {
    id: 'mem_' + id,
    world: id,
    i,
    a,
    x: RING.x + Math.cos(a) * RING.r,
    z: RING.z + Math.sin(a) * RING.r,
    y: RING.y + [0, 1.1, 2.2, 3.3, 2.7, 1.6, 0.6][i],
    rx: 9.3, // 옆 섬과의 틈은 4m, 그 사이를 구름 징검돌이 메운다
    rz: 9.3,
    deep: 9,
    seed: 90 + i,
    small: true,
    rim: lobes([3, 0.03, i]),
    h: () => 0,
  };
  ISLES[spot.id] = spot;
  return spot;
});
ISLES.memory = {
  x: RING.x,
  z: RING.z,
  y: RING.y + 4,
  rx: 7.5,
  rz: 7.5,
  deep: 10,
  seed: 99,
  small: true,
  rim: lobes([5, 0.08, 0.3]),
  h: () => 0,
};

/** 섬 가장자리까지의 거리(안쪽이 음수, 어림값) */
export function edge(s, x, z) {
  const u = (x - s.x) / s.rx;
  const v = (z - s.z) / s.rz;
  const q = hyp(u, v);
  return (q / s.rim(Math.atan2(v, u)) - 1) * Math.min(s.rx, s.rz);
}
/** 섬 윗면 높이 (가장자리에서 살짝 둥글게 내려간다) */
export const topOf = (s, x, z) => s.y + s.h(x, z) - smooth(-3, 0.5, edge(s, x, z)) * 0.5;
/** 가장자리 위의 점 */
export function rimPoint(s, a, k = 1) {
  const q = s.rim(a) * k;
  return [s.x + Math.cos(a) * s.rx * q, s.z + Math.sin(a) * s.rz * q];
}

/** 무지개 다리: [이름, 시작[x,z], 끝[x,z], 옵션] — 길이 끝까지 이어지도록 섬 안쪽에서 시작한다 */
export const BRIDGES = [
  ['ranchVillage', [0, 98], [0, 77], { arch: 1.2, w: 8, coins: 4 }],
  ['villageMusic', [-45, 48.5], [-88, 69], { arch: 2, coins: 6 }],
  ['villageMoon', [46.8, 43], [86, 55.8], { arch: 1.6, coins: 6 }],
  ['villageWhale', [41.5, 1], [81.5, -25], { arch: 2.4, coins: 6 }],
  ['villageGlass', [-42.5, 3], [-86, -23], { arch: 2.4, coins: 6 }],
  ['villageObservatory', [0, -20], [0, -57], { arch: 1.6, w: 8, coins: 6 }],
  ['musicGlass', [-122, 48], [-122, -4], { arch: 2.4, bow: 5, coins: 6 }],
  ['moonWhale', [124, 28], [123, -5], { arch: 1.2, coins: 5 }],
  ['glassMemory', [-112, -84], [-99, -111], { arch: 1.4, w: 6, coins: 4 }],
  ['whaleCandy', [108.8, -98], [103.2, -118], { arch: 1.2, coins: 4 }],
];
