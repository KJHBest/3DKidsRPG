// 황금 사막: 사구 캠프 → 오아시스 → 쌍둥이 스핑크스 협곡 → 모래 폭포 유적 → 얼음 계단 → 화로 광장 → 피라미드 보물의 방
import * as THREE from 'three';
import * as P from './desert/props.js';
import * as S from './desert/scenery.js';
import { height, color, centerX, floorY, halfW, LAKE, POOL, CLIFFS, edge } from './desert/layout.js';

const { C } = P;
let slabs = {}; // 자동 주행이 기다릴 움직이는 발판들
const HALL = { z0: -296, zc: -336, y: 20 }; // 피라미드 정면 / 중심 / 바닥
const TAU = Math.PI * 2;

// ───────────────────────── 지형과 경계 ─────────────────────────
function buildLand(b) {
  b.terrain({ x: 0, z: -170, w: 132, d: 472, seg: 2, height, color, jitter: 0.04 });
  // 바깥 사막: 플레이 구역은 비워 두고 겹쳐 이어 붙인 성긴 지형 → 지평선까지 사구가 이어진다
  b.terrain({ x: 0, z: -170, w: 720, d: 900, seg: 20, collide: false, cast: false, jitter: 0.03, height: (x, z) => (Math.abs(x) < 54 && z < 46 && z > -386 ? null : height(x, z)), color: (x, y, z, s, r) => (s > 0.42 ? 0xdd9a7c : s > 0.12 ? 0xf2bb76 : r < 0.5 ? 0xf9ca80 : 0xfdd592) });
  b.liquid({ type: 'water', x: 0, z: LAKE.z, w: 52, d: 42, y: LAKE.y, shallow: 0x7ff0dc, deep: 0x178fa8, flow: [0.12, 0.08], wave: 0.09 });
  b.liquid({ type: 'water', x: 5, z: (POOL.z0 + POOL.z1) / 2 - 0.6, w: 46, d: 17.4, y: POOL.y, shallow: 0x86f2e4, deep: 0x1c98b8, flow: [0.05, 0.3], wave: 0.06 });
}
/** 보이지 않는 경계: 절벽 위쪽을 통째로 막아 넘어가거나 앞질러 갈 수 없다 */
function buildBounds(b) {
  const solid = (x0, x1, z0, z1, y0) => b.wall((x0 + x1) / 2, y0, (z0 + z1) / 2, Math.abs(x1 - x0), 70, Math.abs(z1 - z0));
  for (let z = -50; z > -296; z -= 6) {
    const m = z - 3, y = Math.min(floorY(z), floorY(z - 6)) + 8.4, w = Math.max(halfW(z), halfW(z - 6)), cx = centerX(m); solid(-70, cx - w - 4.5, z, z - 6, y);
    const nook = (m < -144 && m > -168) || (m < -238 && m > -254); solid(nook ? 47 : cx + w + 4.5, 70, z, z - 6, nook ? 0 : y);
  }
  solid(14, 60, -143, -145, 11); solid(14, 60, -167, -169, 11);
  solid(-66, -30, 60, -50, -5); solid(46, 70, 60, -50, -5); solid(-66, 70, 53, 56, -5); // 캠프 둘레
  solid(-66, -21, -48.5, -51, -5); solid(21, 66, -48.5, -51, -5); // 캠프 ↔ 오아시스 절벽 어깨
  solid(-70, -3.6, HALL.z0 - 0.4, HALL.z0 - 3, HALL.y); solid(3.6, 70, HALL.z0 - 0.4, HALL.z0 - 3, HALL.y); // 피라미드 겉면은 오를 수 없다
  solid(-20, -13.2, -311, -353, HALL.y + 6); solid(13.2, 20, -311, -353, HALL.y + 6); solid(-20, 20, -352, -355, HALL.y + 6);
}
/** 길을 감싸는 층암 절벽. 지형의 격자 절벽 앞에 세워 실루엣을 다듬는다 */
function buildCliffs(b) {
  const wall = (o) => { const w = P.strataWall(o); b.add(w.geo, { collider: w.collider }); }, ground = (x, z, nx, nz) => (x > 18.5 && Math.abs(z + 246) < 5 ? 7.2 : height(x - nx * 1.6, z - nz * 1.6) - 1.2), /* 물길 동굴은 지층을 수평으로 */ ridge = (x, z, nx, nz) => height(x + nx * 7.5, z + nz * 7.5) + 0.5, capY = (x, y, z) => height(x, z) - 0.4;
  CLIFFS.forEach(({ side, pts }, i) => wall({ pts, side, seed: i + 2, bottom: ground, top: (x, z, nx, nz) => Math.max(ridge(x, z, nx, nz), floorY(z) + (side < 0 ? 9 : 13.5)), capY }));
  for (const s of [-1, 1]) wall({ pts: edge(s, -170, -224.5, 0.4), side: s, seed: 12 + s, layers: 13, lean: 0.06, gap: 4, bottom: () => -37, top: ridge, capY });
  wall({ pts: [[-22, -173.2], [22, -173.2]], side: 1, seed: 21, layers: 9, lean: 0.05, cap: 1.6, bottom: () => -37, top: () => 6.02 }); wall({ pts: [[-22, -220.8], [22, -220.8]], side: -1, seed: 24, layers: 10, lean: 0.05, cap: 1.6, bottom: () => -37, top: () => 11.52 });
}
/** 절벽 발치에 기대 선 바위와 먼 바위 탑 */
function buildRocks(b) {
  const R = b.LP.rng(77); let i = 0;
  for (let z = -54; z > -290; z -= R.range(13, 20)) for (const s of [-1, 1]) {
    if ((z < -98 && z > -172) || (z < -172 && z > -226) || (s > 0 && z < -236 && z > -254)) continue; const r = R.range(2, 3.4), x = centerX(z) + s * (halfW(z) - r * 0.2); i++;
    b.add(b.LP.place(P.mesa({ r, h: R.range(2.4, 5), seed: i }), { x, y: floorY(z) - 0.6, z, ry: R() * TAU }));
  }
  // 멀리 보이는 거대한 바위 탑 (원경)
  for (const [x, z, r, h, s] of [[-78, -46, 17, 34, 3], [88, -20, 20, 44, 5], [-96, -150, 22, 52, 7], [84, -128, 16, 46, 2], [-80, -250, 18, 58, 9], [92, -238, 22, 62, 4], [-150, -70, 26, 50, 6], [150, -100, 30, 66, 8], [-130, -330, 30, 80, 10], [125, -340, 28, 72, 11], [40, 92, 14, 30, 12], [-52, 88, 18, 36, 13]]) b.add(b.LP.place(P.mesa({ r, h, seed: s, seg: 11, taper: 0.3 }), { x, y: height(x, z) - 6, z }), { collide: false, cast: false });
  for (const [x, z, s] of [[-170, -260, 1.5], [190, -300, 2.1], [-210, -420, 2.4]]) b.add(b.LP.paint(new THREE.ConeGeometry(34 * s, 40 * s, 4, 5).rotateY(0.6).translate(x, 12, z), 0xe7ab6d, { jitter: 0.05 }), { collide: false, cast: false });
}
/** 옛 포장길: 줄 맞춰 깐 돌판이 군데군데 사라지고 비뚤어졌다. [x0, x1, z0, z1, 남은 비율, 길을 따라 휘는가] */
function buildPaving(b) {
  const { LP } = b, R = LP.rng(55), pts = [], g = 1.62;
  for (const [x0, x1, z0, z1, keep, bend] of [[-5, 5, -94, -108, 0.62], [-4, 4, -115, -130, 0.6], [-3.2, 3.2, -146, -171, 0.45, 1], [-8, 8, -223, -235, 0.6], [-4.2, 4.2, -258, -294, 0.92], [-23, -9.5, -258, -278, 0.3], [9.5, 23, -274, -290, 0.35]])
    for (let z = z0; z > z1; z -= g) for (let x = x0; x <= x1; x += g) { if (R() > keep) continue; const px = x + (bend ? centerX(z) : 0) + R.range(-0.06, 0.06), y = b.heightAt(px, z); if (y == null) continue; const k = R(); pts.push({ x: px, z, y: y - 0.13 + R() * 0.06, ry: R.range(-0.07, 0.07), rx: R.range(-0.03, 0.03), s: R.range(0.94, 1.02), color: k < 0.12 ? 0x86cfc0 : k < 0.55 ? 0xffe9c0 : 0xf0cf9c }); }
  b.scatter(LP.bevelBox(1.5, 0.2, 1.5, 0.07, 0xffffff, { jitter: 0.05 }), pts, { tint: true });
}

