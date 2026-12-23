// 삐뚤빼뚤 유령 저택 모양 (앞 +Z, 바닥 y=0)
import { LatheGeometry, Vector2 } from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { frame, pane, range } from './shapes.js';

const { place, merge, cyl, cone, ico, bevelBox, box, extrude } = LP;
const WALL = 0x8d78c8;
const WALL2 = 0xa58ad8;
const ROOF = 0x4a3f94;
const TRIM = 0xe8d4f6;
const WARM = 0xffb648;
const TEAL = 0x7dffe0;

/** 휘어진 마녀 모자 지붕 */
function hat(r, h, lean, color = ROOF) {
  const n = 5;
  const parts = [];
  let x = 0;
  for (let i = 0; i < n; i++) {
    const k = i / n;
    const r0 = r * (1 - k) ** 1.15;
    const r1 = r * (1 - (i + 1) / n) ** 1.15;
    parts.push(place(cyl(Math.max(0.02, r1), r0, h / n + 0.05, 8, color), { x, y: k * h, rz: -lean * k }));
    x += lean * k * (h / n) * 1.1;
  }
  parts.push(ico(0.35, 0, 0xffd257).translate(x + lean * 0.5, h + 0.2, 0));
  return merge(parts);
}

/** 반환 {std, glow(불 켜진 창), dark(꺼진 창), boxes: 충돌} */
export function mansion() {
  const std = [];
  const glow = [];
  const dark = [];
  const boxes = [];
  const win = (w, h, at, c = WARM) => {
    std.push(frame(w, h, TRIM, at));
    const s = Math.sin(at.ry ?? 0);
    const k = Math.cos(at.ry ?? 0);
    const g = { ...at, x: (at.x ?? 0) + s * 0.15, z: at.z + k * 0.15 };
    glow.push(pane(w, h, c, g));
    dark.push(pane(w, h, 0x54488f, g));
    std.push(
      box(0.12, h, 0.08, TRIM)
        .rotateY(at.ry ?? 0)
        .translate(g.x + s * 0.04, at.y, g.z + k * 0.04),
      box(w, 0.12, 0.08, TRIM)
        .rotateY(at.ry ?? 0)
        .translate(g.x + s * 0.04, at.y + h * 0.45, g.z + k * 0.04),
    );
  };
  const block = (w, h, d, x, z, c, rz = 0, y = 0) => {
    std.push(
      place(bevelBox(w, h, d, 0.12, c, { top: 0xb9a0e6 }), { x, y, z, rz }),
      place(box(w + 0.5, 0.45, d + 0.5, TRIM), { x: x - rz * h, y: y + h - 0.2, z, rz }),
    );
    boxes.push(place(box(w, h, d, 0), { x, y, z }));
  };
  // 돌 기단과 현관 계단
  std.push(bevelBox(19, 0.9, 13, 0.2, 0x6f64a8), bevelBox(7, 0.6, 3, 0.1, 0x8a7dc4).translate(0, 0, 7.4));
  boxes.push(box(19, 0.9, 13, 0));
  block(11, 7.4, 9, 0, 0, WALL, 0.02, 0.8);
  block(7, 5.4, 7.6, 1.2, -0.3, WALL2, -0.05, 8);
  block(6, 5.6, 7, -7.4, 0.6, WALL2, 0.03, 0.8);
  // 가운데 박공지붕과 굴뚝
  std.push(
    place(
      extrude(
        [
          [-4.6, 0],
          [4.6, 0],
          [0.8, 5.4],
          [0.2, 5.4],
        ],
        8.6,
        ROOF,
        { bevel: 0.12 },
      ),
      { x: 1.5, y: 13.3, z: -0.3, rz: -0.05 },
    ),
  );
  std.push(
    place(bevelBox(1.3, 4.2, 1.3, 0.1, 0x7a5aa8), { x: 4.6, y: 13.6, z: -1.8, rz: -0.14 }),
    place(box(1.8, 0.4, 1.8, TRIM), { x: 5.15, y: 17.6, z: -1.8, rz: -0.14 }),
  );
  std.push(
    place(
      extrude(
        [
          [-3.8, 0],
          [3.8, 0],
          [0, 3],
        ],
        7.6,
        ROOF,
        { bevel: 0.1 },
      ),
      { x: -7.4, y: 6.4, z: 0.6 },
    ),
  );
  // 기우뚱한 높은 탑
  std.push(
    place(cyl(2.5, 2.9, 14, 9, WALL, { top: 0xb9a0e6 }), { x: 7.9, y: 0.8, z: 1.8, rz: -0.05 }),
    place(cyl(3.1, 2.7, 0.8, 9, TRIM), { x: 8.6, y: 14.4, z: 1.8, rz: -0.05 }),
  );
  std.push(place(hat(3.8, 8.4, 0.42), { x: 8.7, y: 15, z: 1.8 }));
  boxes.push(cyl(2.6, 2.9, 16, 8, 0).translate(8.1, 0.8, 1.8));
  // 작은 왼쪽 탑
  std.push(
    place(cyl(1.5, 1.8, 4.6, 8, WALL), { x: -4.6, y: 8, z: 2.4, rz: 0.07 }),
    place(hat(2.5, 5, -0.36, 0x5b4aa8), { x: -4.9, y: 12.4, z: 2.4 }),
  );
  boxes.push(cyl(1.7, 1.9, 6, 8, 0).translate(-4.7, 8, 2.4));
  // 현관
  std.push(
    place(
      extrude(
        [
          [-3, 0],
          [3, 0],
          [0, 2.2],
        ],
        2.8,
        ROOF,
        { bevel: 0.1 },
      ),
      { y: 5, z: 5.7 },
    ),
    ...[-2.3, 2.3].map((x) => cyl(0.2, 0.26, 4.4, 6, TRIM).translate(x, 0.8, 6.7)),
  );
  win(2.4, 3.6, { y: 0.9, z: 4.55 }, 0xff8f4a);
  win(1.3, 2.2, { x: -3.7, y: 3.2, z: 4.55 });
  win(1.3, 2.2, { x: 3.7, y: 3.2, z: 4.55 });
  win(1.4, 2.4, { x: -0.6, y: 9.2, z: 3.55 }, TEAL);
  win(1.4, 2.4, { x: 2.5, y: 9.2, z: 3.55 }, TEAL);
  win(1.3, 2, { x: -7.4, y: 2.4, z: 4.15 });
  win(1.2, 1.6, { x: 1.3, y: 14.1, z: 4.1 });
  win(1.2, 2, { x: 7.9, y: 4.4, z: 4.6 });
  win(1.2, 2, { x: 8.3, y: 10, z: 4.35 }, TEAL);
  // 난간과 첨탑 울타리
  range(7, (i) => std.push(cone(0.18, 0.7, 4, TRIM).translate(-9.6 + i * 0.75, 9.6, 4.3)));
  return { std: merge(std), glow: merge(glow), dark: merge(dark), boxes: merge(boxes) };
}

