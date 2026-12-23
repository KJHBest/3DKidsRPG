// 간헐천 들판 소품: 접시를 쌓은 석회 기둥, 로켓 꼭대기
import * as LP from '../../../gfx/lowpoly.js';
import { lathe } from './base.js';

/** 접시를 쌓은 듯한 석회 기둥. 윗면 y=h */
export function limeStack(h) {
  const parts = [];
  const n = Math.max(3, Math.round(h / 1.5));
  for (let i = 0; i < n; i++) {
    const y = (h * i) / n;
    const k = 1 - i / (n * 1.6);
    const r = (1.5 + h * 0.13) * k + 0.5;
    const d = h / n;
    const tone = [0xf2e2cc, 0xe8c8a8, 0xd8ece0][i % 3];
    const ring = lathe(
      [
        [r * 0.72, 0],
        [r * 0.86, d * 0.6],
        [r * 1.08, d * 0.72],
        [r * 1.05, d],
        [0.01, d],
      ],
      10,
      tone,
      { jitter: 0.06 },
    );
    parts.push(LP.place(ring, { y, ry: i * 0.4 }));
  }
  const top = (1.5 + h * 0.13) * (1 - (n - 1) / (n * 1.6)) + 0.4;
  parts.push(LP.cyl(top * 0.9, top * 0.9, 0.06, 10, 0x8fe6da).translate(0, h - 0.03, 0));
  return LP.merge(parts);
}

/** 물기둥 로켓 꼭대기: 물보라 왕관과 별 */
export function rocketTop() {
  const parts = [LP.cone(1.7, 3.2, 9, 0xff8a66, { top: 0xffd0a0 })];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    parts.push(
      LP.place(LP.ico(0.8, 1, 0xf4fffb), { x: Math.cos(a) * 1.8, y: 0.1 + (i % 2) * 0.4, z: Math.sin(a) * 1.8 }),
    );
  }
  parts.push(LP.place(LP.ico(0.5, 1, 0xffe066), { y: 3.4 }));
  return LP.merge(parts);
}
