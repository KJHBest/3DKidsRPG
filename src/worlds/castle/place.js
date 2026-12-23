// 넓은 월드에 소품을 놓는 도우미. 모두 b.add 로 보내므로 48m 칸마다 합쳐지고 멀면 숨겨진다.
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { glowTexture } from '../../gfx/materials.js';
import * as P from './parts.js';

export class Placer {
  constructor(b) {
    this.b = b;
    this.pools = [];
    this.farGlow = [];
    this.farCloth = [];
  }
  /** 땅 높이 */
  y(x, z) {
    return this.b.heightAt(x, z) ?? 0;
  }
  /**
   * geo: 지오메트리 하나 또는 {std, glow, leaf}. at: {x,z,y?,dy?,ry?,s?}
   * o.col: 충돌용 지오메트리(생략하면 std 그대로, false면 없음), o.far: 멀리서도 보임, o.cast
   */
  put(geo, at, o = {}) {
    const { b } = this;
    const p = { ...at, y: at.y ?? this.y(at.x, at.z) + (at.dy ?? 0) };
    const parts = geo.isBufferGeometry ? { std: geo } : geo;
    const opt = { far: o.far, cast: o.cast };
    if (parts.std) {
      const solid = o.col !== false;
      const collider = o.col ? LP.place(o.col.clone(), p) : undefined;
      b.add(LP.place(parts.std.clone(), p), { ...opt, collide: solid, collider, cast: o.cast ?? true });
    }
    if (parts.leaf) b.add(LP.place(parts.leaf.clone(), p), { ...opt, mat: 'foliage' });
    if (parts.glow) {
      const lit = this.lit(LP.place(parts.glow.clone(), p), o.glow);
      if (o.far) this.farGlow.push(lit);
      else b.add(lit, { mat: 'softglow', cast: false });
    }
    return p;
  }
  /** 'glow'면 더 밝게. 재질을 하나로 모아 그리는 횟수를 줄인다 */
  lit(geo, kind) {
    if (kind === 'glow') {
      const c = geo.attributes.color.array;
      for (let i = 0; i < c.length; i++) c[i] *= 1.26;
    }
    return geo;
  }
  /** 같은 모양을 여러 자리에: [[x,z,ry?,s?], ...] */
  many(geo, list, o) {
    for (const [x, z, ry = 0, s = 1] of list) this.put(geo, { x, z, ry, s }, o);
  }
  /** 바람에 흔들리는 천 */
  cloth(geo, at, o = {}) {
    const cloth = LP.place(geo, at);
    if (!o.far) return void this.b.add(cloth, { mat: 'foliage', cast: false });
    this.farCloth.push(cloth);
  }
  /** 초승달 가로등 + 바닥 빛 */
  lamp(x, z, { h = 3.8, ry = 0, y, pool = true } = {}) {
    const at = this.put(
      P.moonLantern(h),
      { x, z, ry, y },
      { glow: 'glow', col: new THREE.CylinderGeometry(0.3, 0.4, 3, 6).translate(0, 1.5, 0) },
    );
    if (pool) this.pool(x, at.y + 0.1, z, 4.6, 0xffb868, 0.5);
  }
  lamps(list, o) {
    for (const [x, z, ry] of list) this.lamp(x, z, { ...o, ry });
  }
  /** 바닥에 고이는 빛(평평한 곳에만) */
  pool(x, y, z, r, color, k = 0.5) {
    this.pools.push([x, y, z, r, new THREE.Color(color).multiplyScalar(k)]);
  }
  /** 깃대와 깃발 */
  flag(x, z, { h = 6, y, color, len = 3, far = false } = {}) {
    const at = this.put(P.flagPole(h), { x, z, y }, { col: false, far });
    this.cloth(P.pennant(len, 1.2, color), { x, y: at.y + h - 0.5, z, ry: -0.5 }, { far });
  }
  /** 모아 둔 바닥 빛을 한 덩어리로 */
  flush() {
    // 멀리서도 보이는 창문 불빛과 깃발은 한 번에 그린다
    if (this.farGlow.length) this.b.add(LP.merge(this.farGlow), { mat: 'softglow', cast: false, far: true });
    if (this.farCloth.length) this.b.add(LP.merge(this.farCloth), { mat: 'foliage', cast: false, far: true });
    if (!this.pools.length) return;
    const pos = [];
    const uv = [];
    const col = [];
    const corners = [
      [0, 0],
      [0, 1],
      [1, 1],
      [0, 0],
      [1, 1],
      [1, 0],
    ];
    for (const [x, y, z, r, c] of this.pools) {
      for (const [u, v] of corners) {
        pos.push(x + (u * 2 - 1) * r, y, z + (v * 2 - 1) * r);
        uv.push(u, v);
        col.push(c.r, c.g, c.b);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const mat = new THREE.MeshBasicMaterial({
      map: glowTexture(),
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    });
    const m = new THREE.Mesh(g, mat);
    m.renderOrder = 1;
    m.frustumCulled = false;
    this.b.object(m);
  }
}
