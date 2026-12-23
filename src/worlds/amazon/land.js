// 땅을 세운다: 지형, 동굴 지붕, 물, 보이지 않는 울타리, 먼 산
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import * as L from './layout.js';
import * as K from './paint.js';
import { geoFrom, lathe } from './shape.js';

const { noise2, smooth, lerp } = LP;

export function buildLand(b) {
  b.terrain({
    x: 0,
    z: 7.5,
    w: 372,
    d: 405,
    seg: 3,
    height: L.height,
    color: K.color,
    jitter: 0.05,
    seed: 4,
    paint: K.PAINT,
  });
  roof(b);
  water(b);
  fence(b);
  backdrop(b);
}

/** 동굴 지붕: 위는 고원과 이어지는 땅, 아래는 보랏빛 바위 천장 */
function roof(b) {
  const spec = { x: 6, z: -72, w: 54, d: 30, seg: 3 };
  b.terrain({
    ...spec,
    height: (x, z) => (L.roofed(x, z) ? L.rough(x, z) : null),
    color: K.color,
    seed: 5,
    paint: K.PAINT.slice(3, 4),
  });
  const x0 = spec.x - spec.w / 2;
  const z0 = spec.z - spec.d / 2;
  const S = 3;
  const cell = (i, j) => [0, 1].every((u) => [0, 1].every((v) => L.roofed(x0 + (i + u) * S, z0 + (j + v) * S)));
  const up = (x, z) => L.rough(x, z);
  const down = L.ceiling;
  const under = [];
  const side = [];
  for (let j = 0; j < spec.d / S; j++) {
    for (let i = 0; i < spec.w / S; i++) {
      if (!cell(i, j)) continue;
      const [xa, xb, za, zb] = [x0 + i * S, x0 + (i + 1) * S, z0 + j * S, z0 + (j + 1) * S];
      const p = (x, z) => [x, down(x, z), z];
      const t = (x, z) => [x, up(x, z), z];
      under.push(...p(xa, za), ...p(xb, za), ...p(xa, zb), ...p(xb, za), ...p(xb, zb), ...p(xa, zb));
      const wall = (x1, z1, x2, z2) =>
        side.push(...t(x1, z1), ...t(x2, z2), ...p(x1, z1), ...t(x2, z2), ...p(x2, z2), ...p(x1, z1));
      if (!cell(i, j - 1)) wall(xa, za, xb, za);
      if (!cell(i, j + 1)) wall(xb, zb, xa, zb);
      if (!cell(i - 1, j)) wall(xa, zb, xa, za);
      if (!cell(i + 1, j)) wall(xb, za, xb, zb);
    }
  }
  b.add(LP.paint(geoFrom(under), 0x9a7fc0, { jitter: 0.12 }), { cast: true });
  b.add(LP.paint(geoFrom(side), 0xb27862, { top: 0x8fcf6a, topMix: 0.9, jitter: 0.1 }), { cast: true });
}

function water(b) {
  const look = { type: 'water', shallow: 0x7df0d6, deep: 0x1f9fae, foam: 0xffffff, opacity: 0.88, wave: 0.05 };
  b.liquid({ ...look, x: 0, z: 74, w: 372, d: 272, y: 0, flow: [0.12, 0.3], seg: 4 });
  b.liquid({ ...look, x: 0, z: -68, w: 20, d: 23, y: L.TOP - 0.4, flow: [0, 0.6], seg: 1.5 });
}

/** 숲 끝에서 더 나가지 못하게 */
function fence(b) {
  const { EDGE } = L;
  const h = 90;
  b.wall(-EDGE, -10, 0, 2, h, 400);
  b.wall(EDGE, -10, 0, 2, h, 400);
  b.wall(0, -10, -181, 330, h, 2);
  b.wall(0, -10, 186, 330, h, 2);
  b.wall(0, -10, 206, 330, h, 2); // 강 건너 숲에 내려도 땅끝으로는 못 간다
}

// ───────────────── 먼 풍경 ─────────────────
const HAZE = new THREE.Color(0xb8e0f0);
const haze = (hex, k) => new THREE.Color(hex).lerp(HAZE, k).getHex();
/** 꼭대기가 평평한 탁자 산과 실 같은 폭포 */
function tepui(o) {
  const { r, h, seed, k } = o;
  const body = lathe(
    [
      [r * 1.55, -4],
      [r * 1.25, h * 0.3],
      [r * 1.02, h * 0.42],
      [r * 0.96, h * 0.7],
      [r * 0.92, h * 0.97],
      [r * 0.8, h],
      [0.01, h * 1.03],
    ],
    15,
    haze(0x4fa878, k),
    { wobble: 0.24, seed, jitter: 0.07, top: haze(0xd99a86, k), up: haze(0x8fd07a, k), upLimit: 0.75 },
  );
  const parts = [body];
  const R = LP.rng(seed);
  for (let i = 0; i < 3; i++) {
    const a = o.face + (i - 1) * 0.5 + R.range(-0.15, 0.15);
    const len = h * R.range(0.45, 0.62);
    const fall = LP.box(r * R.range(0.05, 0.11), len, 0.4, haze(0xffffff, k * 0.4), { jitter: 0.02 });
    parts.push(LP.place(fall, { x: Math.sin(a) * r * 1.04, y: h * 0.97 - len, z: Math.cos(a) * r * 1.04, ry: a }));
  }
  return LP.merge(parts);
}
function backdrop(b) {
  const far = { mat: 'cloud', collide: false, cast: false, far: true };
  const list = [
    [-60, -390, 62, 128, 0.42],
    [96, -350, 44, 92, 0.36],
    [-220, -300, 50, 104, 0.45],
    [250, -250, 60, 118, 0.48],
    [-330, -80, 70, 110, 0.5],
    [335, -20, 56, 88, 0.5],
    [-300, 170, 48, 74, 0.5],
    [290, 210, 60, 98, 0.52],
    [-120, 360, 58, 84, 0.55],
    [90, 390, 46, 66, 0.55],
  ];
  list.forEach(([x, z, r, h, k], i) => {
    b.add(LP.place(tepui({ r, h, seed: i + 2, k, face: Math.atan2(-x, -z) }), { x, z, ry: 0 }), far);
  });
  b.add(canopySea(), far);
}
/** 땅 밖으로 끝없이 이어지는 나무 바다 */
function canopySea() {
  const S = 15;
  const v = [];
  const at = (i, j) => {
    const x = i * S + (j % 2) * S * 0.5;
    const z = j * S + 7;
    const out = Math.max(Math.abs(x) - 186, -195 - z, z - 210);
    const bump = Math.abs(noise2(i * 0.9, j * 0.9, 5)) * 13 + noise2(i * 0.21, j * 0.21, 8) * 8;
    return [x, lerp(6, 15 + bump, smooth(-8, 26, out)), z];
  };
  const inside = (p) => Math.abs(p[0]) < 180 && p[2] > -189 && p[2] < 204;
  for (let j = -28; j < 29; j++) {
    for (let i = -28; i < 28; i++) {
      const [a, e, c, d] = [at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)];
      for (const t of [
        [a, c, e],
        [e, c, d],
      ])
        if (!t.every(inside)) v.push(...t[0], ...t[1], ...t[2]);
    }
  }
  return LP.paint(geoFrom(v), haze(0x2f9468, 0.25), { top: haze(0x8fd67a, 0.35), topMix: 0.9, jitter: 0.12 });
}
