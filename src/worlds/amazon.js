// 월드 4 "신비한 아마존": 뗏목 선착장 → 뿌리 협곡 → 악어 강 → 나무 위 마을 → 바람꽃 절벽 → 고대 슬라임 신전
import * as THREE from 'three';
import * as LP from '../gfx/lowpoly.js';
import * as A from './amazon/props.js';
import * as F from './amazon/life.js';
import * as T from './amazon/terrain.js';

const { P } = A, TAU = Math.PI * 2, SOFT = { collide: false }, LEAF = { mat: 'foliage' }, GLOW = { mat: 'softglow' };
const TOP = T.PLATEAU, SUMMIT = TOP + 12;
/** 나무 위 마을 갑판/거목 배치 */
const TREE1 = { x: -6, z: -64 }, SPROUT = { x: 3.4, z: -51.6, h: 6.2 };
const DECK1 = { x: -2.1, y: 13.1, z: -75.9, r: 5 }, DECK2 = { x: 24, y: 14.5, z: -86, r: 5.5 }, DECK3 = { x: 10, y: 20, z: -99, r: 5 }, FLOWER = { x: 0, y: 18.5, z: -111, r: 5.5 };
const SHELVES = [[53, 8.9], [10, 10.3], [-33, 11.7]].map(([deg, y]) => ({ x: TREE1.x + Math.cos(deg * Math.PI / 180) * 9.3, z: TREE1.z + Math.sin(deg * Math.PI / 180) * 9.3, y, r: 2.9 }));

/** 식물 한 쌍(줄기 std + 잎 foliage)을 배치. solid=true면 줄기가 충돌 */
function plant(b, g, at, solid = false, cast = true) { if (g.wood) b.prop(g.wood, at, { collide: solid, cast, collider: solid && g.collider ? LP.place(g.collider.clone(), { ...at, y: at.y ?? b.heightAt(at.x, at.z) ?? 0 }) : undefined }); b.prop(g.leaves, at, { mat: 'foliage', cast, sway: 0.05 }); }
/** 발광 짝이 있는 돌 소품 */
function relic(b, g, at, collide = true) { b.prop(g.stone ?? g.stem, at, { collide }); b.prop(g.eyes ?? g.rune ?? g.cap, at, { ...GLOW, cast: false }); }
/** 카메라는 통과하고 플레이어만 막는 벽(지오메트리) */
function ghost(b, geo) { b.level.physics.addDynamic(geo, new THREE.Object3D(), { ghost: true }); }

