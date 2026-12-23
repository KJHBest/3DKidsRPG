// 별나라 구역별 배치. 시작 → 무지개 다리 → 과자 섬 → 별 광장(허브) → 세 별등 섬 → 선착장 → 고래 → 북두칠성 → 왕관
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { FOG_PARS, U, glowSprite } from '../../gfx/materials.js';
import { starGeo, elementIcon } from '../../world/entities.js';
import { isle, cloudStep, put, ribbon, walkway, smallObject, rainbowArc, tint, RAINBOW } from './kit.js';
import * as P from './props.js';
import { Whale, StarLamp, GrowingRainbow, Ferry, Floaty, Flames } from './entities.js';

const TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z), DECO = { collide: false };
/** 주요 지점. route와 함께 쓰므로 한곳에 모아 둔다 */
export const AT = {
  start: [0, 0, 42], secret: [-15, 1.6, 65], candy: [-12, 3, -26], tree: [-23, -30], step1: [-8, 4, -50], step2: [-3, 9.5, -62],
  hub: [0, 12, -92], ice: [-47, 14, -94], cake: [50, 13, -94], pond: [23, 15, -52], pondStep: [12.7, 12, -70.2], dock: [0, 12, -119], gateZ: -111.6,
  landing: [-4, 36, -203], crown: [0, 46, -250],
  stars: [[-7.5, 37.2, -210.5], [-4.5, 38.5, -215.2], [0.8, 39.8, -217.6], [5.6, 41.1, -221], [8.6, 42.4, -225.8], [5.6, 43.7, -230.4], [1, 45, -233.2]],
};
/** 실행 중 상태를 route가 들여다보기 위한 참조 */
export const refs = {};

// ───────────────── 공용 배치 ─────────────────
/** 줄기 충돌체. 끝을 뾰족하게 해 나무 꼭대기를 발판 삼아 관문을 넘지 못하게 한다 */
const trunk = (r, h) => LP.merge([LP.cyl(r, r, h, 7, 0), LP.cone(r, r * 2.6, 7, 0).translate(0, h, 0)]);
/** 길 한가운데 별 무늬를 일정 간격으로 박는다 */
function starPath(b, pts, color = 0xffd27a, gap = 2.6) {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0, z))), n = Math.round(c.getLength() / gap), out = [];
  for (let i = 1; i < n; i++) { const p = c.getPointAt(i / n); out.push({ x: p.x, y: (b.heightAt(p.x, p.z) ?? 0) + 0.05, z: p.z, ry: i * 0.7 }); }
  b.scatter(starGeo(0.62, 0.06, color).rotateX(-Math.PI / 2), out);
}
/** 섬 위에 꽃·풀 흩뿌리기. avoid: (x,z)=>bool */
function meadow(b, [x, , z], r, { avoid = () => false, grass = 0xb48af0, tip = 0xf3c4f4, flowers = [0xffe08a, 0xff9fc6, 0x9fdcff], seed = 1, count = 420, density = 26 }) {
  const area = [x - r, z - r, x + r, z + r], ok = (px, pz) => Math.hypot(px - x, pz - z) < r * 0.92 && !avoid(px, pz);
  if (count) b.grass({ area, count, color: grass, tip, ok, h: 0.42, seed });
  b.scatter(P.starFlower(0xffffff), b.randomPoints(area, density, { ok, seed: seed * 7, minDist: 1.1 }).map((p, i) => ({ ...p, color: flowers[i % flowers.length] })), { tint: true });
}
const nearPath = (pts, w) => (x, z) => LP.distToPath(x, z, pts).d < w;

// ───────────────── ① 구름 섬 ─────────────────
export function startIsle(b) {
  const [x, y, z] = AT.start, path = [[0, 50], [0.5, 42], [0, 31]];
  isle(b, { x, y, z, rx: 15, rz: 13.5, seed: 2, h: 11, puffs: 1.25, height: (dx, dz, k) => LP.smooth(0.35, 0.8, k) * LP.fbm2(dx * 0.16, dz * 0.16, 3, 2) * 1.1 * LP.smooth(2, 6, Math.abs(dx)), top: (dx, dz, k, ny, r) => (r < 0.5 ? 0xfbe2ea : 0xf6d3ea), lip: 0xfff0ec, side: 0xd2aeee, bottom: 0x8d74d6 });
  walkway(b, [[0, 51.5], ...path.slice(1), [0, 32.4]], 3.2); starPath(b, path); meadow(b, AT.start, 14, { avoid: nearPath(path, 1.6), seed: 3, count: 620, density: 66 });
  // 전경 프레이밍: 큰 별나무와 솜사탕 나무
  for (const [tx, tz, h, s, leaf] of [[-9.5, 38, 8, 1, 0xa877f2], [10.5, 36, 6.4, 2, 0xff94c8], [11.5, 46, 5, 3, 0xa877f2], [-11.5, 47, 4.6, 4, 0xff94c8]]) put(b, P.starTree({ h, seed: s, leaf }), { x: tx, z: tz }, { collider: trunk(0.35, h * 0.6) });
  for (const [tx, tz, r] of [[-6.5, 33, 0.5], [6.8, 33.2, 0.5], [-4.2, 51.5, 0.45]]) put(b, P.starPost(), { x: tx, z: tz, ry: r }, { collider: trunk(0.3, 2.6) });
  // 구름 양 떼
  [[6, 41, 0.4], [8.3, 43.5, 1.6], [-6.5, 43.5, 2.4]].forEach(([sx, sz, a], i) => { const gy = b.heightAt(sx, sz); smallObject(b, b.mesh(P.cloudSheep()), (dt, t, g, o) => { const h = Math.max(0, Math.sin(t * 2.2 + i * 2)); o.position.set(sx + Math.sin(t * 0.25 + i) * 0.8, gy + h * h * 0.5, sz + Math.cos(t * 0.25 + i) * 0.8); o.rotation.y = a + Math.sin(t * 0.25 + i) * 0.9; }); });
  b.coinLine([0, 43], [0, 34], 6);
  b.npc({ x: -3.6, z: 44, ry: 0.7, name: '몽실이', color: 'milk', outfit: { wings: 'angel' }, lines: ['별나라에 온 걸 환영해! 무지개가 잠들어 버렸어.', '별등 세 개를 깨우면 무지개가 돌아올 거야!', '쉿, 뒤쪽 구름에도 뭔가 반짝이던데?'] });
  secretIslet(b);
}
/** 비밀: 시작 지점 뒤쪽 구름 (별조각 ②) */
function secretIslet(b) {
  const [x, y, z] = AT.secret; cloudStep(b, -10.2, 0.7, 57.6, 2.3, 5);
  isle(b, { x, y, z, r: 5, seed: 8, top: (dx, dz, k) => (k < 0.35 ? 0xfff2cf : 0xffc7de), lip: 0xffeaf2, side: 0xd2aeee, bottom: 0x8d74d6, puffs: 1.3 });
  put(b, P.cottonTree({ h: 5.5, r: 1.8, color: 0x52b6ff, top: 0xe0f4ff, seed: 4 }), { x: x - 2.8, z: z + 1.6 }, { collider: trunk(0.3, 4) }); put(b, P.gummyBear(0xffb25c), { x: x + 2.8, z: z + 1.8, ry: 2.6 }, { collider: trunk(0.7, 2) });
  b.star(x, null, z + 0.5); b.chest({ x: x - 0.4, z: z + 3.2, ry: Math.PI, coins: 12 }); b.coinArc([-6.5, 1.1, 53.2], [-10.2, 1.7, 57.6], 4, 1); b.coinArc([-11, 1.9, 59], [-14, 2.6, 62.5], 3, 1);
}

