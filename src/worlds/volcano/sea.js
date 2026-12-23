// 둥근 바다: 어디서 보아도 모서리나 직선 끝이 보이지 않는다. 해안은 촘촘하고 먼바다는 성글다
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { Liquid } from '../../world/entities.js';
import { makeLiquid } from '../../gfx/materials.js';
import { SEA_Y } from './layout.js';

const AROUND = 150;
/** 안쪽 반지름부터 바깥 끝까지. 섬 둘레는 7m 간격, 그 밖은 점점 넓게 */
const RINGS = [146, 153, 160, 167, 174, 181, 188, 195, 202, 209, 216, 223, 230, 240, 258, 290, 340, 420, 530, 680, 880];

export function roundSea(b, sky) {
  const pos = [];
  const deep = [];
  const low = [];
  const tris = [];
  RINGS.forEach((r, i) => {
    for (let k = 0; k < AROUND; k++) {
      const a = ((k + (i % 2) * 0.5) / AROUND) * Math.PI * 2;
      const [x, z] = [Math.sin(a) * r, Math.cos(a) * r];
      const h = r < 245 ? b.heightAt(x, z) : null;
      pos.push(x, SEA_Y, z);
      low.push(h == null ? 0 : h - SEA_Y);
      deep.push(h == null ? 4 : Math.max(0, SEA_Y - h));
      if (!i) continue;
      const [p, q] = [(i - 1) * AROUND, i * AROUND];
      const n = (k + 1) % AROUND;
      if (i % 2) tris.push([p + k, q + k, p + n], [p + n, q + k, q + n]);
      else tris.push([p + k, q + k, q + n], [p + k, q + n, p + n]);
    }
  });
  // 뭍 아래 깊이 묻힌 물은 그리지 않는다(멀리서 땅이 숨으면 흰 거품으로 보인다)
  const idx = tris.filter((t) => t.some((i) => deep[i] > 0 || low[i] < 1.4)).flat();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aDepth', new THREE.Float32BufferAttribute(deep, 1));
  g.setIndex(idx);
  const mat = makeLiquid('water', {
    shallow: 0x5fd8d8,
    deep: 0x2c4fa8,
    foam: 0xdff4ff,
    flow: [0.12, 0.06],
    sky: sky.mid,
  });
  // 끝 200m는 하늘 아랫빛으로 스며든다
  mat.fragmentShader = mat.fragmentShader.replace(
    'gl_FragColor = vec4(applyWorldFog(col, vWPos), alpha);',
    'gl_FragColor = vec4(applyWorldFog(col, vWPos), alpha * (1. - smoothstep(560., 860., length(vWPos.xz))));',
  );
  const m = new THREE.Mesh(g, mat);
  m.renderOrder = 1;
  m.frustumCulled = false;
  b.scene.add(m);
  // 물리는 네모 넷이면 된다(가운데는 용암이라 비워 둔다)
  const [inner, outer] = [150, 420];
  const [mid, side] = [(inner + outer) / 2, outer - inner];
  for (const o of [
    { x: 0, z: mid, w: outer * 2, d: side },
    { x: 0, z: -mid, w: outer * 2, d: side },
    { x: mid, z: 0, w: side, d: inner * 2 },
    { x: -mid, z: 0, w: side, d: inner * 2 },
  ])
    b.level.physics.liquids.push(new Liquid({ type: 'water', y: SEA_Y, ...o }));
}

// ───────────────── 용암 가장자리 ─────────────────
/**
 * 용암과 땅이 만나는 선을 따라 들쭉날쭉한 검은 껍질과 노랗게 달아오른 테두리를 두른다(전체 드로우콜 2).
 * lines: [{ y: 용암 높이, pts: [[x, z], ...], closed, out(x, z) => 바깥쪽 단위벡터, flat?(땅 대신 이 높이) }]
 */
