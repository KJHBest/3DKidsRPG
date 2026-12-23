// 하얀 모래 언덕: 25m 꼭대기에서 모래 썰매, 돌아다니는 회오리, 달아나는 신기루
import * as P from './props.js';
import { dustDevil, mirage } from './toyWild.js';
import { rubble } from './rocks.js';
import { ZONES, open } from './layout.js';
import { bunting, flag, palms, pokes, ripples, stall } from './util.js';

const { C } = P;
const Q = ZONES.dunes;
export const PEAK = { x: 128, z: -130 };

/** 소금 결정처럼 하얀 바위 뿔 */
function spire(b, h, seed) {
  const { LP } = b;
  const R = LP.rng(seed);
  const parts = [];
  for (let i = 0; i < 4; i++) {
    const k = i ? R.range(0.35, 0.7) : 1;
    const g = LP.roughen(new b.THREE.ConeGeometry(h * 0.17 * k, h * k, 6, 3), 0.12, seed + i).translate(
      0,
      (h * k) / 2,
      0,
    );
    parts.push(
      LP.place(LP.paint(g, 0xc9b6e6, { top: 0xffffff, jitter: 0.05 }), {
        x: i ? R.range(-1, 1) * h * 0.24 : 0,
        z: i ? R.range(-1, 1) * h * 0.24 : 0,
        rz: R.range(-0.16, 0.16),
        y: -0.4,
      }),
    );
  }
  return LP.merge(parts);
}