// ───────────────── ② 무지개 다리 ─────────────────
const BR = { a: V(0, 0.02, 32), c: V(12, 0, 9), b: V(-9, 3.02, -11.6), rise: 5 };
export function bridgePoint(t) { const u = 1 - t, { a, b, c } = BR; return V(u * u * a.x + 2 * u * t * c.x + t * t * b.x, a.y + (b.y - a.y) * t + Math.sin(Math.PI * t) ** 1.25 * BR.rise, u * u * a.z + 2 * u * t * c.z + t * t * b.z); }
export function rainbowBridge(b) {
  const side = (t) => { const d = V(0, 0, 0).subVectors(bridgePoint(Math.min(1, t + 0.01)), bridgePoint(Math.max(0, t - 0.01))).setY(0).normalize(); return V(-d.z, 0, d.x); };
  const W = 5.4; b.add(ribbon({ at: bridgePoint, side, width: W, thick: 0.55, segs: 40, colors: RAINBOW }));
  const pearls = [], curb = (s) => ribbon({ at: (t) => bridgePoint(t).addScaledVector(side(t), s * (W / 2 - 0.06)).add(V(0, 0.34, 0)), side, width: 0.42, thick: 0.5, segs: 40, colors: [0xfff4ea] });
  for (const s of [-1, 1]) { b.add(curb(s)); for (let i = 1; i < 16; i++) { const p = bridgePoint(i / 16).addScaledVector(side(i / 16), s * (W / 2 - 0.06)); pearls.push({ x: p.x, y: p.y + 0.55, z: p.z, s: i % 4 ? 0.7 : 1.15, ry: i }); } }
  b.scatter(LP.ico(0.36, 1, 0xffe9b8), pearls);
  for (let i = 1; i < 15; i++) { const p = bridgePoint(i / 15); b.coin(p.x + Math.sin(i * 0.9) * 1.1, p.y + 0.95, p.z); }
  // 다리 발치 구름
  for (const [t, dy, s] of [[0.04, -2.2, 1.5], [0.97, -2.4, 1.5]]) { const p = bridgePoint(t); b.prop(LP.cloud({ s, color: 0xfff2ee, bottom: 0xcfa6f6, seed: 3 + t * 9 }), { x: p.x, y: p.y + dy, z: p.z }, { ...DECO, cast: false }); }
}

