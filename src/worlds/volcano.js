// 두근두근 화산 — 세 속성을 모두 쓰는 응용 월드.
// ①대장간 마을 → ②용암 강 → ③불길 협곡/증기 계단 → ④거북 협곡 → ⑤노천 광산/삭도 → ⑥얼어붙은 성문 → ⑦아기 화산 나선 길
import * as P from './volcano/props.js';
import * as Life from './volcano/life.js';
import { C } from './volcano/palette.js';
import { SEA, groundHeight, groundColor, SpiralCone } from './volcano/ground.js';
import { lavaSea, placeLavaFall, lavaCurtain } from './volcano/fx.js';

const GRUMPY = 0x8a5fd0, HORIZON = 0xf09a80;
/** 자동 주행 봇이 움직이는 발판을 기다릴 때 쓰는 참조 (build에서 채움) */
const ref = {};
/** 필수 경로의 중심선: 바닥 색칠과 길돌에 사용 */
const PATH = [[0, 24], [0, -33], [0, -60], [-12, -78], [-12, -140], [6, -160], [-9, -188], [1, -204], [3, -218], [8, -232], [8, -259], [-9, -290], [0, -300], [0, -372]];
const LAVA = [ // 게임플레이 용암 (꾸밈용 바다는 별도)
  { x: -1.5, z: -45.8, w: 50, d: 31, y: -0.8, flow: [0.3, 0.02] }, { x: 11, z: 9, w: 9, d: 8, y: -0.45, flow: [0.05, 0.04] }, { x: 11, z: -302, w: 13, d: 18, y: 21.3, flow: [0.06, 0.1] },
];
const cone = new SpiralCone(0, -392, 29, 43);

// ───────────── 배치 도우미 ─────────────
/** {body, glow} 소품을 같은 자리에. collide 기본 true */
function put(b, model, at, o = {}) { b.prop(model.body, at, { collide: o.collide ?? true }); if (model.glow) b.prop(model.glow, at, { mat: o.glow ?? 'softglow' }); if (model.ice) b.prop(model.ice, at, { mat: 'softglow' }); }
function crystals(b, list) { list.forEach(([x, z, h, y, seed], i) => { const at = { x, z, y, ry: i * 1.7 }; b.prop(P.mintCrystal({ h, seed: seed ?? i + 1, n: h > 4 ? 7 : 5 }), at, { mat: 'softglow', collide: h > 1.6 }); }); }
function columns(b, list) { list.forEach(([x, z, h, r = 0.9, n = 7, y], i) => b.prop(P.hexColumns({ h, r, n, seed: i + 3 + Math.round(h) }), { x, z, y, dy: -0.6, ry: i * 1.3 })); }
function trees(b, list) { list.forEach(([x, z, h, seed], i) => { const t = P.emberTree({ h, seed: seed ?? i + 1, leaf: i % 3 === 1 ? 0xa8407c : 0xc8425e, leafTop: i % 3 === 2 ? 0xffc06a : 0xff9a52 }); const at = { x, z, ry: i * 2.1 }; b.prop(t.wood, at, { collide: false }); b.prop(t.leaves, at, { mat: 'foliage', sway: 0.05 }); const y = b.heightAt(x, z) ?? 0; b.wall(x, y, z, 0.7, 2.6, 0.7); }); }
function lamps(b, list) { const L = P.crystalLamp(); for (const [x, z, y] of list) put(b, L, { x, z, y }, { collide: false }); }

