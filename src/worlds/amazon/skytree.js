// 하늘나무: 마을 한가운데 우뚝 선 거목. 줄기를 감는 나선길을 따라 세 개의 갑판에 오른다
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { P, TAU, blob, limb, surface } from './shape.js';
import { deck, hut, hutGlow } from './houses.js';
import { GLOW } from './kit.js';

export const TREE = { x: 0, z: 56, y: 4 };
const TURNS = 1.42;
const RISE = 14.4; // 한 바퀴에 오르는 높이
const R = 8.5;
const W = 4.4;
/** t: 바퀴 수. 남쪽(+Z)에서 시작해 동쪽으로 돈다 */
const angle = (t) => t * TAU;
export const rampAt = (t, r = R) => [
  TREE.x + Math.sin(angle(t)) * r,
  TREE.y + t * RISE,
  TREE.z + Math.cos(angle(t)) * r,
];
export const DECKS = [0.5, 1, TURNS].map((t) => {
  const [x, y, z] = rampAt(t, 14.8);
  return { t, x, y, z, a: angle(t) };
});

export function buildSkyTree(b) {
  trunk(b);
  ramp(b);
  DECKS.forEach((d, i) => {
    // 난간은 나선길 쪽만 비운다. deck()의 각도는 x=cos, z=sin
    const inward = Math.atan2(-Math.cos(d.a), -Math.sin(d.a));
    const look = deck(4.9, i + 1, [[inward, 0.95]]);
    b.prop(look, d, { far: i === 2 });
  });
  huts(b);
}
function trunk(b) {
  const H = 40;
  const ribs = (a, y) => {
    const flare = 1 + 0.55 * Math.exp(-y / 3.2);
    const groove = 1 + (0.07 + 0.16 * Math.exp(-y / 5)) * Math.sin(a * 5 + y * 0.05);
    return LP.lerp(5.9, 3.6, y / H) * flare * groove;
  };
  const skin = surface(
    20,
    14,
    (u, v) => {
      const y = v * H - 1;
      const r = ribs(u * TAU, Math.max(0, y));
      return [Math.cos(u * TAU) * r, y, Math.sin(u * TAU) * r];
    },
    0xa87452,
    { top: 0xd0a070, jitter: 0.09 },
  );
  const parts = [skin];
  const leaves = [];
  const leaf = [
    [0x3aa65c, 0xc8f07a],
    [0x2f9f5c, 0xaae86e],
    [0x52b85a, 0xe0f58a],
  ];
  const o = { sides: 7, seg: 6, top: 0xd0a070 };
  for (let i = 0; i < 9; i++) {
    const a = i * 0.698 + 0.3;
    const out = 12 + (i % 3) * 4;
    const y = 41 + (i % 3) * 4.5;
    const [x, z] = [Math.cos(a) * out, Math.sin(a) * out];
    parts.push(
      limb(
        [
          [0, 30 + (i % 3) * 2, 0],
          [x * 0.5, y - 6, z * 0.5],
          [x, y - 1, z],
        ],
        1.7,
        0.7,
        0xa87452,
        o,
      ),
    );
    leaves.push(blob(9 + (i % 2) * 1.6, x, y + 2, z, 0.52, ...leaf[i % 3], i + 1, 0.12));
  }
  leaves.push(blob(13, 0, 54, 0, 0.55, ...leaf[2], 21, 0.12), blob(9, 5, 61, -3, 0.5, ...leaf[0], 22, 0.12));
  const at = { x: TREE.x, y: TREE.y, z: TREE.z };
  b.prop(LP.merge(parts), at, { collide: false, far: true });
  b.prop(LP.merge(leaves), at, { mat: 'foliage', collide: false, far: true, sway: 0.03 });
  b.level.physics.addStatic(new THREE.CylinderGeometry(4.4, 6.2, H, 14).translate(TREE.x, TREE.y + H / 2 - 1, TREE.z));
}
/** 줄기를 감아 오르는 널빤지 길 */
function ramp(b) {
  const parts = [];
  const strip = [];
  const N = 78;
  const edge = (t, r) => rampAt(t, r);
  for (let i = 0; i < N; i++) {
    const [t0, t1] = [(i / N) * TURNS, ((i + 1) / N) * TURNS];
    const [a, c, d, e] = [
      edge(t0, R - W / 2 - 0.6),
      edge(t0, R + W / 2),
      edge(t1, R - W / 2 - 0.6),
      edge(t1, R + W / 2),
    ];
    strip.push(...a, ...c, ...d, ...c, ...e, ...d);
    const m = rampAt((t0 + t1) / 2);
    const plank = LP.box(W + 0.6 + (i % 3) * 0.2, 0.24, 0.66, [0xe0a86c, 0xcf9458, 0xedbd84][i % 3], { seed: i });
    parts.push(LP.place(plank.translate(0, -0.24, 0), { x: m[0], y: m[1], z: m[2], ry: angle((t0 + t1) / 2) }));
  }
  const gap = (t) => DECKS.some((d) => Math.abs(t - d.t) < 0.085) || t < 0.03;
  const posts = [];
  for (let t = 0; t <= TURNS + 0.001; t += TURNS / 34) {
    const p = rampAt(t, R + W / 2 - 0.15);
    if (gap(t)) {
      posts.push(null);
      continue;
    }
    parts.push(LP.cyl(0.11, 0.14, 1.35, 5, P.wood, { top: P.woodTop }).translate(p[0], p[1] - 0.2, p[2]));
    posts.push([p[0], p[1] + 1, p[2]]);
    if (posts.length % 4 === 0)
      parts.push(
        limb(
          [rampAt(t, 5.4), rampAt(t, R + W / 2)].map((q, k) => [q[0], q[1] - (k ? 0.4 : 3.2), q[2]]),
          0.26,
          0.2,
          P.barkDeep,
          { sides: 5, seg: 1 },
        ),
      );
  }
  for (let i = 0; i < posts.length - 1; i++) {
    const [p, q] = [posts[i], posts[i + 1]];
    if (p && q)
      parts.push(
        limb([p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.22, (p[2] + q[2]) / 2], q], 0.06, 0.06, P.rope, {
          sides: 4,
          seg: 2,
        }),
      );
  }
  const col = new THREE.BufferGeometry();
  col.setAttribute('position', new THREE.Float32BufferAttribute(strip, 3));
  b.level.physics.addStatic(col.clone().translate(0, -0.4, 0));
  b.add(LP.merge(parts), { collider: col });
}
function huts(b) {
  const looks = [
    { r: 1.8, h: 2, roof: 0xe0568f, roofTop: 0xffb0cc },
    { r: 1.8, h: 2, roof: 0xf09a3c, roofTop: 0xffe08a },
  ];
  looks.forEach((o, i) => {
    const d = DECKS[i];
    const side = d.a - 0.95;
    const at = { x: d.x + Math.sin(side) * 2.9, y: d.y, z: d.z + Math.cos(side) * 2.9, ry: d.a + Math.PI };
    b.prop(hut({ ...o, seed: i }), at, {});
    b.prop(hutGlow(o.r), at, GLOW);
  });
}