// ───────────────── ③ 과자 섬 ─────────────────
export function candyIsle(b) {
  const [x, y, z] = AT.candy, path = [[-9, -11], [-8.5, -19], [-11, -27], [-10, -35], [-8.5, -43]], [tx, tz] = AT.tree, toTree = [[-11, -27], [-18, -29]];
  const onPath = (px, pz, w) => LP.distToPath(px, pz, path).d < w || LP.distToPath(px, pz, toTree).d < w * 0.8;
  isle(b, { x, y, z, rx: 19.5, rz: 17.5, seed: 5, h: 13, height: (dx, dz, k) => LP.smooth(0.55, 0.95, k) * LP.noise2(dx * 0.22, dz * 0.22, 6) * 0.35 * LP.smooth(2.5, 5, Math.abs(dx - 3)), top: (dx, dz, k, ny, r) => (r < 0.5 ? 0xffa3c6 : 0xffb6d2), lip: 0xfff0f5, side: 0xdc9f63, bottom: 0x9a5b45, puffs: 0.75 });
  const cookie = [0xc98a4e, 0xf0bd7e, 0xf7cc92, 0xf0bd7e, 0xc98a4e]; walkway(b, [[-9, -11.4], ...path.slice(1, 4), [-8.4, -42.6]], 3.6, cookie); walkway(b, [[-12, -27.2], [-16, -28.6], [-19.6, -29.6]], 2.4, cookie, { lift: 0.04 });
  frostingDrips(b, AT.candy, 19.5, 17.5, 5);
  const free = (px, pz) => Math.hypot((px - x) / 19.5, (pz - z) / 17.5) < 0.93 && !onPath(px, pz, 2) && Math.hypot(px - tx, pz - tz) > 3;
  const sprinkle = [0xffffff, 0xffe27a, 0x8fdcff, 0xa98cff, 0x9ceab0]; b.scatter(LP.box(0.13, 0.09, 0.5, 0xffffff), b.randomPoints([x - 19, z - 17, x + 19, z + 17], 220, { ok: free, seed: 60 }).map((p, i) => ({ ...p, color: sprinkle[i % 5] })), { tint: true }); // 스프링클 잔디
  for (const [cx, cz, s, k] of [[-13.5, -14.5, 1, 0], [-4.5, -36, 1.1, 1], [-14, -39.5, 0.9, 2]]) b.prop(LP.cyl(1.0, 1.08, 0.24, 12, 0xd9995a, { jitter: 0.1 }), { x: cx, z: cz, s, ry: k }, DECO);
  giantCottonTree(b, tx, y, tz);
  put(b, P.gingerHouse(), { x: 1.6, z: -29.5, ry: -1.0 }, { collider: LP.merge([LP.box(5.4, 3.4, 4.6, 0), LP.extrude([[-3, 3], [0, 5.8], [3, 3]], 5.2, 0)]) });
  for (const [lx, lz, h, r, c, ry] of [[-15.5, -15.5, 4.6, 1.35, 0xff86b0, 0.3], [-18.2, -17.5, 3.2, 1, 0xa98cff, 0.6], [-13, -17.8, 2.6, 0.8, 0xffc45c, 0.1], [-2.6, -16.5, 5.2, 1.5, 0x6fc8f5, -0.4], [0.4, -18.6, 3.5, 1.05, 0xff86b0, -0.6], [-16.5, -40.3, 4.2, 1.25, 0x7fd8a4, 0.5], [-1.5, -38.6, 4.4, 1.3, 0xffc45c, -0.5]]) put(b, P.lollipop({ h, r, c1: c }), { x: lx, z: lz, ry }, { collider: trunk(0.2, h + r) });
  for (const [cx, cz, h, r, c, s] of [[4.4, -21, 5, 1.7, 0xff9fcb, 2], [-26.5, -20.5, 5.6, 1.9, 0x52b6ff, 3], [-28.3, -37, 4.4, 1.5, 0xb98bff, 5], [3.4, -36.5, 5.2, 1.7, 0x52b6ff, 6]]) put(b, P.cottonTree({ h, r, color: c, top: 0xfff2f6, seed: s }), { x: cx, z: cz }, { collider: trunk(0.35, h * 0.7) });
  [[-5.4, -31.8, 0xff7f93, -1], [-5.2, -25.4, 0x8fdc9a, -1.4], [-16, -23.5, 0xffc45c, 0.9], [-3.6, -33.6, 0x9fa0ff, -0.7]].forEach(([gx, gz, c, ry], i) => put(b, P.gummyBear(c), { x: gx, z: gz, ry, s: i === 3 ? 0.7 : 1 }, { collider: trunk(0.7, 1.9) }));
  put(b, P.donut({ R: 2.3, t: 0.95, icing: 0xb79dff }).rotateX(Math.PI / 2 - 0.12), { x: -20.5, z: -40.2, dy: 1.6, ry: 0.5 }); put(b, P.donut({ R: 1.3, t: 0.6, icing: 0xff8fbc }), { x: -1.2, z: -13.2, dy: 0.45, rx: 0.12 });
  b.coinLine([-8.8, -13], [-10.8, -25.5], 6); b.coinLine([-10.6, -30.5], [-9, -41], 5); b.coinLine([2, -36], [5.2, -35], 3);
  b.checkpoint({ x: -5.8, z: -14.2, yaw: 0 }); b.heart(-14.6, null, -36); b.chest({ x: 5, z: -33.4, ry: 2.2, coins: 10 });
  b.npc({ x: -6.6, z: -22, ry: -1.4, name: '쿠키 할머니', color: 'peach', outfit: { hat: 'chef', face: 'glasses' }, lines: ['어서 오렴! 우리 섬은 밟아도 달콤하단다.', '저 큰 솜사탕 나무 꼭대기의 별이 보이니?', '웨하스를 빙글빙글 밟고 올라가 보렴!'] });
  b.enemy({ x: -11, z: -33.5, range: 2.6, axis: 'x', color: 0x7a63cf }); b.enemy({ x: -17.5, z: -21, range: 2.2, axis: 'x', color: 0x4fb09a });
}
/** 섬 테두리로 흘러내리는 크림 */
function frostingDrips(b, [x, y, z], rx, rz, seed, color = 0xfff0f5) {
  const R = LP.rng(seed), p = [], n = Math.round((rx + rz) * 1.5);
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU, e = 1.0 + 0.05 * (Math.sin(a * 3 + seed) * 0.6 + Math.sin(a * 5 + seed * 2.3) * 0.4), h = R.range(0.7, 2.6), px = Math.cos(a) * rx * e, pz = Math.sin(a) * rz * e; p.push(LP.cyl(0.42, 0.36, h, 6, color, { seed: i }).translate(px, -0.55 - h, pz), LP.ico(0.44, 1, color).translate(px, -0.55 - h, pz)); }
  b.add(LP.place(LP.merge(p), { x, y, z }), { ...DECO, cast: false });
}
/** 과자 섬 랜드마크 + 별조각 ①: 웨하스 나선 계단 */
function giantCottonTree(b, x, y, z) {
  put(b, P.cottonTree({ h: 27, r: 7.4, color: 0xff94c6, top: 0xffeaf3, seed: 3 }), { x, y: y - 0.1, z }, { collider: trunk(1, 19) });
  const step = (i) => { const a = i * 0.96 + 0.05; return [x + Math.cos(a) * 4.1, y + 1.45 * (i + 1), z + Math.sin(a) * 4.1, a]; };
  for (let i = 0; i < 6; i++) { const [sx, sy, sz, a] = step(i); put(b, P.wafer(2.7, 2.7), { x: sx, y: sy, z: sz, ry: -a }, { collider: new THREE.BoxGeometry(2.7, 1.1, 2.7).translate(0, -0.55, 0) }); if (i < 5) b.coin(sx, sy + 0.95, sz); }
  const [sx, sy, sz] = step(5); b.star(sx, sy + 1.45, sz); refs.spiral = [0, 1, 2, 3, 4, 5].map(step);
}

