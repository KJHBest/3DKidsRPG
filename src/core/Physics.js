// 구(球) 캐릭터 vs 정적 BVH + 동적(강체) 콜라이더
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';

const _v = new THREE.Vector3(),
  _c = new THREE.Vector3(),
  _d = new THREE.Vector3(),
  _n = new THREE.Vector3();
const _box = new THREE.Box3(),
  _ray = new THREE.Ray(),
  _inv = new THREE.Matrix4();
const _tris = []; // 닿았을지 모르는 삼각형(재사용)
const REACH = 0.3; // 한 번에 밀려나며 새로 닿을 수 있는 거리
const PUSHES = 6; // 한 번에 밀어내는 최대 횟수

/** 이 거리 안의 동적 콜라이더만 매 스텝 갱신하고 검사한다 (먼 것은 가끔만) */
const NEAR = 48;
const RESCAN = 10; // 스텝

const posOnly = (g) => {
  const n = g.index ? g.toNonIndexed() : g;
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n.attributes.position.array), 3));
  return out;
};
const triangles = (geo) => new Float32Array((geo.index ? geo.toNonIndexed() : geo).attributes.position.array);
function buildBVH(parts) {
  let len = 0;
  for (const p of parts) len += p.length;
  if (!len) return null;
  const arr = new Float32Array(len);
  let o = 0;
  for (const p of parts) {
    arr.set(p, o);
    o += p.length;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  return new MeshBVH(g);
}
export class Collider {
  constructor(geometry, object, opts = {}) {
    this.geometry = posOnly(geometry);
    this.bvh = new MeshBVH(this.geometry);
    this.object = object;
    this.enabled = true;
    this.opts = opts;
    this.entity = opts.entity ?? null;
    object.updateWorldMatrix(true, false);
    this.matrix = object.matrixWorld.clone();
    this.prev = this.matrix.clone();
    this.inv = this.matrix.clone().invert();
    this.sphere = new THREE.Sphere();
    this.geometry.computeBoundingSphere();
  }
  sync() {
    this.prev.copy(this.matrix);
    this.object.updateWorldMatrix(true, false);
    if (this.still && this.matrix.equals(this.object.matrixWorld)) return;
    this.matrix.copy(this.object.matrixWorld);
    this.still = true; // 가만히 있으면 역행렬 계산 생략
    this.inv.copy(this.matrix).invert();
    this.sphere.copy(this.geometry.boundingSphere).applyMatrix4(this.matrix);
  }
  /** 이 콜라이더 위에 서 있는 점을 이번 스텝 이동량만큼 옮긴다 */
  carry(p) {
    _inv.copy(this.prev).invert();
    p.applyMatrix4(_inv).applyMatrix4(this.matrix);
  }
}
export class Physics {
  constructor() {
    this.near = []; // 플레이어 근처의 동적 콜라이더
    this.focus = null; // near의 중심
    this.scanT = 0;
    this.parts = [];
    this.wallParts = [];
    this.bvh = null;
    this.walls = null;
    this.dynamics = [];
    this.liquids = [];
    this.contacts = [];
  }
  /** 월드 좌표계 지오메트리를 정적 충돌체로 등록 (build() 전에) */
  addStatic(geo) {
    this.parts.push(triangles(geo));
  }
  /** 투명 벽: 플레이어만 막고 카메라·속성탄·그림자 광선은 통과한다 */
  addWall(geo) {
    this.wallParts.push(triangles(geo));
  }
  build() {
    this.bvh = buildBVH(this.parts);
    this.walls = buildBVH(this.wallParts);
    this.parts = [];
    this.wallParts = [];
  }
  /** object는 균등 스케일 1의 강체여야 한다. geometry는 object 로컬 좌표 */
  addDynamic(geometry, object, opts) {
    const c = new Collider(geometry, object, opts);
    c.sync();
    c.prev.copy(c.matrix);
    this.dynamics.push(c);
    if (this.focus) this.scanT = 0; // 플레이 중에 생긴 콜라이더도 다음 스텝부터 바로 검사한다
    return c;
  }
  removeDynamic(c) {
    const i = this.dynamics.indexOf(c);
    if (i >= 0) this.dynamics.splice(i, 1);
    const k = this.near.indexOf(c);
    if (k >= 0) this.near.splice(k, 1);
  }
  /**
   * 움직이는 콜라이더를 물체 위치에 맞춘다. p(플레이어 위치)를 주면 근처 것만 매 스텝 맞추고,
   * 먼 것은 여러 스텝에 나누어 맞춘다(넓은 월드에 수백 개가 있어도 부담이 없게).
   */
  syncDynamics(p) {
    if (!p) {
      this.focus = null;
      for (const c of this.dynamics) c.sync();
      return;
    }
    const moved = !this.focus || this.focus.distanceToSquared(p) > 64;
    if (moved || --this.scanT <= 0) {
      this.scanT = RESCAN;
      this.focus = (this.focus ?? new THREE.Vector3()).copy(p);
      this.near.length = 0;
      for (const c of this.dynamics) {
        if (!c.near) c.sync();
        const r = NEAR + c.sphere.radius;
        const was = c.near;
        c.near = c.sphere.center.distanceToSquared(p) < r * r;
        if (!c.near) continue;
        this.near.push(c);
        if (!was) c.sync(); // 방금 가까워진 것은 이전 위치도 지금 위치로 맞춘다
      }
    }
    for (const c of this.near) c.sync();
  }
  /** pos 둘레 r 안을 검사할 때 훑어야 하는 동적 콜라이더 목록 */
  _around(pos, r) {
    const f = this.focus;
    return f && f.distanceToSquared(pos) < (NEAR - 10 - r) ** 2 && r < NEAR - 10 ? this.near : this.dynamics;
  }

  /**
   * 닿은 삼각형 가운데 가장 깊이 파고든 것부터 밀어낸다. 순서 없이 밀면 비탈의 옆 조각 모서리가 벽처럼 걸려서
   * 올라갈 수 있는 비탈에서도 방향에 따라 발이 막힌다
   */
  _collide(bvh, center, r, onHit) {
    let n = 0;
    bvh.shapecast({
      intersectsBounds: (b) => {
        _box.copy(b).expandByScalar(r);
        return _box.containsPoint(center);
      },
      intersectsTriangle: (tri) => {
        tri.closestPointToPoint(center, _c);
        if (_c.distanceToSquared(center) >= (r + REACH) ** 2) return false;
        const t = (_tris[n++] ??= new THREE.Triangle());
        t.a.copy(tri.a);
        t.b.copy(tri.b);
        t.c.copy(tri.c);
        return false;
      },
    });
    for (let k = 0; k < PUSHES; k++) {
      let hit = null;
      let best = r - 1e-5;
      for (let i = 0; i < n; i++) {
        const dist = _tris[i].closestPointToPoint(center, _c).distanceTo(center);
        if (dist >= best) continue;
        best = dist;
        hit = _tris[i];
        _d.copy(_c);
      }
      if (!hit) return;
      if (best > 1e-6) _n.subVectors(center, _d).divideScalar(best);
      else hit.getNormal(_n);
      center.addScaledVector(_n, r - best);
      onHit(_n);
    }
  }
  /** 구를 충돌체 밖으로 밀어낸다. 반환: 접촉 목록 [{normal, collider|null}] (매 호출 재사용됨) */
  collideSphere(pos, r) {
    const out = this.contacts;
    out.length = 0;
    if (this.bvh) this._collide(this.bvh, pos, r, (n) => out.push({ normal: n.clone(), collider: null }));
    if (this.walls) this._collide(this.walls, pos, r, (n) => out.push({ normal: n.clone(), collider: null }));
    for (const c of this._around(pos, r)) {
      if (!c.enabled || c.sphere.center.distanceToSquared(pos) > (c.sphere.radius + r) ** 2) continue;
      _v.copy(pos).applyMatrix4(c.inv);
      const before = out.length;
      this._collide(c.bvh, _v, r, (n) => out.push({ normal: n.clone().transformDirection(c.matrix), collider: c }));
      if (out.length > before) pos.copy(_v.applyMatrix4(c.matrix));
    }
    return out;
  }
  /** 카메라용: 구를 정적 지형 밖으로 밀어낸다(투명벽은 무시) */
  pushStatic(pos, r) {
    if (this.bvh) this._collide(this.bvh, pos, r, () => {});
    return pos;
  }
  /** a와 b 사이를 아직 닫혀 있는 관문·문이 가로막는가 (isGate 또는 signal을 가진 엔티티) */
  gateBetween(a, b) {
    const dir = b.clone().sub(a);
    const far = dir.length();
    if (far < 1e-3) return false;
    dir.divideScalar(far);
    for (const c of this.dynamics) {
      if (!c.enabled || !(c.entity?.isGate || c.entity?.signal)) continue;
      if (a.distanceTo(c.sphere.center) - c.sphere.radius > far) continue;
      _ray.origin.copy(a).applyMatrix4(c.inv);
      _ray.direction.copy(dir).transformDirection(c.inv);
      const h = c.bvh.raycastFirst(_ray, THREE.DoubleSide, 0, far);
      if (h) return true;
    }
    return false;
  }
  /** a와 b 사이를 투명 벽이 가로막는가 */
  wallBetween(a, b) {
    if (!this.walls) return false;
    _ray.origin.copy(a);
    _ray.direction.subVectors(b, a);
    const far = _ray.direction.length();
    if (far < 1e-3) return false;
    _ray.direction.divideScalar(far);
    return !!this.walls.raycastFirst(_ray, THREE.DoubleSide, 0, far);
  }
  /** 반환: {point, normal, distance, collider} | null */
  raycast(origin, dir, far = 100, opts = {}) {
    let best = null;
    const test = (bvh, o, d, col) => {
      _ray.origin.copy(o);
      _ray.direction.copy(d);
      const h = bvh.raycastFirst(_ray, THREE.DoubleSide, 0, best ? best.distance : far);
      if (h && h.distance <= (best ? best.distance : far))
        best = { point: h.point.clone(), normal: h.face.normal.clone(), distance: h.distance, collider: col };
    };
    if (this.bvh) test(this.bvh, origin, dir, null);
    if (!opts.staticOnly)
      for (const c of this._around(origin, Math.min(far, 200))) {
        if (!c.enabled || c.opts.ghost) continue;
        _ray.origin.copy(origin);
        _ray.direction.copy(dir);
        if (
          origin.distanceTo(c.sphere.center) - c.sphere.radius > (best ? best.distance : far) ||
          !_ray.intersectsSphere(c.sphere)
        )
          continue;
        const prev = best;
        const o = origin.clone().applyMatrix4(c.inv),
          d = dir.clone().transformDirection(c.inv);
        test(c.bvh, o, d, c);
        if (best !== prev) {
          best.point.applyMatrix4(c.matrix);
          best.normal.transformDirection(c.matrix);
        }
      }
    if (best && best.normal.dot(dir) > 0) best.normal.negate();
    return best;
  }
  /** (x,z)에서 y 아래로 가장 가까운 바닥 */
  ground(x, y, z, far = 60) {
    return this.raycast(new THREE.Vector3(x, y, z), new THREE.Vector3(0, -1, 0), far);
  }
  dispose() {
    this.bvh = this.walls = null;
    this.dynamics.length = 0;
    this.near.length = 0;
    this.liquids.length = 0;
  }
}
