// 벼랑에 입히는 바위 옷: 켜켜이 쌓인 바위와 주상절리가 무리 지어 번갈아 나온다. 지역마다 색이 다르다
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import * as L from './layout.js';
import * as Plants from './model/plants.js';
import { isFree, offPath } from './tools.js';

const { place, merge, paint, roughen, noise2 } = LP;

/** 아래에서 위로 네 켜의 색과 풀 처마 색 */
const PALETTES = {
  brook: { rock: [0xcfa3a6, 0xe2b59c, 0xf0ceaa, 0xf8e6c6], grass: [0x86cc62, 0xc2ea7c] },
  forest: { rock: [0xb3a3bd, 0xc7b4bd, 0xdac8c0, 0xeadfcd], grass: [0x5fb573, 0xa4e07e] },
  pass: { rock: [0xcfa9b4, 0xe0b8b4, 0xf0cdbb, 0xfbe6cf], grass: [0x74c47a, 0xb8ea8a] },
  sky: { rock: [0xc4b0d8, 0xdcc0d8, 0xf0d2d8, 0xfdeae0], grass: [0x8ed47a, 0xd2f290] },
};

export const steep = (b, x, z) =>
  Math.hypot(b.heightAt(x + 1.2, z) - b.heightAt(x - 1.2, z), b.heightAt(x, z + 1.2) - b.heightAt(x, z - 1.2)) / 2.4;

/** 정면 +Z, 바닥 y=0, 높이 h */
function strata(w, h, seed, pal) {
  const R = LP.rng(seed);
  const parts = [];
  const cuts = [0, 0.32 + R.range(-0.08, 0.06), 0.58 + R.range(-0.06, 0.08), 0.82 + R.range(-0.05, 0.05), 1];
  for (let i = 0; i < 4; i++) {
    const y0 = cuts[i] * h - (i ? 0 : 1);
    const hh = cuts[i + 1] * h - y0;
    const g = roughen(
      new THREE.BoxGeometry(w * R.range(0.72, 1.12), hh * 1.08, 3.8 - i * 0.6 + R.range(-0.3, 0.5), 3, 1, 1),
      0.5,
      seed * 7 + i,
    );
    parts.push(
      place(paint(g, pal.rock[i], { jitter: 0.06, seed: seed + i }), {
        x: R.range(-1.2, 1.2),
        y: y0 + hh / 2,
        z: -i * 0.75,
        ry: R.range(-0.14, 0.14),
      }),
    );
  }
  return { parts, R };
}
function columns(w, h, seed, pal) {
  const R = LP.rng(seed);
  const parts = [];
  const n = 5;
  for (let i = 0; i < n; i++) {
    const r = R.range(1.15, 1.7);
    const back = i % 2;
    const top = h * (back ? R.range(0.92, 1) : R.range(0.42, 0.8));
    const g = roughen(new THREE.CylinderGeometry(r * 0.86, r * 1.1, top + 1, 6, 2), 0.14, seed * 5 + i).translate(
      0,
      (top - 1) / 2,
      0,
    );
    parts.push(
      place(
        paint(g, pal.rock[1 + (i % 2)], {
          top: pal.rock[3],
          jitter: 0.07,
          seed: seed + i,
          up: pal.grass[0],
          upLimit: 0.8,
        }),
        { x: ((i + 0.5) / n - 0.5) * w * 1.05, z: back ? -1.6 : 0.2 + R.range(-0.4, 0.5), ry: R() * 3 },
      ),
    );
  }
  return { parts, R };
}
function skin(w, h, seed, pal) {
  const { parts, R } = (seed % 5 > 2 ? columns : strata)(w, h, seed, pal);
  const eave = roughen(new THREE.BoxGeometry(w * R.range(0.8, 1.05), 0.8, 3.2, 4, 1, 1), 0.4, seed + 3);
  parts.push(
    place(paint(eave, pal.grass[0], { top: pal.grass[1], jitter: 0.05 }), {
      x: R.range(-0.8, 0.8),
      y: h - 0.1,
      z: -2.3,
    }),
  );
  return merge(parts);
}

