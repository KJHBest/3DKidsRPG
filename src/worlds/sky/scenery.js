// 먼 풍경: 구름바다, 구름 탑, 행성들, 별등을 켤 때마다 돌아오는 큰 무지개
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { patch } from '../../gfx/materials.js';
import { SEA } from './map.js';
import { cumulus, blob, starGeo, RAINBOW } from './shapes.js';

const { smooth, lerp } = LP;
const TAU = Math.PI * 2;

/** 재질은 월드를 다시 열어도 새로 만들지 않게 하나씩만 둔다 */
let seaMat = null;
const seaMaterial = () =>
  (seaMat ??= patch(new THREE.MeshBasicMaterial({ vertexColors: true }), {
    rim: 0,
    key: 'skySea',
    // 멀어질수록 푸른 안개 → 지평선의 복숭앗빛으로 녹아든다
    fog: `float sd = length(vWPos.xz - cameraPosition.xz);
      vec3 far1 = mix(gl_FragColor.rgb, uFogColor, smoothstep(120., 480., sd) * .5);
      gl_FragColor.rgb = mix(far1, uFogGlow, smoothstep(380., 720., sd));`,
  }));
const bandMats = [];
const bandMaterial = (i) =>
  (bandMats[i] ??= new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  }));

/** 둥근 구름들의 윗면을 합친 높이: 칸마다 공 하나씩, 가장 높은 공을 고른다 */
function puffs(x, z, cell, seed) {
  const ci = Math.floor(x / cell);
  const cj = Math.floor(z / cell);
  let best = 0;
  for (let j = cj - 1; j <= cj + 1; j++) {
    for (let i = ci - 1; i <= ci + 1; i++) {
      const a = LP.noise2(i * 7.31 + 0.5, j * 5.17 + 0.5, seed) * 0.5 + 0.5;
      const c = LP.noise2(i * 3.77 + 9.5, j * 8.93 + 2.5, seed + 3) * 0.5 + 0.5;
      const r = cell * (0.72 + a * 0.45);
      const d = Math.hypot(x - (i + 0.2 + a * 0.6) * cell, z - (j + 0.2 + c * 0.6) * cell) / r;
      if (d < 1) best = Math.max(best, Math.sqrt(1 - d * d) * (0.55 + c * 0.6));
    }
  }
  return best;
}