/** 작은 식물 전용 병합 묶음: 32m 칸마다 한 메시로 합치고, 멀어지면(view m) 그리지 않는다 */
class Thicket {
  constructor(b, view = 84) { this.b = b; this.view = view; this.cells = new Map(); }
  add(geo, at, sway) {
    const g = LP.place(geo.clone(), at); if (!g.attributes.aSway) A.sway(g, (x, y) => Math.max(0, y - at.y) * sway);
    const k = Math.round(at.x / 32) + '|' + Math.round(at.z / 32); if (!this.cells.has(k)) this.cells.set(k, []); this.cells.get(k).push(g);
  }
  finish() {
    const list = [...this.cells.values()].map((l) => { const m = this.b.mesh(LP.merge(l), 'foliage', false); m.receiveShadow = true; m.userData.view = this.view; this.b.object(m); return m; }); this.cells.clear(); return list;
  }
}
// ───────────────── 지형과 물 ─────────────────
function buildGround(b) {
  b.terrain({ x: 0, z: -48, w: 168, d: 396, seg: 2, height: T.height, color: T.color, jitter: 0.05, seed: 4 });
  b.add(T.canopySea(), { collide: false, cast: false });
  const river = { type: 'water', y: T.WATER, wave: 0.045, shallow: 0x5fd9b4, deep: 0x147a80, foam: 0xf0ffe6, opacity: 0.9, flow: [0.5, 0.05] };
  b.liquid({ ...river, x: 0, z: -2, w: 340, d: 46, seg: 2.6 }); // 큰 강 z 21..-25
  b.liquid({ ...river, x: -22, z: -71.5, w: 32, d: 93, seg: 2, flow: [0.05, -0.4] }); // 샛강과 폭포 못
  b.liquid({ ...river, x: 0, z: 124, w: 240, d: 56, seg: 2.8 }); // 출발 호수
  b.liquid({ ...river, x: -26, z: -141, w: 20, d: 46, y: TOP - 0.45, seg: 2 }); // 고원 샘물
  buildBounds(b);
}
/** 열린 공간의 등고선을 따라 보이지 않는 벽을 세운다(언덕 넘기 방지) */
function buildBounds(b) {
  const D = (x, z) => Math.max(T.openD(x, z) - 4.6, Math.abs(x) - 47, z - 107, -209 - z), S = 3, v = [];
  const cross = (a, c) => { const t = a[2] / (a[2] - c[2]); return [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]; };
  for (let x = -54; x < 54; x += S) for (let z = -216; z < 114; z += S) {
    const q = [[x, z], [x + S, z], [x + S, z + S], [x, z + S]].map(([a, c]) => [a, c, D(a, c)]), hit = [];
    for (let i = 0; i < 4; i++) { const a = q[i], c = q[(i + 1) % 4]; if (a[2] < 0 !== c[2] < 0) hit.push(cross(a, c)); }
    for (let i = 0; i + 1 < hit.length; i += 2) { const [a, c] = [hit[i], hit[i + 1]], lo = -5, hi = 75; v.push(a[0], lo, a[1], c[0], lo, c[1], a[0], hi, a[1], a[0], hi, a[1], c[0], lo, c[1], c[0], hi, c[1]); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); ghost(b, g);
}

// ───────────────── 숲 ─────────────────
function buildForest(b) {
  const tones = [[P.leaf, P.leafTop], [P.leafDeep, 0x5fc49a], [0x2f9a6e, 0xbfe07a], [0x1f7a88, 0x6fd6c0], [0xb8407c, 0xff9cc4], [P.leafDeep, 0x7fd08a]]; // 다섯째는 분홍 꽃나무
  // 언덕을 채우는 정글 나무
  const kinds = [0, 1, 2, 3, 4, 5].map((i) => A.jungleTree({ h: 7 + (i * 3) % 7, r: 2.8 + (i % 3) * 0.7, seed: i + 1, leaf: tones[i][0], top: tones[i][1] })), lite = [0, 1, 2, 3, 4, 5].map((i) => A.jungleTree({ lite: true, h: 8 + (i * 3) % 6, r: 3.2 + (i % 3) * 0.6, seed: i + 1, leaf: tones[i][0], top: tones[i][1] })); // lite = 언덕 안쪽 원경용
  const hill = (x, z) => { const d = T.openD(x, z); return d > 4 && Math.abs(T.riverZ(x) - z) > 18; };
  for (const p of [...b.randomPoints([-60, -236, 60, 140], 240, { ok: (x, z) => hill(x, z) && T.openD(x, z) < 26, minDist: 5.6, seed: 3, scale: [0.8, 1.35] })]) plant(b, (T.openD(p.x, p.z) < 12 ? kinds : lite)[(p.r * 12) % 6 | 0], { ...p, y: p.y - 0.3 }, false, T.openD(p.x, p.z) < 7);
  // 하늘을 떠받치는 거목들 (길가의 전경 프레임 겸 원경 실루엣)
  const giants = [0, 1, 2].map((i) => A.kapok({ h: 30 + i * 5, r: 1.7 + i * 0.35, crown: 8.5 + i, seed: i + 11, leaf: tones[i][0], top: tones[i][1] }));
  [[-17, 88], [15, 82], [-22, 66], [7, 65], [-9, 46], [22, 47], [-20, 30], [31, 26], [-34, 24], [27, -32], [-15, -36], [37, -62], [-40, -76], [-38, -44], [38, -106], [-26, -132], [27, -136], [-30, -168], [31, -172], [29, -206], [-28, -208], [0, -228], [-16, -232], [17, -230]].forEach(([x, z], i) => plant(b, giants[i % 3], { x, z, y: (b.heightAt(x, z) ?? 1) - 0.8, ry: i * 1.7, s: 0.9 + (i % 4) * 0.08 }, true, false));
}
/** 길 양옆을 채우는 밑동 식물. 길에서 멀수록 크고 빽빽하다 */
function buildUndergrowth(b) {
  const free = (x, z, y) => y > 0.6 && T.pathD(x, z) > 3.6 && T.streamD(x, z) > 0.8 && clearOfSites(x, z), edge = (lo, hi) => (x, z, y) => { const d = T.openD(x, z); return d > lo && d < hi && free(x, z, y); };
  const area = [-46, -205, 46, 106], sets = [
    [300, 1.7, edge(-16, 7), [1, 2, 3].map((i) => A.fern({ seed: i, n: 5 + i, len: 1.2 + i * 0.25, color: [P.leafMid, 0x3bb070, 0x208a78][i - 1] })), [0.8, 1.5]],
    [130, 2.7, edge(-12, 6), [1, 2, 3, 4].map((i) => A.elephantEar({ seed: i, s: 0.8 + i * 0.25, heart: i === 4 ? P.magenta : null, color: [P.leaf, 0x2c9a66, 0x1f7f8a, 0x2f8f78][i - 1], top: [0x66d08a, P.leafTop, 0x5fd6c0, 0xa8e08a][i - 1] })), [0.85, 1.5]],
    [70, 3, edge(-10, 4), [1, 2].map((i) => A.heliconia({ seed: i, h: 1.7 + i * 0.5, color: i > 1 ? 0xff6a7a : P.magenta })), [0.85, 1.35]],
  ];
  const low = new Thicket(b); // 낮은 풀숲(그림자 없음)
  sets.forEach(([n, minDist, ok, geos, scale], k) => b.randomPoints(area, n, { ok, minDist, seed: 40 + k, scale }).forEach((p) => { const g = geos[(p.r * geos.length) | 0]; if (k > 0 && T.openD(p.x, p.z) < 0) b.prop(g, p, { mat: 'foliage', sway: 0.14 }); else low.add(g, p, 0.14); }));
  const patches = [[P.magenta, P.magentaTop], [0xfff2f8, 0xffffff], [0x9a7be8, 0xd0b8ff], [0xffb040, 0xffe08a]].map(([color, top], i) => A.flowerPatch({ color, top, seed: i + 1, center: i === 1 ? 0xffc23a : 0xfff0b0 }));
  b.randomPoints(area, 150, { ok: (x, z, y) => y > 0.7 && T.pathD(x, z) > 2.6 && T.openD(x, z) < 0 && T.streamD(x, z) > 0.6, minDist: 2.4, seed: 81, scale: [0.9, 1.5] }).forEach((p) => low.add(patches[(p.r * 4) | 0], p, 0.3)); low.finish();
  const bananas = [1, 2, 3].map((i) => A.banana({ seed: i, fruit: i < 3, h: 2.4 + i * 0.6, len: 2.8 + i * 0.35 }));
  b.randomPoints(area, 46, { ok: edge(-4, 5), minDist: 7, seed: 50, scale: [0.9, 1.4] }).forEach((p) => plant(b, bananas[(p.r * 3) | 0], p));
  // 빛나는 버섯은 아껴서: 그늘진 모서리에만
  const shrooms = [1, 2, 3].map((i) => A.glowShrooms({ seed: i, n: 4 + i, s: 0.8 + i * 0.25, color: [0x3fae62, 0x2f9fae, 0xb84a9a][i - 1], top: [0x9fe06a, 0x7fe8d0, 0xff9ad0][i - 1] }));
  b.randomPoints(area, 34, { ok: edge(-6, 1), minDist: 9, seed: 61 }).forEach((p) => relic(b, shrooms[(p.r * 3) | 0], p, false));
  const rocks = [1, 2, 3].map((i) => LP.rock(0.6 + i * 0.35, 0x6b8686, { seed: i, up: P.moss })); b.randomPoints(area, 90, { ok: edge(-8, 3), minDist: 4, seed: 71, scale: [0.55, 1.15] }).forEach((p) => b.prop(rocks[(p.r * 3) | 0], p, SOFT));
  for (const [x, z, s, ry] of [[-6.5, 52, 1, 1], [15, 20, 1.2, 0], [14, -28, 1.1, 2], [15, -66, 1.35, 1], [-12, -101, 1.15, 3], [10, -127, 1, 1]]) b.prop(A.rafflesia(), { x, z, s, ry }, SOFT);
  dressWalls(b); paveWays(b);
  // 키다리 양산 버섯(줄기만 충돌)
  const tall = [1, 2, 3].map((i) => A.parasol({ h: 2.4 + i * 1.1, r: 1.1 + i * 0.4, seed: i })); [[-6, 86], [-15.5, 68], [-4.5, 62.5], [8.5, 57], [14.6, 37], [15, -46], [17, -44.5], [-10, -37], [-12, -39.5], [21, -66], [10, -78], [12, -80], [-14, -94], [20, -97], [-9, -128], [11, -133], [14.5, -157], [-17, -146.5]].forEach(([x, z], i) => plant(b, tall[(i * 5 + 1) % 3], { x, z, ry: i, s: 0.9 + (i % 3) * 0.12 }, true));
  // 숲 바닥의 볼거리: 쓰러진 통나무
  for (const [x, z, ry, s] of [[11.5, -30, 0.5, 1.1], [-13, -45, -0.7, 1.25], [27, -58, 1.2, 1], [-1, -92, 0.2, 1.15], [-14, 17.5, 0.5, 0.95]]) b.prop(A.fallenLog({ seed: x | 0 }), { x, z, ry, s }, {});
  const g = { color: 0x4a9f74, tip: 0xc4e58a, h: 0.55 }, ok = (x, z, y) => y > 0.7 && T.pathD(x, z) > 2.3 && T.openD(x, z) < 1.5 && T.streamD(x, z) > 0.4;
  b.grass({ ...g, area: [-30, 8, 30, 98], count: 3600, ok, seed: 5 }); b.grass({ ...g, area: [-35, -118, 34, -18], count: 5200, ok, seed: 6 }); b.grass({ ...g, color: 0x55a868, area: [-22, -172, 22, -119], count: 2200, ok, seed: 7 });
}
/** 언덕 비탈이 밋밋하지 않게: 바위 기둥, 흘러내린 뿌리, 선반 버섯, 늘어진 덩굴 */
function dressWalls(b) {
  const R = LP.rng(17), cols = [1, 2, 3].map((i) => A.cliffColumn(1.3 + i * 0.35, 6 + i * 1.6, i + 4)), fungi = [1, 2].map((i) => A.shelfFungus({ r: 1.1 + i * 0.4, seed: i, color: i > 1 ? 0xf7c86a : 0xe88fb4, under: 0x8a4fa0 })), vines = [1, 2].map((i) => A.hangingVines({ w: 4 + i, len: 4 + i, n: 5, seed: i + 30, flower: i > 1 ? P.magenta : null }));
  const near = (d0, d1) => (x, z) => { const d = T.openD(x, z); return d > d0 && d < d1 && Math.abs(z - T.CLIFF_Z) > 5 && z > -172 && Math.abs(T.riverZ(x) - z) > 17; };
  const grad = (x, z) => Math.atan2(T.openD(x - 1, z) - T.openD(x + 1, z), T.openD(x, z - 1) - T.openD(x, z + 1)); // 길을 바라보는 방향
  for (const p of b.randomPoints([-44, -172, 44, 98], 60, { ok: near(3.4, 6.5), minDist: 5, seed: 91, scale: [0.75, 1.25] })) for (let i = 0; i < 3; i++) b.prop(cols[R.int(0, 2)], { x: p.x + R.range(-1.6, 1.6), z: p.z + R.range(-1.6, 1.6), y: p.y - 5.4 - i * 1.3, ry: R() * 6, s: p.s }, { collide: false, cast: false });
  for (const p of b.randomPoints([-44, -118, 44, 98], 24, { ok: near(4.6, 6), minDist: 7, seed: 92 })) b.prop(fungi[(p.r * 2) | 0], { ...p, y: p.y + 0.1 }, { collide: false, cast: false });
  for (const p of b.randomPoints([-44, -172, 44, 98], 34, { ok: near(4, 5.5), minDist: 7, seed: 93, scale: [0.8, 1.2] })) { const ry = grad(p.x, p.z); b.prop(vines[(p.r * 2) | 0], { x: p.x + Math.sin(ry) * 1.6, z: p.z + Math.cos(ry) * 1.6, y: p.y + 2.6, ry, s: p.s }, { mat: 'foliage', cast: false }); }
}
/** 길 위 납작 돌: 정글은 띄엄띄엄, 신전 앞은 촘촘한 돌길 */
function paveWays(b) {
  const R = LP.rng(23), jungle = [1, 2, 3].map((i) => A.flagstone(0.5 + i * 0.13, i, [0xefdcb0, 0xd2bd92, 0xe6d3a6][i - 1])), old = [1, 2, 3].map((i) => A.flagstone(0.75 + i * 0.12, i + 5, [0xd8dcc4, 0xb7c0ac, 0xc7cfb4][i - 1]));
  const along = (pts, step, w, set) => { for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az); for (let d = 0; d < L; d += step) { const s = R.range(-w, w), x = ax + (bx - ax) * d / L - (bz - az) / L * s, z = az + (bz - az) * d / L + (bx - ax) / L * s, y = b.heightAt(x, z); if (y > 0.6) b.prop(set[R.int(0, 2)], { x, z, y: y + 0.02, ry: R() * 6, s: R.range(0.8, 1.2) }, { collide: false, cast: false }); } } };
  along(T.PATHS.gorge.slice(1), 1.5, 1.7, jungle); along(T.PATHS.floor, 1.5, 1.7, jungle); along(T.PATHS.floorLoop, 2, 1, jungle); along(T.PATHS.plateau.slice(0, 3), 0.7, 1.9, old); along([[0, -139], [0, -158]], 0.35, 4.5, old); along([[0, -160.5], [0, -170]], 0.3, 4.5, old);
}
/** 놀이 시설 자리에는 식물을 심지 않는다 */
const SITES = [[0, 97, 9], [9, 30, 7], [8, 18, 9], [SPROUT.x, SPROUT.z, 6], [TREE1.x, TREE1.z, 14], [0, -146, 17], [0, -166, 14], [-22, -108, 12], [0, -185, 26], [-3, -26, 6], [30, -91, 5], [3.5, -94, 5], [-11, 62, 3], [T.CAVE.x, T.CLIFF_Z - 6, 8]];
const clearOfSites = (x, z) => !SITES.some(([a, c, r]) => (x - a) ** 2 + (z - c) ** 2 < r * r) && z > -174;

