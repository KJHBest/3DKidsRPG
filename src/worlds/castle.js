// 달빛 성곽: 보름달 밤의 동화 성
//   ①장미 정원 → ②도개교 → ③안뜰(달 회전목마) → ④성벽 순찰로·탑 → ⑤마법 정원(결합 퍼즐) → ⑥옥상 대연회장(보스)
import * as THREE from 'three';
import * as LP from '../gfx/lowpoly.js';
import { glowSprite } from '../gfx/materials.js';
import { elementIcon } from '../world/entities.js';
import { ELEMENTS } from '../player/Player.js';
import * as P from './castle/parts.js';
import { Kit, DrawBridge, MoonCarousel } from './castle/gimmicks.js';
import { CloudKing } from './castle/Boss.js';

const { C } = P, TAU = Math.PI * 2, S = LP.smooth;

// ───────────────── 주요 좌표 ─────────────────
const FOUNTAIN = { x: 0, z: -62 }, PAD_Y = 6.2;           // 달 회전목마 곤돌라 높이
const WALL_Y = 8.5;                                        // 성벽 순찰로 윗면
const TOWER_A = { x: -23, y: 9.7, z: -90, r: 5 }, TOWER_B = { x: -11, y: 10.2, z: -99.5, r: 3.6 }, TOWER_C = { x: 0, y: 10, z: -109.5, r: 4 };
const TOWER_STAR = { x: 23, y: 14, z: -90, r: 5 };
const HUB = { x: 0, y: 10, z: -127, r: 12.5 }, SIDE = 17.3; // 마법 정원과 좌우 별실 중심거리
const LEDGE_Y = 16;                                        // 새싹으로 오르는 높은 단
const ARENA = { x: 0, y: 16, z: -177, r: 17 }, ARENA_COINS = { fire: [-12.5, -177], water: [12.5, -177], ice: [-7.4, -187.4] };
const RAVINE = -25;                                        // 구름바다 아래로 사라지는 탑 밑동

// ───────────────── 지형 ─────────────────
/** 바깥은 구름바다로 떨어지는 떠 있는 언덕, 앞쪽에 전망대·정원·해자 */
function height(x, z) {
  const ax = Math.abs(x);
  let h = LP.lerp(5 * LP.clamp((z - 19) / 12), 5 * S(18, 32, z), S(5, 9, ax));             // 전망대로 오르는 계단 경사
  h += S(24, 40, ax) * S(-14, -4, z) * (5 + LP.fbm2(x * 0.06, z * 0.06, 3) * 5);           // 정원 옆 숲 언덕
  h += S(43, 52, ax) * S(-4, -14, z) * (3 + LP.fbm2(x * 0.07, z * 0.07, 5) * 4);           // 해자 건너 들판
  const front = S(-21.5, -25, z) * S(-41, -39, z) * S(43, 40, ax), side = S(24, 26, ax) * S(43, 40, ax) * S(-37, -39, z) * S(-88, -85, z);
  h = LP.lerp(h, -3.6, Math.max(front, side));
  if (z > 50) h += S(50, 58, z) * 3;
  const drop = Math.max(S(60, 82, ax), S(60, 75, z), S(-87, -96, z));                      // 가장자리 절벽
  return LP.lerp(h, -36, drop) + (z > -20 && ax < 22 && z < 19 ? 0 : LP.fbm2(x * 0.3, z * 0.3, 9) * 0.25 * (1 - S(24, 22, ax) * S(-38, -40, z)));
}
const GARDEN_PATH = [[0, 50], [0, 10], [-9, 5], [-10.5, -4], [-10.5, -10.5], [0, -10.5], [0, -22]], GARDEN_PATH2 = [[0, 10], [9, 5], [10.5, -4], [10.5, -10.5], [16, -10.5], [-16, -10.5]];
const onPath = (x, z) => Math.min(LP.distToPath(x, z, GARDEN_PATH).d, LP.distToPath(x, z, GARDEN_PATH2).d, Math.abs(Math.hypot(x, z - 3) - 5));
function groundColor(x, y, z, s, r) {
  if (y < -5 || s > 0.42) return r < 0.5 ? 0x5a5796 : 0x6b67a8;
  if (y < -0.7) return 0x6f74a8;
  if (Math.abs(x) < 26 && z < -37) return 0x5f5a8a; // 안뜰 포석 틈
  if (z > -23 && z < 52 && onPath(x, z) < 2.3) return r < 0.5 ? 0xa9a0cc : 0x9a90c2;
  return r < 0.3 ? 0x3f8a80 : r < 0.8 ? 0x4a9786 : 0x5aa88c;
}

