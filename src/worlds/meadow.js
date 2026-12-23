// 월드 1 — 초록 초원마을. 튜토리얼 겸 첫인상.
// 흐름: 언덕 → 슬라임 마을 → (불)얼음벽 고개 → 거인 꽃동산 → 시냇물 → 바운스 버섯 → (물)불타는 숲길·새싹 절벽 → (얼음)거울 연못 → 하늘나무 포털
import * as M from './meadow/layout.js';
import * as P from './meadow/props.js';
import * as FX from './meadow/fx.js';

const { PAL } = P;
const TREE = { x: 0, z: -306 };

// ───────────────── 땅과 먼 풍경 ─────────────────
function buildLand(b) {
  const { LP, THREE } = b;
  b.terrain({ x: 0, z: -130, w: 168, d: 492, seg: 2, seed: 4, jitter: 0.035, height: M.height, color: M.makeColor(THREE) });
  b.terrain({ x: 0, z: -140, w: 780, d: 780, seg: 15, seed: 8, jitter: 0.05, height: M.farHeight, color: M.farColor(THREE), collide: false, cast: false });
  b.liquid({ type: 'water', x: 0, z: M.STREAM.z, w: 66, d: 17, y: M.STREAM.y, shallow: 0x8ff0e2, deep: 0x3fa9dc, flow: [-0.5, 0.05] });
  b.liquid({ type: 'water', x: 0, z: -234.5, w: 66, d: 31, y: M.POND.y, shallow: 0x9df5e0, deep: 0x3aa2d8, flow: [0.05, 0.08], wave: 0.07 });
  openEdges(b);
  // 먼 산, 떠 있는 섬, 깨진 무지개, 열기구
  const far = { mat: 'std', collide: false, cast: false };
  for (const [x, z, r, h, s] of [[-190, -390, 60, 84, 1], [-120, -445, 48, 64, 2], [150, -430, 62, 92, 3], [225, -300, 55, 62, 4], [-240, -210, 58, 66, 5], [240, -130, 46, 48, 6], [95, -460, 40, 50, 7]]) b.add(LP.place(P.mountain(r, h, s), { x, y: M.FAR_Y - 6, z }), far);
  b.object(farMesh(b, LP.place(P.brokenRainbow(135), { x: 8, y: -20, z: -400 }), 'softglow'));
  [[64, 10, -60, 8, 1], [76, 14, -140, 11, 2], [-88, 34, -190, 11, 3], [58, 30, -232, 9, 4], [-66, 58, -320, 12, 5], [62, 62, -330, 10, 6]].forEach(([x, y, z, r, s], i) => b.object(farMesh(b, P.skyIsland(r, s)), (dt, t, g, o) => { o.position.set(x, y + Math.sin(t * 0.35 + i * 2) * 1.2, z); o.rotation.y = t * 0.02 + i; }));
  b.object(farMesh(b, P.balloon()), (dt, t, g, o) => { const a = t * 0.045 + 0.4; o.position.set(44 + Math.sin(a) * 14, 24 + Math.sin(t * 0.4) * 1.5, -64 + Math.cos(a) * 26); o.rotation.y = -0.5 + Math.sin(t * 0.2) * 0.35; });
}
const farMesh = (b, geo, mat = 'std') => { const m = b.mesh(geo, mat, false); m.userData.landmark = true; return m; };

/** 가장자리: 트인 벼랑은 울타리 + 투명벽, 산비탈은 꼭대기에 투명벽. 유령 콜라이더라 카메라는 통과한다 */
function openEdges(b) {
  const { LP, THREE } = b, walls = [];
  for (const [side, za, zb] of M.OPEN) {
    const pts = []; for (let z = za + 5; z >= zb - 5; z -= 3) pts.push([M.edgeX(side, z), z]);
    for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az); walls.push(new THREE.BoxGeometry(0.6, 64, L + 1.2).rotateY(Math.atan2(bx - ax, bz - az)).translate((ax + bx) / 2 + side * 0.3, 22, (az + bz) / 2)); }
    for (const [x, z] of [pts[0], pts[pts.length - 1]]) walls.push(new THREE.BoxGeometry(5, 64, 0.6).translate(x + side * 2.4, 22, z)); // 산비탈 벽과의 틈 막기
    const vis = pts.map(([x, z]) => [x - side * 0.5, z]).filter(([, z]) => z < za - 1 && z > zb + 1 && !(z < -132 && z > -149) && !(z < -222 && z > -249));
    let run = []; const flush = () => { if (run.length > 1) b.add(P.fence(run, (x, z) => b.heightAt(x, z)), { collide: false }); run = []; };
    for (const p of vis) { if (run.length && Math.abs(run[run.length - 1][1] - p[1]) > 4) flush(); run.push(p); } flush();
  }
  for (const side of [-1, 1]) for (let z = 57; z > -322; z -= 4) { if (M.openness(side, z) > 0.3) continue; const x = M.edgeX(side, z) + side * 3.6, x1 = M.edgeX(side, z - 4) + side * 3.6; walls.push(new THREE.BoxGeometry(0.6, 60, Math.hypot(4, x1 - x) + 1).rotateY(Math.atan2(x1 - x, -4)).translate((x + x1) / 2, 28, z - 2)); }
  walls.push(new THREE.BoxGeometry(60, 50, 0.6).translate(0, 45, 61.5));
  const pos = LP.merge(walls.map((g) => { const n = g.toNonIndexed(); n.deleteAttribute('uv'); return n; }));
  b.level.physics.addDynamic(pos, new THREE.Object3D(), { ghost: true });
}

