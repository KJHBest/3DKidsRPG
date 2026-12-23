// 먼 물건의 단순판. 새 모양을 만들지 않고, 삼각형을 '붙어 있는 덩어리'끼리 묶어 큰 덩어리부터 늘어놓는다.
// 멀면 앞부분(큰 덩어리)만 그리면 되므로 메모리도 드로우콜도 늘지 않는다.
import * as THREE from 'three';

const GRID = 512; // 1/512m 안의 점은 같은 점으로 본다
const WHOLE = Infinity;

/** 화면에서 차지하는 크기의 어림값(m): 상자의 긴 두 변으로 잰다. 가늘고 긴 것은 작게 친다 */
const heft = (a, b, c) => Math.sqrt((a * b * c) / Math.max(1e-6, Math.min(a, b, c))) / 2;
export function geoHeft(geo) {
  if (!geo.boundingBox) geo.computeBoundingBox();
  const { min, max } = geo.boundingBox;
  return heft(max.x - min.x + 1e-3, max.y - min.y + 1e-3, max.z - min.z + 1e-3);
}

/** 삼각형마다 어느 덩어리에 속하는지. 꼭짓점 자리가 같으면 붙은 것이다 */
function islands(pos, tris) {
  const n = tris * 3;
  const up = new Int32Array(tris).map((_, i) => i);
  const root = (i) => {
    while (up[i] !== i) i = up[i] = up[up[i]];
    return i;
  };
  let cap = 1024;
  while (cap < n * 2) cap *= 2;
  const table = new Int32Array(cap).fill(-1);
  const q = new Int32Array(n * 3);
  for (let i = 0; i < n * 3; i++) q[i] = Math.round(pos[i] * GRID);
  for (let v = 0; v < n; v++) {
    const x = q[v * 3];
    const y = q[v * 3 + 1];
    const z = q[v * 3 + 2];
    let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791);
    h = (h ^ (h >>> 15)) & (cap - 1);
    let w = table[h];
    while (w >= 0 && (q[w * 3] !== x || q[w * 3 + 1] !== y || q[w * 3 + 2] !== z)) {
      h = (h + 1) & (cap - 1);
      w = table[h];
    }
    if (w < 0) table[h] = v;
    else {
      const a = root((v / 3) | 0);
      const b = root((w / 3) | 0);
      if (a !== b) up[a] = b;
    }
  }
  for (let i = 0; i < tris; i++) up[i] = root(i);
  return up;
}

/**
 * geo의 삼각형 순서를 큰 덩어리부터로 바꾼다(그 자리에서). 반환: [{top(이 단에서 가장 큰 크기), end(여기까지의 꼭짓점 수)}]
 * 색인이 있거나 재질이 여럿인 지오메트리는 그대로 두고 null.
 */
export function sortBySize(geo) {
  if (geo.index || geo.groups.length || geo.isInstancedBufferGeometry) return null;
  const pos = geo.attributes.position;
  if (!pos || pos.isInterleavedBufferAttribute || Object.values(geo.attributes).some((a) => a.count !== pos.count)) return null;
  const tris = (pos.count / 3) | 0;
  const p = pos.array;
  const id = islands(p, tris);
  const box = new Map();
  for (let t = 0; t < tris; t++) {
    let b = box.get(id[t]);
    if (!b) box.set(id[t], (b = { x0: WHOLE, y0: WHOLE, z0: WHOLE, x1: -WHOLE, y1: -WHOLE, z1: -WHOLE, list: [] }));
    b.list.push(t);
    for (let k = t * 9; k < t * 9 + 9; k += 3) {
      if (p[k] < b.x0) b.x0 = p[k];
      if (p[k] > b.x1) b.x1 = p[k];
      if (p[k + 1] < b.y0) b.y0 = p[k + 1];
      if (p[k + 1] > b.y1) b.y1 = p[k + 1];
      if (p[k + 2] < b.z0) b.z0 = p[k + 2];
      if (p[k + 2] > b.z1) b.z1 = p[k + 2];
    }
  }
  const parts = [...box.values()];
  for (const b of parts) b.size = heft(b.x1 - b.x0 + 1e-3, b.y1 - b.y0 + 1e-3, b.z1 - b.z0 + 1e-3);
  parts.sort((a, b) => b.size - a.size);
  const steps = [];
  const order = new Uint32Array(tris);
  let end = 0;
  for (const { size, list } of parts) {
    for (const t of list) order[end++] = t;
    const last = steps.at(-1);
    if (last && size > last.top * 0.85) last.end = end * 3;
    else steps.push({ top: size, end: end * 3 });
  }
  if (parts.length > 1) {
    for (const a of Object.values(geo.attributes)) {
      const w = a.itemSize * 3;
      const from = a.array.slice();
      for (let i = 0; i < tris; i++) a.array.set(from.subarray(order[i] * w, order[i] * w + w), i * w);
      a.needsUpdate = true;
    }
  }
  return steps;
}

