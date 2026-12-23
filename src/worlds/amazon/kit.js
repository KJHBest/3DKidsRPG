// 구역들이 함께 쓰는 배치 도우미: 식물 심기, 다리 놓기, 빈자리 판정, 간단한 엔티티 바탕
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import * as L from './layout.js';
import { P, limb } from './shape.js';

export const SOFT = { collide: false };
export const LEAF = { mat: 'foliage', cast: false };
export const GLOW = { mat: 'softglow', cast: false };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

const groundY = (b, at) => at.y ?? (b.heightAt(at.x, at.z) ?? 0) + (at.dy ?? 0);

/** 줄기 + 잎 한 쌍. solid 면 줄기(또는 collider)만 부딪힌다 */
export function plant(b, g, at, o = {}) {
  const p = { ...at, y: groundY(b, at) };
  if (g.wood) {
    const solid = o.solid && g.collider;
    b.prop(g.wood, p, { collide: false, cast: o.cast ?? true, far: o.far });
    if (solid) b.level.physics.addStatic(LP.place(g.collider.clone(), p));
  }
  if (g.leaves) b.prop(g.leaves, p, { mat: 'foliage', cast: o.cast ?? true, sway: 0.05, far: o.far });
}
/** 돌 + 빛나는 조각 */
export function relic(b, g, at, collide = true) {
  const p = { ...at, y: groundY(b, at) };
  b.prop(g.stone ?? g.stem, p, { collide });
  b.prop(g.eyes ?? g.rune ?? g.cap, p, GLOW);
}
/** 부딪히는 기둥(보이지 않음, 카메라도 비켜 간다) */
export function post(b, x, y, z, r, h) {
  b.level.physics.addStatic(new THREE.CylinderGeometry(r, r, h, 8).translate(x, y + h / 2, z));
}

/**
 * 널빤지 다리. a, c: [x, y, z] 양 끝 윗면. o:{w, arch(가운데가 솟는 높이, 음수면 출렁다리), rail, plank 색들}
 */
export function bridge(b, a, c, o = {}) {
  const { w = 4.6, arch = 1.1, rail = true, colors = [0xd9a066, 0xc98d55, 0xe6b27a] } = o;
  const [A, C] = [V(...a), V(...c)];
  const flat = V(C.x - A.x, 0, C.z - A.z);
  const len = flat.length();
  const ry = Math.atan2(flat.x, flat.z);
  const n = Math.max(3, Math.round(len / 1.05));
  const at = (t) =>
    A.clone()
      .lerp(C, t)
      .setY(LP.lerp(A.y, C.y, t) + Math.sin(t * Math.PI) * arch);
  const side = V(Math.cos(ry), 0, -Math.sin(ry));
  const parts = [];
  const strip = [];
  for (let i = 0; i < n; i++) {
    const [p, q] = [at(i / n), at((i + 1) / n)];
    const m = at((i + 0.5) / n);
    const rx = -Math.atan2(q.y - p.y, len / n);
    const plank = LP.box(w + ((i * 7) % 3) * 0.12, 0.22, (len / n) * 0.93, colors[i % colors.length], {
      jitter: 0.06,
      seed: i,
    });
    parts.push(LP.place(plank.translate(0, -0.22, 0), { x: m.x, y: m.y, z: m.z, ry, rx }));
    const [l, r] = [side.clone().multiplyScalar(w / 2), side.clone().multiplyScalar(-w / 2)];
    const [p1, p2, q1, q2] = [p.clone().add(l), p.clone().add(r), q.clone().add(l), q.clone().add(r)];
    for (const v of [p1, q1, p2, p2, q1, q2]) strip.push(v.x, v.y, v.z);
  }
  if (rail) {
    const m = Math.max(2, Math.round(len / 4));
    for (const s of [-1, 1]) {
      const off = side.clone().multiplyScalar((s * w) / 2);
      const tops = [];
      for (let i = 0; i <= m; i++) {
        const p = at(i / m).add(off);
        parts.push(LP.cyl(0.11, 0.15, 1.5, 6, P.wood, { top: P.woodTop }).translate(p.x, p.y - 0.3, p.z));
        parts.push(LP.ico(0.2, 0, i % 2 ? 0xffc04d : P.magenta).translate(p.x, p.y + 1.28, p.z));
        tops.push([p.x, p.y + 1.05, p.z]);
      }
      for (let i = 0; i < m; i++) {
        const [p, q] = [tops[i], tops[i + 1]];
        const mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.3, (p[2] + q[2]) / 2];
        parts.push(limb([p, mid, q], 0.06, 0.06, P.rope, { sides: 4, seg: 3 }));
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(strip, 3));
  // 얇은 판은 아래에서 뚫리므로 두 겹으로 둔다
  const low = g.clone().translate(0, -0.35, 0);
  b.level.physics.addStatic(low);
  b.add(LP.merge(parts), { collider: g, far: o.far });
  return at;
}

// ───────────────── 빈자리 판정 ─────────────────
/** 놀이터로 비워 둘 자리 [x, z, 반지름]. 구역 파일들이 keep() 으로 더한다 */
const KEEP = [];
export const keep = (...list) => KEEP.push(...list);
export const resetKeep = () => {
  KEEP.length = 0;
  for (const [x, z, r] of L.PADS) KEEP.push([x, z, r]);
};
/** pads: false 면 넓은 놀이터 자리(PADS 와 keep)를 비켜 가지 않는다 */
export function free(x, z, pad = 2, pads = true) {
  if (L.waterD(x, z) < 1.2 && L.cliffD(x, z) < 4) return false;
  if (Math.min(L.roadD(x, z), L.cliffD(x, z) > 3 ? L.highRoadD(x, z) : 99) < pad) return false;
  const c = L.cliffD(x, z);
  if (c > -1.5 && c < 7.5) return false;
  if (Math.min(L.gorgeD(x, z), L.caveD(x, z), L.wellD(x, z)) < 7) return false;
  return !pads || !KEEP.some(([kx, kz, r]) => (x - kx) ** 2 + (z - kz) ** 2 < (r + pad * 0.5) ** 2);
}

/** 직접 만드는 엔티티의 바탕. draw(dt,t,game) 은 가까울 때만 불린다 */
export class Thing {
  constructor(b, x, y, z, size = 4) {
    this.b = b;
    this.level = b.level;
    this.pos = V(x, y ?? b.heightAt(x, z) ?? 0, z);
    this.aim = this.pos.clone().setY(this.pos.y + 0.8);
    this.g = new THREE.Group();
    this.g.position.copy(this.pos);
    this.size = size;
    this.cull = true;
    b.scene.add(this.g);
  }
  mesh(geo, mat = 'std', cast = true) {
    const m = this.b.mesh(geo, mat, cast);
    this.g.add(m);
    return m;
  }
  near(game, r, dy = 3) {
    const p = game.player.pos;
    return Math.hypot(p.x - this.pos.x, p.z - this.pos.z) < r && Math.abs(p.y - this.pos.y) < dy;
  }
}
/** 코인을 하나씩 톡톡 준다 */
export function reward(game, n, at) {
  for (let i = 0; i < n; i++) game.after(0.2 + i * 0.07, () => game.collectCoin(at ?? game.player.pos));
}
export const party = (game, pos, count = 40) =>
  game.particles.burst({
    pos,
    colors: [0xffe066, 0xff9fd0, 0x9fe8ff, 0xb8ff8a, 0xffffff],
    count,
    speed: 8,
    up: 0.8,
    size: 0.18,
    gravity: -9,
    life: 1.2,
    glow: 1.5,
  });