// ───────────────── ① 장미 정원 ─────────────────
/** [중심x, 중심z, 길이, 방향('x'|'z'), 높이] */
const HEDGES = [
  [-12, 14.5, 17, 'x'], [12, 14.5, 17, 'x'], [13.6, 11.6, 4, 'z'],                       // 첫 광장
  [0, -5.5, 14, 'x'], [-17.5, -5.5, 8, 'x'], [17.5, -5.5, 8, 'x'], [-13.6, 0.4, 10, 'z'], [13.6, 0.4, 10, 'z'], // 갈림길
  [-13, -15.5, 18, 'x'], [13, -15.5, 18, 'x'],
];
function garden(b, k) {
  // 바깥 울타리: 뛰어넘지 못하게 높고, 위에는 투명벽
  for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) k.put(P.hedge(8.4, 4.6 + (i % 2) * 0.7, 2.4, i + 5), { x: s * 23, z: 24.5 - i * 8.2 - 4, ry: Math.PI / 2 }, { col: P.boxCol(8.4, 4.6, 2.4) }); k.ghost(s * 23, 0, 4, 1.4, 18, 56); k.ghost(s * 19, 4, 42, 1, 14, 24); k.ghost(s * 32, -4, -20.5, 19, 14, 1); }
  k.ghost(0, 4, 52, 44, 14, 1);
  HEDGES.forEach(([x, z, len, dir], i) => k.put(P.hedge(len, 2.3 + (i % 3) * 0.15, 1.7, i + 1), { x, z, ry: dir === 'x' ? 0 : Math.PI / 2 }, { col: P.boxCol(len, 2.25, 1.6) }));
  // 울타리에 핀 장미 (인스턴싱)
  const R = LP.rng(31), blooms = [[], []]; for (const [x, z, len, dir] of HEDGES) for (let i = 0; i < len * 1.1; i++) { const u = R.range(-len / 2, len / 2), side = R() < 0.6 ? 1 : R() < 0.5 ? -1 : 0, v = side * 0.92, y = side ? R.range(0.7, 2.1) : 2.35, dx = dir === 'x'; blooms[R() < 0.7 ? 0 : 1].push({ x: x + (dx ? u : v), z: z + (dx ? v : u), y, s: R.range(0.8, 1.35), rx: dx ? side * 1.2 : 0, rz: dx ? 0 : -side * 1.2, ry: 0 }); }
  b.scatter(P.roseBloom(0.3, C.rose, C.roseLt, true), blooms[0]); b.scatter(P.roseBloom(0.3, C.roseWh, 0xffffff, true), blooms[1]);
  // 거대한 장미: 전경 프레임과 길 양옆의 동화 같은 스케일
  for (const [x, z, h, r, seed, bend, tilt] of [[-8.6, 33, 7.5, 1.7, 1, 1.4, 0.7], [14, 27.5, 9.5, 2, 2, -1.6, 0.7], [-18.5, 9, 8, 1.9, 3, 1.2, 0.6], [18.6, 8, 6.5, 1.6, 4, -1.4, 0.6], [-19, -20, 7, 1.6, 5, 1.3, 0.5], [19.5, -19.5, 8.5, 1.8, 6, -1.3, 0.5], [-16.5, 26, 5.5, 1.3, 7, 1, 0.8], [17, 38, 6, 1.4, 8, -1, 0.8]]) k.put(P.giantRose(h, r, { seed, bend, tilt, color: seed % 3 === 0 ? 0xe8e0ff : C.rose, light: seed % 3 === 0 ? 0xffffff : C.roseLt }), { x, z, ry: 0, y: b.heightAt(x, z) }, { col: new THREE.CylinderGeometry(0.4, 0.45, h * 0.8, 6).toNonIndexed().translate(0, h * 0.4, 0) });
  // 토피어리와 중앙 광장
  k.put(P.topiarySlime(1.25), { x: 0, z: 3 }, { col: P.boxCol(3, 4, 3) }); k.put(P.topiaryKnight(1.1), { x: -5.6, z: 20.5, y: b.heightAt(-5.6, 20.5) - 0.2, ry: 0.7 }); k.put(P.topiaryKnight(1.1), { x: 5.6, z: 20.5, y: b.heightAt(5.6, 20.5) - 0.2, ry: -0.7 });
  for (const [x, z] of [[-4.6, -17.6], [4.6, -17.6], [-8.6, 12], [8.6, 12]]) k.put(P.topiarySpiral(3.4), { x, z }, { col: P.boxCol(1.4, 3.4, 1.4) });
  k.put(P.roseArch(6.4, 6), { x: 0, z: 14.5 }, { col: false }); k.put(P.roseArch(6.4, 6), { x: 0, z: -15.5 }, { col: false });
  // 전망대: 장미 덤불, 석등, 벤치로 첫 장면의 전경을 채운다
  for (const [x, z, sc] of [[-7.5, 37, 1], [7.8, 36, 1.2], [-12, 40, 1.4], [13, 42, 1.3], [-6.4, 44, 0.9], [8, 46, 1], [-15, 34.5, 1.1], [12.5, 34.6, 1]]) { const y = b.heightAt(x, z); k.put(LP.bush({ r: 0.95 * sc, seed: x + 20, leaf: 0x2a7466, leafTop: 0x7cc98e }), { x, y, z, ry: x }, { col: false }); for (let i = 0; i < 5; i++) { const a = i * 1.3 + x; k.put(P.roseBloom(0.32, i % 3 ? C.rose : C.roseWh, i % 3 ? C.roseLt : 0xffffff, true), { x: x + Math.cos(a) * 0.8 * sc, y: y + (0.85 + (i % 2) * 0.35) * sc, z: z + Math.sin(a) * 0.6 * sc, rx: Math.sin(a) * 0.7, rz: -Math.cos(a) * 0.7 }, { col: false }); } }
  for (const s of [-1, 1]) k.put(P.bench(), { x: s * 5.4, z: 37.4, y: 4.98, ry: Math.PI - s * 0.5 }, { col: P.boxCol(2.4, 0.7, 0.8) });
  // 전망대 난간과 계단
  k.put(P.stairs(7.4, 5, 12, 12).rotateY(Math.PI), { x: 0, y: -0.02, z: 19 }, { col: false }); for (const s of [-1, 1]) { k.put(P.balustrade(12), { x: s * 10.4, y: 4.95, z: 32 }, { col: P.boxCol(12, 1.2, 0.7) }); k.put(LP.ico(0.55, 1, C.gold), { x: s * 4.6, y: 6.6, z: 32 }, { col: false }); }
  // 달 가로등
  for (const [x, z] of [[-4.4, 34], [4.4, 34], [-3.6, 12], [3.6, 12], [-8, -8.6], [8, -8.6], [-13.4, 4], [13.4, 4], [-3.6, -20], [3.6, -20]]) lantern(b, k, x, b.heightAt(x, z) - 0.05, z);
  // 비밀 장미방(서쪽): 가시덩굴 뒤에 별조각
  b.vines({ x: -14, z: 7.6, w: 3.6, h: 3.6, ry: Math.PI / 2, blockW: 4.4 }); k.ghost(-18, 0, 13.6, 9, 14, 0.6); k.ghost(-18, 0, -4.8, 9, 14, 0.6); k.ghost(-13.6, 0, 1, 0.6, 14, 9); k.ghost(-13.6, 0, 11.8, 0.6, 14, 4.4);
  k.put(P.hedge(4, 3.2, 1.7, 40), { x: -13.6, z: 11.6, ry: Math.PI / 2 }, { col: P.boxCol(4, 3, 1.6) }); b.star(-18.6, 1.5, 3); b.coinRing(-18.6, 0.9, 3, 1.9, 7);
  // 동쪽 구석: 벤치와 상자
  b.coinLine([10, 7.6], [16.5, 5], 4); b.chest({ x: 18, z: 2.5, ry: -Math.PI / 2, coins: 12 }); k.put(P.topiarySlime(0.7), { x: 19.5, z: -1.5, ry: -1.2 });
  b.grass({ area: [-21, -21, 21, 52], count: 3000, color: 0x3f8f7e, tip: 0x9fe0b0, h: 0.42, ok: (x, z) => onPath(x, z) > 2.5 && !HEDGES.some(([hx, hz, l, d]) => (d === 'x' ? Math.abs(x - hx) < l / 2 && Math.abs(z - hz) < 1 : Math.abs(z - hz) < l / 2 && Math.abs(x - hx) < 1)) });
  const petals = b.randomPoints([-21, -20, 21, 46], 100, { seed: 8 }).map((p) => ({ ...p, y: p.y + 0.05, s: p.s * 0.8 })); b.scatter(LP.ico(0.16, 0, C.roseLt).scale(1, 0.18, 0.7), petals);
  // 포석
  const slabs = []; for (const path of [GARDEN_PATH, GARDEN_PATH2]) for (let i = 0; i < path.length - 1; i++) { const [ax, az] = path[i], [bx, bz] = path[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.round(L * 1.05); for (let q = 0; q < n; q++) { const t = (q + R()) / n, w = R.range(-1.7, 1.7), x = ax + (bx - ax) * t + (bz - az) / L * w, z = az + (bz - az) * t - (bx - ax) / L * w; if (z > 17.5 && z < 33) continue; slabs.push({ x, z, y: b.heightAt(x, z) - 0.05, ry: R() * 6, s: R.range(0.7, 1.25), color: R.pick([0xffffff, 0xe6e0ff, 0xd2caf2]) }); } }
  b.scatter(LP.cyl(0.55, 0.6, 0.12, 6, 0xb9b0dc, { jitter: 0.03 }), slabs, { tint: true });
  // 화로 두 개(좌우 막다른 길)와 불 코인
  b.elementCoin('fire', 0, null, 9.6); b.elementCoin('fire', 0, null, -9); for (const s of [-1, 1]) { b.brazier({ x: s * 17, z: -10.5, link: 'gate' }); k.put(P.roseArch(4.6, 5), { x: s * 13.2, z: -10.5, ry: Math.PI / 2 }, { col: false }); }
  b.npc({ x: -4.6, z: 26.5, y: b.heightAt(-4.6, 26.5), name: '정원사 로사', color: 'pink', ry: 0.6, outfit: { hat: 'flower' }, lines: ['달빛 성곽에 온 걸 환영해!', '먹구름 대왕이 성문을 잠가버렸어.', '정원 양쪽 화로를 켜면 다리가 내려와!'] });
  b.sign({ x: 3.2, z: 6.2, ry: -0.3, icon: 'fire', text: '화로는 왼쪽 끝과 오른쪽 끝에 하나씩!' }); b.enemy({ x: 0, z: -12.6, range: 5, color: 0x8a5fd0 });
  // 코인: 계단 → 광장 → 화로 → 다리
  b.coinLine([0, 40], [0, 20], 9); b.coinRing(0, 0.9, 3, 5, 12); b.coinLine([-10.5, -1], [-10.5, -8], 4); b.coinLine([10.5, -1], [10.5, -8], 4); b.coinLine([-6, -10.5], [-13.5, -10.5], 4); b.coinLine([6, -10.5], [13.5, -10.5], 4); b.coinLine([0, -15], [0, -20.5], 3);
}
/** 달 가로등 하나 + 후광 + 바닥 빛 */
function lantern(b, k, x, y, z, ry = 0, h = 3.6) { k.set(P.moonLantern(h), { x, y, z, ry }, { col: false, glow: 'glow' }); k.ghost(x, y, z, 0.45, 12, 0.45); // 등 위로 올라서지 못하게 높은 투명벽
  k.halo(x, y + h + 0.25, z, 3.2, 0xffb45a); k.pool(x, y + 0.12, z, 3.2); }

