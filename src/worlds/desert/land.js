// 땅과 원경: 지형, 물, 세상 끝의 큰 사구와 바위, 보이지 않는 담
import { BOUND, LAKE, PAINT, TEMPLE, color, height } from './layout.js';
import { mesa } from './rocks.js';
import * as S from './fx.js';
import { C } from './geo.js';

export function buildLand(b) {
  const { LP } = b;
  b.terrain({
    x: 0,
    z: -40,
    w: 408,
    d: 455.6,
    seg: 3.4,
    height,
    color,
    paint: PAINT,
    jitter: 0.045,
    far: true,
    cast: false,
  });

  // 바깥 모래 바다: 큰 칸으로 지평선까지
  const inner = (x, z) => Math.abs(x) < 186 && z < 170 && z > -250;
  b.terrain({
    x: 0,
    z: -40,
    w: 960,
    d: 960,
    seg: 24,
    collide: false,
    cast: false,
    far: true,
    height: (x, z) => {
      if (inner(x, z)) return null;
      const d = Math.max(Math.abs(x) - 200, z - 185, -265 - z, 0);
      const ridge = 1 - Math.abs(Math.sin(x * 0.013 + z * 0.02 + LP.noise2(x * 0.006, z * 0.006, 3) * 2));
      return 9 + ridge * 16 * LP.smooth(0, 90, d) - LP.smooth(140, 300, d) * 14;
    },
    color: (x, y, z) => (y < 10 ? 0xe9a878 : y < 18 ? 0xf3bd84 : 0xfad09a),
  });

  b.liquid({ type: 'water', x: LAKE.x, z: LAKE.z, w: 72, d: 38, y: LAKE.y, shallow: 0x7df0da, deep: 0x1596b8 });
  const mid = (TEMPLE.pool0 + TEMPLE.pool1) / 2;
  b.liquid({
    type: 'water',
    x: 0,
    z: mid,
    w: 91,
    d: 17,
    y: TEMPLE.water,
    shallow: 0x8ff4e4,
    deep: 0x2aa3c4,
    flow: [0, 0.3],
  });

  const w = BOUND.x * 2 + 8;
  const d = BOUND.z1 - BOUND.z0 + 8;
  const cz = (BOUND.z0 + BOUND.z1) / 2;
  b.wall(0, -10, BOUND.z1, w, 90, 1);
  b.wall(0, -10, BOUND.z0, w, 90, 1);
  for (const s of [-1, 1]) b.wall(s * BOUND.x, -10, cz, 1, 90, d);
  buildHorizon(b);
}

/**
 * 드로우콜 아끼기: 늘 보이는 땅과 원경은 48m 칸으로 잘게 나눌 까닭이 없다.
 * 놓인 묶음을 몇 칸씩 더 크게 합친다(키 형식은 WorldBuilder.add 와 같다)
 */
export function mergeFar(b) {
  for (const [key, list] of [...b.buckets]) {
    const [mat, cast, far, i, j] = key.split('|');
    if (far !== '1' || i.startsWith('m')) continue;
    const n = cast === '1' ? 1.5 : 3; // 그림자를 만드는 것은 덜 합쳐야 화면 밖을 거를 수 있다
    const wide = [mat, cast, far, 'm' + Math.floor(i / n), Math.floor(j / n)].join('|');
    b.buckets.delete(key);
    b.buckets.set(wide, [...(b.buckets.get(wide) ?? []), ...list]);
  }
}

/** 안개 너머 실루엣: 바위 탑 무리와 작은 피라미드, 노을 태양 */
function buildHorizon(b) {
  const { LP } = b;
  const o = { far: true, collide: false, cast: false };
  const R = LP.rng(77);
  const groups = [
    [-235, -190, 5],
    [-250, -40, 4],
    [-225, 120, 3],
    [240, -60, 4],
    [230, 60, 3],
    [-90, -310, 4],
    [120, -300, 4],
  ];
  for (const [gx, gz, n] of groups) {
    for (let i = 0; i < n; i++) {
      const h = R.range(24, 58) * (i ? 0.7 : 1);
      const at = { x: gx + R.range(-34, 34), y: 4, z: gz + R.range(-26, 26), ry: R() * 6 };
      b.add(LP.place(mesa({ r: R.range(11, 24), h, seed: i + gx, seg: 9, taper: R.range(0.15, 0.4) }), at), o);
    }
  }
  const small = [
    [205, -210, 40, 34],
    [262, -190, 30, 24],
    [40, 300, 44, 30],
  ];
  for (const [x, z, r, h] of small) {
    b.add(LP.place(LP.cone(r, h, 4, 0xeab078, { up: C.sandHi, jitter: 0.03 }), { x, y: 6, z, ry: Math.PI / 4 }), o);
  }
  S.giantSun(b, { x: -40, y: 74, z: -560, r: 84 });
}
