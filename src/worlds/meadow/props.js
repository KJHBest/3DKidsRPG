// 초록 초원마을 전용 소품. 모두 LP 규격(비인덱스 + 면색) 지오메트리를 돌려주며 바닥 y=0, 정면 +Z
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
const { paint, place, merge, box, cyl, cone, ico, bevelBox, extrude, roughen, rng } = LP;
const TAU = Math.PI * 2;

export const PAL = {
  petal: 0xebe5d8, // 흰 꽃잎(순백은 햇빛에서 번져서 살짝 낮춘다)
  coral: 0xff7f73, coralDeep: 0xe85f62, pink: 0xffb0bd, cream: 0xfff1d6, plaster: 0xfbe6c4, straw: 0xe9bf62, strawTop: 0xf9e09a, wood: 0xa9744c, woodDark: 0x7d5238, woodLight: 0xd3a06a,
  stone: 0xd9d0c8, stoneDark: 0xb3a8b0, sky: 0x86cdea, window: 0xffe9a8, leaf: 0x67bf55, leafTop: 0xcaf080,
};
const lathe = (pts, seg, color, o) => paint(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg), color, o);
const tube = (pts, r, seg, sides, color, o) => paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, sides), color, o);
/** 끝으로 갈수록 가늘어지는 관 (뿌리, 가지) */
function taper(pts, r0, r1, seg, sides, color, o) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(c, seg, 1, sides), p = g.attributes.position, v = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) { c.getPointAt(i / seg, q); const r = LP.lerp(r0, r1, i / seg); for (let j = 0; j <= sides; j++) { const k = i * (sides + 1) + j; v.fromBufferAttribute(p, k).sub(q).multiplyScalar(r).add(q); p.setXYZ(k, v.x, v.y, v.z); } }
  return paint(g, color, o);
}
const puff = (r, x, y, z, color, top, seed, o = {}) => paint(roughen(new THREE.IcosahedronGeometry(r, o.detail ?? 1), r * 0.1, seed).scale(1, o.flat ?? 0.82, 1).translate(x, y, z), color, { top, topMix: 0.9, jitter: 0.06, seed });

// ───────────────── 창/문 같은 건물 부품 ─────────────────
function roundWindow(r = 0.45, frame = PAL.wood) { return merge([cyl(r, r, 0.12, 8, PAL.window).rotateX(Math.PI / 2), paint(new THREE.TorusGeometry(r, 0.09, 4, 8).translate(0, 0, 0.1), frame), place(box(r * 2, 0.07, 0.07, frame), { z: 0.13, y: -0.035 }), place(box(0.07, r * 2, 0.07, frame), { z: 0.13, y: -r })]); }
function archDoor(w = 1.1, h = 1.8, color = PAL.wood, frame = PAL.cream) {
  const arch = (W, H) => { const p = [[-W / 2, 0], [W / 2, 0]]; for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI; p.push([Math.cos(a) * W / 2, H - W / 2 + Math.sin(a) * W / 2]); } return p; };
  return merge([extrude(arch(w + 0.36, h + 0.2), 0.16, frame), place(extrude(arch(w, h), 0.2, color, { jitter: 0.1 }), { z: 0.04 }), ico(0.08, 0, 0xffd34d).translate(w * 0.3, h * 0.45, 0.2), place(bevelBox(w + 0.9, 0.16, 0.8, 0.05, PAL.stone), { z: 0.4 })]);
}
function windowBox(w = 1, flowers = [PAL.coral, 0xffe07a, PAL.pink]) {
  const p = [box(w, w * 0.95, 0.1, PAL.window), place(box(w + 0.22, 0.12, 0.16, PAL.cream), { y: w * 0.92 }), place(box(0.08, w, 0.14, PAL.cream), {}), place(box(w, 0.08, 0.14, PAL.cream), { y: w * 0.45 }), place(box(w + 0.3, 0.26, 0.36, PAL.wood), { y: -0.26, z: 0.14 })];
  for (const s of [-1, 1]) p.push(place(box(0.34, w * 1.02, 0.09, PAL.sky, { jitter: 0.08 }), { x: s * (w / 2 + 0.22), z: 0.07, ry: -s * 0.35 }));
  for (let i = 0; i < 5; i++) p.push(ico(0.15, 0, i % 2 ? PAL.leaf : flowers[i % 3]).translate((i / 4 - 0.5) * w, 0.08 + (i % 2) * 0.03, 0.2));
  return merge(p);
}

