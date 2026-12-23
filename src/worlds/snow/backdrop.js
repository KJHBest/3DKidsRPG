// 설원의 먼 풍경: 겹겹의 설산, 오로라 장막, 별똥별, 떠다니는 열기구
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { U } from '../../gfx/materials.js';
import { C } from './models/base.js';
import { peak } from './models/ice.js';
import { balloon } from './models/deco.js';

/** 놀이터 둘레를 두 겹으로 에워싸는 설산 */
function mountains(b, R) {
  const near = [];
  const far = [];
  const N = 30;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    // 네모난 땅을 따라 도는 둘레
    const k = 1 / Math.max(Math.abs(c) / 196, Math.abs(s) / 210);
    const x = c * k * R.range(0.99, 1.06);
    const z = -17 + s * k * R.range(0.99, 1.06);
    near.push(LP.place(peak(R.range(30, 42), R.range(46, 78), i + 3), { x, z, y: 4, ry: R() * 6 }));
    if (i % 2) continue;
    const g = peak(R.range(56, 78), R.range(105, 165), i + 60, 0x7c78c4, 0xcac2f4);
    far.push(LP.place(g, { x: c * k * 1.42, z: -17 + s * k * 1.4, y: -6, ry: R() * 6 }));
  }
  for (const list of [near, far]) b.add(LP.merge(list), { collide: false, cast: false, far: true });
  b.add(LP.place(LP.box(1100, 1, 1100, 0x8d86d8, { jitter: 0 }), { y: -26, z: -17 }), {
    collide: false,
    cast: false,
    far: true,
  });
}

const VERT = /* glsl */ `
varying vec2 vU; uniform float uTime, uS;
void main() {
  vU = uv; vec3 p = position; float a = uv.x * 9. + uS;
  p.z += sin(a + uTime * .22) * 13. + sin(a * 2.3 - uTime * .17) * 5.;
  p.y += sin(a * .8 + uTime * .15) * 4.;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`;
const FRAG = /* glsl */ `
varying vec2 vU; uniform float uTime, uK, uS; uniform vec3 uLo, uHi;
float h(float n) { return fract(sin(n * 91.7) * 4375.5); }
float n(float x) { float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(h(i), h(i + 1.), f); }
void main() {
  float r = n(vU.x * 46. + uS + uTime * .35) * .55 + n(vU.x * 13. - uTime * .2 + uS) * .6;
  float a = smoothstep(0., .1, vU.y) * pow(1. - vU.y, 1.5) * r * smoothstep(0., .18, vU.x) * smoothstep(1., .82, vU.x);
  gl_FragColor = vec4(mix(uLo, uHi, smoothstep(.02, .62, vU.y + r * .12)) * a * uK * 1.7, 1.);
}`;
/** 지평선 가까이 드리운 빛의 장막. 돌려받은 uniforms 의 uLo, uHi, uK 를 바꾸면 색이 변한다 */
export function curtain(b, { x, y, z, w = 200, h = 34, ry = 0, seed = 0, k = 0.55, lo = 0x5cf5cc, hi = 0xb06bff }) {
  const uniforms = {
    uTime: U.uTime,
    uLo: { value: new THREE.Color(lo) },
    uHi: { value: new THREE.Color(hi) },
    uK: { value: k },
    uS: { value: seed },
  };
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms,
    vertexShader: VERT,
    fragmentShader: FRAG,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 48, 1).translate(0, h / 2, 0), mat);
  m.position.set(x, y, z);
  m.rotation.y = ry;
  m.renderOrder = 3;
  b.object(m);
  return uniforms;
}

/** 하늘을 떠도는 열기구 */
function driftingBalloon(b, o) {
  const m = balloon(o.a, o.b);
  const g = new THREE.Group();
  g.add(b.mesh(m.std, 'std', false), b.mesh(m.soft, 'softglow', false));
  g.scale.setScalar(o.s ?? 1);
  b.object(g, (dt, t) => {
    g.position.set(
      o.x + Math.sin(t * 0.07 + o.x) * 9,
      o.y + Math.sin(t * 0.4 + o.x) * 1.4,
      o.z + Math.cos(t * 0.05 + o.x) * 6,
    );
    g.rotation.set(Math.sin(t * 0.6) * 0.04, t * 0.05, Math.sin(t * 0.5 + 1) * 0.04);
  });
}
/** 별똥별: 몇 초마다 하늘을 가로지른다 */
function shootingStar(b) {
  const geo = LP.paint(new THREE.ConeGeometry(0.5, 26, 4).rotateZ(Math.PI / 2), 0xfff4d8);
  const m = b.mesh(geo, 'softglow', false);
  const every = 9;
  b.object(m, (dt, t, game) => {
    const k = (t % every) / 0.9;
    m.visible = k < 1;
    if (!m.visible) return;
    const s = LP.noise2(Math.floor(t / every) * 3.7, 1, 2);
    const p = game.camera.cam.position;
    m.position.set(p.x - 60 + s * 70 + k * 90, p.y + 105 - k * 34, p.z - 190);
    m.rotation.z = -0.36;
    m.scale.setScalar(Math.sin(k * Math.PI));
  });
}

export function backdrop(b, R) {
  mountains(b, R);
  const sky = [
    curtain(b, { x: 0, y: 52, z: -235, w: 380, h: 64, seed: 4, k: 0.75 }),
    curtain(b, { x: -205, y: 50, z: -40, w: 260, h: 52, ry: 1.4, seed: 9, k: 0.5 }),
  ];
  driftingBalloon(b, { x: 34, y: 44, z: 96, s: 1.2 });
  driftingBalloon(b, { x: -52, y: 52, z: 58, a: 0x7f8fe8, b: 0xffd9b8, s: 1.1 });
  driftingBalloon(b, { x: 66, y: 46, z: -90, a: C.red, s: 1.3 });
  shootingStar(b);
  return sky;
}
