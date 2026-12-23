// 모락모락 온천: 김이 피어오르는 탕 셋, 목욕집, 눈원숭이, 유자 받기, 오리 배
import * as LP from '../../../gfx/lowpoly.js';
import * as L from '../layout.js';
import { bamboo, bathhouse, monkey, poolRim, redGate, yuzu } from '../models/onsen.js';
import { deco, put } from '../place.js';
import { lanternLine } from '../life.js';
import { iceLamp } from '../models/ice.js';
import { pole } from '../models/village.js';
import { YuzuBath } from '../play/yuzu.js';
import { HotBath } from '../play/bath.js';

const { y: Y } = L.SPRING;
const WATER = Y - 0.32;

/** 물에 앉아 끄덕끄덕 조는 원숭이. 건드리면 폴짝 */
function monkeys(b) {
  const towels = [0xffffff, 0xff9fb8, 0x9fd8ff, 0xffe08a].map((c) => monkey(c));
  const seats = [
    [-119, -72, 0.9, 1.25, 0], [-110, -74, -0.6, 1.05, 1], [-107.5, -64, -2, 0.8, 2],
    [-131, -83, 0.8, 1.1, 3], [-126, -77, -2.4, 0.75, 1], [-100, -84, 0.4, 0.95, 2],
  ]; // prettier-ignore
  for (const [x, z, ry, s, i] of seats) {
    b.toy.poke({ x, z, y: WATER - 0.75 * s, ry, s, geo: towels[i], react: 'hop', sfx: 'squeak', collide: true, r: 0.8, h: 1.6, coins: 1, colors: [0xffffff, 0xffd9c0] }); // prettier-ignore
  }
}
function pools(b) {
  L.POOLS.forEach(([x, z, r], i) => {
    // 부딪히는 '물' 이 아니라 얕은 물 겉모습만: 누구나 들어가서 놀 수 있다
    const o = { type: 'water', x, z, w: r * 2 + 2.4, d: r * 2 + 2.4, y: WATER, seg: 1.2, shallow: 0xc4f0e6, deep: 0x6fc7d2, foam: 0xffffff, wave: 0.05, opacity: 0.8 }; // prettier-ignore
    b._liq.push(o);
    deco(b, poolRim(r + 0.7, i * 3 + 1), { x, z, y: Y - 0.15 }, { collide: false });
    new HotBath(b, { x, z, r, y: WATER });
  });
  const float = yuzu();
  const spots = [[-127.6, -81], [-131.5, -77], [-97.5, -80.6]]; // prettier-ignore
  b.toy.many('poke', spots.map(([x, z]) => ({ x, z, y: WATER - 0.2 })), { geo: float, react: 'spin', sfx: 'pop', r: 0.7, h: 0.8, coins: 1, colors: [0xffb03a, 0xffe08a] }); // prettier-ignore
  const pipe = bamboo();
  put(b, pipe, { x: -121.5, z: -61.5, ry: 2.3, y: Y - 0.6 });
  put(b, pipe, { x: -134.6, z: -77.5, ry: 2, y: Y - 0.6 });
}
/** 온천 뒷길 → 고래 만: 바다에 박힌 얼음 기둥과 널빤지 다리. 어떤 모습이든 건널 수 있다 */
function floes(b) {
  const { FLOES } = L;
  const seabed = -3;
  FLOES.forEach(([x, z, r, y], i) => {
    const slab = LP.merge([
      LP.cyl(r * 0.92, r * 1.12, y - 0.3 - seabed, 9, 0x5c9fe2, { top: 0xb4e4ff, jitter: 0.08 }),
      LP.cyl(r, r * 0.92, 0.35, 9, 0xf4f8ff, { jitter: 0.03 }).translate(0, y - 0.35 - seabed, 0),
    ]);
    b.prop(slab, { x, z, y: seabed, ry: i * 0.7 }, { collide: true });
    b.coin(x, y + 0.9, z);
    const q = FLOES[i + 1];
    if (!q) return;
    // 기둥 가장자리에서 가장자리로 잇는 널빤지. 높은 쪽은 턱이 지지 않게 살짝만, 낮은 쪽은 깊이 걸친다
    const d = Math.hypot(q[0] - x, q[1] - z);
    const span = d - r - q[2];
    const slope = (q[3] - y) / span;
    const s0 = r - (slope <= 0 ? 0.35 : 1);
    const s1 = d - q[2] + (slope >= 0 ? 0.35 : 1);
    const mid = (s0 + s1) / 2;
    const at = { x: x + ((q[0] - x) * mid) / d, z: z + ((q[1] - z) * mid) / d, y: y + slope * (mid - r) - 0.08, ry: Math.atan2(q[0] - x, q[1] - z) }; // prettier-ignore
    const tilt = Math.atan(slope);
    const planks = [-0.72, 0, 0.72].map((o, j) => LP.bevelBox(0.7, 0.16, (s1 - s0) / Math.cos(tilt), 0.04, j % 2 ? 0xb9825e : 0xa8714f).translate(o, -0.08, 0)); // prettier-ignore
    b.prop(LP.merge(planks).rotateX(-tilt), at, { collide: true });
    b.coin(at.x, at.y + 1, at.z);
    if (i % 2) put(b, iceLamp(1.8), { x, z: z - r * 0.78, y: y - 0.1 });
  });
  // 물가에서 첫 기둥으로 올라서는 널빤지
  const [fx, fz, , fy] = FLOES[0];
  const shore = [-73, -88.4, 4.8];
  const long = Math.hypot(fx - shore[0], fz - shore[1]);
  const lean = Math.atan2(fy + 0.05 - shore[2], long);
  const deck = LP.merge([-0.95, 0, 0.95].map((s, j) => LP.bevelBox(0.88, 0.18, long, 0.04, j % 2 ? 0xb9825e : 0xa8714f).translate(s, -0.09, 0))); // prettier-ignore
  b.prop(deck.rotateX(-lean), { x: (fx + shore[0]) / 2, z: (fz + shore[1]) / 2, y: (fy + shore[2]) / 2 + 0.06, ry: Math.atan2(fx - shore[0], fz - shore[1]) }, { collide: true }); // prettier-ignore
  b.sign({ x: -78.5, z: -88.4, ry: 0.5, text: '얼음 징검다리! 건너가면 고래 만이야.' });
}
export function springs(b) {
  const T = b.toy;
  pools(b);
  monkeys(b);
  put(b, bathhouse(), { x: -131, z: -56, ry: 1.9, s: 1.25 }, { far: true });
  put(b, redGate(8, 7), { x: -84, z: -56, ry: 1.25, s: 1.15, dy: -0.2 });
  put(b, redGate(6.5, 6), { x: -86, z: -82, ry: 2.2, dy: -0.2 });
  const posts = [
    [-94, -48],
    [-112, -44],
    [-128, -46.5],
  ].map(([x, z]) => {
    put(b, pole(7.6), { x, z });
    return [x, b.heightAt(x, z) + 7.4, z];
  });
  lanternLine(b, posts[0], posts[1]);
  lanternLine(b, posts[1], posts[2]);
  T.many('lantern', [[-101, -62], [-104, -76], [-121, -80], [-124, -66]], { look: 'stone', any: true, group: 'spa', coins: 6, glow: 0xffb06a, link: 'spa' }); // prettier-ignore
  T.many(
    'firework',
    [
      [-139, -68],
      [-137, -88],
    ],
    { id: 'spa', colors: [0xffa53a, 0xff7a8a, 0xffe08a] },
  );
  T.kit.boot();
  T.kit.add(
    new YuzuBath(T.kit, T.kit.at({ x: -101.4, z: -61.6, ry: 1.1, quest: 'play', pool: L.POOLS[0], water: WATER, basket: [-3.8, -2.2], homes: [[3.4, 3.6], [4.6, -1.4], [-0.4, 5.2], [1.6, -5.4], [-4.6, 3.4]] })),
  ); // prettier-ignore
  T.bubbleMaker({ x: -140, z: -74, color: 0xffd9c0, h: 8 });
  T.many(
    'crate',
    [
      [-122.6, -50],
      [-121.2, -49.4],
      [-140, -62],
      [-92, -88],
    ],
    { look: 'barrel' },
  );
  T.many('bush', [[-90, -68], [-92, -92], [-116, -92], [-142, -84], [-104, -48], [-80, -66]], { color: 0xb07a94, top: 0xfff0e6, berry: 0xffb03a }); // prettier-ignore
  T.drum({ x: -118, z: -51, color: 0xd9566a, n: 2 });
  T.baby({ x: -128, z: -92, color: 0xffc27a, hat: 4 });
  b.npc({
    x: -90,
    z: -62,
    name: '온천 아저씨',
    color: 'peach',
    ry: 1.2,
    outfit: { face: 'mustache', back: 'tube' },
    lines: [
      '어서 옵쇼! 탕에 가만히 앉아 보면 말랑해져.',
      '원숭이들은 단골손님이야. 콩 하면 폴짝!',
      '동동 뜬 유자를 원숭이 바구니에 밀어 넣어 줄래?',
    ],
  });
  b.checkpoint({ x: -91, z: -72, r: 9, name: '모락모락 온천' });
  b.heart(-134, null, -70);
  b.chest({ x: -106, z: -94, ry: 0.3, coins: 10 });
  b.enemy({ x: -76, z: -50, range: 3.4, color: 0xd98a9a });
  b.coinRing(L.POOLS[0][0], WATER + 0.7, L.POOLS[0][1], 5.6, 10);
  b.coinRing(L.POOLS[1][0], WATER + 0.7, L.POOLS[1][1], 3.4, 7);
  floes(b);
}
