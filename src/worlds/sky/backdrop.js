// 원경과 허공 장식: 고리 행성, 잠자는 초승달, 구름 바다, 열기구, 종이학, 별똥별
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { glowSprite, patch } from '../../gfx/materials.js';
import { starGeo } from '../../world/entities.js';
import { tint, rainbowArc, isle, fluff, smallObject } from './kit.js';
import { balloon, paperCrane, pinwheel, donut, starTree, cottonTree } from './props.js';

const TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z);
/** 안개를 받지 않는 원경용 재질 (빛은 버텍스 컬러에 미리 굽는다) */
const farMat = () => new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
/** 하늘 그룹(카메라를 약하게 따라오는 층)에 붙인다 */
const far = (b, geo, x, y, z) => { const m = new THREE.Mesh(geo, farMat()); m.position.set(x, y, z); b.level.sky.group.add(m); return m; };

/** 가로 줄무늬 행성. 위도 줄에 띠를 맞춰 경계가 매끈하다. haze: 지평선 쪽으로 녹아드는 색 */
function planetGeo(r, bands, shade, haze, lit = V(-0.45, 0.62, 0.64).normalize()) {
  const rows = 22, c = new THREE.Color(), sh = new THREE.Color(shade), hz = new THREE.Color(haze), n = V(0, 0, 0);
  return tint(new THREE.SphereGeometry(r, 40, rows), (x, y, z) => {
    const row = Math.floor((Math.acos(LP.clamp(y / r, -1, 1)) / Math.PI) * rows); n.set(x, y, z).normalize();
    c.set(bands[Math.floor(row / 2 + (row % 5 === 0 ? 1 : 0)) % bands.length]).lerp(sh, LP.smooth(0.45, -0.45, n.dot(lit)) * 0.8); return c.lerp(hz, LP.smooth(0.3, -0.5, y / r) * 0.9);
  }, 4, 0.02);
}
const ringGeo = (r0, r1, cols) => tint(new THREE.RingGeometry(r0, r1, 80, cols.length), (x, y) => cols[Math.floor(((Math.hypot(x, y) - r0) / (r1 - r0)) * cols.length * 0.999)] ?? cols[0], 2, 0.02);

/** 눈 감은 초승달 (XY평면, 중심 기준, 반지름 1 기준 확대) */
function moonGeo(r) {
  const pts = []; for (let i = 0; i <= 18; i++) { const a = -2.0 + (i / 18) * 4.0; pts.push([-Math.cos(a) * r, Math.sin(a) * r]); }
  for (let i = 18; i >= 0; i--) { const a = -1.55 + (i / 18) * 3.1; pts.push([-Math.cos(a) * r * 0.72 + r * 0.38, Math.sin(a) * r * 0.86]); }
  const p = [LP.extrude(pts, r * 0.22, 0xffedb0, { bevel: r * 0.05, top: 0xfff7dc })], z = r * 0.17, dark = 0xb0813f;
  p.push(LP.paint(new THREE.TorusGeometry(r * 0.1, r * 0.018, 4, 10, Math.PI), dark).rotateZ(Math.PI).translate(-r * 0.6, r * 0.14, z), LP.paint(new THREE.TorusGeometry(r * 0.09, r * 0.018, 4, 10, Math.PI * 0.9), dark).rotateZ(Math.PI * 1.05).translate(-r * 0.46, -r * 0.24, z), LP.place(LP.ico(r * 0.09, 1, 0xffb3a8), { x: -r * 0.7, y: -r * 0.08, z, sz: 0.3 }));
  return LP.merge(p);
}
/** 행성·달·대무지개 */
export function celestials(b) {
  const HAZE = 0xdda0ee;
  const big = far(b, planetGeo(64, [0xf7a6cf, 0xffd3c4, 0xc793e8, 0xffe6cf, 0xe58fc4], 0x6a4fb8, HAZE), -178, -2, -300);
  const ring = far(b, ringGeo(80, 118, [0xffe9c4, 0xf4b8dc, 0xfff3dc, 0xc9a2ee, 0xffd9c0]), -178, -2, -300); ring.rotation.set(-1.22, 0.32, 0);
  b.animate((dt) => { big.rotation.y += dt * 0.012; ring.rotateZ(dt * 0.01); });
  const moon = new THREE.Group(); moon.position.set(176, 34, -262); moon.rotation.set(0, -0.6, -0.3); b.level.sky.group.add(moon);
  moon.add(new THREE.Mesh(moonGeo(26), farMat())); const halo = glowSprite(0xffe6b0, 120, 0.28); moon.add(halo);
  const drop = new THREE.Mesh(LP.merge([starGeo(4.2, 1.4, 0xffe27a).translate(0, -21, 0), LP.cyl(0.12, 0.12, 17, 4, 0xfff6d8).translate(0, -17, 0)]), farMat()); drop.position.set(5, 21, 0); moon.add(drop);
  b.animate((dt, t) => { drop.rotation.z = 0.3 + Math.sin(t * 0.7) * 0.18; moon.position.y = 34 + Math.sin(t * 0.25) * 2; });
  // 다른 방향의 작은 별들
  far(b, planetGeo(30, [0x9fe6d8, 0xcdf5dc, 0x86cfe0], 0x5a5fc0, HAZE), 300, 2, 40); far(b, planetGeo(22, [0xffc79a, 0xffe2b8, 0xf59fae], 0x8a5ac0, HAZE), -290, 20, 70);
  far(b, planetGeo(40, [0xb9a4ff, 0xd9c8ff, 0x9f8cf0], 0x5a48b0, HAZE), 70, 0, 320); const r2 = far(b, ringGeo(50, 62, [0xffd9ec, 0xffb8dc]), 70, 0, 320); r2.rotation.set(-1.3, -0.3, 0);
}

