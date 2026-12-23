// 노래하는 수정동굴: 어두운 보랏빛 둥근 방에서 수정들이 부르는 노래를 따라 친다
import * as LP from '../../../gfx/lowpoly.js';
import { glowSprite } from '../../../gfx/materials.js';
import * as L from '../layout.js';
import { cavern } from '../models/cavern.js';
import { gem, iceLamp, shardCluster } from '../models/ice.js';
import { deco, put } from '../place.js';
import { snowSprites } from '../life.js';
import { SingingCrystals } from '../play/singing.js';

const { x: X, z: Z, y: Y } = L.CAVE;
const DOOR = Math.atan2(8, 26); // 북쪽 물가 길이 닿는 쪽
const TONES = [[0xe06ab0, 0xffc4e4], [0x4a9ae6, 0xc4f0ff], [0x8a66e0, 0xdcc8ff], [0x3fb8a8, 0xb8ffee]]; // prettier-ignore

function shell(b) {
  const m = cavern({ r: 30, h: 21, door: DOOR, doorHalf: 0.36, doorH: 13.5, thick: 3.2 });
  const at = { x: X, y: Y, z: Z };
  b.prop(m.inside, at, { cast: false });
  b.prop(m.outside, at, { far: true });
  b.prop(m.rim, at, { far: true });
  // 지붕을 뚫고 나온 수정과 문 위의 고드름
  const roof = [[0.9, 24, 12, 13, 0], [1.5, 17, 17, 11, 1], [-0.75, 23, 13, 15, 2], [2.6, 19, 16, 12, 3], [-1.7, 21, 14, 9, 1]]; // prettier-ignore
  for (const [a, r, y, h, i] of roof) {
    const [lo, hi] = TONES[i];
    const [c, s] = [Math.cos(DOOR + a), Math.sin(DOOR + a)];
    put(b, gem(h, i + 40, lo, hi, 7), { x: X + c * r, z: Z + s * r, y: Y + y, rz: -c * 0.45, rx: s * 0.45, s: 1.25 }, { far: true }); // prettier-ignore
  }
  for (let i = 0; i < 9; i++) {
    const a = DOOR + (i - 4) * 0.075;
    const k = 1 - ((i - 4) / 5) ** 2;
    const tooth = LP.cone(0.42, 1.4 + (i % 3) * 0.9, 6, 0xbfe6ff, { top: 0xffffff }).rotateX(Math.PI);
    b.prop(tooth, { x: X + Math.cos(a) * 30.6, z: Z + Math.sin(a) * 30.6, y: Y + 8.6 + k * 2.6 }, { collide: false });
  }
  for (const [a, h, i] of [
    [0.52, 9, 0],
    [-0.52, 7, 1],
    [0.66, 5, 2],
    [-0.68, 10, 2],
  ]) {
    const [lo, hi] = TONES[i];
    const [c, s] = [Math.cos(DOOR + a), Math.sin(DOOR + a)];
    put(b, shardCluster(h, 5, i + 3, lo, hi), { x: X + c * 35, z: Z + s * 35, dy: -0.6 }, { collide: true });
  }
}
function crystals(b, R) {
  // 벽을 따라 무리 지은 수정: 큰 것 하나에 작은 것 서넛
  for (let i = 0; i < 9; i++) {
    const a = DOOR + 0.62 + (i / 8) * (Math.PI * 2 - 1.24);
    const [lo, hi] = TONES[i % 4];
    const r = 25.5;
    const c = [X + Math.cos(a) * r, Z + Math.sin(a) * r];
    const big = R.range(8, 13);
    put(
      b,
      gem(big, i, lo, hi, 7),
      { x: c[0], z: c[1], ry: i, dy: -1, rz: Math.cos(a) * 0.16, rx: -Math.sin(a) * 0.16 },
      { collide: true },
    );
    for (let k = 0; k < 4; k++) {
      const q = a + (k - 1.5) * 0.11;
      const s = r - 1.5 - (k % 2) * 2;
      put(b, gem(R.range(1.6, 4.2), i * 5 + k, lo, hi, 5), {
        x: X + Math.cos(q) * s,
        z: Z + Math.sin(q) * s,
        ry: k,
        dy: -0.3,
      });
    }
    if (i % 2) continue;
    const glow = glowSprite(hi, 22, 0.26);
    glow.position.set(c[0], Y + 5, c[1]);
    b.object(glow, null, { cull: 90 });
  }
  // 천장에 매달린 수정
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4;
    const r = 9 + ((i * 5) % 13);
    const [lo, hi] = TONES[(i + 1) % 4];
    const g = gem(R.range(2.4, 5), i + 70, lo, hi, 5);
    const y = Y + 21 - (r / 30) ** 2 * 9;
    put(b, g, { x: X + Math.cos(a) * r, z: Z + Math.sin(a) * r, y, rx: Math.PI, ry: i }, { cast: false });
  }
}
export function cave(b, R) {
  const T = b.toy;
  shell(b);
  crystals(b, R);
  // 가운데 별 기둥과, 노래를 다 따라 하면 솟아나는 다섯 계단
  const top = Y + 9.4;
  const px = X - 13;
  const pz = Z + 1;
  b.prop(LP.cyl(2.4, 3.2, top - Y + 1, 8, 0x5f4fc0, { top: 0xdcc8ff, jitter: 0.08 }), { x: px, y: Y - 1, z: pz });
  deco(b, LP.cyl(2.7, 2.4, 0.5, 8, 0xf0e6ff), { x: px, y: top - 0.45, z: pz });
  b.star(px, top + 1.5, pz);
  const steps = [1.5, 3.1, 4.7, 6.3, 7.9].map((h, i) => {
    const a = 0.5 + i * 1.02;
    return [px + Math.cos(a) * 5.4, Y + h, pz + Math.sin(a) * 5.4];
  });
  T.kit.boot();
  b.level.singing = T.kit.add(
    new SingingCrystals(T.kit, T.kit.at({ x: X + 6, z: Z - 2, ry: Math.PI / 2, r: 8, steps })),
  );
  T.xylophone({ x: X + 8, z: Z + 17, ry: -2.5, song: 'bell', colors: [0xff8fc8, 0xc58bff, 0x7fa8ff, 0x6fe0ff] });
  T.ball({ x: X + 12, z: Z - 12, look: 'gem', r: 0.9 });
  T.many(
    'crate',
    [
      [X - 18, Z + 10],
      [X - 19.2, Z + 11.4],
      [X + 6, Z - 21],
      [X + 19, Z + 2],
    ],
    { look: 'crystal' },
  );
  T.many(
    'critter',
    [
      [X - 14, Z + 14],
      [X + 14, Z - 4],
    ],
    { kind: 'mouse', color: 0xd8c8ff },
  );
  T.butterflies({ x: X + 2, z: Z + 8, r: 5, n: 7, colors: [0x9fe8ff, 0xffb3e6, 0xd8c0ff] });
  T.baby({ x: X - 20, z: Z - 12, color: 0xff9fd0, hat: 0 });
  for (const s of [-1, 1]) put(b, iceLamp(3), { x: X + 31 - s * 2.4, z: Z + 9.5 + s * 5.6 });
  b.sign({ x: X + 27, z: Z + 14, ry: 1, icon: 'star', text: '쉿! 수정들이 노래 연습 중. 따라 불러 볼래?' });
  b.checkpoint({ x: X + 24, z: Z + 7, r: 7, name: '노래하는 수정동굴' });
  b.chest({ x: X + 17, z: Z - 15, ry: -1, coins: 12 });
  b.enemy({ x: X - 8, z: Z + 17, range: 3, color: 0xb060c8 });
  b.coinRing(px, null, pz, 8.4, 12);
  for (let i = 0; i < 8; i++) b.coin(X + 38 - i * 2.2, null, Z + 11 - i * 0.6);
  snowSprites(
    b,
    [
      [X - 8, Z + 14, 3],
      [X + 10, Z + 2, 4],
    ],
    0xffd0f4,
  );
}