/** 산비탈 숲 + 바위. 구역마다 나무 종류와 색 비율이 다르다 */
function buildHillForest(b) {
  const { LP } = b, trees = [0, 1, 2, 3].flatMap((k) => [P.puffTree(k, k * 3 + 1), P.puffTree(k, k * 3 + 2)]);
  const flat = (x, z) => Math.abs(b.heightAt(x + 1.5, z) - b.heightAt(x - 1.5, z)) + Math.abs(b.heightAt(x, z + 1.5) - b.heightAt(x, z - 1.5)) < 4.2;
  const pts = b.randomPoints([-66, -336, 66, 88], 325, { seed: 31, minDist: 4.3, scale: [1, 1.9], ok: (x, z) => { const { d, side } = M.outside(x, z); return Math.max(d, z - 58) > 5 && d < 34 && M.openness(side, z) < 0.05 && Math.abs(x) < 78 && Math.hypot(x + 36, z + 249) > 15 && Math.hypot(x + 38, z + 140) > 9 && b.heightAt(x + 2, z) != null && b.heightAt(x - 2, z) != null && flat(x, z); } });
  for (const p of pts) { const forest = p.z < -158 && p.z > -208, end = p.z < -212; const k = forest ? (p.r < 0.7 ? 1 : 0) : end ? (p.r < 0.4 ? 2 : p.r < 0.75 ? 0 : 3) : (p.r < 0.5 ? 0 : p.r < 0.68 ? 1 : p.r < 0.82 ? 2 : 3); b.add(LP.place(trees[k * 2 + (p.r * 50 & 1)].clone(), { x: p.x, y: p.y - 0.2, z: p.z, ry: p.ry, s: p.s }), { collide: false }); }
  // 절벽 발치 바위
  const rocks = [LP.rock(1, 0xdcbf9c, { seed: 2, top: 0xf2dcb4 }), LP.rock(1, 0xc9a68c, { seed: 6, flat: 0.95, top: 0xe8cba4 })];
  for (const p of b.randomPoints([-40, -300, 40, 56], 150, { seed: 77, minDist: 4, scale: [0.6, 1.9], ok: (x, z, y) => { const { d, side } = M.outside(x, z); return d > -1.6 && d < 0.15 && M.openness(side, z) < 0.05 && y > -1; } })) b.add(LP.place(rocks[p.r > 0.5 ? 1 : 0].clone(), { x: p.x, y: p.y - 0.35, z: p.z, ry: p.ry, s: p.s }), { collide: false });
}

/** 바닥 풀과 들꽃 */
function buildGroundCover(b) {
  const { LP } = b, free = (x, z, y, gap = 2.4) => { const o = M.outside(x, z); if (o.d > 0.3 || z > 57) return false; if (Math.hypot(x + 1, z + 28) < 8) return false; const p = Math.min(LP.distToPath(x, z, M.PATH).d, LP.distToPath(x, z, M.PATH2).d); if (p < gap) return false; return !(z < -129 && z > -152 && y < M.STREAM.y + 0.5) && !(z < -219 && z > -250 && y < M.POND.y + 0.45) && Math.abs(b.heightAt(x, z + 0.8) - b.heightAt(x, z - 0.8)) < 1.3; };
  b.grass({ area: [-34, -158, 34, 57], count: 6900, color: 0x74bf4c, tip: 0xc9ee80, h: 0.42, seed: 5, ok: (x, z, y) => free(x, z, y) });
  b.grass({ area: [-30, -207, 14, -159], count: 3000, color: 0x4fa262, tip: 0xa7e07c, h: 0.55, seed: 6, ok: (x, z, y) => free(x, z, y) });
  b.grass({ area: [-30, -298, 30, -207], count: 3200, color: 0x79c764, tip: 0xd9f79a, h: 0.42, seed: 7, ok: (x, z, y) => free(x, z, y) });
  // 들꽃 군락: 노이즈가 높은 곳에 뭉쳐 핀다
  const cols = [0xf0ebdf, 0xff9d95, 0xffdf74, 0xffc3cd], geos = cols.map((c, i) => P.daisyPatch(c, i + 1));
  geos.forEach((g, i) => { for (const p of b.randomPoints([-32, -296, 32, 57], 105, { seed: 90 + i, scale: [0.9, 1.7], minDist: 0.7, ok: (x, z, y) => LP.noise2(x * 0.12 + i * 7, z * 0.12, 40 + i) > 0.42 && free(x, z, y, 2.2) })) b.add(LP.place(g.clone(), p), { mat: 'foliage', cast: false, sway: 0.35 }); });
}

// ───────────────── ① 언덕 ─────────────────
function buildStartHill(b) {
  const { LP, THREE } = b, open = { collide: false };
  b.sign({ x: 4.4, z: 33, ry: -0.35, text: '저 아래 우리 마을이야. 통통 뛰어가 볼까?' });
  // 폴짝 넘는 통나무. 충돌은 유령 상자(카메라 통과)
  const ly = b.heightAt(0.4, 31) - 0.16; b.add(LP.place(P.hollowLog(5.6, 0.52), { x: 0.4, y: ly, z: 31, ry: 0.1 }), open); b.level.physics.addDynamic(new THREE.BoxGeometry(5.6, 1, 0.95).rotateY(0.1).translate(0.4, ly + 0.5, 31), new THREE.Object3D(), { ghost: true });
  for (const [x, z, h, r, c, k, ry, s] of [[-7.4, 25, 4.8, 1.6, PAL.petal, 0xffcf4d, 0.5, 1], [-9, 27.5, 3.5, 1.2, PAL.pink, 0xffcf4d, 0.9, 2], [-6, 22.8, 2.6, 0.95, PAL.coral, 0xffe28a, 0.2, 3], [8.2, 35.5, 3, 1.05, PAL.coral, 0xffe28a, -0.6, 4], [-8.8, 41, 3.8, 1.3, PAL.petal, PAL.coral, 0.8, 5]]) b.prop(P.giantFlower({ h, r, color: c, center: k, seed: s }), { x, z, ry }, open);
  for (const [x, z, k, s] of [[9.8, 25.5, 2, 1.45], [-10, 47, 0, 1.4], [9.6, 46, 3, 1.3]]) { const y = b.heightAt(x, z); b.prop(P.puffTree(k, (x * x) | 0), { x, z, s, dy: -0.2, ry: x }, { collider: LP.cyl(0.45, 0.5, 4, 6, 0).translate(x, y, z) }); }
  b.prop(LP.rock(1.2, 0xf2dcb2, { seed: 4, top: 0xfff1cf }), { x: 9.4, z: 20.5, dy: -0.3 }, open); b.prop(LP.rock(0.7, 0xe6c49c, { seed: 9, top: 0xfff1cf }), { x: 8, z: 19.4, dy: -0.2 }, open);
  b.coinArc([0.1, ly + 1.4, 33.6], [0.3, ly + 1.4, 28.4], 5, 1.5); b.coinLine([3.4, 18], [4.6, 11], 4); b.coinLine([3.4, 3], [0.4, -7], 5);
}

