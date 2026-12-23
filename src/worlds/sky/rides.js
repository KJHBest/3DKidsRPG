// 놀이기구와 탈것. 궤도끼리·궤도와 다리는 위아래 5m 이상 띄운다(배치는 plan.md)
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { chaseCam } from '../castle/play/ridecam.js';
import { ISLES } from './map.js';
import { loopCam, trainSights, whaleShow } from './shows.js';
import { starSlab, flatStar } from './shapes.js';

const { merge, cyl, ico, torus, place } = LP;

/** 음악 행성 그네의 의자: 고리 달린 작은 행성 (매다는 점이 원점) */
const planetChair = () =>
  merge([
    cyl(0.03, 0.03, 3.4, 4, 0xfff3dc).translate(0, -3.4, 0),
    ico(0.95, 1, 0xffffff).translate(0, -4.6, 0),
    place(torus(1.45, 0.13, 4, 18, 0xffe6a0), { y: -4.6, rx: Math.PI / 2 - 0.35 }),
    cyl(0.5, 0.6, 0.18, 8, 0xfff0c4).translate(0, -3.9, 0),
  ]);
/** 관람차 칸: 별 바구니 (바닥 y=-2.4) */
const starCabin = () =>
  merge([
    starSlab(1.75, 0.22, 0xffffff).translate(0, -2.4, 0),
    ...[0, 1, 2, 3, 4].map((i) =>
      place(cyl(0.06, 0.06, 2.1, 5, 0xffe08a), {
        x: Math.cos(i * 1.2566 + 1.5708) * 1.2,
        z: Math.sin(i * 1.2566 + 1.5708) * 1.2,
        y: -2.3,
      }),
    ),
    cyl(1.15, 1.25, 0.75, 10, 0xffffff).translate(0, -2.3, 0),
    LP.cone(1.6, 0.8, 5, 0xffe08a).translate(0, -0.6, 0),
    place(flatStar(0.4, 0xfff2b0), { y: 0.35 }),
  ]);