// ───────────────── ② 해자와 성문 ─────────────────
function gate(b, k) {
  const water = { type: 'water', y: -1, shallow: 0x7a9cf0, deep: 0x2c3c9c, foam: 0xd8dcff, opacity: 0.9, seg: 2 };
  b.liquid({ ...water, x: 0, z: -30, w: 84, d: 16 }); for (const s of [-1, 1]) { b.liquid({ ...water, x: s * 33.5, z: -62.5, w: 17, d: 49 }); k.ghost(s * 41, -5, -54, 1, 16, 70); k.ghost(s * 33.5, -5, -87, 17, 16, 1); }
  const bridge = b.entity(new DrawBridge(b.level, { id: 'gate', needs: 2, x: 0, y: 0.05, z: -36.4 })); bridge.isBridge = true;
  // 문루: 쌍둥이 탑 + 문 위 벽
  for (const s of [-1, 1]) k.set(P.tower({ r: 4, h: 13.5, bottom: -5, seed: s + 6, belt: true, windows: [[0, 6.6, 1.05], [s * 0.7, 9.6, 0.8], [s * -0.7, 3.6, 0.8]], roof: { h: 8.5, color: C.roof } }), { x: s * 7.6, z: -38.6 }, { col: new THREE.CylinderGeometry(4, 4, 20, 14).toNonIndexed().translate(0, 5, 0) });
  k.put(P.brickWall(8, 5, 3, { seed: 3 }), { x: 0, y: 7.2, z: -38.6 }, { col: false }); k.put(P.merlons(8.4), { x: 0, y: 12.2, z: -37.3 }, { col: false }); k.set(P.roseWindow(1.5), { x: 0, y: 9.7, z: -37.05 }, { col: false }); k.put(P.gateArch(5.4, 6.8), { x: 0, z: -37.6 }, { col: false }); k.put(LP.box(6.2, 0.1, 5, C.floor), { x: 0, z: -39, y: 0 }, { col: P.boxCol(7.4, 6.1, 5.2, -6) }); // 문턱 아래까지 막힌 바닥(다리 밑으로 새어 들어가지 못하게)
  for (const s of [-1, 1]) { k.put(P.banner(1.9, 5.6, C.roofRose), { x: s * 7.6, y: 12.4, z: -34.45 }, { mat: 'foliage', col: false }); k.put(P.flagPole(4), { x: s * 7.6, y: 22.6, z: -38.6 }, { col: false }); k.put(P.pennant(3.4, 1.3, s > 0 ? C.rose : C.gold), { x: s * 7.6, y: 26, z: -38.6 }, { mat: 'foliage', col: false }); }
  for (const s of [-1, 1]) { k.halo(s * 3.4, 3.6, -35.6, 3.2); k.pool(s * 3.2, 0.2, -34, 3); }
  // 별조각③ 달맞이 섬: 안뜰의 얼음 속성으로 돌아와 해자를 얼려 건넌다
  k.put(P.drum(3.6, 0.5, { bottom: -4, bh: 0.9, seed: 4 }), { x: -33, z: -30.5 }); k.put(P.roundFloor([[0, 1.7, 10, C.trim, C.trim], [1.7, 3.6, 14, C.floor, C.floorDk]]), { x: -33, y: 0.53, z: -30.5 }, { col: false });
  b.geyser({ x: -33, y: 0.5, z: -30.5, h: 3.4, r: 1.3 }); b.star(-33, 7.9, -30.5); k.put(P.topiarySpiral(2.6), { x: -35.6, y: 0.5, z: -31.5 }, { col: false }); lantern(b, k, -31.2, 0.5, -33.2, 0.6, 2.6);
  for (let i = 0; i < 9; i++) b.coin(-6 - i * 2.7, 0.1, -29.5 + Math.sin(i * 0.8) * 1.4);
  const pads = []; const R = LP.rng(5); for (let i = 0; i < 26; i++) pads.push({ x: R.range(-39, 39), z: R.range(-35, -26.5), y: -0.93, s: R.range(0.6, 1.3), ry: R() * 6 }); b.scatter(LP.merge([LP.cyl(0.8, 0.7, 0.07, 9, 0x3f9a86, { top: 0x72c6a0 }), LP.place(P.roseBloom(0.28, 0xffd3ea, 0xffffff, true), { x: 0.2, y: 0.12 })]), pads.filter((p) => Math.abs(p.x) > 4));
  b.coinLine([0, 1, -25], [0, 1, -34], 4);
}