// ───────────────── ② 슬라임 마을 ─────────────────
function buildVillage(b) {
  const { LP, THREE } = b, put = (geo, at, o) => b.prop(geo, { dy: -0.15, ...at }, o);
  // 별이 있는 큰 버섯집과 오르는 길(건초 → 건초 → 버섯 선반 → 지붕)
  put(P.mushroomHouse({ r: 4.3, h: 3.7, seed: 3, chimney: false }), { x: 15.5, z: -25, ry: -0.7 }); put(P.hayBox(2.6, 1.3, 2.4), { x: 7.9, z: -20.2, ry: 0.2 }); put(P.hayBox(2.4, 2.7, 2.2), { x: 9.9, z: -22, ry: -0.3 }); put(P.shelfMushroom(1.9, 4.5, 0xffc067, 2), { x: 10.3, z: -25.6 });
  b.star(15.5, b.heightAt(15.5, -25) + 8.6, -25); b.coinArc([7.9, b.heightAt(7.9, -20.2) + 2.1, -20.2], [10.3, b.heightAt(10.3, -25.6) + 5.4, -25.6], 5, 0.9);
  put(P.cottage({ seed: 1 }), { x: -13.5, z: -19.5, ry: 0.85 }); put(P.cottage({ w: 5.6, d: 4.6, seed: 2, wall: 0xffe3cf, door: 0xe9836f }), { x: 10.6, z: -43.5, ry: -0.55 }); put(P.mushroomHouse({ r: 3.1, h: 2.7, cap: 0xffbd5c, capTop: 0xffe19a, seed: 5 }), { x: -8.6, z: -42.5, ry: 0.35 }); put(P.mushroomHouse({ r: 2.2, h: 1.9, cap: 0xff9fb0, capTop: 0xffd0d2, seed: 8 }), { x: -19.5, z: -26.5, ry: 1.2 });
  // 풍차
  const wy = b.heightAt(-19, -45) - 0.2; b.add(LP.place(P.windmill(), { x: -19, y: wy, z: -45, ry: 0.62 }));
  const hub = new THREE.Group(); hub.position.set(-19 + Math.sin(0.62) * 2.75, wy + 8.1, -45 + Math.cos(0.62) * 2.75); hub.rotation.y = 0.62; const bl = b.mesh(P.millBlades(5.6)); hub.add(bl); b.object(hub, (dt) => { bl.rotation.z -= dt * 0.55; });
  // 우물 + 흔들리는 두레박
  put(P.well(), { x: -4.6, z: -29.5, ry: 0.4 }); const bk = b.mesh(P.bucket()); bk.position.set(-4.6, b.heightAt(-4.6, -29.5) + 2.2, -29.5); b.object(bk, (dt, t, g, o) => { o.rotation.z = Math.sin(t * 1.7) * 0.13; });
  // 빨랫줄, 꽃수레, 건초
  const L = P.laundry(6.6), lp = { x: 20, z: -36, ry: 1.15, y: b.heightAt(20, -36) - 0.1 }; b.add(LP.place(L.posts, lp), { collide: false }); b.add(LP.place(L.cloth, lp), { mat: 'foliage', cast: false });
  put(P.flowerCart(), { x: 6.6, z: -32.4, ry: 0.5 }); put(P.hayBale(), { x: -13.6, z: -45, ry: 0.4 }); put(P.hayBale(), { x: -12.6, z: -47.2, ry: 1.3 }); put(P.hayBale(), { x: 17.6, z: -42, ry: 1 });
  // 호박밭과 허수아비
  const pk = [P.pumpkin(1), P.pumpkin(2, 0xffc25e)]; for (let i = 0; i < 9; i++) { const x = -15.2 + (i % 3) * 1.7, z = -35.6 + Math.floor(i / 3) * 1.6; put(pk[i % 2], { x: x + (i * 7 % 3) * 0.15, z, ry: i * 2, s: 0.75 + (i * 5 % 4) * 0.16, dy: -0.05 }, { collide: false }); } put(P.scarecrow(), { x: -11.6, z: -35.6, ry: 1.2 }, { collide: false });
  buildTulips(b); buildPasture(b);
  for (const [x, z, ry] of [[-3.4, -11.5, 0], [4.2, -19, 3.1], [-4.6, -37, 0.4], [6.7, -41, 2.9], [5.6, -51, 0], [16.2, -62, 3.3]]) { const { post, bell } = P.bellLamp(3.5), at = { x, y: b.heightAt(x, z) - 0.05, z, ry }; b.add(LP.place(post, at), { collide: false }); b.add(LP.place(bell, at), { mat: 'glow' }); }
  // 마을 울타리와 나무
  for (const f of [[[-6, -14.5], [-14, -14.8], [-20, -17.5]], [[6, -14.5], [13, -15]], [[-4.5, -47], [-1.5, -50.5], [1, -54]], [[-23, -21], [-23, -27]]]) b.add(P.fence(f, (x, z) => b.heightAt(x, z)), { collide: false });
  for (const [x, z, k, s] of [[-22, -13, 0, 1.4], [-24, -37, 2, 1.7], [17, -49, 2, 1.45], [-1.5, -44.5, 0, 1.2], [-8.5, -24.5, 2, 1.05], [-9.5, -53, 1, 1.5], [22.5, -44.5, 0, 1.3]]) { const y = b.heightAt(x, z); b.prop(P.puffTree(k, (x * x) | 0), { x, z, s, dy: -0.15, ry: x }, { collider: LP.cyl(0.35 * s, 0.4 * s, 2.2 * s, 6, 0).translate(x, y - 0.2, z) }); }
  // 덩굴에 막힌 보물 창고 (불을 얻은 뒤 돌아오면 열린다)
  b.vines({ x: -27.6, z: -31, ry: Math.PI / 2, w: 6.4, h: 4.6, blockW: 11, blockH: 26 }); b.chest({ x: -32, z: -31, ry: Math.PI / 2, coins: 15 });
  b.checkpoint({ x: 3.6, z: -16.6, yaw: 0 });
  b.npc({ x: -3.6, z: -16.5, ry: 0.5, name: '몽글 촌장', color: 'lemon', outfit: { hat: 'straw' }, lines: ['어서 와, 말랑이! 무지개가 와장창 깨졌단다.', '심술 먹구름 대왕 짓이야. 별조각을 찾아 주렴!', '점프하고 한 번 더 누르면 공중에서 또 뛰지!'] });
  b.npc({ x: 4.2, z: -34.8, ry: -0.6, name: '꽃님이', color: 'pink', outfit: { hat: 'flower' }, lines: ['버섯집 지붕에 별이 콕 박혔지 뭐야!', '건초를 밟고 폴짝폴짝 올라가 봐.', '코인을 모으면 모자랑 날개도 살 수 있대!'] });
  b.npc({ x: 6.2, z: -57.5, ry: 0.3, name: '벌벌이', color: 'sky', outfit: { back: 'scarf' }, lines: ['으으, 대왕이 고갯길을 꽁꽁 얼려 버렸어.', '저 불의 코인을 먹으면 몸이 후끈해질걸?', '얼음벽에 찰싹 붙거나 불꽃을 쏴 봐!'] });
  b.coinLine([0, -12], [0, -20], 5); b.coinRing(-4.6, b.heightAt(-4.6, -29.5) + 1.1, -29.5, 3, 10); b.coinLine([1.5, -36], [5, -48], 6); b.coinLine([-12, -31], [-23, -31], 5); b.coinLine([-14.5, -38.5], [-15, -42.5], 3);
}
/** 줄 맞춰 심은 튤립밭 */
function buildTulips(b) {
  const { LP } = b, cols = [PAL.coral, 0xffd66b, 0xffa9b8, 0xfff3e2, 0xf58a62], R = LP.rng(12), rows = cols.map(() => []);
  for (const s of [-1, 1]) for (let r = 0; r < 7; r++) { const z = -2.2 - r * 1.5; for (let i = 0; i < 17; i++) { const x = s * (4.6 + i * 0.62) + R.range(-0.12, 0.12) + 0.6 * (z > -4 ? 1 : 0), zz = z + R.range(-0.12, 0.12); if (LP.distToPath(x, zz, M.PATH).d > 2.6 && M.outside(x, zz).d < -1) rows[r % cols.length].push({ x, z: zz, y: b.heightAt(x, zz) - 0.05, ry: R() * 6, s: R.range(1, 1.35) }); } }
  rows.forEach((pts, i) => { const g = P.tulip(cols[i]); for (const p of pts) b.add(LP.place(g.clone(), p), { mat: 'foliage', sway: 0.2 }); });
}
/** 구름양 목장: 통통 뛰며 풀을 뜯고, 가까이 가면 폴짝 피한다 */
function buildPasture(b) {
  const geo = P.sheep(), pink = P.sheep(0xffd9e0);
  [[21.5, -18, 0], [23.6, -21.5, 1], [22.8, -30, 0], [-17.5, -34.5, 0], [-21.5, -38.5, 0]].forEach(([hx, hz, p], i) => { let x = hx, z = hz, dir = i * 2, hop = 0, rest = i * 0.8; b.object(b.mesh(p ? pink : geo), (dt, t, g, o) => {
    const dx = x - g.player.pos.x, dz = z - g.player.pos.z, near = dx * dx + dz * dz < 9; rest -= dt; if (hop <= 0 && (rest < 0 || near)) { hop = 0.5; rest = 1.6 + ((i * 7 + t * 3) % 3); dir = near ? Math.atan2(dx, dz) : Math.hypot(x - hx, z - hz) > 1.8 ? Math.atan2(hx - x, hz - z) : dir + Math.sin(t * 5 + i) * 1.6; }
    let h = 0; if (hop > 0) { hop -= dt; h = Math.sin(Math.max(0, hop) / 0.5 * Math.PI) * 0.55; const nx = x + Math.sin(dir) * dt * 2.4, nz = z + Math.cos(dir) * dt * 2.4; if (M.outside(nx, nz).d < -1.4 && Math.hypot(nx - hx, nz - hz) < 5) { x = nx; z = nz; } }
    o.position.set(x, (b.heightAt(x, z) ?? 0) + h - 0.03, z); o.rotation.y += Math.atan2(Math.sin(dir - o.rotation.y), Math.cos(dir - o.rotation.y)) * Math.min(1, dt * 6); o.rotation.x = hop > 0 ? 0 : Math.max(0, Math.sin(t * 1.1 + i * 2)) * 0.12;
  }); });
}