export function lavaEdges(b, lines) {
  const R = LP.rng(404);
  const crust = { p: [], c: [] };
  const rim = { p: [], c: [] };
  const col = new THREE.Color();
  const [dark, ash, hot, ember] = [0x2b2034, 0x55384a, 0xffd94f, 0xff8a26].map((h) => new THREE.Color(h));
  const tri = (out, a, c, d, ca, cc, cd) => {
    out.p.push(...a, ...c, ...d);
    for (const k of [ca, cc, cd]) out.c.push(k.r, k.g, k.b);
  };
  const quad = (out, a, c, d, e, near, far) => {
    tri(out, a, d, c, near, far, near);
    tri(out, c, d, e, near, far, far);
  };
  for (const { y, pts, closed, flat } of lines) {
    // 선을 잘게 나눠 톱니를 만든다
    const fine = [];
    const n = pts.length;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const [p, q] = [pts[i], pts[(i + 1) % n]];
      const parts = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.15));
      for (let k = 0; k < parts; k++) fine.push([LP.lerp(p[0], q[0], k / parts), LP.lerp(p[1], q[1], k / parts)]);
    }
    if (!closed) fine.push(pts[n - 1]);
    const m = fine.length;
    const rows = fine.map(([x, z], i) => {
      const p = fine[closed ? (i - 1 + m) % m : Math.max(0, i - 1)];
      const q = fine[closed ? (i + 1) % m : Math.min(m - 1, i + 1)];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      const [nx, nz] = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l];
      const out = 0.45 + R() * 0.7;
      const into = (i % 2 ? 0.25 : 0.75) + R() * 0.6;
      const at = (d, h) => [x + nx * d, h, z + nz * d];
      const ground = (d) => Math.max(y + 0.32, (flat ?? b.heightAt(x + nx * d, z + nz * d) ?? y) + 0.07);
      return [at(out, ground(out)), at(0, Math.max(y + 0.36, ground(0))), at(-into, y + 0.26), at(-into + 0.12, y + 0.2), at(-into - 0.26 - R() * 0.3, y + 0.2)];
    });
    for (let i = 0; i < (closed ? m : m - 1); i++) {
      const [a, c] = [rows[i], rows[(i + 1) % m]];
      const tone = col.copy(dark).lerp(ash, R() * 0.8).clone();
      quad(crust, a[0], c[0], a[1], c[1], ash, tone);
      quad(crust, a[1], c[1], a[2], c[2], tone, dark);
      quad(rim, a[3], c[3], a[4], c[4], hot, ember);
    }
  }
  const mesh = ({ p, c }, mat) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    g.computeVertexNormals();
    const m = b.mesh(g, mat, false);
    return b.object(m);
  };
  mesh(crust, 'std');
  mesh(rim, 'glow');
}
/** 용암 속 점에서 바깥 점으로 가며 땅이 용암 위로 올라오는 자리를 찾는다 */
export function shoreAt(b, from, to, y) {
  let [lo, hi] = [0, 1];
  const at = (k) => [LP.lerp(from[0], to[0], k), LP.lerp(from[1], to[1], k)];
  // 안쪽에서부터 처음 솟는 곳을 찾은 뒤 좁혀 간다
  for (let k = 0.05; k <= 1; k += 0.05)
    if ((b.heightAt(...at(k)) ?? -9) > y) {
      hi = k;
      lo = k - 0.05;
      break;
    }
  for (let i = 0; i < 8; i++) {
    const k = (lo + hi) / 2;
    if ((b.heightAt(...at(k)) ?? -9) > y) hi = k;
    else lo = k;
  }
  return at(hi);
}

// ───────────────── 천천히 오르는 불티 ─────────────────
/** spots: [{ x, y, z, r, rz?, n, h }]. 전체가 드로우콜 하나 */
export function embers(b, spots) {
  const R = LP.rng(88);
  const [pos, seed] = [[], []];
  for (const s of spots)
    for (let i = 0; i < s.n; i++) {
      const [a, d] = [R() * Math.PI * 2, Math.sqrt(R())];
      pos.push(s.x + Math.cos(a) * d * s.r, s.y, s.z + Math.sin(a) * d * (s.rz ?? s.r));
      seed.push(R(), s.h * R.range(0.7, 1.2), R.range(0.6, 1.5));
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 3));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 }, uPx: { value: 700 } },
    vertexShader: /* glsl */ `
      attribute vec3 aSeed; varying float vA; varying float vK; uniform float uT, uPx;
      void main() {
        float k = fract(uT * (.09 + .05 * aSeed.x) + aSeed.x * 7.3); vK = k;
        vec3 p = position + vec3(sin(uT * .7 + aSeed.x * 40.) * (1. + k * 2.), k * aSeed.y, cos(uT * .55 + aSeed.x * 23.) * (1. + k * 2.));
        vec4 v = viewMatrix * vec4(p, 1.);
        vA = smoothstep(0., .08, k) * (1. - smoothstep(.55, 1., k)) * (.7 + .3 * sin(uT * 6. + aSeed.x * 60.)) * (1. - smoothstep(90., 170., -v.z));
        gl_Position = projectionMatrix * v;
        gl_PointSize = clamp(uPx * .3 * aSeed.z / max(1., -v.z), 1.5, 26.);
      }`,
    fragmentShader: /* glsl */ `
      varying float vA, vK;
      void main() {
        float d = length(gl_PointCoord - .5) * 2.;
        float a = (1. - smoothstep(.25, 1., d)) * vA;
        gl_FragColor = vec4(mix(vec3(1., .86, .4), vec3(1., .36, .12), smoothstep(.1, .7, vK + d * .3)) * 1.5, a);
      }`,
  });
  const m = new THREE.Points(g, mat);
  m.frustumCulled = false;
  b.object(m, (dt, t) => {
    mat.uniforms.uT.value = t;
    mat.uniforms.uPx.value = innerHeight;
  });
}
