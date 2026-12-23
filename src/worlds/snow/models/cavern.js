// 수정동굴의 둥근 천장: 눈 덮인 겉과 보랏빛 속, 두 겹. 한쪽에 문, 꼭대기에 하늘 구멍
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';

/**
 * o: { r(안쪽 반지름), h(안쪽 높이), door(문 방향 각도: atan2(z, x)), doorHalf(문 절반 각도), doorH, thick }
 * 반환 { inside, outside, solid }. 원점은 바닥 가운데
 */
export function cavern(o) {
  const N = 48;
  const ROWS = 11;
  const open = 0.2; // 꼭대기 구멍 (반지름 비율)
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const point = (i, j, grow) => {
    const a = o.door + ((i + 0.5) / N) * Math.PI * 2;
    const k = j / ROWS;
    const q = k * Math.acos(open);
    const rough = 1 + LP.noise2(Math.cos(a) * 3 + k * 4, Math.sin(a) * 3 + k * 2, 17) * (grow ? 0.09 : 0.06);
    const r = Math.max(open * 1, Math.cos(q) ** 0.8) * (o.r + grow) * rough;
    const y = -1.5 + Math.sin(q) ** 0.9 * (o.h + grow * 0.7 + 1.5) * (0.97 + 0.03 * rough);
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  };
  const isDoor = (i, j) => {
    const mid = ((i + 1) / N) * Math.PI * 2;
    const side = Math.abs(wrap(mid)) / o.doorHalf;
    if (side > 1) return false;
    return point(i, j + 1, 0)[1] < o.doorH * (1 - side * side * 0.45); // 위가 둥근 문
  };
  const skin = (grow, flip) => {
    const v = [];
    for (let j = 0; j < ROWS; j++) {
      for (let i = 0; i < N; i++) {
        if (isDoor(i, j)) continue;
        const [A, B, C, D] = [
          point(i, j, grow),
          point(i + 1, j, grow),
          point(i + 1, j + 1, grow),
          point(i, j + 1, grow),
        ];
        v.push(...(flip ? [...A, ...B, ...C, ...A, ...C, ...D] : [...A, ...C, ...B, ...A, ...D, ...C]));
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g.computeVertexNormals();
    return g;
  };
  /** 문틀과 하늘 구멍 둘레: 두 겹 사이를 메우는 띠 */
  const seams = () => {
    const v = [];
    const quad = (a, b) => {
      const [A, B, C, D] = [point(...a, 0), point(...b, 0), point(...b, o.thick), point(...a, o.thick)];
      v.push(...A, ...B, ...C, ...A, ...C, ...D, ...A, ...C, ...B, ...A, ...D, ...C);
    };
    for (let i = 0; i < N; i++) {
      quad([i, ROWS], [i + 1, ROWS]);
      for (let j = 0; j < ROWS; j++) {
        if (!isDoor(i, j)) continue;
        if (!isDoor(i, j + 1)) quad([i, j + 1], [i + 1, j + 1]);
        if (!isDoor(i - 1, j)) quad([i, j], [i, j + 1]);
        if (!isDoor(i + 1, j)) quad([i + 1, j], [i + 1, j + 1]);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g.computeVertexNormals();
    return g;
  };
  const inside = LP.paint(skin(0, true), 0x5a4cb4, { top: 0x8f74d8, jitter: 0.1 });
  const outside = LP.paint(skin(o.thick, false), 0x9b92d8, { top: 0xf0f2ff, topMix: 1, jitter: 0.05 });
  const rim = LP.paint(seams(), 0xa99bec, { jitter: 0.08 });
  return { inside, outside, rim };
}
