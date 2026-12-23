// 반짝 설원 — 오로라가 흐르는 보랏빛 황혼의 설국.
// 흐름: 통나무 마을(불) → 소나무 숲 → 얼음 미끄럼틀 → 얼어붙은 고래 협곡(연속 얼음벽) → 빙산 바다(얼음) → 수정 협곡 → 분수 계단(얼음) → 얼음 궁전(불)
import * as P from './snow/props.js';
import * as A from './snow/actors.js';
import { SEA, COURT_Y, POND, along, onTrail, field, onSlide, height, color } from './snow/terrain.js';

const C = P.C, PI = Math.PI;
const WHALE_Z = -190;
const LINK = 'snow-palace';

/** 모델 묶음({std,soft,hull,…})을 배치한다. hull이 있으면 그 단순 형태로만 충돌 */
function put(b, m, at, o = {}) {
  const p = { ...at, y: at.y ?? (b.heightAt(at.x, at.z) ?? 0) + (at.dy ?? 0) };
  if (m.std) b.prop(m.std, p, { collide: !!m.hull || !!o.collide, collider: m.hull ? b.LP.place(m.hull.clone(), p) : undefined, cast: o.cast ?? true });
  if (m.soft) b.prop(m.soft, p, { mat: 'softglow', collide: false }); if (m.glow) b.prop(m.glow, p, { mat: 'glow', collide: false });
  return p;
}
/** 길 가장자리에 세운다: u=길 노드 번호, side=±1, off=가장자리에서 바깥으로. 길 쪽을 바라본다 */
const edge = (u, side, off, extra = {}) => { const a = along(u, side, off); return { x: a.x, z: a.z, ry: a.face, ...extra }; };

/** 꺾은선을 따라 좌우로 번갈아 찍힌 발자국 */
function footprints(b, pts, gap = 0.75) {
  const geo = P.pawPrint(), out = []; let side = 1;
  for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), ry = Math.atan2(-(bx - ax), -(bz - az)); for (let d = 0; d < L; d += gap) { side = -side; const x = ax + (bx - ax) * d / L + Math.cos(ry) * side * 0.24, z = az + (bz - az) * d / L - Math.sin(ry) * side * 0.24, y = b.heightAt(x, z), h = 0.3; out.push(b.LP.place(geo.clone(), { x, y: y + 0.05, z, ry, rx: Math.atan2(b.heightAt(x - Math.sin(ry) * h, z - Math.cos(ry) * h) - y, h) })); } }
  b.add(b.LP.merge(out), { collide: false, cast: false });
}

// ───────────────────────── 구역별 제작 ─────────────────────────
function village(b) {
  // 오두막: 앞의 두 채는 첫 화면의 액자, 나머지는 광장을 둘러싼다
  const homes = [[-13, 13.5, 1.05, 1.12, C.orange, 1], [14.5, 12, -1.15, 1.05, 0x5fa9b8, 2], [-18.5, -1, 1.45, 1.15, C.red, 3], [17.4, -10.5, -0.95, 0.95, C.orange, 4]], smoke = [];
  for (const [x, z, ry, s, door, seed] of homes) { const m = P.cabin({ door, seed, w: seed % 2 ? 6 : 6.8, d: seed % 3 ? 5 : 5.8 }), p = put(b, m, { x, z, ry, s, dy: -0.15 }), [cx, cy, cz] = m.chimney; smoke.push([x + (cx * Math.cos(ry) + cz * Math.sin(ry)) * s, p.y + cy * s, z + (-cx * Math.sin(ry) + cz * Math.cos(ry)) * s]); }
  A.chimneySmoke(b, smoke);
  put(b, P.igloo(3.2), { x: 11.2, z: -18.2, ry: -0.55, s: 0.95, dy: -0.1 }); put(b, P.igloo(2.2, 5), { x: 20.2, z: 3.4, ry: -1.4, dy: -0.1 });
  put(b, P.wishTree(), { x: -11.5, z: -10, dy: -0.2 });
  // 광장: 모닥불, 연못, 썰매, 눈사람 가족
  put(b, P.campfire(), { x: -5.5, z: 1 }); A.flame(b, -5.5, b.heightAt(-5.5, 1) + 0.25, 1);
  for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; b.prop(b.LP.rock(0.55, C.snow, { flat: 0.55, seed: i }), { x: POND.x + Math.cos(a) * (POND.r + 0.5), z: POND.z + Math.sin(a) * (POND.r + 0.5), ry: i, s: 0.8 + (i % 3) * 0.2, dy: -0.15 }, { collide: false }); }
  [[4.4, 0.5, 0, C.orange], [4.4, 0.5, PI, 0x5fb8c8], [2.4, -0.7, 1, C.red]].forEach(([r, speed, phase, scarf]) => A.skater(b, { x: POND.x, z: POND.z, y: b.heightAt(POND.x, POND.z) + 0.02, r, speed, phase, s: 0.75, look: { scarf } }));
  put(b, P.sled(), { x: 5.6, z: 16.5, ry: 0.6 });
  put(b, P.snowman({ hat: 'top', seed: 1 }), { x: -5.6, z: 14.5, ry: 0.7 }); put(b, P.snowman({ hat: 'bucket', scarf: 0x5fb8c8, seed: 2, tilt: -0.07 }), { x: -7.4, z: 12.3, ry: 0.8, s: 0.72 }); put(b, P.snowman({ hat: 'cone', scarf: C.red, seed: 3 }), { x: 5.4, z: -14.5, ry: -0.5, s: 0.9 });
  const lamps = [[-3.8, 16, 1], [3.8, 9.5, -1], [-4, -5.5, 1], [4.4, -9.5, -1], [-4.2, -18.5, 1], [4.2, -21.5, -1]];
  for (const [x, z, s] of lamps) put(b, P.lampPost(s), { x, z });
  // 랜턴 줄: 카메라보다 높은 기둥 사이에 건다
  const poles = [[-9.5, 7.5], [9.8, 6.5], [-7.4, -4.5], [8.4, -8.5], [-6.6, -17.5], [7.2, -19.5]].map(([x, z]) => { put(b, P.pole(8.8), { x, z }); return [x, b.heightAt(x, z) + 8.6, z]; }); for (let i = 0; i < 6; i += 2) A.swingingLanterns(b, poles[i], poles[i + 1], i);
  // 전망대 난간과 비탈길 울타리
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const z = 30 - i * 2.9; b.prop(P.fence(), { x: s * (4.4 + i * 0.35), z, ry: PI / 2 - s * 0.12, rx: 0, dy: -0.12 }); }
  put(b, P.lampPost(1), { x: -4.6, z: 32.4 }); put(b, P.lampPost(-1), { x: 4.6, z: 32.4 });
  put(b, P.villageGate(10.4), { x: 0, z: -25.4, dy: -0.2 }); for (const s of [-1, 1]) put(b, P.palisade(5.2, 3 + s), { x: s * 8.2, z: -25.2, ry: s * 0.12, dy: -0.4 });
  const f = P.floorFlake(3.4, 0xb4dcf6); b.prop(f, { x: 0, z: 1.5, dy: 0.02 }, { collide: false, cast: false });
  footprints(b, [[1.6, 28], [2.2, 14], [1.4, 6], [7.5, 9]]); footprints(b, [[-14, 6], [-8.8, 2.6]]); footprints(b, [[2.2, -4], [2, -14], [7.6, -15.4]]);
}

