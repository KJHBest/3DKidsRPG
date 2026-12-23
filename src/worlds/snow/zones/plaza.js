// 눈마을 광장과 시작 언덕: 커다란 소원나무, 회전목마, 오두막 여덟 채, 랜턴 줄
import * as L from '../layout.js';
import { C } from '../models/base.js';
import { wishTree } from '../models/trees.js';
import { cabin, fence, lampPost, pole, sled, snowman } from '../models/village.js';
import { floorFlake, villageGate } from '../models/deco.js';
import { deco, put } from '../place.js';
import { chimneySmoke, lanternLine } from '../life.js';

const { x: X, z: Z } = L.PLAZA;
/** [x, z, 크기, 문 색] 모두 광장을 바라본다 */
const HOMES = [
  [-35, 77, 1.5, C.orange],
  [-31, 44, 1.35, 0x5fa9b8],
  [-13, 34, 1.2, C.red],
  [15, 34, 1.3, 0x7f8fe8],
  [36, 60, 1.45, C.orange],
  [41, 109, 1.3, C.red],
  [-22, 108, 1.35, 0x5fa9b8],
  [22, 111, 1.25, 0xf0b24a],
];
function homes(b) {
  const smoke = [];
  HOMES.forEach(([x, z, s, door], i) => {
    const m = cabin({ door, seed: i + 1, w: i % 2 ? 6 : 6.8, d: i % 3 ? 5 : 5.8 });
    const ry = Math.atan2(X - x, Z - z) + (i % 2 ? 0.25 : -0.2);
    const p = put(b, m, { x, z, ry, s, dy: -0.2 });
    const [cx, cy, cz] = m.chimney;
    const cos = Math.cos(ry) * s;
    const sin = Math.sin(ry) * s;
    smoke.push([x + cx * cos + cz * sin, p.y + cy * s, z - cx * sin + cz * cos]);
  });
  chimneySmoke(b, smoke);
}
/** 광장 둘레의 높은 기둥과, 기둥 사이로 늘어진 랜턴 줄 */
function lanterns(b) {
  const ring = [];
  const n = 8;
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI * 2;
    const x = X + Math.cos(a) * 25.5;
    const z = Z + Math.sin(a) * 25.5;
    put(b, pole(9.5), { x, z, ry: -a });
    ring.push([x, b.heightAt(x, z) + 9.2, z]);
  }
  for (let i = 0; i < n; i++) lanternLine(b, ring[i], ring[(i + 1) % n]);
}
function overlook(b) {
  // 시작 언덕: 첫 화면의 액자가 되는 울타리와 가로등
  for (let i = 0; i < 4; i++) {
    for (const s of [-1, 1]) {
      const z = 151 - i * 2.8;
      deco(b, fence(), { x: s * (7 + i * 0.5), z, ry: Math.PI / 2 - s * 0.16, dy: -0.12 }, { collide: true });
    }
  }
  for (const s of [-1, 1]) {
    put(b, lampPost(-s, 3.8), { x: s * 7.4, z: 138.6 });
    put(b, lampPost(-s, 3.8), { x: s * 6.4, z: 118 });
  }
  put(b, sled(), { x: -6.4, z: 143, ry: 0.7, s: 1.1 });
  put(b, villageGate(15), { x: 0, z: 103, s: 1.15 });
}
export function plaza(b) {
  const T = b.toy;
  homes(b);
  lanterns(b);
  overlook(b);
  put(b, wishTree(), { x: 20, z: 88, s: 1.6, dy: -0.3 }, { far: true });
  deco(b, floorFlake(6.5, 0xb4dcf6), { x: X, z: Z, dy: 0.04 }, { cast: false });
  for (const [r, w] of [
    [19, 0.5],
    [9, 0.35],
  ]) {
    const ring = b.LP.paint(new b.THREE.RingGeometry(r - w, r + w, 48).rotateX(-Math.PI / 2), 0xf0c4ae);
    deco(b, ring, { x: X, z: Z, dy: 0.03 }, { cast: false });
  }
  put(b, snowman({ hat: 'top', seed: 1 }), { x: 11, z: 97, ry: -0.7, s: 1.25 });
  put(b, snowman({ hat: 'cone', scarf: C.red, seed: 3 }), { x: 13.6, z: 98.2, ry: -0.6, s: 0.8 });
  put(b, snowman({ hat: 'bucket', scarf: 0x5fb8c8, seed: 2 }), { x: -28, z: 60, ry: 1.2 });
  for (const [x, z, s] of [[-7, 45, 1], [7, 45, -1], [-26, 72, 1], [27, 74, -1]]) put(b, lampPost(s), { x, z }); // prettier-ignore

  b.ride.carousel({
    id: 'carousel',
    label: '얼음 회전목마',
    x: -16,
    z: 88,
    ry: 2.2,
    animals: ['reindeer', 'bear', 'swan', 'unicorn'],
    colors: [0x7fc4f2, 0xf4f8ff],
    trim: 0xffd76a,
    floor: 0xcfe6ff,
    quest: 'ride',
  });
  T.campfire({ x: -9, z: 58 });
  T.nest({ x: 16, z: 58, ry: -0.9 });
  T.bell({ x: -10, z: 48, ry: 0.4 });
  T.danceFloor({ x: -21, z: 58, ry: 1.2 });
  T.photoSpot({ x: 5, z: 142, ry: -0.2 });
  T.trampoline({ x: 24, z: 68, color: 0x7fc4f2, trim: 0xffffff });
  T.many('crate', [[12, 78], [13.4, 78.6], [22, 80.5], [24, 86], [26, 95], [12.6, 80.2]], { look: 'gift' }); // prettier-ignore
  T.crate({ x: 12.8, z: 78.4, dy: 1.08, look: 'gift' });
  // 소원등 넷을 모두 켜면 소원나무 옆에서 불꽃놀이
  T.many('lantern', [[8, 86], [15, 100], [28, 90], [14.6, 83]], { any: true, group: 'wish', link: 'wish-fw', coins: 8 }); // prettier-ignore
  T.many(
    'firework',
    [
      [29, 100],
      [31, 82],
    ],
    { id: 'wish-fw' },
  );
  T.many('bush', [[-40, 66], [-37, 88], [28, 50], [8, 32], [-24, 36], [40, 80]], { color: 0x5a9aa8, top: 0xf4f8ff, berry: 0xff6a5a }); // prettier-ignore
  T.many('pinwheel', [[6.5, 128], [-6.5, 126], [5.6, 110], [-5.6, 110]], { colors: [0x7fc4f2, 0xffffff, 0xff8fa8, 0xffd76a] }); // prettier-ignore
  T.many(
    'critter',
    [
      [-14, 118],
      [16, 122],
    ],
    { kind: 'bunny', color: 0xffffff },
  );

  b.npc({
    x: 5.6,
    z: 132,
    name: '보송 할머니',
    color: 'milk',
    ry: 0.4,
    outfit: { hat: 'santa', face: 'glasses' },
    lines: [
      '어서 와! 눈꽃 나라는 어디든 놀이터란다.',
      '광장의 불 코인으로 산골 얼음문을 녹여 보렴.',
      '그 너머에 꽁꽁 언 고래 푸우가 있어!',
    ],
  });
  b.npc({
    x: -8,
    z: 78,
    name: '방울이',
    color: 'pink',
    ry: 0.9,
    outfit: { hat: 'bunny' },
    lines: ['회전목마 탔어? 나는 다섯 번 탔어!', '아기 슬라임을 찾으면 둥지로 데려다줘.'],
  });
  b.sign({ x: -5.4, z: 98, ry: 0.4, text: '왼쪽은 눈사람 숲과 스키산, 오른쪽은 꽁꽁 호수!' });
  b.sign({ x: 6, z: 38, ry: -0.4, icon: 'fire', text: '똑바로 가면 산골 얼음문. 뜨끈한 불이 필요해!' });
}
