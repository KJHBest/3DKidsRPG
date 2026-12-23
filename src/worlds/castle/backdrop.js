// 먼 풍경: 보름달, 떠 있는 섬, 먼 산, 구름바다, 숲, 박쥐 떼
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { glowSprite } from '../../gfx/materials.js';
import * as P from './parts.js';
import { cliffDress } from './glowpath.js';
import { BALL, DRILL, HILL, HUB, LAKE, MAZE, OVAL, RAMP, STAGE, TOWER, coachDist, ovalDist, paved, roadDist, slideDist } from './layout.js';

const TAU = Math.PI * 2;

/** 카메라를 따라다녀 늘 같은 크기로 보이는 보름달 */
function moon(b) {
  const g = new THREE.Group();
  g.userData.keep = true;
  const face = new THREE.Mesh(
    P.fullMoon(),
    new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.12, 1.1, 1.06) }),
  );
  face.scale.setScalar(50);
  face.rotation.set(0.05, -0.22, 0.12);
  g.add(glowSprite(0xb79cff, 390, 0.22), glowSprite(0xffe2b0, 215, 0.32), face);
  g.traverse((o) => (o.frustumCulled = false));
  b.object(g, (dt, t, game, o) => {
    const c = game.camera.cam.position;
    o.position.set(c.x * 0.86 + 96, 84 + c.y * 0.8, c.z * 0.86 - 330);
  });
}

function isle(s, seed) {
  const rock = LP.roughen(new THREE.ConeGeometry(6 * s, 13 * s, 9, 3), 0.9 * s, seed).rotateX(Math.PI);
  const pine = (h, k) => LP.pine({ h, seed: k, leaf: 0x2f6f74, leafTop: 0x5fa890 });
  return LP.merge([
    LP.paint(rock.translate(0, -6.5 * s, 0), 0x57508f, { top: 0x8a80c4 }),
    LP.cyl(6.3 * s, 5.9 * s, 1.1 * s, 9, 0x4a9786),
    pine(5 * s, seed).translate(-3 * s, s, s),
    pine(4 * s, seed + 1).translate(3.4 * s, s, -s),
  ]);
}
/** 작은 성을 얹은 떠 있는 섬들 */
function isles(b) {
  const list = [
    [-96, 34, -262, 2.6],
    [70, 26, -248, 1.9],
    [150, 48, -238, 2.4],
    [-190, 44, -190, 2.2],
    [206, 40, -90, 2],
    [-214, 52, 40, 2.3],
  ];
  list.forEach(([x, y, z, s], i) => {
    const g = new THREE.Group();
    const roof = { h: 5 * s, rows: 5, ...(i % 2 ? { color: P.C.roofRose, light: P.C.roofRoseLt } : {}) };
    const t = P.tower({ r: 1.7 * s, h: 6 * s, bh: 1.6 * s, n: 9, windows: [[0, 2.4 * s, 0.9 * s]], roof });
    const col = t.std;
    g.add(b.mesh(LP.merge([isle(s, i + 1), col]), 'std', false), b.mesh(t.glow, 'softglow', false));
    g.position.set(x, y, z);
    b.object(g, (dt, T, game, o) => (o.position.y = y + Math.sin(T * 0.4 + i * 1.7) * 1.4));
  });
}
function mountains(b) {
  const parts = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU;
    if (Math.sin(a) < -0.72 && Math.cos(a) > -0.2) continue; // 달이 뜨는 자리는 비운다
    const r = 265 + (i % 3) * 26;
    const h = 62 + ((i * 7) % 5) * 13;
    const cone = LP.roughen(new THREE.ConeGeometry(46 + (i % 4) * 9, h, 7, 3), 4, i);
    parts.push(
      LP.paint(cone, 0x4a4a9a, { top: 0x8d90d8, jitter: 0.05 }).translate(Math.cos(a) * r, h / 2 - 14, Math.sin(a) * r),
    );
  }
  b.add(LP.merge(parts), { collide: false, cast: false, far: true });
}
/** 북쪽 벼랑 아래의 구름바다 */
function cloudSea(b) {
  const R = LP.rng(44);
  const n = 46;
  const geo = LP.cloud({ s: 1, seed: 3, n: 3, color: 0x9d9ae8, bottom: 0x5a55b4 });
  const sea = new THREE.InstancedMesh(geo, b.mesh(LP.ico(1, 0, 0), 'softglow').material, n);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) {
    const s = R.range(6, 13);
    const p = new THREE.Vector3(R.range(-210, 210), R.range(-14, -3), R.range(-300, -214));
    sea.setMatrixAt(i, m.compose(p, q.setFromAxisAngle(up, R() * TAU), new THREE.Vector3(s, s * 0.7, s)));
  }
  sea.frustumCulled = false;
  b.object(sea, (dt, t, game, o) => {
    o.visible = game.camera.cam.position.z < -60 || game.camera.cam.position.y > 34;
    o.position.set(Math.sin(t * 0.05) * 9, Math.sin(t * 0.3) * 0.5, 0);
  });
}