function forest(b, R) {
  // 숲: 길 가장자리엔 큰 나무(전경), 뒤로 갈수록 빽빽하게
  const pines = [1, 2, 3, 4, 5, 6, 7].map((i) => P.snowPine(4.4 + i * 0.95, i)), frost = [1, 2, 3].map((i) => P.frostTree(4 + i, i));
  const pts = b.randomPoints([-68, -160, 68, 62], 340, { seed: 31, minDist: 3.5, scale: [0.85, 1.25], ok: (x, z) => { const e = field(x, z).e; return e > 1.4 && (z > -100 || (z > -112 && Math.abs(x - 6) > 20) || Math.abs(x) > 40) && Math.hypot(x + 11.5, z + 10) > 6 && !(z < -34 && Math.abs(x - 6) < 13); } });
  for (const p of pts) { const near = field(p.x, p.z).e < 9, m = p.r > 0.88 ? frost[(p.r * 99 | 0) % 3] : pines[(p.r * 97 | 0) % 7]; put(b, m, { x: p.x, z: p.z, ry: p.ry, s: p.s * (near ? 1 : 1.25), dy: -0.25 }, { cast: near }); }
  for (const [u, s, off, k] of [[4.4, 1, 0.4, 6], [4.8, -1, 0.6, 5], [5.4, 1, 0.2, 7], [5.9, -1, 0, 3], [6.35, -1, 0.5, 6], [6.6, 1, 0, 4], [7.2, 1, 0.6, 7], [7.45, -1, 0.6, 5]]) put(b, pines[k - 1], edge(u, s, off, { s: 1.15, dy: -0.2 })); // 길가 큰 나무
  put(b, P.snowman({ hat: 'bucket', scarf: C.violet, seed: 7 }), edge(6.05, 1, -1.5, { s: 2.3, dy: -0.2, ry: -0.35 })); // 집채만 한 눈사람
  put(b, P.snowman({ hat: 'cone', scarf: 0x5fb8c8, seed: 8 }), edge(6.12, 1, -4.6, { s: 0.7, ry: -0.2 }));
  for (const [u, s] of [[5.15, 1], [5.6, -1], [6.75, 1], [7.7, -1]]) put(b, P.lampPost(-s), edge(u, s, -2.2, { ry: along(u, s).face + PI / 2 }));
  put(b, P.sled(), edge(7.95, -1, -2.4, { ry: 0.9 })); // 꼭대기 썰매
  for (let i = 0; i < 16; i++) { const u = 4.6 + R() * 3.2, s = R() < 0.5 ? 1 : -1; b.prop(b.LP.rock(R.range(0.5, 1), C.snow, { flat: 0.5, seed: i }), edge(u, s, R.range(-2.2, 0.4), { dy: -0.25 }), { collide: false }); }
  for (let i = 0; i < 30; i++) { const u = i < 8 ? 1.2 + R() * 2.4 : 4.3 + R() * 3.9; b.prop(i % 4 === 3 ? P.stump(i) : P.berryBush(i, i % 2 ? 0xff7a4a : 0xff9fc0), edge(u, i % 2 ? 1 : -1, R.range(-2.6, 0.2), { dy: -0.08, s: R.range(0.8, 1.2) }), { collide: false }); }
}

