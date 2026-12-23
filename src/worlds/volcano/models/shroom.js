// 불씨 버섯: 길가에 무리 지어 자라는 큰 버섯. 갓에 빛나는 점이 박혀 있다
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { lathe } from './base.js';

const TONES = [
  { cap: 0xe0567a, top: 0xffa07a, dot: 0xffe6a0 },
  { cap: 0x6a5ad0, top: 0xb79cf4, dot: 0x9ff0dc },
  { cap: 0x2fa8a4, top: 0x9ff0dc, dot: 0xfff2c0 },
];

/** 높이 h 짜리 버섯 하나. tone 0~2. 갓 지름은 높이의 0.9배쯤 */
export function emberShroom(h = 3, tone = 0, seed = 1) {
  const t = TONES[tone % 3];
  const R = LP.rng(seed);
  const r = h * R.range(0.42, 0.52);
  const lean = R.range(-0.12, 0.12);
  const stem = lathe(
    [
      [r * 0.34, 0],
      [r * 0.22, h * 0.3],
      [r * 0.2, h * 0.62],
      [r * 0.3, h * 0.72],
    ],
    8,
    0xf2dcd0,
    { jitter: 0.05 },
  );
  const cap = lathe(
    [
      [r * 0.24, h * 0.7],
      [r * 0.96, h * 0.62],
      [r, h * 0.7],
      [r * 0.8, h * 0.88],
      [r * 0.42, h * 0.99],
      [0.01, h * 1.02],
    ],
    11,
    t.cap,
    { top: t.top, jitter: 0.06 },
  );
  const parts = [stem, cap];
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4;
    const k = i ? 0.34 + (i % 3) * 0.2 : 0;
    const y = h * (k < 0.42 ? 1.01 - k * 0.05 : 0.99 - (k - 0.42) * 0.3);
    const dot = new THREE.IcosahedronGeometry(r * R.range(0.1, 0.17), 0).scale(1, 0.45, 1);
    parts.push(LP.paint(dot.translate(Math.sin(a) * k * r, y, Math.cos(a) * k * r), t.dot));
  }
  return LP.merge(parts).rotateZ(lean);
}
