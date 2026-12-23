// 반짝 설원 고유 소품 모델. 각 함수는 바닥 y=0 기준의 { std, soft?, glow?, ice?, hull? } 묶음을 돌려준다.
//   std: 일반 재질  soft/glow: 자체발광  hull: 충돌용 단순 형태(없으면 충돌 없음 또는 std 사용)
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';

const { box, cyl, cone, ico, bevelBox, extrude, paint, place, merge, roughen, rng } = LP;
export const C = {
  snow: 0xe0def7, snowLo: 0xb4b2e4, ice: 0x8cc9f2, iceHi: 0xdcf3ff, iceLo: 0x5b86d6, violet: 0x8f7fdc, violetHi: 0xcfc3ff,
  wood: 0x96614f, woodLo: 0x633f48, warm: 0xffa24a, warmHi: 0xffd48a, navy: 0x3c4488, orange: 0xf58a45, red: 0xe05a6a, teal: 0x3f7f98,
};
const PI = Math.PI;
/** 두 점을 잇는 가는 막대 */
function beam(a, b, r, color, seg = 5) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
  const g = new THREE.CylinderGeometry(r, r, len, seg); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate(...A.add(B).multiplyScalar(0.5).toArray());
  return paint(g, color);
}
/** 아래로 자라는 고드름 줄 (x축 방향) */
function icicles(w, n, len, seed) {
  const R = rng(seed), out = [];
  for (let i = 0; i < n; i++) { const h = len * R.range(0.4, 1.1); out.push(place(cone(0.09 + h * 0.07, h, 5, C.iceHi), { x: (i / (n - 1) - 0.5) * w, rx: PI })); }
  return merge(out);
}

// ───────────────────────── 나무 ─────────────────────────
/** 눈을 두툼하게 인 전나무: 어두운 잎 층 위에 흰 눈 지붕 */
export function snowPine(h = 6, seed = 1, o = {}) {
  const R = rng(seed), n = o.layers ?? (h > 7 ? 5 : 4), r = o.r ?? h * 0.27, leaf = o.leaf ?? R.pick([0x4a7fa6, 0x53719f, 0x3f8090]), parts = [cyl(h * 0.03, h * 0.05, h * 0.26, 5, C.woodLo)];
  for (let i = 0; i < n; i++) {
    const k = i / n, rr = r * (1 - k * 0.76), hh = h * 0.36, y = h * (0.15 + k * 0.62), tilt = R.range(-0.05, 0.05), ry = R() * 6;
    parts.push(place(paint(roughen(new THREE.ConeGeometry(rr, hh, 8), rr * 0.07, seed + i).translate(0, hh / 2, 0), leaf, { top: 0x86b7d0, topMix: 0.5, jitter: 0.09, seed: seed + i }), { y, ry, rz: tilt }));
    parts.push(place(paint(roughen(new THREE.ConeGeometry(rr * 0.84, hh * 0.72, 8, 1, true), rr * 0.09, seed + i + 9).translate(0, hh * 0.36, 0), C.snowLo, { top: C.snow, topMix: 1, jitter: 0.03, seed }), { y: y + hh * 0.3, ry: ry + 0.4, rz: tilt }));
  }
  return { std: merge(parts) };
}
/** 가지만 남은 서리 나무 (보랏빛 숲의 리듬용) */
export function frostTree(h = 5, seed = 1) {
  const R = rng(seed), parts = [cyl(h * 0.03, h * 0.06, h * 0.6, 6, 0x7b6aa0, { top: 0xb5a8dc })];
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4 + R(), y0 = h * R.range(0.3, 0.58), L = h * R.range(0.28, 0.45), up = R.range(0.5, 0.9);
    const e = [Math.cos(a) * L, y0 + L * up, Math.sin(a) * L]; parts.push(beam([0, y0, 0], e, h * 0.014, 0x9688c4, 4));
    parts.push(paint(roughen(new THREE.IcosahedronGeometry(h * R.range(0.1, 0.17), 0).scale(1.3, 0.8, 1.3), 0.08, i).translate(...e), 0xc9b9f2, { top: C.snow }));
  }
  parts.push(paint(roughen(new THREE.IcosahedronGeometry(h * 0.2, 1).scale(1.2, 0.8, 1.2), h * 0.02, seed).translate(0, h * 0.72, 0), 0xb9a8ea, { top: C.snow }));
  return { std: merge(parts) };
}
/** 마을 한가운데 소원나무: 전구를 두른 초대형 전나무 */
export function wishTree() {
  const h = 17, t = snowPine(h, 5, { layers: 6, r: 5, leaf: 0x3f7a92 }), glow = [], R = rng(8), cols = [0xffb060, 0xff8f9e, 0x9fe4ff, 0xffe08a];
  for (let i = 0; i < 64; i++) { const k = i / 64, a = k * 6.28 * 6.5, y = h * (0.2 + k * 0.7), rr = 5 * (1 - k * 0.9) * 0.93 + 0.12; glow.push(ico(0.19 + R() * 0.07, 0, cols[i % 4]).translate(Math.cos(a) * rr, y, Math.sin(a) * rr)); }
  const s = []; for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI + PI / 2, k = i % 2 ? 0.5 : 1.15; s.push([Math.cos(a) * k, Math.sin(a) * k]); }
  glow.push(extrude(s, 0.35, 0xffd76a, { bevel: 0.08 }).translate(0, h * 1.02 + 0.8, 0));
  return { std: t.std, glow: merge(glow), hull: cyl(1.2, 1.7, 6, 7, 0) };
}