// ───────────── 지형과 공통 배경 ─────────────
function ground(b) {
  const { LP } = b;
  const lavaAt = (x, z, y) => { let k = 0; for (const l of LAVA) { const d = Math.max(Math.abs(x - l.x) - l.w / 2 + 1, Math.abs(z - l.z) - l.d / 2 + 1); if (Math.abs(y - l.y) < 4) k = Math.max(k, 1 - LP.clamp(d / 2.6)); } return k; };
  b.terrain({ x: 0, z: -172, w: 104, d: 404, seg: 2, height: groundHeight, color: groundColor(PATH, lavaAt), jitter: 0.07, seed: 5 });
  cone.build(b);
  for (const l of LAVA) b.liquid({ type: 'lava', shallow: 0xd07a22, deep: 0xc03a22, seg: 2, ...l });
  b.liquid({ type: 'lava', shallow: 0xd88428, deep: 0xc8401f, x: cone.cx, z: cone.cz, w: 16.5, d: 16.5, y: 40.4, flow: [0.1, 0.1] });
  const sea = lavaSea(1500, SEA, HORIZON); b.object(sea, (dt, t, g) => { const c = g.camera.cam.position; sea.position.x = c.x; sea.position.z = c.z; }); ref.sea = sea;
}
/** 안개 너머 실루엣: 용암 바다에서 솟은 뾰족산과 주상절리 섬 */
function backdrop(b) {
  const { LP } = b, R = LP.rng(77), far = [];
  const spire = (x, z, r, h, seed) => far.push(LP.place(LP.paint(LP.roughen(new b.THREE.LatheGeometry([[1.25, 0], [0.9, 0.2], [0.62, 0.5], [0.34, 0.82], [0.2, 1], [0.01, 0.97]].map(([a, y]) => new b.THREE.Vector2(a * r, y * h)), 8), r * 0.09, seed), 0x7a3f68, { top: 0x6a5598, topMix: 1, jitter: 0.08, seed }), { x, y: SEA - 1, z, ry: seed }));
  for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1, z = 40 - i * 10.5 + R.range(-6, 6), d = R.range(66, 175), big = d > 110, low = s > 0 && !big; if (!low) spire(s * d, z, R.range(9, 15) * (big ? 1.7 : 1), R.range(16, 34) * (big ? 1.45 : 1), i + 1); if (i % 3 === 0) far.push(LP.place(P.hexColumns({ h: R.range(18, 30) * (s > 0 ? 0.55 : 1), r: 3.2, n: 9, seed: i }), { x: s * (d * 0.62 + 18), y: SEA - 1, z: z + 9 })); }
  for (let i = 0; i < 9; i++) spire((i - 4) * 34 + 10, 95 + (i % 3) * 22, 17, 30 + (i * 7) % 16, i + 60);
  const mid = Math.ceil(far.length / 3); for (let i = 0; i < 3; i++) b.object(b.mesh(LP.merge(far.slice(i * mid, (i + 1) * mid)), 'std', false));
  ref.mama = Life.mamaVolcano(b);
  Life.balloon(b, -52, 6, -120, { s: 1.5 }); Life.balloon(b, 62, 16, -262, { s: 1.7, a: 0x4fc9b0 }); Life.balloon(b, -44, 26, -330, { s: 1.4, a: 0xb77ad8 });
  Life.dragon(b, 4, 9, -48, 19, { s: 1.25 }); Life.dragon(b, 0, 52, -392, 25, { s: 1.6, speed: 0.4, color: 0xb77ad8, belly: 0xffdfe6 });
}
/** 바닥의 작은 식생과 돌: 불꽃풀, 자갈, 꼬마 크리스탈, 길돌 */
function groundCover(b) {
  const { LP } = b, onRim = (x, z) => LP.distToPath(x, z, PATH).d, flat = (x, z, y) => { if (z < -371 && y < 42.9) return false; for (const [dx, dz] of [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) { const h = b.heightAt(x + dx, z + dz); if (h == null || Math.abs(h - y) > 0.5) return false; } return true; };
  b.grass({ area: [-24, -412, 30, 27], count: 5600, h: 0.55, color: 0x8a4f86, tip: 0xffa468, seed: 8, ok: (x, z, y) => y > -0.3 && flat(x, z, y) && onRim(x, z) > 3.4 && LP.noise2(x * 0.14, z * 0.14, 6) < 0.25 });
  const pts = b.randomPoints([-30, -412, 34, 27], 170, { ok: (x, z, y) => y > -0.3 && flat(x, z, y) && onRim(x, z) > 4.2, minDist: 2.4, seed: 4, scale: [0.5, 1.3] });
  b.scatter(LP.rock(0.42, C.basalt, { seed: 2, top: C.ash }), pts.filter((p) => p.r < 0.55), { cast: true });
  b.scatter(P.mintCrystal({ h: 0.8, n: 4, seed: 9 }), pts.filter((p) => p.r > 0.86), { mat: 'softglow' });
  b.scatter(P.hexColumns({ h: 0.9, r: 0.34, n: 7, seed: 12 }), pts.filter((p) => p.r > 0.62 && p.r < 0.8), { cast: true });
  // 용암가를 두르는 돌
  const shore = (x, z, y) => y > -0.3 && y < 23 && LAVA.some((l) => Math.abs(x - l.x) < l.w / 2 + 2 && Math.abs(z - l.z) < l.d / 2 + 2 && y - l.y < 1.5) && onRim(x, z) > 2.2 && [[1.8, 0], [-1.8, 0], [0, 1.8], [0, -1.8]].some(([dx, dz]) => (b.heightAt(x + dx, z + dz) ?? 99) < y - 0.9);
  const rim = [[-26, -61, 24, -30, 60], [5, 4, 17, 14, 14], [4, -312, 18, -292, 26]].flatMap(([x0, z0, x1, z1, n], i) => b.randomPoints([x0, z0, x1, z1], n, { ok: shore, minDist: 1, seed: 31 + i, scale: [0.6, 1.5] }));
  b.scatter(LP.rock(0.62, C.basaltDark, { seed: 6, top: C.basalt }), rim, { cast: true });
  const slab = LP.cyl(0.62, 0.68, 0.12, 6, 0xecd3d2, { jitter: 0.06 }), stones = [], R = LP.rng(6);
  for (let i = 0; i < PATH.length - 1; i++) { const [ax, az] = PATH[i], [cx, cz] = PATH[i + 1], n = Math.hypot(cx - ax, cz - az) / 1.7; for (let k = 0; k < n; k++) { const x = LP.lerp(ax, cx, k / n) + R.range(-1.3, 1.3), z = LP.lerp(az, cz, k / n) + R.range(-0.4, 0.4), y = b.heightAt(x, z); if (y != null && y > -0.2 && flat(x, z, y)) stones.push({ x, y: y - 0.05, z, ry: R() * 3, s: R.range(0.65, 1.15) }); } }
  b.scatter(slab, stones);
}

// ───────────── ① 대장간 마을 ─────────────
function village(b) {
  const { LP } = b;
  put(b, P.furnace(), { x: -10.5, z: -8, ry: 0.75 }); Life.chimney(b, -10.5, 7.6, -8);
  b.prop(P.giantAnvil(), { x: 7.6, z: -11.6, ry: 0.35 }); Life.hammer(b, 10.4, 0, -12.7, 0.35);
  [[-17.5, 9, 1.15, 0xd99a86, 1], [18.6, 4.4, -1.25, 0xc790b4, 2], [-18, -19.5, 0.9, 0xc790b4, 3], [-11.6, -26.6, 0.5, 0xe0a878, 4]].forEach(([x, z, ry, wall, seed]) => { put(b, P.kilnHouse({ wall, seed, r: 2.4 + seed * 0.12 }), { x, z, ry }); const r = 2.4 + seed * 0.12, c = Math.cos(ry), s = Math.sin(ry); Life.chimney(b, x + r * 0.45 * c - r * 0.35 * s, r * 2.2, z - r * 0.45 * s - r * 0.35 * c, { n: 4, h: 5, size: 0.5, r: 0.25 }); });
  const loop = []; for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832; loop.push([Math.cos(a) * 15.6, 0.02, -7 + Math.sin(a) * 13.4]); }
  b.add(P.rails([...loop, loop[0]]), { collide: false }); Life.loopCart(b, loop, 4.2, 'ore');
  for (const [x, z, s] of [[-13.4, -2.4, 1.1], [-14.2, -3.6, 0.8], [6.6, -13, 1.0], [15, -1, 0.9]]) b.prop(P.crate(s), { x, z, ry: x }); for (const [x, z] of [[-6.2, -12.6], [-7.3, -13.2], [15.2, -5.2], [-19.6, 4.6]]) b.prop(P.barrel(), { x, z });
  b.prop(LP.merge([LP.place(P.pickaxe(), { rz: 0.35 }), LP.place(P.pickaxe(), { rz: -0.35, z: 0.1 })]), { x: 15.8, z: -0.6, ry: -0.8 }, { collide: false });
  Life.banner(b, -4.6, 5.5, C.ember, 5); Life.banner(b, 4.6, 5.5, C.mintDark, 5, Math.PI); Life.banner(b, -4.4, -21.5, C.mintDark, 5); Life.banner(b, 4.4, -21.5, C.ember, 5, Math.PI);
  lamps(b, [[-4, 14], [5, -3.5], [-4.6, -14.5], [6, 3.4]]);
  columns(b, [[-12, 21, 4.4, 1.1, 9], [13, 20, 3.4, 1.0, 8], [-20.5, -6, 5.5, 1.1, 8], [19.4, -9, 2.8, 1, 9], [20, 11, 3, 0.9, 7]]);
  trees(b, [[-11, 14.5, 5.4], [-21, 14, 4.8], [-20.4, -12.6, 5.6], [9, -26.6, 4.6], [-17, -26, 5.2], [9, 21.5, 4.6]]);
  crystals(b, [[-7.2, 17.4, 1.3], [15.6, 12.4, 1.8], [-19, 0, 2.4], [18.8, -16.4, 1.7]]);
  // 연습 웅덩이: 빠져도 바로 앞에서 다시
  b.elementCoin('fire', 5.6, null, 11.8); b.coinRing(11, 0.55, 9, 1.7, 6); b.sign({ x: 7.2, z: 14.6, ry: 0.5, icon: 'fire', text: '불 슬라임은 용암에서 둥둥! 연습해 봐.' });
  b.npc({ x: -4.6, z: 9.6, ry: 0.8, name: '대장장이 땅땅이', color: 'orange', outfit: { hat: 'chef', face: 'mustache' }, lines: ['어서 와! 여긴 두근두근 화산이야.', '저 멀리 웃는 산이 엄마 화산 퐁퐁이야.', '심술 대왕이 아기 화산을 꽁꽁 얼렸대!'] });
  b.coinLine([0, 11], [0, -20], 10); b.coinRing(-10, null, -1.6, 1.5, 6);
  b.coin(8.6, 3.9, -12); b.coin(7.2, 3.9, -11.4); b.coin(10, 3.9, -12.5);
}
// ───────────── ② 용암 강 ─────────────
function river(b) {
  const { LP } = b;
  b.elementCoin('ice', -4.6, null, -27); b.elementCoin('fire', 4.6, null, -27);
  b.sign({ x: -8, z: -29, ry: 0.4, icon: 'ice', text: '얼음이면 얼려서 걷고, 불이면 둥둥 떠가!' });
  b.coinLine([0, 0.2, -36], [0, 0.2, -56], 7);
  // 왼쪽 폭포 뒤 비밀 굴 (별 1)
  b.add(LP.place(LP.bevelBox(4.5, 3, 9.4, 0.7, C.basalt, { top: C.ash, jitter: 0.1 }), { x: -29.6, y: 6.6, z: -46 })); lavaCurtain(b, -27.2, 9.5, -46, 6.4, 10.4);
  b.coinLine([-5, 0.2, -46], [-23.5, 0.2, -46], 8); b.star(-34, 1.2, -46); crystals(b, [[-36.2, -44, 2.4, -0.4], [-36, -48.3, 1.7, -0.4], [-30.8, -43.6, 0.9, -0.3]]);
  // 오른쪽 끝은 바다로 쏟아진다
  placeLavaFall(b, { x: 23.6, y: -0.75, z: -46, ry: Math.PI / 2 }, 23, 19.4, { lip: 0.4 });
  Life.fish(b, 9, -0.8, -41, { period: 4.2 }); Life.fish(b, -11, -0.8, -52, { period: 5.3, phase: 2, len: -6, s: 1.25, h: 3.6 }); Life.fish(b, 15, -0.8, -50, { period: 6.1, phase: 3.4, s: 0.8 });
  columns(b, [[-23, -29, 5.6, 1.2, 9], [21, -31, 2.4, 1, 8], [-22, -61.5, 7, 1.3, 9], [19, -62.5, 4.4, 1.1, 8], [-16, -29.6, 2, 0.8, 7]]);
  trees(b, [[-18.6, -29.6, 4.6, 7], [18.4, -24.6, 4.4, 8]]);
}
// ───────────── ③ 불길 협곡 + 증기 계단 ─────────────
function canyon(b) {
  const { LP } = b;
  b.checkpoint({ x: 3.6, z: -62.5, yaw: 0.4 }); b.elementCoin('water', -6.6, null, -69.5);
  b.npc({ x: 1.4, z: -71.5, ry: 0.6, name: '소방대원 치익이', color: 'sky', outfit: { hat: 'explorer', back: 'scarf' }, lines: ['불길이 두 겹이야! 물의 코인을 챙겨.', '김이 나는 구멍에 올라서면 슈웅 난다!'] });
  b.chest({ x: 12.4, z: -72, ry: -0.6, coins: 8 }); b.heart(9, null, -65); b.enemy({ x: 7, z: -73.5, range: 2.4, color: GRUMPY });
  columns(b, [[15, -66, 3.4, 0.9, 7], [14.4, -77, 5, 1.1, 9], [-16.8, -66.5, 6, 1.2, 9], [-19.4, -80, 10, 1.5, 9], [-3.9, -81, 9, 1.4, 9], [-21.4, -89.4, 13, 1.5, 9, 0], [-2.8, -90, 12, 1.4, 9, 0], [-21.2, -101.6, 11, 1.3, 9, 0], [-2.8, -101.5, 10, 1.3, 9, 0], [-18.6, -108.6, 6, 1.0, 7], [-5.4, -108.4, 4.6, 0.9, 7]]);
  trees(b, [[-11, -65, 4.6, 5], [6.5, -78, 5, 6]]);
  b.coinLine([-1, -62], [-10.5, -76], 6);
  b.fireWall({ x: -12, z: -83.5, w: 13, h: 4.4, blockW: 60, blockH: 26 }); b.coinLine([-12, -87], [-12, -92], 3); b.enemy({ x: -12, z: -90, range: 3.4, color: GRUMPY }); b.fireWall({ x: -12, z: -96, w: 13, h: 4.8, blockW: 60, blockH: 26 });
  // 증기 계단: 1단(→7m), 2단(→14m)
  const vent = P.steamVent(2.2); for (const [x, y, z] of [[-12, 0, -106.9], [-7.6, 7, -119.4]]) { b.prop(vent, { x, y, z }, { collider: LP.cyl(2.4, 2.7, 0.2, 10, 0).translate(x, y, z) }); b.updraft({ x, y, z, r: 2.3, h: 8.6, color: 0xfff0e6 }); Life.steam(b, x, y, z, 2.2, 9); for (let i = 0; i < 4; i++) b.coin(x, y + 2 + i * 1.9, z); }
  b.sign({ x: -15.8, z: -104.6, ry: 0.4, text: '칙칙폭폭 증기 승강기! 앞으로 쭉 밀어!' });
  b.add(P.pipe([[-16, 0.5, -109], [-16, 4.2, -110.2], [-16, 7.6, -112], [-14.6, 7.6, -120.4], [-11.4, 7.6, -120.8]], 0.3)); b.add(P.pipe([[-4.6, 7.4, -120.8], [-4.4, 11, -122], [-4.4, 14.6, -124]], 0.26));
  crystals(b, [[-18.6, -113.4, 2.2], [-5.6, -113.2, 1.3], [-18.2, -127, 3], [-6, -137, 1.6]]); columns(b, [[-19.6, -120, 6, 1.1, 8], [-19.4, -135, 3, 0.9, 7]]);
  b.coinLine([-12, -114], [-9, -117], 3);
}
// ───────────── ④ 거북 협곡 ─────────────
function gorge(b) {
  const { LP } = b;
  b.checkpoint({ x: -8, z: -128, yaw: 0 }); b.enemy({ x: -12, z: -132, range: 3.4, color: GRUMPY }); lamps(b, [[-15.6, -138.6], [-5.2, -138.8]]);
  b.sign({ x: -14.6, z: -135, ry: 0.3, text: '바위거북은 등에 태워 주는 걸 좋아해!' });
  ref.t1 = Life.turtle(b, [[-9, 14, -143.6], [0.4, 14, -151.4]], { ry: 1.2 }); b.coinArc([-9, 15.4, -143.6], [0.4, 15.4, -151.4], 5, 0.8);
  ref.t2 = Life.turtle(b, [[3, 14.4, -170.7], [-5, 15, -178.6]], { ry: -1.9 }); b.coinArc([3, 15.8, -171.2], [-5, 16.4, -178.6], 5, 0.8);
  // 바위 B: 옆으로 솟은 기둥을 밟고 별 2
  const post = (x, y, z, r) => b.add(LP.place(LP.merge([LP.cyl(r, r * 0.9, 34, 6, C.hot, { top: C.basalt, topMix: 1, jitter: 0.08 }).translate(0, -34.3, 0), LP.cyl(r * 0.92, r, 0.3, 6, C.path).translate(0, -0.3, 0)]), { x, y, z }));
  post(16.9, 15.4, -158.4, 1.9); post(21, 17, -161.6, 1.9); post(23.6, 18.7, -166.4, 2); b.star(23.6, 20.4, -166.4); b.coin(16.9, 16.4, -158.4); b.coin(21, 18, -161.6); b.coinRing(6, null, -160, 2.6, 8);
  crystals(b, [[10.6, -154.8, 2.6], [1, -163.8, 1.5], [-13.6, -184.4, 2.2]]); trees(b, [[1.6, -156.6, 4.4, 3], [-13.2, -191.6, 5, 4]]); columns(b, [[11.4, -165, 2.6, 0.8, 7], [-4.2, -184.6, 1.8, 0.7, 6]]);
  b.heart(-9, null, -188); b.coinLine([-7.6, -184], [-6, -192.6], 3);
  // 둥실대는 육각 기둥
  const hex = LP.merge([LP.cyl(1.95, 1.7, 9, 6, C.hot, { top: C.basalt, jitter: 0.09 }).translate(0, -9.3, 0), LP.cyl(1.8, 1.95, 0.3, 6, C.path).translate(0, -0.3, 0)]);
  for (const [x, z, ph] of [[-4.4, -197.6, 0], [0.8, -200.8, 0.5]]) b.movingPlatform({ path: [[x, 14.6, z], [x, 15.5, z]], geo: hex.clone(), speed: 0.8, wait: 0.2, phase: ph, glow: false }); b.coin(-4.4, 16.6, -197.6); b.coin(0.8, 16.6, -200.8);
  // 양쪽 절벽의 용암 폭포
  for (const [x, z, ry, w] of [[-28.6, -148, 1, 8], [-28.8, -164, 1, 4.6], [27.6, -156, -1, 6.4], [27.6, -173, -1, 4.4]]) placeLavaFall(b, { x, z, y: (groundHeight(x - ry * 2.4, z) ?? 24) + 0.25, ry: ry * Math.PI / 2 }, w, 48, { lip: 2 });
}
// ───────────── ⑤ 노천 광산 ─────────────
function mine(b) {
  const { LP } = b;
  b.checkpoint({ x: -3, z: -208, yaw: 0 }); b.npc({ x: 7.2, z: -209.4, ry: -0.6, name: '광부 반짝이', color: 'lemon', outfit: { hat: 'explorer', face: 'glasses', back: 'backpack' }, lines: ['민트 크리스탈 광산이야. 반짝반짝!', '얼음 금고엔 별이 있대. 불이 필요해!', '삭도 바구니를 타면 성문까지 슝~'] });
  const loop = []; for (let i = 0; i < 18; i++) { const a = i / 18 * 6.2832; loop.push([5 + Math.cos(a) * 11.5, 15.02, -219.5 + Math.sin(a) * 7.6]); } b.add(P.rails([...loop, loop[0]]), { collide: false }); Life.loopCart(b, loop, 4.6, 'ore');
  // 권양탑
  b.prop(P.headframe(), { x: 17.6, z: -235, y: 15, ry: 0.35 }); Life.spinWheel(b, 17.6, 26.8, -235, 1.35, 1.6, 0.35); const tub = b.mesh(P.barrel()); b.object(tub, (dt, t) => { tub.position.set(17.6, 17.5 + Math.sin(t * 0.7) * 2, -235); tub.rotation.y = t; }); b.add(P.beam([17.6, 19, -235], [17.6, 26.8, -235], 0.05, C.char), { collide: false });
  // 왼쪽 단구: 불 코인과 상자 → 오른쪽 얼음 금고(별 3)
  b.add(LP.place(LP.bevelBox(3, 1.6, 3.4, 0.2, C.ash, { jitter: 0.08 }), { x: -7.2, y: 15, z: -222 })); b.elementCoin('fire', -15.5, 18, -218.6); b.chest({ x: -21, y: 18, z: -229, ry: 1.2, coins: 10 }); b.coinArc([-4.6, 16, -222], [-12, 19, -221], 5, 1.2); b.sign({ x: -12, z: -227.4, y: 18, ry: 0.7, icon: 'star', text: '건너편 얼음 금고를 녹여 봐!' });
  b.iceWall({ x: 24.4, y: 15, z: -222, ry: Math.PI / 2, w: 7, h: 4.8, blockW: 9, blockH: 14 }); b.star(30, 16.4, -222); crystals(b, [[31.4, -224.4, 2.4, 15], [31.2, -219.6, 1.9, 15]]); b.coinLine([19, -222], [22, -222], 2);
  crystals(b, [[-20.6, -209, 6.8], [26, -209.4, 5.6], [-22, -219.5, 3.2], [-3, -239.6, 6.2], [20.8, -214.6, 2.4, 15], [-6.6, -231.4, 1.9], [11.6, -227.6, 1.4], [-13, -207.4, 2], [5.4, -221.6, 1.6]]);
  put(b, P.minecart({ load: 'coal', color: C.mintDark }), { x: 0.6, z: -220.4, ry: 0.5 }); for (const [x, z, s] of [[14.6, -206.8, 1.2], [15.8, -207.4, 0.9], [15, -207, 0.8]]) b.prop(P.crate(s), { x, z, ry: z, y: s === 0.8 ? 16.2 : undefined }); b.prop(P.barrel(), { x: 12.8, z: -207 }); b.prop(P.pickaxe(), { x: 9.4, z: -207.6, rz: 0.3 }, { collide: false });
  columns(b, [[-14, -238.4, 7, 1.3, 9], [20.4, -207.6, 3, 1, 8, 15], [-24, -230.6, 5, 1.1, 8], [17.4, -240.6, 5, 1.1, 8, 15]]); trees(b, [[-8.6, -206.4, 5, 9], [27, -214.4, 4.6, 10], [-20, -224.6, 4.8, 11]]);
  b.enemy({ x: -1, z: -228, range: 3, color: 0x3fae98 }); b.enemy({ x: 13.6, z: -214, range: 3, axis: 'z', color: 0x3fae98 });
  b.coinLine([1, -206], [3, -214], 4); b.coinLine([6, -227], [8, -247], 7); lamps(b, [[3.4, -230.6], [12.8, -230.6], [3.8, -244.6]]);
  placeLavaFall(b, { x: -8, y: (groundHeight(-8, -245) ?? 26) + 0.3, z: -242.4, ry: 0 }, 4, 11.6, { lip: 1.6 }); b.add(LP.place(LP.cyl(3.2, 3.6, 0.7, 9, C.basalt, { jitter: 0.1 }), { x: -8, y: 15, z: -240.8 })); b.add(LP.place(LP.cyl(2.7, 2.7, 0.1, 9, 0xff8a34, { jitter: 0.1 }), { x: -8, y: 15.68, z: -240.8 }), { mat: 'softglow' });
}
// 삭도(하늘 바구니): 승강장 (8,18,-262.4) → 성문 앞 (-9,22,-287.2)
function cableway(b) {
  const rope = 6.4, B = P.skyBucket(rope), A = [8, 18, -262.4], E = [-9, 22, -287.2]; const line = (z, dx = 0) => { const k = (A[2] - z) / (A[2] - E[2]); return [A[0] + (E[0] - A[0]) * k + dx, A[1] + (E[1] - A[1]) * k + rope + 0.36, z]; };
  const lay = (dx, dir) => { const pts = [A, E].map(([x, y, z]) => [x + dx, y, z]); if (dir < 0) pts.reverse(); const mp = b.movingPlatform({ path: pts, geo: B.floor.clone(), speed: 5, wait: 2, glow: false }); mp.g.add(b.mesh(B.dec)); b.add(P.beam(line(-257, dx), line(-294.4, dx), 0.06, C.char, 4), { collide: false }); return mp; };
  ref.bucket = lay(0, 1); lay(6, -1);
  for (const [z, y] of [[-257, 18], [-294.4, 22]]) { const c = line(z, 3); b.prop(P.pylon(c[1] - y - 0.3), { x: c[0], y, z }, {}); }
  columns(b, [[2.4, -250.6, 5.6, 0.9, 9, 18], [15.4, -249.6, 2.2, 0.7, 7, 18]]); crystals(b, [[4, -247.6, 2.4, 18], [3.6, -253.4, 1.6, 18], [14.6, -252.4, 1.5, 18]]); trees(b, [[13.4, -244.6, 4.2, 6]]);
  b.coinArc([8, 19.8, -264], [-9, 23.8, -285.6], 8, 0.4); b.sign({ x: 5, z: -256, ry: 0.4, text: '하늘 바구니 정류장. 자리는 폭신해!' });
}
// ───────────── ⑥ 얼어붙은 성문: 불 → 얼음 → 물 → 불 ─────────────
function frozenGate(b) {
  const { LP } = b;
  b.checkpoint({ x: 2.6, z: -293.6, yaw: 0 }); b.elementCoin('fire', 0, null, -298.6); b.sign({ x: -5.6, z: -300.4, ry: 0.5, icon: 'fire', text: '화로 둘에 불을! 하나는 용암 섬에 있어.' });
  b.brazier({ x: -11, z: -304, link: 'frost', color: 0x7a70b8 }); b.brazier({ x: 11.5, z: -302, y: 22, link: 'frost', color: 0x7a70b8 }); b.coinArc([4.6, 23, -300.6], [9, 23, -302], 4, 0.6); b.coinLine([-3, -302], [-9, -304], 4); b.enemy({ x: 0, z: -308, range: 4, color: GRUMPY });
  put(b, P.frostGate(6.6, 8.6, 37), { x: 0, y: 22, z: -317.4 }); b.door({ x: 0, z: -317.4, y: 22, id: 'frost', needs: 2, w: 6.5, h: 6.3, blockW: 74, color: 0x6a8fd0, trim: 0xd8f4ff, hint: '성문이 꽁꽁! 화로 두 개를 켜면 열려.' });
  columns(b, [[-16.6, -306, 4, 1, 8], [-15.6, -311, 5, 1.1, 8], [16.6, -312.6, 3, 0.9, 7]]); trees(b, [[-15, -301, 5, 2], [-7, -312, 4.6, 12]]); crystals(b, [[-3.6, -293.4, 1.8], [14.6, -293, 2.4], [5, -312.4, 1.3]]); lamps(b, [[-4.6, -313.6], [4.6, -313.6]]);
  // 분수 뜰: 얼려서 계단으로
  b.elementCoin('ice', 0, null, -321.6); b.geyser({ x: -3, z: -327.6, h: 2.5, r: 1.45, color: C.basalt }); b.geyser({ x: 1.6, z: -331.2, h: 5, r: 1.45, color: C.basalt }); b.coinArc([-3, 26, -327.6], [1.6, 28.6, -331.2], 3, 0.6); b.coin(1.4, 30.3, -335); b.sign({ x: 5.4, z: -323.4, ry: -0.4, icon: 'ice', text: '분수를 얼리면 반짝 얼음 계단 완성!' });
  crystals(b, [[-9.6, -331.6, 3], [9.4, -329, 2.2]]); columns(b, [[10.4, -334, 5.4, 1, 8], [-10.4, -323, 3, 0.9, 7]]); frostRocks(b, [[-8.6, -321.2, 1.1], [7.4, -333, 1.4], [-6.6, -333.4, 1.6], [9.6, -322, 0.9]]);
  // 위쪽 뜰: 물 → 불 연속
  b.elementCoin('water', 0, null, -340); b.fireWall({ x: 0, z: -346, w: 13, h: 4.6, blockW: 70, blockH: 26 }); b.elementCoin('fire', 0, null, -351.4); b.npc({ x: -5, z: -350.6, ry: 0.9, name: '꼬마 용암이', color: 'cherry', scale: 0.8, outfit: { hat: 'party', wings: 'dragon' }, lines: ['으앙, 집에 가는 길이 얼어 버렸어!', '불 슬라임아, 얼음을 녹여 줄래?'] });
  b.iceWall({ x: 0, z: -358, w: 13, h: 6, blockW: 70, blockH: 28, d: 1.8 }); columns(b, [[-10.4, -346.4, 8, 1.4, 9], [10.4, -346.4, 7, 1.4, 9], [-10.6, -358, 9, 1.5, 9], [10.6, -358, 10, 1.5, 9]]); frostRocks(b, [[-7.6, -356.6, 1.7], [7.8, -356.4, 1.5], [-7.4, -359.8, 1.2], [6.8, -360, 1.3], [8.6, -353.6, 0.8]]);
  crystals(b, [[-9.4, -339, 1.9], [9, -340.6, 1.4]]); b.coinLine([0, -361], [0, -366], 3); b.checkpoint({ x: -4, z: -363.4, yaw: 0 }); lamps(b, [[-6.6, -368.6], [-6.4, -341.4], [6.6, -351]]);
}
/** 심술 대왕이 남긴 얼음덩이: 눈 쌓인 바위 + 솟은 얼음 결정 */
function frostRocks(b, list) { list.forEach(([x, z, s], i) => { b.prop(b.LP.rock(s, 0x6f7cc0, { up: C.iceTop, seed: i + 2 }), { x, z, dy: -0.2 }); b.prop(P.mintCrystal({ h: s * 2.1, n: 4, seed: i + 20, color: 0x8fd4ff, top: C.iceTop, dark: 0x5a9be0 }), { x: x + s * 0.5, z: z + s * 0.4, dy: -0.1 }, { mat: 'softglow' }); }); }
// ───────────── ⑦ 아기 화산 나선 길 ─────────────
function crater(b) {
  const { LP } = b, on = (a, off = 0, up = 0) => { const p = cone.at(a, off); return { x: p[0], y: p[1] + up, z: p[2] }; };
  b.add(LP.place(P.volcanoFace(1), { x: 0, y: 36.4, z: cone.cz + cone.R(0.62) - 2.5, rx: -0.1 }), { collide: false }); // 아기 화산 얼굴이 길 위에서 내려다본다
  for (let i = 0; i < 24; i++) { const a = 0.95 + i * 0.22; if (Math.abs(a - Math.PI) < 0.2) continue; const p = on(a, i % 4 === 1 ? -1.2 : i % 4 === 3 ? 1.2 : 0, 0.9); b.coin(p.x, p.y, p.z); }
  { const a = on(Math.PI - 0.13, 0, 1.4), c = on(Math.PI + 0.13, 0, 1.4); b.coinArc([a.x, a.y, a.z], [c.x, c.y, c.z], 4, 1.3); }
  for (const a of [2.19, 5.1]) { const p = on(a); b.enemy({ ...p, range: 1.5, axis: 'x', color: 0xe0584a }); }
  // 길가 장식: 바깥쪽 가장자리 난간돌, 등, 크리스탈, 용암 줄기
  for (let i = 0; i < 40; i++) { const a = 1.15 + i * 0.128; if (Math.abs(a - Math.PI) < 0.16 || a > 6.15) continue; const p = on(a, 2.62, -0.25); b.add(LP.place(LP.cyl(0.36, 0.42, 0.6 + (i * 7 % 5) * 0.14, 6, C.basalt, { top: C.ash, jitter: 0.1, seed: i }), { ...p, ry: i })); }
  const L = P.crystalLamp(2.6); for (const a of [1.4, 2.4, 3.6, 4.7, 5.6]) put(b, L, on(a, -2.35), { collide: false });
  [[1.85, 1.6], [2.8, 2.2], [4.15, 1.9], [5.2, 1.5]].forEach(([a, h], i) => b.prop(P.mintCrystal({ h, seed: i + 40 }), on(a, -2.5, -0.1), { mat: 'softglow' }));
  for (const [a, w, d] of [[1.7, 3, 4], [2.75, 4.4, 6], [3.9, 3.4, 5], [5, 4, 9]]) { const r = cone.R(a) + cone.hw + d * 0.17 + 0.6; placeLavaFall(b, { x: Math.sin(cone.dir(a)) * r, y: cone.Y(a) - d, z: cone.cz + Math.cos(cone.dir(a)) * r, ry: cone.dir(a) }, w, 50); }
  // 분화구 광장
  b.goal({ x: cone.cx, y: 43, z: cone.cz }); b.chest({ x: 11.6, y: 43, z: cone.cz + 6.4, ry: -1.1, coins: 12 }); b.heart(-9.8, 43, cone.cz + 2.4); columns(b, [[14.4, cone.cz + 1.4, 3, 0.8, 7, 43], [-9.4, cone.cz - 5.2, 2.2, 0.6, 6, 43]]); crystals(b, [[9.4, cone.cz + 11.6, 1.7, 43], [12.4, cone.cz - 4.6, 2.6, 43], [3.8, cone.cz - 10.4, 1.9, 43]]);
  Life.banner(b, 3, cone.cz + 10.2, C.mintDark, 4.4, 0, 43); Life.banner(b, -3, cone.cz + 10.2, C.ember, 4.4, Math.PI, 43); Life.fish(b, 0, 40.4, cone.cz - 6.2, { period: 3.6, len: 6, h: 4.6 });
  const ring = []; for (let i = 0; i < 22; i++) { const a = 0.34 + i * 0.268; ring.push({ x: Math.sin(a) * 9, y: 42.7, z: cone.cz + Math.cos(a) * 9, ry: i, s: 0.8 + (i * 5 % 7) * 0.11 }); } b.scatter(LP.cyl(0.62, 0.72, 1, 6, C.basalt, { top: C.ash, jitter: 0.1 }), ring, { cast: true });
  b.coinRing(0, 41.6 + 2.6, cone.cz, 3.1, 8);
}