// ───────────────── ③ 안뜰 ─────────────────
/** 성벽 한 구간: 벽 + 순찰로 바닥 + 바깥 성가퀴 (길이는 Z방향) */
function curtainWall(k, x, z, len, out, seed) {
  k.put(P.brickWall(4, WALL_Y, len, { bottom: -5, seed }), { x, z }, { col: P.boxCol(4, WALL_Y + 5, len, -5) }); k.put(P.tileFloor(3.4, len, 1.7, (i, j, r) => (r() < 0.2 ? C.floorDk : r() < 0.5 ? C.floor : 0xb9b5de), seed), { x, y: WALL_Y + 0.01, z }, { col: false });
  k.put(P.merlons(len), { x: x + out * 1.7, y: WALL_Y, z, ry: Math.PI / 2 }, { col: P.boxCol(len, 1.2, 0.7) }); k.ghost(x + out * 1.9, WALL_Y, z, 0.4, 14, len);
}
function courtyard(b, k) {
  for (const s of [-1, 1]) {
    curtainWall(k, s * 24, -62, 46, s, s + 8);
    k.put(P.brickWall(12, WALL_Y, 4, { bottom: -5, seed: s + 20 }), { x: s * 16.5, z: -39 }, { col: P.boxCol(12, WALL_Y + 5, 4, -5) }); k.put(P.merlons(12), { x: s * 16.5, y: WALL_Y, z: -37.3 }, { col: P.boxCol(12, 1.2, 0.7) }); k.ghost(s * 16.5, WALL_Y, -37.1, 14, 12, 0.4);
    for (const x of [13.6, 19.4]) k.set(P.gothicWindow(1.1, 2.4), { x: s * x, y: 4.2, z: -37 }, { col: false }); k.put(P.banner(1.7, 4.4, C.cloth), { x: s * 16.5, y: 7.6, z: -36.85 }, { mat: 'foliage', col: false });
    // 안쪽 벽: 창문, 현수막, 따뜻한 불빛
    for (let i = 0; i < 5; i++) { const z = -46 - i * 7.6; if (Math.abs(z + 62) < 3) continue; k.set(P.gothicWindow(1.2, 2.6), { x: s * 21.95, y: 3.4, z, ry: -s * Math.PI / 2 }, { col: false }); k.pool(s * 19.4, 0.12, z, 3.2, 0xffa040, 0.28); if (i < 4) k.put(P.banner(1.8, 4.6, i % 2 ? C.cloth : C.roofRose), { x: s * 21.9, y: 7.7, z: z - 3.8, ry: -s * Math.PI / 2 }, { mat: 'foliage', col: false }); }
  }
  // 모퉁이: 남서=전망 보루(걸을 수 있음), 남동=지붕 탑
  k.put(P.drum(4.8, WALL_Y, { bottom: -5, seed: 4 }), { x: -24, z: -39.5 }, { col: new THREE.CylinderGeometry(4.8, 4.8, WALL_Y + 5, 14).toNonIndexed().translate(0, (WALL_Y - 5) / 2, 0) }); k.put(P.ringMerlons(4.5, 16, { skip: (a) => a > Math.PI * 1.2 && a < Math.PI * 1.95 || a > TAU * 0.95 || a < 0.25 }), { x: -24, y: WALL_Y, z: -39.5 }, { col: false }); k.rim(-24, WALL_Y, -39.5, 4.5, 12, (a) => a > Math.PI * 1.15 || a < 0.3); b.chest({ x: -25.4, y: WALL_Y, z: -38.6, ry: 0.8, coins: 15 }); b.heart(-22.6, WALL_Y, -38.4);
  k.set(P.tower({ r: 4.8, h: 15, bottom: -5, seed: 9, belt: true, windows: [[0, 6, 1.1], [0.8, 10, 0.9], [-0.8, 10, 0.9]], roof: { h: 9, color: C.roofRose, light: C.roofRoseLt } }), { x: 24, z: -39.5 }, { col: new THREE.CylinderGeometry(4.8, 4.8, 20, 14).toNonIndexed().translate(0, 5, 0) });
  // 북쪽 벽: 닫힌 대문과 장미창
  k.put(P.brickWall(44, WALL_Y, 4, { bottom: -14, seed: 2 }), { x: 0, z: -86 }, { col: P.boxCol(44, WALL_Y + 14, 4, -14) }); k.put(P.tileFloor(40, 3.4, 1.7, (i, j, r) => (r() < 0.3 ? C.floorDk : C.floor), 6), { x: 0, y: WALL_Y + 0.01, z: -86 }, { col: false }); k.put(P.merlons(34), { x: 0, y: WALL_Y, z: -87.7 }, { col: P.boxCol(34, 1.2, 0.7) }); k.ghost(0, WALL_Y, -87.8, 34, 12, 0.4);
  k.set(P.roseWindow(2.4), { x: 0, y: 5, z: -83.95 }, { col: false }); k.pool(0, 0.12, -81, 5, 0xff8ab0, 0.4); for (const x of [-15, -9, 9, 15]) k.set(P.gothicWindow(1.3, 3), { x, y: 3, z: -83.95 }, { col: false }); for (const x of [-12, -5.4, 5.4, 12]) k.put(P.banner(1.8, 5.2, Math.abs(x) < 6 ? C.roofRose : C.cloth), { x, y: 7.9, z: -83.85 }, { mat: 'foliage', col: false });
  // 바닥: 십자길이 밝은 포석
  k.put(P.tileFloor(44, 43, 2.15, (i, j, r) => { const x = Math.abs(i - 9.5), z = Math.abs(j - 9.5); return x < 2 || z < 2 ? (r() < 0.5 ? 0xe0d4c8 : 0xcfc2c4) : (i + j) % 2 ? 0xa9a5c0 : r() < 0.3 ? 0x858ab0 : 0x979ab8; }, 9), { x: 0, y: 0.03, z: -62.5 }, { col: false });
  // 분수 + 달 회전목마 → 동·서 공중 다리
  k.put(P.fountainBase(3.4), { x: FOUNTAIN.x, z: FOUNTAIN.z }, { col: P.fountainBase(3.4, true) }); k.put(LP.cyl(3.1, 3.1, 0.34, 12, 0x6f9cf0, { top: 0xa8d0ff, jitter: 0.05 }), { x: 0, z: FOUNTAIN.z }, { col: false }); k.pool(0, 0.14, -62, 7, 0x6fa8ff, 0.35);
  b.geyser({ x: FOUNTAIN.x, y: 0.6, z: FOUNTAIN.z, h: 2.6, r: 1.6 }).isFountain = true; b.entity(new MoonCarousel(b.level, { x: 0, y: PAD_Y, z: FOUNTAIN.z })).isCarousel = true;
  for (const s of [-1, 1]) {
    k.put(P.brickWall(12.4, 0.9, 3.4, { bh: 0.45, bw: 1.2, seed: 5 }), { x: s * 15.8, y: 6.7, z: -62 }, { col: P.boxCol(12.4, 0.9, 3.4) }); k.put(P.stairs(3.4, 0.9, 2.4, 3), { x: s * 19.6, y: 7.6, z: -62, ry: -s * Math.PI / 2 }, { col: P.rampCollider(3.4, 0.9, 2.4) });
    for (const x of [12.4, 18]) { k.put(P.brickWall(1, 6.1, 1.8, { bw: 1, bh: 0.7, seed: x }), { x: s * x, z: -62 }); k.put(LP.bevelBox(1.7, 0.5, 2.6, 0.1, C.trim), { x: s * x, y: 6.1, z: -62 }, { col: false }); } k.put(LP.bevelBox(0.6, 0.3, 3.7, 0.08, C.gold), { x: s * 9.7, y: 7.36, z: -62 }, { col: false });
  }
  // 살아 있는 안뜰: 기사상, 시장, 훈련장, 달 가로등
  for (const s of [-1, 1]) { for (const z of [-46.5, -76]) k.put(P.knightStatue(1), { x: s * 6.4, z, ry: -s * 0.5 }, { col: false }), k.ghost(s * 6.4, 0, z, 1.9, 12, 1.9); for (const [x, z] of [[4.4, -52], [9, -72], [15.5, -47], [15.5, -78]]) lantern(b, k, s * x, 0.02, z, s < 0 ? Math.PI : 0); }
  k.put(P.stall(C.rose, C.cream), { x: 17.5, z: -53.5, ry: -Math.PI / 2 + 0.15 }, { col: P.boxCol(3.2, 1, 1.2) }); k.put(P.stall(C.cloth, 0xffe0a0), { x: -17.5, z: -74, ry: Math.PI / 2 - 0.2 }, { col: P.boxCol(3.2, 1, 1.2) }); for (const [x, z, s] of [[19.6, -57, 1], [18.6, -58, 0.8], [-19.5, -70, 1], [-18.4, -69.4, 0.85], [19, -49.6, 0.9], [13.6, -81.6, 1], [12.4, -82, 0.8]]) k.put(P.barrel(s), { x, z, ry: x }); for (const [x, z, ry] of [[-18.5, -49.5, Math.PI / 2], [-18.5, -53, Math.PI / 2], [17.6, -74, -Math.PI / 2]]) k.put(P.weaponRack(), { x, z, ry }, { col: P.boxCol(2.4, 1.1, 0.6) });
  for (const s of [-1, 1]) for (const [x, z, seed] of [[15, -52.8, 5], [15.4, -70.5, 6]]) { k.put(P.flowerBed(2.5), { x: s * x, z }, { col: P.boxCol(4.4, 0.45, 4.4) }); k.set(P.moonTree(5.4, seed + s), { x: s * x, z }, { col: false }); k.ghost(s * x, 0, z, 0.8, 12, 0.8); }
  for (const s of [-1, 1]) { for (const [a, c] of [[[7, 11.5, -42], [21.8, 9, -55]], [[7, 11.5, -42], [21.8, 9.4, -48]], [[21.8, 9.6, -66], [6, 9.6, -84]], [[21.8, 9.6, -72], [13, 9.6, -84]]]) k.set(P.garland([s * a[0], a[1], a[2]], [s * c[0], c[1], c[2]], 0.9), {}, { col: false, glow: 'glow' }); }
  b.elementCoin('ice', 0, 0, -51.5); b.checkpoint({ x: 3.6, y: 0, z: -45, yaw: 0 }); const kn = b.npc({ x: -4.6, y: 0, z: -49, ry: 0.6, name: '깡통 기사 통통', color: 'sky', lines: ['충성! 나는 용감한 기사 통통이다!', '분수를 얼려서 달 회전목마에 올라타!', '참, 해자도 얼음으로 걸을 수 있대. 쉿!'] }); const hm = b.mesh(P.knightHelmet()); hm.position.set(0, 0.62, 0); kn.m.group.add(hm);
  b.sign({ x: 5.4, y: 0, z: -57, ry: -0.4, icon: 'ice', text: '분수를 얼려! 곤돌라가 오면 2단 점프!' }); b.enemy({ x: 10, y: 0, z: -78, range: 5, color: 0x7f6be0 });
  b.coinLine([0, 0.9, -41], [0, 0.9, -48], 4); b.coinRing(0, 0.9, -62, 5.2, 10); b.coinArc([-1.6, 4, -62], [-6, 7.4, -62], 4, 1); b.coinLine([-11, 8.5, -62], [-18, 8.5, -62], 4); b.coinLine([11, 8.5, -62], [18, 8.5, -62], 4); b.coinRing(-16, 0.9, -80, 1.6, 6);
}