// ───────────────── ① 선착장 ─────────────────
function buildDock(b) {
  // 물 위로 뻗은 나무 선착장
  const planks = []; for (let i = 0; i < 13; i++) planks.push(LP.place(LP.box(4.6 + (i % 3) * 0.2, 0.22, 0.92, [0xc99560, 0xb9834f, 0xd6a670][i % 3], { jitter: 0.07, seed: i }), { z: 93.5 + i, y: 1.18, ry: ((i * 7) % 5 - 2) * 0.012 }));
  for (const z of [95, 99.5, 104.8]) for (const s of [-1, 1]) planks.push(LP.place(LP.cyl(0.2, 0.24, 5.2, 6, 0x7a523a, { top: 0xa87850 }), { x: s * 2.35, y: -3, z }), LP.place(LP.ico(0.26, 0, P.magentaTop), { x: s * 2.35, y: 2.3, z, sy: 0.6 }));
  b.add(LP.merge(planks));
  const raft = b.mesh(A.raft(), 'std'); b.object(raft, (dt, t) => { raft.position.set(6.9, 0.12 + Math.sin(t * 1.1) * 0.08, 99.3); raft.rotation.set(Math.sin(t * 0.9) * 0.025, -0.45, Math.sin(t * 1.2) * 0.03); });
  F.lanterns(b, [[-2.35, 3.3, 95], [2.35, 3.3, 95]].concat(LANTERNS)); for (const s of [-1, 1]) b.prop(A.root([[s * 2.35, 1.2, 95], [s * 2.6, 2.9, 95], [s * 2.35, 3.35, 95]], 0.09, 0.05, { seg: 5 }), { y: 0 }, SOFT);
  b.npc({ x: -4.6, z: 88.5, ry: 2.4, name: '뱃사공 몽실', color: 'lemon', outfit: { hat: 'straw' }, lines: ['어서 와, 여긴 신비한 아마존이야!', '별조각은 옛 신전 쪽으로 떨어졌대.', '가시덩굴이 막거든 불꽃 코인을 찾아봐!'] });
  b.prop(A.capybara(), { x: 6.2, z: 90.5, ry: -2.6 }, {}); b.prop(A.capybara(), { x: 8.2, z: 91.6, ry: -2.0, s: 0.62 }, {});
  b.coinLine([0, 90.5], [-5.5, 79], 7);
}
const LANTERNS = [];

// ───────────────── ② 뿌리 협곡 + 가시덩굴 관문 ─────────────────
/** 길을 가로지르는 거대한 뿌리 아치 (머리 위로 9m 이상) */
function rootArch(b, x, z, ry, span, h, r, seed) {
  const R = LP.rng(seed), s = span / 2, y = (k) => k; const pts = [[-s, -1, 0], [-s * 0.86, h * 0.55, R.range(-1, 1)], [-s * 0.35, h * 1.02, R.range(-1, 1)], [s * 0.3, h * 0.94, R.range(-1, 1)], [s * 0.85, h * 0.5, 0], [s * 1.05, -1, 0.5]].map((p) => p.map(y));
  b.prop(LP.merge([A.root(pts, r, r * 0.7, { seed, seg: 16 }), A.root(pts.map(([a, c, d], i) => [a * 1.04, c * 0.93 - 0.5, d + 1.5 + Math.sin(i * 2) * 0.8]), r * 0.5, r * 0.3, { seed: seed + 1, seg: 16 })]), { x, z, y: 1, ry }, SOFT);
  const v = A.hangingVines({ w: span * 0.5, len: h * 0.32, n: 7, seed, flower: P.magenta }); b.prop(v, { x, z, y: h * 0.96, ry }, { mat: 'foliage', cast: false });
}
function buildGorge(b) {
  rootArch(b, -8, 76, 0.55, 27, 11.5, 1.15, 1); rootArch(b, -3, 56, -0.75, 27, 12.5, 1.35, 2); rootArch(b, 7, 44, -0.6, 25, 11, 1, 3);
  // 길가를 따라 기어가는 뿌리(낮아서 밟고 넘을 수 있다)
  for (const [pts, r] of [[[[-15, 3.4, 87], [-11, 1.9, 83.5], [-7.4, 1.5, 83], [-4.4, 0.7, 85.5], [-3.4, -0.6, 87]], 0.7], [[[-20, 6.5, 66], [-15.6, 2.6, 61.5], [-13.4, 1.6, 57.5], [-9.6, 0.9, 54.6], [-8, -0.6, 53]], 0.85], [[[13.5, 6, 60], [8.6, 2.6, 55.5], [6.9, 1.5, 51.6], [9.6, 1, 48.6], [11.6, -0.6, 47.6]], 0.75], [[[-1.4, 5, 42], [2.4, 2.2, 38.4], [4.2, 1.4, 35], [3.6, 0.8, 32.4], [2.8, -0.6, 31]], 0.65]]) b.add(A.root(pts, r, r * 0.4, { seed: r * 10 }));
  b.enemy({ x: -10.4, z: 61, range: 2.6, axis: 'x', color: 0x9a4fc0 }); b.enemy({ x: 5.5, z: 45, range: 2.6, axis: 'x', color: 0x9a4fc0 });
  b.coinLine([-9, 73], [-10, 64], 5); b.coinLine([-7.5, 58.5], [1.5, 50], 6); b.coinArc([2.6, 2.2, 49], [8, 2.2, 42], 6, 1.6);
  b.elementCoin('fire', 9.3, null, 37.6);
  const v = b.vines({ x: 9, z: 29.5, w: 11, h: 6.2, d: 1.8, blockW: 46, blockH: 40, seed: 5 });
  v.m.add(b.mesh(A.brambles(11.4, 6.2, 4), 'std')); // 관문과 함께 타 없어지는 잎과 꽃
  // 관문 기둥: 이끼 낀 토템 둘
  relic(b, A.totem({ seed: 1 }), { x: 2.2, z: 29.6, y: 0.7, s: 1.35, ry: 0.15 }); relic(b, A.totem({ seed: 5 }), { x: 15.8, z: 29.6, y: 0.7, s: 1.35, ry: -0.15 });
}

