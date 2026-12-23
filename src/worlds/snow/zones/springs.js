// 모락모락 온천: 김이 피어오르는 탕 셋, 목욕집, 눈원숭이, 유자 받기, 오리 배
import * as L from '../layout.js';
import { bamboo, bathhouse, monkey, poolRim, redGate, yuzu } from '../models/onsen.js';
import { deco, put } from '../place.js';
import { lanternLine } from '../life.js';
import { pole } from '../models/village.js';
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
  const spots = [[-111, -61.5], [-117, -65], [-113, -73], [-127.6, -81], [-131.5, -77], [-97.5, -80.6]]; // prettier-ignore
  b.toy.many('poke', spots.map(([x, z]) => ({ x, z, y: WATER - 0.2 })), { geo: float, react: 'spin', sfx: 'pop', r: 0.7, h: 0.8, coins: 1, colors: [0xffb03a, 0xffe08a] }); // prettier-ignore
  const pipe = bamboo();
  put(b, pipe, { x: -121.5, z: -61.5, ry: 2.3, y: Y - 0.6 });
  put(b, pipe, { x: -134.6, z: -77.5, ry: 2, y: Y - 0.6 });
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
  T.catchFalling({ x: -97, z: -56, ry: -0.6, title: '유자 받기', how: '하늘에서 떨어지는 유자를 받아!', items: ['orange'], r: 5.5, quest: 'play', color: 0xffb03a }); // prettier-ignore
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
      '유자도 받아 가! 향이 끝내줘.',
    ],
  });
  b.checkpoint({ x: -91, z: -72, r: 9, name: '모락모락 온천' });
  b.heart(-134, null, -70);
  b.chest({ x: -106, z: -94, ry: 0.3, coins: 10 });
  b.enemy({ x: -76, z: -50, range: 3.4, color: 0xd98a9a });
  b.coinRing(L.POOLS[0][0], WATER + 0.7, L.POOLS[0][1], 5.6, 10);
  b.coinRing(L.POOLS[1][0], WATER + 0.7, L.POOLS[1][1], 3.4, 7);
  for (let i = 0; i < 9; i++) {
    const a = L.along(L.ROADS.springB, 0.5 + i * 0.95);
    b.coin(a.x, null, a.z);
  }
}
