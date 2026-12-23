// 초록 초원마을의 움직이는 것들: 폭포, 나비/새/물고기 떼, 햇살 기둥, 입장 연출
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { U, FOG_PARS, getMat, glowSprite } from '../../gfx/materials.js';

/** 폭포 막. (x,y)는 물이 떨어지는 바닥 중심, ry 방향으로 흘러내린다 */
export function waterfall(b, { x, y, z, w, h, ry = 0, bulge = 1.4, speed = 1 }) {
  const g = new THREE.PlaneGeometry(w, h, 10, 14).translate(0, h / 2, 0),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = LP.clamp(p.getY(i) / h),
      u = (p.getX(i) / w) * 2;
    p.setXYZ(
      i,
      p.getX(i) * (1.12 - v * 0.18),
      p.getY(i),
      bulge * (1 - v ** 2.2) - Math.abs(u) ** 2 * 0.5 + LP.noise2(u * 3, v * 2, 3) * 0.22,
    );
  }
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    uniforms: { ...U, uSpeed: { value: speed }, uSize: { value: new THREE.Vector2(w, h) } },
    vertexShader:
      'varying vec2 vUv; varying vec3 vWPos; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vWPos = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */ `varying vec2 vUv; varying vec3 vWPos; uniform float uTime, uSpeed; uniform vec2 uSize; ${FOG_PARS}
      float h1(float n){ return fract(sin(n * 91.7) * 4375.5); }
      float band(float n, float f){ float c = floor(vUv.x * uSize.x * n), r = h1(c + n); float v = fract(vUv.y * uSize.y * f * (.7 + r * .5) + uTime * uSpeed * (.55 + r * .5) + r * 9.); return smoothstep(.0, .12, v) * (1. - smoothstep(.35 + r * .3, .8, v)); }
      void main(){
        vec3 n = normalize(cross(dFdx(vWPos), dFdy(vWPos))); float li = .92 + .16 * abs(dot(n, uSunDir));
        vec3 c = mix(vec3(.13, .56, .82), vec3(.42, .86, .95), .5 + .5 * band(.9, .07)); c = mix(c, vec3(.96, 1., 1.), band(2.3, .13) * .6 + band(1.3, .05) * .3);
        float foot = smoothstep(2.6 + sin(uTime * 3. + vWPos.z * 2. + vWPos.x * 2.) * .5, .2, vUv.y * uSize.y), lip = smoothstep(uSize.y - 1.2, uSize.y, vUv.y * uSize.y); c = mix(c, vec3(1.02), max(foot, lip * .7));
        float e = min(vUv.x, 1. - vUv.x) * uSize.x; float a = smoothstep(.0, .5, e + sin(vUv.y * uSize.y * 1.3 + uTime * 5.) * .18) * .93; if (a < .05) discard;
        gl_FragColor = vec4(applyWorldFog(c * li, vWPos), a); }`,
  });
  const m = new THREE.Mesh(g, mat);
  m.position.set(x, y, z);
  m.rotation.y = ry;
  m.renderOrder = 2;
  m.userData.landmark = true;
  b.object(m);
  // 바닥 물안개
  const foot = new THREE.Vector3(x + Math.sin(ry) * (bulge + 0.4), y + 0.2, z + Math.cos(ry) * (bulge + 0.4)),
    mist = glowSprite(0xe6fbff, w * 1.3, 0.28);
  mist.position.copy(foot).y += 0.8;
  b.object(mist);
  b.animate((dt, t, game) => {
    mist.material.opacity = 0.24 + Math.sin(t * 2.3) * 0.05;
    if (Math.abs(game.player.pos.z - z) < 45 && Math.random() < dt * 14)
      game.particles.burst({
        pos: foot,
        colors: [0xffffff, 0xcdf5ff],
        count: 2,
        radius: w * 0.4,
        speed: 2.6,
        up: 0.7,
        size: 0.16,
        life: 0.9,
        gravity: -5,
      });
  });
}

/** 인스턴스 떼. fn(i, t, out{p, ry, sx, sy, s}) */
function swarm(b, geo, n, fn, o = {}) {
  const im = new THREE.InstancedMesh(geo, o.mat ?? getMat('std'), n),
    m = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler(0, 0, 0, 'YXZ'),
    s = new THREE.Vector3(),
    out = { p: new THREE.Vector3(), ry: 0, rx: 0, sx: 1, sy: 1, s: 1 };
  if (o.colors) for (let i = 0; i < n; i++) im.setColorAt(i, new THREE.Color(o.colors[i % o.colors.length]));
  im.frustumCulled = false;
  im.castShadow = !!o.cast;
  const upd = (t, g) => {
    for (let i = 0; i < n; i++) {
      out.rx = 0;
      out.sx = out.sy = out.s = 1;
      fn(i, t, out, g);
      im.setMatrixAt(
        i,
        m.compose(out.p, q.setFromEuler(e.set(out.rx, out.ry, 0)), s.set(out.s * out.sx, out.s * out.sy, out.s)),
      );
    }
    im.instanceMatrix.needsUpdate = true;
  };
  b.object(im, (dt, t, g) => upd(t, g));
  return im;
}
/** 꽃밭 위 나비들. spots:[[x,y,z]...] */
export function butterflies(b, geo, spots, per = 3) {
  const mat = getMat('foliage').isMaterial
    ? new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
    : null;
  mat.fog = false;
  swarm(
    b,
    geo,
    spots.length * per,
    (i, t, o) => {
      const c = spots[Math.floor(i / per)],
        k = i * 1.7,
        r = 1.6 + (i % 3) * 0.9,
        a = t * (0.35 + (i % 4) * 0.09) + k;
      o.p.set(
        c[0] + Math.cos(a) * r + Math.sin(t * 0.7 + k) * 0.8,
        c[1] + 1.3 + Math.sin(t * 1.3 + k) * 0.5 + Math.sin(t * 7 + k) * 0.07,
        c[2] + Math.sin(a * 1.3) * r,
      );
      o.ry = -a * 1.15;
      o.sx = 0.25 + Math.abs(Math.cos(t * 9 + k)) * 0.85;
      o.s = 0.95;
    },
    { mat, colors: [0xffffff, 0xff9aa6, 0xffe07a, 0xa9dcff, 0xffb98a] },
  );
}
/** 벌통 주위를 붕붕 도는 꿀벌 */
export function bees(b, geo, spots, per = 6) {
  swarm(b, geo, spots.length * per, (i, t, o) => {
    const c = spots[Math.floor(i / per)],
      k = i * 2.1,
      a = t * (0.9 + (i % 3) * 0.25) + k,
      r = 2.1 + Math.sin(t * 0.8 + k) * 0.8;
    o.p.set(
      c[0] + Math.cos(a) * r,
      c[1] + Math.sin(t * 2.1 + k) * 0.7 + Math.sin(t * 23 + k) * 0.03,
      c[2] + Math.sin(a) * r,
    );
    o.ry = -a;
  });
}
/** 하늘을 도는 새 떼 */
export function birds(b, geo, c, n = 7) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.fog = false;
  swarm(
    b,
    geo,
    n,
    (i, t, o) => {
      const row = Math.ceil(i / 2) * (i % 2 ? 1 : -1),
        a = t * 0.13,
        r = 34 + row * 1.5,
        a2 = a - Math.abs(row) * 0.05;
      o.p.set(c[0] + Math.cos(a2) * r, c[1] + Math.sin(t * 0.5 + i) * 0.5, c[2] + Math.sin(a2) * r * 1.5);
      o.ry = Math.atan2(-Math.sin(a2), Math.cos(a2) * 1.5);
      o.sy = Math.sin(t * 6 + i) * 1.3;
      o.s = 0.9;
    },
    { mat },
  );
}
/** 포물선으로 뛰어오르는 물고기. spots:[[x,y,z,ry]...] */
export function fishes(b, geo, spots) {
  swarm(
    b,
    geo,
    spots.length,
    (i, t, o, g) => {
      const [x, y, z, ry] = spots[i],
        per = 3.6 + i * 0.7,
        k = ((t + i * 1.9) % per) / 1.15,
        d = (k - 0.5) * 3.2,
        on = k < 1;
      o.p.set(x + Math.sin(ry) * d, on ? y - 0.4 + Math.sin(k * Math.PI) * 1.9 : y - 3, z + Math.cos(ry) * d);
      o.ry = ry;
      o.rx = -Math.cos(Math.min(1, k) * Math.PI) * 1;
      o.s = 1.15;
      if (g && on && (k < 0.03 || k > 0.96) && Math.abs(g.player.pos.z - z) < 40)
        g.particles.burst({
          pos: o.p,
          colors: [0xffffff, 0x9fe8ff],
          count: 4,
          speed: 3,
          up: 0.8,
          size: 0.13,
          life: 0.5,
        });
    },
    { cast: true },
  );
}
/** 나뭇잎 사이로 드는 햇살 기둥 */
export function sunShafts(b, list) {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { ...U },
    vertexShader:
      'varying vec2 vUv; varying float vN; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.); vec3 n = normalize(normalMatrix * normal); vN = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }',
    fragmentShader:
      'varying vec2 vUv; varying float vN; uniform float uTime; uniform vec3 uSunColor; void main(){ float a = smoothstep(0., .35, vUv.y) * smoothstep(1., .55, vUv.y) * pow(vN, 1.6) * (.075 + .02 * sin(uTime * .8 + vUv.x * 12.)); gl_FragColor = vec4(uSunColor * vec3(.95, 1., .78), a); }',
  });
  const parts = list.map(([x, y, z, r, h]) => {
      const g = new THREE.CylinderGeometry(r * 0.55, r, h, 10, 1, true).translate(0, h / 2, 0);
      g.rotateZ(-0.26).rotateX(0.16);
      return g.translate(x, y - 0.3, z);
    }),
    P = [],
    N = [],
    T = [],
    I = [];
  let off = 0;
  for (const g of parts) {
    P.push(...g.attributes.position.array);
    N.push(...g.attributes.normal.array);
    T.push(...g.attributes.uv.array);
    for (const i of g.index.array) I.push(i + off);
    off += g.attributes.position.count;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2));
  g.setIndex(I);
  const m = new THREE.Mesh(g, mat);
  m.renderOrder = 3;
  b.object(m);
}

/** 입장 연출: 하늘나무 앞에서 출발해 마을을 지나 주인공 등 뒤로. 아무 키나 누르면 건너뛴다 */
export function intro(game, shots, dur = 6) {
  const cam = game.camera,
    posC = new THREE.CatmullRomCurve3(shots.map((s) => new THREE.Vector3(...s.pos))),
    lookC = new THREE.CatmullRomCurve3(shots.map((s) => new THREE.Vector3(...s.look)));
  const pos = new THREE.Vector3(),
    look = new THREE.Vector3(),
    endPos = new THREE.Vector3(),
    endLook = new THREE.Vector3();
  let t = 0;
  cam.cinematic({ pos, look, time: dur + 1 });
  const cine = cam.cine; // pos/look을 매 프레임 직접 움직인다
  game.level.animated.push((dt) => {
    if (cam.cine !== cine) return;
    t += dt;
    const inp = game.lastInput;
    if (t > 0.6 && inp && (inp.jumpPressed || inp.attack || inp.x || inp.y)) {
      cam.cine = null;
      finish();
      return;
    }
    finish();
    const k = Math.min(1, t / dur),
      e = k * k * (3 - 2 * k);
    posC.getPoint(e, pos);
    lookC.getPoint(e, look);
    const cp = Math.cos(cam.pitch);
    endLook.copy(game.player.pos);
    endLook.y += 1.15;
    endPos
      .set(Math.sin(cam.yaw) * cp, Math.sin(cam.pitch), Math.cos(cam.yaw) * cp)
      .multiplyScalar(cam.dist)
      .add(endLook);
    const m = LP.smooth(0.72, 1, k);
    pos.lerp(endPos, m);
    look.lerp(endLook, m);
    cine.from.copy(pos);
    cine.fromLook.copy(look);
    if (k >= 1) cam.cine = null;
  });
  const finish = () => {
    cam.yaw = game.level.def.spawn.yaw ?? 0;
    cam.pitch = 0.24;
  };
}

/** 골짜기를 떠다니는 반딧불. 가운데 c 둘레 r 안에서 깜빡인다 */
export function fireflies(b, c, n) {
  const geo = LP.ico(0.13, 0, 0xffffff);
  const im = swarm(
    b,
    geo,
    n,
    (i, t, o, g) => {
      const a = i * 2.39996 + Math.sin(t * 0.13 + i) * 0.5;
      const r = c.r * Math.sqrt((i + 0.5) / n);
      const x = c.x + Math.cos(a) * r + Math.sin(t * 0.5 + i) * 1.4;
      const z = c.z + Math.sin(a) * r + Math.cos(t * 0.43 + i * 2) * 1.4;
      o.p.set(x, c.y + 1 + (i % 7) * 0.7 + Math.sin(t * 0.8 + i) * 0.7, z);
      o.s = Math.max(0.05, 0.6 + Math.sin(t * 2 + i * 1.7) * 0.7);
    },
    { mat: getMat('glow'), colors: [0xfff3a0, 0x9fe6ff, 0xffc4ee] },
  );
  return im;
}

/** 큰 풍경 앞에서는 카메라를 살짝 눕힌다. zones:[x0, z0(남), x1, z1(북), pitch]. 직접 돌리는 중이면 건드리지 않는다 */
export function vistas(b, zones) {
  b.animate((dt, t, g) => {
    const c = g.camera;
    const p = g.player.pos;
    const v = g.player.vel;
    if (c.manual > 0 || c.cine || g.state !== 'play') return;
    for (const [x0, z0, x1, z1, pitch] of zones) {
      if (p.x < x0 || p.x > x1 || p.z > z0 || p.z < z1) continue;
      if (Math.hypot(v.x, v.z) > 2) c.pitch -= (0.42 - c.pitch) * Math.min(1, dt * 0.5);
      c.pitch += (pitch - c.pitch) * Math.min(1, dt * 1.6);
      return;
    }
  });
}