// ───────────────── ③ 악어 강 ─────────────────
const LILIES = [[8, 9.6, 2.6], [3.4, 4.6, 2.4], [-2, -16.4, 2.6]];
const TURTLE = { x: 37, z: -2 };
function buildRiver(b) {
  b.checkpoint({ x: 12, z: 21.5, yaw: 0.15 });
  b.elementCoin('ice', 1.5, null, 17.5);
  b.sign({ x: 13.4, z: 16.2, ry: -0.4, text: '악어 버스 운행 중! 등에 타면 건너편까지 무료' });
  LILIES.forEach(([x, z, r], i) => b.prop(A.lilyPad({ r, seed: i + 1 }), { x, z, y: 0.24, ry: i * 2 }));
  const small = [1, 2].map((i) => A.lilyPad({ r: 0.9 + i * 0.35, seed: i + 5, flower: i > 1 })); // 장식 연잎
  for (const [x, z, k] of [[-9, 9, 1], [-12, 6.5, 0], [-15, 10, 1], [17, 7, 0], [20, 9, 1], [14, -13, 1], [18, -16, 0], [-12, -17, 1], [-17, -14, 0], [-22, -3, 1], [28, 10, 0]]) b.prop(small[k], { x, z, y: 0.06, ry: x }, SOFT);
  F.crocodile(b, { from: [-2.2, 1.2], to: [-2.2, -10.2] }); F.crocodile(b, { from: [9, -7], to: [24, -5], phase: 0.4, speed: 3 });
  F.jumpingFish(b, { x: -9, z: -4, dir: 1.2 }); F.jumpingFish(b, { x: 13, z: 1, dir: -1.8, phase: 1.7, period: 5.2 }); F.jumpingFish(b, { x: 27, z: -9, dir: 0.4, phase: 3, period: 6 }); F.jumpingFish(b, { x: 3, z: 109, dir: 1.5, phase: 1, period: 6.3 });
  // 거북섬: 물/얼음 슬라임만 닿을 수 있는 별
  b.prop(A.turtleShell(5), { ...TURTLE, y: 0.35, ry: -1.2 }); const head = b.mesh(A.turtleHead(), 'std'); b.object(head, (dt, t) => { head.position.set(TURTLE.x - 5.3, 0.1 + Math.sin(t * 0.8) * 0.18, TURTLE.z + 2); head.rotation.set(Math.sin(t * 0.8) * 0.05, -1.2 + Math.sin(t * 0.35) * 0.25, 0); });
  b.star(TURTLE.x, 3.4, TURTLE.z); b.coinRing(TURTLE.x, 2.7, TURTLE.z, 2.1, 6); for (let i = 0; i < 6; i++) b.coin(13 + i * 3, 1.6, -6 + i * 0.7);
  LILIES.forEach(([x, z]) => b.coin(x, 1.5, z)); b.coinLine([-2.2, 2, -1], [-2.2, 2, -9], 5); b.coinLine([6, 21.5], [8, 14.6], 3);
  b.prop(A.capybara(), { x: -9, z: 17, ry: 2 }, {});
}