function slideZone(b) {
  footprints(b, [[-6, -44], [-13, -56], [-15, -64], [-9, -80], [-1, -92]], 0.8);
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) b.prop(P.slalomFlag((i + (s > 0)) % 2 ? C.orange : 0x5c79e0), edge(8.9 + i * 0.36, s, -0.1, { ry: along(8.9 + i * 0.36).face * 0 + 0.3 * s }), { collide: false, cast: false });
  for (const [u, s, off, h, seed] of [[9.3, -1, 2.2, 5, 1], [9.8, 1, 2.4, 6.5, 2], [10.3, -1, 2.3, 7, 3], [10.9, 1, 2.4, 6, 4], [11.5, -1, 2.6, 8, 5], [11.8, 1, 2.8, 9, 6]]) put(b, P.shardCluster(h, 6, seed), edge(u, s, off, { dy: -0.6 }));
  // 스키 점프대 → 별이 놓인 얼음 기둥 (밑에서는 2단 점프로도 닿지 않는 높이)
  const x = 13.2, z = -141.5, y = height(x, z) + 0.05, ry = 0.02; put(b, P.skiJump(9, 1.6), { x, y, z, ry }, {}); b.entity(new A.SkiLaunch(x, y + 2.1, z - 8.1, ry));
  const top = y + 2.5, px = 12.8, pz = -159.6, g = height(px, pz); b.prop(b.LP.cyl(2.5, 3.1, top - g + 1, 8, 0x5f93dc, { top: 0xd5f0ff, jitter: 0.1 }), { x: px, y: g - 1, z: pz }); b.prop(b.LP.cyl(2.75, 2.5, 0.5, 8, C.snow), { x: px, y: top - 0.4, z: pz }); put(b, P.shardCluster(5, 6, 12), { x: px + 1.8, z: pz + 2.6, y: g - 0.5 });
  b.star(px, top + 1.5, pz); b.coinArc([13.1, y + 4.2, z - 11], [12.9, top + 1.4, pz + 2.6], 4, 2.4);
}

function whaleCanyon(b, R) {
  const m = P.whale(); b.prop(m.std, { x: 0, y: 0, z: WHALE_Z }, { collider: b.LP.place(m.body, { z: WHALE_Z }) }); // 몸통만 충돌
  const whale = b.level.whale = b.entity(new A.SleepingWhale(b, WHALE_Z));
  // 몸이 빙하를 뚫고 나온 자리: 얼어붙은 물보라 왕관
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, x = -15 + Math.cos(a) * 10.5, z = WHALE_Z + Math.sin(a) * 11.5; const f = field(x, z); if ((x < -20 && Math.abs(z - WHALE_Z) < 6) || (f.trail ? f.e < 3.5 : f.e < 1)) continue; b.prop(P.shard(R.range(5, 11), R.range(0.7, 1.4), i, 0x6fa6e6, 0xf0fbff), { x, z, y: (b.heightAt(x, z) ?? 14) - 1.5, rz: -Math.cos(a) * 0.55, rx: Math.sin(a) * 0.55 }, { collide: false }); }
  for (let i = 0; i < 9; i++) { const p = P.whalePoint(0.42 + i * 0.045, PI + (i % 2 ? 0.35 : -0.3), -0.3); b.prop(b.LP.cone(0.5, 2 + (i * 7 % 4) * 0.7, 5, C.iceHi), { x: p.x, y: p.y, z: WHALE_Z + p.z, rx: PI }, { collide: false }); } // 배에 맺힌 고드름
  for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1, x = s * R.range(20, 46), z = R.range(-166, -112); put(b, P.shardCluster(R.range(3, 8), 5, i + 30), { x: x + 6, z, dy: -0.8 }, { cast: false }); }
  for (const [u, s, off, h, seed] of [[13.6, 1, 0.8, 4, 1], [13.9, -1, 0.6, 5, 2], [14.5, 1, 0.6, 4, 3], [15.25, 1, 0.9, 6, 4], [15.6, -1, 0.7, 5, 5], [16.35, 1, 0.8, 4.5, 6], [16.6, -1, 0.8, 5, 7], [17.4, 1, 0.8, 5, 8], [17.6, -1, 0.7, 6, 9], [18.4, 1, 1.4, 6, 10], [18.5, -1, 1.2, 5, 11]]) put(b, P.shardCluster(h, 5, seed), edge(u, s, off));
  for (const [u, s, w, h] of [[14.75, 1, 6, 11], [15.75, 1, 5, 12], [17.2, -1, 6, 11]]) put(b, P.frozenFall(w, h, w + h), edge(u, s, 1.4, { y: along(u).y - 0.4 }));
  // 샛길: 큰 얼음 뒤에 살짝 숨은 등산로
  put(b, P.shardCluster(6.5, 7, 21), { x: -11, z: -168.4 }); for (const u of [1.1, 2.1, 3.1]) put(b, P.iceLamp(2), { ...onTrail(u, 1, -0.6), y: undefined });
  // 별 ②: 고래 등을 타고 올라 숨구멍 물보라에 두둥실
  const h = whale.hole; b.updraft({ x: h.x, y: h.y, z: h.z, r: 1.7, h: 6.5, color: 0xcdf2ff }); b.star(h.x, h.y + 6.8, h.z);
}