// ───────────────── ④ 성벽 순찰로와 탑 ─────────────────
function ramparts(b, k) {
  b.enemy({ x: -23.6, y: WALL_Y, z: -72, axis: 'z', range: 4, color: 0x9b5fc8 }); b.enemy({ x: 23.6, y: WALL_Y, z: -70, axis: 'z', range: 3.5, color: 0x9b5fc8 });
  b.coinLine([-23.8, 9.4, -66], [-23.8, 9.4, -82], 7); b.coinLine([-23.8, 9.4, -57], [-23.8, 9.4, -44], 5); b.coinLine([23.8, 9.4, -65], [23.8, 9.4, -78], 5); b.coinLine([-14, 9.4, -86], [14, 9.4, -86], 8);
  for (const s of [-1, 1]) for (const z of [-50, -66, -78]) { k.put(P.flagPole(4.2), { x: s * 25.6, y: WALL_Y, z }, { col: false }); k.put(P.pennant(2.6, 1, z === -66 ? C.gold : s > 0 ? C.rose : C.roofLt), { x: s * 25.6, y: WALL_Y + 3.7, z }, { mat: 'foliage', col: false }); }
  // 탑 A(서북): 성벽에서 계단으로
  const A = TOWER_A, col = (r, y) => new THREE.CylinderGeometry(r, r, y - RAVINE, 14).toNonIndexed().translate(0, (y + RAVINE) / 2, 0), flat = (T, seed, floor, windows = []) => { const { r, y } = T; k.set(P.tower({ r, h: y, bottom: RAVINE, seed, bh: 1.4, windows }), { x: T.x, z: T.z }, { col: col(r, y) }); k.put(P.roundFloor(floor, seed), { x: T.x, y: y + 0.02, z: T.z }, { col: false }); };
  flat(A, 3, [[0, 1.5, 8, C.gold, C.goldLt], [1.5, 3.4, 12, C.floor, C.floorDk], [3.4, 5, 16, C.trim, C.floor]], [[1.2, 5.5, 1], [2.2, 3, 1]]); k.put(P.stairs(3.4, A.y - WALL_Y, 2.6, 3), { x: -23.6, y: WALL_Y, z: -83.4 }, { col: P.rampCollider(3.4, A.y - WALL_Y, 2.6) });
  k.put(P.ringMerlons(4.8, 18, { skip: (a) => (a > 0.5 && a < 2.5) || a > 5.1 || a < 0.1 }), { x: A.x, y: A.y, z: A.z }, { col: false }); k.rim(A.x, A.y, A.z, 4.8, 12, (a) => a < 2.4 || a > 4.9, 24); b.checkpoint({ x: -24.6, y: A.y, z: -91.6, yaw: -0.9 }); lantern(b, k, -26.2, A.y, -88.6, Math.PI, 3);
  // 탑 B·C와 달 조각 발판
  const B = TOWER_B, Cc = TOWER_C; flat(B, 5, [[0, 1.2, 8, C.roseLt, C.rose], [1.2, 3.6, 12, C.trim, C.floor]], [[0, 6, 1], [1.4, 4, 0.9], [-0.6, 2, 0.9]]); flat(Cc, 7, [[0, 1.4, 8, C.goldLt, C.gold], [1.4, 4, 14, C.trim, C.floorDk]], [[0, 6, 1], [-1.2, 5, 0.9]]);
  b.movingPlatform({ path: [[-17.4, 9.8, -94.5], [-15.6, 10.4, -95.8]], geo: P.moonPad(1.75), speed: 1, wait: 0.6, glow: 0xffe0a0 }); const pad2 = b.movingPlatform({ path: [[-5.7, 10.3, -104.3], [-5.7, 11, -104.3]], geo: P.moonPad(1.7), speed: 0.5, wait: 0.4, glow: 0xffe0a0 }); pad2.isPad2 = true;
  b.coinArc([-19.4, 11, -92.9], [-13.6, 11.4, -97.4], 5, 1.2); b.coinArc([-8.4, 11.4, -101.8], [-2.8, 11.2, -107], 5, 1.4); lantern(b, k, -13.4, B.y, -100.8, Math.PI, 2.8); lantern(b, k, 2.9, Cc.y, -110.9, 0, 2.8);
  k.put(P.brickWall(4, 0.7, 4, { bh: 0.35, bw: 1 }), { x: 0, y: 9.28, z: -114 }, { col: P.boxCol(4, 0.7, 4) }); b.checkpoint({ x: -2, y: Cc.y, z: -110.6, yaw: 0 });
  // 별조각① 종루: 동쪽 성벽에서 달 발판을 타고
  const T = TOWER_STAR; flat(T, 11, [[0, 2, 8, C.gold, C.goldLt], [2, 5, 16, C.trim, C.floorDk]], [[0, 6, 1.1], [-1, 9, 1], [-0.4, 11, 0.8]]); for (let i = 0; i < 4; i++) { const a = i * TAU / 4, x = T.x + Math.cos(a) * 4, z = T.z + Math.sin(a) * 4; k.put(LP.merge([LP.cyl(0.32, 0.4, 5.6, 8, C.stoneLt), LP.bevelBox(1.1, 0.4, 1.1, 0.1, C.trim), LP.bevelBox(1.1, 0.4, 1.1, 0.1, C.trim).translate(0, 5.3, 0)]), { x, y: T.y, z }); }
  k.put(LP.cyl(4.9, 4.9, 0.5, 14, C.trim), { x: T.x, y: T.y + 5.7, z: T.z }, { col: false }); k.put(P.coneRoof(6, 7, { n: 14, color: C.roofRose, light: C.roofRoseLt }), { x: T.x, y: T.y + 6.2, z: T.z }, { col: false }); b.star(T.x, T.y + 1.5, T.z);
  const bell = new THREE.Group(); bell.add(b.mesh(P.bell(1))); bell.position.set(T.x, T.y + 5.8, T.z); b.object(bell, (dt, t, g, o) => { o.rotation.z = Math.sin(t * 1.7) * 0.32; });
  b.movingPlatform({ path: [[18.6, 9.2, -78.5], [18.6, 12.6, -83.2]], geo: P.moonPad(1.7), speed: 1.6, wait: 1.1, glow: 0xffe0a0 }); b.coinArc([21.6, 10.4, -76], [18.8, 13.8, -83], 4, 0.8); k.rim(T.x, T.y, T.z, 4.9, 8, (a) => Math.sin(a) > -0.35, 20);
}