// ───────────────── ④ 구름 바운스와 상승기류 ─────────────────
export function skyHop(b) {
  const [x1, y1, z1] = AT.step1, [x2, y2, z2] = AT.step2;
  cloudStep(b, x1, y1, z1, 4.2, 11); cloudStep(b, x2, y2, z2, 4.8, 12);
  b.bounce({ x: -7.4, z: -52, power: 19.5, r: 1.4, geo: P.pudding(1.4) });
  const ring = b.mesh(P.donut({ R: 2.9, t: 0.8, icing: 0xff8fbc })); ring.position.set(-6.8, 8.6, -53.2); smallObject(b, ring, (dt, t, g, o) => { o.rotation.y = t * 0.4; o.rotation.x = 0.22 + Math.sin(t * 0.8) * 0.06; });
  b.updraft({ x: -1.6, z: -64.6, r: 2, h: 8.4, speed: 9.5, color: 0xfff0b8 });
  b.coinLine([-8.3, 4.9, -46.5], [-7.8, 4.9, -49.3], 2); b.coinArc([-7.2, 8, -53], [-4.4, 11, -58.6], 5, 1.6);
  for (let i = 0; i < 4; i++) b.coin(-1.6, 11.5 + i * 1.7, -64.6); b.coinArc([-1.2, 17.6, -67], [0, 13.2, -74.5], 4, 0.6);
  put(b, P.starPost(0xff9fc6), { x: -5.4, z: -64.4 }, { collider: trunk(0.3, 2.6) }); put(b, P.starPost(0xff9fc6), { x: 1, z: -62.5 }, { collider: trunk(0.3, 2.6) });
}

// ───────────────── ⑤ 별 광장(허브) ─────────────────
export function hub(b) {
  const [x, y, z] = AT.hub, spokes = [[[0, -72], [0, -112]], [[-20, -93.5], [0, -92]], [[20, -93.5], [0, -92]], [[9.8, -75], [0, -92]]], ring = (px, pz) => Math.abs(Math.hypot(px - x, pz - z) - 7.6);
  const onPath = (px, pz, w) => spokes.some((s) => LP.distToPath(px, pz, s).d < w) || ring(px, pz) < w;
  isle(b, { x, y, z, r: 19.5, seed: 9, h: 16, n: 48, rings: 12, top: (dx, dz, k, ny, r) => { if (Math.hypot(dx, dz) < 5) return r < 0.5 ? 0x7a68d8 : 0x6e5ccc; return r < 0.5 ? 0xa487ea : 0xb396f2; }, lip: 0xffe9d8, side: 0x9a84e0, bottom: 0x5a48ac, puffs: 1.1 });
  meadow(b, AT.hub, 19, { avoid: (px, pz) => onPath(px, pz, 2) || Math.hypot(px, pz - z) < 6, grass: 0x8f78e0, tip: 0xe6c9ff, seed: 6, count: 1000, density: 70 });
  const circle = Array.from({ length: 16 }, (_, i) => [x + Math.cos(i / 16 * TAU) * 7.6, z + Math.sin(i / 16 * TAU) * 7.6]); walkway(b, circle, 3.6, undefined, { closed: true, lift: 0.09 });
  for (const s of [[[0, -73.4], [0, -84]], [[0, -100], [0, -110.8]], [[-18.8, -93.6], [-7.8, -92.4]], [[18.8, -93.6], [7.8, -92.4]], [[9.4, -75.6], [3.6, -85.6]]]) walkway(b, s, 3.2);
  orrery(b, x, y, z);
  for (let i = 0; i < 10; i++) { const a = (i + 0.5) / 10 * TAU, px = Math.cos(a) * 16.6, pz = z + Math.sin(a) * 16.6; if (!onPath(px, pz, 2.6)) put(b, P.starTree({ h: 4.4 + (i * 7 % 4) * 0.9, seed: i + 2, leaf: i % 2 ? 0xff94c8 : 0x6f92ff }), { x: px, z: pz }, { collider: trunk(0.35, 3) }); }
  for (const [px, pz] of [[-3, -76.5], [3, -76.5], [-4.8, -105.5], [4.8, -105.5]]) put(b, P.starPost(), { x: px, z: pz }, { collider: trunk(0.3, 2.6) });
  put(b, P.telescope(), { x: -9.5, z: -81, ry: 0.5, s: 1.25 }, { collider: trunk(0.7, 2.4) });
  // 어느 섬에 어떤 속성이 필요한지 알려주는 그림 이정표
  for (const [px, pz, el, ry, c] of [[-15.2, -90.4, 'fire', Math.PI / 2, 0xff7a3f], [15.2, -90.4, 'water', -Math.PI / 2, 0x3f9dff], [6.2, -77.2, 'ice', Math.PI - 0.5, 0x8fe4ff]]) iconPost(b, px, pz, el, ry, c);
  b.checkpoint({ x: 3.6, z: -78.6, yaw: 0 }); b.heart(-11.8, null, -101.5); b.enemy({ x: -8.5, z: -101, range: 2.4, axis: 'x', color: 0xe0608f }); b.coinRing(x, null, z, 8, 10);
  b.npc({ x: -3.4, z: -80.5, ry: 0.5, name: '별지기', color: 'night', outfit: { hat: 'wizard' }, lines: ['별등 세 개가 쿨쿨 자고 있어. 순서는 네 마음!', '빙수 섬은 불, 케이크 섬은 물, 연못 섬은 얼음!', '다 깨우면 별문이 열리고 별고래가 와!'] });
}
/** 허브 중앙의 별 오르골: 황금 고리가 돌며 작은 행성이 공전한다 */
function orrery(b, x, y, z) {
  put(b, LP.merge([LP.place(starGeo(5, 0.16, 0xffdf8a, { jitter: 0.03 }), { y: 0.05, rx: -Math.PI / 2 }), LP.cyl(2.2, 2.6, 0.5, 12, 0xfff0e2), LP.cyl(1.5, 1.8, 0.7, 12, 0x8f78e0).translate(0, 0.5, 0), LP.cyl(0.4, 0.9, 1.4, 8, 0xffd56b).translate(0, 1.2, 0)]), { x, y, z }, { collider: LP.merge([LP.cyl(2.3, 2.6, 0.5, 12, 0), LP.cyl(1.6, 1.8, 3, 10, 0)]) });
  const g = new THREE.Group(); g.position.set(x, y + 5, z); const heart = b.mesh(starGeo(0.95, 0.5, 0xffdf5a), 'softglow', false), halo = glowSprite(0xffe08a, 5, 0.35);
  const rings = [2.1, 2.75, 3.4].map((r, i) => { const m = b.mesh(LP.merge([LP.paint(new THREE.TorusGeometry(r, 0.1, 5, 36), [0xffd56b, 0xffe9a8, 0xffc45c][i]), LP.ico(0.34 + i * 0.08, 1, [0xff8fb4, 0x7fdcc8, 0xa48bff][i]).translate(r, 0, 0)])); g.add(m); return m; });
  g.add(heart, halo); b.object(g, (dt, t) => { heart.rotation.y = t; rings.forEach((m, i) => { m.rotation.set(0.5 + i * 0.7 + Math.sin(t * 0.3 + i) * 0.2, t * (0.5 - i * 0.12), t * (0.6 + i * 0.2) * (i % 2 ? -1 : 1), 'YXZ'); }); });
}
function iconPost(b, x, z, el, ry, color) {
  put(b, LP.merge([LP.cyl(0.35, 0.45, 0.25, 8, 0xfff0e2), LP.cyl(0.09, 0.12, 1.9, 6, 0x8f78e0), LP.cyl(0.85, 0.85, 0.2, 10, 0xfff4e4).translate(0, -0.1, 0).rotateX(Math.PI / 2).translate(0, 2.5, 0), LP.torus(0.85, 0.1, 5, 14, color).translate(0, 2.5, 0), LP.place(elementIcon(el, 0.85, color), { y: 2.5, z: 0.12 }), LP.place(elementIcon(el, 0.85, color), { y: 2.5, z: -0.12, ry: Math.PI })]), { x, z, ry }, { collider: trunk(0.35, 3) });
}
/** 별등에서 별문으로 이어질 무지개를 준비하고, 점등 콜백을 돌려준다 */
function lampRainbow(b, x, y, z, h) { const e = b.entity(new GrowingRainbow(b.level, rainbowArc(V(x, y + 3.4, z), V(0, AT.hub[1] + 12.4, AT.gateZ), h, 1.5, 36))); return () => e.start(); }
const DOOR = 'skygate';