function icySea(b, R) {
  b.liquid({ type: 'water', x: 0, z: (SEA.z0 + SEA.z1) / 2, w: 340, d: 86, y: SEA.y, seg: 2.6, shallow: 0x9fe4f0, deep: 0x4f7ccc, foam: 0xbccff6, wave: 0.1, flow: [0.12, 0.05], opacity: 0.9 });
  // 떠다니는 빙산 발판
  const step = (path, seed, r = 2.9, o = {}) => b.movingPlatform({ path, geo: P.berg(r, 2.6, seed), w: r * 2, d: r * 2, glow: false, speed: 1.6, wait: 0.5, ...o });
  b.level.bergs = [step([[-0.5, 0.55, -239.2], [-0.5, 0.75, -239.2]], 1, 3, { speed: 0.12 }), step([[-2.6, 0.6, -246.4], [2.6, 0.6, -246.4]], 2, 3.1), step([[2.6, 0.6, -253.4], [-2.6, 0.6, -253.4]], 3, 3.1)];
  // 가운데 펭귄 섬 + 별 ③ 빙산
  b.island({ x: 0, y: 1, z: -267.5, rx: 10, rz: 8.4, h: 5, top: C.snow, side: 0x9fd9f6, bottom: 0x4f86d6, seed: 6 }); b.island({ x: -31, y: 0.9, z: -275, rx: 7.5, rz: 7, h: 5, top: C.snow, side: 0x9fd9f6, bottom: 0x4f86d6, seed: 9 });
  b.prop(b.LP.cyl(2.7, 3.4, 6.4, 7, 0x5f9ce4, { top: 0xdff5ff, jitter: 0.1 }), { x: -34.4, y: 0.7, z: -277 }); b.prop(b.LP.cyl(2.9, 2.7, 0.4, 7, C.snow), { x: -34.4, y: 6.9, z: -277 }); put(b, P.shardCluster(9, 7, 33), { x: -37.6, z: -279.5, y: 0.2 });
  b.geyser({ x: -29.4, z: -273.6, h: 3.6, r: 1.25, color: 0xc4d0ff }); b.star(-34.4, 8.8, -277);
  put(b, P.shardCluster(6, 7, 14), { x: -7.6, z: -271, y: 0.6 }); put(b, P.shardCluster(4.5, 6, 15), { x: 8.2, z: -270.5, y: 0.6 }); put(b, P.igloo(1.7, 8), { x: 6.2, z: -265.2, y: 0.95, ry: -0.6 });
  // 얼음에 갇힌 돛배, 떠다니는 빙산들
  put(b, P.ship(), { x: 30, z: -274, y: -0.5, ry: 0.55, rz: 0.1, s: 1.15 }); for (let i = 0; i < 8; i++) { const a = i * 0.785; b.prop(P.berg(3, 2.5, i + 40, i % 3 ? 0 : 3), { x: 30 + Math.cos(a) * 7.5, z: -274 + Math.sin(a) * 4.5, y: 0.35 }, { collide: false }); }
  const drift = [P.berg(3.4, 3, 11, 6), P.berg(2.2, 2, 12, 3), P.berg(4.6, 3.4, 13, 9)];
  [[-19, -249, 0], [-26, -259, 1], [17, -247, 1], [22, -279, 2], [-15, -290, 1], [14, -298, 0], [-24, -300, 2], [44, -287, 0], [-46, -262, 2], [-13, -258, 1]].forEach(([x, z, k], i) => A.bobbingBerg(b, drift[k], x, 0.35, z, i * 1.3));
  for (let i = 0; i < 26; i++) { const x = R.range(-46, 46), z = R.range(-306, -240); if (Math.abs(x) < 7 || Math.hypot(x + 31, z + 275) < 10) continue; b.prop(P.berg(R.range(0.7, 1.5), 0.8, i + 60), { x, z, y: 0.16 }, { collide: false, cast: false }); } // 유빙 조각
  // 펭귄과 물범
  A.waddler(b, { x: -5.6, z: -230.4, ry: 0.4, look: { scarf: 0x5fb8c8 } }); A.waddler(b, { x: 7.6, z: -231, ry: -0.6, s: 0.6, look: { scarf: C.red, coat: 0x7a86c8 } }); A.waddler(b, { x: 8.8, z: -230.2, ry: -0.6, s: 0.62, look: { scarf: null, coat: 0x7a86c8 } });
  A.waddler(b, { x: -4.6, z: -266, y: 1, ry: 0.8, look: { scarf: C.red } }); A.waddler(b, { x: -5.9, z: -264.6, y: 1, ry: 0.8, s: 0.6, look: { scarf: null, coat: 0x7a86c8 } }); A.waddler(b, { x: -17.5, z: -248, y: 0.4, bob: true, look: { scarf: C.orange } }); A.waddler(b, { x: 18, z: -246.2, y: 0.4, bob: true, look: { scarf: 0x5fb8c8 } });
  A.bellySlider(b, [-9, -222.5], [9, -224.5], 0.14, { scarf: C.violet });
  const s = b.mesh(P.seal(), 'std'); s.position.set(4.6, 1, -270.8); s.rotation.y = 0.5; b.object(s, (dt, t) => { s.rotation.z = Math.sin(t * 1.2) * 0.07; s.scale.y = 1 + Math.sin(t * 2) * 0.03; });
}

