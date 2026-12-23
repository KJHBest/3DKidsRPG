// 대표 놀이기구: 해자를 넘고 큰 성 앞을 가로질러 호수로 곤두박질치는 용 롤러코스터
import { roadDist } from '../layout.js';

export function dragon({ b, k, ride }) {
  const up = (x, z, h) => k.y(x, z) + h;
  const coaster = ride.coaster({
    id: 'dragon',
    label: '용 롤러코스터',
    car: 'dragon',
    cars: 5,
    side: 'left',
    coins: 40,
    quest: 'ride',
    lift: 11,
    vMin: 9,
    vMax: 24,
    track: { style: 'steel', rail: 0xffd86a, spine: 0xd8487e, tie: 0xf4e8ff, post: 0xb8a8ec },
    stationColors: { deck: 0xe8d8f4, trim: 0xf2c14e, side: 0x8a6ac8, ramp: 0xd8c8f0 },
    pillarOk: (x, z) =>
      roadDist(x, z) > 5.5 && Math.abs(x) > 6 && !(z < 34 && z > -14) && !(z < -14 && Math.abs(x) < 40 && z > -74),
    path: [
      [-20, null, 47],
      [-36, null, 47],
      [-47, up(-47, 43, 3), 42.5],
      [-51, 9, 31],
      [-49, 14, 16],
      [-48.5, 19, 0],
      [-48.5, 21, -14],
      [-49, 17.5, -30],
      [-50, 17, -48],
      [-49, 22, -64],
      [-40, 27, -78],
      [-22, 28, -83.5],
      [0, 28, -84.5],
      [22, 27, -83.5],
      [40, 25, -77],
      [48, 22, -62],
      [48.5, 21, -40],
      [48.5, 20, -14],
      [49, 12, 0],
      [50, 3.4, 13],
      [50, 3, 24],
      [46, 8, 37],
      [34, 13, 45],
      [18, 13, 48],
      [0, 10.4, 48],
      [-10, 6.4, 47.4],
    ],
  });
  // 다리를 내리기 전에는 성 위에서 뛰어내릴 수 없다(관문 건너뛰기 방지)
  const bridge = b.level.entities.find((e) => e.isBridge);
  coaster.canJump = () => bridge.open || coaster.seatP.z > 36;
  return coaster;
}
