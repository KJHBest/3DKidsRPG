// 구(球) 캐릭터 vs 정적 BVH + 동적(강체) 콜라이더
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';

const _v = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _n = new THREE.Vector3();
const _box = new THREE.Box3(), _ray = new THREE.Ray(), _inv = new THREE.Matrix4();

const posOnly = (g) => {
  const n = g.index ? g.toNonIndexed() : g;
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n.attributes.position.array), 3));
  return out;
};
const triangles = (geo) => new Float32Array((geo.index ? geo.toNonIndexed() : geo).attributes.position.array);
function buildBVH(parts) {
  let len = 0; for (const p of parts) len += p.length; if (!len) return null;
  const arr = new Float32Array(len); let o = 0; for (const p of parts) { arr.set(p, o); o += p.length; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(arr, 3)); return new MeshBVH(g);
}
export class Collider {
  constructor(geometry, object, opts = {}) {
    this.geometry = posOnly(geometry); this.bvh = new MeshBVH(this.geometry);
    this.object = object; this.enabled = true; this.opts = opts; this.entity = opts.entity ?? null;
    object.updateWorldMatrix(true, false);
    this.matrix = object.matrixWorld.clone(); this.prev = this.matrix.clone(); this.inv = this.matrix.clone().invert();
    this.sphere = new THREE.Sphere(); this.geometry.computeBoundingSphere();
  }
  sync() {
    this.prev.copy(this.matrix); this.object.updateWorldMatrix(true, false); if (this.still && this.matrix.equals(this.object.matrixWorld)) return; this.matrix.copy(this.object.matrixWorld); this.still = true; // 가만히 있으면 역행렬 계산 생략
    this.inv.copy(this.matrix).invert(); this.sphere.copy(this.geometry.boundingSphere).applyMatrix4(this.matrix);
  }
  /** 이 콜라이더 위에 서 있는 점을 이번 스텝 이동량만큼 옮긴다 */
  carry(p) { _inv.copy(this.prev).invert(); p.applyMatrix4(_inv).applyMatrix4(this.matrix); }
}
export class Physics {
  constructor() { this.parts = []; this.wallParts = []; this.bvh = null; this.walls = null; this.dynamics = []; this.liquids = []; this.contacts = []; }
  /** 월드 좌표계 지오메트리를 정적 충돌체로 등록 (build() 전에) */
  addStatic(geo) { this.parts.push(triangles(geo)); }
  /** 투명 벽: 플레이어만 막고 카메라·속성탄·그림자 광선은 통과한다 */
  addWall(geo) { this.wallParts.push(triangles(geo)); }
  build() { this.bvh = buildBVH(this.parts); this.walls = buildBVH(this.wallParts); this.parts = []; this.wallParts = []; }
  /** object는 균등 스케일 1의 강체여야 한다. geometry는 object 로컬 좌표 */
  addDynamic(geometry, object, opts) { const c = new Collider(geometry, object, opts); c.sync(); c.prev.copy(c.matrix); this.dynamics.push(c); return c; }
  removeDynamic(c) { const i = this.dynamics.indexOf(c); if (i >= 0) this.dynamics.splice(i, 1); }
  syncDynamics() { for (const c of this.dynamics) c.sync(); }

  _collide(bvh, center, r, onHit) {
    bvh.shapecast({
      intersectsBounds: (b) => { _box.copy(b).expandByScalar(r); return _box.containsPoint(center); },
      intersectsTriangle: (tri) => {
        tri.closestPointToPoint(center, _c); _d.subVectors(center, _c); const dist = _d.length();
        if (dist >= r) return false;
        if (dist > 1e-6) _n.copy(_d).divideScalar(dist); else tri.getNormal(_n);
        center.addScaledVector(_n, r - dist); onHit(_n);
        return false;
      },
    });
  }
  /** 구를 충돌체 밖으로 밀어낸다. 반환: 접촉 목록 [{normal, collider|null}] (매 호출 재사용됨) */
  collideSphere(pos, r) {
    const out = this.contacts; out.length = 0;
    if (this.bvh) this._collide(this.bvh, pos, r, (n) => out.push({ normal: n.clone(), collider: null }));
    if (this.walls) this._collide(this.walls, pos, r, (n) => out.push({ normal: n.clone(), collider: null }));
    for (const c of this.dynamics) {
      if (!c.enabled || c.sphere.center.distanceToSquared(pos) > (c.sphere.radius + r) ** 2) continue;
      _v.copy(pos).applyMatrix4(c.inv);
      const before = out.length;
      this._collide(c.bvh, _v, r, (n) => out.push({ normal: n.clone().transformDirection(c.matrix), collider: c }));
      if (out.length > before) pos.copy(_v.applyMatrix4(c.matrix));
    }
    return out;
  }
  /** 반환: {point, normal, distance, collider} | null */
  raycast(origin, dir, far = 100, opts = {}) {
    let best = null;
    const test = (bvh, o, d, col) => {
      _ray.origin.copy(o); _ray.direction.copy(d);
      const h = bvh.raycastFirst(_ray, THREE.DoubleSide, 0, best ? best.distance : far);
      if (h && h.distance <= (best ? best.distance : far)) best = { point: h.point.clone(), normal: h.face.normal.clone(), distance: h.distance, collider: col };
    };
    if (this.bvh) test(this.bvh, origin, dir, null);
    if (!opts.staticOnly) for (const c of this.dynamics) {
      if (!c.enabled || c.opts.ghost) continue;
      _ray.origin.copy(origin); _ray.direction.copy(dir); if (origin.distanceTo(c.sphere.center) - c.sphere.radius > (best ? best.distance : far) || !_ray.intersectsSphere(c.sphere)) continue;
      const prev = best;
      const o = origin.clone().applyMatrix4(c.inv), d = dir.clone().transformDirection(c.inv);
      test(c.bvh, o, d, c);
      if (best !== prev) { best.point.applyMatrix4(c.matrix); best.normal.transformDirection(c.matrix); }
    }
    if (best && best.normal.dot(dir) > 0) best.normal.negate();
    return best;
  }
  /** (x,z)에서 y 아래로 가장 가까운 바닥 */
  ground(x, y, z, far = 60) { return this.raycast(new THREE.Vector3(x, y, z), new THREE.Vector3(0, -1, 0), far); }
  dispose() { this.bvh = this.walls = null; this.dynamics.length = 0; this.liquids.length = 0; }
}