function crystalCanyon(b, R) {
  const tone = [[0x9a86ea, 0xdccfff], [0x64aeee, 0xd4f6ff], [0xd886d8, 0xffd6f0]];
  for (let i = 0; i < 30; i++) { // 길가 수정: 크기와 색을 번갈아
    const u = 21.15 + (i / 30) * 4.6, s = i % 2 ? 1 : -1, big = i % 5 === 0, h = big ? R.range(7, 10) : R.range(2.2, 4.6), [lo, hi] = tone[i % 6 === 2 ? 2 : i % 2 ? 1 : 0], p = along(u, s, big ? 2.2 : 0.3); if (Math.abs(p.z + 347) < 4.5) continue;
    put(b, P.gem(h, i, lo, hi, big ? 7 : 5), { x: p.x, z: p.z, ry: i, dy: big ? -1.5 : -0.2 });
  }
  for (const [u, s, w, h] of [[21.8, 1, 7, 13], [22.4, -1, 6, 14], [23.55, 1, 7, 15], [24.45, -1, 8, 14]]) put(b, P.frozenFall(w, h, w * h), edge(u, s, 1.6, { y: along(u).y - 0.4 }));
  put(b, P.iceArch(20, 15, 9), { x: 9.5, z: -332.5, y: 1.8, ry: -0.7 });
  // 크레바스: 가운데 넓은 수정판 하나 + 옆에서 오르내리는 판
  const slab = (o) => { const n = 6, r = 1.95, g = b.LP.merge([b.LP.cyl(r, r * 0.92, 0.4, n, 0xb9a9f6, { top: 0xe6dcff }).translate(0, -0.4, 0), b.LP.place(b.LP.cone(r * 0.9, 2.4, n, C.violet), { y: -0.4, rx: PI })]); return b.movingPlatform({ geo: g, w: r * 2, d: r * 2, glow: 0x9f86ff, ...o }); };
  slab({ path: [[14.2, 3.3, -347], [14.2, 3.55, -347]], speed: 0.15 }); slab({ path: [[9.6, 1.6, -347], [9.6, 4.6, -347]], speed: 1.4 }); slab({ path: [[18.8, 4.6, -347], [18.8, 1.8, -347]], speed: 1.4 });
  for (let i = 0; i < 14; i++) b.prop(P.gem(R.range(3, 7), i + 50, C.violet, C.violetHi, 4).std, { x: 5 + i * 1.45, z: -347 + (i % 2 ? 2.6 : -2.6), y: -12 - (i % 3) * 3, rx: i % 2 ? -0.5 : 0.5 }, { collide: false, cast: false });
  A.snowSprites(b, [[9, -331], [15, -353], [3, -365]]);
}

function geyserStairs(b) {
  const y0 = 4, y1 = 10.6;
  b.geyser({ x: -2.6, z: -381.2, h: 2.8, r: 1.35, color: 0xb9a9f6 }); b.geyser({ x: 2.2, z: -385, h: 4.9, r: 1.3, color: 0xb9a9f6 });
  b.geyser({ x: -2.6, z: -401.6, h: 3.3, r: 1.4, color: 0xb9a9f6 });
  b.level.lift = b.movingPlatform({ path: [[-3.6, 16.4, -406.2], [3.6, 16.4, -406.2]], geo: b.LP.merge([b.LP.cyl(2, 1.8, 0.5, 8, 0xb9dcff, { top: 0xf2f4ff }).translate(0, -0.5, 0), P.shardCluster(2.4, 5, 3).std.rotateX(PI).translate(0, -0.4, 0)]), speed: 1.7, wait: 1.6, glow: 0x9fd8ff });
  // 두 단의 얼어붙은 폭포
  for (const [x, z, y, w, h, s] of [[-9, -387.6, y0, 7, 7.2, 1], [9.4, -387.6, y0, 7, 7.2, 2], [-9.6, -409.6, y1, 8, 7.2, 3], [9, -409.6, y1, 9, 7.2, 4]]) put(b, P.frozenFall(w, h, s), { x, z, y: y - 0.3 });
  for (let i = 0; i < 36; i++) { const t = i % 2, x = (Math.floor(i / 2) - 8.5) * 1.55; b.prop(P.shard(5 + (i * 7 % 5) * 0.4, 1.3, i, 0x7a86dc, 0xe2e4ff), { x, z: (t ? -410.4 : -388.4) - (i % 3) * 0.25, y: (t ? y1 : y0) - 0.4, ry: i }, { collide: false }); } // 밋밋한 절벽면을 채우는 얼음 기둥
  const tone = [C.violet, C.violetHi]; for (const [u, s, off, h] of [[25.3, 1, 0.3, 5], [25.6, -1, 0.4, 8], [25.95, 1, 1, 4], [26.3, -1, 0, 6], [26.7, 1, 0.2, 7]]) put(b, P.gem(h, h * 3, ...tone, 6), edge(u, s, off, { dy: -0.4 }));
  put(b, P.snowman({ hat: 'top', scarf: C.violet, seed: 9 }), { x: 7.6, z: -397, ry: 0.3 });
}

function palaceCourt(b) {
  const y = COURT_Y;
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) put(b, P.iceLamp(2.8), { x: s * (5 + i * 0.35), z: -419 - i * 6 }); // 내리막 등불 길
  footprints(b, [[1.8, -414.5], [1.2, -422], [2.2, -436], [1.6, -450]]); for (const [x, z, h] of [[-9.5, -419, 3.4], [10, -420.5, 4.2], [-10.8, -430, 5], [11.5, -434, 3.6]]) put(b, P.shardCluster(h, 5, h * 5 | 0), { x, z, dy: -0.2 }); for (let i = 0; i < 10; i++) b.prop(b.LP.rock(0.7, C.snow, { flat: 0.45, seed: i }), { x: (i % 2 ? 1 : -1) * (6.5 + (i * 3 % 5) * 0.7), z: -415 - i * 3.2, dy: -0.25, ry: i, s: 0.8 + (i % 3) * 0.3 }, { collide: false });
  put(b, P.frozenFountain(), { x: 0, z: -464, dy: -0.15 });
  for (const s of [-1, 1]) {
    put(b, P.shardCluster(6, 6, 5 + s), { x: s * 17.5, z: -460 }); put(b, P.snowman({ hat: s > 0 ? 'top' : 'bucket', scarf: s > 0 ? C.orange : 0x5fb8c8, seed: 20 + s }), { x: s * 14.6, z: -475.5, ry: -s * 0.5, s: 1.25 });
    for (let i = 0; i < 4; i++) put(b, P.snowPine(4.5 + i, i + 60, { leaf: 0x6f86c8 }), { x: s * (17 + i * 0.9), z: -444 - i * 9 + (i % 2) * 3, dy: -0.2 });
    // 성벽과 화로
    b.prop(P.palaceWall(28, 4.6, s + 3), { x: s * 18.2, y: y - 0.4, z: -482 }); b.prop(P.shard(9, 1.6, 7 + s, 0x7f8fe0, 0xe6f2ff), { x: s * 4.6, y: y - 0.4, z: -482 }); b.brazier({ x: s * 9.4, z: -475, link: LINK, color: 0x9fb0f0 });
    for (let i = 0; i < 3; i++) put(b, P.iceLamp(3.4), { x: s * (6 + i * 1.5), z: -489 - i * 5 });
  }
  for (const [x, z, r] of [[0, -475, 4.4], [-9.4, -470, 1.8], [9.4, -470, 1.8]]) b.prop(P.floorFlake(r), { x, z, dy: 0.03 }, { collide: false, cast: false });
  b.door({ x: 0, z: -482, id: LINK, needs: 2, w: 6.6, h: 5.4, blockW: 170, blockH: 60, color: 0x7f8fe0, trim: 0xe6f2ff, hint: '얼어붙은 화로 두 개를 불로 녹여 주면 문이 열려!' });
  const k = 0.55, at = { x: 0, y: y - 0.6, z: -526, s: k }, m = P.palace(); b.prop(m.std, at); b.entity(new A.PalaceLights(b, LINK, m.soft.scale(k, k, k), [at.x, at.y, at.z]));
  b.goal({ x: 0, z: -497 });
}

