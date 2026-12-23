// 화산 월드 전용 셰이더/움직이는 효과: 용암 바다, 용암 폭포, 연기 기둥
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { U, FOG_PARS, getMat, glowSprite } from '../../gfx/materials.js';

const VORO = /* glsl */`
  vec2 h2(vec2 p) { p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
  vec2 voro(vec2 x, float t) { vec2 n = floor(x), f = fract(x); float a = 8., b = 8.;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)); vec2 o = .5 + .36 * sin(t + 6.2831 * h2(n + g)); float d = length(g + o - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
    return vec2(a, b - a); }`;

/** 발아래 멀리 펼쳐진 용암 바다(보기 전용). 큼직한 식은 판이 천천히 떠다닌다 */
export function lavaSea(size, y, haze) {
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, uCrust: { value: new THREE.Color(0x7a2c58) }, uCrust2: { value: new THREE.Color(0xb23c4c) }, uHot: { value: new THREE.Color(0xff8a34) }, uHaze: { value: new THREE.Color(haze) } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */`varying vec3 vW; uniform float uTime; uniform vec3 uCrust, uCrust2, uHot, uHaze; ${FOG_PARS} ${VORO}
      void main() {
        vec2 v = voro(vW.xz * .062 + vec2(.02, .035) * uTime, uTime * .25);
        float crack = 1. - smoothstep(.03, .2, v.y), dist = length(vW - cameraPosition);
        vec3 col = mix(uCrust, uCrust2, smoothstep(.1, .75, v.x));
        col = mix(col, uHot * (1.15 - .35 * smoothstep(60., 220., dist)), crack);
        col += uHot * .16 * sin(uTime * .7 + vW.x * .05 + vW.z * .04);
        gl_FragColor = vec4(mix(applyWorldFog(col, vW), uHaze, smoothstep(230., 620., dist)), 1.); // 수평선은 하늘색에 녹인다
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), m);
  mesh.position.y = y; mesh.frustumCulled = false; return mesh;
}

let _fallMat;
/** 흘러내리는 용암 재질 (폭포들이 공유) */
function fallMaterial() {
  return (_fallMat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { ...U, uA: { value: new THREE.Color(0xffb640) }, uB: { value: new THREE.Color(0xf05a1e) }, uC: { value: new THREE.Color(0xa62a3a) } },
    vertexShader: 'attribute vec2 aFlow; varying vec2 vF; varying vec3 vW; void main(){ vF = aFlow; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */`varying vec2 vF; varying vec3 vW; uniform float uTime; uniform vec3 uA, uB, uC; ${FOG_PARS} ${VORO}
      void main() { // vF.x: -1..1 좌우, vF.y: 위에서부터 내려온 거리(m)
        float e = abs(vF.x) + .1 * sin(vF.y * 1.7 - uTime * 3.); if (e > 1.02) discard;
        vec2 v = voro(vec2(vF.x * 2.6, vF.y * .22 - uTime * .85), 1.);
        float streak = 1. - smoothstep(.04, .3, v.y);
        vec3 col = mix(uB, uA * 1.35, streak * .8); col = mix(col, uC, smoothstep(.3, .75, v.x) * .55);
        col = mix(col, uC * .8, smoothstep(.72, 1., e)); // 가장자리는 식어서 어둡게
        gl_FragColor = vec4(applyWorldFog(col, vW), 1.);
      }`,
  }));
}
/** 용암 폭포 메시. 윗변 중앙이 원점, +Z로 살짝 넘쳐 h만큼 떨어진다 */
export function lavaFall(w, h, lip = 1.2) {
  const nx = 4, ny = 9, g = new THREE.PlaneGeometry(1, 1, nx, ny), p = g.attributes.position, flow = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2, t = 0.5 - p.getY(i), fall = Math.max(0, t - 0.1) / 0.9, out = Math.min(1, t / 0.1);
    p.setXYZ(i, u * w / 2 * (1 + fall * 0.12), -fall * h - (out < 1 ? out * 0.15 : 0.15), (out - 1) * lip + Math.min(0.9, fall * 3) + (1 - u * u) * 0.5);
    flow[i * 2] = u; flow[i * 2 + 1] = t * (h + lip);
  }
  g.setAttribute('aFlow', new THREE.BufferAttribute(flow, 2)); g.computeBoundingSphere();
  return new THREE.Mesh(g, _fallMat ?? fallMaterial());
}
/** 폭포 + 바닥 물보라(빛, 불티). at:{x,y,z,ry} */
export function placeLavaFall(b, at, w, h, o = {}) {
  const g = new THREE.Group(); g.add(lavaFall(w, h, o.lip)); g.position.set(at.x, at.y, at.z); g.rotation.y = at.ry ?? 0;
  const s = glowSprite(0xff8a3a, w * 1.6, 0.26); s.position.set(0, -h + 0.6, 1.4); g.add(s);
  const foot = new THREE.Vector3(Math.sin(at.ry ?? 0) * 1.4 + at.x, at.y - h + 0.4, Math.cos(at.ry ?? 0) * 1.4 + at.z);
  return b.object(g, (dt, t, game) => {
    s.material.opacity = 0.22 + Math.sin(t * 3 + at.x) * 0.05;
    if (Math.random() < dt * 9 && foot.distanceToSquared(game.player.pos) < 2500) game.particles.burst({ pos: foot, colors: [0xffd070, 0xff7a2a, 0xd8486a], count: 2, radius: w * 0.4, speed: 3.4, up: 0.85, size: 0.2, glow: 1.5, gravity: -7, life: 1 });
  });
}

/** 비밀 굴을 가린 폭포(+X를 향함). 슬라임이 다가오면 커튼처럼 양옆으로 갈라져 길과 카메라를 틔운다 */
export function lavaCurtain(b, x, y, z, w, h) {
  const g = new THREE.Group(), half = [1, -1].map((s) => { const m = lavaFall(w * 0.58, h); m.userData.s = s; g.add(m); return m; }); g.position.set(x, y, z); g.rotation.y = Math.PI / 2; let open = 0;
  b.object(g, (dt, t, game) => {
    const p = game.player.pos, near = p.x < x + 4.5 && p.x > x - 14 && Math.abs(p.z - z) < 5 && p.y < y; if (near && open === 0) game.audio.sfx('door'); open = Math.min(1, Math.max(0, open + (near ? dt * 2.2 : -dt * 0.8)));
    const k = 1 - 0.86 * open * open * (3 - 2 * open); for (const m of half) { m.scale.x = k; m.position.x = m.userData.s * (w / 2 - w * 0.25 * k); }
  });
}

/** 뭉게뭉게 솟는 연기(인스턴스 1드로우콜). o:{n,h,r,size,color,speed,lean} — 원점에서 위로 */
export function smokeColumn(o = {}) {
  const n = o.n ?? 9, geo = LP.paint(LP.roughen(new THREE.IcosahedronGeometry(1, 1), 0.12, 4), o.color ?? 0x8f5f8e, { top: o.top ?? 0xe08f96, jitter: 0.05 });
  const im = new THREE.InstancedMesh(geo, getMat('std'), n); im.frustumCulled = false;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  im.userData.tick = (t) => {
    for (let i = 0; i < n; i++) {
      const k = (t * (o.speed ?? 0.05) + i / n) % 1, grow = Math.sin(Math.min(1, k * 4) * Math.PI / 2) * (k > 0.8 ? (1 - k) / 0.2 : 1);
      p.set(Math.sin(i * 2.4) * (o.r ?? 1) * (0.3 + k) + k * k * (o.lean ?? 0), k * (o.h ?? 10), Math.cos(i * 1.9) * (o.r ?? 1) * (0.3 + k));
      im.setMatrixAt(i, m.compose(p, q.setFromEuler(e.set(i, t * 0.1 + i * 2, 0)), s.setScalar(Math.max(0.001, (o.size ?? 1) * (0.55 + k * 1.1) * grow))));
    }
    im.instanceMatrix.needsUpdate = true;
  };
  im.userData.tick(0); return im;
}
