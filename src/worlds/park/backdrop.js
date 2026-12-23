// 공원 바깥 풍경: 겹겹의 산, 먼 성, 둘레 숲, 하늘에 뜬 것들
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { patch } from '../../gfx/materials.js';
import { lathe, range, TAU } from './shapes.js';
import { cottonTree, roundTree, spire, spookyTree } from './trees.js';
import { railGap } from './decor.js';
import { EDGE, FOREST, LAKE, PEAK, RACE, ellipse, roadGap } from './layout.js';

const { place, merge, paint, cyl, cone, ico } = LP;

let farM = null;
/** 먼 풍경 재질: 안개에 묻히지 않고 색을 그대로 낸다. 밤에는 color 로 어둡게 한다 */
export const farMat = () =>
  (farM ??= patch(new THREE.MeshBasicMaterial({ vertexColors: true }), {
    rim: 0,
    fade: false,
    key: 'parkfar',
    fog: 'gl_FragColor.rgb += uSunColor * pow(max(dot(normalize(vWPos - cameraPosition), uSunDir), 0.0), 5.0) * 0.18;',
  }));

/** 산맥 한 겹: 봉우리마다 볕 드는 면과 그늘진 면이 갈리고, 사이사이 낮은 어깨가 붙는다 */
function range3(r, h, n, color, top, seed, wob = 0.5) {
  const R = LP.rng(seed);
  const lit = [];
  const shade = [];
  for (let i = 0; i < n; i++) {
    const a = ((i + R.range(-0.25, 0.25)) / n) * TAU;
    const tall = h * (1 - wob + wob * 2 * R());
    peak(lit, shade, a, r * R.range(0.95, 1.05), tall, (TAU / n) * R.range(0.75, 1.1), R);
    const b = a + (TAU / n) * R.range(0.35, 0.65);
    peak(lit, shade, b, r * 0.93, tall * R.range(0.3, 0.55), (TAU / n) * 0.55, R);
  }
  const make = (v, c, k) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    return paint(g, c, { top: k, jitter: 0.05, seed });
  };
  const dim = (c) => new THREE.Color(c).multiplyScalar(0.8);
  return merge([make(lit, color, top), make(shade, dim(color), dim(top))]);
}
/** 봉우리 하나: 꼭대기에서 공원 쪽으로 구불구불한 능선이 내려온다 */
function peak(lit, shade, a, r, h, w, R) {
  const at = (da, y, k = 1) => [Math.sin(a + da) * r * k, y, Math.cos(a + da) * r * k];
  const tip = at(0, h);
  const r1 = at(w * R.range(-0.12, 0.12), h * 0.55, 0.96);
  const r2 = at(w * R.range(-0.16, 0.16), -14, 0.88);
  for (const [s, out] of [
    [-1, shade],
    [1, lit],
  ]) {
    const m = at(s * w * R.range(0.24, 0.34), h * R.range(0.42, 0.6), 0.99);
    const foot = at(s * w * 0.62, -14, 0.94);
    for (const t of [
      [tip, m, r1],
      [r1, m, foot],
      [r1, foot, r2],
    ])
      out.push(...(s < 0 ? [t[0], t[2], t[1]] : t).flat());
  }
}

/** 멀리 보이는 동화 성 */
function farCastle(c = 0xc9a4e0, roof = 0xf08fb4) {
  const parts = [];
  for (const [x, z, r, h] of [
    [0, 0, 7, 46],
    [-13, 4, 5, 30],
    [13, 4, 5, 33],
    [-24, 8, 4, 20],
    [24, 8, 4, 22],
    [6, 10, 3.4, 26],
  ]) {
    parts.push(
      cyl(r * 0.9, r, h, 8, c, { top: 0xffd9e6 }).translate(x, 0, z),
      cone(r * 1.5, h * 0.5, 8, roof).translate(x, h, z),
    );
  }
  parts.push(LP.box(56, 13, 12, c).translate(0, 0, 8));
  return merge(parts);
}