const H = 8;
function wardrobe(name) {
  const pal = PALETTES[name];
  return {
    skins: Array.from({ length: 5 }, (_, i) => skin(9.4 + (i % 3), H, i + 1 + name.length * 10, pal)),
    rocks: [1, 2].map((s) => LP.rock(1, pal.rock[2], { seed: s, top: pal.grass[1] })),
    vines: [1, 2].map((s) => Plants.ivy(3.4, 3.6, s, s > 1 ? 0xffc3cd : 0xfff3e2)),
  };
}

export function dressCliffs(b) {
  const closets = Object.fromEntries(Object.keys(PALETTES).map((k) => [k, wardrobe(k)]));
  let i = 0;
  const add = (x, z, face, name) => {
    i++;
    const { skins, rocks, vines } = closets[name];
    let zz = z;
    for (let k = 0; k < 16 && steep(b, x, zz) < 1; k++) zz -= face * 0.7;
    const y = b.heightAt(x, zz + face * 2.4);
    const top = Math.max(b.heightAt(x, zz - face * 3), b.heightAt(x, zz - face * 5));
    if (top - y < 4 || !isFree(x, zz, 2) || !offPath(x, zz + face * 2.6, 4)) return;
    // 같은 모양이 벽돌처럼 나란하지 않게 무리와 크기를 흔든다
    const pick = (Math.floor((noise2(x * 0.05, zz * 0.05, 31) + 1) * 4) + (i % 2)) % skins.length;
    const s = LP.clamp((top - y + 0.2) / H, 0.55, 1.6);
    const wide = 0.9 + ((i * 7) % 5) * 0.09;
    b.add(
      place(skins[pick].clone(), {
        x,
        y: y - 0.2,
        z: zz + face * (0.2 + (i % 3) * 0.35),
        ry: (face > 0 ? 0 : Math.PI) + noise2(x, zz, 5) * 0.25,
        sx: s * wide,
        sy: s,
        sz: s,
      }),
      {
        collider: LP.box(8.6 * s * wide, top - y, 3.4 * s, 0).translate(x, y - 0.4, zz),
      },
    );
    if (i % 4 === 1 && face > 0)
      b.add(place(vines[i % 2].clone(), { x: x + 1, y: top - 0.2, z: zz + face * 2.3 * s, s: 1.25 }), {
        mat: 'foliage',
        sway: 0.05,
        collide: false,
        cast: false,
      });
    const r = 0.8 + (i % 3) * 0.6;
    const bx = x + 3.5;
    const bz = zz + face * 3.8;
    if (i % 3 && offPath(bx, bz, 4) && isFree(bx, bz, 1))
      b.add(place(rocks[i % 2].clone(), { x: bx, y: b.heightAt(bx, bz) - r * 0.4, z: bz, s: r, ry: i }), {
        collide: false,
      });
  };
  L.RIDGES.forEach((r, k) => {
    for (const face of [1, -1]) {
      const name = k === 0 ? (face > 0 ? 'brook' : 'forest') : face > 0 ? 'pass' : 'sky';
      for (let x = -146; x < 146; x += 9.5) {
        if (Math.abs(x - r.gap) < r.half + 6 || Math.abs(x) > L.halfWidth(r.z) + 2) continue;
        add(x + noise2(x, face, 3) * 2, L.ridgeZ(r, x) + face * 14, face, name);
      }
    }
  });
  for (let x = -48; x < 50; x += 8.6) add(x, -106, 1, 'forest');
  for (let x = -82; x < 84; x += 9) add(x, -160, 1, 'pass');
  for (let x = -62; x < 64; x += 9) add(x, -209.5, 1, 'sky');
}
