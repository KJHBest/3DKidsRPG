// 파티클: burst/emit(CPU 풀, 로우폴리 조각) + ambient(GPU, 카메라 주변 순환)
import * as THREE from 'three';
import { U } from './materials.js';

const MAX = 1400;
const MAX_PUFF = 220;
const FAR = 110;
const _m = new THREE.Matrix4(),
  _q = new THREE.Quaternion(),
  _e = new THREE.Euler(),
  _p = new THREE.Vector3(),
  _s = new THREE.Vector3(),
  _c = new THREE.Color();
export class Particles {
  constructor(scene) {
    this.scene = scene;
    this.mesh = new THREE.InstancedMesh(
      new THREE.OctahedronGeometry(1, 0),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.95 }),
      MAX,
    );
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    scene.add(this.mesh);
    // 둥글고 비치는 뭉치(김·연기·먼지)
    this.puffs = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(1, 1),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.42, depthWrite: false }),
      MAX_PUFF,
    );
    this.puffs.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_PUFF * 3), 3);
    this.puffs.frustumCulled = false;
    this.puffs.count = 0;
    scene.add(this.puffs);
    this.list = [];
    this.eye = null;
    this.ambient = null;
  }
  /**
   * o: {pos, color|colors, count, speed, size, life, gravity, spread(0..1 위로 쏠림), glow(HDR배수), vel, radius, drag, grow,
   *   puff:true(각진 조각 대신 둥글고 비치는 뭉치: 김·연기·먼지)}. 카메라에서 아주 먼 곳의 것은 만들지 않는다
   */
  burst(o) {
    if (this.eye && this.eye.distanceToSquared(o.pos) > FAR * FAR) return;
    const n = o.count ?? 12;
    for (let i = 0; i < n; i++) {
      if (this.list.length >= MAX) this.list.shift();
      const a = Math.random() * 6.283,
        u = Math.random() * 2 - 1,
        k = Math.sqrt(1 - u * u);
      const sp = (o.speed ?? 4) * (0.5 + Math.random() * 0.7),
        up = o.up ?? 0.4,
        rad = o.radius ?? 0.1;
      _c.set(o.colors ? o.colors[(Math.random() * o.colors.length) | 0] : (o.color ?? 0xffffff)).multiplyScalar(
        o.glow ?? 1.2,
      );
      const dx = Math.cos(a) * k,
        dy = u,
        dz = Math.sin(a) * k;
      this.list.push({
        x: o.pos.x + dx * rad,
        y: o.pos.y + dy * rad,
        z: o.pos.z + dz * rad,
        vx: dx * sp + (o.vel?.x ?? 0),
        vy: (dy * (1 - up) + up) * sp + (o.vel?.y ?? 0),
        vz: dz * sp + (o.vel?.z ?? 0),
        r: _c.r,
        g: _c.g,
        b: _c.b,
        s: (o.size ?? 0.14) * (0.6 + Math.random() * 0.8),
        t: 0,
        life: (o.life ?? 0.7) * (0.7 + Math.random() * 0.6),
        gr: o.gravity ?? -12,
        dr: o.drag ?? 1.5,
        rot: Math.random() * 6,
        grow: o.grow ?? 0,
        puff: !!o.puff,
      });
    }
  }
  setAmbient(cfg) {
    if (this.ambient) {
      this.scene.remove(this.ambient);
      this.ambient.geometry.dispose();
      this.ambient.material.dispose();
      this.ambient = null;
    }
    if (!cfg) return;
    // cfg: {count,colors,size,vel:[x,y,z],sway,twinkle,glow,box}
    const n = cfg.count ?? 250,
      B = cfg.box ?? 40;
    const g = new THREE.BufferGeometry(),
      pos = new Float32Array(n * 3),
      col = new Float32Array(n * 3),
      rnd = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = Math.random() * B;
      pos[i * 3 + 1] = Math.random() * B * 0.6;
      pos[i * 3 + 2] = Math.random() * B;
      rnd[i] = Math.random();
      _c.set(cfg.colors[i % cfg.colors.length]).multiplyScalar(cfg.glow ?? 1);
      col.set([_c.r, _c.g, _c.b], i * 3);
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('rnd', new THREE.BufferAttribute(rnd, 1));
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: cfg.glow > 1.2 ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: {
        uTime: U.uTime,
        uVel: { value: new THREE.Vector3(...(cfg.vel ?? [0.4, -0.8, 0.2])) },
        uSway: { value: cfg.sway ?? 0.8 },
        uSize: { value: cfg.size ?? 0.16 },
        uTw: { value: cfg.twinkle ?? 0 },
        uB: { value: new THREE.Vector3(B, B * 0.6, B) },
        uScale: { value: 700 },
      },
      vertexShader: /* glsl */ `attribute vec3 color; attribute float rnd; varying vec4 vC; varying float vR; uniform float uTime,uSway,uSize,uTw,uScale; uniform vec3 uVel,uB;
        void main(){ vec3 p = position + uVel*uTime*(.6+.8*rnd); p.x += sin(uTime*(.6+rnd)+rnd*40.)*uSway; p.z += cos(uTime*(.5+rnd)+rnd*70.)*uSway;
          p = mod(p - cameraPosition + uB*.5, uB) - uB*.5 + cameraPosition; vec4 mv = viewMatrix*vec4(p,1.); gl_Position = projectionMatrix*mv;
          float d = -mv.z; vR = rnd*6.28 + uTime*(rnd-.5)*3.; float fade = smoothstep(uB.x*.5, uB.x*.32, d)*smoothstep(1.,3.,d);
          vC = vec4(color, fade*mix(1., .5+.5*sin(uTime*3.*(.5+rnd)+rnd*60.), uTw)); gl_PointSize = uSize*uScale*(.6+.8*rnd)/max(d,.1); }`,
      fragmentShader: /* glsl */ `varying vec4 vC; varying float vR; uniform float uTw; void main(){ vec2 q = gl_PointCoord-.5; float c=cos(vR), s=sin(vR); q = mat2(c,-s,s,c)*q;
          float a = uTw>.0 ? pow(max(0.,1.-length(q)*2.),2.) : step(abs(q.x)*1.6+abs(q.y), .46); if (a<.02) discard; gl_FragColor = vec4(vC.rgb, vC.a*a); }`,
    });
    this.ambient = new THREE.Points(g, m);
    this.ambient.frustumCulled = false;
    this.scene.add(this.ambient);
  }
  /** eye: 카메라 위치. 눈앞을 지나는 조각은 작게 줄여 화면을 가리지 않게 한다 */
  update(dt, eye) {
    if (eye) this.eye = (this.eye ?? new THREE.Vector3()).copy(eye);
    const arr = this.list;
    let alive = 0;
    let bits = 0;
    let puffs = 0;
    for (const p of arr) {
      p.t += dt;
      if (p.t >= p.life) continue;
      this._move(p, dt);
      arr[alive++] = p;
      _m.compose(
        _p.set(p.x, p.y, p.z),
        _q.setFromEuler(_e.set(p.rot + p.t * 4, p.rot * 2 + p.t * 3, 0)),
        _s.setScalar(this._size(p, eye)),
      );
      if (!p.puff) this._put(this.mesh, bits++, p);
      else if (puffs < MAX_PUFF) this._put(this.puffs, puffs++, p);
    }
    arr.length = alive;
    this._flush(this.mesh, bits);
    this._flush(this.puffs, puffs);
  }
  _move(p, dt) {
    const d = Math.exp(-p.dr * dt);
    p.vx *= d;
    p.vz *= d;
    p.vy = p.vy * d + p.gr * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
  }
  _size(p, eye) {
    const d2 = eye ? (p.x - eye.x) ** 2 + (p.y - eye.y) ** 2 + (p.z - eye.z) ** 2 : 99;
    const nearK = d2 > 25 ? 1 : Math.max(0, d2 - 2) / 23;
    const k = p.t / p.life;
    const grow = p.grow ? 1 + p.grow * k : 1;
    const born = p.puff ? Math.min(1, k * 6) : 1;
    return nearK * p.s * grow * born * (1 - k * k);
  }
  _put(mesh, i, p) {
    mesh.setMatrixAt(i, _m);
    const col = mesh.instanceColor.array;
    col[i * 3] = p.r;
    col[i * 3 + 1] = p.g;
    col[i * 3 + 2] = p.b;
  }
  _flush(mesh, n) {
    const had = mesh.count;
    mesh.count = n;
    if (!n && !had) return;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
  }
  clear() {
    this.list.length = 0;
  }
}
