// 반딧불 골짜기의 빛 장난감: 밟으면 켜지는 버섯 등, 발자국마다 물결이 빛나는 연못
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { FOG_PARS, U, getMat } from '../../../gfx/materials.js';
import { besidePath, reserve } from '../tools.js';

const TAU = Math.PI * 2;

/** 납작한 갓이 달린 버섯 등 줄기와 갓 */
function lamp() {
  const stem = LP.merge([LP.cyl(0.13, 0.22, 1, 7, 0xe9e4f6), LP.place(LP.torus(0.2, 0.05, 4, 8, 0xc9bfe8).rotateX(Math.PI / 2), { y: 0.62 })]);
  const pts = [[0.02, 1.52], [0.34, 1.44], [0.62, 1.2], [0.7, 0.98], [0.4, 0.95], [0.02, 0.98]].reverse();
  const cap = LP.paint(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 9), 0xffffff, { jitter: 0.03 });
  return { stem, cap };
}

/** list: [[x, z, 빛깔]...]. 다가가면 켜지고 한동안 빛난다. 모두 켜면 코인 */
export function stepLamps(b, list) {
  const { stem, cap } = lamp();
  const at = list.map(([x0, z0, c], i) => {
    const [x, z] = besidePath(x0, z0, 3.6);
    reserve(x, z, 1);
    return { p: new THREE.Vector3(x, b.heightAt(x, z) - 0.05, z), c: new THREE.Color(c), s: 1.15 + (i % 3) * 0.28, ry: i, k: 0, on: 0, w: 0, v: 0 };
  });
  const mk = (geo, mat) => new THREE.InstancedMesh(geo, mat, at.length);
  const stems = mk(stem, getMat('std'));
  const caps = mk(cap, getMat('glow'));
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const c = new THREE.Color();
  const dark = new THREE.Color(0x3c3f78);
  const up = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3();
  let done = false;
  const g = new THREE.Group();
  g.position.copy(at[0].p);
  g.add(stems, caps);
  b.object(
    g,
    (dt, t, game) => {
      const p = game.player;
      at.forEach((l, i) => {
        const d = Math.hypot(p.pos.x - l.p.x, p.pos.z - l.p.z);
        if (d < 1.9 && l.on <= 0.001 && p.state === 'play') {
          l.v = -7;
          game.audio.sfx('note', { n: [0, 2, 4, 7, 9, 12][i % 6] });
          game.particles.burst({ pos: l.p.clone().setY(l.p.y + 1.3 * l.s), color: l.c.getHex(), count: 16, speed: 4, size: 0.14, glow: 2, life: 1, gravity: -3 });
        }
        if (d < 1.9) l.on = 40;
        l.on = Math.max(0, l.on - dt);
        l.k += (Math.min(1, l.on) - l.k) * Math.min(1, dt * 7);
        l.v += (-l.w * 170 - l.v * 8) * dt;
        l.w += l.v * dt;
        const y = 1 + l.w * 0.5;
        m4.compose(pos.subVectors(l.p, g.position), q.setFromAxisAngle(up, l.ry), s.set(l.s * (2 - y), l.s * y, l.s * (2 - y)));
        stems.setMatrixAt(i, m4);
        caps.setMatrixAt(i, m4);
        const beat = 0.22 + 0.1 * Math.sin(t * 1.6 + i);
        caps.setColorAt(i, c.copy(dark).lerp(l.c, beat + (0.95 - beat) * l.k));
      });
      stems.instanceMatrix.needsUpdate = caps.instanceMatrix.needsUpdate = caps.instanceColor.needsUpdate = true;
      if (!done && at.every((l) => l.on > 0)) {
        done = true;
        game.toast('버섯 등을 모두 켰어!');
        game.audio.sfx('solve');
        b.toy.kit.coins(p.pos, 8);
      }
    },
    { cull: 100 },
  );
}

/** 얕고 환한 연못. 빠지지 않고 첨벙첨벙 걸으면 물결이 빛난다 */
export function glowPool(b, { x, z, r }) {
  const y = b.heightAt(x, z) + 0.07;
  const rip = Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, -99, 0));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { ...U, uAt: { value: new THREE.Vector3(x, y, z) }, uR: { value: r }, uRip: { value: rip } },
    vertexShader:
      'varying vec3 vWPos; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vWPos = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */ `varying vec3 vWPos; uniform float uTime, uR; uniform vec3 uAt; uniform vec4 uRip[6]; ${FOG_PARS}
      void main(){
        vec2 p = vWPos.xz - uAt.xz; float d = length(p), a = atan(p.y, p.x);
        float edge = uR * (.9 + .07 * sin(a * 3. + 1.) + .05 * sin(a * 5.));
        if (d > edge) discard;
        float rim = smoothstep(edge - .55, edge - .1, d);
        float web = pow(.5 + .5 * sin(p.x * 2.1 + sin(p.y * 1.7 + uTime * .8) * 1.4 + uTime * .5), 6.) + pow(.5 + .5 * sin(p.y * 2.4 + sin(p.x * 1.5 - uTime * .6) * 1.6), 6.);
        vec3 c = mix(vec3(.12, .5, .82), vec3(.2, .95, .95), 1. - d / uR);
        c += vec3(.35, .75, .8) * web * .4 + vec3(.7, 1.1, 1.1) * rim;
        for (int i = 0; i < 6; i++) { float t = uTime - uRip[i].z; if (t > 0. && t < 1.8) { float w = distance(vWPos.xz, uRip[i].xy) - t * 3.2; c += vec3(.8, 1.2, 1.3) * exp(-w * w * 14.) * (1. - t / 1.8); } }
        gl_FragColor = vec4(applyWorldFog(c, vWPos), .92);
      }`,
  });
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28).rotateX(-Math.PI / 2), mat);
  m.position.set(x, y, z);
  m.renderOrder = 1;
  let n = 0;
  let wait = 0;
  const last = new THREE.Vector3();
  b.object(
    m,
    (dt, t, game) => {
      const p = game.player;
      wait -= dt;
      const wet = Math.hypot(p.pos.x - x, p.pos.z - z) < r && Math.abs(p.pos.y - p.radius - y) < 0.4;
      if (!wet || wait > 0 || last.distanceTo(p.pos) < 0.6) return;
      wait = 0.16;
      last.copy(p.pos);
      rip[n++ % 6].set(p.pos.x, p.pos.z, U.uTime.value, 0);
      game.audio.sfx(n % 3 ? 'bubble' : 'splash');
      game.particles.burst({ pos: p.pos, colors: [0x8ff6ff, 0xe6ffff], count: 7, speed: 4, up: 0.9, size: 0.12, glow: 1.8, life: 0.6, gravity: -12 });
    },
    { cull: 110 },
  );
  // 둘레 돌과 연잎
  const R = LP.rng(8);
  const stones = Array.from({ length: 17 }, (_, i) => {
    const a = (i / 17) * TAU;
    return LP.place(LP.rock(R.range(0.35, 0.7), 0x8f88b8, { seed: i, top: 0xb9b0de }), { x: x + Math.cos(a) * (r + 0.2), z: z + Math.sin(a) * (r + 0.2), y: y - 0.25 });
  });
  b.add(LP.merge(stones), { collide: false, cast: false });
}