// ───────────────── ⑤ 마법 정원: 불 → 물 → 새싹 → 불 ─────────────────
const spoke = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function magicGarden(b, k) {
  const H = HUB, open = (a) => [Math.PI / 2, 0, Math.PI, -Math.PI / 2].some((q, i) => Math.abs(spoke(a - q)) < (i ? 0.27 : 0.18));
  k.set(P.tower({ r: H.r, h: H.y, bottom: RAVINE, n: 28, bh: 1.5, seed: 8, windows: [-1.1, -0.65, 0.65, 1.1, 1.6, -1.6].map((a, i) => [a, 4 + (i % 2) * 1.5, 1.5]) }), { x: H.x, z: H.z }, { col: new THREE.CylinderGeometry(H.r, H.r, 36, 28).toNonIndexed().translate(0, H.y - 18, 0) });
  k.put(P.roundFloor([[0, 2, 12, 0xffe3a0, C.gold], [2, 5, 16, 0xbfb6ea, C.floorDk], [5, 5.5, 24, C.goldLt, C.gold], [5.5, 8.6, 24, 0xdcd2d6, 0x9d97c0], [8.6, 9, 32, C.stoneLt, C.trim], [9, 11.9, 28, 0x4a9786, 0x56a68c], [11.9, 12.5, 28, C.trim, C.stoneLt]], 5), { x: H.x, y: H.y + 0.02, z: H.z }, { col: false });
  k.put(P.ringMerlons(12.1, 44, { skip: open, h: 0.9 }), { x: H.x, y: H.y, z: H.z }, { col: false }); k.rim(H.x, H.y, H.z, 11.9, 14, open, 40); k.put(P.greenhouseRibs(12, 11), { x: H.x, y: H.y, z: H.z }, { col: false });
  // 좌우 별실: 서쪽=얼음벽 뒤 물 코인, 동쪽=덩굴 뒤 보물
  for (const s of [-1, 1]) {
    const cx = s * SIDE; k.set(P.tower({ r: 5.6, h: H.y, bottom: RAVINE, seed: 12 + s, bh: 1.4, windows: [[0, 5.5, 1.1], [s * 1.2, 4, 1]] }), { x: cx, z: H.z }, { col: new THREE.CylinderGeometry(5.6, 5.6, 36, 14).toNonIndexed().translate(0, H.y - 18, 0) }); k.put(P.roundFloor(s < 0 ? [[0, 2, 10, 0x9fd6ff, 0x74b4f4], [2, 5.6, 14, C.trim, C.floor]] : [[0, 2, 10, C.roseLt, C.rose], [2, 5.6, 14, C.trim, C.floor]], 6), { x: cx, y: H.y + 0.05, z: H.z }, { col: false });
    const door = (a) => Math.abs(spoke(a - (s < 0 ? 0 : Math.PI))) < 0.55; k.put(P.ringMerlons(5.3, 20, { skip: door, solid: true, h: 1.6 }), { x: cx, y: H.y, z: H.z }, { col: false }); k.rim(cx, H.y, H.z, 5.2, 14, door, 20); k.put(P.gateArch(5, 5.6), { x: s * 12.3, y: H.y, z: H.z, ry: Math.PI / 2 }); lantern(b, k, cx + s * 2.6, H.y, H.z - 3, s < 0 ? Math.PI : 0, 3); lantern(b, k, cx + s * 2.6, H.y, H.z + 3, s < 0 ? Math.PI : 0, 3);
  }
  b.iceWall({ x: -12.3, y: H.y, z: H.z, w: 4.8, h: 4.6, ry: Math.PI / 2, blockW: 8 }).isHubIce = true; b.vines({ x: 12.3, y: H.y, z: H.z, w: 4.8, h: 4.4, ry: Math.PI / 2, blockW: 8 }); b.fireWall({ x: 0, y: H.y, z: H.z - 12, w: 6.6, h: 3.8, blockW: 11 }).isHubFire = true; k.put(P.gateArch(7, 7), { x: 0, y: H.y, z: H.z - 11.9 });
  sigil(k, 'fire', -12.3 + 0.9, H.y + 7.2, H.z, Math.PI / 2); sigil(k, 'fire', 12.3 - 0.9, H.y + 7.2, H.z, -Math.PI / 2); sigil(k, 'water', 0, H.y + 8.6, H.z - 11.4, 0);
  b.elementCoin('fire', 0, H.y, H.z + 5.5); b.elementCoin('water', -SIDE, H.y, H.z); b.coinRing(-SIDE, H.y + 0.9, H.z, 2.6, 6); b.chest({ x: SIDE + 1.6, y: H.y, z: H.z, ry: -Math.PI / 2, coins: 20 }); b.heart(SIDE - 1.4, H.y, H.z - 2.4); b.coinRing(SIDE, H.y + 0.9, H.z, 3.2, 8); b.coinRing(0, H.y + 0.9, H.z, 5.2, 12);
  for (const [x, z, h, s] of [[-6.6, -119.6, 6.5, 1], [7, -119.8, 7.5, 2], [-7.4, -134.6, 8, 3], [7.4, -134.4, 6.6, 4]]) { k.set(P.moonTree(h, s), { x, y: H.y, z }, { col: P.boxCol(0.7, 4, 0.7) }); k.put(LP.cyl(1.4, 1.6, 0.45, 9, C.trim), { x, y: H.y, z }); k.put(LP.cyl(1.25, 1.25, 0.5, 9, 0x3f8f7e), { x, y: H.y, z }, { col: false }); }
  for (const [a, w] of [[0, 5], [Math.PI, 5], [-Math.PI / 2, 7], [Math.PI / 2, 4.4]]) k.put(P.tileFloor(w, 3.6, 1.2, (i, j, r) => (r() < 0.5 ? 0xdcd2d6 : 0xc4bcd0), 3), { x: Math.cos(a) * 10.6, y: H.y + 0.05, z: H.z + Math.sin(a) * 10.6, ry: Math.PI / 2 - a }, { col: false });
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + 0.26, sc = 0.55 + (i % 3) * 0.12; if (!open(a) && !open(a + 0.1) && !open(a - 0.1)) k.put(LP.bush({ r: sc, seed: i, leaf: 0x2a7466, leafTop: 0x86d2a0 }), { x: Math.cos(a) * 11, y: H.y, z: H.z + Math.sin(a) * 11, ry: a }, { col: false }); }
  const glowFlowers = []; const R = LP.rng(14); for (let i = 0; i < 60; i++) { const a = R() * TAU, r = R.range(9.3, 11.4); if (!open(a)) glowFlowers.push({ x: Math.cos(a) * r, y: H.y, z: H.z + Math.sin(a) * r, s: R.range(0.8, 1.6), ry: R() * 6 }); } b.scatter(LP.flower({ color: 0x9fb8ff, center: 0xfff0a0, stem: 0x3f8f7e, h: 0.6 }), glowFlowers);
  b.sign({ x: 3, y: H.y, z: H.z + 7.5, ry: -0.4, text: '불→물→새싹! 차례대로 풀어봐, 할 수 있어!' }); b.enemy({ x: 0, y: H.y, z: H.z - 4.5, range: 4.5, color: 0x6f7be8 });
  // 북쪽 발코니: 새싹을 키워 높은 단으로
  k.put(P.brickWall(11, H.y, 9.4, { bottom: RAVINE, seed: 6, bh: 1.4 }), { x: 0, z: -143.4 }, { col: P.boxCol(11, 35, 9.4, RAVINE) }); k.put(P.tileFloor(11, 9.4, 1.8, (i, j, r) => ((i + j) % 2 ? C.floor : r() < 0.4 ? C.trim : 0xb9b0e4), 7), { x: 0, y: H.y + 0.02, z: -143.4 }, { col: false });
  for (const s of [-1, 1]) { k.put(P.merlons(8, { step: 1.6 }), { x: s * 5.2, y: H.y, z: -143.8, ry: Math.PI / 2 }, { col: false }); k.ghost(s * 5.3, H.y, -143.5, 0.5, 20, 10); k.ghost(s * 6.1, LEDGE_Y, -155.5, 0.5, 14, 15); k.put(P.merlons(9.6, { step: 1.6 }), { x: s * 6, y: LEDGE_Y, z: -153, ry: Math.PI / 2 }, { col: false }); lantern(b, k, s * 4.2, H.y, -140.8, s < 0 ? Math.PI : 0, 3); lantern(b, k, s * 4.8, LEDGE_Y, -149.4, s < 0 ? Math.PI : 0, 3); }
  b.sprout({ x: 0, y: H.y, z: -145.7, height: 3.2, r: 1.75 }).isLift = true;
  k.put(P.brickWall(12.6, LEDGE_Y, 14, { bottom: RAVINE, seed: 9, bh: 1.4 }), { x: 0, z: -155 }, { col: P.boxCol(12.6, 41, 14, RAVINE) }); k.put(P.tileFloor(12.4, 12.4, 1.8, (i, j, r) => (i === 3 ? 0xc8508a : (i + j) % 2 ? C.floor : C.trim), 8), { x: 0, y: LEDGE_Y + 0.02, z: -154.4 }, { col: false }); for (const s of [-1, 1]) k.put(P.banner(1.6, 4, C.roofRose), { x: s * 4.2, y: LEDGE_Y - 0.6, z: -147.9 }, { mat: 'foliage', col: false });
  b.elementCoin('fire', 0, LEDGE_Y, -150.6); b.vines({ x: 0, y: LEDGE_Y, z: -154.4, w: 9.6, h: 4.6, blockW: 13 }).isLastVines = true; k.put(P.gateArch(10, 6.6), { x: 0, y: LEDGE_Y, z: -154.6 }); sigil(k, 'fire', 0, LEDGE_Y + 8.2, -154, 0);
  const n = b.npc({ x: 3.8, y: LEDGE_Y, z: -151, ry: -0.8, name: '겁쟁이 기사 콩콩', color: 'lemon', lines: ['덜덜… 저 위에 먹구름 대왕이 있어!', '갑옷 색을 보고 맞는 코인을 먹어야 해.', '어질어질할 때 콩! 박치기하는 거야!'] }); const hm = b.mesh(P.knightHelmet()); hm.position.set(0, 0.6, 0); hm.rotation.z = 0.2; n.m.group.add(hm);
  b.coinLine([0, 10.9, -138], [0, 10.9, -142], 3); b.coinArc([0, 14.4, -146], [0, 17, -149], 3, 1);
}
/** 관문 위에 필요한 속성을 알려 주는 빛나는 문장 */
function sigil(k, el, x, y, z, ry) { k.put(elementIcon(el, 1.15, ELEMENTS[el].light), { x, y, z, ry }, { mat: 'glow', col: false }); k.halo(x, y, z, 3.2, ELEMENTS[el].color); }

// ───────────────── ⑥ 옥상 대연회장 ─────────────────
function banquetHall(b, k) {
  const A = ARENA, gap = (a) => Math.abs(spoke(a - Math.PI / 2)) < 0.2;
  k.set(P.tower({ r: A.r + 0.7, h: A.y, bottom: RAVINE, n: 36, bh: 1.6, seed: 13, windows: Array.from({ length: 12 }, (_, i) => [-1.4 + i * 0.255 - 0, 6 + (i % 2) * 2.5, 1.7]) }), { x: A.x, z: A.z }, { col: new THREE.CylinderGeometry(A.r + 0.7, A.r + 0.7, 40, 36).toNonIndexed().translate(0, A.y - 20, 0) });
  k.put(P.roundFloor([[0, 1.6, 16, C.goldLt, C.gold], [1.6, 4.2, 16, 0xf0e0c8, 0xe2cdc8], [4.2, 4.7, 32, C.gold, C.goldLt], [4.7, 8, 24, 0x5f5ab4, 0xf0e0c8], [8, 11.4, 32, 0xf0e0c8, 0x5f5ab4], [11.4, 12, 40, C.gold, C.goldLt], [12, 17.4, 40, 0xc3b8c8, 0xaaa3c0]], 6), { x: A.x, y: A.y + 0.05, z: A.z }, { col: false });
  k.put(P.ringMerlons(A.r + 0.2, 56, { skip: gap, h: 1, low: 0.5 }), { x: A.x, y: A.y, z: A.z }, { col: false }); k.rim(A.x, A.y - 0.5, A.z, A.r - 0.4, 14, gap, 48);
  // 북쪽 반원: 부서진 고딕 아치 사이로 보름달
  for (let i = 0; i < 7; i++) { const a = Math.PI + (i + 0.5) / 7 * Math.PI, x = A.x + Math.cos(a) * (A.r + 0.2), z = A.z + Math.sin(a) * (A.r + 0.2), ry = Math.atan2(-Math.cos(a), -Math.sin(a)); k.put(P.ruinArch(6.2, 9.5, { seed: i, broken: i === 1 ? 1 : i === 4 ? -1 : 0 }), { x, y: A.y, z, ry }, { col: false }); }
  for (let i = 0; i < 8; i++) { const a = Math.PI + i / 7 * Math.PI, x = A.x + Math.cos(a) * (A.r - 0.3), z = A.z + Math.sin(a) * (A.r - 0.3); k.put(P.banner(1.3, 3.8, i % 2 ? C.cloth : C.roofRose), { x, y: A.y + 5.6, z, ry: Math.atan2(-Math.cos(a), -Math.sin(a)) }, { mat: 'foliage', col: false }); }
  for (const [deg, seed] of [[32, 1], [148, 2], [205, 3], [335, 4]]) { const a = deg / 360 * TAU, x = A.x + Math.cos(a) * 14.4, z = A.z + Math.sin(a) * 14.4, ry = Math.PI / 2 - a; k.put(P.banquetTable(6.4, seed), { x, y: A.y, z, ry }, { col: P.boxCol(6.4, 1.25, 1.9) }); for (const u of [-1.9, 0, 1.9]) k.put(P.chair(seed % 2 ? C.cloth : C.roofRose), { x: x + Math.cos(ry) * u + Math.cos(a) * 1.5, z: z - Math.sin(ry) * u + Math.sin(a) * 1.5, y: A.y, ry: ry + Math.PI }, { col: false }); }
  k.put(P.throne(), { x: 0, y: A.y + 1.4, z: -197.6 }, { col: false }); k.put(P.drum(4, A.y + 1.4, { bottom: RAVINE, seed: 3, bh: 1.6 }), { x: 0, z: -197.6 }, { col: false });
  // 떠다니는 촛불들
  const c = P.candle(), R = LP.rng(17); for (let g = 0; g < 3; g++) { const std = [], glow = []; for (let i = 0; i < 9; i++) { const a = R() * TAU, r = R.range(9, 16), y = R.range(6.5, 10.5), at = { x: Math.cos(a) * r, y, z: Math.sin(a) * r }; std.push(LP.place(c.std.clone(), at)); glow.push(LP.place(c.glow.clone(), at)); if (i < 5) k.halo(A.x + at.x, A.y + y + 1, A.z + at.z, 2.4, 0xffb45a); } const G = new THREE.Group(); G.add(b.mesh(LP.merge(std), 'std', false), b.mesh(LP.merge(glow), 'glow', false)); G.position.set(A.x, A.y, A.z); b.object(G, (dt, t, gm, o) => { o.position.y = A.y + Math.sin(t * 0.9 + g * 2.1) * 0.3; }); }
  // 속성 코인·하트·체크포인트·포털·보스
  for (const el of ['fire', 'water', 'ice']) b.elementCoin(el, ARENA_COINS[el][0], A.y, ARENA_COINS[el][1]); b.heart(7.4, A.y, -187.4); b.heart(-8, A.y, -166.5); b.checkpoint({ x: 3, y: A.y, z: -164.6, yaw: 0 });
  const goal = b.goal({ x: 0, y: A.y, z: -190.4, locked: true });
  b.entity(new CloudKing(b.level, { x: A.x, y: A.y, z: A.z, r: A.r - 1, home: [0, -179], coins: ARENA_COINS, gate: { x: 0, y: A.y, z: -160.4, w: 7.4 }, onWin: (g) => { goal.unlock(); g.audio.sfx('clear'); g.toast('무지개 문이 열렸다!'); for (let i = 0; i < 5; i++) g.after(i * 0.35, () => g.particles.burst({ pos: new THREE.Vector3(Math.cos(i * 2.2) * 8, A.y + 7 + (i % 3), A.z + Math.sin(i * 2.2) * 8), colors: [0xff6b9d, 0xffe066, 0x7dff9f, 0x7fd0ff, 0xc9a8ff], count: 45, speed: 9, up: 0.5, size: 0.24, life: 1.6, glow: 1.8, gravity: -5 })); g.showSpot(goal.g.position.clone().add(new THREE.Vector3(0, 3, 0))); } })).isBoss = true;
}