/** 호박등. 반환 {std, glow} */
export function pumpkin(r = 1) {
  const std = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    std.push(
      ico(r * 0.62, 1, 0xf5893a, { top: 0xffb35e })
        .scale(0.8, 1.1, 0.8)
        .translate(Math.sin(a) * r * 0.46, r * 0.62, Math.cos(a) * r * 0.46),
    );
  }
  std.push(place(cyl(0.1 * r, 0.17 * r, 0.6 * r, 5, 0x5a9a5c), { y: r * 1.2, rz: 0.3 }));
  const eye = (x) =>
    extrude(
      [
        [-0.17 * r, 0],
        [0.17 * r, 0],
        [0, 0.3 * r],
      ],
      0.1,
      0xfff0a0,
    ).translate(x, r * 0.72, r * 0.95);
  const glow = [
    eye(-0.3 * r),
    eye(0.3 * r),
    extrude(
      [
        [-0.42, 0.16],
        [-0.14, 0],
        [0, 0.08],
        [0.14, 0],
        [0.42, 0.16],
        [0.24, -0.16],
        [-0.24, -0.16],
      ].map(([x, y]) => [x * r, y * r]),
      0.1,
      0xfff0a0,
    ).translate(0, r * 0.46, r * 0.98),
  ];
  return { std: merge(std), glow: merge(glow) };
}

/** 귀여운 유령: 몸이 원점 위에 뜬다 */
export function ghostGeo(color = 0xf6f0ff, s = 1) {
  const pts = [
    [0.001, 1.75],
    [0.42, 1.64],
    [0.68, 1.34],
    [0.76, 0.95],
    [0.8, 0.45],
    [0.92, 0.12],
  ].reverse();
  const body = LP.paint(
    new LatheGeometry(
      pts.map(([x, y]) => new Vector2(x, y)),
      12,
    ),
    color,
    { top: 0xffffff, jitter: 0.02 },
  );
  const parts = [body];
  for (let i = 0; i < 6; i++)
    parts.push(ico(0.3, 1, color).translate(Math.sin(i * 1.047) * 0.66, 0.14, Math.cos(i * 1.047) * 0.66));
  for (const x of [-1, 1]) {
    parts.push(
      ico(0.12, 1, 0x2a2247)
        .scale(1, 1.4, 0.6)
        .translate(x * 0.25, 1.15, 0.7),
    );
    parts.push(
      ico(0.1, 0, 0xff9ab8)
        .scale(1, 0.6, 0.4)
        .translate(x * 0.45, 0.93, 0.68),
    );
    parts.push(ico(0.22, 1, color).translate(x * 0.86, 0.85, 0.25));
  }
  parts.push(ico(0.1, 1, 0x5a3a78).scale(1, 1.2, 0.5).translate(0, 0.86, 0.76));
  return LP.place(merge(parts), { s });
}