export default {
  id: 'volcano', name: '두근두근 화산', subtitle: '웃는 화산의 아기를 얼음에서 구해 줘!',
  spawn: { x: 0, z: 17, yaw: 0 }, killY: -13,
  theme: {
    sky: { top: 0x4a3f9a, mid: 0xc4608e, bottom: HORIZON, stars: 0.35, sunSize: 1.3 },
    sun: { dir: [-0.55, 0.62, 0.42], color: 0xffdcb4, intensity: 2.7, shadow: 0.82 }, hemi: { sky: 0xc0b2f6, ground: 0xe0705a, intensity: 1.55 },
    fog: { color: 0xb0608e, glow: 0xffa06e, near: 60, far: 400, height: [-5, 24, 0.42] }, rim: { color: 0xffb890, strength: 0.5 }, wind: 0.4,
    clouds: { count: 12, color: 0xffb3a0, bottom: 0xb06a9c, yMin: 34, yMax: 80, rMin: 150, rMax: 260, size: 1.1 }, ambient: { count: 260, colors: [0xffc25a, 0xff7a3c, 0xffe0a0, 0x7af0cc], size: 0.13, vel: [0.3, 1.1, 0.1], sway: 0.8, twinkle: 1, glow: 1.7 },
    grade: { exposure: 1.04, saturation: 1.06, contrast: 1.05, lift: 0x0c0418, gain: 0xfffaf4, vignette: 0.28, bloom: 0.3, bloomThreshold: 1.05 },
  },
  build(b) { ground(b); village(b); river(b); canyon(b); gorge(b); mine(b); cableway(b); frozenGate(b); crater(b); groundCover(b); backdrop(b); },
  onStart(game, level) { Life.zoneCull(game, level, new Set([ref.mama, ref.sea])); },
  route: [
    { to: [0, -20] }, { to: [-4.6, -27], element: 'ice' }, { to: [0, -34] }, { to: [0, -62.5] }, { to: [-6.6, -69.5], element: 'water' }, { to: [-12, -79], attack: true }, { to: [-12, -91], attack: true }, { to: [-12, -103], attack: true },
    { to: [-12, -106.9], air: true, r: 1.2 }, { to: [-12, 7, -113] }, { to: [-7.6, -119], air: true, r: 1.2 }, { to: [-7.6, 14, -126] },
    { to: [-9.5, -138.4], until: () => ready(ref.t1, 0) }, board('t1', [-9, -143.6]), ride('t1', [0.4, -151.4]), { to: [4, -156] },
    { to: [3.6, -165.6], until: () => ready(ref.t2, 0) }, board('t2', [3, -170.7]), ride('t2', [-5, -178.6]), { to: [-8, -185] }, { to: [-6, -192.6] },
    { to: [-4.4, -197.6], jump: true }, { to: [0.8, -200.8], jump: true }, { to: [2, -207], jump: true }, { to: [3, -216] }, { to: [8, -231] }, { to: [8, -250] },
    { to: [8, -257.6], until: () => ready(ref.bucket, 0) }, board('bucket', [8, -262.4]), ride('bucket', [-9, -287.2]), { to: [-9, -291.4], jump: true },
    { to: [0, -298.6], element: 'fire' }, { to: [-9, -303.4], attack: true }, { to: [2, -302] }, { to: [9, -302], attack: true }, { to: [0, -312] }, { to: [0, -321.6], element: 'ice' },
    { to: [-3, -324.4], attack: true, wait: 0.5 }, { to: [-3, 24.5, -327.6], jump: true, double: true }, { to: [1.6, 27, -331.2], jump: true, double: true }, { to: [1, 29, -337.6], jump: true, double: true },
    { to: [0, -340], element: 'water' }, { to: [0, -343], attack: true }, { to: [0, -351.4], element: 'fire', attack: true }, { to: [0, -354.6], attack: true }, { to: [0, -364], attack: true },
    ...spiral(),
  ],
};
/** 발판이 end(0=출발지, 1=도착지)에 멈춰 있는가 */
function ready(mp, end) { return mp.wait > 0.9 && mp.i === (end ? mp.pts.length - 1 : 0); }
/** 발판에 올라 출발할 때까지 → 도착지까지 가만히 기다린다 */
function board(key, to) { return { to, jump: true, wait: 0.01, until: () => ref[key].wait <= 0 && ref[key].t > 0.06 }; }
function ride(key, to) { return { to, r: 60, wait: 0.05, t: 20, until: () => ref[key].i === ref[key].pts.length - 1 && ref[key].wait > 0 }; }
/** 나선 길: 0.4rad 간격 경유점, 북쪽 틈에서 점프 */
function spiral() {
  const out = []; for (let a = 0.72; a < 6.2; a += 0.38) { if (Math.abs(a - Math.PI) < 0.3) continue; out.push({ a }); } out.push({ a: Math.PI - 0.16 }, { a: Math.PI + 0.26, jump: true }); out.sort((p, q) => p.a - q.a);
  return [...out.map(({ a, jump }) => { const p = cone.at(a); return { to: [p[0], p[2]], jump, r: 1 }; }), { to: [0, cone.cz + 11] }, { to: [0, cone.cz + 5] }, { to: [0, cone.cz] }];
}