/** 지형 바깥: 설산 띠, 먼 빙산, 열기구, 별똥별 */
function backdrop(b, R) {
  const { LP } = b, side = [[], [], [], []], ends = [], bergs = [];
  for (let z = 84; z > -580; z -= 27) for (const s of [-1, 1]) {
    if (z < -236 && z > -312) { bergs.push(LP.place(P.peak(R.range(9, 17), R.range(14, 30), z & 63, 0x6f9fe4, 0xe4f6ff), { x: s * R.range(100, 150), z: z + R.range(-8, 8), y: -2 })); continue; }
    side[(s > 0 ? 1 : 0) + (z < -230 ? 2 : 0)].push(LP.place(P.peak(R.range(30, 40), R.range(44, 74), (z * 7 + s) & 255), { x: s * R.range(90, 104), z, y: -8, ry: R() * 6 }), LP.place(P.peak(R.range(36, 50), R.range(74, 112), (z * 5 + s) & 255, 0x7f79c0, 0xc3bcf0), { x: s * R.range(142, 170), z: z + 12, y: -10 }));
  }
  for (const [x, z, r, h] of [[-66, -590, 44, 92], [64, -594, 46, 104], [6, -640, 70, 66], [-30, -625, 40, 60], [-45, 98, 36, 60], [5, 104, 40, 66], [50, 98, 36, 58]]) ends.push(LP.place(P.peak(r, h, x & 63, 0x7f79c0, 0xcfc8f6), { x, z, y: -4 }));
  for (const g of [...side, ends, bergs]) b.add(LP.merge(g), { collide: false, cast: false });
  b.add(LP.place(LP.box(900, 1, 1000, 0x8d86d8, { jitter: 0 }), { y: -28, z: -250 }), { collide: false, cast: false }); // 지형 바깥 틈을 메우는 바닥
  A.auroraCurtain(b, { x: 10, y: 24, z: -345, w: 260, h: 44 }); A.auroraCurtain(b, { x: 0, y: 9, z: -562, w: 210, h: 46, seed: 4, k: 0.7 }); A.auroraCurtain(b, { x: -70, y: 30, z: -130, w: 150, h: 40, ry: 1, seed: 9 }); A.auroraCurtain(b, { x: 96, y: 4, z: -274, w: 150, h: 40, ry: -1.3, seed: 2, lo: 0x6fe0ff, hi: 0xd080ff });
  A.driftingBalloon(b, { x: 24, y: 41, z: -72 }); A.driftingBalloon(b, { x: -38, y: 46, z: -128, a: 0x7f8fe8, b: 0xffd9b8, s: 1.1 }); A.driftingBalloon(b, { x: 40, y: 34, z: -300, a: C.red, s: 1.2 }); A.shootingStar(b);
}