/** 대표 기구: 고리 두 번 도는 별똥별 열차 */
function meteorCoaster(b) {
  const coaster = b.ride.coaster({
    id: 'meteor',
    label: '별똥별 열차',
    quest: 'ride',
    bonus: 15,
    side: 'right',
    coins: 40,
    cars: 4,
    vMin: 8,
    vMax: 24,
    lift: 9,
    track: { style: 'rainbow' },
    pillarOk: (x, z) => Math.hypot(x, z - 28) < 50 && z > 9 && z < 40,
    path: [
      [-45, null, 33],
      [-45, null, 17],
      [-46, 13.5, 2],
      [-49, 24, -20],
      [-54, 36, -44],
      [-57, 45, -66],
      [-62, 47.5, -82],
      [-71, 45, -86],
      [-76, 37, -76],
      [-74, 25, -58],
      [-72, 14.5, -44],
      [-71, 13, -28, { loop: 6.6, shift: 4 }],
      [-66, 14.5, -8],
      [-65, 21, 4],
      [-66, 14, 20],
      [-66, 12.8, 34, { loop: 5.6, shift: 4 }],
      [-62, 17, 52],
      [-60, 19.5, 64],
      [-54, 19, 71],
      [-47, 16.5, 65],
      [-45, 13.5, 51],
    ],
  });
  // 구름 위 높은 궤도라 그림자는 없어도 된다(그림자 그리는 값이 크다)
  coaster.g.traverse((m) => (m.castShadow = false));
  loopCam(coaster);
}
/** 꼬마 별 기차: 마을 → 달나라 → 고래 바다 → 사탕 비행장 (바깥 하늘을 크게 돈다) */
function starTrain(b) {
  const train = b.ride.rail({
    id: 'train',
    label: '별 기차',
    car: 'train',
    mode: 'pingpong',
    line: 'none',
    run: true,
    speed: 13,
    dwell: 3,
    cars: 3,
    quest: 'ride',
    coins: 20,
    path: [
      [24, null, 66, { stop: '별 마을역', side: 'left' }],
      [38, 7, 74],
      [62, 9.5, 92],
      [92, 14.2, 109],
      [110, 16.6, 110.5],
      [124, null, 108, { stop: '달나라역', side: 'left' }],
      [142, 16.8, 107],
      [164, 16, 98],
      [178, 13.5, 74],
      [184, 9, 40],
      [180, 5, 4],
      [173, 3, -26],
      [170, null, -46, { stop: '고래 바다역', side: 'left' }],
      [168, 3, -72],
      [156, 6, -104],
      [140, 8.4, -122],
      [119, null, -133, { stop: '사탕역', side: 'left' }],
    ],
  });
  starRails(b, train.track);
  trainSights(b, train.track);
}
/** 별 기차의 선로: 금빛 줄 두 가닥과 그 사이에 놓인 별 */
function starRails(b, track) {
  const at = Object.fromEntries(['p', 't', 'u', 'x'].map((k) => [k, new THREE.Vector3()]));
  const n = Math.round(track.len / 2);
  const rows = [];
  for (let i = 0; i <= n; i++) {
    track.at((track.len * i) / n, at);
    rows.push({ p: at.p.clone(), side: new THREE.Vector3(at.t.z, 0, -at.t.x).normalize(), ry: Math.atan2(at.t.x, at.t.z) });
  }
  const v = [];
  const corner = (r, x, y) => [r.p.x + r.side.x * x, r.p.y + y, r.p.z + r.side.z * x];
  for (let i = 0; i < n; i++) {
    for (const s of [-0.62, 0.62]) {
      const ring = [
        [-0.09, -0.2],
        [0, 0.02],
        [0.09, -0.2],
      ];
      ring.forEach(([x, y], k) => {
        const [x2, y2] = ring[(k + 1) % 3];
        const [p, q, r, t] = [
          corner(rows[i], s + x, y),
          corner(rows[i], s + x2, y2),
          corner(rows[i + 1], s + x, y),
          corner(rows[i + 1], s + x2, y2),
        ];
        v.push(...p, ...r, ...q, ...q, ...r, ...t);
      });
    }
  }
  const rail = LP.paint(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3)), 0xffd36a, {
    jitter: 0.02,
  });
  b.add(rail, { collide: false, far: true, cast: false });
  const tie = flatStar(0.95, 0xfff3d0, 0.14).rotateX(-Math.PI / 2);
  b.scatter(
    tie,
    rows.filter((_, i) => i % 2 === 0).map((r) => ({ x: r.p.x, y: r.p.y - 0.3, z: r.p.z, ry: r.ry })),
    { far: 260 },
  );
}
/** 하늘 고래: 고래 바다 → 소원의 나무 뒤 → 유리 정원 */
function whaleRide(b) {
  const whale = b.ride.rail({
    id: 'whale',
    label: '하늘 고래',
    car: 'whale',
    mode: 'pingpong',
    speed: 15,
    quest: 'ride',
    bonus: 12,
    path: [
      [78, null, -70, { stop: '고래 바다' }],
      [70, 9, -92],
      [58, 22, -118],
      [52, 38, -150],
      [48, 48, -184],
      [32, 45.5, -207],
      [11, 43.5, -214],
      [-11, 43.5, -214],
      [-32, 45.5, -205],
      [-52, 43, -190],
      [-70, 38, -182],
      [-98, 31, -180],
      [-130, 24, -172],
      [-152, 18, -146],
      [-162, 11, -112],
      [-160, 6, -84],
      [-155, null, -64, { stop: '유리 정원' }],
    ],
  });
  whaleShow(b, whale);
}