/** 아래를 가득 채우는 구름 바다 (인스턴스 1개) */
export function cloudSea(b) {
  const R = LP.rng(77), n = 470, puff = LP.roughen(new THREE.IcosahedronGeometry(1, 1), 0.08, 3).scale(1.2, 0.8, 1.1);
  const mat = patch(new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.12, 1.12, 1.12) }), { rim: 0 }), geo = fluff(puff, 0xffeef0, 0xb08af2), im = new THREE.InstancedMesh(geo, mat, n), m = new THREE.Object3D(), c = new THREE.Color(), tones = [0xffffff, 0xffdfec, 0xe6dcff, 0xfff2ea];
  for (let i = 0; i < n; i++) {
    const a = R() * TAU, d = 20 + Math.sqrt(R()) * 270, x = Math.cos(a) * d, z = -95 + Math.sin(a) * d * 1.05, s = R.range(7, 15) * (0.8 + d / 330);
    m.position.set(x, -34 - R() * 10 + LP.noise2(x * 0.02, z * 0.02, 5) * 9, z); m.rotation.y = R() * TAU; m.scale.setScalar(s); m.updateMatrix(); im.setMatrixAt(i, m.matrix); im.setColorAt(i, c.set(R.pick(tones)));
  }
  im.frustumCulled = false; b.object(im, (dt, t, g, o) => { o.position.set(Math.sin(t * 0.05) * 4, Math.sin(t * 0.21) * 0.8, Math.cos(t * 0.04) * 4); });
  return mat;
}
/** 열기구: 천천히 오르내리며 떠간다 */
function balloons(b) {
  for (const [x, y, z, c1, c2, c3, s, ph] of [[27, 3, 14, 0xff9ac4, 0xfff1dc, 0xb49bff, 1, 0], [-34, 14, -58, 0x8fdcff, 0xfff6e4, 0xffc37a, 1.1, 2], [27, 22, -124, 0xffd27a, 0xfff6e4, 0xff8fb4, 1.2, 4], [-26, 36, -176, 0xb7a0ff, 0xffe3ef, 0x8fe8d0, 1.2, 1], [24, 46, -236, 0xff9ac4, 0xfff1dc, 0x8fdcff, 1.1, 3]])
    b.object(b.mesh(balloon(c1, c2, c3).scale(s, s, s), 'std', false), (dt, t, g, o) => { o.position.set(x + Math.sin(t * 0.17 + ph) * 3, y + Math.sin(t * 0.4 + ph) * 1.2, z + Math.cos(t * 0.13 + ph) * 3); o.rotation.y = t * 0.08 + ph; });
}
/** 종이학 편대: 큰 원을 그리며 날갯짓 */
function cranes(b) {
  const cols = [0xffffff, 0xffd0e4, 0xcfe4ff, 0xfff0c0];
  for (let i = 0; i < 8; i++) {
    const flock = i < 4 ? [0, 9, 4, 30] : [2, 24, -96, 34], k = i % 4;
    smallObject(b, b.mesh(paperCrane(cols[k]), 'std', false), (dt, t, g, o) => { const a = t * 0.16 + (i < 4 ? 0 : 2) - k * 0.13, r = flock[3] + (k % 2) * 3; o.position.set(flock[0] + Math.cos(a) * r, flock[1] + Math.sin(t * 0.7 + k) * 1.1 + k * 0.5, flock[2] + Math.sin(a) * r); o.rotation.y = -a; o.scale.set(1.2, 1.2 * Math.sin(t * 5 + k), 1.2); });
  }
}
/** 가끔 하늘을 긋는 별똥별 */
function shootingStars(b) {
  const g = new THREE.Group(), head = glowSprite(0xfff3c0, 9, 0.9), geo = LP.paint(new THREE.ConeGeometry(0.55, 26, 5).rotateX(Math.PI / 2).translate(0, 0, 13), 0xfff0c8), tail = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffe9c0, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })), R = LP.rng(9), v = V(0, 0, 0); let life = 0, wait = 2;
  g.add(head, tail); b.object(g, (dt) => {
    if (life > 0) { life -= dt; g.position.addScaledVector(v, dt); g.scale.setScalar(Math.max(0.01, Math.sin(Math.min(1, life / 1.6) * Math.PI))); return; }
    g.visible = false; if ((wait -= dt) > 0) return; wait = 3 + R() * 5; life = 1.6; g.visible = true; const p = b.game.player.pos; g.position.set(p.x + R.range(-110, 110), p.y + R.range(16, 40), p.z - R.range(120, 170)); v.set(R.pick([-1, 1]) * 80, -22, 10); g.lookAt(g.position.clone().sub(v));
  });
}
/** 길에서 벗어난 허공을 채우는 작은 떠돌이 섬들 */
function driftIsles(b) {
  const deco = [ // x, y, z, r, 종류
    [-30, -7, 26, 6, 'tree'], [30, -12, -16, 7, 'cotton'], [-46, -4, -14, 5, 'donut'], [22, -6, -34, 4, 'wheel'], [-30, 4, -62, 4.5, 'cotton'], [58, 2, -50, 7, 'tree'], [-66, 4, -62, 6, 'wheel'],
    [-22, 2, -118, 5, 'donut'], [30, 4, -122, 6, 'cotton'], [70, 8, -122, 7, 'tree'], [-58, 6, -130, 6, 'tree'], [-26, 24, -214, 5, 'cotton'], [26, 30, -206, 5, 'wheel'], [-24, 34, -250, 6, 'tree'], [22, 36, -262, 5, 'cotton'],
  ];
  const wheels = [];
  deco.forEach(([x, y, z, r, kind], i) => {
    isle(b, { x, y, z, r, seed: 40 + i, h: r * 1.2, top: [0xdcb8f5, 0xffc9dd, 0xbfe6e4][i % 3], lip: 0xffe9f2, side: 0xc79ee8, bottom: 0x8f74d4, puffs: 0.8 });
    if (kind === 'tree') { b.prop(starTree({ h: r * 1.1, seed: i }), { x, z }, { collide: false }); b.prop(starTree({ h: r * 0.65, seed: i + 5, leaf: 0xffb0d4 }), { x: x + r * 0.5, z: z + r * 0.35 }, { collide: false }); }
    if (kind === 'cotton') { b.prop(cottonTree({ h: r * 1.25, r: r * 0.42, seed: i, color: i % 2 ? 0x52b6ff : 0xff8fc4 }), { x, z }, { collide: false }); b.prop(cottonTree({ h: r * 0.7, r: r * 0.26, seed: i + 3, color: 0xb98bff }), { x: x - r * 0.5, z: z + r * 0.3 }, { collide: false }); }
    if (kind === 'donut') b.prop(donut({ R: r * 0.55, t: r * 0.22, icing: i % 2 ? 0xffd27a : 0xb79dff }).rotateX(Math.PI / 2 - 0.2), { x, z, dy: r * 0.5, ry: 0.4 }, { collide: false });
    if (kind === 'wheel') { b.prop(LP.cyl(0.12, 0.16, r * 1.1, 6, 0xfff2e2), { x, z }, { collide: false }); wheels.push([x, y + r * 1.1, z + 0.25, r * 0.55]); }
  });
  for (const [x, y, z, r] of wheels) { const m = b.mesh(pinwheel(undefined, r)); m.position.set(x, y, z); smallObject(b, m, (dt, t, g, o) => { o.rotation.z = t * 1.3; }); }
}
/** 별나라 뒤편의 부서진 대무지개. 별등이 모두 켜지면 가운데가 이어진다 */
function brokenRainbow(b) {
  const a = V(-120, -34, -286), c = V(118, -34, -298), g = rainbowArc(a, c, 118, 15, 40), n = g.attributes.position.count, seg = n / 40;
  const slice = (i0, i1) => { const q = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) q.setAttribute(k, new THREE.BufferAttribute(g.attributes[k].array.slice(i0 * seg * 3, i1 * seg * 3), 3)); return q; };
  for (const [i0, i1] of [[0, 13], [28, 40]]) b.add(slice(i0, i1), { mat: 'softglow', collide: false });
  return slice(13, 28);
}
/** 바깥 풍경 한꺼번에. 반환: {missing: 나중에 이어질 무지개 조각(지오메트리), sea: 구름 바다 재질} */
export function backdrop(b) { celestials(b); driftIsles(b); balloons(b); cranes(b); shootingStars(b); return { missing: brokenRainbow(b), sea: cloudSea(b) }; }
