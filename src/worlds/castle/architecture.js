// 성의 뼈대: 해자 쪽 성벽과 성문, 큰 성, 위층 옹벽, 모서리 탑
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import * as P from './parts.js';
import { HIGH, LOW, MID, STAGE } from './layout.js';

const { C } = P;
const ROSE = { color: C.roofRose, light: C.roofRoseLt };
const FAR = { far: true };

/** 탑 하나. y0 바닥, h 높이(바닥부터), roof 지붕 높이 */
export function spire(k, x, z, y0, r, h, roof, o = {}) {
  const geo = P.tower({
    r,
    h,
    n: o.n ?? 12,
    rt: o.rt ?? r * 0.94,
    bottom: o.bottom ?? -3,
    bh: o.bh ?? 1.7,
    seed: o.seed ?? Math.round(Math.abs(x * 3 + z)),
    belt: o.belt,
    windows: o.windows ?? [
      [0, h * 0.72, r / 4.2],
      [0.7, h * 0.45, r / 5],
      [-0.7, h * 0.45, r / 5],
    ],
    roof: roof ? { h: roof, rows: 6, ...(o.rose ? ROSE : {}) } : null,
  });
  const col = new THREE.CylinderGeometry(r * 1.02, r * 1.05, h + 6, 10).translate(0, h / 2 - 3, 0);
  k.put(geo, { x, y: y0, z, ry: o.ry ?? 0 }, { col, ...FAR });
  if (!roof) k.put(P.ringMerlons(r * 1.05, 14), { x, y: y0 + h, z }, { col: false, ...FAR });
}
/** 벽돌 벽 한 줄. x0→x1, 밑 y0, 윗면 y1 */
function run(k, x0, x1, z, y0, y1, o = {}) {
  const w = Math.abs(x1 - x0);
  const d = o.d ?? 2.4;
  const h = y1 - y0;
  const at = { x: (x0 + x1) / 2, y: y0, z };
  k.put(P.brickWall(w, h, d, { bw: 3, bh: 1.5, seed: Math.round(Math.abs(x0) + 3) }), at, {
    col: P.boxCol(w, h, d),
    ...FAR,
  });
  if (o.merlon !== false)
    k.put(P.merlons(w, { step: 2.6, d: 1 }), { ...at, y: y1, z: z + d / 2 - 0.6 }, { col: false, ...FAR });
}

/** 해자를 바라보는 앞 성벽과 쌍둥이 성문 탑 */
function front(b, k) {
  for (const s of [-1, 1]) {
    run(k, s * 16, s * 36, -10.4, -5, MID + 2.4);
    run(k, s * 36, s * 60, -10.4, -5, MID + 2.4);
    spire(k, s * 13, -12, LOW, 5.6, 19, 13, { bottom: -8, rose: true, belt: true });
    spire(k, s * 37, -10.5, MID, 4.2, 9, 9, { bottom: -15 });
    spire(k, s * 60, -11, MID, 5.4, 13, 12, { bottom: -15, rose: true });
    // 성문 안쪽 오르막의 옆벽
    const side = P.brickWall(24, 8.2, 1.6, { bw: 3, bh: 1.4, seed: 8 });
    k.put(side, { x: s * 8.3, y: LOW - 0.6, z: -24, ry: Math.PI / 2 }, { col: P.boxCol(24, 8.2, 1.6), ...FAR });
    k.cloth(P.banner(2.6, 7, s < 0 ? C.cloth : 0xc23f78), { x: s * 13, y: LOW + 13.5, z: -6.2 }, FAR);
    b.wall(s * 9.2, LOW, -11, 3, 20, 3);
  }
  // 성문 위 다리와 큰 문장
  const top = P.brickWall(18, 6.4, 5, { bw: 3, bh: 1.3, seed: 3 });
  k.put(top, { x: 0, y: LOW + 11, z: -13 }, { col: P.boxCol(18, 6.4, 5), ...FAR });
  k.put(P.merlons(17, { step: 2.4 }), { x: 0, y: LOW + 17.4, z: -10.8 }, { col: false, ...FAR });
  k.put(P.gateArch(11.5, 11), { x: 0, y: LOW, z: -10.6 }, { col: false, ...FAR });
  const rose = P.roseWindow(1.9);
  k.put(rose, { x: 0, y: LOW + 14, z: -10.3 }, { col: false, ...FAR });
  k.put(P.stairs(14, MID - LOW, 19, 16, 0xb7abd8), { x: 0, y: LOW - 0.12, z: -13.4 }, { col: false });
  for (let y = LOW; y <= LOW; y++) k.put(LP.bevelBox(12, 0.5, 4, 0.1, C.trim), { x: 0, y: LOW - 0.48, z: -12 });
}