// ───────────────── ③ 얼음 고개 · ④ 시냇물 ─────────────────
function buildPass(b) {
  b.elementCoin('fire', 9.4, null, -56.2); b.iceWall({ x: 13, z: -70, w: 12, h: 6.4, blockW: 130, blockH: 40 }); b.coinLine([12, -61], [13, -66], 3); b.coinLine([13, -74], [12, -81], 3);
  const { LP } = b; // 고갯길에 흩어진 얼음 조각과 눈
  for (const [x, z, s] of [[8.6, -67.5, 0.7], [17.2, -66.6, 0.9], [16.6, -64.4, 0.45], [9.8, -65.4, 0.4]]) b.prop(LP.crystal({ h: 1.6 * s + 0.5, color: 0xa9e8ff, n: 4, seed: (z * -3) | 0 }), { x, z, dy: -0.1 }, { mat: 'std', collide: false });
}
/** 거인의 꽃동산: 꽃 그늘 사이로 휘어지는 길, 벌통, 물뿌리개, 소풍 자리 */
function buildGarden(b) {
  const { LP } = b, open = { collide: false }, cols = [[PAL.petal, 0xffcf4d], [PAL.pink, 0xffcf4d], [PAL.coral, 0xffe28a], [0xffe07a, PAL.coral], [0xc9b4f5, 0xffe28a]], R = LP.rng(33);
  const spots = [[4.5, -88.5, 5.4], [6.8, -91, 4], [2.4, -96.5, 4.6], [-1.5, -98.5, 3], [-14.5, -92.5, 6], [-17.5, -96, 4.4], [-16, -104, 5.6], [-12.6, -108.4, 4.2], [-1, -103, 3.6], [1.2, -106.4, 5], [13.5, -107, 5.8], [16.5, -102.5, 4.4], [17.5, -108.8, 3.4], [-3.6, -114.5, 5], [-7, -112.6, 3.4], [14.8, -114.5, 4], [5, -118.4, 3.2]];
  spots.forEach(([x, z, h], i) => { if (LP.distToPath(x, z, M.PATH).d < 3.4) return; const [c, k] = cols[i % 5]; b.prop(P.giantFlower({ h, r: h * R.range(0.31, 0.38), color: c, center: k, seed: i, n: 8 + i % 4, tilt: R.range(0.25, 0.6) }), { x, z, ry: R.range(-1, 1), dy: -0.1 }, open); });
  b.prop(P.skep(1.1), { x: -15.5, z: -99.2, ry: 1.1, dy: 0.1 }); b.prop(P.wateringCan(), { x: 13.6, z: -98.4, ry: 2.5, dy: -0.15, rz: 0.06 }); b.prop(P.picnic(), { x: 6, z: -100, dy: 0.06, ry: 0.4 }, open);
  FX.bees(b, P.bee(), [[-15.5, b.heightAt(-15.5, -99.2) + 2.6, -99.2], [-6, b.heightAt(-6, -96) + 2.4, -96]]);
  for (const [x, z, k, s] of [[-19.5, -89.5, 2, 1.7], [18.5, -93, 0, 1.6], [-20, -110, 0, 1.7], [19, -112, 2, 1.6]]) { const y = b.heightAt(x, z); if (M.outside(x, z).d < 0.5) b.prop(P.puffTree(k, (x * x) | 0), { x, z, s, dy: -0.2, ry: z }, { collider: LP.cyl(0.4 * s, 0.45 * s, 2.2 * s, 6, 0).translate(x, y, z) }); }
  b.coinLine([8, -86.6], [-1, -91], 5); b.coinLine([-9, -98], [-6, -106], 5); b.coinLine([4, -111.4], [9.4, -118], 4); b.coinRing(6, null, -100, 2.8, 8); b.heart(6, null, -98.2);
  b.enemy({ x: -4, z: -93.5, range: 2.6, color: 0x9a77d6 });
}
function buildStream(b) {
  const { LP } = b, S = M.STREAM;
  b.checkpoint({ x: 14.6, z: -119, yaw: 0.35 }); 
  const br = P.bridge(14.5, 3.6, 1.2), bz = M.streamZ(2) + 0.1, by = Math.max(b.heightAt(2, bz + 6.8), b.heightAt(2, bz - 6.8)) + 0.12; b.add(LP.place(br.geo, { x: 2, y: by, z: bz }), { collider: LP.place(br.deck, { x: 2, y: by, z: bz }) });
  for (let i = 0; i < 7; i++) { const t = i / 6; b.coin(2, by + Math.sin(t * Math.PI) * 1.2 + 0.95, bz + 6 - t * 12); }
  // 징검다리
  for (let i = 0; i < 4; i++) { const z = M.streamZ(-13) + 4.2 - i * 2.8, x = -13 + (i % 2 ? 0.5 : -0.5); b.add(LP.place(LP.cyl(1.25, 1.5, 2.6, 8, 0xd9c7ae, { up: 0xf1e3c6, jitter: 0.09, seed: i }), { x, y: S.y - 2.15, z, ry: i })); b.coin(x, S.y + 1.4, z); }
  // 물레방앗간
  const my = b.heightAt(15.5, -130.5) - 0.2; b.add(LP.place(P.waterMill(), { x: 15.5, y: my, z: -130.4, ry: -Math.PI / 2 })); const wheel = b.mesh(P.millWheel(2.3, 1.1)); wheel.rotation.order = 'YXZ'; wheel.rotation.y = Math.PI / 2; wheel.position.set(15.5, S.y + 1.6, -133.9 - 0.6); b.object(wheel, (dt) => { wheel.rotation.x += dt * 0.7; });
  // 폭포 뒤 비밀 공간 (별 ②)
  FX.waterfall(b, { x: -31.2, y: S.y - 0.1, z: -140.2, w: 8.4, h: 15.6, ry: Math.PI / 2, bulge: 1.6 });
  for (const [x, y, z, w, h, d, s] of [[-39, 15.6, -140.4, 16, 3.2, 14, 1], [-34.6, 13.6, -134, 8, 5, 6, 2], [-36, 13.4, -147.4, 9, 4.6, 5, 3]]) b.add(LP.place(LP.paint(LP.roughen(new b.THREE.BoxGeometry(w, h, d, 4, 2, 4), 0.55, s), 0xcfa583, { up: 0x86cc5c, top: 0xe6c79c, jitter: 0.07 }), { x, y, z }), { collide: false });
  b.star(-37, null, -140.5); b.coinLine([-22, -148.6], [-31, -147.4], 5); b.coin(-34, null, -144.5);
  for (const [x, z, s] of [[-9, -133.6, 1], [-18.5, -134.6, 1.2], [8.5, -133.4, 1], [22, -134, 1.3], [-6.5, -146.6, 1.1], [10, -145.8, 1], [20, -144.8, 1.2], [-25.5, -134.8, 1.2]]) b.prop(P.cattail((x * 3 + 90) | 0), { x, z, s, dy: -0.25 }, { mat: 'foliage', cast: false, sway: 0.05 });
  for (const [x, z, k, s] of [[-14, -126.5, 0, 1.5], [-20, -129, 2, 1.7], [19, -123.5, 3, 1.3], [24, -127, 0, 1.4], [14, -151, 2, 1.6], [21, -154, 0, 1.5], [-23, -154, 1, 1.5], [-16.5, -153.5, 3, 1.2]]) { const y = b.heightAt(x, z); if (M.outside(x, z).d < 1) b.prop(P.puffTree(k, (x * x) | 0), { x, z, s, dy: -0.2, ry: z }, { collider: LP.cyl(0.35 * s, 0.4 * s, 2.2 * s, 6, 0).translate(x, y, z) }); }
  b.prop(P.giantFlower({ h: 5, r: 1.6, color: 0xffd6dc, center: PAL.coral, seed: 5 }), { x: -5.5, z: -125.6, ry: 0.7 }, { collide: false }); b.prop(P.giantFlower({ h: 3.6, r: 1.2, seed: 6 }), { x: -7.6, z: -127.6, ry: 0.4 }, { collide: false });
  // 바운스 버섯 언덕
  b.sign({ x: -1.4, z: -151.2, ry: 0.2, text: '분홍 버섯을 밟으면 슈웅! 하늘까지 뛰어올라.' });
  b.bounce({ x: -6, z: -153.6, r: 1.6, power: 21.5 }); b.bounce({ x: 4.5, z: -154.2, r: 1.4, power: 21.5, color: 0xffb45e });
  for (const [x, z, h, r, c, s] of [[-12.8, -155, 5.2, 2.5, 0xff8d80, 1], [-16.4, -151.6, 2.6, 1.7, 0xffc067, 4]]) b.prop(P.shelfMushroom(r, h, c, s), { x, z });
  cliffRocks(b, -158.5, [[-18.5, 1.8], [-9.6, 1.1], [1.6, 1.5], [12.5, 1.9], [19, 1.4]]);
  drapeIvy(b, -158.5, [[-14.5, 3.4], [-1.2, 3], [9.4, 3.2], [15.5, 3]]);
  b.coinArc([-6, b.heightAt(-6, -153.6) + 2.4, -153.6], [-8, b.heightAt(-8, -163) + 1, -162.5], 6, 2.6); b.chest({ x: 6.6, z: -161.6, ry: -0.3, coins: 10 }); b.coinArc([4.5, b.heightAt(4.5, -154) + 2.4, -154], [6, b.heightAt(6, -160.5) + 1, -160.2], 5, 2.6);
}