// ───────────────── 집들 ─────────────────
/** 버섯 지붕 집. r=지붕 반지름 */
export function mushroomHouse(o = {}) {
  const { r = 3.2, h = 2.9, cap = PAL.coral, capTop = 0xffa38f, seed = 1, chimney = true } = o, R = rng(seed), w = r * 0.62;
  const parts = [lathe([[w * 1.12, 0], [w * 1.08, 0.3], [w * 0.94, h * 0.5], [w * 0.98, h * 0.82], [w * 1.1, h]], 12, PAL.plaster, { top: 0xfff8e6 }), lathe([[w * 1.24, 0], [w * 1.2, 0.34], [w * 1, 0.42]], 12, PAL.stone, { jitter: 0.12 })];
  parts.push(lathe([[w * 1.02, h - 0.1], [r * 0.93, h + 0.1], [r, h + 0.36], [r * 0.97, h + r * 0.26], [r * 0.82, h + r * 0.5], [r * 0.55, h + r * 0.7], [r * 0.24, h + r * 0.8], [0.01, h + r * 0.83]], 14, cap, { top: capTop, jitter: 0.06, seed }));
  parts.push(lathe([[w, h - 0.12], [r * 0.95, h + 0.06]], 14, 0xffe2c4));
  const prof = (t) => [r * LP.lerp(0.92, 0.3, t), h + r * LP.lerp(0.38, 0.79, Math.sin(t * 1.57))];
  for (let i = 0; i < 11; i++) { const a = i * 2.4 + R(), t = (i / 11) * 0.95, [pr, py] = prof(t), q = r * R.range(0.1, 0.17); parts.push(place(ico(q, 1, 0xfff6e2), { x: Math.cos(a) * pr, y: py, z: Math.sin(a) * pr, sy: 0.55, sx: 0.9, sz: 0.9 })); }
  parts.push(place(archDoor(1.15, 1.85, 0xb87a4e), { z: w * 1.02 }));
  for (const a of [0.95, -0.95, 2.6]) parts.push(place(roundWindow(0.42), { x: Math.sin(a) * w * 0.96, y: h * 0.56, z: Math.cos(a) * w * 0.96, ry: a }));
  if (chimney) parts.push(place(merge([cyl(0.28, 0.34, 1.5, 7, PAL.stone, { jitter: 0.12 }), place(cyl(0.42, 0.36, 0.2, 7, PAL.coralDeep), { y: 1.45 })]), { x: r * 0.42, y: h + r * 0.52, z: -r * 0.3, rz: -0.12 }));
  return merge(parts);
}
/** 초가집: 층층이 얹은 두툼한 이엉 지붕 */
export function cottage(o = {}) {
  const { w = 5, d = 4.2, h = 2.4, seed = 1, wall = PAL.plaster } = o, rh = w * 0.46, parts = [place(box(w * 1.04, 0.5, d * 1.04, PAL.stone, { jitter: 0.1 }), {}), box(w, h, d, wall, { top: 0xfff7e2 })];
  for (const x of [-1, 1]) for (const z of [-1, 1]) parts.push(place(box(0.26, h, 0.26, PAL.wood), { x: x * w / 2, z: z * d / 2 }));
  parts.push(place(box(w + 0.1, 0.2, d + 0.12, PAL.wood), { y: h * 0.96 }), place(extrude([[-w / 2, 0], [w / 2, 0], [0, rh]], d - 0.05, wall), { y: h }));
  // 이엉: 계단진 옆모습을 길게 뽑는다
  const N = 4, over = 0.75, prof = [], half = (i) => { const t = i / N; return [(w / 2 + over) * (1 - t), h - 0.42 + (rh + 0.62) * t]; };
  for (let i = 0; i < N; i++) { const [x0, y0] = half(i), [x1, y1] = half(i + 1); prof.push([x0, y0], [x0 - 0.04, y0 + 0.34], [x1 + 0.13, y1 + 0.14]); }
  const top = h + rh + 0.55, right = prof, left = prof.map(([x, y]) => [-x, y]).reverse(), inner = [[-(w / 2 + over) + 0.3, h - 0.44], [0, h + rh - 0.02], [(w / 2 + over) - 0.3, h - 0.44]];
  parts.push(paint(roughen(new THREE.ExtrudeGeometry(new THREE.Shape([...right, [0, top], ...left, ...inner].map(([x, y]) => new THREE.Vector2(x, y))), { depth: d + 1.3, bevelEnabled: false, steps: 3 }).translate(0, 0, -(d + 1.3) / 2), 0.05, seed), PAL.straw, { top: PAL.strawTop, jitter: 0.1, seed }));
  parts.push(place(cyl(0.26, 0.26, d + 1.7, 6, 0xd9a54c, { jitter: 0.1 }).translate(0, -(d + 1.7) / 2, 0).rotateX(Math.PI / 2), { y: top - 0.05 }));
  for (const z of [-0.36, 0, 0.36]) parts.push(place(paint(new THREE.TorusGeometry(0.29, 0.07, 4, 7), PAL.coralDeep), { y: top - 0.05, z: z * d }));
  parts.push(place(archDoor(1.1, 1.75, o.door ?? 0x6fb6cf), { x: -w * 0.16, z: d / 2 + 0.02 }), place(windowBox(0.85), { x: w * 0.27, y: 0.95, z: d / 2 + 0.04 }), place(windowBox(0.9), { x: w / 2 + 0.04, y: 0.95, ry: Math.PI / 2 }), place(windowBox(0.9), { x: -w / 2 - 0.04, y: 0.95, ry: -Math.PI / 2 }), place(roundWindow(0.32), { y: h + rh * 0.36, z: d / 2 + 0.02 }));
  parts.push(place(merge([box(0.7, 2.2, 0.7, PAL.stone, { jitter: 0.14 }), place(box(0.9, 0.2, 0.9, PAL.stoneDark), { y: 2.15 })]), { x: w * 0.27, y: h + rh * 0.35, z: -d * 0.22 }));
  return merge(parts);
}
/** 풍차 몸통 (날개는 millBlades로 따로 돌린다. 축 높이 = 8.1, z=2) */
export function windmill() {
  const parts = [cyl(2.75, 3, 0.7, 10, PAL.stone, { jitter: 0.12 }), place(cyl(1.75, 2.6, 7.2, 10, PAL.plaster, { top: 0xfffaee, jitter: 0.04 }), { y: 0.6 }), place(cyl(2.25, 2.05, 0.35, 10, PAL.wood), { y: 7.6 }), place(cyl(2.12, 2.12, 0.2, 10, PAL.coral), { y: 3.6 })];
  parts.push(place(cone(2.5, 2.9, 10, PAL.coral, { top: 0xffa58f, jitter: 0.07 }), { y: 7.9 }), ico(0.28, 0, 0xffd34d).translate(0, 10.95, 0), place(cyl(0.3, 0.3, 2, 7, PAL.woodDark).translate(0, 0, 0).rotateX(Math.PI / 2), { y: 8.1, z: 0.1 }));
  parts.push(place(archDoor(1.3, 2.1, PAL.wood), { y: 0.55, z: 2.42, rx: -0.1 }), place(roundWindow(0.5), { y: 5.6, z: 1.92, rx: -0.12 }), place(roundWindow(0.42), { x: 2.2, y: 3.0, ry: Math.PI / 2 }));
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; parts.push(place(box(0.1, 0.8, 0.1, PAL.cream), { x: Math.cos(a) * 2.2, y: 7.9, z: Math.sin(a) * 2.2 })); }
  return merge(parts);
}
export function millBlades(len = 5.4) {
  const parts = [cyl(0.42, 0.42, 0.5, 8, PAL.woodDark).translate(0, -0.25, 0).rotateX(Math.PI / 2), ico(0.3, 0, PAL.coral).translate(0, 0, 0.35)];
  for (let i = 0; i < 4; i++) {
    const b = [place(box(0.17, len, 0.14, PAL.wood), {})]; for (let k = 0; k < 7; k++) b.push(place(box(1.15, 0.08, 0.08, PAL.woodLight), { x: 0.5, y: 1.1 + k * (len - 1.2) / 6 }));
    b.push(place(box(0.08, len - 1.1, 0.08, PAL.woodLight), { x: 1.05, y: 1.05 }), place(box(0.95, (len - 1.2) * 0.98, 0.04, i % 2 ? PAL.cream : PAL.pink, { jitter: 0.08 }), { x: 0.56, y: 1.12, z: -0.03 }));
    parts.push(place(merge(b), { rz: i * Math.PI / 2 }));
  }
  return merge(parts);
}