/** 관문·코인·표지판·적 등 게임플레이 배치 */
function gameplay(b) {
  const wall = (o) => b.iceWall({ blockW: 170, blockH: 60, ...o }), whale = b.level.whale;
  // ① 마을: 불을 얻어 문을 막은 얼음을 녹인다
  b.elementCoin('fire', 0, null, -9); wall({ x: 0, z: -28.4, w: 12.4, h: 5.2 });
  b.npc({ x: 3.2, z: 12, name: '보송 할머니', color: 'milk', ry: 0.4, outfit: { hat: 'santa', face: 'glasses' }, lines: ['어서 와! 마을 문이 꽁꽁 얼어 버렸단다.', '모닥불 옆 불 코인이면 사르르 녹을 거야.', '저 멀리 얼어붙은 고래 푸우도 부탁해!'] });
  b.sign({ x: 4.6, z: -23.6, ry: -0.3, icon: 'fire', text: '문이 감기에 걸렸어요. 뜨끈한 불로 호~!' });
  b.coinLine([0, 29], [0, 4], 11); b.coinRing(-5.5, null, 1, 4, 8); b.coinRing(POND.x, null, POND.z, 3.4, 8); b.coinLine([0, -13], [0, -22], 4); b.heart(-15.5, null, 7.5);
  // ② 숲과 언덕
  /** 길을 따라 코인 n개. lean: -1(왼쪽 가장자리)..0(가운데)..1(오른쪽) */
  const trail = (u0, u1, n, lean = 0) => { for (let i = 0; i < n; i++) { const u = u0 + (u1 - u0) * i / (n - 1), c = along(u), e = along(u, 1); b.coin(c.x + (e.x - c.x) * lean, null, c.z + (e.z - c.z) * lean); } };
  trail(4.4, 5.8, 9); trail(6.2, 7.6, 9); b.enemy({ ...pick(along(5.35)), range: 3, color: 0x7a86d8 }); b.enemy({ ...pick(along(6.7)), range: 3.4, color: 0x7a86d8 });
  b.checkpoint({ x: -3.5, z: -92, yaw: -0.3 });
  b.heart(-6.4, null, -91);
  trail(8.8, 10.2, 8, -0.3); trail(10.4, 11.7, 8, 0.3);
  // ③ 고래 협곡: 연속 얼음벽
  b.elementCoin('fire', 1.4, null, -160); wall({ x: 6, z: -167, w: 13, h: 6 }); wall({ x: 6, z: -207.5, w: 13, h: 6.5, seed: 8 }); wall({ x: 2.6, z: -217, w: 14, h: 7, seed: 12, onOpen: (g) => whale.wake(g) });
  trail(14.3, 16.8, 12); b.enemy({ ...pick(along(15.9)), range: 4, color: 0x5fa0e0 }); b.elementCoin('fire', 9.6, null, -199.5);
  b.sign({ x: -4.4, z: -176.4, ry: 0.9, icon: 'star', text: '고래 등산로 입구. 꼬리 말고 등으로 가기!' });
  for (let i = 0; i < 11; i++) { const p = onTrail(0.35 + i * 0.44); b.coin(p.x, null, p.z); } for (let i = 0; i < 9; i++) { const p = P.whalePoint(0.32 + i * 0.042, 0, 0.9); b.coin(p.x, p.y, WHALE_Z); }
  b.chest({ ...pick(onTrail(2.95, 1, -1.3)), ry: 1.2, coins: 12 });
  // ④ 바다
  b.checkpoint({ x: 4.4, z: -226, yaw: 0 }); b.entity(new A.PenguinNpc(b, { x: -3.8, z: -227.6, ry: 0.5, s: 1.15, name: '펭 선장', look: { chief: true }, lines: ['빙산을 콩콩 밟고 펭귄 섬까지 가 보자!', '섬에 얼음 코인이 있어. 바다도 걸을 수 있지!'] }));
  b.coin(-0.5, 1.7, -239.2); b.coinArc([-0.5, 1.8, -241], [0, 1.8, -245], 3, 1); b.coinArc([0, 1.8, -248], [0, 1.8, -252], 3, 1); b.coinArc([0, 1.8, -255], [0, 2, -259.6], 3, 1);
  b.elementCoin('ice', 0, null, -268.5); b.checkpoint({ x: 3.6, z: -263.4, yaw: 0 }); b.entity(new A.PenguinNpc(b, { x: -3.4, z: -271, y: 1, ry: 0.3, s: 0.75, name: '아기 펭귄', look: { scarf: C.red, coat: 0x7a86c8 }, lines: ['얼음 슬라임이면 바다가 스케이트장이야!', '왼쪽 빙산의 별, 분수를 얼려서 올라가 봐.'] }));
  for (let i = 0; i < 14; i++) b.coin(Math.sin(i * 0.5) * 4, 1, -278 - i * 2.5); b.coinLine([-10.5, 1, -270], [-23, 1, -273.5], 6);
  b.heart(6.8, null, -268.4);
  // ⑤ 수정 협곡
  trail(21.1, 23.2, 9); b.coinArc([14.2, 4.6, -343], [14.2, 4.6, -351], 5, 1.4); trail(24.1, 25.2, 6); b.enemy({ ...pick(along(22.5)), range: 3.4, color: 0xb060c8 }); b.enemy({ ...pick(along(24.5)), range: 3.6, color: 0xb060c8 });
  // ⑥ 분수 계단
  b.checkpoint({ x: 5.4, z: -372, yaw: 0 }); b.elementCoin('ice', -6.5, null, -373.5); b.sign({ x: 2.6, z: -376.4, ry: -0.2, icon: 'ice', text: '분수야 얼음! ...땡은 하지 말 것.' });
  b.coin(-2.6, 8, -381.2); b.coin(2.2, 10.2, -385); b.coinArc([2.2, 11, -386.4], [1.4, 11.8, -391], 3, 1); b.coinLine([-2, -393], [-2.6, -398.6], 4); b.elementCoin('ice', 7.6, null, -393); b.coin(-2.6, 15.2, -401.6); b.coinLine([-2, 17.6, -406.2], [2, 17.6, -406.2], 3); b.chest({ x: -9.6, z: -396, ry: 0.7, coins: 10 });
  // ⑦ 궁전 앞뜰: 불로 화로 두 개
  b.checkpoint({ x: -3.4, z: -414.5, yaw: 0 }); b.elementCoin('fire', 0, null, -453.5); b.coinLine([0, -422], [0, -447], 9); b.coinRing(0, null, -464, 6.4, 12); b.coinLine([-9.4, -469], [-9.4, -472.6], 3); b.coinLine([9.4, -469], [9.4, -472.6], 3);
  b.npc({ x: 4.6, z: -451, name: '눈꽃 집사', color: 'sky', ry: -0.4, outfit: { hat: 'crown', face: 'mustache' }, lines: ['궁전에 오신 걸 환영해. 근데 불이 꺼졌어!', '양쪽 화로를 켜면 창문마다 불이 들어와.'] });
  b.enemy({ x: -9.5, z: -464, range: 3, axis: 'z', color: 0x6f7fe0 }); b.enemy({ x: 9.5, z: -464, range: 3, axis: 'z', color: 0x6f7fe0 }); b.coinLine([0, -485], [0, -492], 4);
}
/** 봇용: i번째 빙산이 한가운데 가까이 왔는가 */
const bergNear = (i) => (g) => Math.abs(g.level.bergs[i].g.position.x) < 0.9;
const pick = ({ x, z }) => ({ x, z });