/** 턱 가장자리를 찾아 담쟁이를 늘어뜨린다. list:[[x, 폭]...] */
function drapeIvy(b, zc, list) {
  for (const [x, w] of list) { let z = zc + 4; const top = b.heightAt(x, zc - 4); while (z > zc - 4 && b.heightAt(x, z) < top - 0.7) z -= 0.1; b.add(b.LP.place(P.ivy(w, 3.4, (x * 7 + 200) | 0, x > 0 ? PAL.coral : PAL.pink), { x, y: b.heightAt(x, z) + 0.15, z: z + 0.25, rx: -0.3 }), { mat: 'foliage', cast: false, sway: 0 }); }
}

// ───────────────── ⑤ 불타는 숲길 ─────────────────
function buildForest(b) {
  const { LP } = b;
  b.checkpoint({ x: -5.4, z: -164.5, yaw: 0.35 });
  for (const [x, z, r, h, s] of [[-25, -166, 2, 16, 1], [6.5, -167.5, 1.8, 15, 2], [-24, -175.5, 1.7, 17, 3], [-1.8, -174.8, 1.8, 16, 4], [-19.6, -196.6, 1.7, 15, 5], [1.6, -195.8, 1.8, 17, 6]]) { const y = b.heightAt(x, z) - 0.4; b.add(LP.place(P.elderTree({ r, h, seed: s, leaf: s % 2 ? 0x4fae66 : 0x62ba5a, top: s % 3 ? 0xb4e97c : 0xd6f489 }), { x, y, z, ry: s * 1.3 }), { collider: LP.cyl(r * 0.8, r * 1.1, h, 8, 0).translate(x, y, z) }); }
  for (const [x, z, h, r, c, s] of [[-20.5, -169.5, 4.6, 2.6, PAL.coral, 2], [-20, -172.6, 2.8, 1.7, 0xffb765, 3], [2.6, -171.5, 3.6, 2.1, 0xffa9b8, 4], [-17, -199, 7.4, 2.6, 0xffb765, 5]]) b.prop(P.shelfMushroom(r, h, c, s), { x, z, dy: -0.1 });
  const ferns = b.randomPoints([-27, -203, 8, -161], 46, { seed: 61, minDist: 1.8, scale: [0.8, 1.5], ok: (x, z) => M.outside(x, z).d < -0.4 && LP.distToPath(x, z, M.PATH).d > 3 }); b.scatter(P.fern(1), ferns.filter((p) => p.r < 0.6), { mat: 'foliage', sway: 0.12 }); b.scatter(P.fern(2, 0x7cc95f), ferns.filter((p) => p.r >= 0.6), { mat: 'foliage', sway: 0.12 });
  for (const [x, z, c, s] of [[-17.2, -166.5, 0x8ff0d0, 1.2], [-4.4, -171.5, 0xffd58a, 1], [-17.6, -177, 0xffb0c4, 1.1], [-8.4, -178.5, 0x8ff0d0, 0.9], [-15.6, -192.5, 0x8ff0d0, 1.1], [-3.8, -191.8, 0xffb0c4, 1], [-14.8, -200.6, 0xffd58a, 1.2], [-0.8, -199.6, 0x8ff0d0, 1.1]]) { const g = P.glowShrooms(c, s * 10 + x | 0), at = { x, y: b.heightAt(x, z) - 0.05, z, s: s * 1.3 }; b.add(LP.place(g.stem, at), { collide: false }); b.add(LP.place(g.cap, at), { mat: 'softglow' }); }
  FX.sunShafts(b, [[-13, 8.6, -169, 2.6, 17], [-7.5, 8.6, -174, 1.8, 16], [-17, 8.6, -177, 1.5, 15], [-8, 8.6, -197, 2.4, 17], [-14.5, 8.6, -194, 1.6, 15]]);
  b.enemy({ x: -9.6, z: -167.5, range: 2.4, color: 0x7c9be0 }); b.elementCoin('water', -12, null, -174); b.coinLine([-13, -177.5], [-14, -181.4], 3);
  b.fireWall({ x: -14, z: -185, w: 11.4, h: 4.6, blockW: 130, blockH: 40 });
  for (const [x, z, ry] of [[-19.3, -183.2, 0.5], [-9.4, -182.8, -0.7], [-9.8, -187.6, 0.8]]) b.prop(LP.merge([LP.cyl(0.35, 0.55, 1.5, 7, 0x4a3a3c, { jitter: 0.15 }), LP.place(LP.cone(0.3, 0.9, 5, 0x5a4644), { y: 1.35, rz: 0.4 })]), { x, z, ry, dy: -0.1 }, { collide: false });
  b.coinLine([-13.6, -188], [-10.4, -193], 4); b.enemy({ x: -10, z: -192, range: 2.6, color: 0x9a77d6 });
  // 새싹 절벽: 새싹에 올라탄 채 물을 주면 함께 쑥 올라간다. 떨어져도 낮은 새싹→높은 새싹으로 다시 오를 수 있다
  b.sprout({ x: -10.6, z: -196.4, height: 2.8 }); b.sprout({ x: -5.8, z: -201.4, height: 5.7, r: 1.8 });
  for (let i = 0; i < 4; i++) b.coin(-5.8, b.heightAt(-5.8, -201) + 1.4 + i * 1.5, -201.4); b.coinArc([-5.6, b.heightAt(-5.8, -201) + 7.4, -203.2], [-4.6, b.heightAt(-4.6, -207) + 1, -207], 4, 1); b.heart(-15.5, null, -193.5);
}

