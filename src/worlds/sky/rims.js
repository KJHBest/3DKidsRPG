// 섬 가장자리 지키기: 폭신한 구름 둔덕(뛰어넘을 수는 있다)과 반짝이는 별 기둥. 다리와 놀이기구 앞은 비운다.
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { BRIDGES, ISLES, rimPoint } from './map.js';
import { starGeo } from './shapes.js';

const TAU = Math.PI * 2;
const IN = 0.968; // 둔덕이 놓이는 자리(가장자리 반지름의 배율)
const HIGH = 0.8;
/** 비워 두는 자리 [x, z, 반지름]: 구름 징검돌, 역, 미끄럼틀, 열차, 별 계단 */
const OPEN = [
  [51, 127, 6],
  [90, 96, 6],
  [24, 66, 6],
  [124, 108, 6],
  [170, -46, 6],
  [119, -133, 6],
  [78, -70, 7],
  [-155, -64, 7],
  [153, 34, 7],
  [147, -27, 6],
  [27, -61, 6],
  [42, -8, 6],
  [-45, 42, 14],
  [-45, 26, 9],
  [0, -133, 5],
  [0, -152, 6],
  [93, 82, 4],
  [-44, 148, 5],
];
const NAMES = ['ranch', 'village', 'music', 'moon', 'whale', 'glass', 'observatory', 'candy', 'wish'];

/** 땅에 묻히는 아랫면은 버려서 삼각형을 아낀다 */
function above(list) {
  const g = LP.merge(list);
  const p = g.attributes.position;
  const keep = [];
  for (let i = 0; i < p.count; i += 3) if (Math.max(p.getY(i), p.getY(i + 1), p.getY(i + 2)) > 0.16) keep.push(i, i + 1, i + 2);
  const out = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(g.attributes)) {
    const v = [];
    for (const i of keep) for (let k = 0; k < a.itemSize; k++) v.push(a.array[i * a.itemSize + k]);
    out.setAttribute(name, new THREE.Float32BufferAttribute(v, a.itemSize));
  }
  return out;
}

export function cloudRims(b) {
  const gates = [...OPEN, ...BRIDGES.flatMap(([, from, to, o]) => [from, to].map(([x, z]) => [x, z, (o.w ?? 6) / 2 + 7]))];
  const free = (x, z, more = 0) => gates.every(([gx, gz, r]) => Math.hypot(x - gx, z - gz) > r + more);
  const puffs = [[], []];
  const posts = [];
  const wall = [];
  for (const id of NAMES) {
    const s = ISLES[id];
    const n = Math.round((TAU * Math.max(s.rx, s.rz)) / 2.5);
    let prev = null;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * TAU;
      const [x, z] = rimPoint(s, a, IN);
      const y = b.heightAt(x, z);
      const ok = y != null && free(x, z);
      if (!ok) {
        prev = null;
        continue;
      }
      const ry = -a + Math.PI / 2;
      if (i < n) {
        puffs[i % 2].push({ x, y: y - 0.12, z, ry, s: 0.92 + ((i * 7) % 5) * 0.07 });
        if (i % 3 === 0 && free(x, z, 1.5)) {
          const [px, pz] = rimPoint(s, a, IN - 1.5 / s.rx);
          posts.push({ x: px, y: b.heightAt(px, pz), z: pz, ry });
        }
      }
      if (prev) {
        const len = Math.hypot(x - prev[0], z - prev[2]) + 0.3;
        wall.push(
          new THREE.BoxGeometry(len, HIGH + 0.6, 0.9)
            .translate(0, HIGH / 2 - 0.3, 0)
            .rotateY(Math.atan2(-(z - prev[2]), x - prev[0]))
            .translate((x + prev[0]) / 2, Math.min(y, prev[1]), (z + prev[2]) / 2),
        );
      }
      prev = [x, y, z];
    }
  }
  b.level.physics.addWall(LP.merge(wall));
  const puff = (k) =>
    above([
      LP.ico(1, 1, 0xd9d6f6, { top: 0xffffff, topMix: 1, jitter: 0.02, seed: k }).scale(1.42, 0.86, 0.95),
      LP.ico(0.66, 0, 0xd9d6f6, { top: 0xffffff, topMix: 1, jitter: 0.02 }).scale(1.2, 0.95, 1).translate(k ? 0.8 : -0.7, 0.4, k ? 0.1 : -0.12),
    ]);
  puffs.forEach((pts, k) => b.scatter(puff(k), pts, { mat: 'cloud', far: 70 }));
  b.scatter(LP.merge([LP.cyl(0.09, 0.14, 1.05, 5, 0xfff0d2), LP.cyl(0.3, 0.3, 0.1, 6, 0xffcf5e)]), posts, { cast: false, far: 74 });
  b.scatter(starGeo(0.34, 0.14, 0xffe27a).translate(0, 1.42, 0), posts, { mat: 'glow', cast: false, far: 80 });
}