// ───────────────────────── 마을 ─────────────────────────
/** 통나무 오두막 (정면 +Z). 폭 w, 깊이 d, 두꺼운 눈 지붕 */
export function cabin(o = {}) {
  const { w = 6, d = 5, h = 2.9, seed = 1, door = C.orange, wall = C.wood } = o, R = rng(seed), std = [], soft = [], rows = 6, lr = h / rows / 2;
  for (let i = 0; i < rows; i++) { // 통나무 쌓기
    const y = lr + i * lr * 2, c = i % 2 ? wall : 0x86544a;
    for (const s of [-1, 1]) { std.push(place(paint(new THREE.CylinderGeometry(lr * 1.08, lr * 1.08, w + 0.7, 6), c, { seed: i }), { y, z: s * d / 2, rz: PI / 2 })); std.push(place(paint(new THREE.CylinderGeometry(lr * 1.08, lr * 1.08, d + 0.7, 6), c, { seed: i + 9 }), { y, x: s * w / 2, rx: PI / 2 })); }
  }
  const rh = w * 0.44; // 박공 + 지붕널 + 눈 이불
  std.push(extrude([[-w / 2, 0], [w / 2, 0], [0, rh]], d - 0.1, 0xb27a5c).translate(0, h, 0));
  const lip = w / 2 + 0.75, ry = h - 0.3;
  std.push(extrude([[-lip, ry], [-lip, ry + 0.22], [0, h + rh + 0.3], [lip, ry + 0.22], [lip, ry], [0, h + rh]], d + 1.3, C.woodLo));
  std.push(extrude([[-lip - 0.16, ry + 0.16], [-lip - 0.22, ry + 0.62], [-w * 0.24, h + rh * 0.62 + 0.62], [-0.5, h + rh + 0.72], [0.35, h + rh + 0.82], [w * 0.27, h + rh * 0.55 + 0.72], [lip + 0.2, ry + 0.66], [lip + 0.12, ry + 0.16], [0, h + rh + 0.2]], d + 1.2, C.snowLo, { bevel: 0.16, top: C.snow, topMix: 1, jitter: 0.03 }));
  for (const s of [-1, 1]) std.push(place(icicles(d + 0.6, 9, 0.75, seed + s), { x: s * lip, y: ry + 0.05, ry: PI / 2 }));
  std.push(box(0.95, 1.9, 0.95, 0x8d86ad, { jitter: 0.14 }).translate(w * 0.27, h + rh * 0.45, -d * 0.18), bevelBox(1.25, 0.4, 1.25, 0.12, C.snow).translate(w * 0.27, h + rh * 0.45 + 1.8, -d * 0.18)); // 굴뚝
  const fz = d / 2 + lr; // 문과 창
  std.push(bevelBox(1.35, 2.15, 0.2, 0.08, door).translate(0, 0, fz), box(1.65, 0.2, 0.35, C.snow).translate(0, 2.15, fz), ico(0.09, 0, C.warmHi).translate(0.42, 1.05, fz + 0.14));
  std.push(place(paint(new THREE.TorusGeometry(0.3, 0.1, 5, 9), 0x4d9a7e), { y: 1.55, z: fz + 0.16 }), ico(0.1, 0, C.red).translate(0, 1.24, fz + 0.24)); // 문 화환
  const win = (x, y, z, rot, ww = 1.05, wh = 1) => {
    soft.push(place(box(ww, wh, 0.1, C.warm, { top: C.warmHi, jitter: 0 }), { x, y, z, ry: rot }));
    std.push(...[place(box(0.1, wh, 0.16, C.woodLo), { x, y, z, ry: rot }), place(box(ww, 0.1, 0.16, C.woodLo).translate(0, wh / 2, 0), { x, y, z, ry: rot }), place(box(ww + 0.35, 0.15, 0.4, C.snow).translate(0, -0.12, 0), { x, y, z, ry: rot })]);
  };
  for (const s of [-1, 1]) { win(s * w * 0.32, 0.95, fz, 0); win(s * (w / 2 + lr), 0.95, 0, PI / 2); } win(0, h + rh * 0.2, d / 2 - 0.02, 0, 0.8, 0.8);
  std.push(place(LP.rock(0.8, C.snow, { flat: 0.4, seed }), { x: -w / 2 - 0.3, z: d / 2 + 0.2 }), place(LP.rock(1, C.snow, { flat: 0.35, seed: seed + 1 }), { x: w / 2 + 0.4, z: d / 2 - 0.4 }), place(bevelBox(2, 0.18, 1, 0.05, 0xb98a72), { z: fz + 0.55 }));
  return { std: merge(std), soft: merge(soft), hull: merge([box(w + 0.6, h, d + 0.6, 0), extrude([[-lip, h - 0.3], [lip, h - 0.3], [0, h + rh + 0.7]], d + 1.2, 0)]), chimney: [w * 0.27, h + rh * 0.45 + 2.2, -d * 0.18] };
}
/** 벽돌을 한 장씩 쌓은 이글루 (입구 +Z) */
export function igloo(r = 3.2, seed = 2) {
  const R = rng(seed), std = [], rings = 6;
  std.push(paint(new THREE.SphereGeometry(r * 0.95, 14, 6, 0, 2 * PI, 0, PI / 2), 0x9fb2e6));
  for (let j = 0; j < rings; j++) {
    const t0 = (j / rings) * PI * 0.47, t = t0 + 0.12, n = Math.max(4, Math.round(16 * Math.cos(t))), bw = (2 * PI * r * Math.cos(t)) / n, bh = r * 0.25;
    for (let i = 0; i < n; i++) { const a = ((i + (j % 2) * 0.5) / n) * 2 * PI; if (j < 3 && Math.abs(Math.atan2(Math.sin(a - PI / 2), Math.cos(a - PI / 2))) < 0.34) continue; const g = bevelBox(bw * 0.93, bh, 0.42, 0.07, R.pick([0xdcdcf8, 0xccd3f4, 0xe8e4fb])); std.push(place(place(g, { rx: -t }), { x: Math.cos(a) * r * Math.cos(t), y: r * Math.sin(t0), z: Math.sin(a) * r * Math.cos(t), ry: PI / 2 - a })); }
  }
  for (let k = 0; k < 3; k++) for (let i = 0; i < 7; i++) { const a = (i / 6) * PI; std.push(place(bevelBox(0.62, 0.5, 0.66, 0.07, k % 2 ? 0xdcdcf8 : 0xcdd4f5), { x: Math.cos(a) * 1.25, y: Math.sin(a) * 1.35, z: r * 0.86 + k * 0.68, rz: a - PI / 2 })); }
  std.push(cone(0.5, 0.5, 6, C.snow).translate(0, r * 0.98, 0));
  return { std: merge(std), soft: place(paint(new THREE.CircleGeometry(1.12, 12), C.warm, { top: 0xc9603c, jitter: 0 }), { y: 0.35, z: r * 0.9 }), hull: merge([ico(r * 1.08, 1, 0), box(3, 1.8, 3, 0).translate(0, 0, r)]) };
}
/** 눈사람. hat: 'bucket'|'top'|'cone', s: 전체 크기 */
export function snowman(o = {}) {
  const { hat = 'top', scarf = C.orange, seed = 1, tilt = 0.06 } = o, std = [], ball = (r, y) => paint(roughen(new THREE.IcosahedronGeometry(r, 2), r * 0.035, seed), C.snowLo, { top: C.snow, topMix: 1, jitter: 0.02 }).translate(0, y, 0);
  std.push(ball(0.85, 0.7), ball(0.62, 1.72), ball(0.47, 2.52));
  std.push(place(cone(0.09, 0.62, 5, 0xff8a3a), { y: 2.5, z: 0.4, rx: PI / 2 })); // 당근 코
  for (const s of [-1, 1]) { std.push(ico(0.065, 0, 0x2c2745).translate(s * 0.17, 2.66, 0.41), ico(0.08, 0, 0xffb0b8).translate(s * 0.29, 2.46, 0.35)); std.push(beam([s * 0.5, 1.8, 0], [s * 1.25, 2.25, 0.15], 0.045, C.woodLo), beam([s * 1.05, 2.13, 0.1], [s * 1.18, 2.48, 0.1], 0.035, C.woodLo)); }
  for (let i = 0; i < 4; i++) std.push(ico(0.04, 0, 0x2c2745).translate((i - 1.5) * 0.09, 2.31 - (i === 1 || i === 2 ? 0.03 : 0), 0.43));
  for (let i = 0; i < 3; i++) std.push(ico(0.065, 0, 0x54466e).translate(0, 1.5 + i * 0.22, 0.6 - Math.abs(i - 1) * 0.03));
  std.push(place(paint(new THREE.TorusGeometry(0.42, 0.13, 5, 10), scarf), { y: 2.16, rx: PI / 2 }), place(bevelBox(0.24, 0.8, 0.12, 0.04, scarf), { x: 0.28, y: 1.36, z: 0.52, rz: 0.15, rx: 0.1 }));
  if (hat === 'top') std.push(cyl(0.58, 0.58, 0.07, 9, C.navy).translate(0, 2.88, 0), cyl(0.38, 0.35, 0.6, 9, C.navy).translate(0, 2.92, 0), cyl(0.385, 0.375, 0.14, 9, scarf).translate(0, 2.98, 0));
  else if (hat === 'bucket') std.push(place(cyl(0.28, 0.42, 0.52, 9, 0xe8955a), { y: 2.82, rz: 0.2 }), place(cyl(0.44, 0.44, 0.07, 9, 0xffc27a), { y: 2.82, rz: 0.2 }));
  else std.push(place(cone(0.42, 0.85, 8, C.red), { y: 2.82, rz: -0.18 }), ico(0.15, 1, C.snow).translate(0.16, 3.7, 0), place(paint(new THREE.TorusGeometry(0.36, 0.1, 5, 9), C.snow), { y: 2.88, rx: PI / 2 }));
  return { std: place(merge(std), { rz: tilt }), hull: cyl(0.6, 0.85, 2.6, 7, 0) };
}
/** 랜턴 줄: a→b([x,y,z]) 사이에 늘어진 줄과 등. 줄 중심 기준 로컬 지오메트리 */
export function lanternString(len, sag = 1.3, n = 7) {
  const at = (t) => [(t - 0.5) * len, -Math.sin(t * PI) * sag, 0], std = [], soft = [], cols = [0xff9a48, 0xffc56a, 0xff8478];
  for (let i = 0; i < 12; i++) std.push(beam(at(i / 12), at((i + 1) / 12), 0.03, 0x54406a, 4));
  for (let i = 0; i < n; i++) { const [x, y] = at((i + 0.7) / (n + 0.4)); std.push(cyl(0.17, 0.1, 0.1, 6, 0x54406a).translate(x, y - 0.14, 0), cyl(0.06, 0.16, 0.08, 6, 0x54406a).translate(x, y - 0.68, 0)); soft.push(paint(new THREE.CylinderGeometry(0.17, 0.15, 0.46, 7, 1).translate(x, y - 0.37, 0), cols[i % 3], { jitter: 0.02 })); }
  return { std: merge(std), soft: merge(soft) };
}
/** 가로등. side: 등이 달린 쪽(±1) */
export function lampPost(side = 1, h = 3.4) {
  const lx = side * 0.75;
  return {
    std: merge([cyl(0.1, 0.15, h, 6, C.woodLo), cyl(0.3, 0.42, 0.3, 7, C.snow), beam([0, h - 0.35, 0], [lx, h - 0.1, 0], 0.06, C.woodLo), place(cone(0.42, 0.36, 6, C.snow), { x: lx, y: h - 0.52 }), cyl(0.2, 0.16, 0.08, 6, C.woodLo).translate(lx, h - 1.12, 0), ico(0.2, 0, C.snow).translate(0, h, 0)]),
    soft: cyl(0.23, 0.17, 0.52, 6, C.warm, { top: C.warmHi, jitter: 0 }).translate(lx, h - 1.04, 0), hull: cyl(0.16, 0.2, h, 5, 0), bulb: [lx, h - 0.8, 0],
  };
}
export function campfire() {
  const std = []; for (let i = 0; i < 9; i++) std.push(place(LP.rock(0.3, 0x8d86b4, { seed: i }), { x: Math.cos(i * 0.7) * 1.15, z: Math.sin(i * 0.7) * 1.15 }));
  for (let i = 0; i < 5; i++) std.push(place(cyl(0.12, 0.15, 1.5, 6, C.woodLo), { x: Math.cos(i * 1.257) * 0.55, z: Math.sin(i * 1.257) * 0.55, rx: -Math.sin(i * 1.257) * 0.75, rz: Math.cos(i * 1.257) * 0.75 }));
  for (const a of [0.6, 2.7, 4.4]) std.push(place(paint(new THREE.CylinderGeometry(0.32, 0.32, 2, 7), 0xa87660), { x: Math.cos(a) * 2.7, z: Math.sin(a) * 2.7, y: 0.3, ry: -a + PI / 2, rz: PI / 2 }));
  return { std: merge(std) };
}
/** 선물을 가득 실은 썰매 */
export function sled() {
  const std = [];
  for (const s of [-1, 1]) std.push(extrude([[-1.5, 0], [1.2, 0], [1.6, 0.3], [1.65, 0.7], [1.5, 0.7], [1.42, 0.38], [1.1, 0.14], [-1.5, 0.14]], 0.12, C.red).translate(0, 0, s * 0.55), beam([-1, 0.1, s * 0.55], [-1, 0.5, s * 0.55], 0.05, C.woodLo), beam([0.8, 0.1, s * 0.55], [0.8, 0.5, s * 0.55], 0.05, C.woodLo));
  for (let i = 0; i < 4; i++) std.push(bevelBox(2.8, 0.12, 0.3, 0.03, C.wood).translate(-0.1, 0.5, (i - 1.5) * 0.36));
  const gift = (x, z, s, c, r) => std.push(place(merge([bevelBox(s, s, s, 0.05, c), box(s * 1.04, s * 1.02, s * 0.2, 0xffe6b8), box(s * 0.2, s * 1.02, s * 1.04, 0xffe6b8), place(ico(s * 0.16, 0, 0xffe6b8), { x: 0.1, y: s * 1.08 }), place(ico(s * 0.16, 0, 0xffe6b8), { x: -0.1, y: s * 1.08 })]), { x, y: 0.62, z, ry: r }));
  gift(-0.8, 0, 0.85, C.orange, 0.2); gift(0.15, 0.25, 0.62, C.violet, -0.3); gift(0.3, -0.4, 0.5, 0x5fb8c8, 0.5);
  return { std: merge(std), hull: box(3, 1.2, 1.3, 0) };
}
/** 나무 울타리 한 칸 (길이 2.4, x축) */
export const fence = () => merge([...[-1.05, 0, 1.05].map((x) => merge([box(0.18, 1, 0.14, C.woodLo).translate(x, 0, 0), bevelBox(0.3, 0.14, 0.26, 0.04, C.snow).translate(x, 0.98, 0)])), box(2.5, 0.14, 0.1, C.wood).translate(0, 0.35, 0.05), box(2.5, 0.14, 0.1, C.wood).translate(0, 0.7, 0.05)]);
/** 눈을 인 겨울 열매 덤불 */
export function berryBush(seed = 1, berry = 0xff7a4a) {
  const R = rng(seed), parts = []; for (let i = 0; i < 3; i++) { const r = R.range(0.45, 0.75), x = (i - 1) * 0.6, z = R.range(-0.25, 0.25); parts.push(paint(roughen(new THREE.IcosahedronGeometry(r, 1), 0.07, seed + i).translate(x, r * 0.55, z), 0x3f8a8c, { top: C.snow, topMix: 0.5, seed: i })); for (let k = 0; k < 5; k++) { const a = R.range(0.2, 2.9), h = R.range(0.1, 0.75); parts.push(ico(0.13, 0, berry).translate(x + Math.cos(a) * r * 0.95, r * h + 0.1, z + Math.sin(a) * r * 0.9)); } }
  return merge(parts);
}
/** 눈모자를 쓴 그루터기 */
export const stump = (seed = 1) => merge([cyl(0.42, 0.55, 0.6, 7, C.wood, { seed }), paint(roughen(new THREE.IcosahedronGeometry(0.52, 1), 0.05, seed).scale(1, 0.45, 1).translate(0.05, 0.66, 0), C.snowLo, { top: C.snow, topMix: 1 })]);
/** 랜턴 줄을 거는 높은 기둥 */
export const pole = (h = 8.6) => ({ std: merge([cyl(0.13, 0.22, h, 6, C.woodLo), cyl(0.4, 0.6, 0.35, 7, C.snow), ico(0.26, 0, C.snow).translate(0, h, 0), extrude([[0, 0], [1.1, -0.3], [0, -0.7]], 0.05, C.orange).translate(0.1, h - 0.1, 0)]), hull: cyl(0.2, 0.25, h, 5, 0) });
/** 뾰족하게 깎은 통나무 울타리 (길이 len, x축) */
export function palisade(len, seed = 1) {
  const R = rng(seed), out = [], n = Math.round(len / 0.72); for (let i = 0; i < n; i++) { const h = R.range(3.4, 4.4), x = ((i + 0.5) / n - 0.5) * len; out.push(cyl(0.36, 0.4, h, 6, i % 2 ? C.wood : 0x86544a).translate(x, 0, 0), cone(0.42, 0.75, 6, C.snow).translate(x, h - 0.05, 0)); }
  out.push(box(len, 0.24, 0.2, C.woodLo).translate(0, 2.4, 0.42)); return { std: merge(out), hull: box(len, 4.4, 0.8, 0) };
}
/** 바닥에 새긴 눈꽃 무늬 (두께 거의 없음) */
export function floorFlake(r = 4, color = 0xa9d8f6) {
  const arm = [box(0.42, 0.05, r, color).translate(0, 0, r / 2)]; for (const [k, L] of [[0.45, 0.42], [0.72, 0.3]]) for (const s of [-1, 1]) arm.push(place(box(0.3, 0.05, r * L, color).translate(0, 0, (r * L) / 2), { z: r * k, ry: s * 0.9 }));
  const a = merge(arm); return merge([cyl(r * 0.16, r * 0.16, 0.06, 6, color), ...[0, 1, 2, 3, 4, 5].map((i) => a.clone().rotateY((i * PI) / 3))]);
}
/** 눈 위 발자국 한 개 */
export const pawPrint = () => merge([paint(new THREE.CircleGeometry(0.17, 6).rotateX(-PI / 2), 0xaaa4d6), ...[-1, 0, 1].map((i) => paint(new THREE.CircleGeometry(0.07, 5).rotateX(-PI / 2).translate(i * 0.13, 0, -0.23 + Math.abs(i) * 0.05), 0xaaa4d6))]);
/** 마을 문: 큰 통나무 두 개와 눈 덮인 현판 (통로 폭 w) */
export function villageGate(w = 9) {
  const std = [], x = w / 2;
  for (const s of [-1, 1]) std.push(cyl(0.5, 0.68, 9.8, 8, C.wood, { top: 0xb27a5c }).translate(s * x, 0, 0), cone(0.75, 0.9, 8, C.snow).translate(s * x, 9.7, 0), cyl(0.9, 1.3, 0.5, 8, C.snow).translate(s * x, 0, 0), beam([s * x, 7.3, 0], [s * (x - 1.4), 8.7, 0], 0.16, C.woodLo));
  std.push(place(paint(new THREE.CylinderGeometry(0.42, 0.42, w + 2.4, 8), C.wood), { y: 8.9, rz: PI / 2 }), bevelBox(w + 2, 0.45, 1.1, 0.18, C.snow).translate(0, 9.2, 0), bevelBox(3.6, 1.5, 0.35, 0.1, 0xb98a72).translate(0, 7.9, 0.5), place(icicles(w - 2, 12, 0.8, 4), { y: 8.6 }));
  const flake = []; for (let i = 0; i < 3; i++) flake.push(place(box(0.14, 1.15, 0.2, C.iceHi).translate(0, -0.575, 0), { rz: (i * PI) / 3 }));
  return { std: merge(std), soft: merge([merge(flake).translate(0, 8.65, 0.75), ico(0.12, 0, C.warm).translate(-1.4, 8.65, 0.75), ico(0.12, 0, C.warm).translate(1.4, 8.65, 0.75)]), hull: merge([-1, 1].map((s) => cyl(0.6, 0.8, 9.8, 6, 0).translate(s * x, 0, 0))) };
}