// ───────────────── 원경과 살아 있는 배경 ─────────────────
function scenery(b, k) {
  // 성 뒤편의 큰 탑들: 달을 배경으로 한 실루엣
  const far = (o, x, z) => k.set(P.tower({ bottom: RAVINE - 8, n: 12, bh: 2.4, ...o }), { x, z }, { far: true });
  far({ r: 8, h: 34, seed: 21, belt: true, rt: 7, windows: [[0, 24, 2.4], [0.5, 15, 2], [-0.5, 15, 2], [0, 29, 1.6]], roof: { h: 24, rows: 9 } }, -6, -222);
  for (const [x, z, r, h, rh, rose, seed] of [[-27, -192, 4.8, 28, 13, 1, 22], [34, -186, 5.2, 24, 12, 0, 23], [-23, -214, 4, 33, 13, 0, 24], [-42, -122, 5, 15, 11, 1, 26], [44, -140, 5.6, 19, 13, 0, 27], [-46, -168, 4.4, 22, 12, 0, 28], [40, -104, 3.8, 11, 9, 1, 29]]) far({ r, h, seed, windows: [[0, h - 6, 1.4], [x > 0 ? -0.9 : 0.9, h - 11, 1.3], [x > 0 ? -0.4 : 0.4, h - 16, 1.3]], roof: { h: rh, color: rose ? C.roofRose : C.roof, light: rose ? C.roofRoseLt : C.roofLt } }, x, z);
  // 떠 있는 바위섬과 작은 성
  const isle = (s, seed) => LP.merge([LP.paint(LP.roughen(new THREE.ConeGeometry(6 * s, 13 * s, 9, 3), 0.9 * s, seed).rotateX(Math.PI).translate(0, -6.5 * s, 0), 0x57508f, { top: 0x8a80c4 }), LP.cyl(6.3 * s, 5.9 * s, 1.1 * s, 9, 0x4a9786), LP.pine({ h: 5 * s, seed, leaf: 0x2f6f74, leafTop: 0x5fa890 }).translate(-3 * s, s, 1 * s), LP.pine({ h: 4 * s, seed: seed + 1, leaf: 0x2f6f74, leafTop: 0x5fa890 }).translate(3.4 * s, s, -1 * s)]);
  [[-78, 16, -150, 1.6], [84, 24, -176, 2], [-96, 30, -214, 2.4], [66, 8, -98, 1.1], [-64, 4, -96, 1]].forEach(([x, y, z, s], i) => { const g = new THREE.Group(); g.add(b.mesh(isle(s, i + 1), 'std', false)); const t = P.tower({ r: 1.7 * s, h: 6 * s, bh: 1.6 * s, n: 9, windows: [[0, 2.4 * s, 0.9 * s]], roof: { h: 5 * s, rows: 5 } }); g.add(b.mesh(t.std, 'std', false), b.mesh(t.glow, 'softglow', false)); g.position.set(x, y, z); b.object(g, (dt, T, gm, o) => { o.position.y = y + Math.sin(T * 0.4 + i * 1.7) * 1.4; }); });
  // 먼 산
  for (let i = 0; i < 16; i++) { const a = -Math.PI * 0.98 + i / 15 * Math.PI * 0.96, r = 215 + (i % 3) * 22, h = 40 + ((i * 7) % 5) * 9; if (Math.sin(a) < -0.8 && Math.cos(a) > -0.1) continue; // 달이 뜨는 자리는 비운다
    k.put(LP.paint(LP.roughen(new THREE.ConeGeometry(34 + (i % 4) * 7, h, 7, 3), 3, i), 0x4a4a9a, { top: 0x8d90d8, jitter: 0.05 }), { x: Math.cos(a) * r, y: h / 2 - 34, z: -80 + Math.sin(a) * r }, { far: true }); }
  // 숲과 덤불
  const spots = b.randomPoints([-66, -80, 66, 60], 155, { seed: 12, minDist: 4.4, scale: [0.8, 1.6], ok: (x, z, y) => y > -0.5 && y < 14 && (Math.abs(x) > 44 || (Math.abs(x) > 25.5 && z > -16) || (z > 40 && Math.abs(x) > 8) || z > 54) && !(x > 24 && z < 34 && x < (54 - z) * 0.62) }); const kind = [[], [], []]; spots.forEach((p, i) => kind[i % 3].push(p));
  b.scatter(LP.pine({ h: 7.5, r: 2.2, seed: 2, leaf: 0x2a6672, leafTop: 0x5aa894 }), kind[0]); b.scatter(LP.pine({ h: 5.5, r: 1.9, seed: 5, layers: 3, leaf: 0x3a5f8e, leafTop: 0x86a4d8 }), kind[1]); b.scatter(P.farTree(), kind[2]);
  // 구름바다
  const R = LP.rng(44), pts = []; for (let i = 0; i < 37; i++) { const a = R() * TAU, r = R.range(20, 150); let x = Math.cos(a) * r * 1.05, z = -135 + Math.sin(a) * r * 0.85; if (z > -98 && Math.abs(x) < 74) z = -100 - R() * 60; pts.push([x, R.range(-16, -10), z, R.range(3.8, 7.6), R() * 6.28]); }
  const sea = new THREE.InstancedMesh(LP.cloud({ s: 1, seed: 3, n: 3, color: 0x9d9ae8, bottom: 0x5a55b4 }), b.mesh(LP.ico(1, 0, 0), 'softglow').material, pts.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0); pts.forEach(([x, y, z, s, r], i) => sea.setMatrixAt(i, m4.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(up, r), new THREE.Vector3(s, s * 0.75, s)))); sea.frustumCulled = false; b.object(sea, (dt, t, g, o) => { const c = g.camera.cam.position; o.visible = c.z < 6 || c.y > 20; o.position.x = Math.sin(t * 0.05) * 9; o.position.y = Math.sin(t * 0.3) * 0.5; });
  // 보름달 (카메라를 따라가 늘 같은 크기로 보인다)
  const moon = new THREE.Group(); moon.userData.keep = true; const face = new THREE.Mesh(P.fullMoon(), new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.12, 1.1, 1.06) })); face.scale.setScalar(48); face.rotation.set(0.05, -0.22, 0.12); const h1 = glowSprite(0xffe2b0, 210, 0.32), h2 = glowSprite(0xb79cff, 380, 0.22); moon.add(h2, h1, face); moon.traverse((o) => { o.frustumCulled = false; }); b.object(moon, (dt, t, g, o) => { const c = g.camera.cam.position; o.position.set(c.x * 0.85 + 92, 15, c.z * 0.85 - 320); });
  // 백조 배, 박쥐 떼
  for (const [i, sx] of [[0, 1], [1, 1]]) { const sw = b.mesh(P.swanBoat()); sw.position.z = -30; b.object(sw, (dt, t, g, o) => { const a = t * 0.22 + i * Math.PI, x = 21 * sx + Math.cos(a) * 9, z = -30 + Math.sin(a) * 3; o.position.set(x, -0.95 + Math.sin(t * 1.4 + i) * 0.06, z); o.rotation.y = Math.atan2(-Math.sin(a) * 9, Math.cos(a) * 3); }); }
  const bp = P.bat(); for (let i = 0; i < 5; i++) { const g = new THREE.Group(), w = [-1, 1].map((s) => { const m = b.mesh(bp.wing(s), 'std', false); m.position.x = s * 0.12; g.add(m); return m; }); g.add(b.mesh(bp.body.clone(), 'std', false)); const cz = i < 3 ? -60 : -150; g.position.z = cz; b.object(g, (dt, t, gm, o) => { const a = t * (0.35 + i * 0.03) + i * 2, r = 13 + i * 1.6; o.position.set(Math.cos(a) * r, (i < 3 ? 15.5 : 27) + Math.sin(t * 1.3 + i) * 1.2, cz + Math.sin(a) * r); o.rotation.y = -a; w[0].rotation.z = Math.sin(t * 14 + i) * 0.7; w[1].rotation.z = -w[0].rotation.z; }); }
}

