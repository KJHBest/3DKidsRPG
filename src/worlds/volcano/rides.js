// 여러 구역에 걸친 큰 기구: 용암 광산 열차(대표), 큰 용 비행, 분화구 짚라인
import * as LP from '../../gfx/lowpoly.js';
import { onVol } from './layout.js';
import { babyDragon } from './models/creatures.js';

/** 광산에서 출발해 용암 호수 위를 돌고 고리를 넘는 열차 */
export function mineCoaster(b) {
  b.ride.coaster({
    id: 'minecoaster',
    label: '용암 광산 열차',
    car: 'mine',
    cars: 4,
    side: 'left',
    coins: 26,
    quest: 'ride',
    vMin: 8,
    vMax: 24,
    track: { style: 'wood', rail: 0x9fe2ff, spine: 0x9c5550, tie: 0xa06a58, post: 0x7a64a8 },
    stationColors: { deck: 0xe6c8cc, trim: 0xe8b04e, side: 0x7a64a8, ramp: 0xf0d2c4 },
    pillarOk: (x, z) => !onRoad(x, z),
    path: [
      [84, null, 98],
      [84, null, 84],
      [84, 9, 66],
      [83, 19, 48],
      [73, 26, 30],
      [53, 23, 20],
      [28, 9, 17],
      [-2, 4.6, 15, { loop: 6.4, shift: 4 }],
      [-29, 6.5, 11],
      [-50, 12, 10],
      [-61, 15, 1],
      [-54, 14, -5],
      [-28, 14, -6],
      [2, 18.5, -6],
      [30, 15, -7],
      [56, 17, -7],
      [70, 13, 5],
      [73, 10.5, 24],
      [70, 12, 46],
      [64, 12, 66],
      [62, 9.5, 86],
      [65, 6, 104],
      [76, 4.6, 112],
    ],
  });
}
const onRoad = (x, z) => {
  const e = LP.distToPath(x, z, [
    [48, 78],
    [74, 66],
    [96, 58],
  ]).d;
  const n = LP.distToPath(x, z, [
    [-86, 8],
    [-70, -12],
    [-36, -16],
    [0, -15],
    [36, -16],
    [70, -12],
    [86, 8],
  ]).d;
  const s = LP.distToPath(x, z, [
    [42, 116],
    [74, 124],
  ]).d;
  return Math.min(e, n, s) < 5 || (Math.abs(x) < 6 && z > -30 && z < 60);
};

/** 등에 안장을 얹은 큰 용(머리 +Z) */
function mount() {
  const d = babyDragon(0x3fb8a4, 0xffe9c0);
  const big = (g) => LP.place(g, { s: 1.9 });
  const lead = LP.merge([
    LP.place(big(d.body), { y: 0.4 }),
    LP.place(LP.bevelBox(1.7, 0.3, 1.6, 0.1, 0xd8485c), { y: 2.1, z: -0.4 }),
    LP.place(LP.bevelBox(1.9, 0.16, 0.3, 0.05, 0xffc850), { y: 2.3, z: 0.4 }),
    LP.place(LP.bevelBox(1.9, 0.6, 0.3, 0.08, 0xffc850), { y: 2.2, z: -1.2 }),
  ]);
  const wing = big(d.wing);
  const left = wing.clone().rotateZ(Math.PI);
  return {
    lead,
    car: null,
    gap: 0,
    seat: [0, 2.45, -0.4],
    upright: true,
    sway: 0.3,
    limbs: [
      { geo: wing, at: [1.3, 1.5, -0.2], amp: 0.5, axis: 'z', base: 0.2 },
      { geo: left, at: [-1.3, 1.5, -0.2], amp: -0.5, axis: 'z', base: -0.2 },
    ],
  };
}

/** 둥지 꼭대기에서 화산 둘레를 한 바퀴 도는 비행. 화산 둘레 투명벽보다 늘 바깥(반지름 100 이상)으로 난다 */
export function dragonFlight(b) {
  const x = -140;
  const z = -106;
  const y = (b.heightAt(x, z) ?? 19) + 0.6;
  b.ride.rail({
    id: 'dragon',
    label: '큰 용 타고 화산 한 바퀴',
    car: mount(),
    mode: 'loop',
    line: 'none',
    speed: 16,
    dwell: 2,
    coins: 22,
    deck: false,
    quest: 'ride',
    cam: { dist: 15, pitch: 0.3 },
    path: [
      [x, y, z, { stop: '용 둥지', side: 'right' }],
      [x + 1, y + 3, z - 18],
      [-112, 32, -164],
      [-66, 41, -206],
      [0, 46, -226],
      [66, 44, -206],
      [110, 40, -160],
      [118, 36, -104],
      [103, 33, -46],
      [66, 34, -8],
      [14, 32, 12],
      [-44, 33, 6],
      [-92, 31, -28],
      [-128, y + 7, -66],
      [x - 1, y + 2, z + 18],
    ],
  });
}

/** 정상까지 오른 뒤 마을로 한 번에 내려가는 줄 */
export function craterZip(b) {
  // 남쪽의 낮은 테두리 위에서 출발한다(여기만 울타리가 트여 있다)
  const [x, z] = onVol(12, 36.4);
  b.ride.rail({
    id: 'zip',
    label: '마을까지 짚라인',
    car: 'zip',
    mode: 'oneway',
    speed: 17,
    coins: 8,
    path: [
      [x, null, z],
      [-34, null, 45],
    ],
  });
}