// ───────────────────────── ① 사구 능선과 상인 캠프 ─────────────────────────
function buildCamp(b) {
  const { LP } = b, put = (g, x, z, o = {}, m) => b.prop(g, { x, z, ...o }, m);
  const tents = [[-15, -25, 4.6, 6.6, 1.05, C.ruby, C.cream, 16], [10, -15.5, 3.5, 5.2, -0.95, C.teal, C.cream, 14], [10.5, -36, 3.2, 4.8, -1.3, C.gold, C.cream, 12]];
  tents.forEach(([x, z, r, h, ry, a, c, seg], i) => { put(P.tent({ r, h, a, b: c, seg }), x, z, { ry, dy: -0.15 }); b.add(LP.place(P.pennant(2, i === 1 ? C.ruby : C.teal), { x, y: b.heightAt(x, z) + h + 0.3, z }), { mat: 'foliage' }); });
  const st = P.stall({ w: 4.4, a: C.teal, seed: 2 }), st2 = P.stall({ w: 3.6, a: C.ruby, seed: 4 }); for (const [s, x, z, ry] of [[st, 9.5, -25.5, -Math.PI / 2], [st2, -14, -35.5, 0.9]]) { put(s.std, x, z, { ry }); put(s.cloth, x, z, { ry }, { mat: 'foliage' }); }
  for (const [x, z, ry, w, d, a, bb, c] of [[-8.2, -25.6, 1.05, 3.8, 5, C.ruby, C.gold, C.teal], [4.4, -18.5, -0.8, 2.6, 3.6, C.teal, C.cream, C.ruby], [6.2, -33, 0.3, 2.4, 3.4, C.violet, C.gold, C.cream], [-18, -10.5, 0.9, 2.6, 3.6, C.gold, C.ruby, C.teal]]) put(P.carpet(w, d, a, bb, c), x, z, { ry, dy: 0.12 }, { collide: false });
  put(P.campfire(), -8.6, -18.4, { dy: 0.05 }, { collide: false }); b.wall(-8.6, b.heightAt(-8.6, -18.4), -18.4, 1.5, 1, 1.5);
  [[-12.4, -20.2, 1], [6.2, -21, 3], [12.5, -30, 2], [-10.2, -31, 4], [7.4, -38.5, 5], [-19.5, -18, 6]].forEach(([x, z, s]) => put(P.potCluster(s), x, z, { ry: s }));
  S.camel(b, { x: -13.5, z: -14, ry: 1.0, s: 1.25 }); S.camel(b, { x: 8.6, z: -7, ry: -1.6, s: 1.15 }, { color: 0xf0c48a, hi: 0xffecc4, rug: C.teal }); S.camel(b, { x: -10, z: -39.5, ry: 2.3, s: 0.85 }, { color: 0xd98d5a, hi: 0xffc490, rug: C.violet });
  // 천막 사이 등불 줄
  for (const [x0, z0, y0, x1, z1, y1] of [[-13, -23, 6.2, 8.2, -16.5, 5.6], [-13, -27, 6.4, 8.4, -35, 5.4]]) { const base = 2.2, L = (t) => [LP.lerp(x0, x1, t), base + LP.lerp(y0, y1, t) - Math.sin(t * Math.PI) * 1.1, LP.lerp(z0, z1, t)]; b.add(P.limb([0, 0.25, 0.5, 0.75, 1].map(L), 0.035, 0.035, C.woodLo, { n: 14, seg: 3 }), { collide: false }); for (let i = 1; i < 9; i++) { if (i === 4 || i === 5) continue; /* 길 한가운데는 비워 카메라를 가리지 않게 */ const [x, y, z] = L(i / 9); b.add(LP.place(P.lantern([C.ruby, C.teal, 0xff8a5c][i % 3]), { x, y: y - 0.34, z, s: 1.15 }), { collide: false }); } }
  // 길 위를 넘는 고래 뼈 아치와 사구의 선인장
  b.add(LP.place(P.ribs({ n: 5, w: 8.5, h: 9.5, gap: 3.6 }), { x: 4, y: height(4, 8) - 1.4, z: 16, ry: 0.32, rx: -0.1 }));
  [[18, 22, 1, 3.6], [-9, 18, 2, 4.2], [21, 2, 3, 3], [-17, 0, 4, 3.8], [24, -24, 5, 4.4], [-27, -34, 6, 3.4], [22, -41, 7, 3], [-24, -8, 8, 2.6], [20, 34, 9, 3]].forEach(([x, z, s, h]) => put(P.cactus({ h, seed: s, color: s % 2 ? 0x3f9a6b : 0x4a9a58 }), x, z, { ry: s * 1.3, dy: -0.1 }));
  [[1, 25, 1], [16, 13, 2], [-7, 6, 3], [12, -3, 4], [-20, -40, 5], [18, -8, 6]].forEach(([x, z, s]) => put(P.barrelCactus(s), x, z, { ry: s, dy: -0.05 }));
  put(P.guardian({ seed: 5 }), 19, 9, { ry: -0.7, rz: 0.32, s: 1.9, dy: -1.6 }); // 모래에 파묻힌 옛 석상
  [[25, 25, 3.4, 6], [-14, 27, 3.4, 6], [-23, 8, 4, 8], [31, -10, 5, 9], [-28, -22, 4.6, 8], [28, -36, 5, 10]].forEach(([x, z, r, h], i) => put(P.mesa({ r, h, seed: i + 20 }), x, z, { dy: -0.8 }));
  b.scatter(LP.rock(0.32, C.stoneHi, { seed: 5 }), b.randomPoints([-26, -48, 26, 40], 70, { ok: (x, z) => Math.abs(x - centerX(z)) > 5, seed: 8, scale: [0.5, 1.8] }), {});
  b.grass({ area: [-24, -48, 24, 40], count: 260, h: 0.7, color: 0xb58a3c, tip: 0xf2d27a, seed: 31, ok: (x, z) => Math.abs(x - centerX(z)) > 5 });
}
// ───────────────────────── ② 야자수 오아시스 ─────────────────────────
function buildOasis(b) {
  const { LP } = b;
  [[-17, -56, 8, 2, 0.4], [-19.5, -63, 9.5, 3, 0.1], [17.5, -57, 7.5, 1.8, 2.6], [20, -65, 9, 2.6, 3], [12.4, -70.6, 7, 2.4, 3.6], [-19, -83, 8.4, 2.6, -0.2], [-15.5, -90, 7, 2, 0.6], [17.5, -88, 8.6, 2.2, 2.8], [14.5, -53, 6, 1.6, 2], [-13.5, -52, 6.4, 1.4, 0.8]].forEach(([x, z, h, lean, ry], i) => {
    const p = P.datePalm({ h, lean, seed: i + 1, len: 3 + (i % 3) * 0.4 }), at = { x, z, ry, dy: -0.25 }; b.prop(p.trunk, at, { collide: false }); b.prop(p.leaves, at, { mat: 'foliage' }); b.wall(x, b.heightAt(x, z) - 0.3, z, 0.6, 5, 0.6);
  });
  [[-13, -57], [-19, -70], [18.5, -73], [14, -84.5], [-15, -86], [7, -55.4], [-7, -89.4]].forEach(([x, z], i) => b.prop(P.reeds(i + 1), { x, z, ry: i, s: 1.1 }, { mat: 'foliage' }));
  [[-11, -62, 1], [-14.5, -74, 1], [6, -61, 0], [-10, -80, 1], [8, -82, 1], [15.5, -78, 0], [3.5, -66.5, 1]].forEach(([x, z, f], i) => { const m = b.mesh(P.lotus(i + 1, !!f), 'std', false); m.scale.setScalar(1.25); b.object(m, (dt, t) => { m.position.set(x, LAKE.y + 0.12 + Math.sin(t * 1.3 + i) * 0.05, z); m.rotation.y = Math.sin(t * 0.3 + i) * 0.2; }); });
  b.prop(P.guardian({ seed: 9 }), { x: -8.5, y: -2.6, z: -70, ry: 0.5, rz: -0.24, rx: -0.12, s: 2.2 }); // 물에 잠긴 석상
  b.prop(P.column({ h: 5, r: 0.8, broken: true, seed: 3 }), { x: -13.5, y: -2.2, z: -66, rz: 0.16 }); b.prop(P.column({ h: 6, r: 0.8, broken: true, seed: 4 }), { x: 9.5, y: -2.4, z: -87, rz: -0.1 });
  S.leapingFish(b, [[-4, -64, 1.2, 0xff8a4a], [5, -76, -1.4, 0xff5f7a], [-12, -79, 0.6, 0xffc23c], [2, -84, 2.4, 0xff8a4a]], LAKE.y);
  b.grass({ area: [-22, -96, 22, -49], count: 2300, h: 0.55, color: 0x6fa24a, tip: 0xdce27c, seed: 12, ok: (x, z, y) => y > 0.95 && y < 2.6 && Math.abs(x) > 3 });
  b.scatter(LP.flower({ color: 0xff7d9c, h: 0.5 }), b.randomPoints([-20, -95, 20, -50], 26, { ok: (x, z, y) => y > 0.95 && y < 2.2 && Math.abs(x) > 5, seed: 3, scale: [0.9, 1.5] }));
}
// ───────────────────────── ③ 쌍둥이 스핑크스와 협곡 ─────────────────────────
function buildSphinxGate(b) {
  const { LP } = b, col = P.sphinxCollider(), y = 1.3;
  for (const s of [-1, 1]) { const at = { x: s * 13, y, z: -112 }; b.add(LP.place(P.sphinx({ sleepy: s < 0, seed: 2 + s }), at), { collider: LP.place(col.clone(), at) }); }
  for (const s of [-1, 1]) { b.prop(P.guardian({ seed: 3 + s }), { x: s * 9.4, z: -95.5, ry: -s * 0.25, s: 1.15 }); b.prop(P.potCluster(6 + s), { x: s * 9.8, z: -101 }); }
  // 협곡: 가로지르는 깃발 줄, 샛길 표시
  for (const [z, c, d] of [[-146, C.ruby, C.gold], [-161, C.teal, C.cream]]) { const cx = centerX(z), yy = floorY(z) + 9.4; b.add(P.limb([[cx - 9, yy + 1.4, z], [cx, yy, z], [cx + 9, yy + 1.4, z]], 0.07, 0.07, C.woodLo, { n: 8, seg: 4 }), { collide: false }); for (let i = -2; i <= 2; i++) b.add(LP.place(P.banner(1.25, 1.7 + (i % 2 ? 0 : 0.7), i % 2 ? c : d, i % 2 ? d : c), { x: cx + i * 1.9, y: yy + Math.abs(i) * 0.24, z }), { mat: 'foliage' }); }
  for (const s of [-1, 1]) b.prop(P.guardian({ seed: 8 + s }), { x: 12.2, z: -156 + s * 3.4, ry: -Math.PI / 2, s: 0.72 });
  // 비밀 무덤
  for (const [a, h, br] of [[0.5, 5, 0], [1.5, 3.2, 1], [2.6, 5, 0], [-0.5, 5, 0], [-1.5, 3.6, 1], [-2.6, 5, 0]]) b.prop(P.column({ h, r: 0.6, broken: !!br, seed: h * 3 }), { x: 35 + Math.cos(a) * 5.8, z: -156 + Math.sin(a) * 5.8 });
  b.prop(LP.merge([LP.cyl(2, 2.3, 0.5, 10, C.stone, { up: C.stoneHi }), LP.cyl(1.4, 1.6, 0.45, 10, C.teal, { up: C.sandHi }).translate(0, 0.5, 0)]), { x: 36, z: -156 }); b.prop(P.treasure({ r: 1.5, seed: 4 }), { x: 39, z: -159.2 }); b.prop(P.potCluster(3), { x: 31.5, z: -160.4 });
}
// ───────────────────────── ④ 모래 폭포 유적 ─────────────────────────
function buildChasm(b) {
  const { LP } = b;
  [[-2.5, 6.3, -176.8, 1.7, C.teal], [1.6, 7, -181.4, 1.7, C.ruby], [-2, 7.7, -186, 1.8, C.teal]].forEach(([x, y, z, r, crown], i) => b.add(LP.place(P.pillarStep({ r, depth: 34, seed: i + 1, crown }), { x, y, z })));
  b.island({ x: 0, y: 8.5, z: -203.6, rx: 7.2, rz: 6.2, h: 15, seed: 5, top: 0xf8d08c, side: 0xe39a5e, bottom: 0x9a5a56 });
  for (const [x, z, h, br] of [[5, -200.4, 4.6, 1], [5.6, -206, 6, 0], [-4.6, -207.2, 3, 1]]) b.prop(P.column({ h, r: 0.75, broken: !!br, seed: h * 7 }), { x, y: 8.45, z });
  // 별로 가는 디딤돌
  b.add(LP.place(P.pillarStep({ r: 1.5, depth: 36, seed: 6, crown: C.gold }), { x: -9.6, y: 9.8, z: -201 })); b.add(LP.place(P.pillarStep({ r: 1.8, depth: 40, seed: 8, crown: C.ruby }), { x: -17, y: 13.2, z: -200.4 }));
  slabs.star = b.movingPlatform({ path: [[-13.4, 11.4, -207], [-13.4, 11.4, -202.6]], speed: 1.6, geo: P.slab(3, 3), glow: 0x7ff0dc });
  slabs.carpet = b.movingPlatform({ path: [[-2, 7.8, -190.6], [-0.5, 8.5, -195.3]], speed: 2.4, wait: 1.4, geo: P.flyingCarpet(3.4, 4.2), glow: 0xff9ab0 });
  slabs.lift = b.movingPlatform({ path: [[0, 8.5, -212.2], [0, 11.5, -218.6]], speed: 2.4, wait: 1.4, geo: P.slab(3.8, 3.6), glow: 0x7ff0dc });
  // 배경 기둥 숲과 모래 폭포
  [[11, 3, -180, 1.4], [14, 12, -190, 1.8], [12, 5, -199, 1.2], [9, 14.5, -214.5, 1.5], [-9, 3, -182, 1.3], [-14, 7, -189, 1.6], [-9, 12.5, -215, 1.4], [15.5, 9, -208, 1.5]].forEach(([x, y, z, r], i) => b.add(LP.place(P.pillarStep({ r, depth: 44, seed: i + 30, crown: i % 2 ? C.teal : C.gold }), { x, y, z, rz: (i % 3 - 1) * 0.05 })));
  S.falls(b, [{ x: -18.4, z: -181, y0: 15, y1: -34, w: 6, ry: Math.PI / 2 }, { x: -18.4, z: -195.5, y0: 16.5, y1: -34, w: 8, ry: Math.PI / 2 }, { x: -18.4, z: -213, y0: 19, y1: -34, w: 5, ry: Math.PI / 2 }, { x: 18.4, z: -178.5, y0: 20, y1: -34, w: 5, ry: -Math.PI / 2 }, { x: 18.4, z: -192, y0: 22, y1: -34, w: 9, ry: -Math.PI / 2 }, { x: 18.4, z: -211, y0: 25, y1: -34, w: 7, ry: -Math.PI / 2 }]);
  S.floatingRuins(b, [[8, 17, -186, 1], [-12, 21, -196, 1.3], [11.5, 22, -203, 0.9], [-7, 24, -212, 0.8], [3, 27, -194, 0.7]]);
  for (const s of [-1, 1]) { b.prop(P.column({ h: 7.5, r: 1.05, seed: 4 + s, broken: s > 0 }), { x: s * 7.2, z: -169.4 }); b.prop(P.column({ h: 8, r: 1.1, seed: 9 + s, broken: s < 0 }), { x: s * 8.5, z: -224.6 }); }
}
// ───────────────────────── ⑤ 얼음 분수 계단 ─────────────────────────
function buildFountains(b) {
  const { LP } = b, wallZ = -252.6, base = 8;
  b.add(P.block(-17.6, 17.6, wallZ, -258, base, 12.08, { cell: 2.6, row: 1.5, seed: 3 }));
  b.add(P.block(-17.8, 17.8, wallZ + 0.45, wallZ + 0.1, 18.5, 0.75, { cell: 1.6, row: 0.8, colors: [C.teal, C.tealLo], top: C.teal, seed: 5 }), { collide: false }); b.add(P.block(-17.8, 17.8, wallZ + 0.3, wallZ + 0.1, 17.95, 0.3, { colors: [C.gold, C.goldHi], seed: 6 }), { collide: false });
  for (const x of [-16, -7.2, 7.2, 16]) b.add(LP.place(P.column({ h: 12.4, r: 0.95, seed: x + 20 }), { x, y: base, z: wallZ + 0.7 }));
  for (const s of [-1, 1]) { b.add(LP.place(P.guardian({ seed: 4 }), { x: s * 11.6, y: 14.2, z: wallZ + 0.5, s: 0.95 })); b.add(LP.place(LP.bevelBox(3.4, 0.6, 2, 0.1, C.stoneLo), { x: s * 11.6, y: 13.65, z: wallZ + 0.7 })); }
  S.falls(b, [-1, 1].map((s) => ({ x: s * 11.6, z: wallZ + 1.75, y0: 14.2, y1: 10.8, w: 1.9, bow: 0.8 })), { a: 0xf4ffff, b: 0x5fd8e0, speed: 2.2 });
  for (let i = 0; i < 7; i++) if (Math.abs(i - 3) < 2) b.add(LP.place(P.glyph([3, 2, 0][i - 2] ?? 1, 1.9), { x: (i - 3) * 3.1, y: 15.9, z: wallZ + 0.02 }), { collide: false });
  b.geyser({ x: -4.6, y: POOL.y, z: -241.4, h: 2.2, r: 1.3, color: C.stoneHi }); b.geyser({ x: 0, y: POOL.y, z: -245, h: 4.5, r: 1.3, color: C.stoneHi }); b.geyser({ x: 3.7, y: POOL.y, z: -249, h: 6.8, r: 1.3, color: C.stoneHi });
  for (const [x, z] of [[-4.6, -241.4], [0, -245], [3.7, -249], [22.4, -246]]) b.add(LP.cyl(1.9, 2.2, 2.7, 9, C.stone, { up: C.tealHi }).translate(x, 8.2, z));
  b.geyser({ x: 22.4, y: POOL.y, z: -246, h: 3.7, r: 1.3, color: C.gold }); // 물길 끝 별로 가는 분수
  b.add(P.block(26.8, 31, -241.6, -250.4, 8, 9.05, { cell: 2, row: 1.3, seed: 8 }));
  for (const s of [-1, 1]) b.add(LP.place(P.column({ h: 6.4, r: 0.6, seed: 5 + s }), { x: 17, y: 9.4, z: -246 + s * 4.4 }));
  [[-13, -230, 6.6, 0.3], [13.5, -229, 7.4, 2.8]].forEach(([x, z, h, ry], i) => { const p = P.datePalm({ h, seed: 20 + i }), at = { x, z, ry, dy: -0.2 }; b.prop(p.trunk, at, { collide: false }); b.prop(p.leaves, at, { mat: 'foliage' }); b.wall(x, 11, z, 0.6, 5, 0.6); });
  [[-11, -239.5, 1], [11, -240, 2], [-12.5, -247, 3], [9.5, -246.5, 4]].forEach(([x, z, s]) => b.add(LP.place(P.lotus(s), { x, y: POOL.y + 0.16, z, s: 1.2 }), { collide: false }));
  b.prop(P.potCluster(8), { x: -9.5, z: -227.5 }); b.prop(P.potCluster(9), { x: 10, z: -233 });
}
// ───────────────────────── ⑥ 화로 광장 ─────────────────────────
function buildPlaza(b) {
  const { LP } = b, y = 20;
  for (const s of [-1, 1]) for (const z of [-272, -281.5]) b.prop(P.obelisk({ h: 8.5, seed: (z + 300 | 0) + s }), { x: s * 7.6, y, z });
  for (const s of [-1, 1]) b.prop(P.guardian({ seed: 7 + s, gold: true }), { x: s * 7.6, y, z: -291.5, s: 1.35 });
  // 화로 1: 낮은 단 위 / 화로 2: 높은 단(계단식 점프) / 화로 3: 덤불에 막힌 무덤
  b.add(LP.bevelBox(4.4, 0.5, 4.4, 0.1, C.stone, { up: C.stoneHi }).translate(-17, y - 0.1, -270)); b.brazier({ x: -17, y: y + 0.4, z: -270, link: 'pyramid', color: C.teal });
  for (const [x, z, h, w] of [[13.5, -262.5, 1.6, 3.4], [18.4, -265.6, 3.2, 3.4], [18.6, -271.6, 4.8, 4.8]]) { b.add(P.block(x - w / 2, x + w / 2, z + w / 2, z - w / 2, y - 0.5, h + 0.5, { cell: 1.7, row: 0.9, seed: h * 10 })); b.add(LP.box(w + 0.16, 0.3, w + 0.16, C.teal).translate(x, y + h - 0.55, z), { collide: false }); }
  b.brazier({ x: 18.6, y: y + 4.8, z: -271.6, link: 'pyramid', color: C.teal });
  const wall = (x0, x1, z0, z1, h, s) => b.add(P.block(x0, x1, z0, z1, y - 0.5, h, { cell: 1.8, row: 1.1, seed: s }));
  wall(-24, -22.6, -280, -292.4, 7.4, 1); wall(-22.6, -14, -280, -281.6, 7.2, 2); wall(-22.6, -14, -290.8, -292.4, 7.2, 3); for (const z of [-281.2, -291.2]) b.prop(P.column({ h: 7.6, r: 0.75, seed: 12 }), { x: -13.6, y, z }); b.add(LP.place(LP.bevelBox(1.2, 0.8, 12.6, 0.15, C.stoneHi), { x: -13.6, y: y + 7.6, z: -286.2 }), { collide: false });
  const inner = b.brazier({ x: -19.4, y, z: -286.2, link: 'pyramid', color: C.teal }); inner.reacts = []; // 덤불을 태우기 전에는 벽 너머 불꽃이 닿지 않게
  b.vines({ x: -14.2, y, z: -286.2, ry: Math.PI / 2, w: 7.6, h: 5, blockW: 9.4, onOpen: () => (inner.reacts = ['fire']) });
  [[-20.4, -283.2, 1], [21, -284, 2], [23.5, -261, 3], [-23, -262, 4]].forEach(([x, z, s]) => b.prop(P.potCluster(s), { x, y, z, ry: s }));
  b.add(LP.place(P.column({ h: 7, r: 0.9, broken: true, seed: 6 }), { x: 13.5, y: y + 0.8, z: -288.5, rz: Math.PI / 2 - 0.04, ry: 0.5 })); b.prop(P.column({ h: 5, r: 0.9, broken: true, seed: 7 }), { x: 21, y, z: -291 }); b.prop(P.column({ h: 3.4, r: 0.9, broken: true, seed: 8 }), { x: 14.8, y, z: -293 });
  [[-24.5, -274, 7, 0.2], [25, -278, 8, 3], [-22, -297, 0, 0]].slice(0, 2).forEach(([x, z, h, ry], i) => { const p = P.datePalm({ h, seed: 30 + i }), at = { x, z, ry, y: y - 0.2 }; b.prop(p.trunk, at, { collide: false }); b.prop(p.leaves, at, { mat: 'foliage' }); });
  b.door({ x: 0, y, z: HALL.z0 - 1, id: 'pyramid', needs: 3, w: 7, h: 7.4, blockW: 9, blockH: 40, color: 0x2a8f92, trim: C.gold, hint: '화로 셋에 불을 붙이면 문이 열릴 거야!' });
}
// ───────────────────────── ⑦ 피라미드와 보물의 방 ─────────────────────────
function buildPyramid(b) {
  const { LP } = b, { zc, y } = HALL, outer = [40, 36.6, 33.2, 29.8, 26.4, 23], inX = [13, 14.6, 16.2, 17.8, 19.4, 20.6], hs = [0, 7, 10.6, 14.2, 17.8, 21.4, 25], slot = 3.5;
  for (let k = 0; k < 6; k++) { // 층마다 고리 모양: 정면은 좁은 틈, 가운데는 하늘이 보이는 방
    const o = outer[k], ix = inX[k], f = -312 + k * 1.1, bk = -352 - k * 1.1, h = hs[k + 1] - hs[k], y0 = y + hs[k], m = { cell: k ? 4 : 2.8, row: k ? 1.8 : 1.4, seed: k * 10 + 1 }, col = { collide: k < 2, cast: true };
    b.add(P.block(-o, -ix, zc + o, zc - o, y0, h, m), col); b.add(P.block(ix, o, zc + o, zc - o, y0, h, { ...m, seed: k * 10 + 2 }), col); if (zc + o > f) for (const s of [-1, 1]) b.add(P.block(s < 0 ? -ix : slot, s < 0 ? -slot : ix, zc + o, f, y0, h, { ...m, seed: k * 10 + 4 + s }), col); if (bk > zc - o) b.add(P.block(-ix, ix, bk, zc - o, y0, h, { ...m, seed: k * 10 + 6 }), col);
    const c = k % 2 ? C.gold : C.teal, in0 = zc + o > f ? slot : ix; for (const s of [-1, 1]) b.add(LP.box(o - in0, 0.5, 0.3, c).translate(s * (o + in0) / 2, y0 + h - 0.7, zc + o + 0.06), { collide: false, cast: false }); // 정면 띠 장식
  }
  // 정문: 거대한 기둥과 처마, 눈부신 문장
  for (const s of [-1, 1]) b.add(LP.place(P.column({ h: 10, r: 1.15, seed: 14 + s }), { x: s * 5.4, y, z: -294.6 }));
  b.add(LP.place(LP.bevelBox(15, 2, 3.4, 0.3, C.stoneHi, { jitter: 0.06 }), { y: y + 10, z: -295.2 }), { collide: false }); b.add(LP.box(15.2, 0.5, 3.6, C.teal).translate(0, y + 10.7, -295.2), { collide: false }); b.add(LP.place(LP.cyl(1.9, 1.9, 0.6, 14, C.goldHi), { y: y + 12, z: -293.6, rx: Math.PI / 2 }), { collide: false }); b.add(LP.place(LP.ico(1, 0, C.ruby), { y: y + 12, z: -293, ry: 0.4 }), { mat: 'softglow' });
  for (const s of [-1, 1]) b.add(P.tris([[s * 2, y + 12.9, -293.8], [s * 7.6, y + 14.6, -293.8], [s * 6.4, y + 12.6, -293.8], [s * 2, y + 12.9, -293.8], [s * 6.4, y + 12.6, -293.8], [s * 2, y + 11.4, -293.8]].map((p, i, a) => (s < 0 ? a[Math.floor(i / 3) * 3 + 2 - (i % 3)] : p)), C.gold), { collide: false }); // 날개 장식
  // 통로와 방 바닥: 붉은 융단과 청록 테두리
  b.add(LP.box(4.2, 0.08, 32, C.ruby, { jitter: 0.02 }).translate(0, y + 0.02, -312), { collide: false, cast: false }); for (const s of [-1, 1]) b.add(LP.box(0.3, 0.1, 32, C.gold).translate(s * 1.8, y + 0.03, -312), { collide: false, cast: false });
  // 계단(보이는 것은 단, 밟는 것은 경사면)과 포털 단
  const steps = [], n = 14, z0 = -328, z1 = -340, H = 8; for (let i = 0; i < n; i++) { const a = LP.lerp(z0, z1, i / n), q = H * (i + 1) / n; steps.push(LP.box(9, q, (z0 - z1) / n + 0.02, i % 2 ? C.stoneHi : 0xeebd84).translate(0, y, a - (z0 - z1) / n / 2), LP.box(3.4, 0.05, (z0 - z1) / n, C.ruby).translate(0, y + q, a - (z0 - z1) / n / 2)); }
  const ramp = LP.extrude([[0, 0], [z0 - z1 + 0.3, 0], [z0 - z1 + 0.3, H], [z0 - z1, H], [0, 0.35]].map(([u, v]) => [u, v]), 9, 0).rotateY(Math.PI / 2).translate(0, y, z0); b.add(LP.merge(steps), { collider: ramp });
  b.add(P.block(-10.5, 10.5, z1, -352.4, y, H, { cell: 2.2, row: 1.3, seed: 9 })); b.add(LP.box(21.2, 0.45, 0.3, C.teal).translate(0, y + H - 0.8, z1 + 0.06), { collide: false });
  for (const s of [-1, 1]) { b.add(P.block(s * 4.5, s * 5.7, z0 + 0.4, z1, y, 1.5, { cell: 1.6, row: 0.8, seed: 12 })); b.add(LP.place(P.guardian({ seed: 3, gold: true }), { x: s * 7.6, y: y + H, z: -349, ry: -s * 0.4, s: 1.25 })); b.add(LP.place(P.guardian({ seed: 5 }), { x: s * 10.6, y, z: -315.5, ry: -s * 0.8, s: 1.2 })); b.add(LP.place(P.column({ h: 7.4, r: 0.85, seed: 40 + s }), { x: s * 11.4, y, z: -321.5 })); }
  [[-9, -326.5, 3.1, 1], [9.2, -327.5, 3.4, 2], [-9.6, -333.5, 2.8, 3], [9.6, -335, 2.7, 4], [-8.4, -319.8, 1.7, 5], [8.2, -319.2, 1.5, 6], [-7.4, -342.4, 1.6, 7], [7.6, -342.6, 1.4, 8]].forEach(([x, z, r, s]) => b.add(LP.place(P.treasure({ r, seed: s }), { x, y: z < -341 ? y + H : y, z, ry: s })));
  // 벽 장식: 통로의 상형문자 줄과 방의 큰 깃발
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) b.add(LP.place(P.glyph([3, 0, 4, 1][i], 1.7, i % 2 ? C.tealLo : C.teal), { x: s * 3.46, y: y + 3.6, z: -300.6 - i * 3.1, ry: -s * Math.PI / 2 }), { collide: false }); b.add(LP.box(0.12, 0.35, 15.4, C.gold).translate(s * 3.46, y + 5.2, -304.2), { collide: false }); b.add(LP.box(0.12, 0.6, 15.4, C.teal).translate(s * 3.46, y + 1.3, -304.2), { collide: false });
    b.add(LP.box(0.16, 0.6, 40, C.teal).translate(s * 12.95, y + 5.9, -332), { collide: false }); b.add(LP.box(0.2, 0.22, 40, C.gold).translate(s * 12.95, y + 5.5, -332), { collide: false });
    for (const [z, c, d] of [[-318, C.ruby, C.gold], [-325, C.teal, C.gold], [-332, C.ruby, C.gold]]) b.add(LP.place(P.banner(2.2, 6.2, c, d), { x: s * 14.3, y: y + 12.6, z, ry: -s * Math.PI / 2 }), { mat: 'foliage' });
  }
  // 뒷벽의 황금 태양 문장
  const sun = [LP.place(LP.cyl(3, 3, 0.5, 18, C.goldHi), { rx: Math.PI / 2 })]; for (let i = 0; i < 14; i++) sun.push(LP.place(LP.cone(0.62, i % 2 ? 2.6 : 1.7, 4, i % 2 ? C.gold : C.ruby).translate(0, 3.2, 0), { rz: i / 14 * TAU, sz: 0.5 })); for (const s of [-1, 1]) sun.push(LP.place(LP.ico(0.4, 1, C.dark), { x: s * 1, y: 0.3, z: 0.5, sy: 1.3, sz: 0.4 })); sun.push(LP.place(LP.paint(new THREE.TorusGeometry(0.5, 0.12, 4, 8, Math.PI), C.dark), { y: -0.35, z: 0.52, rz: Math.PI })); b.add(LP.place(LP.merge(sun), { y: y + H + 10.4, z: -351.3 }), { collide: false });
  S.capstone(b, { x: 0, y: y + 32, z: zc });
}