const out = (x, z, c, r) => Math.hypot(x - c.x, z - c.z) > r;
/** 나무를 심어도 되는 자리: 길·광장·놀이터에서 떨어진 곳 */
export function wild(x, z, y) {
  if (y < 1.4 || roadDist(x, z) < 9 || ovalDist(x, z) < 9 || slideDist(x, z) < 8.5 || coachDist(x, z) < 7) return false;
  if (Math.abs(x) < 11 && z > 10) return false;
  if (Math.abs(x - MAZE.x) < 44 && Math.abs(z - MAZE.z) < 44) return false;
  if (Math.abs(x - DRILL.x) < 38 && Math.abs(z - DRILL.z) < 38) return false;
  if (Math.abs(x) < 64 && z < -5 && z > -112) return false;
  if (Math.abs(x - OVAL.x) < 30 && Math.abs(z - OVAL.z) < 13) return false;
  return (
    out(x, z, HUB, 46) &&
    out(x, z, { x: 66, z: 64 }, 26) &&
    out(x, z, BALL, 37) &&
    out(x, z, { x: TOWER.x + 20, z: TOWER.z + 14 }, 40) &&
    out(x, z, { x: -130, z: -46 }, 19) &&
    out(x, z, { x: -129, z: -84 }, 16) &&
    out(x, z, HILL, 34) &&
    out(x, z, { x: 77, z: -84 }, 17) &&
    out(x, z, RAMP, 36) &&
    out(x, z, STAGE, 42) &&
    out(x, z, { x: LAKE.x, z: 60 }, 18) &&
    out(x, z, { x: 74, z: 112 }, 16)
  );
}
/** 숲은 고르게 뿌리지 않고 덩어리로 */
function forest(b) {
  const clump = (x, z) => LP.fbm2(x * 0.034, z * 0.034, 21) > 0.04 || Math.abs(x) > 150 || z > 158;
  const pts = b.randomPoints([-182, -196, 182, 180], 460, {
    seed: 12,
    minDist: 5,
    scale: [0.85, 1.75],
    ok: (x, z, y) => wild(x, z, y) && clump(x, z),
  });
  const kinds = [[], [], [], []];
  for (const p of pts) {
    const pink = p.x > 40 && p.z < 0 ? 0.75 : p.x < -40 && p.z > 60 ? 0.55 : 0.28;
    kinds[p.r < pink ? (p.r < pink / 2 ? 2 : 3) : p.r > 0.8 ? 1 : 0].push(p);
  }
  const far = 175;
  b.scatter(LP.pine({ h: 8, r: 2.4, seed: 2, leaf: 0x2a6672, leafTop: 0x5aa894 }), kinds[0], { far });
  b.scatter(LP.pine({ h: 6, r: 2, seed: 5, layers: 3, leaf: 0x3a5f8e, leafTop: 0x86a4d8 }), kinds[1], { far });
  b.scatter(P.farTree(), kinds[2], { far });
  const t = P.moonTree(7, 4);
  b.scatter(LP.merge([t.std, t.leaf]), kinds[3], { far });
  for (const p of pts) {
    if (Math.abs(p.x) < 158 && p.z < 164)
      b.level.physics.addStatic(new THREE.CylinderGeometry(0.35, 0.45, 3, 5).translate(p.x, p.y + 1.4, p.z));
  }
}
/** 바위는 비탈에 매달지 않는다: 벼랑 발치와 등성이의 완만한 자리에 반쯤 묻어 놓는다 */
function rocks(b) {
  const flat = (x, z, y) => {
    const e = 1.6;
    const gx = (b.heightAt(x + e, z) ?? y) - (b.heightAt(x - e, z) ?? y);
    const gz = (b.heightAt(x, z + e) ?? y) - (b.heightAt(x, z - e) ?? y);
    return Math.hypot(gx, gz) / (2 * e) < 0.6;
  };
  const lay = (area, n, seed, ok) =>
    b
      .randomPoints(area, n, {
        seed,
        minDist: 6,
        scale: [0.7, 1.7],
        ok: (x, z, y) => Math.abs(x) > 64 && ok(y) && flat(x, z, y) && roadDist(x, z) > 7 && slideDist(x, z) > 7,
      })
      .map((p) => ({ ...p, y: p.y - 0.5 * p.s }));
  const pts = [
    ...lay([-165, -13, 165, 8], 30, 5, (y) => y > -2.4 && y < 1.2),
    ...lay([-165, -104, 165, -88], 22, 6, (y) => y > 9 && y < 12.6),
  ];
  b.scatter(LP.rock(1.4, 0x6b67a8, { seed: 3, top: 0x9a96d4 }), pts, { far: 170 });
}
function grass(b) {
  const ok = (x, z, y) => y > 1.4 && roadDist(x, z) > 5 && out(x, z, HUB, 30) && !paved(x, z) && ovalDist(x, z) > 6.5 && slideDist(x, z) > 3 && coachDist(x, z) > 2.4;
  const patch = (x, z) => LP.fbm2(x * 0.06, z * 0.06, 9) > 0;
  const lay = (area, count, color, tip, seed) =>
    b.grass({ area, count, color, tip, seed, h: 0.55, ok: (x, z, y) => ok(x, z, y) && patch(x, z) });
  lay([-160, 20, -52, 74], 2200, 0x3f8f7c, 0xa8e8b0, 3);
  lay([-50, 34, 60, 164], 1700, 0x3a8a80, 0x9fe0c0, 4);
  lay([-160, -92, -62, -14], 1700, 0x5a46a4, 0xc6a4f8, 5);
  lay([62, -96, 160, -14], 1100, 0x9a5494, 0xf8b8dc, 6);
  lay([54, -192, 160, -116], 1800, 0x44589e, 0xb0c8ff, 7);
}
/** 탑 둘레를 도는 박쥐 떼 */
function bats(b) {
  const shape = P.bat();
  for (let i = 0; i < 7; i++) {
    const g = new THREE.Group();
    const wing = [-1, 1].map((s) => {
      const m = b.mesh(shape.wing(s), 'std', false);
      m.position.x = s * 0.12;
      g.add(m);
      return m;
    });
    g.add(b.mesh(shape.body.clone(), 'std', false));
    g.scale.setScalar(1.7);
    const c = i < 4 ? { x: 0, y: 40, z: -80 } : { x: TOWER.x, y: 34, z: TOWER.z };
    g.position.set(c.x, c.y, c.z);
    b.object(
      g,
      (dt, t, game, o) => {
        const a = t * (0.3 + i * 0.03) + i * 2;
        const r = 17 + i * 1.8;
        o.position.set(c.x + Math.cos(a) * r, c.y + Math.sin(t * 1.3 + i) * 2, c.z + Math.sin(a) * r);
        o.rotation.y = -a;
        wing[0].rotation.z = Math.sin(t * 14 + i) * 0.7;
        wing[1].rotation.z = -wing[0].rotation.z;
      },
      { cull: 190 },
    );
  }
}

export function buildBackdrop(b, k) {
  moon(b);
  isles(b);
  mountains(b);
  cloudSea(b);
  forest(b);
  rocks(b);
  cliffDress(b, k);
  grass(b);
  bats(b);
}
