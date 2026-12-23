// 유령 숲의 바닥 놀이: 빛나는 버섯길, 밟으면 흩날리는 낙엽 더미, 낮은 안개, 유령 무도회장
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { FOG_PARS, U, getMat } from '../../gfx/materials.js';
import { lightFloor } from '../meadow/play/lightfloor.js';
import { FOREST, HAUNT, MANSION, roadGap } from './layout.js';

const TAU = Math.PI * 2;
const HALL = { x: FOREST.x, z: FOREST.z, r: 8.6 };
const pathGap = (x, z) => LP.distToPath(x, z, HAUNT).d;

/** 발목 높이의 안개. 한 덩어리로 그린다 */
function mist(b) {
  const R = LP.rng(5);
  const spots = [
    [-100, -74, 13],
    [-88, -90, 11],
    [-122, -78, 12],
    [-100, -108, 12],
    [-136, -92, 11],
    [-114, -86, 10],
    [-82, -104, 10],
    [-104, -122, 11],
  ];
  const geos = spots.map(([x, z, r]) => {
    const g = new THREE.PlaneGeometry(r * 2, r * 1.5, 6, 6).rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    const turn = R() * TAU;
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i) * Math.cos(turn) - p.getZ(i) * Math.sin(turn);
      const pz = p.getX(i) * Math.sin(turn) + p.getZ(i) * Math.cos(turn);
      p.setXYZ(i, x + px, b.heightAt(x + px, z + pz) + 0.75, z + pz);
    }
    return g.toNonIndexed();
  });
  const g = LP.merge(geos);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { ...U },
    vertexShader:
      'varying vec3 vWPos; varying vec2 vUv; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vWPos = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */ `varying vec3 vWPos; varying vec2 vUv; uniform float uTime; ${FOG_PARS}
      void main(){
        float d = length(vUv - .5) * 2.;
        float n = .5 + .25 * sin(vWPos.x * .32 + uTime * .35 + sin(vWPos.z * .4)) + .25 * sin(vWPos.z * .37 - uTime * .27);
        float a = smoothstep(1., .25, d) * (.16 + .4 * n);
        float near = smoothstep(1.5, 7., distance(cameraPosition, vWPos));
        gl_FragColor = vec4(applyWorldFog(vec3(.86, .8, 1.), vWPos), a * near);
      }`,
  });
  const m = new THREE.Mesh(g, mat);
  m.renderOrder = 2;
  b.object(m, null, { cull: 90 });
}

/** 길가의 빛나는 버섯. 지나가면 하나씩 통통 튀며 환해진다 */
function glowTrail(b) {
  const pts = [];
  const R = LP.rng(14);
  const colors = [0x8fffe0, 0xff9fe8, 0xffe27a, 0xa8c4ff];
  let acc = 0;
  for (let i = 1; i < HAUNT.length; i++) {
    const [ax, az] = HAUNT[i - 1];
    const [bx, bz] = HAUNT[i];
    const l = Math.hypot(bx - ax, bz - az);
    if ((acc += l) < 1.25) continue;
    acc = 0;
    for (const s of [-1, 1]) {
      const off = 2.7 + R() * 0.7;
      const x = bx - ((bz - az) / l) * off * s;
      const z = bz + ((bx - ax) / l) * off * s;
      if (Math.hypot(x - HALL.x, z - HALL.z) < HALL.r + 1 || z > -63) continue;
      pts.push({ x, z, y: b.heightAt(x, z) - 0.04, s: R.range(0.55, 1.15), c: new THREE.Color(colors[pts.length % 4]), k: 0, v: 0, n: pts.length, lit: 0 });
    }
  }
  const shape = LP.merge([LP.cyl(0.13, 0.2, 0.8, 6, 0xd8ccf4), LP.ico(0.52, 1, 0xffffff).scale(1, 0.62, 1).translate(0, 0.86, 0)]);
  const mid = pts[Math.floor(pts.length / 2)];
  const g = new THREE.InstancedMesh(shape, getMat('softglow'), pts.length);
  g.position.set(mid.x, mid.y, mid.z);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const at = new THREE.Vector3();
  const sc = new THREE.Vector3();
  const col = new THREE.Color();
  b.object(
    g,
    (dt, t, game) => {
      const p = game.player.pos;
      pts.forEach((m, i) => {
        const near = Math.hypot(p.x - m.x, p.z - m.z) < 3.1;
        if (near && !m.lit) {
          m.v = 6;
          game.audio.sfx('note', { n: [0, 3, 5, 7, 10, 12, 14][m.n % 7], v: 0.4 });
        }
        m.lit = near ? 1 : Math.max(0, m.lit - dt * 0.35);
        m.v += (-m.k * 130 - m.v * 7) * dt;
        m.k += m.v * dt;
        const y = 1 + m.k * 0.6;
        m4.compose(at.set(m.x - g.position.x, m.y - g.position.y, m.z - g.position.z), q, sc.set(m.s * (2 - y), m.s * y, m.s * (2 - y)));
        g.setMatrixAt(i, m4);
        g.setColorAt(i, col.copy(m.c).multiplyScalar(0.62 + 0.12 * Math.sin(t * 1.7 + i) + 0.55 * m.lit));
      });
      g.instanceMatrix.needsUpdate = g.instanceColor.needsUpdate = true;
    },
    { cull: 85 },
  );
}

/** 낙엽 더미: 뛰어들면 팡 흩날리고 조금 뒤에 다시 쌓인다 */
function leafPiles(b, list) {
  const R = LP.rng(3);
  const tones = [0xe8874a, 0xf2b04c, 0xc4577f, 0x8f5fc4, 0xd9684a];
  const leaves = [LP.place(LP.ico(1, 1, 0xb8623f), { sy: 0.42 })];
  for (let i = 0; i < 26; i++) {
    const a = R() * TAU;
    const r = Math.sqrt(R()) * 1.35;
    leaves.push(
      LP.place(LP.paint(new THREE.CircleGeometry(0.34, 4).scale(1, 0.62, 1), tones[i % 5]), {
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
        y: 0.47 * Math.sqrt(Math.max(0, 1 - (r / 1.45) ** 2)) + 0.06,
        rx: -Math.PI / 2 + R.range(-0.5, 0.5),
        ry: R() * 6,
        rz: R() * 6,
      }),
    );
  }
  const im = new THREE.InstancedMesh(LP.merge(leaves), getMat('foliage'), list.length);
  im.receiveShadow = true;
  im.position.set(FOREST.x, FOREST.y, FOREST.z);
  const at = list.map(([x, z, s], i) => ({ x, z, s, y: b.heightAt(x, z) - 0.05, k: 1, wait: 0, n: 0, ry: i * 1.3 }));
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const v = new THREE.Vector3();
  const sc = new THREE.Vector3();
  let found = 0;
  b.object(
    im,
    (dt, t, game) => {
      const p = game.player;
      at.forEach((l, i) => {
        if ((l.wait -= dt) <= 0) l.k += (1 - l.k) * Math.min(1, dt * 1.6);
        const d = Math.hypot(p.pos.x - l.x, p.pos.z - l.z);
        if (l.k > 0.9 && d < 1.1 * l.s && Math.abs(p.pos.y - l.y) < 2 && p.state === 'play') {
          l.k = 0.08;
          l.wait = 7;
          game.audio.sfx('rustle');
          game.audio.sfx('pop');
          game.particles.burst({ pos: v.set(l.x, l.y + 0.6, l.z), colors: tones, count: 46, speed: 8, up: 0.8, size: 0.26, gravity: -7, life: 1.5, radius: 0.8 });
          if (!l.n++) {
            b.toy.kit.boot();
            b.toy.kit.coins(v, 1);
            if (++found === at.length) {
              game.toast('낙엽 더미를 모두 팡팡! 멋지다!');
              b.toy.kit.coins(v, 6);
            }
          }
          game.hint('leafpile', '바스락! 낙엽 더미에 뛰어들어 봐.');
        }
        im.setMatrixAt(i, m4.compose(v.set(l.x - FOREST.x, l.y - FOREST.y, l.z - FOREST.z), q.setFromAxisAngle(up, l.ry), sc.set(l.s, l.s * l.k, l.s)));
      });
      im.instanceMatrix.needsUpdate = true;
    },
    { cull: 85 },
  );
}

/** 유령 무도회: 마당에 들어서면 유령들이 솟아올라 둘씩 짝지어 왈츠를 춘다 */
function ballroom(b, ghost) {
  lightFloor(b, {
    ...HALL,
    y: b.heightAt(HALL.x, HALL.z) + 0.02,
    size: 0.95,
    need: 26,
    dark: 0x5a48a8,
    dim: 0x8a74dc,
    colors: [0x8fffe0, 0xd49bff, 0xff9fe0, 0xffe27a, 0x8fb8ff],
    hint: '유령들의 춤마당이야! 바닥을 많이 켜서 같이 춤추자.',
    done: '유령들이 박수를 쳐! 최고의 무도회야!',
  });
  const n = 8;
  const im = new THREE.InstancedMesh(ghost, getMat('std'), n);
  const y = b.heightAt(HALL.x, HALL.z);
  im.position.set(HALL.x, y, HALL.z);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const v = new THREE.Vector3();
  const s = new THREE.Vector3();
  const tune = [0, 4, 4, 2, 5, 5, 4, 7, 7, 9, 7, 4, 5, 2, 2, 0];
  let k = 0;
  let beat = 0;
  let note = 0;
  let met = false;
  b.object(
    im,
    (dt, t, game) => {
      const p = game.player.pos;
      const d = Math.hypot(p.x - HALL.x, p.z - HALL.z);
      const on = d < HALL.r + 3 && Math.abs(p.y - y) < 6;
      k += ((on ? 1 : 0) - k) * Math.min(1, dt * (on ? 2.4 : 0.8));
      if (on && !met) {
        met = true;
        game.toast('유령 무도회에 온 걸 환영해!');
        game.audio.sfx('zone');
        b.toy.kit.boot();
        b.toy.kit.coins(p, 4);
      }
      if (on && (beat -= dt) <= 0) {
        beat = note % 3 ? 0.36 : 0.36;
        game.audio.sfx('note', { n: tune[note % tune.length], v: 0.3 });
        note++;
      }
      for (let i = 0; i < n; i++) {
        const pair = Math.floor(i / 2);
        const side = i % 2 ? 1 : -1;
        const a = t * 0.42 + (pair / (n / 2)) * TAU;
        const w = t * 2.1 + pair;
        const R = HALL.r + 0.6;
        v.set(Math.sin(a) * R + Math.sin(w) * 0.95 * side, -2.6 + k * 2.9 + Math.abs(Math.sin(t * 2.9 + pair)) * 0.45 * k, Math.cos(a) * R + Math.cos(w) * 0.95 * side);
        q.setFromEuler(e.set(0, w + (side > 0 ? Math.PI : 0), Math.sin(t * 2.9 + i) * 0.16));
        im.setMatrixAt(i, m4.compose(v, q, s.setScalar(0.3 + 0.75 * k)));
      }
      im.instanceMatrix.needsUpdate = true;
    },
    { cull: 75 },
  );
}

export function haunt(b, ghost) {
  mist(b);
  glowTrail(b);
  ballroom(b, ghost);
  leafPiles(b, [
    [-92, -79, 1.5],
    [-104, -74.5, 1.3],
    [-89.6, -97, 1.6],
    [-98.4, -100.6, 1.3],
    [-124, -84.6, 1.4],
    [-103, -113, 1.5],
    [-134, -100, 1.3],
    [-113.6, -78, 1.5],
  ]);
  const house = (x, z) => Math.hypot(x - MANSION.x, z - MANSION.z);
  b.grass({
    area: [FOREST.x - 46, FOREST.z - 46, FOREST.x + 46, FOREST.z + 46],
    count: 1500,
    color: 0x6b4fb4,
    tip: 0xd3a2ff,
    h: 0.78,
    seed: 23,
    ok: (x, z) =>
      Math.hypot(x - FOREST.x, z - FOREST.z) < 46 &&
      Math.hypot(x - HALL.x, z - HALL.z) > 13.6 &&
      LP.noise2(x * 0.09, z * 0.09, 6) > -0.22 &&
      house(x, z) > 15 &&
      roadGap(x, z) > 0.8 &&
      pathGap(x, z) > 2.7,
  });
}