// ───────────────── ④ 숲 바닥 → 나무 위 마을 ─────────────────
/** 현수교: A→B [x,y,z]. 처진 판자 + 밧줄 난간. 바닥 충돌은 매끈한 띠로 */
function bridge(b, a, c, sag = 1.2, w = 3) {
  const dx = c[0] - a[0], dz = c[2] - a[2], L = Math.hypot(dx, dz), ry = Math.atan2(dx, dz), nx = Math.cos(ry), nz = -Math.sin(ry), at = (t, s = 0, up = 0) => [a[0] + dx * t + nx * s, a[1] + (c[1] - a[1]) * t - Math.sin(t * Math.PI) * sag + up, a[2] + dz * t + nz * s];
  const n = Math.round(L / 0.78), g = []; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, [x, y, z] = at(t), sl = Math.atan2(at(t + 0.01)[1] - at(t - 0.01)[1], L * 0.02); g.push(LP.place(LP.box(w - (i % 3) * 0.12, 0.16, 0.66, [0xd6a670, 0xc48f5a, 0xb9834f][(i * 5) % 3], { jitter: 0.07, seed: i }).translate(0, -0.17, 0), { x, y, z, ry, rx: -sl })); }
  const posts = Math.max(2, Math.round(L / 2.2)); for (const s of [-1, 1]) { const rope = (up) => { const pts = []; for (let i = 0; i <= 6; i++) pts.push(at(i / 6, s * w * 0.5, up)); return LP.merge([A.limb(pts, 0.07, 0.07, P.rope, { sides: 4, seg: 14 })]); }; g.push(rope(1.1), rope(0.02)); for (let i = 0; i <= posts; i++) { const p = at(i / posts, s * w * 0.5), q = [p[0], p[1] + 1.1, p[2]]; g.push(A.limb([p, q], 0.035, 0.035, P.rope, { sides: 3, seg: 1 })); if (i % 2) g.push(LP.place(A.blade({ len: 0.7, w: 0.22, droop: 0.8, seg: 3, color: P.leafMid, top: P.leafTop }), { x: q[0], y: q[1], z: q[2], ry: i })); } }
  b.add(LP.merge(g), SOFT);
  const floor = [], rail = [], k = 14; for (let i = 0; i < k; i++) { const q = (s, up) => [at(i / k, s, up), at((i + 1) / k, s, up)], [l0, l1] = q(-w / 2, 0), [r0, r1] = q(w / 2, 0); floor.push(...l0, ...r0, ...l1, ...l1, ...r0, ...r1); for (const s of [-1, 1]) { const [p0, p1] = q(s * w * 0.52, 0), [u0, u1] = q(s * w * 0.52, 1.15); rail.push(...p0, ...p1, ...u0, ...u0, ...p1, ...u1); } }
  const G = (v) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); return q; }; b.level.physics.addStatic(G(floor)); ghost(b, G(rail));
}
/** 갑판 + 충돌 + 난간(열린 방향 gaps: 라디안) + 땅까지 내려가는 버팀 뿌리 */
function deck(b, d, seed, openTo) {
  const gaps = openTo.map(([x, z, w = 0.36]) => [Math.atan2(z - d.z, x - d.x), w]); b.prop(A.deck(d.r, seed, gaps), d, { ...SOFT });
  b.level.physics.addStatic(new THREE.CylinderGeometry(d.r, d.r * 0.9, 0.5, 18).translate(d.x, d.y - 0.25, d.z));
  const v = [], n = 20; for (let i = 0; i < n; i++) { const a = i / n * TAU, c = (i + 1) / n * TAU, m = (a + c) / 2; if (gaps.some(([g, w]) => Math.abs(Math.atan2(Math.sin(m - g), Math.cos(m - g))) < w)) continue; const p = (q, y) => [d.x + Math.cos(q) * d.r * 0.97, d.y + y, d.z + Math.sin(q) * d.r * 0.97]; v.push(...p(a, 0), ...p(c, 0), ...p(a, 1.2), ...p(a, 1.2), ...p(c, 0), ...p(c, 1.2)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); ghost(b, g);
}
/** 땅에서 솟은 거대 버섯 대 (위에 갓/발판이 얹힌다) */
const stalk = (b, x, y1, z, r = 0.7) => { const y0 = (b.heightAt(x, z) ?? 0) - 0.5; b.add(A.limb([[x + 1.2, y0, z + 0.6], [x + 0.5, (y0 + y1) / 2, z + 0.4], [x, y1, z]], r * 1.5, r * 0.8, 0xe8d6b8, { sides: 7, seg: 7, top: 0xfff4dc })); };

function buildCanopy(b) {
  b.elementCoin('water', -3.4, null, -31); b.checkpoint({ x: 8.6, z: -43.5, yaw: 0.35 }); b.coinLine([-1, -23], [-1, -29], 3); b.coinLine([0, -34], [4.4, -45], 6);
  b.sign({ x: 7.6, z: -48.8, ry: -0.5, icon: 'water', text: '새싹아 쑥쑥! 물 한 모금이면 엘리베이터' });
  b.enemy({ x: 12, z: -40, range: 3, axis: 'z', color: 0xc0558f });
  // 세계수: 줄기 + 뿌리 + 선반 버섯 계단
  plant(b, A.kapok({ h: 54, r: 5.2, crown: 20, seed: 21, ribs: 7, flare: 0.9, branches: 7, layers: 3 }), { ...TREE1, y: 0.8 }, true, false);
  for (const a of [0.35, 1.55, 2.5, 3.5, 4.5]) { const q = (r, y, da = 0) => [TREE1.x + Math.cos(a + da) * r, y, TREE1.z + Math.sin(a + da) * r]; b.add(A.root([q(5.5, 5), q(8.8, 1.9), q(11.6, 0.9, 0.08), q(15.5, 0.2, -0.06)], 1.1, 0.3, { seed: a * 10 | 0 }), { collider: A.root([q(9.6, 0.8), q(11.6, 0.9, 0.08), q(15.5, 0.2, -0.06)], 0.75, 0.3) }); } // 충돌은 낮은 끝부분만: 줄기를 타고 오르지 못하게
  b.sprout({ x: SPROUT.x, z: SPROUT.z, height: SPROUT.h, r: 1.8 });
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, at = { x: SPROUT.x + Math.cos(a) * 2.5, z: SPROUT.z + Math.sin(a) * 2.5, ry: i }; b.prop(i % 3 ? LP.rock(0.3, 0xdfe6d2, { seed: i }) : A.lotus(0.75), at, { collide: false }); } // 새싹 둘레의 꽃과 하얀 돌
  SHELVES.forEach((s, i) => { b.prop(A.shelfFungus({ r: s.r, seed: i + 1 }), s); b.coin(s.x, s.y + 0.9, s.z); });
  for (const [deg, y, r] of [[95, 13, 2.2], [130, 9.5, 1.8], [165, 15.5, 2.4], [215, 18, 2], [35, 17.5, 2], [-15, 20, 2.3]]) b.prop(A.shelfFungus({ r, seed: y | 0, color: 0xe88fb4, under: 0x8a4fa0 }), { x: TREE1.x + Math.cos(deg / 57.3) * 6.6, y, z: TREE1.z + Math.sin(deg / 57.3) * 6.6 }, SOFT);
  // 줄기를 감고 도는 굵은 덩굴 + 거기서 늘어진 꽃덩굴
  const coil = Array.from({ length: 12 }, (_, i) => { const a = -1.7 + i * 0.36; return { a, y: 15.6 + Math.sin(i * 1.15) * 2.2, x: TREE1.x + Math.cos(a) * 5.75, z: TREE1.z + Math.sin(a) * 5.75 }; });
  b.prop(A.limb(coil.map((c) => [c.x, c.y, c.z]), 0.34, 0.2, P.moss, { seg: 30, sides: 5 }), { x: 0, y: 0, z: 0 }, SOFT);
  coil.slice(1, -1).forEach((c, i) => b.prop(A.hangingVines({ w: 1.5, len: 4 + i % 3, n: 3, seed: i + 100, flower: i % 2 ? P.magenta : 0xffb040 }), { x: c.x, y: c.y, z: c.z, ry: Math.PI / 2 - c.a }, { mat: 'foliage', cast: false }));
  // 마을 갑판과 다리
  deck(b, DECK1, 1, [[SHELVES[2].x, SHELVES[2].z, 0.5], [DECK2.x, DECK2.z]]); deck(b, DECK2, 2, [[DECK1.x, DECK1.z], [18.6, -91.2, 0.42]]); deck(b, DECK3, 3, [[18.6, -91.2, 0.55], [FLOWER.x, FLOWER.z, 0.4], [15.3, -103, 0.42]]);
  const edge = (d, e, k = 0.95) => { const l = Math.hypot(e.x - d.x, e.z - d.z); return [d.x + (e.x - d.x) / l * d.r * k, d.y, d.z + (e.z - d.z) / l * d.r * k]; };
  bridge(b, edge(DECK1, DECK2), edge(DECK2, DECK1), 1.6); bridge(b, edge(DECK3, FLOWER), edge(FLOWER, DECK3, 0.9), 0.25, 2.8);
  const props = [[30.4, -91.6, 2.5, 46, 31], [3.4, -93.6, 2.2, 48, 32]]; for (const [x, z, r, h, seed] of props) plant(b, A.kapok({ h, r, crown: 13, seed, branches: 6 }), { x, z, y: 0.6 }, true, false);
  // 집, 해먹, 주민
  const hut = (x, y, z, ry, s, o) => { b.prop(A.hut(o), { x, y, z, ry, s }); b.prop(A.hutGlow(), { x, y, z, ry, s }, { ...GLOW, cast: false }); };
  hut(-5, DECK1.y, -78.2, 1.2, 0.95, { seed: 1 }); hut(26.6, DECK2.y, -82.9, -2.5, 1.05, { seed: 2, wall: 0xf0b8a8, roof: 0xc04a86, roofTop: 0xffa8c8 }); hut(6.3, DECK3.y, -97, 1.3, 0.8, { seed: 3, roof: 0x2a8f94, roofTop: 0x8fe6c8 });
  b.prop(A.hammock(), { x: 21.6, y: DECK2.y, z: -88.4, ry: 0.75 }, SOFT);
  b.checkpoint({ x: 21.2, y: DECK2.y, z: -82.6, yaw: 0.9 });
  b.npc({ x: 26.8, y: DECK2.y, z: -87.6, ry: -1.2, name: '촌장 도토리', color: 'choco', outfit: { hat: 'flower', wings: 'leaf' }, lines: ['우리 마을은 높아서 숙제도 못 올라와!', '분홍 버섯을 밟으면 통! 하고 위로 가.', '신전에 가려면 바람꽃을 타렴.'] });
  // 통통 버섯 → 3번 갑판, → 별
  stalk(b, 18.6, 13.6, -91.2, 0.8); b.bounce({ x: 18.6, y: 13.45, z: -91.2, power: 22, r: 2, geo: A.bounceCap(2.1) }); b.coinArc([18, 17, -92], [12.6, 21.4, -96.4], 6, 2.4);
  stalk(b, 15.4, 19, -103, 0.7); b.bounce({ x: 15.4, y: 18.95, z: -103, power: 27, r: 1.7, geo: A.bounceCap(1.8) }); stalk(b, 21, 27, -108.6, 0.8); b.prop(A.shelfFungus({ r: 2.7, seed: 9, color: 0xf7c86a }), { x: 21, y: 28, z: -108.6 }); b.star(21, 29.6, -108.6); b.coinArc([16.2, 24, -103.8], [19.6, 30, -107.4], 5, 2);
  b.coinLine([3.5, 14, -78], [17.4, 15, -83.4], 9); b.coinRing(DECK3.x, DECK3.y + 0.9, DECK3.z, 2.6, 6); b.enemy({ x: 21, z: -60, range: 2.4, axis: 'x', color: 0xc0558f });
  b.chest({ x: 27.4, z: -84.9, y: DECK2.y, ry: -1.6, coins: 10 });
  // 숲 바닥의 샛길: 바닥을 도는 코인 → 폭포 뒤 동굴
  b.coinLine([10, -49.5], [18, -56], 4); b.coinLine([20.5, -62], [23.6, -73], 5); b.coinLine([21, -80], [12.5, -93], 6); b.coinLine([7, -96.5], [-5, -103.6], 5);
  b.heart(24.5, null, -66); b.enemy({ x: 17, z: -86, range: 3, axis: 'x', color: 0x9a4fc0 }); buildCave(b);
  hangLife(b);
}
/** 폭포 뒤 비밀 동굴 */
function buildCave(b) {
  const { x } = T.CAVE; F.waterfall(b, { x, z: T.CLIFF_Z + 0.6, y0: 0, y1: TOP - 0.4, w: 8.4 });
  b.add(LP.place(LP.paint(LP.roughen(new THREE.BoxGeometry(15, 3.4, 13, 5, 1, 4), 0.35, 3), 0x4a6668, { up: P.moss, jitter: 0.1 }), { x, y: TOP - 2.65, z: T.CLIFF_Z - 5.6 })); // 천장이자 물길 바닥
  for (const [sx, sz, r] of [[-13.2, -108.6, 1.5], [-15.4, -112.4, 1.4], [-17.6, -115.4, 1.35]]) b.prop(LP.rock(r, 0x7c9890, { flat: 0.6, up: 0x9fd07a, seed: r * 9 | 0 }), { x: sx, y: -0.45, z: sz }); // 징검돌
  b.star(x, 2.7, T.CAVE.z1 + 4.4); b.coinRing(x, 1.9, T.CAVE.z1 + 4.4, 2.1, 6); b.coin(-13.2, 1.7, -108.6); b.coin(-15.4, 1.7, -112.4); b.coin(-17.8, 1.7, -115.2);
  const c = LP.crystal({ h: 2.2, color: 0x4fd8b8, top: 0xd8fff0, seed: 4 }); for (const [cx, cz, s] of [[-25.4, -127, 1], [-18.6, -126.4, 0.8], [-25.6, -121.5, 0.6]]) b.prop(c, { x: cx, z: cz, y: 0.8, s }, { ...GLOW, cast: false });
}
/** 나무 위 생물과 매달린 것들 */
function hangLife(b) {
  F.perchedToucan(b, { x: SHELVES[2].x + 0.9, y: SHELVES[2].y + 8.7, z: SHELVES[2].z + 3 }); F.perchedToucan(b, { x: 15.7, y: 6.6, z: 29.7, ry: -0.4 });
  F.flyingToucan(b, { x: 4, y: 12, z: 62, r: 15 }); F.flyingToucan(b, { x: 2, y: 9, z: -4, r: 20, phase: 2, speed: -0.28 }); F.flyingToucan(b, { x: 8, y: 21, z: -80, r: 22, phase: 1, speed: 0.26 }); F.flyingToucan(b, { x: 0, y: 40, z: -165, r: 24, phase: 4, speed: 0.24 });
  for (const [x, z, r] of [[-27.6, T.CLIFF_Z - 0.4, 2.1], [-16.4, T.CLIFF_Z - 0.2, 1.9], [-28.6, T.CLIFF_Z - 5, 1.6], [-15.6, T.CLIFF_Z - 6, 1.7]]) b.prop(LP.rock(r, 0x6d8088, { up: P.moss, seed: r * 9 | 0 }), { x, z, y: TOP - 1.4 }); // 폭포 어깨 바위
  const branch = (pts, r) => b.add(A.root(pts, r, r * 0.45, { seg: 8 }), SOFT);
  branch([[1.5, 18, -68], [8, 20.2, -71], [14, 19.6, -72]], 0.6); F.swing(b, [b.mesh(A.sloth(), 'std')], { x: 10.6, y: 19.5, z: -71.4, ry: 0.3, amp: 0.13, speed: 0.8, s: 1.25 });
  const tail = () => b.mesh(A.monkeyTail(), 'std'); for (const [x, y, z, ry, s] of [[-5.4, 11.8, 74.6, 0.6, 1], [0.6, 12.4, 53.6, -0.6, 1.1], [13.4, 19.6, -72, 1, 1.1], [27.2, 22, -86.8, 2.2, 1.2], [6.8, 28.5, -95.6, 0.8, 1.2], [4.2, 10.6, 45.5, 1, 0.9]]) F.swing(b, [tail()], { x, y, z, ry, s, amp: 0.16, speed: 1.1 });
  branch([[30.4, 23.4, -91.6], [28.6, 23.4, -88.6], [26.4, 21.9, -86]], 0.55); branch([[3.4, 30, -93.6], [5.2, 29.9, -94.8], [8.4, 28.2, -96.8]], 0.5);
  F.butterflies(b, [[-7, 1.2, 80], [6, 1.2, 50], [12, 1.4, 21], [2, 1.3, -38], [15, 1.4, -66], [24, DECK2.y, -86], [10, DECK3.y, -99], [10, TOP, -127], [-12, TOP, -150], [-10, 1.2, -104]], 4);
}