// ───────────────────────── 스키장 ─────────────────────────
/** 스키 점프대: 진입(z=0)에서 -Z로 길이 len, 끝 높이 rise */
export function skiJump(len = 10, rise = 1.2, w = 3.4) {
  const std = [], prof = (k) => rise * k * k, n = 6, deck = [];
  for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, y0 = prof(a), y1 = prof(b), L = len / n, ang = Math.atan2(y1 - y0, L); deck.push(place(box(w, 0.3, Math.hypot(L, y1 - y0) + 0.05, i % 2 ? 0xa6dcf7 : 0xc6ecff, { jitter: 0.02 }).translate(0, -0.3, 0), { y: (y0 + y1) / 2, z: -(a + b) / 2 * len, rx: ang })); }
  for (const s of [-1, 1]) for (let i = 1; i <= n; i++) { const k = i / n; std.push(beam([s * w * 0.46, prof(k) - 0.3, -k * len], [s * w * 0.56, prof(k) - 6, -k * len + 0.5], 0.14, C.wood)); if (i > 1) std.push(beam([s * w * 0.46, prof(k) - 0.4, -k * len], [s * w * 0.55, prof(k - 1 / n) - 3, -(k - 1 / n) * len], 0.08, C.woodLo)); std.push(place(bevelBox(0.26, 0.34, len / n, 0.06, i % 2 ? C.orange : C.snow), { x: s * (w / 2 + 0.05), y: prof(k - 0.5 / n) - 0.1, z: -(k - 0.5 / n) * len, rx: Math.atan2(prof(k) - prof(k - 1 / n), len / n) })); }
  const d = merge(deck); return { std: merge([...std, d]), hull: d };
}
/** 활강 깃발 */
export const slalomFlag = (c) => merge([cyl(0.05, 0.06, 2, 5, C.snow), extrude([[0, 0], [1, -0.28], [0, -0.62]], 0.05, c).translate(0.04, 1.95, 0), cyl(0.2, 0.34, 0.16, 6, C.snow)]);