/** 큰 성: 위층으로 오르는 문과 하늘을 찌르는 탑 */
function palace(b, k) {
  const z = -99;
  for (const s of [-1, 1]) {
    // 문 양옆 몸채
    const body = P.brickWall(16, 25, 17, { bw: 3.2, bh: 1.7, seed: 11 + s });
    k.put(body, { x: s * 16.4, y: 8, z: -105 }, { col: P.boxCol(16, 25, 17), ...FAR });
    k.put(P.merlons(16, { step: 2.6, h: 1.3, d: 1 }), { x: s * 16.4, y: 33, z: -97 }, { col: false, ...FAR });
    spire(k, s * 13.4, -95, MID, 5, 27, 15, { rose: true, belt: true });
    spire(k, s * 26, -101, MID, 5.4, 32, 18, { belt: true });
    run(k, s * 24, s * 40, z, 8, HIGH + 2.6, { d: 3 });
    run(k, s * 40, s * 60, z, 8, HIGH + 2.6, { d: 3 });
    spire(k, s * 41, z, MID, 4.6, 17, 11, { rose: true });
    spire(k, s * 60, z - 1, MID, 5.2, 21, 13);
    spire(k, s * 19, -112, HIGH, 3.6, 25, 13, { rose: true });
    for (const [dx, y] of [
      [-3.4, 16],
      [3.4, 16],
    ]) {
      const w = P.gothicWindow(1.5, 4.2);
      k.put(w, { x: s * 21.5 + dx * 0.5, y, z: -96.4 }, { col: false, ...FAR });
    }
    k.cloth(P.banner(3, 9, s < 0 ? 0xc23f78 : C.cloth), { x: s * 13.4, y: MID + 20, z: -89.6 }, FAR);
  }
  // 문 위를 가로지르는 몸채와 장미창, 가운데 큰 탑
  const over = P.brickWall(18, 13, 15, { bw: 3, bh: 1.6, seed: 5 });
  k.put(over, { x: 0, y: 26, z: -104 }, { col: P.boxCol(18, 13, 15), ...FAR });
  k.put(P.merlons(18, { step: 2.6, h: 1.3 }), { x: 0, y: 39, z: -97 }, { col: false, ...FAR });
  k.put(P.roseWindow(3.6), { x: 0, y: 32.6, z: -96.2 }, { col: false, ...FAR });
  spire(k, 0, -105, 39, 6.4, 20, 24, {
    bottom: 0,
    belt: true,
    windows: [
      [0, 13, 2.2],
      [0.8, 13, 1.8],
      [-0.8, 13, 1.8],
      [0, 5, 1.7],
    ],
  });
  k.put(P.gateArch(13, 14.5), { x: 0, y: MID, z: -91.6 }, { col: false, ...FAR });
  k.put(P.stairs(15, HIGH - MID, 22, 18, 0xb7abd8), { x: 0, y: MID - 0.12, z: -91 }, { col: false });
  for (const x of [-4, 0, 4]) k.flag(x * 0.9, -105 + Math.abs(x), { y: 59, h: 1, far: true, color: C.rose });
}

/** 자연 절벽 위·아래에 세운 외딴 탑과 투명벽 */
function edges(b, k) {
  // 위층으로 기어오르지 못하게(가운데 문만 열려 있다)
  for (const s of [-1, 1]) {
    b.wall(s * 92, 6, -103, 168, 44, 2);
    b.wall(s * 171, -4, -20, 4, 60, 380);
  }
  b.wall(0, -4, 184, 380, 50, 4);
  for (const [x, z, r, h, roof, rose] of [
    [-150, -14, 4.6, 12, 11, 1],
    [150, -14, 5, 14, 12, 0],
    [-156, -106, 6, 22, 15, 0],
    [156, -104, 5.4, 20, 14, 1],
    [-136, -190, 5.4, 15, 12, 1],
    [140, -192, 4.6, 12, 11, 0],
  ])
    spire(k, x, z, k.y(x, z) - 1, r, h, roof, { rose, bottom: -9 });
}

/** 달빛 무대: 둥근 벼랑을 감싼 벽돌과 난간 */
function stageRim(b, k) {
  const { x, z, y, r } = STAGE;
  const drum = P.drum(r + 0.9, y - HIGH + 0.2, { n: 36, bh: 1.6, top: false, seed: 9, bottom: -2 });
  // 땅은 벽돌 안쪽에서 끝나고, 바깥 테두리는 보이지 않는 원통이 받친다
  const core = new THREE.CylinderGeometry(r + 0.9, r + 0.9, 10, 40).translate(0, y - HIGH - 5, 0);
  k.put(drum, { x, y: HIGH, z }, { col: core, ...FAR });
  const n = 40;
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI * 2;
    const south = Math.abs(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2)));
    const north = Math.abs(Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2)));
    if (south < 0.16 || north < 0.36) continue;
    const at = { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, ry: Math.PI / 2 - a, y };
    k.put(P.balustrade((Math.PI * 2 * r) / n + 0.2), at, { col: P.boxCol(4.6, 1.3, 0.8) });
    b.wall(at.x, y - 9, at.z, 4.8, 34, 0.6, at.ry);
  }
  for (const s of [-1, 1]) b.wall(s * 12.5, y - 9, -184, 0.8, 34, 16);
}

export function buildCastle(b, k) {
  front(b, k);
  palace(b, k);
  edges(b, k);
  stageRim(b, k);
}