// ───────────────── ⑤ 바람꽃 절벽 ─────────────────
function buildCliff(b) {
  const f = A.windFlower(FLOWER.r); b.prop(f.base, FLOWER); b.prop(f.petals, FLOWER, { mat: 'foliage', sway: 0.04 }); stalk(b, FLOWER.x, FLOWER.y - 5, FLOWER.z, 1.1);
  b.updraft({ x: FLOWER.x, y: FLOWER.y, z: FLOWER.z, r: 3, h: 12.5, color: 0xffd0ea }); b.coinLine([FLOWER.x, FLOWER.y + 2.4, FLOWER.z], [FLOWER.x, FLOWER.y + 11.5, FLOWER.z], 6); b.coinArc([0, 31, -114], [0, 29.4, -121], 4, 0.6);
  const cols = [1, 2, 3].map((i) => A.cliffColumn(1.6 + i * 0.35, 20, i)), R = LP.rng(8);
  for (let x = -40; x <= 40; x += 2.7) { if (Math.abs(x - T.CAVE.x) < 5.6) continue; const h = R.range(0.55, 1.36), k = Math.abs(x) < 6.5 ? 0.6 : 1; b.prop(cols[R.int(0, 2)], { x: x + R.range(-0.6, 0.6), y: -1, z: T.CLIFF_Z + R.range(0.3, 1.2), ry: R() * 6, sy: h * k, sx: 0.9, sz: 0.9 }, { cast: false }); }
  for (const [x, y, w, len] of [[-11, 27.6, 8, 11], [9, 27.4, 9, 13], [21, 28, 8, 9], [-31, 28, 7, 12]]) b.prop(A.hangingVines({ w, len, n: 9, seed: w + len, flower: P.magenta }), { x, y, z: T.CLIFF_Z + 1.9 }, { mat: 'foliage', cast: false });
}