// ───────────────────────── 얼음 / 빙하 ─────────────────────────
/** 비스듬히 잘린 얼음 기둥 하나 */
export function shard(h, r, seed = 1, lo = C.iceLo, hi = C.iceHi) {
  const R = rng(seed), g = new THREE.CylinderGeometry(r * 0.62, r, h, 6, 2), p = g.attributes.position, a = R() * 6;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > h * 0.49) p.setY(i, p.getY(i) + (p.getX(i) * Math.cos(a) + p.getZ(i) * Math.sin(a)) * 1.15); // 윗면 사선
  return paint(roughen(g, r * 0.06, seed).translate(0, h / 2, 0), lo, { top: hi, topMix: 1, jitter: 0.1, seed });
}
/** 한 점에서 부챗살처럼 뻗는 얼음 무리 */
export function shardCluster(h, n = 6, seed = 1, lo, hi) {
  const R = rng(seed), out = [];
  for (let i = 0; i < n; i++) { const k = i ? R.range(0.35, 0.8) : 1, a = i * 2.4 + R(), t = i ? R.range(0.2, 0.55) : 0.06; out.push(place(shard(h * k, h * k * 0.15 + 0.1, seed + i, lo, hi), { x: Math.cos(a) * h * 0.13 * (i ? 1 : 0), z: Math.sin(a) * h * 0.13 * (i ? 1 : 0), y: -0.15 * h * k, rz: -Math.cos(a) * t, rx: Math.sin(a) * t })); }
  return { std: merge(out) };
}
/** 육각 수정: 어두운 밑동 → 밝은 끝. soft는 빛나는 끝 */
export function gem(h, seed = 1, lo = C.violet, hi = C.violetHi, n = 5) {
  const R = rng(seed), std = [], soft = [];
  for (let i = 0; i < n; i++) {
    const k = i ? R.range(0.35, 0.72) : 1, a = i * 2.2 + R(), H = h * k, r = H * 0.13 + 0.08, P = { x: i ? Math.cos(a) * h * 0.17 : 0, z: i ? Math.sin(a) * h * 0.17 : 0, y: -0.2, rz: i ? -Math.cos(a) * R.range(0.3, 0.6) : R.range(-0.1, 0.1), rx: i ? Math.sin(a) * R.range(0.3, 0.6) : 0 };
    std.push(place(merge([cyl(r, r * 0.8, H * 0.74, 6, lo, { top: hi, jitter: 0.12, seed: seed + i }), place(cone(r, H * 0.26, 6, hi, { top: 0xffffff, topMix: 0.4, jitter: 0.12, seed: i }), { y: H * 0.74 })]), P));
    if (i < 2) soft.push(place(place(cone(r * 0.62, H * 0.17, 6, hi, { top: 0xffffff, jitter: 0.03 }), { y: H * 0.845 }), P)); // 은은히 빛나는 끝
  }
  return { std: merge(std), soft: merge(soft) };
}
/** 벽을 타고 내리다 얼어붙은 폭포 (폭 w, 높이 h, +Z가 앞) */
export function frozenFall(w = 6, h = 12, seed = 1) {
  const R = rng(seed), std = [], n = Math.round(w * 1.7);
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * w, r = R.range(0.35, 0.75), z = Math.cos((x / w) * PI) * 0.9 + R.range(-0.2, 0.2), full = R() < 0.6, H = full ? h : h * R.range(0.35, 0.75);
    if (full) std.push(paint(roughen(new THREE.CylinderGeometry(r, r * R.range(0.7, 1.2), H, 6, 4), 0.14, seed + i).translate(x, H / 2, z), 0x79b8ee, { top: 0xf2fbff, jitter: 0.09, seed: i }), place(cone(r * 1.5, R.range(1, 2.2), 6, C.iceHi), { x, z: z + 0.4 }));
    else std.push(place(cone(r, H, 6, 0xf2fbff, { top: 0x8fc6f2, seed: i }), { x, y: h, z: z + 0.3, rx: PI }));
    std.push(paint(new THREE.IcosahedronGeometry(r * 1.25, 1).scale(1, 0.6, 1.2).translate(x, h, z - 0.3), C.snowLo, { top: C.snow }));
  }
  return { std: merge(std) };
}
/** 빙산: 평평한 윗면 y=0(반지름 r), 물속으로 depth. peak>0이면 뒤쪽에 봉우리 */
export function berg(r = 2.6, depth = 2.6, seed = 1, peak = 0) {
  const R = rng(seed), n = 9, ring = (k, y, j = 0.12) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI + seed, q = r * k * (1 + (LP.noise2(i * 1.7, k * 3, seed) * j)); return [Math.cos(a) * q, y, Math.sin(a) * q]; });
  const L = [ring(1, 0), ring(1.08, -0.35), ring(1.02, -0.9), ring(1.25, -1.5), ring(0.5, -depth)], top = [], side = [];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; top.push(0, 0, 0, ...L[0][j], ...L[0][i], ...L[0][i], ...L[0][j], ...L[1][j], ...L[0][i], ...L[1][j], ...L[1][i]); for (let k = 1; k < 4; k++) side.push(...L[k][i], ...L[k][j], ...L[k + 1][j], ...L[k][i], ...L[k + 1][j], ...L[k + 1][i]); }
  const mk = (v) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); return g; };
  const out = [paint(mk(top), C.snow, { jitter: 0.03, seed }), paint(mk(side), 0x57a8e8, { top: 0xbfe8fb, jitter: 0.08, seed })];
  if (peak) for (let i = 0; i < 3; i++) { const a = seed + 2.2 * i, k = i ? R.range(0.4, 0.6) : 1; out.push(place(paint(roughen(new THREE.ConeGeometry(r * 0.52 * (i ? 0.8 : 1), peak * k, 6, 2), r * 0.06, seed + i).translate(0, (peak * k) / 2 - 0.1, 0), 0x86c2ee, { top: C.snow, jitter: 0.08, seed: i }), { x: Math.cos(a) * r * 0.45, z: Math.sin(a) * r * 0.45 })); }
  return merge(out);
}
/** 빙하 아치: 안쪽 폭 w, 높이 h */
export function iceArch(w = 16, h = 11, seed = 1) {
  const n = 11, out = [], R = rng(seed);
  for (let i = 0; i <= n; i++) { const a = (i / n) * PI, thick = 1.5 + Math.abs(Math.cos(a)) * 1.5; out.push(place(paint(roughen(new THREE.IcosahedronGeometry(1, 0).scale(thick, 1.9, thick * 0.9), 0.22, seed + i), C.iceLo, { top: C.iceHi, jitter: 0.12, seed: i, up: C.snow, upLimit: 0.75 }), { x: Math.cos(a) * (w / 2 + 1), y: Math.sin(a) * h, z: R.range(-0.4, 0.4), rz: a })); }
  for (let i = 0; i < 8; i++) out.push(place(cone(0.3, R.range(1, 2.2), 5, C.iceHi), { x: R.range(-w * 0.3, w * 0.3), y: h * 0.93, z: R.range(-0.5, 0.5), rx: PI }));
  return { std: merge(out) };
}