export default {
  id: 'snow', name: '반짝 설원', subtitle: '오로라 아래, 꽁꽁 언 고래가 코~ 자고 있어',
  spawn: { x: 0, z: 35, yaw: 0 }, killY: -18,
  theme: {
    sky: { top: 0x2b2a72, mid: 0x8176cf, bottom: 0xffb9a6, stars: 0.9, aurora: 0.85, aurora1: 0x5cf0c8, aurora2: 0xb07bff, sunSize: 0 },
    sun: { dir: [0.62, 0.66, 0.42], color: 0xffe4cc, intensity: 2.8, shadow: 0.78 }, hemi: { sky: 0xa3b8ff, ground: 0x9488e0, intensity: 1.4 },
    fog: { color: 0xa79be6, glow: 0xffc4b4, near: 80, far: 430, height: [-1, 14, 0.7] }, rim: { color: 0xd9d4ff, strength: 0.4 }, wind: 0.3,
    clouds: { count: 9, color: 0xf0c4dc, bottom: 0xa08cd8, yMin: 62, yMax: 105, rMin: 150, rMax: 215, size: 1.1 },
    ambient: { count: 520, colors: [0xffffff, 0xf0f0ff, 0xdff5ff], size: 0.1, vel: [0.7, -1.3, 0.35], sway: 0.9 },
    grade: { exposure: 1.07, saturation: 1.06, contrast: 1.12, lift: 0x06041a, vignette: 0.26, bloom: 0.36, bloomThreshold: 1.05 },
  },
  build(b) {
    const R = b.LP.rng(77);
    b.terrain({ x: 0, z: -248, w: 144, d: 624, seg: 2, height, color, seed: 5, jitter: 0.035 });
    A.addIce(b); new A.FarCuller(b, b.game); b.entity(new A.Boundary()); b.entity(new A.IceSlide());
    backdrop(b, R); village(b); forest(b, R); slideZone(b); whaleCanyon(b, R); icySea(b, R); crystalCanyon(b, R); geyserStairs(b); palaceCourt(b, R); gameplay(b);
  },
  /** 처음 온 아이에게 이 세상의 주인공(얼어붙은 고래)을 먼저 보여 준다 */
  onStart(game, level) {
    if (game.save.world('snow').cleared) return; const V = level.b.THREE.Vector3;
    game.camera.cinematic({ pos: new V(14, 38, -118), look: new V(11, 29, WHALE_Z), time: 4 }); game.after(1.2, () => game.toast('저기 봐! 고래 푸우가 꽁꽁 얼어 버렸어!'));
  },
  route: [
    { to: [0, 0] }, { to: [0, -9], r: 1.4, element: 'fire' }, { to: [0, -23], attack: true }, { to: [0, -34], attack: true },
    { to: [-8, -46] }, { to: [-17, -63] }, { to: [-10, -82] }, { to: [2, -96] }, { to: [8, -105] }, { to: [15.5, -120], r: 2.5 }, { to: [9, -136], r: 2.5 }, { to: [5, -150], r: 2.5 },
    { to: [1.4, -160], r: 1.4, element: 'fire' }, { to: [5, -163], attack: true, wait: 0.8 }, { to: [5, -171], attack: true }, { to: [-1, -181] }, { to: [6.5, -196] }, { to: [6, -203], attack: true, wait: 0.8 }, { to: [4, -212], attack: true, wait: 0.8 }, { to: [2, -222], attack: true },
    { to: [-0.5, -231.4] }, { to: [-0.5, 0.6, -240.2], jump: true, r: 1, until: bergNear(1), t: 20 }, { to: [0, 0.6, -247], r: 1.6, jump: true, until: bergNear(2), t: 20 }, { to: [0, 0.6, -253.6], r: 1.8, jump: true, t: 20 }, { to: [0, 1, -262], r: 1.5, jump: true, double: true }, { to: [0, -268.5], r: 1.4, element: 'ice' },
    { to: [0, -290] }, { to: [0, -318] }, { to: [5, -327] }, { to: [15, -339] }, { to: [14.2, -342.8] }, { to: [14.2, 3.4, -347], jump: true, r: 1.2 }, { to: [13, -353], jump: true, double: true }, { to: [2, -368] }, { to: [-5.6, -373.5], r: 1.4, element: 'ice' },
    { to: [-2.6, 6.8, -381.2], r: 1.1, attack: true }, { to: [2.2, 8.9, -385], r: 1.1, jump: true, double: true, attack: true }, { to: [1.4, 10.6, -392], jump: true, double: true },
    { to: [-2.6, 13.9, -401.6], r: 1, attack: true, until: (g) => { const p = g.level.lift.g.position; return p.x < -2.4; } }, { to: [-3.2, 16.4, -406.2], r: 1.3, jump: true, double: true, element: 'ice' }, { to: [0, 17.2, -414], jump: true, double: true },
    { to: [0, -453.5], r: 1.4, element: 'fire' }, { to: [-6.4, -460] }, { to: [-9.4, -472.6], r: 1.4, attack: true }, { to: [0, -474] }, { to: [9.4, -472.6], r: 1.4, attack: true, wait: 1 }, { to: [0, -477], wait: 2 }, { to: [0, -497] },
  ],
};