// ───────────────── ⑥⑦ 고대 슬라임 신전 ─────────────────
function buildTemple(b) {
  b.checkpoint({ x: 4.6, z: -123, yaw: 0 }); b.elementCoin('fire', -3.8, null, -128.5);
  b.npc({ x: 6.4, z: -130.6, ry: -0.6, name: '탐험가 모모', color: 'pink', outfit: { hat: 'explorer', face: 'glasses' }, lines: ['저 큰 얼굴 봐! 슬라임 할아버지의 신전이야.', '화로 셋을 켜면 문이 하품하듯 열린대.', '난 무서운 게 아니라… 다리가 말랑한 거야.'] });
  // 바깥 담장 + 덩굴 관문
  const v = b.vines({ x: 1.6, z: -137, w: 8, h: 5.6, d: 1.8, blockW: 64, blockH: 45, seed: 12 }); v.m.add(b.mesh(A.brambles(8, 5.6, 7), 'std')); wallRow(b, -137, 1.6, 5.4, 5.6, 0.45, 3);
  relic(b, A.totem({ seed: 2 }), { x: -3.6, z: -136.6, s: 1.45 }); relic(b, A.totem({ seed: 7 }), { x: 6.8, z: -136.6, s: 1.45 });
  // 화로 안뜰: 바닥 / 계단 유적 / 떠오르는 돌
  b.brazier({ x: -8.5, z: -147.5, link: 'temple', color: P.stoneTop });
  const block = (w, h, d, x, y, z) => b.prop(LP.bevelBox(w, h, d, 0.14, P.stone, { up: 0xb9c6a4, jitter: 0.09 }), { x, y, z }); block(4, 1.3, 4, 8.4, TOP - 0.3, -143.2); block(4.4, 2.7, 4.4, 12.6, TOP - 0.3, -144.4); b.brazier({ x: 12.8, y: TOP + 2.4, z: -144.6, link: 'temple', color: P.stoneTop });
  b.movingPlatform({ path: [[-13.4, TOP + 0.4, -140.8], [-13.4, TOP + 4.9, -140.8]], speed: 2, wait: 1.4, w: 3.2, d: 3.2, h: 0.7, color: P.stoneTop, trim: P.stoneDeep, glow: 0xc8ff6a }); b.prop(A.ruinWall(4, 5.2, { d: 4, broken: 0, seed: 8 }), { x: -17.4, y: TOP - 0.4, z: -141 }); b.level.physics.addStatic(new THREE.BoxGeometry(4.1, 5.3, 4.1).translate(-17.4, TOP + 2.2, -141)); b.brazier({ x: -17.6, y: TOP + 4.85, z: -141, link: 'temple', color: P.stoneTop });
  b.elementCoin('fire', 5.6, null, -150.5); b.enemy({ x: 0, z: -146, range: 4, axis: 'x', color: 0xc0558f }); b.enemy({ x: -4, z: -153, range: 3.5, axis: 'x', color: 0x9a4fc0 }); b.heart(13.5, null, -153.5); b.chest({ x: 16.4, z: -148.6, ry: -1.3, coins: 10 });
  for (const [x, z, br] of [[-6, -141.5, true], [15.5, -138.8, true], [-14.5, -154, false], [-10, -156, true], [10, -156, false]]) b.prop(A.pillar(br ? 2.6 : 5, br, x), { x, z, ry: x });
  b.coinRing(0, null, -146, 5, 10); b.coinLine([1.9, -124], [2, -133], 5); b.coin(8.4, TOP + 2.2, -143.2); b.coin(-13.4, TOP + 6.3, -140.8);
  // 신전 정문 + 수호 불길
  b.door({ x: 0, z: -159, w: 6.4, h: 6, id: 'temple', needs: 3, blockW: 64, blockH: 45, color: 0x6f8f8c, trim: P.gold, hint: '화로 3개를 모두 켜면 열리는 문이야!' }); wallRow(b, -159, 0, 4.2, 7.4, 0.1, 4);
  for (const s of [-1, 1]) relic(b, A.slimeStatue({ r: 1.7, h: 2.5, seed: s + 3 }), { x: s * 5.6, z: -155.4, ry: 0 }); for (const s of [-1, 1]) b.prop(A.pillar(7.2, false, s), { x: s * 4.1, z: -159 });
  b.checkpoint({ x: 5.4, z: -163.5, yaw: 0 }); b.elementCoin('water', -4.6, null, -165);
  // 불길 판정은 보이는 폭만큼만. 양옆은 낮은 담장 + 투명벽이 막아서 불꽃 없는 곳에서 다치지 않는다
  b.fireWall({ x: 0, z: -171, w: 9, h: 4, d: 1.6, blockW: 10.8, blockH: 45 }); wallRow(b, -171, 0, 5.3, 2.7, 0.35, 6);
  for (const s of [-1, 1]) ghost(b, new THREE.BoxGeometry(27, 46, 1.6).translate(s * 18.8, TOP + 21, -171));
  buildPyramid(b);
}
/** 관문 양옆을 고원 끝까지 막는 유적 담장. gap: 가운데 비울 반폭 */
function wallRow(b, z, cx, gap, h, broken, seed) { for (const s of [-1, 1]) { let x = cx + s * (gap + 2.7); for (let i = 0; Math.abs(x) < 27; i++, x += s * 5.4) { const hh = h * (1 - (i % 3) * 0.08); b.prop(A.ruinWall(5.5, hh, { seed: seed * 10 + i + (s > 0 ? 5 : 0), broken }), { x, z, y: Math.min(b.heightAt(x, z) ?? TOP, TOP + 2) - 0.4 }); } b.prop(A.hangingVines({ w: 9, len: h * 0.6, n: 9, seed: seed + s }), { x: cx + s * (gap + 7), y: TOP + h - 0.5, z: z + 1 }, { mat: 'foliage', cast: false }); } }
function buildPyramid(b) {
  const R2 = LP.rng(77), z0 = -174, z1 = -190, slab = (w, h, d, y, z, seed) => b.prop(LP.merge([LP.bevelBox(w, h, d, 0.35, P.stone, { top: 0x8f9fa4, up: 0x9ab58e, jitter: 0.07, seed }), LP.bevelBox(w + 0.8, 0.6, d + 0.8, 0.18, P.stoneTop, { up: 0xb4c4a2, jitter: 0.08, seed }).translate(0, h - 0.6, 0)]), { x: 0, y, z });
  slab(40, 4.6, 32, TOP - 0.6, -195.4, 1); slab(31, 4, 25, TOP + 4, -196, 2); slab(23, 4, 19, TOP + 8, -198.2, 3);
  const tiles = [], TR = LP.rng(31); for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) if (TR() > 0.12) tiles.push(LP.box(2.22, 0.07, 2.22, [0xd6d3b8, 0xb9c4ac, 0xa7b8a8, 0xa6bd92][TR() < 0.14 ? 3 : (i + j) % 2 ? 0 : TR.int(1, 2)], { jitter: 0.06, seed: i * 9 + j }).translate((i - 4) * 2.36, SUMMIT, -190.9 - j * 2.36)); b.add(LP.merge(tiles), SOFT);
  // 가운데 큰 계단: 보이는 단 + 매끈한 경사 충돌
  const steps = [], n = 20, run = (z0 - z1) / n; for (let i = 0; i < n; i++) steps.push(LP.box(7.6, 12 * (i + 1) / n + 0.6, run + 0.05, i % 2 ? 0xc4cfae : 0xb2c0a4, { jitter: 0.05, seed: i }).translate(0, TOP - 0.6, z0 - run * (i + 0.5))); b.add(LP.merge(steps), SOFT);
  const ramp = new THREE.BufferGeometry(); ramp.setAttribute('position', new THREE.Float32BufferAttribute([-3.8, TOP, z0 + 0.6, 3.8, TOP, z0 + 0.6, -3.8, SUMMIT, z1, -3.8, SUMMIT, z1, 3.8, TOP, z0 + 0.6, 3.8, SUMMIT, z1], 3)); b.level.physics.addStatic(ramp);
  for (const s of [-1, 1]) { // 계단 난간: 이끼 벽 + 층마다 작은 석상
    for (let i = 0; i < 4; i++) { const t = (i + 0.5) / 4, y = 12 * (i + 1) / 4 + 0.9; b.prop(LP.bevelBox(1.5, y + 0.6, 4.1, 0.15, P.stoneDeep, { top: P.stoneTop, up: P.moss }), { x: s * 4.6, y: TOP - 0.6, z: z0 + (z1 - z0) * t }); if (i < 3) relic(b, A.slimeStatue({ r: 0.62, h: 0.95, seg: 8, crown: false, seed: i }), { x: s * 4.6, y: TOP + y, z: z0 + (z1 - z0) * t }, false); }
  }
  // 꼭대기: 거대한 슬라임 할아버지상이 포털을 지킨다
  relic(b, A.slimeStatue({ r: 7, h: 10.5, seg: 16, seed: 3 }), { x: 0, y: SUMMIT - 0.3, z: -206.5 }); b.prop(LP.bevelBox(20, 13, 10, 0.4, P.stone, { up: P.moss }), { x: 0, y: TOP - 0.6, z: -209 }, SOFT);
  for (let i = 0; i < 11; i++) { const a = (i / 10 - 0.5) * 2.7; b.prop(i % 2 ? A.lotus(1.25) : A.rafflesia({ r: 0.75 }), { x: Math.sin(a) * 8.1, z: -206.5 + Math.cos(a) * 8.1, y: SUMMIT, ry: a }, SOFT); } // 석상 발치의 꽃다발
  for (const s of [-1, 1]) { b.prop(A.hangingVines({ w: 7, len: 3.4, n: 8, seed: s + 60, flower: P.magenta }), { x: s * 8.6, y: SUMMIT + 0.1, z: -188.4 }, { mat: 'foliage', cast: false }); b.prop(A.hangingVines({ w: 9, len: 3, n: 8, seed: s + 70, flower: 0xffb040 }), { x: s * 11, y: TOP + 7.9, z: -183.1 }, { mat: 'foliage', cast: false }); b.prop(A.elephantEar({ seed: s + 9, s: 1.5, heart: true }), { x: s * 9.4, y: SUMMIT, z: -203 }, LEAF); }
  b.goal({ x: 0, y: SUMMIT, z: -195.6 }); for (const s of [-1, 1]) { b.prop(A.pillar(5, false, s + 2), { x: s * 8.6, y: SUMMIT, z: -191.4 }); b.prop(A.pillar(3.2, true, s + 5), { x: s * 9.2, y: SUMMIT, z: -198 }); }
  for (let i = 0; i < 8; i++) { const t = (i + 0.5) / 8; b.coin(0, TOP + 12 * t + 1.1, z0 + (z1 - z0) * t); }
  for (const [x, z, ry] of [[-15, -176.5, 0.4], [14, -177, -0.5]]) relic(b, A.runeStone(x + 20), { x, z, ry, s: 1.5 });
  // 층마다 새겨진 빛 문양과 비집고 자란 풀
  const glyphs = [], frames = [], tierLeaf = [A.fern({ seed: 4, n: 7, len: 1.5 }), A.elephantEar({ seed: 8, s: 1.1, heart: true }), A.flowerPatch({ seed: 6, n: 8 })];
  for (const [y, z, half, nMark] of [[TOP + 1.2, -179.3, 18, 4], [TOP + 5.1, -183.4, 14, 3]]) for (const s of [-1, 1]) for (let i = 0; i < nMark; i++) { const x = s * (7.6 + i * (half - 7.6) / (nMark - 0.6)); frames.push(LP.bevelBox(2, 1.9, 0.3, 0.08, P.stoneTop).translate(x, y, z)); glyphs.push(LP.torus(0.52, 0.09, 4, 8, P.lime).translate(x, y + 0.95, z + 0.24)); for (const e of [-1, 1]) glyphs.push(LP.box(0.13, 0.3, 0.1, P.lime).translate(x + e * 0.2, y + 0.9, z + 0.22)); }
  b.add(LP.merge(frames), SOFT); b.add(LP.merge(glyphs), { ...GLOW, cast: false });
  for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, up = i % 3 === 0, x = s * R2.range(6.5, up ? 14.5 : 18.5), z = up ? R2.range(-187, -184.6) : R2.range(-182.4, -180.6); b.prop(tierLeaf[i % 3], { x, z, y: TOP + (up ? 8 : 4), ry: i, s: R2.range(0.8, 1.3) }, { ...LEAF, cast: false }); }
  // 신전 둘레를 도는 빛 조각
  const R = LP.rng(5), bits = Array.from({ length: 9 }, (_, i) => ({ a: i / 9 * TAU, r: R.range(8.5, 11), y: R.range(3, 9), s: R.range(0.3, 0.6) })), m = new THREE.InstancedMesh(LP.ico(1, 0, 0xc8ff6a), b.mesh(LP.box(1, 1, 1, 0), 'softglow').material, bits.length), o = new THREE.Object3D(); m.frustumCulled = false;
  b.object(m, (dt, t) => { bits.forEach((q, i) => { o.position.set(Math.cos(q.a + t * 0.25) * q.r, SUMMIT + q.y + Math.sin(t + i) * 0.5, -204 + Math.sin(q.a + t * 0.25) * q.r * 0.7); o.rotation.set(t + i, t * 0.6, 0); o.scale.set(q.s * 0.6, q.s, q.s * 0.6); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; });
}

/** 안개에 완전히 묻힌 덩어리는 그리지 않는다(예산 절약) */
function cullFar(b) {
  let list = null; const c = new THREE.Vector3();
  b.scene.onBeforeRender = (r, scene, camera) => { // 어떤 카메라로 그리든 그 카메라 기준으로 고른다
    if (!camera.isPerspectiveCamera) return;
    list ??= scene.children.filter((m) => m.isMesh && m.frustumCulled && !m.material.isShaderMaterial && m.position.lengthSq() === 0).map((m) => { const o = m.isInstancedMesh ? m : m.geometry; o.computeBoundingSphere(); return [m, o.boundingSphere, m.userData.view ?? (m.isInstancedMesh ? 60 : 146)]; }).filter(([, s]) => s.radius < 80); // 풀 60m, 덤불 84m, 나머지는 안개 끝까지
    camera.getWorldPosition(c); for (const [m, s, view] of list) m.visible = s.center.distanceTo(c) - s.radius < view;
  };
}
/** 빛줄기: 장면마다 초점을 가리킨다 */
const buildBeams = (b) => F.sunBeams(b, [[-9, 69, 2.4, 1], [3, 50, 2.2, 0.8], [9.4, 37, 2.6, 1.2], [4, -52, 3, 1.3], [15, -66, 2.6, 0.8], [-1, -30, 2.4, 0.8], [23, -72, 2, 0.7], [-8, -100, 2.2, 0.7]].map(([x, z, r, a]) => ({ x, z, y: 1, h: 24, r, a, tilt: 0.28 })).concat([{ x: 24, y: DECK2.y, z: -86, h: 20, r: 3, tilt: 0.28 }, { x: 0, y: TOP, z: -146, h: 24, r: 4, tilt: 0.28, a: 0.8 }, { x: 0, y: SUMMIT, z: -196, h: 26, r: 5, tilt: 0.2 }]));

export default {
  id: 'amazon', name: '신비한 아마존', subtitle: '속삭이는 숲 너머, 잠든 슬라임 신전을 찾아서',
  spawn: { x: 0, y: 1.4, z: 98, yaw: 0 }, killY: -14,
  theme: {
    sky: { top: 0x1f8f8c, mid: 0x7fd8b4, bottom: 0xdff7b4, sunSize: 0.8 },
    sun: { dir: [-0.5, 0.8, 0.22], color: 0xfff0cc, intensity: 2.6, shadow: 0.78 }, hemi: { sky: 0xc4ecf0, ground: 0x6474a8, intensity: 1.55 },
    fog: { color: 0x86d3b4, glow: 0xe9f7a8, near: 32, far: 155, height: [-1, 6, 0.35] }, rim: { color: 0xe6ffb0, strength: 0.42 }, wind: 0.5,
    clouds: { count: 8, color: 0xf4ffe6, bottom: 0xa8e0c4, yMin: 60, yMax: 100, rMin: 130, rMax: 230, size: 1.1 },
    ambient: { count: 150, colors: [0xd8ff7a, 0xf4ffb0, 0x9fffd0], size: 0.15, vel: [0.1, 0.15, 0.05], sway: 1.2, twinkle: 1, glow: 1.8 },
    grade: { exposure: 1.02, saturation: 1.08, contrast: 1.06, lift: 0x04110f, gain: 0xfffbf0, vignette: 0.26, bloom: 0.34, bloomThreshold: 1.0 },
  },
  build(b) { buildGround(b); buildForest(b); buildUndergrowth(b); buildDock(b); buildGorge(b); buildRiver(b); buildCanopy(b); buildCliff(b); buildTemple(b); buildBeams(b); cullFar(b); },
  route: [
    { to: [0, 88] }, { to: [-9, 74] }, { to: [-9, 63], attack: true }, { to: [2, 50] }, { to: [9, 40], attack: true }, { to: [9.3, 37], element: 'fire' }, { to: [9, 32], attack: true }, { to: [9, 25], attack: true }, // 덩굴 관문
    { to: [2, 18], element: 'ice' }, { to: [-1, -22] }, { to: [-3.4, -31], element: 'water' }, { to: [1, -46] }, { to: [SPROUT.x, SPROUT.z], r: 1.2 }, // 강 건너 새싹
    { to: [SPROUT.x, SPROUT.h + 1.2, SPROUT.z], r: 1.5, wait: 1.2 }, { to: [SHELVES[0].x, SHELVES[0].y, SHELVES[0].z], jump: true, double: true }, { to: [SHELVES[1].x, SHELVES[1].y, SHELVES[1].z], jump: true, double: true }, { to: [SHELVES[2].x, SHELVES[2].y, SHELVES[2].z], jump: true, double: true }, { to: [DECK1.x, DECK1.y, DECK1.z], jump: true, double: true },
    { to: [22, DECK2.y, -85.2], r: 1.2 }, { to: [25.4, -85.6], r: 1.4 }, { to: [22.6, -87.4] }, { to: [18.6, 19, -91.2], r: 1.2, air: true }, { to: [DECK3.x, DECK3.y, DECK3.z], r: 2 }, { to: [FLOWER.x, FLOWER.y + 10, FLOWER.z], r: 2.6, air: true }, { to: [0, TOP, -121] }, // 마을 → 바람꽃
    { to: [-3.8, -128.5], element: 'fire' }, { to: [1.6, -133], attack: true }, { to: [1.6, -139.5], attack: true }, { to: [-7, -146], attack: true }, { to: [13.6, -149.4], attack: true, r: 1.4 }, { to: [6, -146], attack: true }, { to: [-12, -146], attack: true, until: (g) => !g.level.reactors.some((e) => e.link === 'temple' && e.active) }, // 화로 셋
    { to: [0, -152] }, { to: [0, -162] }, { to: [-4.6, -165], element: 'water' }, { to: [0, -168], attack: true }, { to: [0, -174], attack: true }, { to: [0, SUMMIT, -191], t: 20 }, { to: [0, -195.6] },
  ],
};