// ───────────────── 마을 소품 ─────────────────
export function well() {
  const parts = [], n = 10; for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const a = (i + k * 0.5) / n * TAU; parts.push(place(bevelBox(0.8, 0.52, 0.42, 0.07, i % 3 ? PAL.stone : PAL.stoneDark, { jitter: 0.1, seed: i + k * 9 }), { x: Math.cos(a) * 1.2, y: k * 0.5, z: Math.sin(a) * 1.2, ry: -a + Math.PI / 2 })); }
  parts.push(place(cyl(1.05, 1.05, 0.1, 10, 0x58bfe0), { y: 0.5 }), place(paint(new THREE.TorusGeometry(1.24, 0.13, 4, 10).rotateX(Math.PI / 2), PAL.cream), { y: 1.05 }));
  for (const s of [-1, 1]) parts.push(place(box(0.2, 2.9, 0.2, PAL.wood), { x: s * 1.25 }));
  parts.push(place(cyl(0.12, 0.12, 2.9, 6, PAL.woodDark).translate(0, -1.45, 0).rotateZ(Math.PI / 2), { y: 2.35 }));
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) parts.push(place(box(3.4 - i * 0.12, 0.13, 0.85, i % 2 ? PAL.coral : PAL.coralDeep, { jitter: 0.08 }), { y: 2.78 + i * 0.36, z: s * (1.12 - i * 0.46), rx: s * 0.66 }));
  parts.push(place(box(3.5, 0.2, 0.3, PAL.cream), { y: 3.82 })); return merge(parts);
}
export const bucket = () => merge([place(cyl(0.02, 0.02, 1, 4, PAL.cream), { y: -1 }), place(cyl(0.3, 0.22, 0.42, 8, PAL.woodLight, { jitter: 0.1 }), { y: -1.5 }), place(cyl(0.31, 0.29, 0.07, 8, 0x8d93a6), { y: -1.2 })]);
/** 빨랫줄. 천은 aSway가 달린 foliage 지오메트리로 따로 돌려준다 */
export function laundry(len = 6) {
  const posts = []; for (const s of [-1, 1]) posts.push(place(merge([cyl(0.09, 0.13, 2.7, 6, PAL.wood), place(box(1, 0.12, 0.12, PAL.wood), { y: 2.45 }), ico(0.15, 0, PAL.coral).translate(0, 2.78, 0)]), { x: s * len / 2, ry: Math.PI / 2 }));
  posts.push(tube([[-len / 2, 2.5, 0], [0, 2.28, 0], [len / 2, 2.5, 0]], 0.025, 8, 4, PAL.cream));
  const cloth = [], cols = [PAL.coral, 0xffffff, PAL.sky, 0xffe28a, PAL.pink], shapes = [[1, 1.25], [0.8, 0.8], [1.15, 1.4], [0.6, 0.6], [0.95, 1.1]]; let x = -len / 2 + 0.5;
  shapes.forEach(([w, h], i) => {
    const g = paint(new THREE.PlaneGeometry(w, h, 2, 3).translate(x + w / 2, 2.4 - h / 2 - 0.05, 0), cols[i], { jitter: 0.03 }), p = g.attributes.position, a = new Float32Array(p.count);
    for (let k = 0; k < p.count; k++) a[k] = (2.4 - p.getY(k)) * 0.75; g.setAttribute('aSway', new THREE.BufferAttribute(a, 1)); cloth.push(g); x += w + 0.16;
  });
  return { posts: merge(posts), cloth: merge(cloth) };
}
export function hayBale() { const g = [cyl(0.9, 0.9, 1.35, 12, PAL.straw, { jitter: 0.12 })]; for (const y of [0.3, 0.95]) g.push(place(cyl(0.93, 0.93, 0.12, 12, PAL.coral), { y })); for (const y of [-0.01, 1.32]) g.push(place(cyl(0.6, 0.6, 0.05, 10, PAL.strawTop), { y })); return merge(g).translate(0, -0.67, 0).rotateZ(Math.PI / 2).translate(0, 0.86, 0); }
export const hayBox = (w = 2, h = 1.3, d = 1.6) => merge([paint(roughen(new THREE.BoxGeometry(w, h, d, 3, 2, 2), 0.05, 4).translate(0, h / 2, 0), PAL.straw, { top: PAL.strawTop, jitter: 0.12 }), place(box(0.12, h + 0.06, d + 0.08, PAL.coral), { x: -w * 0.27 }), place(box(0.12, h + 0.06, d + 0.08, PAL.coral), { x: w * 0.27 })]);
export function pumpkin(seed = 1, color = 0xff9a52) { const p = []; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; p.push(place(ico(0.42, 1, color, { jitter: 0.06, seed: seed + i }), { x: Math.cos(a) * 0.3, y: 0.42, z: Math.sin(a) * 0.3, sy: 1.05, ry: -a, sz: 0.72 })); } p.push(place(cyl(0.06, 0.1, 0.34, 5, 0x6a9a48), { y: 0.8, rz: 0.25 })); for (const a of [0.6, 2.9]) p.push(place(ico(0.36, 0, PAL.leaf), { x: Math.cos(a) * 0.75, y: 0.14, z: Math.sin(a) * 0.75, sy: 0.25 })); return merge(p); }
/** 슬라임을 닮은 허수아비 */
export function scarecrow() {
  const p = [cyl(0.09, 0.12, 2.2, 6, PAL.wood), place(cyl(0.07, 0.07, 2.4, 6, PAL.wood).translate(0, -1.2, 0).rotateZ(Math.PI / 2), { y: 1.55 }), place(cone(0.72, 1.1, 8, PAL.sky, { jitter: 0.08 }), { y: 0.75 }), place(ico(0.62, 1, PAL.strawTop, { jitter: 0.05 }), { y: 2.25, sy: 0.85 }), place(cyl(0.95, 1, 0.09, 10, PAL.straw, { jitter: 0.1 }), { y: 2.56 }), place(cyl(0.38, 0.56, 0.5, 9, PAL.straw, { jitter: 0.1 }), { y: 2.62 }), place(cyl(0.57, 0.59, 0.14, 9, PAL.coral), { y: 2.63 })];
  for (const s of [-1, 1]) p.push(ico(0.08, 0, 0x33253f).translate(s * 0.22, 2.28, 0.56), place(ico(0.1, 0, PAL.coral), { x: s * 0.36, y: 2.12, z: 0.5, sy: 0.6 }), place(cone(0.17, 0.42, 5, PAL.straw), { x: s * 1.15, y: 1.55, rz: -s * 1.57 }), place(box(0.5, 0.42, 0.34, PAL.coral), { x: s * 0.62, y: 1.36 })); p.push(place(ico(0.17, 0, 0x54405a), { x: 0.95, y: 1.78 }), place(cone(0.07, 0.16, 4, 0xffb14d).rotateX(Math.PI / 2), { x: 0.95, y: 1.93, z: 0.2 }), ico(0.12, 0, 0x54405a).translate(0.95, 1.94, 0.08)); return merge(p);
}
/** 꽃수레 */
export function flowerCart(seed = 2) {
  const R = rng(seed), parts = [place(box(2.6, 0.14, 1.5, PAL.wood, { jitter: 0.1 }), { y: 0.75 })];
  for (const z of [-0.72, 0.72]) parts.push(place(box(2.7, 0.5, 0.1, PAL.woodLight, { jitter: 0.1 }), { y: 0.82, z })); for (const x of [-1.3, 1.3]) parts.push(place(box(0.1, 0.5, 1.5, PAL.woodLight), { x, y: 0.82 }));
  for (const z of [-0.88, 0.88]) { parts.push(place(paint(new THREE.TorusGeometry(0.62, 0.09, 5, 12), PAL.coral), { x: -0.35, y: 0.64, z })); for (let i = 0; i < 4; i++) parts.push(place(box(0.08, 1.2, 0.08, PAL.cream).translate(0, -0.6, 0), { x: -0.35, y: 0.64, z, rz: i * Math.PI / 4 })); }
  for (const z of [-0.45, 0.45]) parts.push(place(box(1.7, 0.1, 0.1, PAL.wood), { x: 2, y: 0.55, z, rz: -0.12 }));
  const cs = [PAL.coral, 0xffd86b, PAL.pink, 0xffffff, 0xb9a2f2]; for (let i = 0; i < 22; i++) { const x = R.range(-1.1, 1.1), z = R.range(-0.55, 0.55); parts.push(ico(0.2, 0, i % 3 ? cs[i % 5] : PAL.leaf).translate(x, 1.22 + R() * 0.32 - Math.abs(z) * 0.2, z)); }
  return merge(parts);
}
/** 울타리: 월드 좌표 점들을 잇는다. hAt(x,z)=바닥 */
export function fence(pts, hAt, o = {}) {
  const parts = [], step = o.step ?? 2.1, col = o.color ?? PAL.cream; let prev = null;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / step));
    for (let k = i ? 1 : 0; k <= n; k++) {
      const x = LP.lerp(ax, bx, k / n), z = LP.lerp(az, bz, k / n), y = hAt(x, z); if (y == null) { prev = null; continue; }
      parts.push(place(merge([cyl(0.1, 0.13, 1.35, 6, col, { seed: k }), cone(0.15, 0.2, 6, PAL.coral).translate(0, 1.35, 0)]), { x, y: y - 0.2, z }));
      if (prev) { const L = Math.hypot(x - prev[0], z - prev[2]), a = Math.atan2(x - prev[0], z - prev[2]), pit = Math.atan2(prev[1] - y, L); for (const h of [0.42, 0.86]) parts.push(place(box(0.08, 0.15, L, col, { jitter: 0.07, seed: k }), { x: (x + prev[0]) / 2, y: (y + prev[1]) / 2 + h - 0.1, z: (z + prev[2]) / 2, ry: a, rx: pit })); }
      prev = [x, y, z];
    }
  }
  return merge(parts);
}
/** 방울꽃 가로등: {post, bell(glow)} */
export function bellLamp(h = 3.4, color = PAL.coral) {
  const post = [tube([[0, 0, 0], [0.05, h * 0.5, 0], [0.25, h * 0.92, 0], [0.8, h, 0], [1.1, h * 0.86, 0]], 0.08, 10, 5, 0x6aa84f, { top: 0x9fd86a }), place(ico(0.5, 0, PAL.leaf), { x: 0.25, y: h * 0.35, sy: 0.14, sz: 0.5, rz: 0.5 }), place(ico(0.42, 0, PAL.leaf), { x: -0.2, y: h * 0.52, sy: 0.14, sz: 0.5, rz: -0.6 })];
  post.push(lathe([[0.02, 0], [0.24, -0.08], [0.32, -0.36], [0.5, -0.62]], 7, color, { top: 0xffb7a5 }).translate(1.1, h * 0.87, 0), cyl(0.7, 0.8, 0.14, 8, PAL.stone)); return { post: merge(post), bell: ico(0.19, 1, 0xffe9a0).translate(1.1, h * 0.87 - 0.45, 0) };
}
/** 가로로 누운 속 빈 통나무 (축 X) */
export function hollowLog(len = 5, r = 0.75) {
  const parts = [paint(roughen(new THREE.CylinderGeometry(r, r * 1.08, len, 10, 3, true), 0.05, 3).rotateZ(Math.PI / 2), PAL.wood, { jitter: 0.12 }), paint(new THREE.CylinderGeometry(r * 0.78, r * 0.78, len, 10, 1, true).rotateZ(Math.PI / 2).scale(1, 1, -1), 0x5f3f33)];
  for (const s of [-1, 1]) parts.push(paint(new THREE.RingGeometry(r * 0.76, r * 1.05, 10).rotateY(s * Math.PI / 2).translate(s * len / 2, 0, 0), PAL.woodLight));
  for (let i = 0; i < 4; i++) parts.push(place(ico(0.55, 0, 0x7ccf57, { top: 0xc5ec7c }), { x: (i / 3 - 0.5) * len * 0.8, y: r * 0.9, z: (i % 2 - 0.5) * 0.3, sy: 0.3 })); parts.push(place(LP.mushroom({ h: 0.4, r: 0.28, cap: PAL.coral }), { x: len * 0.3, y: r * 0.95 }));
  return merge(parts).translate(0, r * 0.94, 0);
}
/** 아치 나무다리. 길이 방향 Z. 반환 {geo, deck(충돌체)} */
export function bridge(len = 14, w = 3.4, rise = 1.3) {
  const parts = [], deck = [], n = 18, at = (t) => Math.sin(t * Math.PI) * rise;
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, z = (t - 0.5) * len, a = -Math.atan(Math.cos(t * Math.PI) * Math.PI * rise / len); parts.push(place(box(w * (i % 3 ? 1 : 1.06), 0.18, len / n * 0.93, i % 2 ? PAL.woodLight : 0xc48d5a, { jitter: 0.08, seed: i }), { y: at(t) - 0.18, z, rx: a })); deck.push(place(box(w, 0.3, len / n * 1.25, 0xffffff), { y: at(t) - 0.3, z, rx: a })); }
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.05); for (let i = 0; i <= 6; i++) { const t = i / 6; parts.push(place(merge([box(0.2, 1.25, 0.2, PAL.wood), ico(0.17, 0, PAL.coral).translate(0, 1.32, 0)]), { x, y: at(t) - 0.2, z: (t - 0.5) * len })); }
    const c = []; for (let i = 0; i <= 12; i++) { const t = i / 12; c.push([x, at(t) + 0.95 - Math.abs(Math.sin(t * 6 * Math.PI)) * 0.14, (t - 0.5) * len]); } parts.push(tube(c, 0.05, 24, 4, PAL.cream)); parts.push(tube([0, 0.25, 0.5, 0.75, 1].map((t) => [x, at(t) - 0.35, (t - 0.5) * len]), 0.16, 10, 5, PAL.wood));
  }
  return { geo: merge(parts), deck: merge(deck) };
}
/** 물레방앗간 몸통 + 물레 */
export function waterMill() {
  const a = cottage({ w: 4.6, d: 4, h: 3, seed: 8, wall: 0xf6dcc0, door: 0xe9836f }); return merge([a, place(cyl(0.22, 0.22, 2, 7, PAL.woodDark).rotateZ(Math.PI / 2), { x: -2.2, y: 1.5 })]);
}
export function millWheel(r = 2.1, w = 1) {
  const parts = [cyl(0.4, 0.4, w + 0.3, 8, PAL.woodDark).translate(0, -(w + 0.3) / 2, 0).rotateZ(Math.PI / 2)]; for (const s of [-1, 1]) parts.push(paint(new THREE.TorusGeometry(r * 0.86, 0.12, 4, 14).rotateY(Math.PI / 2).translate(s * w / 2, 0, 0), PAL.wood));
  for (let i = 0; i < 10; i++) parts.push(place(merge([place(box(w + 0.1, 0.1, 0.62, i % 2 ? PAL.woodLight : PAL.wood, { jitter: 0.1 }), { y: r * 0.94 }), ...[-1, 1].map((s) => place(box(0.1, r * 0.9, 0.1, PAL.wood), { x: s * w / 2 }))]), { rx: i / 10 * TAU })); return merge(parts);
}

