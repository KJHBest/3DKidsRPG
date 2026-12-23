// 황금 사막의 살아있는 풍경: 모래 폭포, 고래, 물고기, 새, 회전초, 낙타, 떠 있는 황금 관석, 시선 연출
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { U, FOG_PARS, getMat, glowSprite, makeFlame } from '../../gfx/materials.js';
import * as P from './props.js';
const { C } = P;

/** 흘러내리는 모래/물 커튼. falls:[{x,z,y0(위),y1(아래),w,ry,bow}] 하나의 메시로 합친다 */
export function falls(b, list, o = {}) {
  const pos = [], uv = [], N = 6, M = 7;
  list.forEach((f, q) => {
    const c = Math.cos(f.ry ?? 0), s = Math.sin(f.ry ?? 0), at = (i, j) => { const u = i / N - 0.5, t = j / M, w = f.w * (1 + t * 0.25), lx = u * w, lz = (f.bow ?? 1.2) * Math.sqrt(t) + Math.cos(u * 3) * 0.35; return [f.x + lx * c + lz * s, LP.lerp(f.y0, f.y1, t * t * 0.55 + t * 0.45), f.z - lx * s + lz * c]; };
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) for (const [di, dj] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) { const p = at(i + di, j + dj); pos.push(...p); uv.push((i + di) / N, p[1] * 0.25 + q * 3.7); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const m = new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { ...U, uA: { value: new THREE.Color(o.a ?? 0xfff0c8) }, uB: { value: new THREE.Color(o.b ?? 0xf0bf78) }, uSpeed: { value: o.speed ?? 1.5 } },
    vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec2 vUv; varying vec3 vW; uniform float uTime,uSpeed; uniform vec3 uA,uB; ${FOG_PARS}
      float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
      void main(){ float u=vUv.x*9.+sin(vUv.y*1.3)*.15, lane=floor(u), k=smoothstep(0.,.5,abs(fract(u)-.5)*-1.+.5); // 가닥마다 다른 속도로 흐르는 부드러운 줄기
        float s=fract(vUv.y*.42+uTime*uSpeed*(.3+.2*h(vec2(lane,1.)))+h(vec2(lane,7.))); float streak=smoothstep(0.,.45,s)*smoothstep(1.,.6,s)*k;
        float edge=smoothstep(0.,.1+.06*sin(vUv.y*6.+uTime*4.),vUv.x)*smoothstep(1.,.88+.05*sin(vUv.y*5.+uTime*5.),vUv.x);
        vec3 c=mix(uB,uA,streak*.7+.3*h(vec2(lane,3.))); gl_FragColor=vec4(applyWorldFog(c,vW), edge*(.74+.24*streak)); }`,
  });
  const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 2; b.object(mesh);
}

/** 낙타 슬라임: 몸은 숨쉬고 고개를 끄덕인다 */
export function camel(b, o, look) {
  const { body, head } = P.camel(look), g = new THREE.Group(), h = b.mesh(head); h.position.set(0, 1.35, 1.15); g.add(b.mesh(body), h); g.position.set(o.x, b.heightAt(o.x, o.z), o.z); g.rotation.y = o.ry ?? 0; g.scale.setScalar(o.s ?? 1); g.userData.cull = 95;
  const ph = o.x * 1.3; b.object(g, (dt, t) => { const k = Math.sin(t * 1.7 + ph); g.children[0].scale.set(1 - k * 0.02, 1 + k * 0.035, 1 - k * 0.02); h.position.y = 1.35 + k * 0.07; h.rotation.set(Math.sin(t * 0.9 + ph) * 0.12, Math.sin(t * 0.55 + ph) * 0.3, 0); });
  b.wall(o.x, g.position.y - 0.5, o.z, 2.2, 3, 3.2, o.ry ?? 0); return g;
}
/** 먼 사구에서 포물선으로 뛰어오르는 슬라임 고래 */
export function whale(b, { x, y, z, span = 46, s = 1.6 }) {
  const m = b.mesh(P.sandWhale(), 'std', false); m.scale.setScalar(s);
  b.object(m, (dt, t, g) => { const k = (t * 0.085 + 0.42) % 1, a = k * 2 - 0.5, up = Math.sin(a * Math.PI); m.visible = a > -0.06 && a < 1.06; if (!m.visible) return; m.position.set(x + (a - 0.5) * span, y - 9 + up * 26, z - (a - 0.5) * span * 0.5); m.rotation.set(-Math.cos(a * Math.PI) * 0.95, Math.PI / 2 + 0.46, 0, 'YXZ'); if ((a < 0.12 || a > 0.88) && Math.random() < dt * 40) g.particles.burst({ pos: m.position, colors: [C.sandHi, C.sand], count: 3, radius: 5, speed: 9, size: 0.7, life: 1.4, up: 0.7 }); });
}
/** 물 위로 뛰어오르는 물고기 */
export function leapingFish(b, spots, y) {
  spots.forEach(([x, z, dir, color], i) => { const m = b.mesh(P.fish(color)); m.scale.setScalar(1.5); m.userData.cull = 80; let wet = true; b.object(m, (dt, t, g) => { const k = ((t * 0.42 + i * 0.37) % 1) * 2.4, a = k - 0.4; m.visible = a > 0 && a < 1; if (m.visible === wet) { wet = !wet; if (m.position.distanceTo(g.player.pos) < 40) g.particles.burst({ pos: new THREE.Vector3(x + Math.sin(dir) * (a > 0.5 ? 4 : 0), y + 0.1, z + Math.cos(dir) * (a > 0.5 ? 4 : 0)), colors: [0xffffff, 0x9ff0ea], count: 8, speed: 3.5, up: 0.8, size: 0.12 }); } m.position.set(x + Math.sin(dir) * a * 4, y - 0.3 + Math.sin(a * Math.PI) * 2.3, z + Math.cos(dir) * a * 4); m.rotation.set(-Math.cos(a * Math.PI) * 1.1, dir, Math.sin(t * 20) * 0.1, 'YXZ'); }); });
}
/** 하늘을 도는 새 떼: 날개 두 장을 몸통 축으로 접었다 편다 */
export function birds(b, { x, y, z, r = 26, n = 5, color = 0xfff3dc }) {
  const R = LP.rng(4), flock = new THREE.Group(), body = LP.merge([LP.place(LP.ico(0.34, 0, color), { sz: 2.1, sy: 0.7 }), LP.place(LP.cone(0.12, 0.35, 4, C.gold), { z: 0.7, rx: 1.57 })]);
  const wing = P.tris([[0, 0, 0.4], [1.7, 0, -0.3], [0, 0, -0.4], [0, 0, -0.4], [1.7, 0, -0.3], [0, 0, 0.4]], color), one = (geo, cb) => { const im = new THREE.InstancedMesh(geo, getMat('std'), cb); im.frustumCulled = false; flock.add(im); return im; };
  const bm = one(body, n), wm = one(wing, n * 2), d = new THREE.Object3D(), off = Array.from({ length: n }, () => [R.range(-6, 6), R.range(-2, 2), R.range(-6, 6)]);
  b.object(flock, (dt, t) => { const a = t * 0.16; flock.position.set(x + Math.cos(a) * r, y + Math.sin(t * 0.7) * 1.5, z + Math.sin(a) * r); flock.rotation.y = -a; off.forEach((o, i) => { d.position.set(...o); d.rotation.set(0, 0, 0); d.updateMatrix(); bm.setMatrixAt(i, d.matrix); const f = Math.sin(t * 7 + i) * 0.6; for (const s of [0, 1]) { d.rotation.set(0, 0, s ? Math.PI - f : f); d.updateMatrix(); wm.setMatrixAt(i * 2 + s, d.matrix); } }); bm.instanceMatrix.needsUpdate = wm.instanceMatrix.needsUpdate = true; });
}
/** 바람에 굴러가는 회전초 */
export function tumbleweed(b, path, o = {}) {
  const parts = []; for (let i = 0; i < 7; i++) parts.push(LP.place(LP.torus(0.62, 0.05, 3, 9, i % 2 ? 0xb5834a : 0xd1a05e), { rx: i * 0.9, ry: i * 1.7 })); const m = b.mesh(LP.merge(parts)), [x0, z0, x1, z1] = path, len = Math.hypot(x1 - x0, z1 - z0);
  b.object(m, (dt, t) => { const k = (t * (o.speed ?? 3.2) / len + (o.phase ?? 0)) % 1, x = LP.lerp(x0, x1, k), z = LP.lerp(z0, z1, k), hop = Math.abs(Math.sin(t * 3.1)); m.position.set(x, (b.heightAt(x, z) ?? 0) + 0.65 + hop * 0.7, z); m.scale.setScalar(Math.min(1, Math.sin(k * Math.PI) * 6)); m.rotation.set(0, Math.atan2(x1 - x0, z1 - z0), 0); m.rotateX(t * 5); }); m.userData.cull = 95;
}
/** 피라미드 위에 떠서 도는 황금 관석 + 빛줄기 */
export function capstone(b, { x, y, z, r = 11 }) {
  const g = new THREE.Group(), s = Math.PI / 4, h = r * 0.95; const layer = (r0, r1, y0, y1, c) => LP.paint(new THREE.CylinderGeometry(r1, r0, y1 - y0, 4, 1).rotateY(s).translate(0, (y0 + y1) / 2, 0), c, { jitter: 0.04 }); const R = (t) => r * 1.35 * (1 - t);
  g.add(b.mesh(LP.merge([layer(R(0), R(0.3), 0, h * 0.3, C.gold), layer(R(0.3) * 0.96, R(0.4) * 0.96, h * 0.3, h * 0.4, C.teal), layer(R(0.4), 0.01, h * 0.4, h, C.goldHi), layer(r * 0.3, R(0) * 0.92, -h * 0.42, 0, C.stoneLo)]), 'std', false));
  const eye = LP.merge([0, 1, 2, 3].map((i) => LP.place(P.glyph(2, 3), { y: h * 0.17, z: R(0.17) * 0.72, rx: -0.75 }).rotateY(i * Math.PI / 2))); g.add(b.mesh(eye, 'softglow', false));
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 3, 13, 12, 1, true).translate(0, -10, 0), new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false })); g.add(beam); g.position.set(x, y, z);
  const orbit = new THREE.Group(); orbit.add(b.mesh(LP.merge(Array.from({ length: 9 }, (_, k) => LP.place(LP.rock(0.6 + (k % 3) * 0.45, k % 2 ? C.stone : C.stoneHi, { seed: k }), { x: Math.cos(k * 0.7) * (r * 1.5 + (k % 3)), z: Math.sin(k * 0.7) * (r * 1.5 + (k % 3)), y: (k % 4) * 1.2 }))), 'std', false)); g.add(orbit);
  b.object(g, (dt, t) => { g.position.y = y + Math.sin(t * 0.6) * 0.9; g.children[0].rotation.y = g.children[1].rotation.y = t * 0.14; orbit.rotation.y = -t * 0.09; beam.material.opacity = 0.1 + Math.sin(t * 1.3) * 0.03; });
}
/** 지평선에 걸린 거대한 노을 태양: 피라미드 뒤에서 실루엣을 만든다 */
export function giantSun(b, { x, y, z, r }) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r * 2, 40), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uR: { value: r } }, vertexShader: 'varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 p; uniform float uR; void main(){ float d=length(p)/uR; float disc=1.-smoothstep(.985,1.,d); vec3 c=mix(vec3(1.,.55,.36),vec3(1.,.86,.52),smoothstep(-.9,.7,p.y/uR)); float halo=pow(max(0.,1.-(d-1.)),2.6)*.5*step(1.,d+.02); float haze=smoothstep(-1.05,-.1,p.y/uR); gl_FragColor=vec4(mix(vec3(1.,.8,.58),c,disc),max(disc*.92,halo)*(.25+.75*haze)); }' }));
  m.position.set(x, y, z); m.renderOrder = -5; b.object(m);
}
/** 떠 있는 유적 조각들 (천천히 오르내림) */
export function floatingRuins(b, list) {
  const g = b.mesh(LP.merge(list.map(([x, y, z, s], i) => LP.place(LP.merge([LP.bevelBox(3, 1.4, 2.4, 0.3, C.stone, { up: C.sandHi, seed: i }), LP.box(3.04, 0.3, 2.44, C.teal).translate(0, 0.5, 0), LP.place(LP.cone(1.3, 2.4, 5, C.stoneLo), { rx: Math.PI, y: 0 })]), { x, y, z, s, ry: i * 1.3, rz: 0.12 * (i % 3 - 1) }))), 'std', false); b.object(g, (dt, t) => { g.position.y = Math.sin(t * 0.7) * 0.6; });
}
/** 활활 타는 장식 불꽃 여러 개를 인스턴스 한 번에. pts:[x,y,z,크기] */
export function flames(b, pts) {
  const R = LP.rng(9), per = 4, im = new THREE.InstancedMesh(new THREE.ConeGeometry(0.5, 1, 6, 5, true).translate(0, 0.5, 0), makeFlame(), pts.length * per), d = new THREE.Object3D(); im.frustumCulled = false; im.renderOrder = 2;
  pts.forEach(([x, y, z, s = 1], i) => { for (let k = 0; k < per; k++) { d.position.set(x + (k ? R.range(-0.28, 0.28) * s : 0), y, z + (k ? R.range(-0.28, 0.28) * s : 0)); d.rotation.y = R() * 6; const h = s * (k ? R.range(0.8, 1.3) : 1.8); d.scale.set(s * (k ? 0.7 : 1.1), h, s * (k ? 0.7 : 1.1)); d.updateMatrix(); im.setMatrixAt(i * per + k, d.matrix); } const h = glowSprite(0xff9a3a, 4 * s, 0.26); h.position.set(x, y + 0.7 * s, z); b.object(h); h.userData.cull = 90; });
  b.object(im);
}
/** 멀어서 안개에 묻힌 작은 것들은 그리지 않는다. 각자의 visible 로직과 충돌하지 않게 우리가 숨긴 것만 되살린다 */
export function distanceCull(level) {
  const list = level.entities.map((e) => [e.g ?? e.m?.group ?? (e.m?.isObject3D ? e.m : null), e.w > 8 ? 160 : 88]).filter(([o]) => o?.isObject3D); level.scene.children.forEach((o) => o.userData.cull && list.push([o, o.userData.cull]));
  level.animated.push((dt, t, g) => { const c = g.camera.cam.position; for (const [o, far] of list) { const out = Math.hypot(o.position.x - c.x, o.position.z - c.z) > far; if (out && o.visible) { o.visible = false; o.userData.hid = true; } else if (!out && o.userData.hid) { o.visible = true; o.userData.hid = false; } } });
}
/** 특정 구역에서 카메라를 살짝 눕혀 거대한 풍경을 보여준다(직접 조작 중이면 건드리지 않음) */
export function vistas(b, zones) {
  b.animate((dt, t, g) => { const c = g.camera, p = g.player.pos, v = g.player.vel; if (c.manual > 0 || c.cine || g.state !== 'play') return; for (const [x0, z0, x1, z1, pitch] of zones) if (p.x > x0 && p.x < x1 && p.z < z0 && p.z > z1) { if (Math.hypot(v.x, v.z) > 2) c.pitch -= (0.42 - c.pitch) * Math.min(1, dt * 0.5); /* 기본 정렬 상쇄 */ c.pitch += (pitch - c.pitch) * Math.min(1, dt * 1.6); return; } });
}