// ───────────────────────── 고래 ─────────────────────────
const WHALE_AXIS = [[-57, 36], [-49, 23], [-33, 13.5], [-14, 15.5], [3, 24], [18, 32.5], [28, 37.5], [33, 39.5]];
const WHALE_R = [0.9, 2.2, 5.2, 7.8, 8.8, 8.5, 6.6, 2.4];
const axis = new THREE.CatmullRomCurve3(WHALE_AXIS.map(([x, y]) => new THREE.Vector3(x, y, 0)));
const radius = (u) => { const f = u * (WHALE_R.length - 1), i = Math.min(WHALE_R.length - 2, Math.floor(f)), t = f - i, s = t * t * (3 - 2 * t); return WHALE_R[i] + (WHALE_R[i + 1] - WHALE_R[i]) * s; };
/** 고래 몸 표면의 점. u: 꼬리0→코1, a: 등0 / +Z 옆구리 π/2 / 배π */
export function whalePoint(u, a, lift = 0) {
  const p = axis.getPoint(u), t = axis.getTangent(u), r = radius(u) + lift; const nx = -t.y, ny = t.x; // 단면의 위 방향
  return new THREE.Vector3(p.x + nx * Math.cos(a) * r, p.y + ny * Math.cos(a) * r, Math.sin(a) * r * 1.02);
}
/** 뛰어오르다 얼어붙은 고래. 원점 = 협곡 바닥 기준 좌표(y는 절대 높이로 설계), 머리는 +X */
export function whale() {
  const nu = 24, na = 26, back = new THREE.Color(0x5a7ad8), top = new THREE.Color(0x86a8ee), frost = new THREE.Color(0xd8dcf8), belly = new THREE.Color(0xfaf2ff), groove = new THREE.Color(0xa79be4), c = new THREE.Color();
  const pos = [], col = [], nor = [], A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3(), R = rng(3);
  const tri = (p, q, r, a, u, j) => {
    N.crossVectors(A.subVectors(q, p), B.subVectors(r, p)).normalize(); const k = -Math.cos(a);
    if (k > 0.25 && u > 0.34) c.copy(j % 2 ? groove : belly); else if (k > 0.25) c.copy(belly); else c.copy(back).lerp(top, LP.clamp(Math.cos(a)) * 0.8);
    c.lerp(frost, LP.smooth(0.45, 1, Math.cos(a) + LP.noise2(u * 7, a * 1.5, 4) * 0.35) * 0.8); // 등에 쌓인 눈
    c.multiplyScalar(1 + (R() - 0.5) * 0.08); for (const v of [p, q, r]) { pos.push(v.x, v.y, v.z); nor.push(N.x, N.y, N.z); col.push(c.r, c.g, c.b); }
  };
  for (let i = 0; i < nu; i++) for (let j = 0; j < na; j++) { const u0 = i / nu, u1 = (i + 1) / nu, a0 = (j / na) * 2 * PI, a1 = ((j + 1) / na) * 2 * PI, p = whalePoint(u0, a0), q = whalePoint(u1, a0), r = whalePoint(u1, a1), s = whalePoint(u0, a1), am = (a0 + a1) / 2, um = (u0 + u1) / 2; tri(p, s, r, am, um, j); tri(p, r, q, am, um, j); }
  const nose = axis.getPoint(1).add(axis.getTangent(1).multiplyScalar(1.1)); for (let j = 0; j < na; j++) { const a0 = (j / na) * 2 * PI, a1 = ((j + 1) / na) * 2 * PI; tri(whalePoint(1, a0), whalePoint(1, a1), nose, (a0 + a1) / 2, 1, j); }
  const body = new THREE.BufferGeometry(); body.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); body.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); body.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const parts = [body.clone()];
  // 꼬리지느러미 / 가슴지느러미
  const fluke = extrude([[0, -1], [2.2, 0.6], [6.4, 3.4], [7.2, 5.4], [4, 5], [1.2, 3.4], [0, 4.2], [-1.2, 3.4], [-4, 5], [-7.2, 5.4], [-6.4, 3.4], [-2.2, 0.6]], 0.7, 0x4a63b8, { bevel: 0.25, top: 0x86a4e6, jitter: 0.07 });
  parts.push(place(place(fluke, { rx: -0.45 }), { x: -57, y: 36, ry: PI / 2 + 0.35 }));
  const fin = () => extrude([[0, 0], [2.6, 0.3], [3, -3], [1.8, -7.5], [0.2, -10], [-0.9, -8], [-0.9, -3.4]], 0.7, 0x4a63b8, { bevel: 0.22, top: 0x7f9fe4, jitter: 0.07 });
  for (const s of [1, -1]) { const p = whalePoint(0.66, s * 1.95); parts.push(place(fin(), { x: p.x, y: p.y + 1.2, z: p.z, rx: -s * 1.3, rz: -0.5 })); }
  for (let i = 0; i < 46; i++) { const u = R.range(0.3, 0.97), a = R.range(0.75, 1.45) * (i % 2 ? 1 : -1), p = whalePoint(u, a, -0.12), k = R.range(0.22, 0.6); parts.push(paint(new THREE.IcosahedronGeometry(k, 0), 0xcfe2ff).translate(p.x, p.y, p.z)); } // 별자리 같은 주근깨
  // 입꼬리(웃는 선)와 볼터치
  for (const s of [1, -1]) {
    for (let i = 0; i < 9; i++) { const t = i / 8, p = whalePoint(0.985 - t * 0.16, s * (1.98 - Math.sin(t * 1.9) * 0.16 - (t > 0.8 ? 0.13 : 0)), 0.06), q = whalePoint(0.985 - (t + 0.125) * 0.16, s * (1.98 - Math.sin((t + 0.125) * 1.9) * 0.16 - (t > 0.68 ? 0.13 : 0)), 0.06); parts.push(beam(p.toArray(), q.toArray(), 0.17, 0x39407f, 5)); }
    const b = whalePoint(0.8, s * 1.66, -0.12); parts.push(place(paint(new THREE.IcosahedronGeometry(1.15, 1).scale(1, 0.8, 0.3), 0xf3a5c8), { x: b.x, y: b.y, z: b.z, ry: s > 0 ? 0 : PI, rz: 0.4 }));
  }
  return { std: merge(parts), body };
}
/** 고래 눈 (중심 기준, +Z를 본다). ball: 눈알, lid: 앞을 덮는 반구 눈꺼풀(뒤로 돌리면 눈이 뜨인다), lash: 잠든 눈 곡선 */
export function whaleEye() {
  return {
    ball: merge([ico(1.15, 2, 0x2b2c5e), ico(0.36, 1, 0xffffff).translate(0.3, 0.42, 0.95), ico(0.18, 1, 0xffffff).translate(-0.3, -0.3, 1.05)]),
    lid: paint(new THREE.SphereGeometry(1.42, 14, 6, 0, 2 * PI, 0, PI * 0.56).rotateX(PI / 2), 0x7f9fec, { top: 0xa3bff6, jitter: 0.03 }),
    lash: merge(Array.from({ length: 7 }, (_, i) => { const a = PI + 0.35 + (i / 6) * (PI - 0.7), b = a + (PI - 0.7) / 6; return i < 6 ? beam([Math.cos(a) * 1.1, Math.sin(a) * 0.6 + 0.2, 1.44 - Math.abs(Math.cos(a)) * 0.55], [Math.cos(b) * 1.1, Math.sin(b) * 0.6 + 0.2, 1.44 - Math.abs(Math.cos(b)) * 0.55], 0.13, 0x2b2c5e) : null; })),
  };
}