// ── 빙수 섬 (불) ──
export function iceIsle(b) {
  const [x, y, z] = AT.ice, wallX = -42;
  refs.boat = b.entity(new Ferry(b.level, { path: [[-22.4, 12.25, z], [-29.4, 14.05, z]], geo: P.paperBoat(), deco: P.paperSail().translate(0, 0, -1.35) }));
  isle(b, { x, y, z, rx: 15.5, rz: 13.5, seed: 14, h: 13, height: (dx, dz, k) => LP.smooth(0.6, 0.95, k) * LP.smooth(3, 6, Math.abs(dz)) * 0.6, top: (dx, dz, k, ny, r) => (r < 0.45 ? 0xb4dcfa : 0xd0ecfd), lip: 0xe8f2ff, side: 0x8fc4f0, bottom: 0x5f6fd0, puffTop: 0xeaf4ff, puffBottom: 0x93a6f0 });
  iciclesUnder(b, AT.ice, 14, 12); walkway(b, [[-32.4, z], [-53, z]], 3.4, [0x8fc4f0, 0xe4f0ff, 0xd4e8fc, 0xe4f0ff, 0x8fc4f0]);
  const gate = b.iceWall({ x: wallX, z, w: 8, h: 5, d: 1.8, ry: Math.PI / 2, blockW: 60, blockH: 22 });
  for (const s of [-1, 1]) { put(b, P.iceScoop({ r: 4.3, color: s < 0 ? 0xff9ec8 : 0x86ecc4, top: s < 0 ? 0xffd2e4 : 0xccffe6, sauce: s < 0 ? 0x9a5b45 : 0xff8fb4, seed: s + 3 }), { x: wallX - 0.6, y: y - 0.4, z: z + s * 8.6 }); }
  for (const [px, pz, h, c1, c2, ry] of [[-36.6, -101.5, 4.2, 0xff9fc0, 0xfff0c0, 0.7], [-34.8, -87.4, 3.4, 0x8fdcff, 0xffffff, 1.2], [-47.5, -83.6, 4.6, 0xa9f0d0, 0xfff6d8, 0.4], [-49, -104.6, 4, 0xc9a6ff, 0xffe3ef, -0.3]]) put(b, P.popsicle(h, c1, c2), { x: px, z: pz, ry, rz: 0.08 });
  put(b, P.bingsuBowl(), { x: -57, y, z }, { collider: LP.cyl(4.4, 2, 3.4, 14, 0).translate(0, 0, 0) });
  b.elementCoin('fire', -36.4, null, z); b.coinLine([-33.6, z], [-39.8, z], 3); b.coinRing(-50.6, null, z, 3.1, 8);
  b.entity(new StarLamp(b.level, { x: -50.6, y, z, ry: Math.PI / 2, color: 0x7cc8f2, name: '빙수 섬', link: DOOR, ready: () => !gate.active, locked: '별등이 추워서 꼼짝 못 해. 얼음벽을 먼저 녹이자!', onWake: lampRainbow(b, -50.6, y, z, 12) }));
  b.enemy({ x: -45.8, z: -88.5, range: 1.8, axis: 'x', color: 0x5f9fe0 });
  b.animate((dt, t, g) => { if (Math.abs(g.player.pos.x - x) < 30 && Math.random() < dt * 16) g.particles.burst({ pos: V(x + (Math.random() - 0.5) * 26, y + 10, z + (Math.random() - 0.5) * 24), color: 0xffffff, count: 1, radius: 1, speed: 0.4, gravity: -0.8, size: 0.16, life: 5 }); });
}
function iciclesUnder(b, [x, y, z], rx, rz) { const p = [], R = LP.rng(31); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, k = R.range(0.72, 0.98), h = R.range(2, 5.5); p.push(LP.place(LP.cone(R.range(0.4, 0.8), h, 5, 0xc4ecff, { top: 0x8fb8f5 }).rotateX(Math.PI), { x: Math.cos(a) * rx * k, y: -1.6 - (1 - k) * 8, z: Math.sin(a) * rz * k })); } b.add(LP.place(LP.merge(p), { x, y, z }), { ...DECO, cast: false }); }