/** 하늘이 멋진 구간에서는 카메라를 살짝 낮춰 보름달이 보이게 한다(직접 돌리는 중엔 건드리지 않음) */
function framing(b) {
  b.animate((dt, t, g) => { const c = g.camera, p = g.player.pos; if (c.manual > 0 || c.cine) return; const want = p.z > 27 ? 0.24 : p.z < -158 ? 0.31 : p.y > 8 && p.z < -84 ? 0.34 : null; if (want != null) c.pitch += (want - c.pitch) * Math.min(1, dt * 1.4); });
}

// ───────────────── 자동 주행 봇 ─────────────────
const find = (g, key) => g.level.entities.find((e) => e[key]), G = () => globalThis.__game;
const boss = () => find(G(), 'isBoss');
/** 대왕을 향해 달리며 속성탄 발사. 대왕이 움직이므로 1초마다 다시 겨눈다 */
const chase = (n) => Array.from({ length: n }, () => { let t0 = 0; return { get to() { const k = boss(); t0 = k.clock; return [k.pos.x, k.pos.z]; }, r: 60, attack: true, t: 6, air: true, until: (g) => { const k = find(g, 'isBoss'); return k.dizzy || k.clock > t0 + 0.9; } }; });
/** 어지러운 대왕에게 박치기 */
const headbutt = () => { let hp = 0; return { get to() { const k = boss(); hp = k.hp; return [k.pos.x, k.pos.z]; }, r: 60, t: 9, air: true, until: (g) => find(g, 'isBoss').hp < hp }; };
const phase = (el) => [{ to: ARENA_COINS[el], element: el, r: 1.1 }, ...chase(9), headbutt()];
const pastBoss = (x) => ({ to: [x, -170], r: 2 }); // 코인 사이를 옮겨 다닐 때 대왕을 돌아간다

export default {
  id: 'castle', name: '달빛 성곽', subtitle: '보름달 아래, 장미와 먹구름의 성', spawn: { x: 0, z: 40, yaw: 0 }, killY: -14,
  theme: {
    sky: { top: 0x10124c, mid: 0x33349a, bottom: 0x6c62c4, stars: 1, sunSize: 0 },
    sun: { dir: [0.58, 0.66, 0.34], color: 0xe9ecff, intensity: 2.7, shadow: 0.78 }, hemi: { sky: 0xa3b0ff, ground: 0x7a5a86, intensity: 1.35 },
    fog: { color: 0x6c62c4, glow: 0xc995dc, near: 60, far: 330, height: [-6, 13, 1] }, rim: { color: 0xcfd6ff, strength: 0.5 }, wind: 0.6,
    clouds: { count: 8, color: 0x8a84dc, bottom: 0x4c48a8, yMin: 14, yMax: 70, rMin: 160, rMax: 230, size: 1.3 }, ambient: { count: 130, colors: [0xffe08a, 0xffb0d4, 0xc4b0ff], size: 0.13, vel: [0.15, 0.12, 0.1], sway: 1.2, twinkle: 1, glow: 1.8 },
    grade: { exposure: 1.08, saturation: 1.05, contrast: 1.08, vignette: 0.36, bloom: 0.42, bloomThreshold: 0.95 },
  },
  build(b) {
    const k = new Kit(b);
    b.terrain({ x: 0, z: -14, w: 168, d: 180, seg: 2, height, color: groundColor, seed: 6, cast: false });
    garden(b, k); gate(b, k); courtyard(b, k); ramparts(b, k); magicGarden(b, k); banquetHall(b, k); scenery(b, k); framing(b); k.zones(); k.flush();
  },
  /** 입장 연출: 보름달 아래 성을 한 번 훑어본다 */
  onStart(game) { game.ui?.setBoss?.(null); game.camera.cinematic({ pos: new THREE.Vector3(-13, 15, 42), look: new THREE.Vector3(6, 13, -60), time: 3.6, onEnd() { game.camera.yaw = 0; game.camera.pitch = 0.2; } }); },
  route: [
    // ① 정원: 불 코인 → 화로 둘
    { to: [0, 17] }, { to: [0, 9.6], element: 'fire' }, { to: [-7, 6] }, { to: [-10.5, -2] }, { to: [-10.5, -10.5] }, { to: [-14, -10.5], attack: true, until: (g) => find(g, 'isBridge').n >= 1 }, { to: [14, -10.5], attack: true, until: (g) => find(g, 'isBridge').n >= 2 },
    // ② 도개교
    { to: [0, -10.5] }, { to: [0, -19], until: (g) => find(g, 'isBridge').t >= 1 }, { to: [0, -44] },
    // ③ 분수를 얼리고 달 회전목마로
    { to: [0, -51.5], element: 'ice' }, { to: [0, -57.4], attack: true, until: (g) => !find(g, 'isFountain').active }, { to: [0, 3.2, -62], jump: true, double: true, until: (g) => Math.abs(find(g, 'isCarousel').angleTo(Math.PI) - 0.42) < 0.04 }, { to: [-6, PAD_Y, -62], jump: true, double: true, r: 1.5 }, { to: [-11.5, 7.6, -62], jump: true, double: true }, { to: [-18, -62] }, { to: [-23.8, -62] },
    // ④ 순찰로 → 탑 건너기
    { to: [-23.8, -82] }, { to: [-23, TOWER_A.y, -90] }, { to: [-19.6, -92.7] }, { to: [-16.5, -95.2], jump: true, double: true, r: 1.4 }, { to: [-11, TOWER_B.y, -99.5], jump: true, double: true }, { to: [-8.8, -101.5] }, { to: [-5.7, -104.3], jump: true, r: 1.2 }, { to: [0, TOWER_C.y, -109.5], jump: true, double: true },
    // ⑤ 불 → 얼음벽 → 물 → 불길 → 새싹 → 불 → 덩굴
    { to: [0, -121.5], element: 'fire' }, { to: [-8, -127], attack: true, until: (g) => !find(g, 'isHubIce').active }, { to: [-SIDE, -127], element: 'water' }, { to: [-6, -128] }, { to: [0, -134.5], attack: true, until: (g) => !find(g, 'isHubFire').active }, { to: [0, -140.8], until: (g) => find(g, 'isLift').grow >= 1, attack: true }, { to: [0, 13.2, -145.7], jump: true, double: true }, { to: [0, LEDGE_Y, -150.6], jump: true, double: true, element: 'fire' }, { to: [0, -151.5], attack: true, until: (g) => !find(g, 'isLastVines').active }, { to: [0, -160] },
    // ⑥ 보스: 불 → 물 → 얼음 (갑옷을 벗기고 박치기)
    { to: [0, -166], until: (g) => find(g, 'isBoss').fighting }, pastBoss(-9), ...phase('fire'), pastBoss(9), ...phase('water'), pastBoss(-9), ...phase('ice'), { to: [5, -182], until: (g) => !g.level.goal.locked, t: 16 }, { to: [0, -190.4] },
  ],
};