/** 구름바다: 가운데는 촘촘하고 바깥은 성긴 격자 한 장. 봉우리는 크림색, 골은 푸른 보라 */
export function cloudSea(b) {
  const n = 90;
  const size = 760;
  const warp = (i) => {
    const s = (i / n) * 2 - 1;
    return Math.sign(s) * size * lerp(Math.abs(s) * 0.36, Math.abs(s) ** 3, 0.64 * Math.abs(s));
  };
  const height = (x, z) => {
    const big = puffs(x, z, 64, 4);
    const small = puffs(x + 13, z - 7, 25, 11);
    return big * 17 + small * 6.5 * (0.35 + big * 0.65);
  };
  const pos = new Float32Array((n + 1) ** 2 * 3);
  const col = new Float32Array(pos.length);
  const idx = [];
  const low = new THREE.Color(0x5f6fd0);
  const mid = new THREE.Color(0xb0b2f0);
  const high = new THREE.Color(0xfbe6e6);
  const c = new THREE.Color();
  for (let j = 0; j <= n; j++) {
    for (let i = 0; i <= n; i++) {
      const k = (j * (n + 1) + i) * 3;
      const x = warp(i);
      const z = warp(j) - 10;
      const h = height(x, z);
      pos.set([x, SEA - 22 + h, z], k);
      if (i < n && j < n) {
        const q = j * (n + 1) + i;
        idx.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const nor = g.attributes.normal;
  for (let i = 0; i < nor.count; i++) {
    const h = (pos[i * 3 + 1] - SEA + 22) / 23;
    const sun = nor.getX(i) * 0.42 + nor.getY(i) * 0.62 + nor.getZ(i) * 0.36;
    const k = smooth(0.18, 0.95, h * 0.55 + sun * 0.55);
    c.copy(low)
      .lerp(mid, smooth(0, 0.5, k))
      .lerp(high, smooth(0.42, 1, k));
    c.toArray(col, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, seaMaterial());
  m.frustumCulled = false;
  b.object(m, (dt, t) => {
    m.rotation.y = t * 0.0016;
    m.position.y = Math.sin(t * 0.25) * 0.8;
  });
}

/** 지평선에 선 높은 구름 탑. 가까운 섬보다 높다 */
export function cloudTowers(b) {
  const list = [
    [-330, -250, 1.5, 3],
    [-190, -400, 1.1, 5],
    [235, -370, 1.45, 8],
    [385, -90, 1.2, 12],
    [330, 190, 1.35, 15],
    [60, 380, 1.2, 18],
    [-290, 270, 1.45, 21],
    [-420, 20, 1.05, 24],
  ];
  const parts = list.map(([x, z, s, seed]) =>
    LP.place(cumulus({ r: 46 * s, h: 74 * s, seed }), { x, y: SEA - 14, z, ry: Math.atan2(-x, -z) + 0.3 }),
  );
  b.add(LP.merge(parts), { mat: 'cloud', far: true });
}

/** 큰 행성과 달. 멀리 떠서 천천히 돈다 */
export function planets(b) {
  const ringed = LP.merge([
    LP.paint(
      new THREE.IcosahedronGeometry(30, 3),
      (x, y) => (Math.sin(y * 0.32 + Math.sin(x * 0.12)) > 0.15 ? 0xff9f9a : 0xffc49a),
      { jitter: 0.02 },
    ),
    LP.paint(new THREE.TorusGeometry(47, 5, 2, 56).scale(1, 1, 0.08).rotateX(1.35), 0xffe9b0, { jitter: 0.05 }),
    LP.paint(new THREE.TorusGeometry(57, 2.4, 2, 56).scale(1, 1, 0.1).rotateX(1.35), 0xbfe6ff, { jitter: 0.05 }),
  ]);
  const moon = LP.merge([
    LP.paint(new THREE.IcosahedronGeometry(20, 3), 0xbfe9f4, { jitter: 0.03 }),
    ...[
      [6, 9, 16, 4],
      [-8, 2, 17.4, 3],
      [2, -9, 17, 3.4],
    ].map(([x, y, z, r]) => blob(r, x, y, z, 0x8fc6e6, { sy: 0.9 })),
  ]);
  const tiny = LP.merge([
    blob(9, 0, 0, 0, 0xd6b8ff, { detail: 2, rough: 0.01 }),
    LP.paint(new THREE.TorusGeometry(14, 1.1, 4, 32).rotateX(1.1), 0xfff0a8),
  ]);
  const put = (geo, x, y, z, rz, speed) => {
    const m = b.mesh(geo, 'cloud');
    m.position.set(x, y, z);
    m.rotation.set(0, Math.atan2(-x, -z), rz, 'YXZ');
    const a = m.rotation.y;
    b.object(m, (dt, t) => (m.rotation.y = a + Math.sin(t * speed) * 0.3));
  };
  put(ringed, -235, 122, -330, 0.35, 0.05);
  put(moon, 262, 118, -250, 0, 0.04);
  put(tiny, 300, 78, 150, 0.4, 0.09);
  put(tiny.clone(), -330, 70, 120, -0.3, 0.07);
}

/** 큰 무지개: 별등 하나마다 두 줄씩 색이 돌아온다. 나머지 줄은 희미한 자국 */
export class GreatRainbow {
  constructor(level) {
    this.pos = new THREE.Vector3(0, 0, -300);
    this.on = [0, 0, 0];
    this.k = [0, 0, 0];
    this.bands = [0, 1, 2].map((i) => {
      const parts = [0, 1].map((q) => {
        const r = 176 - (i * 2 + q) * 8;
        const g = new THREE.TorusGeometry(r, 4.1, 3, 72, Math.PI);
        g.scale(1, 1, 0.12);
        return LP.paint(g, RAINBOW[i * 2 + q], { jitter: 0.015 });
      });
      const m = new THREE.Mesh(LP.merge(parts), bandMaterial(i));
      m.position.set(0, -44, -330);
      m.renderOrder = -5;
      level.scene.add(m);
      m.material.opacity = 0.1;
      return m;
    });
  }
  light(i) {
    this.on[i] = 1;
  }
  update(dt, t) {
    for (let i = 0; i < 3; i++) {
      this.k[i] = Math.min(1, this.k[i] + (this.on[i] ? dt / 2.4 : 0));
      this.bands[i].material.opacity = 0.1 + smooth(0, 1, this.k[i]) * (0.74 + Math.sin(t * 1.3 + i) * 0.05);
    }
  }
}

/** 하늘 여기저기 가까이 떠 있는 작은 별과 별똥별 */
export function skyLife(b) {
  const R = LP.rng(77);
  const pts = [];
  for (let i = 0; i < 46; i++) {
    const a = R() * TAU;
    const d = R.range(120, 260);
    pts.push({ x: Math.cos(a) * d, y: R.range(24, 95), z: Math.sin(a) * d - 10, s: R.range(0.6, 2.4), ry: R() * 6 });
  }
  const m = new THREE.InstancedMesh(
    starGeo(1, 0.42, 0xffeaa0),
    b.mesh(starGeo(1, 0.4, 0xffeaa0), 'softglow').material,
    pts.length,
  );
  const M = new THREE.Object3D();
  m.frustumCulled = false;
  b.object(m, (dt, t) => {
    pts.forEach((p, i) => {
      M.position.set(p.x, p.y + Math.sin(t * 0.6 + i) * 1.2, p.z);
      M.rotation.set(0, p.ry + t * 0.4, 0);
      M.scale.setScalar(p.s * (0.85 + Math.sin(t * 1.7 + i * 2.1) * 0.15));
      M.updateMatrix();
      m.setMatrixAt(i, M.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });
  shootingStars(b);
}
function shootingStars(b) {
  const tail = LP.merge([starGeo(1.3, 0.5, 0xfff2b8), LP.place(LP.cone(0.75, 15, 5, 0xffd9ec), { rz: -Math.PI / 2, x: 0.6 })]);
  for (let i = 0; i < 3; i++) {
    const m = b.mesh(i ? tail.clone() : tail, 'softglow');
    const span = 9 + i * 4;
    b.object(m, (dt, t) => {
      const u = ((t + i * 5.3) % span) / 3.2;
      m.visible = u < 1;
      const lane = Math.floor((t + i * 5.3) / span) * 77 + i * 50;
      m.position.set(150 - u * 260 + ((lane % 120) - 60), 120 - u * 50, -190 + ((lane * 1.7) % 260));
      m.rotation.z = -0.19 + Math.PI * 0;
      m.scale.setScalar(Math.sin(Math.min(1, u) * Math.PI) + 0.01);
    });
  }
}