// ───────────────── 식물/자연 ─────────────────
/** 막대사탕처럼 동그란 나무(비탈용 저폴리). kind: 0 연두, 1 진초록, 2 분홍 꽃나무, 3 키다리 */
export function puffTree(kind = 0, seed = 1) {
  const C = [[0x6cc653, 0xc7f07a], [0x4faa5e, 0x9bdc72], [0xf58fa0, 0xffd6d2], [0x7ccb4e, 0xe2f58a]][kind], R = rng(seed);
  if (kind === 3) return merge([cyl(0.18, 0.3, 2, 5, 0x93664a), puff(1.25, 0, 3.4, 0, ...C, seed, { flat: 1.7 }), puff(0.95, 0.15, 5.6, 0, C[0], C[1], seed + 1, { flat: 1.6, detail: 0 })]);
  const h = R.range(2, 2.8); return merge([place(cyl(0.2, 0.36, h + 0.4, 5, 0x93664a), { rz: R.range(-0.08, 0.08) }), puff(1.75, 0, h + 1.1, 0, ...C, seed), puff(1.15, R.range(0.9, 1.3), h + 0.5, 0.4, ...C, seed + 1, { detail: 0 }), puff(1.15, -1, h + 1.8, -0.3, ...C, seed + 2, { detail: 0 })]);
}
/** 숲의 거목: 줄기 r, 높은 곳에 잎 지붕 */
export function elderTree(o = {}) {
  const { r = 1.7, h = 15, seed = 1, leaf = 0x4fae66, top = 0xb4e97c } = o, R = rng(seed), parts = [paint(roughen(new THREE.CylinderGeometry(r * 0.62, r, h, 9, 5), r * 0.08, seed).translate(0, h / 2, 0), 0x8c614f, { top: 0xb98463, jitter: 0.1 })];
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + R() * 0.6, l = r * R.range(1.8, 2.7); parts.push(taper([[Math.cos(a) * r * 0.5, r * 1.3, Math.sin(a) * r * 0.5], [Math.cos(a) * r * 1.15, r * 0.6, Math.sin(a) * r * 1.15], [Math.cos(a + 0.2) * l, -0.25, Math.sin(a + 0.2) * l]], r * 0.36, 0.1, 5, 5, 0x8c614f, { seed: i })); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + R(), k = i ? 1 : 0; parts.push(puff(r * R.range(1.7, 2.4), Math.cos(a) * r * 2.1 * k, h + R.range(-1.2, 1.8), Math.sin(a) * r * 2.1 * k, leaf, top, seed + i)); }
  for (let i = 0; i < 4; i++) { const a = R() * TAU; parts.push(place(lathe([[0.02, 0], [0.62, 0.02], [0.5, 0.2], [0.02, 0.28]], 7, [PAL.coral, 0xffc46b][i % 2]), { x: Math.cos(a) * r * 0.92, y: 1.6 + i * 1.1, z: Math.sin(a) * r * 0.92 })); }
  return merge(parts);
}
/** 거대한 데이지/튤립: 전경 프레이밍용 */
export function giantFlower(o = {}) {
  const { h = 4, r = 1.3, color = PAL.petal, center = 0xffcf4d, tilt = 0.5, seed = 1, n = 10 } = o, parts = [tube([[0, 0, 0], [0.12, h * 0.45, 0], [0, h, 0]], 0.1, 7, 5, 0x5fae4f, { top: 0x9ad766 })], head = [];
  for (let i = 0; i < n; i++) head.push(place(paint(new THREE.IcosahedronGeometry(r * 0.42, 0).scale(1.15, 0.16, 0.5).translate(r * 0.7, 0, 0), color, { seed: i }), { ry: i / n * TAU, rz: 0 }));
  head.push(place(ico(r * 0.36, 1, center), { sy: 0.5 })); parts.push(place(merge(head), { y: h, rx: tilt, x: 0 }));
  for (const [y, a, s] of [[h * 0.22, 0.4, 1], [h * 0.42, 3.4, 0.8]]) parts.push(place(paint(new THREE.IcosahedronGeometry(1, 0).scale(0.95, 0.09, 0.34).translate(0.9, 0, 0), PAL.leaf, { top: PAL.leafTop }), { y, ry: a, rz: 0.5, s: s * Math.min(0.95, h * 0.26) })); return merge(parts);
}
export function tulip(color = PAL.coral) {
  const leaf = (o) => place(paint(new THREE.OctahedronGeometry(0.2, 0).scale(1.1, 0.2, 0.4).translate(0.18, 0, 0), PAL.leaf), o), cup = new THREE.LatheGeometry([[0.03, 0], [0.17, 0.13], [0.11, 0.36]].map(([x, y]) => new THREE.Vector2(x, y)), 5);
  return merge([paint(new THREE.ConeGeometry(0.045, 0.56, 3, 1, true).translate(0, 0.28, 0), 0x5fae4f), paint(cup.translate(0, 0.5, 0), color, { top: 0xffe2c8, topMix: 0.5 }), leaf({ y: 0.12, rz: 0.9 }), leaf({ y: 0.1, ry: 2.8, rz: 0.9 })]);
}
/** 키 작은 풀꽃 무더기 */
export function daisyPatch(color = 0xffffff, seed = 1) { const R = rng(seed), p = []; for (let i = 0; i < 5; i++) { const x = R.range(-0.45, 0.45), z = R.range(-0.45, 0.45), h = R.range(0.2, 0.38), t = R.range(-0.3, 0.3); p.push(place(paint(new THREE.ConeGeometry(0.035, h, 3, 1, true).translate(0, h / 2, 0), 0x6cbf52), { x, z }), place(paint(new THREE.ConeGeometry(0.18, 0.07, 6, 1, true), color, { jitter: 0.1, seed: i }), { x, z, y: h, rx: t }), place(paint(new THREE.ConeGeometry(0.075, 0.08, 4, 1, true), 0xffcf4d), { x, z, y: h + 0.05, rx: t })); } return merge(p); }
/** 절벽 턱에서 늘어진 담쟁이 (정면 +Z) */
export function ivy(w = 3, h = 3, seed = 1, flower = PAL.pink) {
  const R = rng(seed), p = [], n = Math.round(w * 2.6), leaf = (x, y, z, r, i) => p.push(place(paint(new THREE.OctahedronGeometry(r, 0), i % 3 ? 0x6cbf55 : 0x93da62, { jitter: 0.14, seed: i }), { x, y, z, sz: 0.45, sx: 1.15, rz: R.range(-0.5, 0.5), rx: -0.35 }));
  for (let i = 0; i < n; i++) { const u = i / (n - 1) - 0.5, x = u * w + R.range(-0.1, 0.1), l = h * (0.45 + 0.55 * Math.cos(u * 2.6)) * R.range(0.55, 1.05); for (let k = 0; k * 0.3 < l; k++) leaf(x + Math.sin(k * 0.9 + i) * 0.12, 0.2 - k * 0.3, 0.12 + R() * 0.14, 0.36 * (1 - (k * 0.3 / l) * 0.55), i * 9 + k); if (R() < 0.5) p.push(place(ico(0.15, 0, flower), { x, y: -l * R.range(0.1, 0.85), z: 0.36, sz: 0.6 })); }
  return merge(p);
}
export function fern(seed = 1, color = 0x56b45f) { const p = [], n = 7; for (let i = 0; i < n; i++) { const v = [], L = 1.5, at = (t) => [t * L, Math.sin(t * 2.3) * 0.85, 0.24 * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.15))]; for (let k = 0; k < 4; k++) { const a = at(k / 4), b = at((k + 1) / 4); for (const s of [1, -1]) { const A = [a[0], a[1], 0], B = [b[0], b[1], 0], C = [a[0], a[1] - 0.08, s * a[2]], D = [b[0], b[1] - 0.08, s * b[2]]; v.push(...(s > 0 ? [A, C, B, B, C, D] : [A, B, C, B, D, C]).flat()); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); p.push(place(paint(g, color, { top: 0xb5ea7a, jitter: 0.1, seed: i }), { ry: i / n * TAU + seed })); } return merge(p); }
/** 스스로 빛나는 꼬마 버섯 무리: {stem(std), cap(glow)} */
export function glowShrooms(color = 0x8ff0d0, seed = 1) { const R = rng(seed), a = [], b = []; for (let i = 0; i < 5; i++) { const x = R.range(-0.6, 0.6), z = R.range(-0.5, 0.5), h = R.range(0.3, 0.85), r = h * 0.38; a.push(place(cyl(0.05, 0.08, h, 5, 0xe8f6e4), { x, z })); b.push(lathe([[r, 0], [r * 0.85, r * 0.45], [0.01, r * 0.8]], 7, color, { top: 0xf2fff2 }).translate(x, h - 0.03, z)); } return { stem: merge(a), cap: merge(b) }; }
export function lilyPad(r = 1.4, flower = true, seed = 1) { const s = new THREE.Shape(); for (let i = 0; i <= 12; i++) { const a = 0.22 + i / 12 * (TAU - 0.44); s.lineTo(Math.cos(a) * r, Math.sin(a) * r); } s.lineTo(r * 0.15, 0); const p = [paint(new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false }).rotateX(-Math.PI / 2), 0x5cbf6a, { up: 0x86d977, jitter: 0.06 })]; if (flower) for (let k = 0; k < 2; k++) for (let i = 0; i < 7; i++) p.push(place(paint(new THREE.IcosahedronGeometry(0.42 - k * 0.1, 0).scale(1, 0.24, 0.5).translate(0.34, 0, 0), k ? 0xffe3e6 : PAL.pink), { x: -r * 0.2, y: 0.2 + k * 0.12, ry: i / 7 * TAU + k * 0.4, rz: 0.35 + k * 0.4 })); if (flower) p.push(ico(0.15, 0, 0xffd34d).translate(-r * 0.2, 0.42, 0)); return place(merge(p), { ry: seed * 1.7 }); }
export function cattail(seed = 1) { const R = rng(seed), p = []; for (let i = 0; i < 6; i++) { const x = R.range(-0.5, 0.5), z = R.range(-0.4, 0.4), h = R.range(1.2, 2.2), t = R.range(-0.12, 0.12); p.push(place(merge([cyl(0.025, 0.035, h, 4, 0x6fae52), place(cyl(0.09, 0.09, 0.42, 6, 0x9a6040), { y: h - 0.35 }), place(cone(0.07, h * 0.8, 3, 0x86c95c), { x: 0.14, rz: -0.15 })]), { x, z, rz: t })); } return merge(p); }
/** 납작하고 넓은 버섯 선반(발판) */
export function shelfMushroom(r = 2.4, h = 4, cap = 0xffb765, seed = 1) {
  const p = [lathe([[r * 0.34, -0.4], [r * 0.24, h * 0.4], [r * 0.3, h - 0.3]], 8, PAL.cream), lathe([[r * 0.27, h - 0.5], [r * 0.93, h - 0.72]], 12, 0xffe6cc), lathe([[r * 0.93, h - 0.72], [r, h - 0.5], [r * 0.94, h - 0.22], [r * 0.72, h - 0.04], [0.01, h + 0.04]], 12, cap, { top: new THREE.Color(cap).lerp(new THREE.Color(0xfff0d0), 0.35), jitter: 0.06 })]; for (let i = 0; i < 6; i++) { const a = i * 1.05 + seed; p.push(place(ico(r * 0.12, 0, 0xfff4e0), { x: Math.cos(a) * r * 0.62, y: h - 0.03, z: Math.sin(a) * r * 0.62, sy: 0.28 })); } return merge(p);
}

