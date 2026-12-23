// 화산 월드의 흐르고 피어오르는 것: 용암·온천 폭포, 비탈을 타는 용암 줄기, 연기 기둥, 김
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { roadDist } from './layout.js';
import { U, FOG_PARS, getMat, glowSprite } from '../../gfx/materials.js';

const VERT = /* glsl */ `
  attribute vec2 aFlow; varying vec2 vF; varying vec3 vW;
  void main() {
    vF = aFlow;
    vec4 w = modelMatrix * vec4(position, 1.);
    vW = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const FRAG = /* glsl */ `
  varying vec2 vF; varying vec3 vW;
  uniform float uTime; uniform vec3 uA, uB, uC;
  ${FOG_PARS}
  vec2 h2(vec2 p) {
    p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
    return fract(sin(p) * 43758.5453);
  }
  vec2 voro(vec2 x, float t) {
    vec2 n = floor(x), f = fract(x);
    float a = 8., b = 8.;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 o = .5 + .36 * sin(t + 6.2831 * h2(n + g));
      float d = length(g + o - f);
      if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    return vec2(a, b - a);
  }
  void main() { // vF.x: -1..1 좌우, vF.y: 위에서부터 내려온 거리(m)
    float e = abs(vF.x) + .1 * sin(vF.y * 1.7 - uTime * 3.);
    if (e > 1.02) discard;
    vec2 v = voro(vec2(vF.x * 2.6, vF.y * .22 - uTime * .85), 1.);
    float streak = 1. - smoothstep(.04, .3, v.y);
    vec3 col = mix(uB, uA * 1.3, streak * .8);
    col = mix(col, uC, smoothstep(.3, .75, v.x) * .55);
    col = mix(col, uC * .85, smoothstep(.72, 1., e));
    gl_FragColor = vec4(applyWorldFog(col, vW), 1.);
  }`;

const FLOW = {
  lava: [0xffb640, 0xf05a1e, 0xa62a3a],
  spring: [0xffffff, 0x7fe9de, 0x34b4c0],
};
/** 흘러내리는 재질. 월드를 떠날 때 dispose 되므로 부를 때마다 새로 만든다(폭포 수가 적다) */
function flowMaterial(kind) {
  const [a, b, c] = FLOW[kind].map((h) => ({ value: new THREE.Color(h) }));
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { ...U, uA: a, uB: b, uC: c },
    vertexShader: VERT,
    fragmentShader: FRAG,
  });
}

/** 폭포 모양. 윗변 가운데가 원점, +Z로 살짝 넘쳐 h만큼 떨어진다 */
export function fallGeo(w, h, lip = 1.2) {
  const g = new THREE.PlaneGeometry(1, 1, 4, 9);
  const p = g.attributes.position;
  const flow = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2;
    const t = 0.5 - p.getY(i);
    const fall = Math.max(0, t - 0.1) / 0.9;
    const out = Math.min(1, t / 0.1);
    const x = ((u * w) / 2) * (1 + fall * 0.12);
    const y = -fall * h - (out < 1 ? out * 0.15 : 0.15);
    const z = (out - 1) * lip + Math.min(0.9, fall * 3) + (1 - u * u) * 0.5;
    p.setXYZ(i, x, y, z);
    flow[i * 2] = u;
    flow[i * 2 + 1] = t * (h + lip);
  }
  g.setAttribute('aFlow', new THREE.BufferAttribute(flow, 2));
  g.computeBoundingSphere();
  return g;
}
const FOAM = { lava: [0xffd070, 0xff7a2a, 0xd8486a], spring: [0xffffff, 0xbdf6ee, 0x9fe8ff] };

/** 폭포 + 바닥 물보라. at: { x, y, z, ry }. kind: 'lava' | 'spring' */
export function placeFall(b, at, w, h, kind = 'lava', o = {}) {
  const g = new THREE.Group();
  const ry = at.ry ?? 0;
  g.add(new THREE.Mesh(fallGeo(w, h, o.lip), flowMaterial(kind)));
  g.position.set(at.x, at.y, at.z);
  g.rotation.y = ry;
  const s = glowSprite(kind === 'lava' ? 0xff8a3a : 0xbdf6ee, w * 1.5, 0.24);
  s.position.set(0, -h + 0.6, 1.4);
  g.add(s);
  const foot = new THREE.Vector3(Math.sin(ry) * 1.4 + at.x, at.y - h + 0.4, Math.cos(ry) * 1.4 + at.z);
  return b.object(
    g,
    (dt, t, game) => {
      s.material.opacity = 0.2 + Math.sin(t * 3 + at.x) * 0.05;
      if (Math.random() > dt * 8 || foot.distanceToSquared(game.player.pos) > 1900) return;
      game.particles.burst({
        pos: foot,
        colors: FOAM[kind],
        count: 2,
        radius: w * 0.4,
        speed: 3.4,
        up: 0.85,
        size: 0.2,
        glow: kind === 'lava' ? 1.5 : 1,
        gravity: -7,
        life: 1,
      });
    },
    { cull: o.far ?? 190 },
  );
}

/** 비탈에 붙어 흐르는 용암 줄기들(드로우콜 1). list: [{ pts: [[x,z],...], w }] */
export function lavaStreams(b, list) {
  const pos = [];
  const flow = [];
  for (const { pts, w } of list) {
    const path = LP.curve(pts, 1.1);
    let len = 0;
    const row = path.map(([x, z], i) => {
      const [x0, z0] = path[Math.max(0, i - 1)];
      const [x1, z1] = path[Math.min(path.length - 1, i + 1)];
      const d = Math.hypot(x1 - x0, z1 - z0) || 1;
      const dir = [(x1 - x0) / d, (z1 - z0) / d];
      if (i) len += Math.hypot(x - path[i - 1][0], z - path[i - 1][1]) * 1.6;
      const half = (w / 2) * (0.75 + 0.35 * Math.sin(i * 0.9)) * (i === path.length - 1 ? 0.3 : 1);
      const at = (s) => {
        const px = x - dir[1] * half * s;
        const pz = z + dir[0] * half * s;
        const here = b.heightAt(px, pz) ?? 0;
        const up = Math.max(here, b.heightAt(px - dir[0] * 1.2, pz - dir[1] * 1.2) ?? 0, here);
        return [px + dir[0] * 0.5, Math.min(up, here + 2.4) + 0.3 - Math.abs(s) * 0.25, pz + dir[1] * 0.5];
      };
      return { v: [at(-1), at(0), at(1)], len };
    });
    for (let i = 0; i < row.length - 1; i++) {
      for (let k = 0; k < 2; k++) {
        const quad = [
          [i, k],
          [i + 1, k],
          [i + 1, k + 1],
          [i, k],
          [i + 1, k + 1],
          [i, k + 1],
        ];
        for (const [r, c] of quad) {
          pos.push(...row[r].v[c]);
          flow.push(c - 1, row[r].len);
        }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aFlow', new THREE.Float32BufferAttribute(flow, 2));
  return b.object(new THREE.Mesh(g, flowMaterial('lava')));
}

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
/** 뭉게뭉게 솟는 연기(드로우콜 1). o: { n, h, r, size, color, top, speed, lean } — 원점에서 위로 */
export function smokeColumn(o = {}) {
  const { n = 9, h = 10, r = 1, size = 1, speed = 0.05, lean = 0 } = o;
  const ball = LP.roughen(new THREE.IcosahedronGeometry(1, 1), 0.12, 4);
  const geo = LP.paint(ball, o.color ?? 0x8f7fb8, { top: o.top ?? 0xf0c0c8, jitter: 0.05 });
  const im = new THREE.InstancedMesh(geo, getMat('std'), n);
  im.frustumCulled = false;
  im.userData.tick = (t) => {
    for (let i = 0; i < n; i++) {
      const k = (t * speed + i / n) % 1;
      const grow = Math.sin((Math.min(1, k * 4) * Math.PI) / 2) * (k > 0.8 ? (1 - k) / 0.2 : 1);
      const wide = r * (0.3 + k);
      _p.set(Math.sin(i * 2.4) * wide + k * k * lean, k * h, Math.cos(i * 1.9) * wide);
      _q.setFromEuler(_e.set(i, t * 0.1 + i * 2, 0));
      _s.setScalar(Math.max(0.001, size * (0.55 + k * 1.1) * grow));
      im.setMatrixAt(i, _m.compose(_p, _q, _s));
    }
    im.instanceMatrix.needsUpdate = true;
  };
  im.userData.tick(0);
  return im;
}
/** 굴뚝 연기나 온천 김을 한 자리에 피운다 */
export function puffing(b, x, y, z, o) {
  const s = smokeColumn({ n: 6, h: 9, r: 0.5, size: 0.85, speed: 0.09, lean: 3, ...o });
  s.position.set(x, y, z);
  s.frustumCulled = true;
  s.geometry.boundingSphere = null;
  return b.object(s, (dt, t) => s.userData.tick(t + 100 + x), { cull: o?.far ?? 130 });
}

/**
 * 땅에 난 빛나는 금(드로우콜 2). sets: [{ list: [[x, z, 길이, 방향], ...], tones: [가운데 색, 끝 색], rim: 가장자리 색 }]
 * 큰 줄기에서 가지가 갈라지고 끝으로 갈수록 가늘어진다
 */
export function glowVeins(b, sets) {
  const R = LP.rng(171);
  const core = { pos: [], col: [] };
  const edge = { pos: [], col: [] };
  let c0, c1, cr;
  const tint = new THREE.Color();
  const ribbon = (pts, wide, lift, out, color) => {
    const rows = pts.map(([x, z], i) => {
      const [x0, z0] = pts[Math.max(0, i - 1)];
      const [x1, z1] = pts[Math.min(pts.length - 1, i + 1)];
      const d = Math.hypot(x1 - x0, z1 - z0) || 1;
      const w = wide(i / (pts.length - 1));
      return [-1, 1].map((s) => {
        const px = x - ((z1 - z0) / d) * w * s;
        const pz = z + ((x1 - x0) / d) * w * s;
        return [px, (b.heightAt(px, pz) ?? 0) + lift, pz];
      });
    });
    for (let i = 0; i < rows.length - 1; i++) {
      const [a, c] = rows[i];
      const [e, f] = rows[i + 1];
      out.pos.push(...a, ...c, ...e, ...c, ...f, ...e);
      color(i / rows.length);
      for (let k = 0; k < 6; k++) out.col.push(tint.r, tint.g, tint.b);
    }
  };
  const crack = (x, z, len, dir, w, road = false) => {
    const pts = [[x, z]];
    let a = dir;
    for (let s = 0; s < len; s += 0.9) {
      a += R.range(-0.42, 0.42);
      x += Math.sin(a) * 0.9;
      z += Math.cos(a) * 0.9;
      const y = b.heightAt(x, z);
      if (y == null || y < 0.7 || (!road && roadDist(x, z) < 1.2)) break;
      pts.push([x, z]);
      if (w > 0.2 && s > 1.5 && R() < 0.2)
        crack(x, z, len * R.range(0.25, 0.5), a + (R() < 0.5 ? 0.9 : -0.9), w * 0.55, road);
    }
    if (pts.length < 3) return;
    const thin = (k) => 1 - k * 0.85;
    ribbon(
      pts,
      (k) => w * thin(k) + 0.22,
      0.05,
      edge,
      () => tint.copy(cr),
    );
    ribbon(
      pts,
      (k) => w * thin(k),
      0.09,
      core,
      (k) => tint.copy(c0).lerp(c1, k),
    );
  };
  /** 벽에 난 금: 점마다 [x, y, z]. 벽을 따라 폭을 벌린다 */
  const onWall = (pts, w) => {
    const n = new THREE.Vector3(0, 0.6, 0.8);
    const d = new THREE.Vector3();
    const layer = (wide, lift, out, tone) => {
      const rows = pts.map((p, i) => {
        const [q, r] = [pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]];
        d.set(r[0] - q[0], r[1] - q[1], r[2] - q[2]).cross(n).normalize();
        const k = wide(i / (pts.length - 1));
        return [-1, 1].map((s) => [p[0] + d.x * k * s, p[1] + d.y * k * s + lift * 0.6, p[2] + d.z * k * s + lift * 0.8]);
      });
      for (let i = 0; i < rows.length - 1; i++) {
        const [a, c] = rows[i];
        const [e, f] = rows[i + 1];
        out.pos.push(...a, ...e, ...c, ...c, ...e, ...f);
        tone(i / rows.length);
        for (let k = 0; k < 6; k++) out.col.push(tint.r, tint.g, tint.b);
      }
    };
    const thin = (k) => w * (1 - k * 0.8);
    layer((k) => thin(k) + 0.3, 0.16, edge, () => tint.copy(cr));
    layer(thin, 0.24, core, (k) => tint.copy(c0).lerp(c1, k));
  };
  for (const { list, tones, rim, walls, roads } of sets) {
    [c0, c1, cr] = [tones[0], tones[1], rim].map((c) => new THREE.Color(c));
    for (const [x, z, len, dir] of list)
      for (let i = 0; i < 3; i++) crack(x, z, len * R.range(0.6, 1), dir + i * 2.1, 0.34);
    for (const [x, z, len, dir] of roads ?? []) for (const a of [0, 2.7]) crack(x, z, len * 0.6, dir + a, 0.17, true);
    for (const w of walls ?? []) onWall(w.pts, w.w);
  }
  const build = ({ pos, col }, mat) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    const m = b.mesh(g, mat, false);
    m.receiveShadow = false;
    b.object(m);
  };
  build(edge, 'std');
  build(core, 'glow');
}
