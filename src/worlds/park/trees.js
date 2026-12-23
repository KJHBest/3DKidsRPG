// 놀이공원 나무와 풀꽃: 솜사탕 나무, 막대사탕, 동글 정원수, 뾰족 나무, 으스스한 나무
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';

const { place, merge, cyl, cone, ico, paint, roughen, rng } = LP;
const TAU = Math.PI * 2;

const puff = (r, x, y, z, color, top, seed, squash = 0.86) =>
  paint(
    roughen(new THREE.IcosahedronGeometry(r, 1), r * 0.08, seed)
      .scale(1, squash, 1)
      .translate(x, y, z),
    color,
    {
      top,
      topMix: 0.9,
      jitter: 0.05,
      seed,
    },
  );

/** 솜사탕 나무: 꽈배기 막대 위의 폭신한 구름 */
export function cottonTree({ h = 6, r = 2.4, color = 0xff9cc8, top = 0xffdcec, puffs = 4, seed = 1 } = {}) {
  const R = rng(seed);
  const parts = [];
  const n = 3;
  for (let i = 0; i < n; i++) {
    parts.push(
      place(cyl(0.2, 0.24, (h * 0.62) / n + 0.02, 7, i % 2 ? 0xfff3e6 : 0xf29ab8), { y: (i * h * 0.62) / n, ry: i * 0.5 }),
    );
  }
  parts.push(puff(r, 0, h * 0.74, 0, color, top, seed));
  for (let i = 0; i < puffs; i++) {
    const a = (i / puffs) * TAU + R();
    const k = R.range(0.5, 0.68);
    parts.push(puff(r * k, Math.cos(a) * r * 0.7, h * 0.66 + R.range(-0.2, 0.7), Math.sin(a) * r * 0.7, color, top, seed + i));
  }
  parts.push(puff(r * 0.6, 0.2, h * 0.74 + r * 0.8, 0, color, top, seed + 9));
  return merge(parts);
}

/** 층층이 다듬은 동글 정원수 */
export function topiary({ h = 5, r = 1.3, color = 0x4fb58c, top = 0xa8e8a0, balls = 3, pot = 0xf2a9b8, seed = 2 } = {}) {
  const parts = [
    cyl(0.95, 0.72, 0.8, 8, pot),
    cyl(1.05, 1.05, 0.18, 8, 0xfff1de).translate(0, 0.72, 0),
    cyl(0.12, 0.16, h, 5, 0x9a6a55),
  ];
  let y = 0.9;
  for (let i = 0; i < balls; i++) {
    const k = r * (1 - i * 0.24);
    y += k;
    parts.push(puff(k, 0, y, 0, color, top, seed + i, 0.95));
    y += k * 0.78;
  }
  return merge(parts);
}

/** 둥글고 큰 나무(분홍·민트) */
export function roundTree({ h = 8, r = 3, color = 0x5fbf94, top = 0xc8f0a8, trunk = 0x9a6a62, seed = 3 } = {}) {
  const R = rng(seed);
  const parts = [cyl(0.24, 0.5, h * 0.6, 7, trunk)];
  for (const [x, z, y, k] of [
    [0, 0, 0.76, 1],
    [0.7, 0.2, 0.6, 0.66],
    [-0.65, 0.35, 0.62, 0.62],
    [0.05, -0.7, 0.64, 0.64],
  ]) {
    parts.push(puff(r * k * R.range(0.92, 1.06), x * r, h * y, z * r, color, top, seed + k * 10));
  }
  return merge(parts);
}

/** 길쭉한 사이프러스 */
export function spire({ h = 9, r = 1.3, color = 0x3f9a8c, top = 0x9fe0b0, seed = 4 } = {}) {
  const pts = [
    [0.2, 0],
    [0.9, 0.12],
    [1, 0.3],
    [0.72, 0.62],
    [0.34, 0.86],
    [0, 1],
  ].map(([k, y]) => new THREE.Vector2(k * r + 0.001, y * h));
  const g = roughen(new THREE.LatheGeometry(pts, 7), 0.1, seed).translate(0, 0.5, 0);
  return merge([cyl(0.2, 0.25, 0.8, 5, 0x9a6a62), paint(g, color, { top, topMix: 0.8, jitter: 0.07, seed })]);
}