/** 벌집 바구니(짚으로 엮은 옛 벌통). 꿀이 흘러내린다 */
export function skep(s = 1) {
  const p = [], n = 7; for (let i = 0; i < n; i++) { const t = i / n, r = 1.5 * Math.cos(t * 1.35); p.push(place(cyl(r * 0.94, r, 0.44, 12, i % 2 ? PAL.straw : 0xf2cf7e, { jitter: 0.07, seed: i }), { y: 0.5 + i * 0.4 })); }
  p.push(place(cyl(0.1, 0.42, 0.4, 8, PAL.straw), { y: 3.28 }), place(cyl(1.9, 2.05, 0.3, 10, PAL.wood, { jitter: 0.1 }), { y: 0.25 })); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.78; p.push(place(box(0.26, 0.5, 0.26, PAL.woodDark), { x: Math.cos(a) * 1.5, z: Math.sin(a) * 1.5, y: -0.2 })); }
  p.push(place(cyl(0.42, 0.42, 0.2, 9, 0x5a3b30).rotateX(Math.PI / 2), { y: 1.35, z: 1.38, rx: -0.12 }), place(paint(new THREE.TorusGeometry(0.44, 0.09, 4, 9), PAL.coral), { y: 1.35, z: 1.5, rx: -0.12 }));
  for (const [a, y, l] of [[0.9, 2.5, 1], [1.4, 2.3, 0.7], [-0.8, 2.6, 0.8], [2.9, 2.4, 1]]) p.push(place(ico(0.2, 1, 0xffb52e, { top: 0xffe08a }), { x: Math.sin(a) * 1.12, y, z: Math.cos(a) * 1.12, sy: l * 2.6, sz: 0.7 })); return place(merge(p), { s });
}
export const bee = () => merge([place(ico(0.22, 1, 0xffcb3d), { sz: 1.3 }), place(cyl(0.225, 0.225, 0.09, 8, 0x4a3540).translate(0, -0.045, 0).rotateX(Math.PI / 2), { z: -0.06 }), place(cyl(0.19, 0.19, 0.08, 8, 0x4a3540).rotateX(Math.PI / 2), { z: -0.22 }), ...[-1, 1].flatMap((s) => [ico(0.045, 0, 0x2c2a4a).translate(s * 0.1, 0.05, 0.25), place(ico(0.2, 0, 0xffffff), { x: s * 0.22, y: 0.2, sy: 0.12, sz: 0.6, rz: s * 0.4 })])]);
/** 기울어 놓인 커다란 물뿌리개 */
export function wateringCan(color = 0x6fc7b9) {
  const p = [cyl(1.15, 1.25, 2, 12, color, { top: 0xa7e8da, jitter: 0.05 }), place(paint(new THREE.TorusGeometry(1.17, 0.1, 4, 12).rotateX(Math.PI / 2), PAL.cream), { y: 2 }), place(paint(new THREE.TorusGeometry(1.27, 0.1, 4, 12).rotateX(Math.PI / 2), PAL.cream), { y: 0.1 }), place(cyl(1.1, 1.1, 0.05, 12, 0x4c8f86), { y: 1.93 })];
  p.push(tube([[1.1, 0.5, 0], [1.9, 1, 0], [2.7, 2.3, 0]], 0.2, 6, 6, color), place(cyl(0.55, 0.22, 0.4, 10, PAL.cream), { x: 2.65, y: 2.2, rz: -0.95 }), tube([[-1.05, 0.4, 0], [-2, 0.9, 0], [-1.9, 1.9, 0], [-1.05, 1.8, 0]], 0.13, 10, 5, PAL.coral), tube([[0.7, 2, 0], [0.4, 3, 0], [-0.4, 3, 0], [-0.7, 2, 0]], 0.13, 10, 5, PAL.coral)); for (const a of [0, 1.05, 2.1]) p.push(place(ico(0.26, 0, 0xfff1d6), { x: Math.sin(a - 1) * 1.18, y: 1.05, z: Math.cos(a - 1) * 1.18, sz: 0.5 })); return merge(p);
}
/** 소풍 돗자리: 체크무늬 천, 바구니, 케이크, 찻잔 */
export function picnic() {
  const p = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) p.push(place(box(0.8, 0.07, 0.8, (i + j) % 2 ? PAL.coral : 0xfff6e6, { jitter: 0.04 }), { x: (i - 2) * 0.8, z: (j - 2) * 0.8 }));
  p.push(place(merge([cyl(0.55, 0.45, 0.55, 9, PAL.woodLight, { jitter: 0.14 }), paint(new THREE.TorusGeometry(0.5, 0.05, 4, 10, Math.PI).translate(0, 0.5, 0), PAL.wood), ico(0.24, 0, 0xff8f73).translate(0.1, 0.62, 0.1), ico(0.22, 0, 0xffd25e).translate(-0.2, 0.6, -0.05)]), { x: -1.1, y: 0.07, z: -0.8 }));
  p.push(place(merge([cyl(0.62, 0.62, 0.08, 12, 0xffffff), cyl(0.48, 0.5, 0.36, 12, 0xffe6c8).translate(0, 0.08, 0), cyl(0.5, 0.46, 0.12, 12, PAL.pink).translate(0, 0.42, 0), ico(0.13, 0, PAL.coralDeep).translate(0, 0.62, 0)]), { x: 0.5, y: 0.07, z: 0.1 })); for (const [x, z] of [[-0.7, 0.9], [1.4, -0.9]]) p.push(place(merge([cyl(0.2, 0.14, 0.24, 8, PAL.sky), cyl(0.3, 0.26, 0.04, 8, 0xffffff)]), { x, z, y: 0.07 })); return merge(p);
}

