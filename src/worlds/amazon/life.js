// 아마존의 살아있는 것들과 효과: 폭포, 빛줄기, 새, 나비, 물고기, 악어, 늘보, 흔들리는 덩굴.
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { U, FOG_PARS, glowSprite } from '../../gfx/materials.js';
import * as A from './props.js';

const VERT = 'attribute float aA; varying float vA; varying vec2 vUv2; varying vec3 vWPos, vN; void main(){ vA = aA; vUv2 = uv; vec4 w = modelMatrix * vec4(position, 1.); vWPos = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }';

/** 폭포: 넓은 물줄기 하나. 위 (x,y1,z) → 아래 y0, 폭 w. 앞은 +Z */
export function waterfall(b, { x, z, y0, y1, w }) {
  const nx = 9, ny = 14, pos = [], uv = [], alpha = [], idx = [], H = y1 - y0;
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny, out = Math.sqrt(v) * 2.4 + Math.sin(i * 2.4) * 0.28 * v; pos.push(x + (u - 0.5) * w * (1 + v * 0.16), y1 - H * v * v * 0.35 - H * v * 0.65, z + out); uv.push(u, v); alpha.push(1); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, c = a + nx + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aA', new THREE.Float32BufferAttribute(alpha, 1)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { ...U, uH: { value: H }, uW: { value: w }, uSee: { value: 1 } }, vertexShader: VERT, fragmentShader: `
    varying float vA; varying vec2 vUv2; varying vec3 vWPos, vN; uniform float uTime, uH, uW, uSee; ${FOG_PARS}
    float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
    void main(){ float cx = floor(vUv2.x * uW * 1.7), sp = .55 + h(vec2(cx, 1.)) * .35, fy = vUv2.y * uH * .16 - uTime * sp * 1.7 + h(vec2(cx, 7.)) * 9.;
      float s = h(vec2(cx, floor(fy))), k = fract(fy); float band = step(.45, s) * smoothstep(0., .18, k) * smoothstep(1., .5, k);
      vec3 col = mix(vec3(.24, .74, .74), vec3(.52, .93, .86), h(vec2(cx, 3.))); col = mix(col, vec3(.93, 1., .95), band * .85 + smoothstep(.86, 1., vUv2.y) * .7 + smoothstep(.05, 0., vUv2.y) * .5);
      float e = smoothstep(0., .07, vUv2.x) * smoothstep(1., .93, vUv2.x); gl_FragColor = vec4(applyWorldFog(col, vWPos), (.74 + band * .2) * (.35 + .65 * e) * uSee * smoothstep(1., 7., distance(cameraPosition, vWPos))); }` });
  const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 3; b.object(mesh);
  // 물보라: 아래에서 통통 튀는 거품 덩이
  const n = 12, foam = new THREE.InstancedMesh(LP.ico(0.8, 0, 0xf2fffa, { jitter: 0.02 }), b.mesh(LP.box(1, 1, 1, 0), 'softglow').material, n), d = new THREE.Object3D();
  foam.frustumCulled = false; b.object(foam, (dt, t, game) => {
    for (let i = 0; i < n; i++) { const k = (t * 0.5 + i * 0.37) % 1; d.position.set(x + ((i + 0.5) / n - 0.5) * w * 1.25, y0 + Math.sin(k * 3.14) * 0.7 - 0.25, z + 2.7 + (i % 3) * 0.55 + k * 0.9); d.rotation.set(i + t, i * 2, t * 0.7); d.scale.setScalar(Math.sin(k * 3.14) * (0.7 + (i % 4) * 0.16)); d.updateMatrix(); foam.setMatrixAt(i, d.matrix); }
    foam.instanceMatrix.needsUpdate = true;
    const q = game.player.pos, behind = q.z < z + 0.6 && q.y < y0 + 12 && Math.abs(q.x - x) < w; m.uniforms.uSee.value += ((behind ? 0.32 : 1) - m.uniforms.uSee.value) * Math.min(1, dt * 5); // 폭포 뒤에 들어가면 비쳐 보이게
    if (game.player.pos.z < z + 45 && Math.random() < dt * 14) game.particles.burst({ pos: { x: x + (Math.random() - 0.5) * w, y: y0 + 0.6, z: z + 3.4 }, colors: [0xffffff, 0xbff5e6], count: 2, radius: 1, speed: 3, gravity: -4, size: 0.2, life: 1.2 });
  });
}

/** 빛줄기 묶음(한 번의 드로우콜). list: [{x,y(바닥),z,h,r,tilt,a}] */
export function sunBeams(b, list, color = 0xe9ffb0) {
  const geos = list.map(({ x, y, z, h = 18, r = 2, tilt = 0.3, a = 1 }) => { const g = new THREE.CylinderGeometry(r * 0.45, r, h, 9, 3, true).translate(0, h / 2, 0).toNonIndexed(), p = g.attributes.position, al = new Float32Array(p.count); for (let i = 0; i < p.count; i++) { const v = p.getY(i) / h; al[i] = a * Math.min(1, v * 3.2) * Math.pow(1 - v, 0.8); } g.setAttribute('aA', new THREE.BufferAttribute(al, 1)); return LP.place(g, { x, y, z, rz: tilt, rx: tilt * 0.35 }); });
  const m = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, uCol: { value: new THREE.Color(color) } }, vertexShader: VERT, fragmentShader: `
    varying float vA; varying vec2 vUv2; varying vec3 vWPos, vN; uniform float uTime; uniform vec3 uCol;
    void main(){ vec3 v = cameraPosition - vWPos; float d = length(v); float f = abs(dot(normalize(vN), v / d)); float a = vA * f * f * .5 * (.8 + .2 * sin(uTime * .7 + vWPos.x * .5)) * smoothstep(2., 9., d) * smoothstep(130., 60., d); gl_FragColor = vec4(uCol * a, a); }` });
  const mesh = new THREE.Mesh(LP.merge(geos), m); mesh.renderOrder = 4; b.object(mesh); return mesh;
}

/** 원을 그리며 나는 큰부리새 */
export function flyingToucan(b, { x, y, z, r = 14, speed = 0.35, phase = 0, s = 1.3 }) {
  const g = new THREE.Group(); g.add(b.mesh(A.toucanBody(), 'std')); const L = b.mesh(A.toucanWing(-1), 'std', false), R = b.mesh(A.toucanWing(1), 'std', false); L.position.set(-0.28, 0.12, 0); R.position.set(0.28, 0.12, 0); g.add(L, R); g.scale.setScalar(s);
  b.object(g, (dt, t) => { const a = t * speed + phase; g.position.set(x + Math.cos(a) * r, y + Math.sin(a * 2.3) * 1.6, z + Math.sin(a) * r * 0.7); g.rotation.set(0, Math.atan2(-Math.sin(a) * r, Math.cos(a) * r * 0.7) , 0); g.rotateZ(-0.25); const f = Math.sin(t * 9 + phase) * (0.35 + 0.45 * Math.max(0, Math.sin(t * 0.8 + phase))); L.rotation.z = -f - 0.12; R.rotation.z = f + 0.12; });
}
/** 앉아서 두리번거리는 큰부리새 */
export function perchedToucan(b, { x, y, z, ry = 0, s = 1.2 }) { const m = b.mesh(A.toucanBody(), 'std'); m.position.set(x, y + 0.42 * s, z); m.scale.setScalar(s); b.object(m, (dt, t) => { m.rotation.set(-0.35 + Math.max(0, Math.sin(t * 1.3 + x)) * 0.3, ry + Math.sin(t * 0.7 + x) * 0.7, 0); }); }

/** 나비 떼: 중심점마다 몇 마리씩 (날개 좌/우 인스턴싱 2콜) */
export function butterflies(b, centers, per = 4) {
  const n = centers.length * per, cols = [0x5ad0ff, 0xff8ac8, 0xffe066, 0xc49bff], mat = b.mesh(LP.box(1, 1, 1, 0), 'softglow').material, d = new THREE.Object3D(), c = new THREE.Color();
  const wings = [-1, 1].map((s) => { const m = new THREE.InstancedMesh(A.butterflyWing(s), mat, n); m.frustumCulled = false; for (let i = 0; i < n; i++) m.setColorAt(i, c.set(cols[(i * 7) % 4]).multiplyScalar(0.8)); b.object(m); return m; });
  b.animate((dt, t) => { for (let i = 0; i < n; i++) { const [cx, cy, cz] = centers[i % centers.length], p = i * 1.9, r = 1.4 + (i % 5) * 0.55, a = t * (0.5 + (i % 3) * 0.17) + p, f = Math.sin(t * 11 + p) * 0.95; for (const k of [0, 1]) { d.position.set(cx + Math.cos(a) * r + Math.sin(a * 2.7) * 0.6, cy + 1.3 + Math.sin(a * 3.1 + p) * 0.7, cz + Math.sin(a) * r); d.rotation.set(0.25, -a, (k ? 1 : -1) * (0.35 + f), 'YXZ'); d.scale.setScalar(1.05); d.updateMatrix(); wings[k].setMatrixAt(i, d.matrix); } } wings[0].instanceMatrix.needsUpdate = wings[1].instanceMatrix.needsUpdate = true; });
}
/** 물 위로 포물선을 그리며 뛰는 물고기 */
export function jumpingFish(b, { x, z, dir = 0, phase = 0, period = 4.5 }) {
  const m = b.mesh(A.fish(), 'std', false); let was = false;
  b.object(m, (dt, t, game) => { const k = ((t + phase) % period) / 1.15; m.visible = k < 1; if (k < 1) { m.position.set(x + Math.sin(dir) * (k - 0.5) * 4, -0.5 + Math.sin(k * Math.PI) * 2.4, z + Math.cos(dir) * (k - 0.5) * 4); m.rotation.set(-Math.cos(k * Math.PI) * 1.05, dir, 0, 'YXZ'); }
    if (was !== k < 1) { was = k < 1; if (game.player.pos.distanceTo(m.position) < 40) game.particles.burst({ pos: { x: m.position.x, y: 0.1, z: m.position.z }, colors: [0xffffff, 0xaef2e4], count: 8, speed: 4, up: 0.8, size: 0.12 }); } });
}
/** 위에 탈 수 있는 착한 악어. 멈출 때마다 제자리에서 빙글 돌아 다음 방향을 본다 */
export function crocodile(b, { from, to, speed = 2.8, wait = 1.7, phase = 0, y = 0.42 }) {
  const e = b.movingPlatform({ path: [[from[0], y, from[1]], [to[0], y, to[1]]], speed, wait, phase, geo: A.crocBody(), glow: false }), tail = b.mesh(A.crocTail(), 'std', false), fwd = Math.atan2(to[0] - from[0], to[1] - from[1]); let yaw = fwd;
  tail.position.set(0, -0.1, -2.2); e.g.add(tail); e.g.rotation.y = yaw; // 꼬리는 장식(충돌 없음)
  b.animate((dt, t, game) => { const want = e.dir > 0 ? fwd : fwd + Math.PI; yaw += Math.max(-1, Math.min(1, (want - yaw) * 3)) * dt * 2.4; e.g.rotation.y = yaw; tail.rotation.y = Math.sin(t * 3.2) * 0.4; if (e.wait <= 0 && Math.random() < dt * 7 && game.player.pos.distanceTo(e.g.position) < 40) game.particles.burst({ pos: { x: e.g.position.x - Math.sin(yaw) * 4, y: 0.1, z: e.g.position.z - Math.cos(yaw) * 4 }, color: 0xeafff4, count: 2, radius: 0.6, speed: 1.6, size: 0.14, life: 0.7 }); });
  return e;
}
/** 줄에 매달려 흔들리는 것(늘보, 덩굴, 등불) 공통 */
export function swing(b, meshes, { x, y, z, ry = 0, s = 1, amp = 0.12, speed = 1, axis = 'z' }) { const g = new THREE.Group(); g.add(...meshes); g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(s); b.object(g, (dt, t) => { g.rotation[axis] = Math.sin(t * speed + x + z) * amp; }); return g; }
/** 여러 등불을 인스턴싱(2콜) + 은은한 후광 */
export function lanterns(b, pts) {
  const { frame, bulb } = A.lantern(), d = new THREE.Object3D(), M = (k) => b.mesh(LP.box(1, 1, 1, 0), k).material, ms = [new THREE.InstancedMesh(frame, M('std'), pts.length), new THREE.InstancedMesh(bulb, M('softglow'), pts.length)]; ms.forEach((m) => { m.frustumCulled = false; b.object(m); });
  b.animate((dt, t) => { pts.forEach(([x, y, z, s = 1], i) => { d.position.set(x, y, z); d.rotation.set(Math.sin(t * 1.3 + i) * 0.12, i, Math.sin(t * 1.1 + i * 2) * 0.14); d.scale.setScalar(s); d.updateMatrix(); ms[0].setMatrixAt(i, d.matrix); ms[1].setMatrixAt(i, d.matrix); }); ms[0].instanceMatrix.needsUpdate = ms[1].instanceMatrix.needsUpdate = true; });
}
export { glowSprite };
