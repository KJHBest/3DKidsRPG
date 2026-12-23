// 구경하고 손 흔드는 작은 슬라임. 몸은 흰색이라 tint 로 색을 입힌다
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';

export const PEEP_TINTS = [0xff9ac0, 0x8fe0ff, 0xffd670, 0xa6f0a0, 0xd0b0ff, 0xffb48a];
export function peep() {
  const s = LP.paint(new THREE.SphereGeometry(0.62, 10, 6, 0, Math.PI * 2, 0, 1.9), 0xffffff, { jitter: 0.02 });
  return LP.merge([
    s.scale(1, 0.92, 1).translate(0, 0.2, 0),
    ...[-1, 1].flatMap((d) => [
      LP.ico(0.09, 0, 0x2a2350).translate(d * 0.2, 0.34, 0.56),
      LP.ico(0.08, 0, 0xff8fb0).translate(d * 0.38, 0.18, 0.5),
    ]),
  ]);
}