// ── 케이크 섬 (물) ──
export function cakeIsle(b) {
  const [x, y, z] = AT.cake, wallX = 42, cx = 54;
  [[23.1, 12.35, z, 0x9fe6cf, 0], [29.3, 12.8, z + 0.6, 0xffa6c9, 2]].forEach(([mx, my, mz, color, phase]) => { b.entity(new Floaty(b.level, { x: mx, y: my, z: mz, phase, geo: P.macaron({ r: 2.1, color }), collider: new THREE.CylinderGeometry(1.85, 2.1, 1.6, 14).translate(0, -0.8, 0) })); b.coin(mx, my + 1.05, mz); });
  isle(b, { x, y, z, rx: 16.5, rz: 15, seed: 21, h: 13, height: () => 0, top: (dx, dz, k, ny, r) => (k > 0.86 ? 0xfff4ec : r < 0.5 ? 0xffbd9e : 0xffcdb0), lip: 0xffffff, side: 0xc98a63, bottom: 0x7d4a55, puffs: 0.7 });
  frostingDrips(b, AT.cake, 16.5, 15, 21, 0xffffff); walkway(b, [[34.2, z], [45, z]], 3.4);
  const cake = P.birthdayCake(); put(b, cake.geo, { x: cx, y, z }, { collider: cake.collider }); put(b, P.wafer(1.9, 3.6), { x: cx - 8.7, y: y + 0.7, z });
  const wick = cake.flames.map(([fx, fy, fz]) => [cx + fx, y + fy, z + fz, 0.8]);
  for (const s of [-1, 1]) [[5.4, 4.2, 0.8, 0xff7fa8], [7.6, 6, 0.95, 0x7cc8ff], [10, 4.8, 0.85, 0xffc45c], [12.3, 3.6, 0.75, 0xa98cff]].forEach(([d, h, r, c]) => { put(b, P.giantCandle(h, r, c), { x: wallX + (d > 9 ? 0.6 : 0), z: z + s * d }); wick.push([wallX + (d > 9 ? 0.6 : 0), y + h + 0.3, z + s * d, 2]); });
  const flames = b.entity(new Flames(b.level, wick));
  const gate = b.fireWall({ x: wallX, z, w: 8, h: 4, ry: Math.PI / 2, blockW: 44, blockH: 22, onOpen: (g) => { flames.out(g); g.toast('후~! 촛불이 꺼졌어. 소원을 빌어 봐!'); } });
  b.entity(new StarLamp(b.level, { x: cx, y: y + 2.8, z, ry: -Math.PI / 2, color: 0xff8fb4, name: '케이크 섬', link: DOOR, ready: () => !gate.active, locked: '촛불이 너무 뜨거워! 불길을 먼저 끄고 오자.', onWake: lampRainbow(b, cx, y + 2.8, z, 12) }));
  b.elementCoin('water', 37, null, z); b.coinLine([35, z], [40, z], 3); b.coinRing(cx, y + 2.3, z, 6.1, 8);
  // 별조각 ③: 새싹에 물 주기
  b.sprout({ x: 46.6, z: -82.6, height: 5, r: 1.8 }); b.star(46.6, y + 8, -82.6); b.coinLine([44.6, -89.5], [46, -85.2], 3);
  b.enemy({ x: 45, z: -102.5, range: 2.4, axis: 'x', color: 0xd9608a }); put(b, P.gummyBear(0xff8f6b), { x: 38.5, z: -103, ry: 0.5 }, { collider: trunk(0.7, 1.9) }); put(b, P.gummyBear(0x8fb4ff), { x: 39.2, z: -85.4, ry: 2.4 }, { collider: trunk(0.7, 1.9) });
}