// ───────────────── ⑥ 거울 연못 ─────────────────
function buildPond(b) {
  const { LP, THREE } = b, W = M.POND.y;
  b.checkpoint({ x: -6.4, z: -210.6, yaw: 0 }); b.elementCoin('ice', 0, null, -215);
  // 큰 폭포가 떨어지는 바위 봉우리
  const mesa = []; for (const [x, y, z, r0, r1, h, s] of [[-36, 0, -250, 9, 13, 24, 1], [-37, 21, -251, 7.4, 10, 15, 2], [-38, 34, -252, 6.2, 7.6, 8, 3], [-28, 0, -256, 5, 7, 27, 4], [-43, 0, -240, 5, 8, 29, 5]]) mesa.push(LP.place(LP.paint(LP.roughen(new THREE.CylinderGeometry(r0, r1, h, 9, 4), 0.8, s).translate(0, h / 2, 0), 0xc79f86, { up: 0x8ed35c, top: 0xeccfa4, jitter: 0.08 }), { x, y, z, ry: s })); b.add(LP.merge(mesa), { collide: false });
  for (const [x, y, z, k, s] of [[-40, 41.6, -253, 2, 1.6], [-35.5, 41.7, -255.5, 0, 1.3], [-28, 26.6, -257, 0, 1.5], [-43, 28.6, -240, 2, 1.4]]) b.add(LP.place(P.puffTree(k, (s * 10) | 0), { x, y, z, s }), { collide: false });
  FX.waterfall(b, { x: -27.6, y: W - 0.2, z: -241.4, w: 8, h: 28, ry: 0.78, bulge: 3.6, speed: 1.2 });
  // 수련과 갈대
  const pads = [];
  for (const [x, z, r, f] of [[-9, -226, 1.7, 1], [-12.4, -228.6, 1.2, 0], [8.4, -225.5, 1.4, 1], [19, -226.5, 1.8, 1], [21.6, -229, 1.1, 0], [-17, -235, 1.9, 1], [-6.6, -238.5, 1.2, 0], [-8.8, -240, 1.6, 1], [6.8, -242, 1.5, 1], [22, -241, 1.6, 1], [5, -230.6, 1, 0], [-20.5, -228, 1.3, 1]]) pads.push(LP.place(P.lilyPad(r, !!f, x), { x, z, ry: x }));
  b.object(b.mesh(LP.merge(pads), 'std', false), (dt, t, g, o) => { o.position.y = W + 0.05 + Math.sin(t * 1.1) * 0.05; });
  for (const [x, z, s] of [[-15, -222, 1.2], [-20, -222.4, 1.3], [13, -222.2, 1.2], [18, -222, 1], [-8, -221.6, 0.9], [-22, -245, 1.3], [22.5, -245.6, 1.3]]) b.prop(P.cattail((x * 3 + 90) | 0), { x, z, s, dy: -0.2 }, { mat: 'foliage', cast: false, sway: 0.05 });
  cliffRocks(b, -205, [[-16, 1.6], [-11, 1.2], [-1.2, 1.3], [5.6, 1.7]]);
  drapeIvy(b, -205, [[-13.5, 3], [0.6, 3.2]]); drapeIvy(b, -249, [[-14, 3.6], [-6, 3], [6.4, 3], [14.5, 3.6]]);
  b.coinLine([0, W + 1.1, -223], [0, W + 1.1, -240], 8); b.geyser({ x: 0, y: W - 0.15, z: -245.8, h: 3.8, r: 1.5 }); b.coinArc([0, W + 5.2, -246], [0, b.heightAt(0, -252.5) + 1, -252.5], 4, 1);
  // 별 ③: 분수를 얼려야 오를 수 있는 학 둥지 바위
  const px = 15.5, pz = -235; b.add(LP.place(LP.paint(LP.roughen(new THREE.CylinderGeometry(1.9, 2.7, 9.6, 9, 5), 0.22, 7).translate(0, 4.8, 0), 0xcfa583, { up: 0x8ed35c, top: 0xeccfa4, jitter: 0.08 }), { x: px, y: W - 3.3, z: pz })); b.add(LP.place(nest(b), { x: px, y: W + 6.25, z: pz }), { collide: false });
  b.star(px, W + 7.9, pz); b.geyser({ x: 11, y: W - 0.15, z: -233.6, h: 3.8, r: 1.4 }); b.coinLine([2.5, W + 1.1, -229.5], [8.2, W + 1.1, -232.8], 4);
}
function nest(b) { const { LP } = b, R = LP.rng(9), p = []; for (let i = 0; i < 34; i++) { const a = i / 34 * 6.283 * 2, r = 1.15 + R.range(-0.12, 0.14); p.push(LP.place(LP.cyl(0.05, 0.05, 1.5, 4, i % 2 ? PAL.wood : PAL.straw).translate(0, -0.75, 0), { x: Math.cos(a) * r, y: 0.12 + (i / 34) * 0.32, z: Math.sin(a) * r, rx: Math.PI / 2, ry: -a + R.range(-0.3, 0.3) })); } return LP.merge(p); }