// ───────────────────────── 놀이 요소 ─────────────────────────
function placeMechanics(b) {
  b.elementCoin('water', 0, null, -50.5); b.elementCoin('water', -5.5, null, -99.5); b.fireWall({ x: 0, z: -112, w: 9.4, h: 5, blockW: 60, blockH: 30 });
  b.elementCoin('ice', 0, null, -230); b.elementCoin('fire', 0, 20, -262);
  b.checkpoint({ x: 5, z: -44, yaw: 0 }); b.checkpoint({ x: 5.2, z: -94, yaw: 0 }); b.checkpoint({ x: 4.6, z: -167.5, yaw: 0 }); b.checkpoint({ x: -5.2, z: -226, yaw: 0 }); b.checkpoint({ x: 5, y: 20.05, z: -259.5, yaw: 0 });
  b.star(-17, 14.7, -200.4); b.star(36, 6.4, -156); b.star(33, 18.5, -246); // ①눈에 보이는 도전 ②샛길 탐험 ③얼음 응용
  b.heart(3, 8.5, -205.6); b.heart(11.5, 20, -283);
  b.chest({ x: -20.5, z: -31, ry: 1.2, coins: 12 }); b.chest({ x: 33.4, z: -151.4, ry: 0.3, coins: 12 }); b.chest({ x: -24.6, y: 20, z: -266.5, ry: 1.2, coins: 12 });
  b.goal({ x: 0, y: 28, z: -346 });
  // 모래 회오리: 바위 선반 위 상자 대신 코인 고리로 띄워 준다
  b.updraft({ x: 19, z: -22, r: 1.8, h: 8, color: 0xffe2a6 });
  for (const e of [{ x: -9, z: 0, range: 3 }, { x: 4, z: -149, range: 2, axis: 'z' }, { x: 33, z: -153, range: 2.4 }, { x: -8.5, z: -232, range: 2.6 }, { x: 0, y: 20, z: -274, range: 4 }, { x: -13, y: 20, z: -276, range: 3, axis: 'z' }, { x: 15, y: 20, z: -279, range: 4 }]) b.enemy({ color: 0xa8456e, ...e });
}
function placeCoins(b) {
  b.coinLine([8, 24], [2, 6], 8); b.coinRing(-8.6, null, -18.4, 3.2, 9); b.coinLine([-3, -34], [0, -47], 6); b.coinRing(19, 10.4, -22, 2.4, 8); // 능선 → 모닥불 → 회오리
  for (let i = 0; i < 16; i++) { const t = i / 15; b.coin(Math.sin(t * Math.PI * 2) * 5.5, LAKE.y + 0.9, -56.5 - t * 32); } b.coinRing(12, null, -71, 2.6, 7); // 물 위 S자
  b.coinLine([0, -96], [0, -107], 5); b.coinLine([0, -117], [0, -133], 7); b.coinLine([3, -145], [5, -155], 5); b.coinLine([8, -156], [27, -156], 8); b.coinLine([3.6, -160], [0.5, -169], 4);
  b.coinArc([-1, 7.4, -173], [-2.5, 7.5, -176.8], 3, 1.2); b.coinArc([-1.6, 7.6, -178], [1.6, 8.2, -181.4], 3, 1.4); b.coinArc([0.8, 8.3, -182.6], [-2, 9, -186], 3, 1.4); b.coinLine([-2, 9.2, -189.6], [-0.5, 9.7, -196], 3); b.coinRing(0, 9.4, -203.6, 3, 8);
  b.coin(-9.6, 10.9, -201); b.coin(-11.6, 13, -203); b.coin(-13.4, 12.5, -204.8); b.coin(-15.4, 14.4, -202.6); b.coinLine([0, 9.6, -212.2], [0, 12.6, -218.6], 4); // 별 디딤돌 / 승강 석판
  b.coinLine([0, -224], [0, -228], 3); b.coinLine([-1.4, 12, -235.5], [-4, 12, -239.2], 3); for (const [x, y, z] of [[-4.6, 14.2, -241.4], [0, 16.5, -245], [3.7, 18.8, -249]]) b.coin(x, y, z); b.coinArc([4, 20, -250], [2, 21, -256], 4, 1.2);
  b.coinLine([8, 11.9, -246], [20, 11.9, -246], 6); b.coin(22.4, 15.6, -246); b.coinLine([28.6, 17.9, -246], [30.6, 17.9, -246], 2); // 물길 샛길
  b.coinLine([-3, -264], [-13.5, -269], 5); b.coin(13.5, 22.5, -262.5); b.coin(18.4, 24.1, -265.6); b.coinRing(18.6, 25.8, -271.6, 1.7, 5); b.coinLine([-6, -285], [-12.5, -286.2], 4); b.coinLine([0, -268], [0, -293], 9);
  b.coinLine([0, 20.9, -300], [0, 20.9, -326], 10); b.coinRing(-6.5, 20.9, -316, 1.6, 6); b.coinRing(6.5, 20.9, -316, 1.6, 6); b.coinLine([0, 22.2, -329.5], [0, 28.9, -339.5], 7);
}
function placeFriends(b) {
  b.npc({ x: 5.2, z: -26, ry: -1.2, name: '모래콩 상인', color: 'orange', outfit: { hat: 'straw', back: 'backpack' }, lines: ['어서 와! 양탄자는 사는 것보다 타는 게 좋지!', '파란 물의 코인을 먹으면 호수 위를 동동 떠가.'] });
  b.npc({ x: -8.4, z: -51.5, ry: 0.4, name: '첨벙이', color: 'blue', outfit: { back: 'tube' }, lines: ['낚시 중이야. 근데 물고기가 나를 구경해.', '물 슬라임이면 섬까지도 갈 수 있어!'] });
  b.npc({ x: 6.8, z: -104.5, ry: -0.4, name: '붓터치 박사', color: 'yellow', outfit: { hat: 'explorer', face: 'glasses' }, lines: ['왼쪽 스핑크스는 삼천 년째 낮잠 중이야. 쉿!', '불길은 물 슬라임이 끌 수 있어. 치이익!'] });
  b.npc({ x: 6.4, z: -227.6, ry: -0.6, name: '시원이', color: 'mint', outfit: { hat: 'flower' }, lines: ['분수를 얼리면 계단이 된대. 아이디어 시원하지?', '오른쪽 물길 끝에서 뭔가 반짝이던데?'] });
  b.npc({ x: -6.2, y: 20, z: -258.8, ry: 0.4, name: '둘둘이', color: 'white', outfit: { back: 'scarf' }, lines: ['붕대가 아니라 목도리야. 사막은 밤에 춥거든.', '화로는 셋! 낮은 단, 높은 단, 덤불 뒤에 있어.'] });
}
function buildLife(b) {
  S.giantSun(b, { x: -24, y: 66, z: -590, r: 74 });
  S.whale(b, { x: 70, y: 16, z: -78 }); S.whale(b, { x: -92, y: 18, z: -210, span: 60, s: 2 });
  S.birds(b, { x: 0, y: 24, z: -70 }); S.birds(b, { x: 0, y: 48, z: -270, r: 34, n: 6, color: 0xffe6ee });
  S.tumbleweed(b, [-24, -6, 24, -2], { phase: 0.2 }); S.tumbleweed(b, [22, -46, -22, -43], { phase: 0.6, speed: 4 }); S.tumbleweed(b, [-24, -276, 26, -266], { phase: 0.1, speed: 4 });
  S.flames(b, [[-8.6, b.heightAt(-8.6, -18.4) + 0.2, -18.4, 1.5], [-5, 21.9, -313.4, 1], [5, 21.9, -313.4, 1], [-5.1, 22, -328.4, 0.9], [5.1, 22, -328.4, 0.9], [-4.6, 28.4, -341.6, 1.1], [4.6, 28.4, -341.6, 1.1]]);
  for (const s of [-1, 1]) b.add(b.LP.merge([b.LP.cyl(0.14, 0.3, 1.5, 6, C.gold), b.LP.cyl(0.55, 0.3, 0.45, 8, C.goldHi).translate(0, 1.45, 0)]).translate(s * 5, 20, -313.4));
  S.vistas(b, [[-40, 60, 40, 14, 0.3], [-30, -54, 30, -108, 0.13], [-20, -168, 20, -222, 0.36], [-32, -256, 32, -294, 0.14], [-12, -300, 12, -345, 0.3]]);
}