// ───────────────────────── 동물 / 탈것 ─────────────────────────
/** 펭귄. o:{scarf, baby, chief} 키 약 1.5 */
export function penguin(o = {}) {
  const { scarf = C.orange, coat = 0x3f4a8c, seed = 1 } = o, std = [];
  std.push(paint(new THREE.IcosahedronGeometry(0.55, 2).scale(1, 1.25, 0.92).translate(0, 0.72, 0), coat, { top: 0x5868b4, seed }), paint(new THREE.IcosahedronGeometry(0.47, 2).scale(0.95, 1.2, 0.8).translate(0, 0.66, 0.17), 0xf3eefc, { jitter: 0.02 }));
  std.push(paint(new THREE.IcosahedronGeometry(0.4, 2).translate(0, 1.42, 0.02), coat, { top: 0x5868b4 }));
  for (const s of [-1, 1]) {
    std.push(paint(new THREE.IcosahedronGeometry(0.2, 1).scale(0.95, 1.1, 0.6).translate(s * 0.15, 1.42, 0.27), 0xf3eefc, { jitter: 0.01 }), ico(0.062, 1, 0x221f3c).translate(s * 0.15, 1.47, 0.4), ico(0.07, 0, 0xffa8b6).translate(s * 0.27, 1.32, 0.31));
    std.push(place(paint(new THREE.IcosahedronGeometry(0.3, 1).scale(0.3, 1.3, 0.75).translate(0, -0.3, 0), coat), { x: s * 0.5, y: 1.05, rz: s * 0.5 }), place(bevelBox(0.3, 0.1, 0.42, 0.03, 0xffa03e), { x: s * 0.2, z: 0.2 }));
  }
  std.push(place(cone(0.13, 0.3, 5, 0xffa03e), { y: 1.36, z: 0.34, rx: PI / 2 }));
  if (scarf != null) std.push(place(paint(new THREE.TorusGeometry(0.36, 0.1, 5, 9), scarf), { y: 1.1, rx: PI / 2 }), place(bevelBox(0.18, 0.5, 0.1, 0.03, scarf), { x: 0.2, y: 0.62, z: 0.52, rz: 0.2 }));
  if (o.chief) std.push(cyl(0.34, 0.36, 0.16, 8, 0xf6f0ff).translate(0, 1.72, 0), cyl(0.42, 0.34, 0.2, 8, C.navy).translate(0, 1.87, 0), place(ico(0.1, 0, 0xffd76a), { y: 1.86, z: 0.38 }));
  return merge(std);
}
/** 배를 깔고 누운 아기 물범 */
export function seal() {
  const parts = [paint(new THREE.IcosahedronGeometry(0.8, 2).scale(0.85, 0.62, 1.55).translate(0, 0.45, -0.2), 0xb9b6de, { top: 0xe9e6fb }), paint(new THREE.IcosahedronGeometry(0.55, 2).translate(0, 0.86, 0.9), 0xc9c6ea, { top: 0xeeebfd })];
  for (const s of [-1, 1]) parts.push(ico(0.09, 1, 0x221f3c).translate(s * 0.22, 0.98, 1.37), ico(0.13, 1, 0xf6f2ff).translate(s * 0.1, 0.76, 1.42), ico(0.1, 0, 0xffa8b6).translate(s * 0.36, 0.82, 1.26), place(ico(0.4, 0, 0xaeaad6), { x: s * 0.75, y: 0.2, z: 0.3, sx: 1.2, sy: 0.2, sz: 0.6, rz: -s * 0.3 }), place(ico(0.35, 0, 0xaeaad6), { x: s * 0.25, y: 0.35, z: -1.55, sx: 0.5, sy: 0.2, sz: 1.1, ry: -s * 0.5 }));
  parts.push(ico(0.06, 0, 0x221f3c).translate(0, 0.86, 1.52)); return merge(parts);
}
/** 줄무늬 열기구 */
export function balloon(a = C.orange, b = 0xffe2c4) {
  const std = [], R = 4, n = 12;
  for (let i = 0; i < n; i++) std.push(paint(new THREE.SphereGeometry(R, 1, 8, (i / n) * 2 * PI, (2 * PI) / n, 0, PI * 0.82).scale(1, 1.12, 1).translate(0, 8, 0), i % 2 ? a : b, { jitter: 0.03 }));
  for (let i = 0; i < 4; i++) { const q = i * PI / 2 + PI / 4; std.push(beam([Math.cos(q) * 2, 4.4, Math.sin(q) * 2], [Math.cos(q) * 0.8, 1.3, Math.sin(q) * 0.8], 0.05, C.woodLo, 4)); }
  std.push(bevelBox(1.7, 1.3, 1.7, 0.15, 0xb27a5c), bevelBox(1.9, 0.25, 1.9, 0.08, C.woodLo).translate(0, 1.15, 0)); return { std: merge(std), soft: cone(0.35, 1, 6, C.warm).translate(0, 1.7, 0) };
}
/** 얼음 바다에 갇힌 꼬마 돛배 */
export function ship() {
  const sec = [[-5.4, 1.5, 3.2], [-3, 2, 2.6], [0, 2.2, 2.4], [3, 1.7, 2.7], [5.8, 0.15, 3.9]], v = []; // [x, 반폭, 갑판 높이]
  for (let i = 0; i < 4; i++) for (const s of [1, -1]) { const [x0, w0, h0] = sec[i], [x1, w1, h1] = sec[i + 1], A = [x0, h0, s * w0], B = [x1, h1, s * w1], D = [x0 * 0.9, 0, s * w0 * 0.45], E = [x1 * 0.86, 0, s * w1 * 0.4], q = s > 0 ? [A, D, E, A, E, B] : [A, E, D, A, B, E]; v.push(...q.flat(), ...(s > 0 ? [[x0, h0 - 0.4, 0], A, B, [x0, h0 - 0.4, 0], B, [x1, h1 - 0.4, 0]] : [[x0, h0 - 0.4, 0], B, A, [x0, h0 - 0.4, 0], [x1, h1 - 0.4, 0], B]).flat()); }
  v.push(-5.4, 3.2, 1.5, -5.4, 3.2, -1.5, -4.86, 0, -0.7, -5.4, 3.2, 1.5, -4.86, 0, -0.7, -4.86, 0, 0.7);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); const std = [paint(g, 0x7a4a4c, { top: 0xb27a5c, jitter: 0.1 })];
  for (let i = 0; i < 4; i++) for (const s of [1, -1]) std.push(beam([sec[i][0], sec[i][2], s * sec[i][1]], [sec[i + 1][0], sec[i + 1][2], s * sec[i + 1][1]], 0.16, C.snow));
  std.push(cyl(0.16, 0.24, 9.5, 6, C.woodLo).translate(0.4, 2, 0), beam([0.4, 9.6, -2.6], [0.4, 9.6, 2.6], 0.1, C.woodLo), bevelBox(2.8, 1.7, 2.6, 0.12, 0xa86f58).translate(-3.6, 2.6, 0), bevelBox(3.2, 0.4, 3, 0.15, C.snow).translate(-3.6, 4.25, 0));
  std.push(place(extrude([[-2.5, 0], [-2.7, -2.4], [-2, -4.6], [-0.6, -3.7], [0.5, -5.1], [1.6, -4], [2.5, -4.8], [2.6, -2], [2.5, 0]], 0.12, 0xf3e4ee), { x: 0.55, y: 9.5, ry: PI / 2, rz: 0 }), place(icicles(4.8, 10, 0.9, 3), { x: 0.4, y: 9.5, ry: PI / 2 }), extrude([[0, 0], [1.6, -0.4], [0, -0.9]], 0.06, C.orange).translate(0.4, 11.4, 0));
  const soft = [box(0.08, 0.7, 0.7, C.warm).translate(-2.18, 3.1, 0.6), box(0.7, 0.7, 0.08, C.warm).translate(-3.6, 3.1, 1.3), cyl(0.2, 0.16, 0.45, 6, C.warmHi).translate(5, 4.4, 0)];
  return { std: merge(std), soft: merge(soft) };
}