// ───────────────── ⑦ 하늘나무 ─────────────────
function buildSkyTree(b) {
  const { LP } = b, y = b.heightAt(0, -292) ?? 21, T = P.skyTree(), at = { x: TREE.x, y, z: TREE.z }, on = (pts) => pts.map(([x, h, z]) => [x, z > 14 ? h + (b.heightAt(TREE.x + x, TREE.z + z) ?? y) - y : h, z]);
  b.add(LP.place(T.trunk, { ...at, s: 1.12 })); b.add(LP.place(T.leaves, { ...at, s: 1.12 }), { collide: false });
  const roots = [[[[-2.5, 6.8, 2], [-7.4, 5, 6.5], [-11, 3.4, 12], [-13, 1, 20], [-17, 0.4, 27], [-20, -1.6, 34]], 2.1, 0.5], [[[2.5, 6.8, 2], [7.4, 5, 6.5], [11, 3.6, 11], [14, 1.4, 19], [15.5, 0.6, 27], [21, -1.6, 33]], 2.1, 0.5], [[[-8, 3, 2], [-15, 1.5, 5], [-19, 1, 12], [-24, -1, 15]], 1.8, 0.5], [[[8, 3, 2], [15, 1.4, 4], [19, 0.8, 11], [24, -1, 13]], 1.8, 0.5]];
  roots.forEach(([p, a, c], i) => b.add(LP.place(P.root(on(p), a, c, i + 1), at)));
  // 길 위로 휘어진 뿌리 문
  b.add(LP.place(P.root([[-14, -4, 30], [-11.5, 5, 29], [-5, 9.4, 28.4], [3, 9.8, 28], [10.5, 5.6, 28.6], [13.5, -4, 30]], 0.95, 0.8, 9), at), { collide: false });
  b.goal({ x: 0, z: -288 });
  // 초롱 열매
  [[-7.6, 8.2, 28.6, 2.2], [-3.2, 9.6, 28.2, 3], [5.4, 9, 28.1, 2.4], [8.6, 7, 28.4, 1.6], [-9, 31, 9, 13], [8, 31, 10, 11], [13, 34, 4, 15], [-15, 34, 6, 17], [-4, 32, 14, 9], [5, 32, 14, 14]].forEach(([x, h, z, len], i) => { const { cord, fruit } = P.lanternFruit(len), g = new b.THREE.Group(); g.add(b.mesh(cord, 'std', false), b.mesh(fruit, 'glow', false)); g.position.set(TREE.x + x, y + h, TREE.z + z); b.object(g, (dt, t) => { g.rotation.z = Math.sin(t * 0.9 + i * 1.3) * 0.07; g.rotation.x = Math.cos(t * 0.7 + i) * 0.05; }); });
  b.coinLine([0.6, -255.5], [7.4, -262.5], 5); b.coinLine([6, -264.5], [-4, -272], 6); b.coinLine([-3.6, -275.5], [-0.6, -281], 3);
  for (const [x, z, h, c, k] of [[-7, -258, 4, PAL.pink, 0xffcf4d], [-10, -260.5, 2.8, PAL.petal, 0xffcf4d], [13, -258.5, 4.4, PAL.petal, PAL.coral], [15, -262, 3, PAL.coral, 0xffe28a], [-10.4, -270, 3.6, 0xffe07a, PAL.coral], [5.5, -271, 3, PAL.pink, 0xffcf4d], [-8, -285, 3.4, PAL.petal, PAL.coral], [8, -285.5, 3.8, PAL.pink, 0xffcf4d]]) b.prop(P.giantFlower({ h, r: h * 0.33, color: c, center: k, seed: h * 10 | 0 }), { x, z, ry: x < 0 ? 0.6 : -0.6 }, { collide: false });
  for (const [x, z, s] of [[-15, -262, 1.3], [16.5, -268, 1.4], [-16, -279, 1.2]]) b.prop(P.puffTree(2, s * 10 | 0), { x, z, s, dy: -0.2 }, { collide: false });
}