/** 열기구(장식) */
export function airBalloon(colors) {
  const env = lathe(
    [
      [0.6, 0],
      [2.2, 1.6],
      [3.4, 3.8],
      [3.5, 5.4],
      [2.6, 7.2],
      [0, 8.2],
    ],
    12,
    colors[0],
  );
  LP.paint(env, colors[0], { jitter: 0.03 });
  const c = env.attributes.color;
  const p = env.attributes.position;
  const col = new THREE.Color();
  for (let i = 0; i < p.count; i += 6) {
    let x = 0;
    let z = 0;
    for (let k = 0; k < 6; k++) {
      x += p.getX(i + k);
      z += p.getZ(i + k);
    }
    col.set(colors[Math.floor(((Math.atan2(x, z) + Math.PI) / TAU) * 12) % colors.length]);
    for (let k = 0; k < 6; k++) c.setXYZ(i + k, col.r, col.g, col.b);
  }
  return merge([
    env,
    LP.bevelBox(1.2, 1, 1.2, 0.1, 0xc98b52).translate(0, -2, 0),
    ...[-0.5, 0.5].flatMap((x) => [-0.5, 0.5].map((z) => cyl(0.03, 0.03, 1.4, 3, 0xfff1de).translate(x, -1.1, z))),
  ]);
}

export function buildBackdrop(b) {
  farMat().color.set(0xffffff);
  const hills = merge([
    range3(345, 96, 18, 0xf0a6cc, 0xffd3b4, 5, 0.42),
    range3(290, 54, 22, 0xc48ce0, 0xf8b0cc, 8),
    range3(238, 30, 26, 0x8f78d6, 0xc794e0, 3),
    place(farCastle(), { x: -64, y: 14, z: -262, ry: 0.2, s: 1.3 }),
  ]);
  const m = new THREE.Mesh(hills, farMat());
  m.frustumCulled = false;
  b.object(m);
  sky(b);
  woods(b);
}

function sky(b) {
  const sets = [
    [0xff8fb4, 0xfff1de],
    [0x8fd0ff, 0xfff1de, 0xffd45c],
    [0xb79bff, 0xffe27a],
  ];
  const at = [
    [-150, 62, -60, 1.5],
    [96, 70, -190, 1.9],
    [170, 54, 70, 1.3],
    [-70, 78, -200, 1.2],
    [-190, 66, 120, 1.7],
  ];
  at.forEach(([x, y, z, s], i) => {
    const m = b.mesh(airBalloon(sets[i % 3]), 'std', false);
    m.scale.setScalar(s);
    b.object(m, (dt, t) =>
      m.position.set(x + Math.sin(t * 0.05 + i) * 9, y + Math.sin(t * 0.3 + i * 2) * 1.6, z + Math.cos(t * 0.04 + i) * 9),
    );
  });
}

/** 둘레 언덕의 숲. 종류마다 크기를 크게 다르게, 무리 지어 심는다 */
function woods(b) {
  const free = (x, z) =>
    roadGap(x, z) > 5 &&
    Math.hypot(x - PEAK.x, z - PEAK.z) > PEAK.foot + 9 &&
    ellipse(x, z, LAKE) > 1.32 &&
    ellipse(x, z, RACE) > 1.2;
  const rim = (x, z) => Math.max(Math.abs(x), Math.abs(z)) > EDGE - 3;
  const spooky = (x, z) => Math.hypot(x - FOREST.x, z - FOREST.z) < 74;
  const clump = (x, z, k) => LP.noise2(x * 0.045, z * 0.045, k) > -0.12;
  const area = [-182, -182, 182, 182];
  const pick = (n, seed, minDist, ok, scale) =>
    b.randomPoints(area, n, { seed, minDist, ok: (x, z, y) => free(x, z) && ok(x, z, y) && railGap(b, x, z) > 5.4, scale });
  const plant = (geo, pts, far = 165) => b.scatter(geo, pts, { cast: true, far });
  plant(
    cottonTree({ h: 9, r: 3.2, puffs: 2, seed: 2 }),
    pick(46, 5, 8, (x, z) => rim(x, z) && !spooky(x, z) && clump(x, z, 4), [0.8, 1.7]),
  );
  plant(
    cottonTree({ h: 8, r: 2.9, color: 0xc7a2f0, top: 0xf0dcff, puffs: 2, seed: 7 }),
    pick(34, 6, 8, (x, z) => rim(x, z) && !spooky(x, z) && !clump(x, z, 4), [0.8, 1.6]),
  );
  plant(
    roundTree({ h: 10, r: 3.8 }),
    pick(56, 7, 7, (x, z) => rim(x, z) && !spooky(x, z), [0.7, 1.5]),
  );
  plant(
    spire({ h: 13, r: 1.7 }),
    pick(60, 8, 5, (x, z) => rim(x, z) && clump(x, z, 9), [0.7, 1.5]),
  );
  plant(
    spookyTree({ h: 11, seed: 3 }),
    pick(34, 9, 7, (x, z) => rim(x, z) && spooky(x, z), [0.8, 1.6]),
  );
}