// ───────────────────────── 얼음 궁전 ─────────────────────────
/** 육각 탑: 창문 띠, 총안, 뾰족 지붕 */
function tower(h, r, std, soft, x, z, seed, roof = 0x6a55d0) {
  const add = (g, y = 0) => std.push(g.translate(x, y, z));
  add(cyl(r, r * 1.25, h * 0.22, 8, 0x8f9ff0, { top: 0xc4d2ff, jitter: 0.08, seed })); add(cyl(r * 0.92, r, h * 0.78, 8, 0xc4d2ff, { top: 0xf4f6ff, jitter: 0.06, seed }), h * 0.22);
  add(cyl(r * 1.22, r * 0.95, h * 0.06, 8, 0xe9ecff), h * 0.97); for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; std.push(place(cone(r * 0.2, r * 0.9, 4, 0xe9ecff), { x: x + Math.cos(a) * r * 1.12, y: h * 1.02, z: z + Math.sin(a) * r * 1.12 })); }
  add(cone(r * 1.08, r * 3.6, 8, roof, { top: 0xb9a4ff, topMix: 0.7, jitter: 0.07, seed }), h * 1.03); soft.push(ico(r * 0.2, 0, C.warmHi).translate(x, h * 1.03 + r * 3.7, z));
  for (let k = 0; k < Math.floor(h / 6); k++) for (const a of [PI / 2, PI / 2 + 0.785 * 2, PI / 2 - 0.785 * 2]) { const y = h * 0.3 + k * 5.2, rr = r * 0.95; soft.push(place(extrude([[-0.42, 0], [0.42, 0], [0.42, 1.3], [0, 2.1], [-0.42, 1.3]], 0.14, C.warm, { top: C.warmHi, jitter: 0 }), { x: x + Math.cos(a) * rr, y, z: z + Math.sin(a) * rr, ry: PI / 2 - a })); }
}
/** 얼음 궁전 (정면 +Z, 폭 약 52, 높이 약 58) */
export function palace() {
  const std = [], soft = [];
  std.push(bevelBox(46, 2, 20, 0.6, 0x9aa6ea, { up: C.snow }), bevelBox(26, 13, 13, 0.8, 0xaab8f8, { top: 0xe6ecff, jitter: 0.06 }).translate(0, 1.5, -1));
  tower(34, 4.6, std, soft, 0, -4, 1); tower(24, 3, std, soft, -10, 0, 2, 0x4f74d8); tower(26, 3, std, soft, 10, -1, 3, 0x4f74d8); tower(17, 2.3, std, soft, -18, 3, 4); tower(15, 2.3, std, soft, 18, 3.4, 5); tower(20, 1.8, std, soft, -5.4, -8, 6, 0x4f74d8); tower(22, 1.9, std, soft, 6, -9, 7);
  std.push(extrude([[-7, 0], [7, 0], [7, 8], [0, 15], [-7, 8]], 3, 0xb4c3fb, { bevel: 0.35, top: 0xe6ecff, jitter: 0.05 }).translate(0, 1.6, 6)); // 정면 박공
  std.push(extrude([[-3.6, 0], [3.6, 0], [3.6, 5], [0, 8.8], [-3.6, 5]], 0.6, 0x6a78d6, { bevel: 0.2 }).translate(0, 1.6, 7.7)); soft.push(extrude([[-2.7, 0], [2.7, 0], [2.7, 4.7], [0, 7.4], [-2.7, 4.7]], 0.3, C.warm, { top: 0xfff0c4, jitter: 0 }).translate(0, 1.6, 8.1));
  std.push(box(0.22, 6.6, 0.3, 0x5b66c0).translate(0, 1.6, 8.35), box(5.4, 0.22, 0.3, 0x5b66c0).translate(0, 5.3, 8.35));
  for (let i = 0; i < 3; i++) soft.push(place(box(0.4, 3.2, 0.3, C.iceHi).translate(0, -1.6, 0), { y: 13, z: 7.9, rz: (i * PI) / 3 })); // 눈꽃 장식
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) std.push(place(shard(6 + i * 2.2, 1.1 + i * 0.12, i + 3, 0x7f8fe0, 0xe6f2ff), { x: s * (20 + i * 2.4), z: 4 - i * 2.2, rz: -s * (0.12 + i * 0.09) }));
  for (let i = 0; i < 5; i++) std.push(bevelBox(12 - i * 1.1, 0.42, 6 - i * 1.1, 0.08, i % 2 ? 0xcdd6ff : 0xe4e6ff).translate(0, i * 0.4, 9.6));
  return { std: merge(std), soft: merge(soft) };
}
/** 궁전 바깥 성벽 한쪽 (길이 len, x축). 가운데 문은 비워 둔다 */
export function palaceWall(len, h = 7, seed = 1) {
  const std = [bevelBox(len, h, 1.8, 0.2, 0x8f9fe8, { top: 0xc9d5ff, jitter: 0.07, seed }), bevelBox(len + 0.4, 0.6, 2.3, 0.15, C.snow).translate(0, h, 0)], n = Math.round(len / 2.2);
  for (let i = 0; i < n; i++) std.push(place(cone(0.5, 1.7, 5, 0xd9e6ff), { x: ((i + 0.5) / n - 0.5) * len, y: h + 0.5 }));
  return merge(std);
}
/** 속에 불꽃을 품은 얼음 등 */
export const iceLamp = (h = 2.6) => ({ std: merge([cyl(0.55, 0.75, 0.4, 6, C.snow), cyl(0.2, 0.34, h * 0.5, 6, 0x8f9fe8).translate(0, 0.3, 0), ...[0, 1, 2, 3, 4].map((i) => place(shard(h * 0.45, 0.16, i, 0x9fc4f6, C.iceHi), { x: Math.cos(i * 1.257) * 0.36, z: Math.sin(i * 1.257) * 0.36, y: h * 0.46, rz: -Math.cos(i * 1.257) * 0.2, rx: Math.sin(i * 1.257) * 0.2 }))]), soft: cone(0.36, 1.15, 6, C.warm, { top: C.warmHi, jitter: 0 }).translate(0, h * 0.54, 0), hull: cyl(0.4, 0.6, h, 6, 0) });
/** 얼어붙은 3단 분수 */
export function frozenFountain() {
  const std = [cyl(4.2, 4.6, 0.8, 12, 0xa9b9f4, { up: 0xb8e6fb })];
  for (const [y, r, h] of [[0.7, 0.8, 2.6], [3.2, 0.5, 2]]) std.push(cyl(r * 0.8, r, h, 8, 0xc4d0ff).translate(0, y, 0), cyl(r * 3.1, r * 1.1, 0.6, 10, 0xd9e2ff).translate(0, y + h - 0.2, 0));
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 2 * PI; std.push(place(cone(0.3, 2.4, 5, C.iceHi), { x: Math.cos(a) * 2.35, z: Math.sin(a) * 2.35, y: 3.4, rx: PI })); if (i % 2) std.push(place(cone(0.2, 1.5, 5, C.iceHi), { x: Math.cos(a) * 1.45, z: Math.sin(a) * 1.45, y: 5.2, rx: PI })); }
  std.push(shard(2.4, 0.5, 4, 0x8cc9f2, 0xffffff).translate(0, 5.3, 0)); return { std: merge(std), hull: cyl(4.2, 4.6, 0.8, 10, 0) };
}
/** 원경의 뾰족한 설산 */
export function peak(r, h, seed, lo = 0x6f6cb4, hi = 0xcfcbf4) {
  const g = new THREE.ConeGeometry(r, h, 9, 5, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / h + 0.5, a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + LP.noise2(Math.cos(a) * 2 + seed, Math.sin(a) * 2 + y * 3, seed) * 0.42 * (1 - y); p.setXYZ(i, p.getX(i) * k, p.getY(i) + LP.noise2(a * 1.4, y * 5, seed + 3) * h * 0.05 * (y > 0.95 ? 0 : 1), p.getZ(i) * k); }
  g.translate(0, h / 2, 0); return paint(g, lo, { top: hi, topMix: 1, jitter: 0.07, seed });
}