export default {
  id: 'desert', name: '황금 사막', subtitle: '노을빛 모래 너머, 잠든 피라미드를 깨워 보자!',
  spawn: { x: 8, z: 30, yaw: 0.2 }, killY: -18,
  theme: {
    sky: { top: 0x3f86dc, mid: 0x86cfe4, bottom: 0xffdcae, sunSize: 0 },
    sun: { dir: [-0.62, 0.62, 0.36], color: 0xffe0b0, intensity: 2.6, shadow: 0.85 }, hemi: { sky: 0xb4bcff, ground: 0xe2a07c, intensity: 1.45 },
    fog: { color: 0xffd9ac, glow: 0xfff0c8, near: 70, far: 470, height: [-3, 26, 0.92] }, rim: { color: 0xffe0a0, strength: 0.4 }, wind: 0.5,
    clouds: { count: 12, color: 0xfff6e8, bottom: 0xffcdb4, yMin: 60, yMax: 105, rMin: 130, rMax: 260, size: 1.1 },
    ambient: { count: 320, colors: [0xffe2a8, 0xfff4d8, 0xf6c27a], size: 0.12, vel: [3.2, 0.1, 0.8], sway: 1.2 },
    grade: { exposure: 1.1, saturation: 1.08, contrast: 1.05, lift: 0x120820, gain: 0xfff8ee, vignette: 0.2, bloom: 0.32, bloomThreshold: 0.95 },
  },
  build(b) {
    slabs = {}; buildLand(b); buildBounds(b); buildCliffs(b); buildRocks(b); buildCamp(b); buildOasis(b); buildSphinxGate(b); buildChasm(b); buildFountains(b); buildPlaza(b); buildPyramid(b); buildPaving(b); buildLife(b); placeMechanics(b); placeCoins(b); placeFriends(b);
  },
  /** 입장 연출: 태양 아래 사막 전경 → 슬라임 */
  onStart(game) { S.distanceCull(game.level); game.camera.cinematic?.({ pos: new THREE.Vector3(26, 30, 34), look: new THREE.Vector3(-4, 12, -110), time: 3 }); },
  route: [
    { to: [3, 8] }, { to: [-2, -12] }, { to: [-1, -30] }, { to: [0, -46] }, { to: [0, -50.5], element: 'water' }, { to: [0, -72] }, { to: [0, -92] }, { to: [0, -104] }, { to: [0, -110], attack: true, wait: 0.4, until: (g) => !g.level.entities.find((e) => e.hintKey === 'firewall').active },
    { to: [0, -134] }, { to: [2, -145], attack: true }, { to: [5, -156], attack: true }, { to: [0, -169] },
    { to: [-2.5, 6.3, -176.8], jump: true, double: true }, { to: [1.6, 7, -181.4], jump: true, double: true }, { to: [-2, 7.7, -186], jump: true, double: true, wait: 0.1, until: () => leaving(slabs.carpet, 0) },
    { to: [-2, 7.8, -190.6], r: 1, jump: true }, { to: [-0.5, 8.5, -195.3], r: 1.2, hold: 3, wait: 0.1, until: () => near(slabs.carpet, 1) }, { to: [0, 8.5, -201], jump: true }, { to: [0, 8.5, -208], wait: 0.1, until: () => leaving(slabs.lift, 0) },
    { to: [0, 8.5, -212.2], r: 1, jump: true }, { to: [0, 11.5, -218.6], r: 1.2, hold: 4, wait: 0.1, until: () => near(slabs.lift, 1) }, { to: [0, -224], jump: true },
    { to: [0, -230], element: 'ice', attack: true }, { to: [-3.4, -238.6], attack: true, wait: 0.6 }, { to: [-4.6, 13.1, -241.4], jump: true, double: true, attack: true, wait: 0.8 }, { to: [0, 15.4, -245], jump: true, double: true, attack: true, wait: 0.8 }, { to: [3.7, 17.7, -249], jump: true, double: true }, { to: [2.5, 20, -255], jump: true, double: true },
    { to: [0, -262], element: 'fire', attack: true }, { to: [-13.5, -269] }, { to: [-16, -270], r: 1.4, attack: true, wait: 0.4 },
    { to: [9, -262.5] }, { to: [13.5, 21.6, -262.5], jump: true }, { to: [18.4, 23.2, -265.6], jump: true, double: true }, { to: [18.6, 24.8, -270], jump: true, double: true, attack: true, wait: 0.4 },
    { to: [10, -277], attack: true }, { to: [-9, -285] }, { to: [-12, -286.2], attack: true, wait: 1.4 }, { to: [-17.6, -286.2], attack: true, wait: 0.5 }, { to: [-8, -286.2] }, { to: [0, -292], wait: 2.6 },
    { to: [0, -305] }, { to: [0, -326] }, { to: [0, -341] }, { to: [0, -346] },
  ],
};
/** 움직이는 발판이 i번째 지점에 멈춰 있는가 */
function near(p, i) { return p && p.g.position.distanceTo(p.pts[i]) < 0.5; }
/** i번째 지점에서 곧 출발하려는가 (올라탈 시간만 남음) */
function leaving(p, i) { return near(p, i) && p.wait > 0.75 && p.wait < 1.1; }