// ── 물방울 연못 섬 (얼음) ──
export function pondIsle(b) {
  const [x, y, z] = AT.pond, [sx, sy, sz] = AT.pondStep, dir = V(sx - x, 0, sz - z).normalize(), H = 5.4;
  cloudStep(b, sx, sy, sz, 3.4, 15); refs.pondPad = [sx + 0.4, sz + 0.5]; b.bounce({ x: sx + 0.4, z: sz + 0.5, power: 17.5, r: 1.3, geo: P.pudding(1.3) }); b.coinArc([sx + 1.4, 15.4, sz + 2.2], [x + dir.x * 12, 16, z + dir.z * 12], 5, 1.8);
  isle(b, { x, y, z, r: 14.5, seed: 17, h: 12, rings: 12, n: 40, height: (dx, dz, k) => { const r = Math.hypot(dx, dz); return -3 * LP.smooth(9.2, 7.2, r); }, top: (dx, dz, k, ny, r) => (k < 0.66 ? 0x9fdfe0 : r < 0.5 ? 0x9fe0c4 : 0xb4ecd0), lip: 0xe9fff4, side: 0x86b4e6, bottom: 0x5f5fc0, puffTop: 0xe6f8f4, puffBottom: 0x8fa0ee });
  b.liquid({ type: 'water', x, z, w: 18.6, d: 18.6, y: y - 0.45, seg: 1.2, shallow: 0x9ff5ec, deep: 0x4f9ff0, flow: [0.1, 0.12], opacity: 0.8 });
  put(b, P.dropTower(H + 3, 3), { x, y: y - 3, z }, { collider: LP.cyl(3, 2.6, H + 3, 14, 0) });
  const gx = x + dir.x * 5.7, gz = z + dir.z * 5.7; b.geyser({ x: gx, y: y - 0.75, z: gz, h: 3.3, r: 1.25, color: 0xfff0f8 }); refs.geyser = [gx, gz];
  b.entity(new StarLamp(b.level, { x, y: y + H, z, ry: Math.atan2(dir.x, dir.z), color: 0x6fd6c0, name: '연못 섬', link: DOOR, onWake: lampRainbow(b, x, y + H, z, 14) }));
  const ix = x + dir.x * 11.6, iz = z + dir.z * 11.6; b.elementCoin('ice', ix, null, iz); refs.iceCoin = [ix, iz];
  // 수련, 솟는 물방울, 허공으로 떨어지는 폭포
  b.scatter(P.lilyPad(), [0.6, 1.5, 2.3, 3.1, 3.9, 5.2, 5.9].map((a, i) => ({ x: x + Math.cos(a) * (5.6 + i % 2 * 1.4), y: y - 0.4, z: z + Math.sin(a) * (5.6 + i % 2 * 1.4), ry: i, s: 1 + (i % 3) * 0.3 })));
  meadow(b, AT.pond, 14, { avoid: (px, pz) => Math.hypot(px - x, pz - z) < 9.8 || Math.hypot(px - ix, pz - iz) < 1.8, grass: 0x66c8a8, tip: 0xd8ffd8, flowers: [0xfff0b0, 0xff9fd0, 0xffffff], seed: 9, count: 700, density: 44 });
  for (const [a, h, leaf] of [[0.2, 5.4, 0x62ccea], [1.2, 4.2, 0xff9ccc], [2.6, 5, 0x62ccea], [5.6, 4.4, 0xff9ccc]]) put(b, P.starTree({ h, seed: a * 9, leaf }), { x: x + Math.cos(a) * 13.2, z: z + Math.sin(a) * 13.2 }, { collider: trunk(0.35, 3) });
  waterfalls(b, x, y, z, [0.75, 3.3, 4.95]); waterOrbs(b, x, y, z);
  b.coinRing(x, null, z, 11.8, 12); b.heart(x + 11.6, null, z + 2);
}
function waterOrbs(b, x, y, z) {
  const geo = LP.merge([LP.ico(1, 2, 0x8fe0ff, { top: 0xf2ffff }), LP.ico(0.22, 1, 0xffffff).translate(-0.45, 0.5, 0.62)]);
  for (let i = 0; i < 6; i++) { const s = 0.5 + (i * 5 % 4) * 0.28; smallObject(b, b.mesh(geo, 'glass', false), (dt, t, g, o) => { const a = i * 1.05 + t * 0.12, q = Math.sin(t * 1.7 + i) * 0.07; o.position.set(x + Math.cos(a) * (6.6 + i % 3 * 3), y + 4.2 + (i % 3) * 2.4 + Math.sin(t * 0.8 + i) * 0.9, z + Math.sin(a) * (6.6 + i % 3 * 3)); o.scale.set(s * (1 + q), s * (1 - q), s * (1 + q)); }); }
}
/** 섬 가장자리에서 구름 바다로 떨어지는 폭포 */
function waterfalls(b, x, y, z, angles) {
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...U }, vertexShader: 'varying vec3 vWPos; varying vec2 vUv; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vWPos=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec3 vWPos; varying vec2 vUv; uniform float uTime; ${FOG_PARS} void main(){ float d=1.-vUv.y; float lane=floor(vUv.x*7.); float s=fract(d*3.2-uTime*(.55+.12*mod(lane*3.,4.))+lane*.37); vec3 c=mix(vec3(.42,.78,.98),vec3(1.),step(.62,s)*.75+step(d,.05)*.5); float a=(1.-smoothstep(.35,1.,d))*.85; gl_FragColor=vec4(applyWorldFog(c,vWPos),a); }` });
  for (const a of angles) {
    const g = new THREE.PlaneGeometry(2.6, 20, 1, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const d = 10 - p.getY(i); p.setZ(i, Math.min(1.6, Math.sqrt(d) * 0.75)); p.setY(i, -d); }
    const m = new THREE.Mesh(g, mat); m.position.set(x + Math.cos(a) * 14.6, y + 0.05, z + Math.sin(a) * 14.6); m.rotation.y = Math.PI / 2 - a; m.renderOrder = 1; b.object(m);
    b.prop(LP.merge([LP.box(2.6, 0.12, 5.4, 0x9fe4fa).translate(0, 0, -2.4), ...[-1, 1].map((s) => LP.bevelBox(0.5, 0.45, 5.4, 0.1, 0xfff4fa).translate(s * 1.5, -0.1, -2.4))]), { x: x + Math.cos(a) * 14.4, y: y - 0.02, z: z + Math.sin(a) * 14.4, ry: Math.PI / 2 - a });
  }
}

// ───────────────── ⑥ 별문과 고래 선착장 ─────────────────
export function dock(b) {
  const [x, y, z] = AT.dock, gz = AT.gateZ;
  isle(b, { x, y, z, r: 10.8, seed: 23, h: 11, n: 34, rings: 8, top: (dx, dz, k, ny, r) => (r < 0.5 ? 0x9fb4f4 : 0xb0c2fa), lip: 0xffe9d8, side: 0x9a84e0, bottom: 0x5a48ac });
  walkway(b, [[0, -114], [0, -129]], 3.6);
  put(b, LP.bevelBox(10.5, 1.3, 5.6, 0.16, 0xfff0e2), { x: 0, y: y - 1.22, z: gz + 0.3 });
  put(b, P.starGateFrame(5, 6), { x: 0, y, z: gz }, { collider: LP.merge([-1, 1].map((s) => LP.box(1.6, 7, 1.7, 0).translate(s * 3.25, 0, 0))) });
  b.door({ x: 0, y, z: gz, id: DOOR, needs: 3, w: 5, h: 6, blockW: 120, blockH: 30, color: 0x8a72dc, trim: 0xffd56b, hint: '별등 세 개를 모두 깨우면 열리는 별문이야!' });
  for (const s of [-1, 1]) { put(b, LP.merge([LP.cyl(0.35, 0.42, 1.5, 8, 0xc98a5a), LP.cyl(0.46, 0.46, 0.22, 8, 0xffd56b).translate(0, 1.4, 0)]), { x: s * 3.2, z: -127.6 }); put(b, P.starPost(0x9fe6ff), { x: s * 7.2, z: -123.4 }, { collider: trunk(0.3, 2.6) }); }
  put(b, P.cottonTree({ h: 5.4, r: 1.7, color: 0xb98bff, seed: 8 }), { x: -7.6, z: -116.6 }, { collider: trunk(0.35, 4) }); put(b, P.starTree({ h: 5, seed: 5, leaf: 0xff94c8 }), { x: 7.4, z: -115 }, { collider: trunk(0.35, 3) });
  b.checkpoint({ x: 3.4, z: -118.5, yaw: 0 }); b.chest({ x: 6.6, z: -119.6, ry: -1.2, coins: 10 }); b.coinLine([0, -115.5], [0, -126], 5);
  b.npc({ x: -4.4, z: -123.8, ry: 0.6, name: '뱃사공 두둥', color: 'sky', outfit: { hat: 'pirate' }, lines: ['별문이 열렸구나! 별고래가 오고 있어.', '등에 폴짝 올라타면 알아서 출발한단다!'] });
  const path = [[0, 12.35, -135.2], [16, 13.8, -138], [33, 19, -152], [36, 26, -173], [18, 32.5, -190], [-4, 36.35, -192.6]];
  refs.whale = b.entity(new Whale(b.level, { id: DOOR, needs: 3, path, roam: { center: [0, 31, -95], rx: 98, rz: 82, period: 70, phase: 0.9 } }));
  for (let i = 2; i < 15; i++) { const p = refs.whale.curve.getPointAt(i / 16); b.coin(p.x, p.y + 1.5, p.z); }
}