/** 막대사탕 */
export function lollipop({ h = 5, r = 1.4, colors = [0xff7fae, 0xfff4e6], seed = 1 } = {}) {
  const parts = [cyl(0.12, 0.14, h, 6, 0xfff6ea)];
  const n = 16;
  const byColor = colors.map(() => []);
  // 안쪽으로 갈수록 비틀린 소용돌이 무늬
  const twist = (k) => (1 - k) * 1.9;
  for (let ring = 0; ring < 3; ring++) {
    const [k0, k1] = [ring / 3, (ring + 1) / 3];
    for (let i = 0; i < n; i++) {
      const p = (j, k, z) => [Math.cos((j / n) * TAU + twist(k)) * r * k, Math.sin((j / n) * TAU + twist(k)) * r * k, z];
      for (const s of [1, -1]) {
        const z0 = s * (0.26 - ring * 0.05);
        const z1 = z0 * 0.8;
        const [A, B, C, D] = [p(i, k0, z0), p(i, k1, z1), p(i + 1, k1, z1), p(i + 1, k0, z0)];
        byColor[Math.floor(i / 2) % 2].push(...(s > 0 ? [A, B, C, A, C, D] : [A, C, B, A, D, C]).flat());
      }
    }
  }
  byColor.forEach((v, i) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    parts.push(paint(g.translate(0, h, 0), colors[i], { jitter: 0.03, seed: i }));
  });
  parts.push(place(LP.torus(r, 0.16, 5, 14, colors[0]), { y: h }));
  return merge(parts);
}

/** 유령 숲의 구부러진 나무: 잎 대신 둥근 보랏빛 뭉치 */
export function spookyTree({ h = 8, color = 0x5d4a90, leaf = 0x7c5fb8, top = 0xc79bf0, seed = 5 } = {}) {
  const R = rng(seed);
  const parts = [];
  let p = new THREE.Vector3();
  let lean = R.range(-0.25, 0.25);
  const n = 5;
  for (let i = 0; i < n; i++) {
    const len = h / n;
    const r0 = 0.62 * (1 - i / (n + 1));
    parts.push(place(cyl(r0 * 0.78, r0, len + 0.12, 6, color, { seed: i }), { x: p.x, y: p.y, z: p.z, rz: lean }));
    p = p.clone().add(new THREE.Vector3(-Math.sin(lean) * len, Math.cos(lean) * len, 0));
    lean = -lean * 0.9 + R.range(-0.18, 0.18);
    if (i < 1) continue;
    const a = R() * TAU;
    const L = R.range(1.4, 2.6);
    const tip = new THREE.Vector3(Math.cos(a) * L, R.range(0.6, 1.5), Math.sin(a) * L);
    const dir = new THREE.CylinderGeometry(0.08, 0.2, tip.length(), 5).translate(0, tip.length() / 2, 0);
    dir.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tip.clone().normalize()));
    parts.push(paint(dir.translate(p.x, p.y, p.z), color, { seed: i }));
    parts.push(puff(R.range(0.8, 1.3), p.x + tip.x, p.y + tip.y, p.z + tip.z, leaf, top, seed + i, 0.7));
  }
  parts.push(puff(1.5, p.x, p.y + 0.4, p.z, leaf, top, seed + 20, 0.72));
  return merge(parts);
}

/** 꽃 무더기: 낮은 덤불 위에 색색 꽃 */
export function flowerClump({ r = 0.8, colors = [0xff8fc0, 0xfff0a8], seed = 1 } = {}) {
  const R = rng(seed);
  const parts = [puff(r, 0, r * 0.2, 0, 0x5db98a, 0x9adf98, seed, 0.5)];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + R();
    const q = r * R.range(0.2, 0.85);
    parts.push(ico(0.15, 0, colors[i % colors.length]).translate(Math.cos(a) * q, r * R.range(0.52, 0.72), Math.sin(a) * q));
  }
  return merge(parts);
}

/** 바위 무더기 */
export function boulders({ s = 2, color = 0xb193d2, top = 0xe6c8f0, seed = 1, n = 3 } = {}) {
  const R = rng(seed);
  return merge(
    Array.from({ length: n }, (_, i) => {
      const k = s * (i ? R.range(0.35, 0.65) : 1);
      const a = R() * TAU;
      const g = roughen(new THREE.IcosahedronGeometry(k, 1), k * 0.17, seed + i).scale(1, 0.8, 1);
      return paint(g.translate(i ? Math.cos(a) * s * 1.1 : 0, k * 0.35, i ? Math.sin(a) * s * 1.1 : 0), color, {
        top,
        topMix: 0.7,
        jitter: 0.08,
        seed: i,
      });
    }),
  );
}
