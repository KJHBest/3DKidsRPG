// 무도회장과 성벽 장식: 파이프 오르간, 달 샹들리에, 포탄 더미, 별 전망대
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { C } from './masonry.js';

const { box, cyl, cone, ico, place, merge, bevelBox } = LP;

/** 은빛 파이프가 물결처럼 늘어선 오르간 */
export function organ() {
  const parts = [bevelBox(14, 3, 2.6, 0.12, 0xb05a8a), bevelBox(14.6, 0.4, 3, 0.08, C.gold).translate(0, 3, 0)];
  for (let i = 0; i < 17; i++) {
    const u = (i - 8) / 8;
    const h = 4.4 + Math.cos(u * 4.2) * 1.6 + (1 - Math.abs(u)) * 3.4;
    const x = u * 6.4;
    parts.push(
      cyl(0.34, 0.34, h, 8, i % 2 ? 0xf4ecff : 0xffe08a, { top: 0xffffff, topMix: 0.3 }).translate(x, 3.4, 0.2),
    );
    parts.push(cone(0.34, 0.5, 8, C.gold).translate(x, 3.4 + h, 0.2));
    parts.push(box(0.4, 0.24, 0.1, 0x5a3a6a).translate(x, 4.2, 0.55));
  }
  for (const s of [-1, 1])
    parts.push(
      bevelBox(1, 9, 1.8, 0.1, 0xb05a8a).translate(s * 7.2, 0, 0),
      ico(0.7, 1, C.goldLt).translate(s * 7.2, 9.5, 0),
    );
  parts.push(box(5, 0.24, 1, 0xffffff).translate(0, 2.2, 1.6));
  for (let i = 0; i < 9; i++) parts.push(box(0.26, 0.16, 0.6, 0x3a2f5a).translate(-2 + i * 0.5, 2.44, 1.4));
  return merge(parts);
}
/** 초승달과 별이 도는 샹들리에 (glow 재질). 가운데가 원점 */
export function moonChandelier(r = 5) {
  const parts = [
    LP.torus(r, 0.16, 5, 32, 0xffd87a).rotateX(Math.PI / 2),
    LP.torus(r * 0.56, 0.13, 5, 24, 0xffd87a)
      .rotateX(Math.PI / 2)
      .translate(0, 1.6, 0),
  ];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.283;
    parts.push(cone(0.26, 0.9, 5, 0xfff4c8).translate(Math.cos(a) * r, 0.1, Math.sin(a) * r));
    parts.push(place(cone(0.2, 0.9, 4, 0xc8dcff), { x: Math.cos(a) * r, y: -0.1, z: Math.sin(a) * r, rx: Math.PI }));
  }
  const moon = new THREE.Shape();
  moon.absarc(0, 0, 1.9, 0.6, 5.7, false);
  moon.absarc(0.8, 0, 1.45, 5.35, 0.94, true);
  parts.push(
    LP.paint(new THREE.ExtrudeGeometry(moon, { depth: 0.5, bevelEnabled: false, curveSegments: 8 }), 0xfff0b0, {
      top: 0xffffff,
    }).translate(-0.2, 0.6, -0.25),
  );
  return merge(parts);
}
export function cannonballs() {
  const at = [
    [-0.7, 0.45, 0.4],
    [0.7, 0.45, 0.4],
    [0, 0.45, -0.7],
    [0, 1.45, 0],
  ];
  return merge(at.map(([x, y, z], i) => ico(0.68, 1, 0x5a62a8, { top: 0xa8b0f0, seed: i }).translate(x, y + 0.2, z)));
}
/** 언덕 꼭대기의 별 바라보기 망원경 */
export function telescope(s = 1) {
  const tube = merge([
    cyl(0.62, 0.8, 4.2, 10, 0x6a5ad0, { top: 0xb0a4ff }),
    cyl(0.9, 0.9, 0.5, 12, C.gold).translate(0, 4, 0),
    cyl(0.72, 0.72, 0.3, 12, C.gold).translate(0, 1.6, 0),
    cyl(0.4, 0.46, 0.9, 8, C.gold).translate(0, -0.9, 0),
  ]).rotateX(-0.9);
  return merge([tube.translate(0, 2.6, 0), cyl(0.3, 0.5, 2.6, 8, C.gold), cyl(1, 1.3, 0.4, 10, C.trim)]).scale(s, s, s);
}
/** 불꽃 상자와 로켓 더미 */
export function rocketPile() {
  const parts = [bevelBox(2.2, 1.1, 1.5, 0.08, 0xb06a5a)];
  const cs = [0xff6b8a, 0x6fc8ff, 0xffd45c, 0x9a7cff, 0x7fdc8a];
  for (let i = 0; i < 5; i++) {
    const r = merge([
      cyl(0.2, 0.2, 1.2, 7, cs[i]),
      cone(0.3, 0.5, 7, 0xffffff).translate(0, 1.2, 0),
      cyl(0.21, 0.21, 0.16, 7, 0xffffff).translate(0, 0.4, 0),
    ]);
    parts.push(place(r, { x: -0.8 + i * 0.4, y: 0.8, z: (i % 2) * 0.4 - 0.2, rz: (i - 2) * -0.16 }));
  }
  return merge(parts);
}
/** 분홍 장미 기둥 문양 부채꼴 벽(무도회장 뒤) */
export function shellWall(r = 5, n = 9) {
  const parts = [];
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI;
    parts.push(
      place(bevelBox(r * 0.36, r, 0.5, 0.1, i % 2 ? 0xffc8de : 0xfff0f6), {
        x: Math.cos(a) * 0.4,
        y: Math.sin(a) * 0.4,
        rz: a - Math.PI / 2,
      }),
    );
    parts.push(ico(0.42, 1, C.gold).translate(Math.cos(a) * (r + 0.5), Math.sin(a) * (r + 0.5), 0));
  }
  return merge(parts);
}