// ───────────────── ⑦ 북두칠성 계단과 무지개 왕관 ─────────────────
export function constellation(b) {
  const [x, y, z] = AT.landing; isle(b, { x, y, z, r: 5.6, seed: 27, top: (dx, dz, k, ny, r) => (r < 0.5 ? 0xb79af2 : 0xa98cec), lip: 0xffe9f2, side: 0x9a84e0, bottom: 0x5a48ac, puffs: 1.3 });
  b.checkpoint({ x: x - 2.8, z: z + 0.8, yaw: 0 }); b.sign({ x: x + 2.4, z: z - 1.6, ry: 0.4, icon: 'star', text: '북두칠성 계단! 반짝이는 별을 콩콩 밟고 가자.' });
  walkway(b, [[x, z + 5], [x - 0.6, z - 5]], 2.6); put(b, P.starTree({ h: 4.2, seed: 7, leaf: 0xff94c8 }), { x: x + 3.4, z: z + 2.2 }, { collider: trunk(0.35, 3) }); put(b, P.starPost(), { x: x - 3.4, z: z - 2.6 }, { collider: trunk(0.3, 2.6) });
  const plate = (big) => LP.merge([starGeo(big ? 2.75 : 2.5, 0.5, 0xffd45e, { jitter: 0.05 }).rotateX(-Math.PI / 2).translate(0, -0.3, 0), starGeo(1.6, 0.2, 0xfff3c4).rotateX(-Math.PI / 2).translate(0, -0.04, 0), LP.ico(0.8, 0, 0xb79dff).scale(1, 1.3, 1).translate(0, -1.2, 0)]);
  AT.stars.forEach(([sx, sy, sz], i) => { put(b, plate(i % 3 === 0), { x: sx, y: sy, z: sz, ry: i * 0.5 }, { collider: LP.cyl(2.1, 1.6, 0.6, 10, 0).translate(0, -0.6, 0) }); const s = glowSprite(0xffe08a, 6.5, 0.22); s.position.set(sx, sy - 0.8, sz); smallObject(b, s, (dt, t, g, o) => { o.material.opacity = 0.18 + Math.sin(t * 2 + i) * 0.07; }); b.coin(sx, sy + 1, sz); });
  const nodes = [[x, y + 0.1, z - 4], ...AT.stars, [0, AT.crown[1], -238]]; // 별자리 선
  const line = nodes.slice(1).map((q, i) => LP.paint(new THREE.TubeGeometry(new THREE.LineCurve3(V(...nodes[i]).add(V(0, -0.45, 0)), V(...q).add(V(0, -0.45, 0))), 1, 0.07, 5), 0xfff0c0)); b.add(LP.merge(line), { mat: 'softglow', collide: false });
  // 곁에 떠 있는 장식 별자리
  const R = LP.rng(41), bits = []; for (let i = 0; i < 60; i++) { const a = R() * TAU, d = R.range(9, 24); bits.push({ x: 1 + Math.cos(a) * d, y: 34 + R() * 22, z: -220 + Math.sin(a) * d, ry: R() * 6, s: R.range(0.5, 1.6) }); } b.scatter(P.miniStar(0.5, 0.2, 0xffe9a0), bits, { mat: 'softglow' });
}
export function crownIsle(b) {
  const [x, y, z] = AT.crown, cz = z - 2.5, path = [[0, -236], [0, cz]];
  isle(b, { x, y, z, r: 15, seed: 31, h: 14, n: 40, rings: 9, top: (dx, dz, k, ny, r) => (Math.hypot(dx, dz + 2.5) < 7.4 ? (r < 0.5 ? 0xf59fc4 : 0xffb0d0) : r < 0.5 ? 0xfbe2ea : 0xf3d0f0), lip: 0xfff2e4, side: 0xc79ee8, bottom: 0x7a62cc, puffs: 1.4 });
  
  walkway(b, [[0, -237.4], [0, -248]], 3.4); starPath(b, [[0, -237.4], [0, -248]]); const crown = P.giantCrown(7.8); put(b, crown.geo, { x, y, z: cz }, { collider: crown.collider }); b.goal({ x, y, z: cz });
  meadow(b, AT.crown, 14.4, { avoid: (px, pz) => Math.abs(px) < 2.2 || Math.hypot(px, pz - cz) < 9.2, grass: 0xd79fee, tip: 0xfff0fa, seed: 12, count: 700, density: 60 });
  for (const [tx, tz, h, c, s] of [[-8.6, -239.6, 4.8, 0xff9fcb, 1], [8.8, -240.4, 5.6, 0x52b6ff, 2], [-12.4, -245, 6.4, 0xb98bff, 3], [12.4, -247, 5, 0xff9fcb, 4]]) put(b, P.cottonTree({ h, r: h * 0.33, color: c, top: 0xfff4f8, seed: s }), { x: tx, z: tz }, { collider: trunk(0.35, h * 0.7) });
  for (const s of [-1, 1]) put(b, P.starPost(), { x: s * 3.4, z: -239.4 }, { collider: trunk(0.3, 2.6) });
  b.coinLine([0, -238.5], [0, -246.5], 5); b.coinRing(0, null, cz, 5.2, 8);
}