// ───────────────── 랜드마크 ─────────────────
const BARK = 0xa0705a, BARK_TOP = 0xd19a78;
/** 하늘나무. trunk는 충돌용으로 따로. 문처럼 열린 구멍은 +Z */
export function skyTree() {
  const H = 36, trunk = [paint(roughen(new THREE.LatheGeometry([[11.5, -3], [9.6, 0], [7.6, 3.5], [6.4, 9], [5.8, 18], [6.4, 27], [8.6, 34], [10, H]].map(([x, y]) => new THREE.Vector2(x, y)), 14), 0.45, 5), BARK, { top: BARK_TOP, jitter: 0.09 })];
  for (let i = 0; i < 7; i++) { const a = -0.35 + i / 7 * TAU, l = 15 + (i * 37 % 7); trunk.push(taper([[Math.cos(a) * 5.5, 27, Math.sin(a) * 5.5], [Math.cos(a) * 11, 33, Math.sin(a) * 11], [Math.cos(a + 0.15) * l, 36 + i % 3, Math.sin(a + 0.15) * l]], 2.4, 0.8, 6, 6, BARK_TOP, { seed: i })); }
  const L = [[0, 47, 0, 17], [17, 41, 7, 11.5], [-18, 42, 5, 12], [6, 40, 17, 11], [-9, 39, 15, 9.5], [12, 43, -15, 12], [-12, 44, -15, 12], [26, 38, -2, 8.5], [-27, 38, -3, 8], [9, 57, 3, 12], [-9, 58, -2, 11.5], [0, 65, 0, 9], [20, 50, 0, 9], [-19, 51, 2, 9]], pink = [[24, 35.5, 7, 5], [-23, 36, 10, 5.4], [1, 36, 24, 5.6], [14, 50, 14, 6], [-13, 52, 13, 6.4], [-29, 43, 4, 5], [29, 44, 2, 5], [3, 70, 5, 5]];
  const leaves = L.map(([x, y, z, r], i) => puff(r, x, y, z, 0x66c04f, 0xe0f98c, 40 + i, { detail: r > 11 ? 2 : 1, flat: 0.74 })); leaves.push(...pink.map(([x, y, z, r], i) => puff(r, x, y, z, 0xff9aa6, 0xffdcd2, 70 + i, { flat: 0.8 })));
  return { trunk: merge(trunk), leaves: merge(leaves) };
}
/** 하늘나무 뿌리 (땅 위를 기는 굵은 뿌리). pts는 나무 중심 기준 */
export const root = (pts, r0 = 1.6, r1 = 0.4, seed = 1) => merge([taper(pts, r0, r1, 12, 7, BARK, { top: BARK_TOP, topMix: 0.6, jitter: 0.1, seed })]);
/** 나무에 매달린 초롱 열매: 줄(std) + 열매(glow) */
export const lanternFruit = (len = 4) => ({ cord: merge([place(cyl(0.035, 0.035, len, 4, 0x7fb858), { y: -len }), lathe([[0.02, 0.34], [0.3, 0.2], [0.36, 0]], 6, PAL.leaf).translate(0, -len, 0)]), fruit: place(ico(0.36, 1, 0xffd98a), { y: -len - 0.22, sy: 1.15 }) });
/** 떠 있는 섬 (배경용, 충돌 없음) */
export function skyIsland(r = 8, seed = 1) {
  const R = rng(seed), side = paint(roughen(new THREE.ConeGeometry(r, r * 1.5, 9, 3), r * 0.09, seed).rotateX(Math.PI).translate(0, -r * 0.76, 0), 0xb490a0, { top: 0xe2c199, jitter: 0.1 }), p = [side, paint(roughen(new THREE.CylinderGeometry(r * 0.98, r * 1.04, r * 0.14, 9), r * 0.03, seed), 0x8ed35c, { jitter: 0.07 })];
  for (let i = 0; i < 6; i++) { const a = R() * TAU, d = R.range(0.1, 0.7) * r; p.push(place(puffTree(i % 4, seed + i), { x: Math.cos(a) * d, z: Math.sin(a) * d, y: r * 0.05, s: r * R.range(0.1, 0.17) })); } return merge(p);
}
export function mountain(r = 30, h = 40, seed = 1) { return paint(roughen(new THREE.ConeGeometry(r, h, 8, 4), r * 0.09, seed).translate(0, h / 2, 0), 0x8fbfa0, { top: 0xf3ead6, jitter: 0.06, seed }); }
/** 깨진 무지개: 군데군데 끊긴 아치 */
export function brokenRainbow(r = 60) {
  const cols = [0xff8f8f, 0xffbf7f, 0xffec9a, 0x9fe6a0, 0x8fcff5, 0xc3aef5], p = [], cuts = [[0.03, 0.27], [0.33, 0.45], [0.62, 0.7], [0.78, 0.97]];
  cuts.forEach(([a, b], k) => cols.forEach((c, i) => { const g = new THREE.TorusGeometry(r - i * r * 0.028, r * 0.0145, 4, 14, (b - a) * Math.PI + ((i * 7 + k * 3) % 4) * 0.012); p.push(paint(g.rotateZ(a * Math.PI + ((i * 5 + k) % 3) * 0.01), c, { jitter: 0.03 })); })); return merge(p);
}

