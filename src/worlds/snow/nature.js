// 숲과 눈밭: 무리 지어 자라는 전나무, 서리나무, 눈 덮인 바위와 열매 덤불
import * as LP from '../../gfx/lowpoly.js';
import * as L from './layout.js';
import { C } from './models/base.js';
import { frostTree, snowPine } from './models/trees.js';
import { shardCluster } from './models/ice.js';
import { put, trunk } from './place.js';

const { noise2 } = LP;
/** 구역마다 잎 색이 달라 멀리서도 어디인지 알아본다 */
const LEAF = { south: undefined, east: 0x5c86b8, west: 0x3f7f98, north: 0x7487d0, spring: 0xb07a94 };
function leafAt(x, z) {
  if (L.dist(x, z, L.SPRING) < 56) return 'spring';
  if (z < -30) return 'north';
  if (x > 46) return 'east';
  return x < -46 ? 'west' : 'south';
}
const slopeAt = (b, x, z) => {
  const h = b.heightAt(x, z);
  return Math.max(Math.abs((b.heightAt(x + 2, z) ?? h) - h), Math.abs((b.heightAt(x, z + 2) ?? h) - h)) / 2;
};

function pines(b) {
  const kinds = {};
  for (const [k, leaf] of Object.entries(LEAF))
    kinds[k] = [5, 6.5, 8, 9.5, 11].map((h, i) => snowPine(h, i + 3, { leaf }));
  const giants = Object.fromEntries(Object.entries(LEAF).map(([k, leaf]) => [k, snowPine(19, 8, { leaf })]));
  const frost = [4, 5, 6].map((h, i) => frostTree(h, i + 1));
  // 무리: 노이즈가 높은 곳에만 빽빽하게, 사이사이는 비워 둔다
  const spots = b.randomPoints([-164, -186, 164, 160], 560, {
    seed: 31,
    minDist: 3.6,
    scale: [0.85, 1.3],
    ok: (x, z, y) =>
      y > 1.2 &&
      noise2(x * 0.035, z * 0.035, 31) > (x < -46 && z > 70 ? -0.55 : 0.02) &&
      L.openGround(x, z) &&
      slopeAt(b, x, z) < 0.75,
  });
  for (const p of spots) {
    const zone = leafAt(p.x, p.z);
    const deep = noise2(p.x * 0.035, p.z * 0.035, 31) > 0.34;
    if (deep && p.r > 0.75 && L.roadDist(p.x, p.z) > 15) {
      put(b, giants[zone], { x: p.x, z: p.z, ry: p.ry, s: p.s, dy: -0.4 });
      trunk(b, p.x, p.z, 0.9, 5);
      continue;
    }
    const m = p.r < 0.12 ? frost[Math.floor(p.r * 25) % 3] : kinds[zone][Math.floor(p.r * 97) % 5];
    put(b, m, { x: p.x, z: p.z, ry: p.ry, s: p.s, dy: -0.25 });
    trunk(b, p.x, p.z, 0.45, 3);
  }
}
/** 가장자리와 산줄기를 장식하는 얼음 기둥 무리 */
function crystals(b, R) {
  const big = [1, 2, 3].map((s) => shardCluster(9, 7, s, 0x6f9fe4, 0xe4f6ff));
  for (let i = 0; i < 26; i++) {
    const x = -156 + i * 12.5 + R.range(-3, 3);
    if (Math.abs(x) < 9 || (x < -70 && x > -146)) continue;
    const side = i % 2 ? 1 : -1;
    const z = L.ridgeZ(x) + side * R.range(8.5, 10.5);
    if (L.dist(x, z, L.SCOOTER) < 38) continue; // 스쿠터 길은 비운다
    put(b, big[i % 3], { x, z, ry: R() * 6, s: R.range(0.5, 1.1), dy: -1.2 });
  }
}
function littleThings(b) {
  const rock = LP.rock(1, 0x9d97d6, { flat: 0.6, seed: 2, top: C.snow });
  const far = (x, z, y) => y > 0.6 && L.openGround(x, z);
  const area = [-158, -186, 158, 156];
  b.scatter(rock, b.randomPoints(area, 230, { seed: 60, minDist: 7, scale: [0.4, 1.6], ok: far }), { far: 78 });
  // 눈더미: 넓은 눈밭에 부드러운 그늘을 만든다
  const drift = LP.paint(LP.ico(1, 1, C.snow).scale(1.7, 0.42, 1.1), 0xd9dcf6, { top: 0xf6f7ff, jitter: 0.03 });
  const soft = (x, z, y) => far(x, z, y) && slopeAt(b, x, z) < 0.3;
  b.scatter(drift, b.randomPoints(area, 190, { seed: 71, minDist: 6, scale: [0.6, 2], ok: soft }), { far: 78 });
}
export function nature(b, R) {
  pines(b);
  crystals(b, R);
  littleThings(b);
}
