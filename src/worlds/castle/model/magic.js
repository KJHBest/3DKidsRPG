// 마법사 탑과 그림 나라: 고깔 탑, 가마솥, 크레용, 떠도는 책
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { C } from './masonry.js';
import { tower } from './towers.js';

const { box, cyl, cone, ico, place, merge, bevelBox } = LP;

/** 비스듬히 꺾인 커다란 고깔모자를 쓴 탑. {std, glow}. r 몸통, h 몸통 높이 */
export function wizardTower(r = 6.4, h = 26) {
  const base = tower({
    r,
    h,
    n: 14,
    rt: r * 0.8,
    bottom: -3,
    bh: 1.6,
    seed: 12,
    belt: true,
    roof: null,
    windows: [
      [0, h * 0.34, 1.6],
      [0.9, h * 0.62, 1.5],
      [-0.8, h * 0.62, 1.5],
      [0.2, h * 0.84, 1.8],
    ],
  });
  const out = base.isBufferGeometry ? { std: base } : { ...base };
  // 모자: 고리마다 조금씩 옆으로 밀려 끝이 휜다
  const rows = 9;
  const n = 14;
  const hat = [];
  const at = (i) => {
    const t = i / rows;
    return { r: r * 1.42 * (1 - t) ** 1.15 + 0.12, y: h - 0.6 + t * r * 3.5 - t ** 6 * 3, x: t ** 2.4 * r * 1.7 };
  };
  const pos = [];
  const col = [];
  const a = new THREE.Color(0x4a2f9e);
  const b = new THREE.Color(0x8a5ae0);
  const g = new THREE.Color(C.gold);
  for (let i = 0; i < rows; i++) {
    const p = at(i);
    const q = at(i + 1);
    for (let j = 0; j < n; j++) {
      const v = (o, k) => [o.x + Math.cos((k / n) * 6.283) * o.r, o.y, Math.sin((k / n) * 6.283) * o.r];
      pos.push(...v(p, j), ...v(q, j), ...v(q, j + 1), ...v(p, j), ...v(q, j + 1), ...v(p, j + 1));
      const c = i === 1 ? g : (i + j) % 2 ? a : b;
      for (let k = 0; k < 6; k++) col.push(c.r, c.g, c.b);
    }
  }
  const cone1 = new THREE.BufferGeometry();
  cone1.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  cone1.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  cone1.computeVertexNormals();
  hat.push(cone1);
  hat.push(LP.paint(new THREE.CylinderGeometry(r * 1.42, r * 0.8, 1.2, n), 0x3a2480).translate(0, h - 1.1, 0));
  const tip = at(rows);
  const parts = [out.std, ...hat];
  // 허공의 발코니와 받침
  parts.push(cyl(r * 1.02, r * 0.8, 0.8, 14, C.trim).translate(0, h * 0.5, 0));
  out.std = merge(parts);
  const star = [ico(0.9, 0, 0xffe27a, { top: 0xffffff }).translate(tip.x + 0.3, tip.y - 0.5, 0)];
  for (let i = 0; i < 9; i++) {
    const k = at(2 + (i % 5));
    const an = i * 2.4;
    star.push(ico(0.34, 0, 0xfff0b0).translate(k.x + Math.cos(an) * (k.r + 0.1), k.y, Math.sin(an) * (k.r + 0.1)));
  }
  out.glow = out.glow ? merge([out.glow, ...star]) : merge(star);
  return out;
}
/** 보글보글 가마솥 {std, glow} */
export function cauldron() {
  const pot = LP.paint(new THREE.SphereGeometry(1.5, 12, 7, 0, 6.283, 0.7, 2.2), 0x3a3470, { top: 0x7a70c0 });
  const std = [
    pot.translate(0, 1.5, 0),
    LP.torus(1.02, 0.18, 5, 14, C.gold)
      .rotateX(Math.PI / 2)
      .translate(0, 2.6, 0),
  ];
  for (let i = 0; i < 3; i++)
    std.push(cyl(0.16, 0.2, 0.7, 6, C.gold).translate(Math.cos(i * 2.09) * 0.9, 0, Math.sin(i * 2.09) * 0.9));
  const glow = [cyl(1, 1, 0.1, 12, 0x8affc0).translate(0, 2.5, 0)];
  for (let i = 0; i < 4; i++)
    glow.push(ico(0.2 + (i % 2) * 0.12, 1, 0xc8ffe0).translate(Math.cos(i * 1.7) * 0.5, 2.7, Math.sin(i * 1.7) * 0.5));
  return { std: merge(std), glow: merge(glow) };
}
/** 바닥에 꽂힌 크레용. 윗면 y=h 가 평평하다 */
export function crayon(h = 3, color = 0xff7a8a, r = 1.4) {
  return merge([
    cyl(r, r, h, 12, color, { top: 0xffffff, topMix: 0.2 }),
    cyl(r + 0.06, r + 0.06, h * 0.34, 12, 0xfff6e4).translate(0, h * 0.3, 0),
    cyl(r + 0.1, r + 0.1, 0.22, 12, 0x5a4a7a).translate(0, h * 0.34, 0),
    cyl(r + 0.1, r + 0.1, 0.22, 12, 0x5a4a7a).translate(0, h * 0.58, 0),
    cyl(r * 0.86, r, 0.16, 12, color).translate(0, h - 0.02, 0),
  ]);
}
/** 몽땅 연필 나무: 연두색 솜사탕 잎 */
export function doodleTree(h = 4, leaf = 0x6fdc8a) {
  return merge([
    cyl(0.32, 0.4, h * 0.6, 6, 0xffc04a),
    cone(0.42, 0.6, 6, 0xffe6c0).translate(0, h * 0.6, 0),
    ico(h * 0.34, 1, leaf, { top: 0xf0ffb0 }).translate(0, h * 0.86, 0),
    ico(h * 0.24, 1, leaf, { top: 0xf0ffb0, seed: 3 }).translate(h * 0.24, h * 0.66, 0.2),
    ico(h * 0.2, 1, leaf, { top: 0xf0ffb0, seed: 5 }).translate(-h * 0.24, h * 0.7, 0),
  ]);
}
/** 날개처럼 펼쳐져 나는 책 */
export function flyingBook(cover = 0x9a6ae0) {
  const leaf = (s) =>
    merge([
      place(bevelBox(1.1, 0.12, 1.5, 0.04, cover), { x: s * 0.52, rz: s * 0.42, y: 0.2 }),
      place(box(0.98, 0.16, 1.36, 0xfff6de), { x: s * 0.5, rz: s * 0.42, y: 0.3 }),
    ]);
  return merge([leaf(-1), leaf(1), box(0.14, 0.14, 1.5, C.gold).translate(0, 0, 0)]);
}
/** 낮은 책꽂이(장식) */
export function smallShelf(seed = 1) {
  const R = LP.rng(seed);
  const parts = [bevelBox(4, 3.4, 0.3, 0.05, 0x553a68).translate(0, 0, -0.5)];
  for (const s of [-1, 1]) parts.push(bevelBox(0.3, 3.6, 1.2, 0.05, 0x7a4f7e).translate(s * 2, 0, 0));
  for (let j = 0; j < 3; j++) {
    parts.push(box(4, 0.2, 1.2, 0x7a4f7e).translate(0, j * 1.5, 0));
    for (let i = 0; i < 7 && j < 2; i++) {
      const h = R.range(0.8, 1.15);
      parts.push(
        box(0.42, h, 0.8, R.pick([0xe0567a, 0xf2a63c, 0x4fb488, 0x4a90e2, 0x9a6ae0])).translate(
          -1.6 + i * 0.52,
          j * 1.5 + 0.2,
          0,
        ),
      );
    }
  }
  return merge(parts);
}