/** 세상을 빙 두르는 원경처럼 아주 넓은 것을 size(m) 칸으로 가른다. 등 뒤에 있는 부분을 그리지 않기 위해서. 모양은 그대로다 */
export function splitWide(geo, size) {
  const pos = geo.attributes.position;
  if (geo.index || pos.count < 300) return [geo];
  const p = pos.array;
  const cells = new Map();
  for (let t = 0; t < pos.count / 3; t++) {
    const k = t * 9;
    const x = (p[k] + p[k + 3] + p[k + 6]) / 3;
    const z = (p[k + 2] + p[k + 5] + p[k + 8]) / 3;
    const key = Math.floor(x / size) + '|' + Math.floor(z / size);
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(t);
  }
  if (cells.size < 2) return [geo];
  return [...cells.values()].map((list) => {
    const g = new THREE.BufferGeometry();
    for (const [name, a] of Object.entries(geo.attributes)) {
      const w = a.itemSize * 3;
      const to = new a.array.constructor(list.length * w);
      list.forEach((t, i) => to.set(a.array.subarray(t * w, t * w + w), i * w));
      g.setAttribute(name, new THREE.BufferAttribute(to, a.itemSize, a.normalized));
    }
    g.computeBoundingBox();
    return g;
  });
}

/** 정점 데이터는 함께 쓰면서 그릴 범위만 따로 갖는 지오메트리(같은 모양을 여러 곳에 놓을 때) */
export function shareGeometry(geo) {
  const g = new THREE.BufferGeometry();
  for (const [k, a] of Object.entries(geo.attributes)) g.setAttribute(k, a);
  g.boundingBox = geo.boundingBox;
  g.boundingSphere = geo.boundingSphere;
  g.userData = geo.userData;
  return g;
}

/**
 * 먼 땅의 성긴 판. 앞쪽 land개 정점(가장 큰 덩어리)을 cell(m) 칸마다 한 점으로 모아 삼각형을 줄이고,
 * 나머지 덩어리는 그대로 둔다. reps를 함께 쓰면 이웃한 조각의 가장자리가 서로 맞는다.
 */
export function coarsen(geo, land, end, cell, reps) {
  const names = Object.keys(geo.attributes);
  const pos = geo.attributes.position;
  const at = (i) => {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const key = `${Math.round(x / cell)}|${Math.round(y / cell)}|${Math.round(z / cell)}`;
    let p = reps.get(key);
    if (!p) reps.set(key, (p = new THREE.Vector3(x, y, z)));
    return p;
  };
  const keep = []; // [원래 삼각형의 첫 정점, 모은 세 점 | null]
  for (let i = 0; i < land; i += 3) {
    const t = [at(i), at(i + 1), at(i + 2)];
    if (t[0] !== t[1] && t[1] !== t[2] && t[2] !== t[0]) keep.push([i, t]);
  }
  for (let i = land; i < end; i += 3) keep.push([i, null]);
  const out = new THREE.BufferGeometry();
  for (const name of names) {
    const a = geo.attributes[name];
    const n = a.itemSize;
    const to = new a.array.constructor(keep.length * 3 * n);
    keep.forEach(([i], k) => to.set(a.array.subarray(i * n, (i + 3) * n), k * 3 * n));
    out.setAttribute(name, new THREE.BufferAttribute(to, n, a.normalized));
  }
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  keep.forEach(([, t], k) => {
    if (!t) return;
    ab.subVectors(t[1], t[0]).cross(ac.subVectors(t[2], t[0])).normalize();
    for (let j = 0; j < 3; j++) {
      out.attributes.position.setXYZ(k * 3 + j, t[j].x, t[j].y, t[j].z);
      out.attributes.normal.setXYZ(k * 3 + j, ab.x, ab.y, ab.z);
    }
  });
  out.boundingBox = geo.boundingBox;
  out.boundingSphere = geo.boundingSphere;
  return out;
}

/** 거리에 따라 앞에서부터 몇 단까지 그릴지 정하는 스위치 */
export class Detail {
  constructor(geo, steps) {
    this.geo = geo;
    this.steps = steps;
    this.now = -1;
  }
  _upto(min) {
    let k = this.steps.length;
    while (k > 0 && this.steps[k - 1].top < min) k--;
    return k;
  }
  /** min(m)보다 작은 덩어리를 뺀다. 경계에서 깜빡이지 않게, 줄일 때는 조금 더 멀어진 뒤에. 그릴 것이 없으면 false */
  set(min) {
    const want = Math.max(this._upto(min), Math.min(Math.max(0, this.now), this._upto(min * 0.92)));
    if (want !== this.now) {
      this.now = want;
      this.geo.setDrawRange(0, want === this.steps.length ? WHOLE : want ? this.steps[want - 1].end : 0);
    }
    return want > 0;
  }
  /** 잠깐 모두 그린다(지도 찍기). 다음 set에서 되돌아간다 */
  whole() {
    this.now = -1;
    this.geo.setDrawRange(0, WHOLE);
  }
}

const _c = new THREE.Vector3();
/** 움직이는 물체의 지금 자리에서 표면까지의 거리 */
export function surfaceDistance(mesh, eye) {
  if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
  const s = mesh.geometry.boundingSphere;
  return _c.copy(s.center).applyMatrix4(mesh.matrixWorld).distanceTo(eye) - s.radius * mesh.matrixWorld.getMaxScaleOnAxis();
}