export function buildRides(b) {
  meteorCoaster(b);
  starTrain(b);
  whaleRide(b);
  b.ride.ferrisWheel({
    id: 'ferris',
    label: '별 관람차',
    x: 25,
    z: -5,
    ry: -0.62,
    quest: 'ride',
    color: 0xffcf6a,
    trim: 0xff8f9a,
    frame: 0xfff3e2,
    cabins: [0xff9fa8, 0xffc98a, 0xfff0a0, 0xa0e8b8, 0x9fd4ff, 0xcbb8ff],
    cabin: starCabin(),
  });
  const carousel = b.ride.carousel({
    id: 'carousel',
    label: '구름 회전목마',
    x: 27,
    z: 159,
    ry: -2.0,
    quest: 'ride',
    animals: ['unicorn', 'swan', 'star', 'bunny'],
    colors: [0x8fe0c4, 0xfff6e6],
    trim: 0xffd98a,
    floor: 0xfff0d8,
    landmark: false,
  });
  // 말마다 따로 그림자를 그리면 비싸다. 지붕과 바닥 그림자면 충분하다
  chaseCam(carousel, { dist: 5.6, pitch: 0.06, out: 0.4 });
  carousel.g.traverse((m) => m.isInstancedMesh && (m.castShadow = false));
  b.ride.swingRide({
    id: 'planets',
    label: '행성 그네',
    x: ISLES.music.x,
    z: ISLES.music.z,
    ry: 1.9,
    quest: 'ride',
    colors: [0xff9fb8, 0xfff3e2],
    trim: 0xffcf5e,
    chair: planetChair(),
    chairs: [0xff9a8a, 0xffd07a, 0x9fe0b8, 0x8fc8ff, 0xc9b0ff],
  });
  b.ride.slide({
    id: 'moonslide',
    label: '달빛 미끄럼틀',
    style: 'rainbow',
    quest: 'ride',
    coins: 16,
    path: [
      [150, 17.15, 40],
      [156, 16.6, 30],
      [160, 13, 16],
      [154, 9.5, 2],
      [144, 6.5, -6],
      [142, 4, -16],
      [147, 2.9, -27],
    ],
  });
  b.ride.slide({
    id: 'starslide',
    label: '별빛 미끄럼틀',
    style: 'rainbow',
    quest: 'ride',
    coins: 14,
    path: [
      [24, 15.2, -66],
      [30, 14.9, -56],
      [38, 13, -44],
      [44, 10.6, -32],
      [45, 8.6, -18],
      [42, 7, -8],
    ],
  });
  b.ride.balloon({
    id: 'balloon',
    label: '무지개 열기구',
    x: -44,
    z: 148,
    to: [-93, ISLES.music.y + 0.4, 101],
    quest: 'ride',
    coins: 10,
    landmark: false,
    colors: [0xff9fa8, 0xffe08a, 0x9fe0c4, 0x9fc8ff],
  });
  b.ride.cannon({
    id: 'mooncannon',
    label: '달 대포',
    x: 93,
    z: 82,
    to: [20, 6.1, 50],
    quest: 'ride',
    coins: 10,
    apex: 14,
    landmark: false,
  });
}

export function buildVehicles(b) {
  const sky = { x: 0, z: -10, r: 205 };
  b.ride.vehicle({
    id: 'rover',
    kind: 'rover',
    x: 97,
    z: 68,
    ry: 0.3,
    zone: { x: 124, z: 70, r: 40 },
    colors: { body: 0xfff3e2, trim: 0xff9f8a },
  });
  b.ride.boostPad({ x: 106, z: 101, ry: Math.PI / 2, color: 0xffb45c });
  b.ride.ramp({ x: 122, z: 101.5, ry: Math.PI / 2 });
  b.ride.vehicle({ id: 'boat', kind: 'boat', x: 101, z: -28.5, y: 1.1, ry: 2.2, colors: { body: 0xff9f8a, trim: 0xfff3e2 } });
  b.ride.vehicle({
    id: 'cloudcar',
    kind: 'cloud',
    label: '구름 자동차',
    x: 88,
    z: -148,
    ry: 0.4,
    zone: sky,
    ceil: 75,
    tune: { speed: 17 },
  });
  b.ride.vehicle({
    id: 'broom',
    kind: 'broom',
    label: '마법 빗자루',
    x: 103,
    z: -151,
    ry: -0.3,
    zone: sky,
    ceil: 75,
    tune: { speed: 18 },
  });
  b.ride.vehicle({
    id: 'cloudcar2',
    kind: 'cloud',
    label: '아기 구름차',
    x: -17,
    z: 116,
    ry: 0.4,
    zone: sky,
    ceil: 45,
    tune: { speed: 15 },
  });
}