/** 턱 아래 바위 무더기: 밋밋한 절벽 면을 끊어 준다 */
function cliffRocks(b, zc, list) {
  const { LP } = b; for (const [x, s] of list) { let z = zc + 5; const low = b.heightAt(x, zc + 5); while (z > zc - 3 && b.heightAt(x, z) < low + 0.8) z -= 0.1; b.prop(LP.rock(s, 0xe6c49c, { seed: (x * 5 + 200) | 0, top: 0xfff1cf, flat: 0.95 }), { x, z: z + s * 0.25, y: low - 0.35, ry: x }, { collide: false }); b.prop(LP.rock(s * 0.5, 0xf2dcb2, { seed: (x * 3 + 90) | 0 }), { x: x + s * 1.1, z: z + s * 0.7, y: low - 0.2, ry: x }, { collide: false }); }
}
/** 멀리 있는 작은 물체를 40m 띠로 묶어 카메라에서 먼 띠를 통째로 숨긴다 (드로우콜 절약) */
function cullByBand(b) {
  const bands = new Map(), small = b.scene.children.filter((o) => !o.isInstancedMesh && !o.isLight && (o.position.x || o.position.z) && o.geometry?.type !== 'IcosahedronGeometry');
  const put = (o, z) => { const k = Math.round(z / 40); if (!bands.has(k)) { bands.set(k, new b.THREE.Group()); b.scene.add(bands.get(k)); } bands.get(k).add(o); };
  for (const o of small) { if (o.userData.landmark || o.children.some((c) => c.isLight)) continue; put(o, o.position.z); }
  for (const o of b.scene.children.filter((c) => c.isInstancedMesh && c.count > 40 && c.geometry.attributes.position.count === 15)) { o.computeBoundingSphere(); put(o, o.boundingSphere.center.z); } // 풀도 멀면 숨긴다
  const upd = (z) => bands.forEach((g, k) => { g.visible = Math.abs(k * 40 - z) < 118; }); upd(b.level.def.spawn.z); b.animate((dt, t, game) => upd(game.camera.cam.position.z));
}
/** 월드 곳곳의 생명 */
function buildLife(b) {
  const at = (x, z) => [x, b.heightAt(x, z), z];
  FX.butterflies(b, P.butterfly(), [at(-6, 23), at(-9, -6), at(9, -7), at(5, -32), at(-5, -124), at(-10, -166), at(-9, -196), at(8, -217), at(-9, -260), at(9, -268), at(-12, -95), at(3, -105), at(14, -108)]);
  FX.birds(b, P.bird(), [18, 30, -40]); FX.birds(b, P.bird(), [0, 48, -270], 5);
  const w = M.POND.y, s = M.STREAM.y; FX.fishes(b, P.fish(), [[-5.5, w, -231, 0.6], [6, w, -237, 2.4], [14, w, -241, 4], [-14, w, -230, 1.2], [9, s, -139.4, 1.5], [-6, s, -139.6, 4.6]]);
}

export default {
  id: 'meadow', name: '초록 초원마을', subtitle: '봄바람 살랑, 모험이 시작되는 언덕',
  spawn: { x: 0, z: 38, yaw: 0 }, killY: -13,
  theme: {
    sky: { top: 0x4fb4ec, mid: 0xa6ecdf, bottom: 0xfff3d2, sunSize: 1.2 },
    sun: { dir: [0.72, 0.68, 0.24], color: 0xffeecb, intensity: 2.75, shadow: 0.72 }, hemi: { sky: 0xdceaff, ground: 0xd3b7a0, intensity: 1.45 },
    fog: { color: 0xc9f1e6, glow: 0xfff0c4, near: 70, far: 640, height: [-6, 16, 0.75] }, rim: { color: 0xfff4c8, strength: 0.4 }, wind: 0.42,
    clouds: { count: 13, color: 0xffffff, bottom: 0xcfeef0, yMin: 34, yMax: 92, rMin: 130, rMax: 230, size: 1.25 },
    ambient: { count: 170, colors: [0xffc2cc, 0xffe3e0, 0xffffff, 0xff9d9b], size: 0.15, vel: [0.9, -0.55, 0.35], sway: 0.8 },
    grade: { exposure: 1.0, saturation: 1.04, contrast: 1.05, lift: 0x04070c, gain: 0xfffdf6, vignette: 0.2, bloom: 0.28, bloomThreshold: 1.0 },
  },
  build(b) { buildLand(b); buildStartHill(b); buildVillage(b); buildPass(b); buildGarden(b); buildStream(b); buildForest(b); buildPond(b); buildSkyTree(b); buildHillForest(b); buildGroundCover(b); buildLife(b); cullByBand(b); },
  onStart(game) { if (!game.debug) this.playIntro(game); },
  playIntro(game) { FX.intro(game, [{ pos: [30, 62, -214], look: [0, 52, -306] }, { pos: [18, 40, -150], look: [-4, 24, -236] }, { pos: [20, 26, -62], look: [-4, 9, -62] }, { pos: [12, 28, 2], look: [-4, 9, -30] }, { pos: [0, 36, 52], look: [0, 30, 30] }]); },
  route: [
    { to: [0, 33.6] }, { to: [0.2, 27.5], jump: true }, { to: [4.8, 14] }, { to: [3.6, 3] }, { to: [0, -9] }, { to: [0, -21] }, { to: [2, -34] }, { to: [4, -45] }, { to: [9.4, -56.2], element: 'fire' },
    { to: [13, -67], attack: true, until: (g) => !g.level.entities.some((e) => e.hintKey === 'icewall' && e.active) }, { to: [13, -77] }, { to: [10, -85] }, { to: [-1, -91] }, { to: [-9, -99] }, { to: [-5, -107] }, { to: [6, -112] }, { to: [10, -121] }, { to: [4, -131] }, { to: [2, -134] }, { to: [2, -147] }, { to: [-3.4, -151.5] },
    { to: [-6, -153.6], air: true, r: 1.2, until: (g) => g.player.vel.y > 14 }, { to: [-8, 7.8, -163] }, { to: [-12, -174], element: 'water', attack: true }, { to: [-14, -182], attack: true, until: (g) => !g.level.entities.some((e) => e.hintKey === 'firewall' && e.active) }, { to: [-13.4, -189] }, { to: [-9, -194], attack: true },
    { to: [-5.8, -200], r: 0.6 }, { to: [-5.8, 13.3, -202], r: 0.8, wait: 0.5 }, { to: [-4.4, -207.5], double: true, jump: true }, { to: [0, -215], element: 'ice' }, { to: [0, -226] }, { to: [0, -240] }, { to: [0, -244], attack: true, r: 1 }, { to: [0, 18, -245.8], r: 1 }, { to: [0, 21, -253], jump: true, double: true }, { to: [8, -263] }, { to: [-5, -273] }, { to: [0, -282] }, { to: [0, -288] },
  ],
};