export function buildDunes(b) {
  const { LP } = b;
  const T = b.toy;
  b.ride.slide({
    id: 'sled',
    label: '모래 썰매 미끄럼틀',
    style: 'plain',
    color: 0xffd98a,
    trim: C.ruby,
    lift: [115.5, -91],
    coins: 16,
    quest: 'ride',
    vMax: 19,
    path: [
      [128, -131, 0.9],
      [139, -124, 1],
      [145, -110, 1.3],
      [137, -97, 1.4],
      [124, -95, 1.4],
      [113, -104, 1.6],
      [101, -110, 1.9],
      [92, -101, 2],
      [90, -89, 1.8],
      [92, -78, 1.2],
    ].map(([x, z, up]) => [x, b.heightAt(x, z) + up, z]),
  });
  // 꼭대기: 깃발과 전망
  flag(b, 124, -134.5, { h: 9, c: C.ruby, len: 5 });
  flag(b, 133, -135.5, { h: 7.5, c: C.teal });
  T.photoSpot({ x: 123, z: -128, ry: 0.8, friends: [0xffffff, 0xffd34d] });
  T.pinwheel({ x: 131, z: -125 });
  T.bell({ x: 127.5, z: -137, ry: 0, color: C.gold });

  dustDevil(b, {
    path: [
      [92, -112],
      [84, -126],
      [92, -140],
      [104, -136],
      [104, -120],
    ],
    coins: 6,
  });
  dustDevil(b, {
    path: [
      [146, -80],
      [152, -96],
      [150, -112],
      [142, -98],
    ],
    phase: 0.4,
    speed: 2.8,
  });
  dustDevil(b, {
    path: [
      [112, -62],
      [122, -58],
      [130, -68],
      [120, -74],
    ],
    phase: 0.2,
    speed: 2.4,
    h: 9,
  });
  mirage(b, {
    spots: [
      [150, -146],
      [80, -110],
      [146, -66],
      [96, -168],
      [152, -118],
    ],
    need: 4,
  });

  // 하얀 모래의 잔물결: 그늘진 쪽이 연보라
  const wave = LP.paint(new b.THREE.SphereGeometry(1, 8, 3, 0, 6.283, 0, 1.57).scale(3.4, 0.12, 0.42), 0xe9d6e0, {
    top: 0xfff2dc,
  });
  const spots = b.randomPoints([72, -170, 164, -54], 110, {
    seed: 23,
    minDist: 3.4,
    scale: [0.6, 1.5],
    ok: (x, z) => open(x, z, 2) && Math.hypot(x - Q.x, z - Q.z) < 58,
  });
  ripples(b, wave, spots, 0.75);

  // 하얀 뿔 바위 무리: 크고 작은 것이 두 군데에 모여 선다
  for (const [x, z, h, s] of [
    [82, -134, 9, 1],
    [78, -128, 5, 2],
    [86, -140, 6, 3],
    [156, -128, 11, 4],
    [160, -120, 7, 5],
    [152, -160, 8, 6],
    [110, -168, 7.5, 7],
    [122, -80, 8.5, 8],
    [127, -76, 5, 9],
    [99, -62, 6.5, 10],
  ]) {
    b.prop(
      spire(b, h, s),
      { x, z },
      {
        collider: LP.place(new b.THREE.CylinderGeometry(h * 0.05, h * 0.2, h, 7).translate(0, h / 2, 0), {
          x,
          y: b.heightAt(x, z) - 0.4,
          z,
        }),
        far: h > 8,
      },
    );
  }
  // 썰매 대여소: 천막과 깃발 줄이 언덕길 입구를 알려 준다
  stall(b, 96, -74, 1.2, { a: C.teal, b: C.cream, seed: 6 });
  flag(b, 105, -70, { h: 6.5, c: C.ruby });
  flag(b, 117, -71, { h: 6.5, c: C.gold, trim: C.ruby });
  bunting(b, [105, b.heightAt(105, -70) + 6, -70], [117, b.heightAt(117, -71) + 6, -71], 9);

  const small = spire(b, 2.6, 9);
  pokes(
    b,
    small,
    [
      [89, -120],
      [140, -84],
      [114, -64],
      [100, -148],
      [84, -90],
      [148, -138],
    ],
    { react: 'squash', sfx: 'note', n: 12, colors: [0xffffff, 0xd9c9ff], coins: 2, collide: true },
  );

  T.many(
    'crate',
    [
      [101, -86],
      [102.4, -86.4],
      [101.6, -88],
      [112, -76],
      [113.4, -75.6],
      [90, -156],
      [91.4, -156.4],
    ],
    { look: 'sandcastle', color: 0xfff0dc },
  );
  T.snowball({ x: 100, z: -72, goal: { x: 112, z: -58 }, max: 1.4, coins: 12 });
  T.coinRush({ x: 140, z: -43, title: '모래 폭풍 코인', quest: 'play' });
  T.many(
    'critter',
    [
      [108, -72],
      [92, -100],
      [120, -150],
    ],
    { kind: 'bunny', color: 0xfff6ea },
  );
  T.trampoline({ x: 86, z: -80, color: 0xffffff, trim: C.gold, skin: 0xc9b6e6 });
  T.many(
    'bush',
    [
      [90, -66],
      [144, -58],
      [112, -170],
    ],
    { color: 0xc9d6a4, top: 0xfff6dc, berry: 0xff8fb8 },
  );
  T.windmillFan({ x: 118, z: -84, up: true, len: 9 });
  palms(b, [
    [88, -70, 7, 1],
    [146, -60, 8, 2],
    [92, -164, 7, 4],
  ]);
  b.prop(rubble({ r: 3, n: 6, seed: 3 }), { x: 150, z: -88 });

  b.npc({
    x: 103.5,
    z: -82,
    ry: -0.3,
    name: '미끌이',
    color: 'white',
    outfit: { back: 'scarf' },
    lines: ['방울을 타면 꼭대기로 슝! 썰매로 쌩!', '회오리는 무섭지 않아. 쏙 들어가 봐!'],
  });
  b.npc({
    x: 121,
    z: -131,
    ry: -0.8,
    name: '두리번',
    color: 'pink',
    outfit: { hat: 'explorer' },
    lines: ['저기 오아시스가 보여! 어? 또 사라졌네?', '신기루를 네 번 쫓아가면 선물이 나온대.'],
  });
  b.checkpoint({ x: 102, z: -78.6, yaw: 0, name: Q.name });
  b.chest({ x: 113, z: -166.5, ry: 0, coins: 15 });
  b.heart(PEAK.x + 3, null, PEAK.z + 1);
  b.coinLine([126, -34], [113, -52], 5);
  b.coinRing(PEAK.x - 1, null, PEAK.z + 1, 3.5, 8);
  b.enemy({ x: 118, z: -56, range: 4, color: 0xa8456e });
}
