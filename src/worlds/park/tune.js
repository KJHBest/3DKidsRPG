// 넓은 공원을 가볍게: 땅과 긴 레일은 큰 칸으로 잘라 안 보이는 칸을 건너뛴다. 그림자는 플레이어 둘레 물건만 그린다. 땅과 긴 레일은 그림자를 만들지 않는다
import * as THREE from 'three';

const HEAVY = 11000;
const REACH = 33;
const CELL = 94;
const _v = new THREE.Vector3();

export function shadowsNearby(b) {
  let list = null;
  let wait = 0;
  b.animate((dt, t, game) => {
    list ??= collect(b.level.scene);
    if ((wait -= dt) > 0) return;
    wait = 0.35;
    const p = game.player.pos;
    for (const s of list) {
      const r = REACH + Math.min(s.r, 40);
      s.m.castShadow = _v.copy(s.c).applyMatrix4(s.m.matrixWorld).distanceTo(p) < r;
    }
  });
}

/** 큰 메시 하나를 CELL 칸마다 나눈다. 정점은 이미 월드 좌표여야 한다 */
function split(scene, m) {
  const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry;
  const p = g.attributes.position;
  const cells = new Map();
  for (let i = 0; i < p.count; i += 3) {
    const k = `${Math.floor(p.getX(i) / CELL)}|${Math.floor(p.getZ(i) / CELL)}`;
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(i);
  }
  for (const list of cells.values()) {
    const part = new THREE.BufferGeometry();
    for (const [name, a] of Object.entries(g.attributes)) {
      const n = a.itemSize;
      const arr = new a.array.constructor(list.length * 3 * n);
      list.forEach((i, j) => arr.set(a.array.subarray(i * n, (i + 3) * n), j * 3 * n));
      part.setAttribute(name, new THREE.BufferAttribute(arr, n, a.normalized));
    }
    part.computeBoundingSphere();
    const q = new THREE.Mesh(part, m.material);
    q.receiveShadow = m.receiveShadow;
    scene.add(q);
  }
  m.visible = false;
}

function collect(scene) {
  const out = [];
  const heavy = [];
  scene.traverse((m) => {
    if (!m.isMesh || m.isBatchedMesh || !m.castShadow) return; // 소품 묶음은 스스로 골라 그린다
    const g = m.geometry;
    const tris = (g.index?.count ?? g.attributes.position.count) / 3;
    if (tris > HEAVY) {
      m.castShadow = false;
      if (!m.isInstancedMesh && m.parent && m.matrixWorld.equals(new THREE.Matrix4())) heavy.push(m);
      return;
    }
    if (m.isInstancedMesh && !m.frustumCulled) {
      // 기구에 달린 움직이는 무리: 기구 자리에서 넉넉히 잰다. 장면에 바로 놓인 무리(손님)는 늘 그린다
      if (m.parent !== scene) out.push({ m, c: new THREE.Vector3(), r: 26 });
      return;
    }
    let s;
    if (m.isInstancedMesh) {
      m.computeBoundingSphere();
      s = m.boundingSphere;
    } else {
      if (!g.boundingSphere) g.computeBoundingSphere();
      s = g.boundingSphere;
    }
    out.push({ m, c: s.center.clone(), r: s.radius });
  });
  for (const m of heavy) split(scene, m);
  return out;
}