// ───────────────── 생물/탈것 ─────────────────
/** 구름양 */
export function sheep(color = 0xfffaf0) {
  const p = []; for (const [x, y, z, r] of [[0, 0.8, 0, 0.62], [0.32, 0.85, -0.25, 0.45], [-0.32, 0.85, -0.25, 0.45], [0, 0.78, -0.6, 0.5], [0.3, 0.72, 0.2, 0.4], [-0.3, 0.72, 0.2, 0.4], [0, 1.2, -0.1, 0.42]]) p.push(ico(r, 1, color, { jitter: 0.03, top: 0xffffff }).translate(x, y, z));
  p.push(place(ico(0.34, 1, 0xf7c0a8), { y: 0.95, z: 0.62, sz: 1.05, sy: 0.95 }), ico(0.24, 0, color).translate(0, 1.28, 0.56)); for (const s of [-1, 1]) { p.push(place(ico(0.17, 0, 0xf0a890), { x: s * 0.4, y: 1, z: 0.52, sy: 0.4, rz: -s * 0.5 }), ico(0.06, 0, 0x33253f).translate(s * 0.16, 1.02, 0.94), place(ico(0.06, 0, PAL.coral), { x: s * 0.24, y: 0.9, z: 0.9, sy: 0.6 })); for (const z of [0.25, -0.5]) p.push(place(cyl(0.09, 0.08, 0.4, 5, 0x8a6a66), { x: s * 0.27, z })); } return merge(p);
}
/** 슬라임 모양 열기구 */
export function balloon() {
  const p = [lathe([[0.7, -3.6], [2.2, -2.4], [3.5, -0.6], [3.7, 0.9], [3, 2.4], [1.5, 3.3], [0.01, 3.55]], 12, 0x7fe0c0, { top: 0xc9fbe0, jitter: 0.04 }), cyl(0.85, 0.65, 0.9, 8, PAL.woodLight, { jitter: 0.1 }).translate(0, -6, 0), place(paint(new THREE.TorusGeometry(0.87, 0.12, 4, 8).rotateX(Math.PI / 2), PAL.coral), { y: -5.1 })];
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; p.push(tube([[Math.cos(a) * 0.75, -5.2, Math.sin(a) * 0.75], [Math.cos(a) * 1, -3.4, Math.sin(a) * 1]], 0.05, 2, 4, PAL.cream)); }
  for (const s of [-1, 1]) p.push(place(ico(0.42, 1, 0x2c2a4a), { x: s * 1.05, y: 0.5, z: 3.35, sz: 0.4, sy: 1.25 }), place(ico(0.14, 0, 0xffffff), { x: s * 1.05 + 0.12, y: 0.78, z: 3.52 }), place(ico(0.36, 0, 0xff9aa6), { x: s * 1.8, y: -0.25, z: 3, sy: 0.55, sz: 0.4 }));
  p.push(place(paint(new THREE.TorusGeometry(0.3, 0.07, 4, 7, Math.PI), 0x2c2a4a), { y: 0.1, z: 3.62, rz: Math.PI })); return merge(p);
}
export const butterfly = () => { const s = (pts) => { const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))); return paint(g.rotateX(-Math.PI / 2), 0xffffff); }; const w = [[0.02, 0.02], [0.16, 0.3], [0.36, 0.26], [0.32, 0.04], [0.26, -0.2], [0.1, -0.22], [0.02, -0.04]]; return merge([s(w), s(w.map(([x, y]) => [-x, y]).reverse()), place(box(0.04, 0.04, 0.3, 0x54405a), { y: -0.02 })]); };
export const bird = () => merge([place(ico(0.3, 0, 0xffffff), { sz: 1.8, sy: 0.7 }), place(cone(0.1, 0.24, 4, 0xffb14d).rotateX(Math.PI / 2), { z: 0.5 }), ...[-1, 1].map((s) => { const g = new THREE.BufferGeometry(); const A = [s * 0.12, 0.05, 0.2], B = [s * 1.15, 0.42, -0.1], C = [s * 0.12, 0.05, -0.28]; g.setAttribute('position', new THREE.Float32BufferAttribute([...A, ...B, ...C, ...A, ...C, ...B], 3)); return paint(g, 0xf3f8ff); })]);
export const fish = () => merge([place(ico(0.3, 1, 0xff9b6b, { top: 0xffe0b0 }), { sz: 1.7, sx: 0.65 }), place(cone(0.24, 0.36, 4, 0xff7f73).rotateX(Math.PI / 2), { z: -0.62, sx: 0.4 }), ...[-1, 1].map((s) => ico(0.05, 0, 0x2c2a4a).translate(s * 0.17, 0.06, 0.32))]);
