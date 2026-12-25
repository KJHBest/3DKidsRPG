// 월드 제작 키트. 각 월드의 build(b)에 전달된다. 사용법은 docs/ARCHITECTURE.md 참고.
import * as THREE from 'three';
import * as LP from '../gfx/lowpoly.js';
import { getMat, makeLiquid } from '../gfx/materials.js';
import { Detail, geoHeft, shareGeometry, splitWide } from '../gfx/detail.js';
import * as E from './entities.js';
import { makeRides } from './rides.js';
import { makeToys } from './toys.js';

/** 다각형을 꼭짓점 값 v[k] 의 0 경계에서 [안쪽(음수), 바깥쪽] 으로 가른다 */
function splitPoly(poly, k) {
  const inside = [];
  const outside = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    (a[k] < 0 ? inside : outside).push(a);
    if (a[k] < 0 !== b[k] < 0) {
      const t = a[k] / (a[k] - b[k]);
      const m = a.map((v, q) => v + (b[q] - v) * t);
      inside.push(m);
      outside.push(m);
    }
  }
  return [inside, outside];
}

/** 늘 같은 결과가 나오는 섞기 */
function shuffle(list) {
  const r = LP.rng(list.length);
  for (let i = list.length - 1; i > 0; i--) {
    const k = Math.floor(r() * (i + 1));
    [list[i], list[k]] = [list[k], list[i]];
  }
}

const CHUNK = 48;
const WIDE = 170; // 이보다 훨씬 넓은 원경은 이 크기로 가른다
const FAR_CHUNK = 96; // 멀리서도 보이는 랜드마크·원경은 어차피 늘 그리므로 크게 묶는다
export class WorldBuilder {
  constructor(game, level) {
    this.game = game;
    this.level = level;
    this.scene = level.scene;
    this.LP = LP;
    this.THREE = THREE;
    this.buckets = new Map();
    this.terrains = [];
    this.coinPts = [];
    this.stars = 0;
    this._liq = [];
    /** 품질에 따라 개수를 줄이는 인스턴스 묶음(풀, 아주 작은 장식). Level.setQuality가 쓴다 */
    this.thinned = [];
    /** 놀이기구·탈것: docs/RIDES.md */
    this.ride = makeRides(this);
    /** 상호작용 소품·놀이: docs/TOYS.md */
    this.toy = makeToys(this);
  }

  // ── 정적 지오메트리 ──────────────────────────────────────
  /**
   * 월드 좌표로 배치 완료된 지오메트리를 추가. 청크별로 병합되어 드로우콜이 준다.
   * o:{mat,collide,cast,receive, far:true(def.cull을 켠 월드에서도 멀리서 계속 보이는 랜드마크·원경)}
   */
  add(geo, o = {}) {
    const { mat = 'std', collide = mat === 'std', cast = mat === 'std' || mat === 'foliage' } = o;
    if (!geo.attributes.color) throw new Error('add(): LP.paint()로 칠한 지오메트리가 필요합니다');
    geo.computeBoundingBox();
    const bb = geo.boundingBox;
    if (mat === 'foliage' && !geo.attributes.aSway) {
      const p = geo.attributes.position,
        a = new Float32Array(p.count);
      for (let i = 0; i < p.count; i++) a[i] = Math.min(1.4, Math.max(0, p.getY(i) - bb.min.y) * (o.sway ?? 0.16));
      geo.setAttribute('aSway', new THREE.BufferAttribute(a, 1));
    }
    if (collide) this.level.physics.addStatic(o.collider ?? geo);
    const wide = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) > WIDE * 1.5;
    const chunk = wide ? WIDE : o.far ? FAR_CHUNK : CHUNK;
    for (const g of wide ? splitWide(geo, WIDE) : [geo]) this._bucket(g, mat, cast, !!o.far, chunk);
    return geo;
  }
  _bucket(geo, mat, cast, far, chunk) {
    const { min, max } = geo.boundingBox;
    const [i, j] = [(min.x + max.x) / 2, (min.z + max.z) / 2].map((v) => Math.floor(v / chunk));
    // 이미 크게 묶은 칸은 m으로 시작한다(월드가 더 합치지 않게 하는 표시)
    const key = [mat, cast ? 1 : 0, far ? 1 : 0, chunk === CHUNK ? i : `m${chunk}:${i}`, j].join('|');
    if (!this.buckets.has(key)) this.buckets.set(key, []);
    this.buckets.get(key).push(geo);
  }
  /** 지오메트리 + 배치({x,y,z,ry,s,...}). y 생략 시 지형 높이. 원본 geo는 보존(clone) */
  prop(geo, at, o) {
    const p = { ...at };
    if (p.y == null) p.y = (this.heightAt(p.x, p.z) ?? 0) + (p.dy ?? 0);
    return this.add(LP.place(geo.clone(), p), o);
  }
  /** 보이지 않는 충돌 상자. 중심 바닥 (x,y,z) */
  wall(x, y, z, w, h, d, ry = 0) {
    this.level.physics.addWall(
      new THREE.BoxGeometry(w, h, d)
        .translate(0, h / 2, 0)
        .rotateY(ry)
        .translate(x, y, z),
    );
  }
  /** 움직이는/개별 오브젝트. fn(dt,t,game,obj)는 매 프레임 호출. o.cull(m): 이 거리보다 멀면 숨기고 fn도 쉰다(제자리 장식에만) */
  object(obj, fn, o = {}) {
    this.scene.add(obj);
    const c = o.cull ? this.level.cullable(obj, o.cull) : null;
    if (fn)
      this.level.animated.push((dt, t, g) => {
        if (!c?.off) fn(dt, t, g, obj);
      });
    return obj;
  }
  mesh(geo, mat, cast) {
    return E.mesh(geo, mat, cast);
  }
  animate(fn) {
    this.level.animated.push(fn);
  }

  // ── 지형 ────────────────────────────────────────────────
  /**
   * 높이맵 지형. o:{x,z(중심), w,d, seg(칸 크기 m, 기본 2), height:(x,z)=>y|null(null=구멍), color:(x,y,z,slope 0평지..1절벽, r난수)=>hex|Color, jitter,
   *  paint:[{pts:[[x,z],...], w(폭) | x,z,r(원) | d:(x,z)=>경계까지 거리(안쪽이 음수), color, edge?, edgeW?=1.2, wob?=0, slope?=0.45(이보다 가파르면 안 칠함)}]}
   *  paint 는 지형 삼각형을 경계선에서 잘라 칠한다. 길·광장·물가를 톱니 없이 매끈하게 그릴 때 쓴다. 뒤에 적은 것이 위에 온다.
   */
  terrain(o) {
    const seg = o.seg ?? 2,
      nx = Math.round(o.w / seg),
      nz = Math.round(o.d / seg),
      x0 = o.x - o.w / 2,
      z0 = o.z - o.d / 2;
    const H = new Float32Array((nx + 1) * (nz + 1));
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) {
        const h = o.height(x0 + i * seg, z0 + j * seg);
        H[j * (nx + 1) + i] = h == null ? NaN : h;
      }
    const h = (i, j) => H[j * (nx + 1) + i],
      r = LP.rng(o.seed ?? 11),
      c = new THREE.Color(),
      n = new THREE.Vector3(),
      a = new THREE.Vector3(),
      b = new THREE.Vector3();
    const T = {
      x0,
      z0,
      x1: x0 + nx * seg,
      z1: z0 + nz * seg,
      at: (x, z) => {
        const fx = (x - x0) / seg,
          fz = (z - z0) / seg,
          i = Math.floor(fx),
          j = Math.floor(fz);
        if (i < 0 || j < 0 || i >= nx || j >= nz) return null;
        const u = fx - i,
          v = fz - j;
        const flip = (i + j) & 1;
        const h00 = h(i, j),
          h10 = h(i + 1, j),
          h01 = h(i, j + 1),
          h11 = h(i + 1, j + 1);
        let y;
        if (flip)
          y = u + v < 1 ? h00 + (h10 - h00) * u + (h01 - h00) * v : h11 + (h01 - h11) * (1 - u) + (h10 - h11) * (1 - v);
        else y = u > v ? h00 + (h10 - h00) * u + (h11 - h10) * v : h00 + (h11 - h01) * u + (h01 - h00) * v;
        return Number.isNaN(y) ? null : y;
      },
    };
    const layers = this._paintLayers(o.paint, H, nx, nz, x0, z0, seg);
    const tile = Math.max(8, Math.round(CHUNK / seg));
    const full = tile * tile * 18; // 칸마다 삼각형 2개 × 꼭짓점 3개 × 좌표 3개
    let pos = new Float32Array(full);
    let nor = new Float32Array(full);
    let col = new Float32Array(full);
    let k = 0;
    const grow = (from) => {
      const to = new Float32Array(from.length * 2);
      to.set(from);
      return to;
    };
    const corner = (x, y, z) => {
      if (k + 3 > pos.length) {
        pos = grow(pos);
        nor = grow(nor);
        col = grow(col);
      }
      pos[k] = x;
      pos[k + 1] = y;
      pos[k + 2] = z;
      nor[k] = n.x;
      nor[k + 1] = n.y;
      nor[k + 2] = n.z;
      col[k] = c.r;
      col[k + 1] = c.g;
      col[k + 2] = c.b;
      k += 3;
    };
    // 꼭짓점 번호 (i,j) 셋으로 삼각형 하나
    const tri = (ai, aj, bi, bj, ci, cj) => {
      const ax = x0 + ai * seg;
      const az = z0 + aj * seg;
      const ay = h(ai, aj);
      const bx = x0 + bi * seg;
      const bz = z0 + bj * seg;
      const by = h(bi, bj);
      const cx = x0 + ci * seg;
      const cz = z0 + cj * seg;
      const cy = h(ci, cj);
      if (Number.isNaN(ay + by + cy)) return;
      a.set(bx - ax, by - ay, bz - az);
      b.set(cx - ax, cy - ay, cz - az);
      n.crossVectors(a, b).normalize();
      const mx = (ax + bx + cx) / 3;
      const my = (ay + by + cy) / 3;
      const mz = (az + bz + cz) / 3;
      const slope = 1 - n.y;
      const luck = r();
      const shade = 1 + (r() * 2 - 1) * (o.jitter ?? 0.045);
      const ids = [aj * (nx + 1) + ai, bj * (nx + 1) + bi, cj * (nx + 1) + ci];
      const hit = layers.filter((l) => slope < l.slope && ids.some((q) => l.D[q] < 0));
      if (hit.length) {
        // 꼭짓점마다 층별 거리를 달고, 층의 경계(거리 0)에서 다각형을 둘로 가른다
        const at = (x, y, z, q) => [x, y, z, ...hit.map((l) => l.D[q])];
        let parts = [{ v: [at(ax, ay, az, ids[0]), at(bx, by, bz, ids[1]), at(cx, cy, cz, ids[2])], color: null }];
        hit.forEach((l, li) => {
          parts = parts.flatMap((part) => {
            const [inside, outside] = splitPoly(part.v, 3 + li);
            const out = [];
            if (outside.length > 2) out.push({ v: outside, color: part.color });
            if (inside.length > 2) out.push({ v: inside, color: l.color });
            return out;
          });
        });
        for (const { v, color } of parts) {
          const paint = color ?? o.color;
          c.set(typeof paint === 'function' ? paint(mx, my, mz, slope, luck) : paint);
          c.multiplyScalar(shade);
          for (let i = 1; i < v.length - 1; i++) {
            corner(v[0][0], v[0][1], v[0][2]);
            corner(v[i][0], v[i][1], v[i][2]);
            corner(v[i + 1][0], v[i + 1][1], v[i + 1][2]);
          }
        }
        return;
      }
      c.set(o.color(mx, my, mz, slope, luck));
      c.multiplyScalar(shade);
      corner(ax, ay, az);
      corner(bx, by, bz);
      corner(cx, cy, cz);
    };
    for (let tj = 0; tj < nz; tj += tile) {
      for (let ti = 0; ti < nx; ti += tile) {
        k = 0;
        for (let j = tj; j < Math.min(nz, tj + tile); j++) {
          for (let i = ti; i < Math.min(nx, ti + tile); i++) {
            if ((i + j) & 1) {
              tri(i, j, i, j + 1, i + 1, j);
              tri(i + 1, j + 1, i + 1, j, i, j + 1);
            } else {
              tri(i, j, i + 1, j + 1, i + 1, j);
              tri(i, j, i, j + 1, i + 1, j + 1);
            }
          }
        }
        if (!k) continue;
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(pos.slice(0, k), 3));
        g.setAttribute('normal', new THREE.BufferAttribute(nor.slice(0, k), 3));
        g.setAttribute('color', new THREE.BufferAttribute(col.slice(0, k), 3));
        this.add(g, { cast: o.cast ?? true, collide: o.collide ?? true, far: o.far });
      }
    }
    this.terrains.push(T);
    return T;
  }
  /** terrain 의 paint 목록 → 격자점마다 경계까지의 거리표. edge 가 있으면 넓은 테두리 층을 먼저 깐다. */
  _paintLayers(list, H, nx, nz, x0, z0, seg) {
    const out = [];
    for (const p of list ?? []) {
      let dist = p.d;
      if (!dist && p.pts) dist = (x, z) => LP.distToPath(x, z, p.pts).d - (p.w ?? 5) / 2;
      if (!dist) dist = (x, z) => Math.hypot(x - p.x, z - p.z) - p.r;
      const D = new Float32Array(H.length);
      for (let j = 0, q = 0; j <= nz; j++) {
        for (let i = 0; i <= nx; i++, q++) {
          const x = x0 + i * seg;
          const z = z0 + j * seg;
          D[q] = dist(x, z) + (p.wob ? LP.noise2(x * 0.13, z * 0.13, p.seed ?? 5) * p.wob : 0);
        }
      }
      const slope = p.slope ?? 0.45;
      if (p.edge != null) out.push({ D: D.map((v) => v - (p.edgeW ?? 1.2)), color: p.edge, slope });
      out.push({ D, color: p.color, slope });
    }
    return out;
  }
  /** 떠 있는 섬(윗면 y). o:{x,y,z,r | rx,rz, h(깊이), top, side, seed, bump, n(변 수)} → 윗면은 평평해 배치가 쉽다 */
  island(o) {
    const R = LP.rng(o.seed ?? 3),
      n = o.n ?? 14,
      rx = o.rx ?? o.r,
      rz = o.rz ?? o.r,
      H = o.h ?? Math.max(3, Math.min(rx, rz) * 1.1),
      ring = [];
    for (let i = 0; i < n; i++) ring.push(R.range(0.88, 1.08));
    const lv = [
        [1, 0],
        [1.02, -0.5],
        [0.86, -H * 0.3],
        [0.52, -H * 0.68],
        [0.12, -H],
      ],
      P = (l, i) => {
        const [k, y] = lv[l],
          q = ((i % n) + n) % n,
          a = (q / n) * 6.28318,
          j = ring[q] * (l > 1 ? 1 + LP.noise2(q * 1.7, l * 3.1, o.seed ?? 3) * 0.16 : 1);
        return [Math.cos(a) * rx * k * j, y, Math.sin(a) * rz * k * j];
      };
    const top = [],
      side = [];
    for (let i = 0; i < n; i++) {
      const a = P(0, i),
        b = P(0, i + 1),
        m = 0.5;
      const am = [a[0] * m, 0, a[2] * m],
        bm = [b[0] * m, 0, b[2] * m];
      top.push(0, 0, 0, ...bm, ...am, ...am, ...bm, ...b, ...am, ...b, ...a);
      top.push(...a, ...b, ...P(1, i + 1), ...a, ...P(1, i + 1), ...P(1, i));
      for (let l = 1; l < lv.length - 1; l++)
        side.push(...P(l, i), ...P(l, i + 1), ...P(l + 1, i + 1), ...P(l, i), ...P(l + 1, i + 1), ...P(l + 1, i));
      side.push(...P(4, i), ...P(4, i + 1), 0, -H * 1.06, 0);
    }
    const mk = (v) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      return g;
    };
    this.add(
      LP.place(LP.paint(mk(top), o.top ?? 0x7ed957, { jitter: 0.07, seed: o.seed }), {
        x: o.x,
        y: o.y,
        z: o.z,
        ry: o.ry ?? 0,
      }),
    );
    this.add(
      LP.place(LP.paint(mk(side), o.bottom ?? 0x7a5a6a, { top: o.side ?? 0xb98a5e, jitter: 0.09, seed: o.seed }), {
        x: o.x,
        y: o.y,
        z: o.z,
        ry: o.ry ?? 0,
      }),
    );
    const ry = o.ry ?? 0,
      c = Math.cos(ry),
      s = Math.sin(ry);
    this.terrains.push({
      at: (x, z) => {
        const dx = x - o.x,
          dz = z - o.z,
          lx = dx * c - dz * s,
          lz = dx * s + dz * c;
        return (lx / rx) ** 2 + (lz / rz) ** 2 < 0.78 ? o.y : null;
      },
    });
    return o;
  }
  /** 지형/섬의 높이(가장 높은 것). 없으면 null. 소품 위(다리, 집)는 포함하지 않는다 */
  heightAt(x, z) {
    let y = null;
    for (const t of this.terrains) {
      const h = t.at(x, z);
      if (h != null && (y == null || h > y)) y = h;
    }
    return y;
  }

  // ── 인스턴스 산포 ────────────────────────────────────────
  /**
   * 같은 geo를 여러 곳에. pts:[{x,y?,z,ry?,s?}], o:{mat,cast,far(숨김 거리), tint} — 충돌 없음.
   * 48m 칸마다 InstancedMesh 하나씩, 그 배열을 돌려준다. 풀과 아주 작은 것은 저사양에서 개수가 준다.
   */
  scatter(geo, pts, o = {}) {
    if (!pts.length) return null;
    if (o.mat === 'foliage' && !geo.attributes.aSway) {
      const p = geo.attributes.position,
        a = new Float32Array(p.count);
      for (let i = 0; i < p.count; i++) a[i] = Math.max(0, p.getY(i)) * (o.sway ?? 0.2);
      geo.setAttribute('aSway', new THREE.BufferAttribute(a, 1));
    }
    const made = [],
      groups = new Map();
    for (const p of pts) {
      const k = Math.floor(p.x / CHUNK) + '|' + Math.floor(p.z / CHUNK);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(p);
    }
    const m4 = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      e = new THREE.Euler(),
      v = new THREE.Vector3(),
      s = new THREE.Vector3(),
      c = new THREE.Color();
    geo.computeBoundingSphere();
    const grass = o.mat === 'grass';
    const tiny = !grass && geo.boundingSphere.radius < 0.4 && pts.length > 40;
    // 작은데 삼각형이 많은 것(꽃 무더기)은 저사양에서 멀어질수록 솎아 낸다
    const small = !grass && !tiny && pts.length > 40 && geoHeft(geo) < 1.6 && geo.attributes.position.count > 400;
    const base = this.level.def.cullProps ?? 130;
    const far = o.far ?? (grass || tiny ? Math.min(base, 85) : base);
    const steps = this.level.detailOf(geo)?.steps;
    for (const g of groups.values()) {
      if (small) shuffle(g); // 솎아도 한쪽만 비지 않게
      const own = steps ? shareGeometry(geo) : geo;
      const im = new THREE.InstancedMesh(own, getMat(o.mat ?? 'std', far), g.length);
      g.forEach((p, i) => {
        im.setMatrixAt(
          i,
          m4.compose(
            v.set(p.x, p.y ?? this.heightAt(p.x, p.z) ?? 0, p.z),
            q.setFromEuler(e.set(p.rx ?? 0, p.ry ?? 0, p.rz ?? 0)),
            s.setScalar(p.s ?? 1),
          ),
        );
        if (o.tint) im.setColorAt(i, c.set(p.color ?? 0xffffff));
      });
      im.castShadow = o.cast ?? false;
      im.receiveShadow = true;
      this.scene.add(im);
      made.push(im);
      if (grass || tiny || small) {
        im.userData.thin = grass ? 'grass' : tiny ? 'tiny' : 'small';
        im.userData.full = g.length;
        this.thinned.push(im);
      }
      const cu = this.level.cullable(im, far);
      cu.scale = Math.max(...g.map((p) => p.s ?? 1));
      cu.size = geoHeft(geo) * cu.scale;
      cu.thin = small && g.length > 6;
      if (steps) cu.detail = new Detail(own, steps);
    }
    return made;
  }
  /** 영역에 무작위 점. area:[x0,z0,x1,z1], ok:(x,z,y)=>bool, minDist */
  randomPoints(area, count, o = {}) {
    const R = LP.rng(o.seed ?? 21),
      out = [],
      md = (o.minDist ?? 0) ** 2;
    for (let i = 0; i < count * 6 && out.length < count; i++) {
      const x = R.range(area[0], area[2]),
        z = R.range(area[1], area[3]),
        y = this.heightAt(x, z);
      if (y == null || (o.ok && !o.ok(x, z, y))) continue;
      if (md && out.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < md)) continue;
      out.push({ x, y, z, ry: R() * 6.28, s: R.range(...(o.scale ?? [0.8, 1.25])), r: R() });
    }
    return out;
  }
  /** 바람에 흔들리고 슬라임을 피해 눕는 풀. o:{area,count,color,tip,ok,h,seed} */
  grass(o) {
    const blades = [];
    const R = LP.rng(o.seed ?? 5),
      h = o.h ?? 0.5;
    for (let i = 0; i < 5; i++) {
      const a = R() * 6.28,
        w = 0.05 + R() * 0.03,
        hh = h * R.range(0.6, 1.1),
        dx = Math.cos(a),
        dz = Math.sin(a),
        ox = R.range(-0.2, 0.2),
        oz = R.range(-0.2, 0.2),
        l = R.range(0.05, 0.22);
      blades.push(ox - dx * w, 0, oz - dz * w, ox + dx * w, 0, oz + dz * w, ox + dz * l, hh, oz - dx * l);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(blades, 3));
    const n = new Float32Array(blades.length),
      c = new Float32Array(blades.length),
      c0 = new THREE.Color(o.color ?? 0x4fae4a),
      c1 = new THREE.Color(o.tip ?? 0xc8f27a);
    for (let i = 0; i < blades.length / 3; i++) {
      n[i * 3 + 1] = 1;
      const k = i % 3 === 2 ? c1 : c0;
      c.set([k.r, k.g, k.b], i * 3);
    }
    g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    this.scatter(g, this.randomPoints(o.area, o.count ?? 800, { ok: o.ok, seed: o.seed, scale: [0.7, 1.4] }), {
      mat: 'grass',
    });
  }

  // ── 액체 ────────────────────────────────────────────────
  /** 물/용암. o:{type:'water'|'lava', x,z,w,d,y, seg, shallow,deep,foam,flow,wave,opacity}. 지형을 y보다 낮게 파두면 물가에 거품이 생긴다 */
  liquid(o) {
    const l = new E.Liquid(o);
    this.level.physics.liquids.push(l);
    this._liq.push(o);
    return l;
  }
  _buildLiquid(o) {
    // 아주 넓은 바다는 칸을 크게 잡아 삼각형이 3만 개를 넘지 않게 한다
    const seg = o.seg ?? Math.max(1.6, Math.sqrt((o.w * o.d) / 14000)),
      nx = Math.max(1, Math.ceil(o.w / seg)),
      nz = Math.max(1, Math.ceil(o.d / seg)),
      g = new THREE.PlaneGeometry(o.w, o.d, nx, nz).rotateX(-Math.PI / 2).translate(o.x, o.y, o.z),
      p = g.attributes.position,
      d = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) {
      const h = this.heightAt(p.getX(i), p.getZ(i));
      d[i] = h == null ? 4 : Math.max(0, o.y - h);
    }
    g.setAttribute('aDepth', new THREE.BufferAttribute(d, 1));
    const m = new THREE.Mesh(g, makeLiquid(o.type ?? 'water', { sky: this.level.def.theme.sky.mid, ...o }));
    m.renderOrder = 1;
    this.scene.add(m);
  }

  // ── 게임플레이 배치 (모두 y는 바닥 높이. 생략 시 지형 높이) ───────────
  _y(o) {
    return { ...o, y: o.y ?? this.heightAt(o.x, o.z) ?? 0 };
  }
  _e(e) {
    this.level.addEntity(e);
    return e;
  }
  coin(x, y, z) {
    this.coinPts.push([x, y ?? (this.heightAt(x, z) ?? 0) + 0.9, z]);
  }
  /** a,b:[x,z] 또는 [x,y,z]. y가 없거나 null이면 지형을 따라간다 */
  coinLine(a, b, n) {
    const flat = a.length === 2 || a[1] == null || b[1] == null;
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0.5 : i / (n - 1),
        L = (k) => a[k] + (b[k] - a[k]) * t;
      flat ? this.coin(L(0), null, L(a.length - 1)) : this.coin(L(0), L(1), L(2));
    }
  }
  /** 점프 궤적 안내용 포물선 (a,b는 [x,y,z] 코인 높이) */
  coinArc(a, b, n, h = 2) {
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      this.coin(
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * h,
        a[2] + (b[2] - a[2]) * t,
      );
    }
  }
  coinRing(x, y, z, r, n) {
    for (let i = 0; i < n; i++)
      this.coin(x + Math.cos((i / n) * 6.283) * r, y == null ? null : y, z + Math.sin((i / n) * 6.283) * r);
  }
  elementCoin(el, x, y, z) {
    return this._e(new E.ElementCoin(this.level, el, [x, (y ?? this.heightAt(x, z) ?? 0) + 1.15, z]));
  }
  /** 별조각: 월드당 정확히 3개. y는 별 중심 높이 */
  star(x, y, z) {
    return this._e(new E.Star(this.level, this.stars++, [x, y ?? (this.heightAt(x, z) ?? 0) + 1.3, z]));
  }
  heart(x, y, z) {
    return this._e(new E.Heart(this.level, [x, (y ?? this.heightAt(x, z) ?? 0) + 0.9, z]));
  }
  checkpoint(o) {
    return this._e(new E.Checkpoint(this.level, this._y(o)));
  }
  goal(o) {
    return (this.level.goal = this._e(new E.Goal(this.level, this._y(o))));
  }
  iceWall(o) {
    return this._e(new E.IceWall(this.level, this._y(o)));
  }
  fireWall(o) {
    return this._e(new E.FireWall(this.level, this._y(o)));
  }
  vines(o) {
    return this._e(new E.Vines(this.level, this._y(o)));
  }
  brazier(o) {
    return this._e(new E.Brazier(this.level, this._y(o)));
  }
  door(o) {
    return this._e(new E.Door(this.level, this._y(o)));
  }
  sprout(o) {
    return this._e(new E.Sprout(this.level, this._y(o)));
  }
  geyser(o) {
    return this._e(new E.Geyser(this.level, this._y(o)));
  }
  movingPlatform(o) {
    return this._e(new E.MovingPlatform(this.level, o));
  }
  bounce(o) {
    return this._e(new E.BouncePad(this.level, this._y(o)));
  }
  updraft(o) {
    return this._e(new E.Updraft(this.level, this._y(o)));
  }
  npc(o) {
    return this._e(new E.Npc(this.level, this._y(o)));
  }
  sign(o) {
    return this._e(new E.Sign(this.level, this._y(o)));
  }
  chest(o) {
    return this._e(new E.Chest(this.level, this._y(o)));
  }
  enemy(o) {
    return this._e(new E.Enemy(this.level, this._y(o)));
  }
  /** 미끄러운 바닥 (AABB) */
  slippery(o) {
    this.level.slips.push(new E.Liquid(o));
  }
  /** 직접 만든 엔티티(update/step/reacts/hit 규약)를 등록 */
  entity(e) {
    e.cull ??= false;
    return this._e(e);
  }

  // ── 넓은 월드: 구역 · 할 일 ───────────────────────────
  /** 이름 있는 구역. 처음 들어가면 이름이 뜨고 지도에 표시된다. o:{id,name,x,z,r, icon?, color?, y?(층이 겹칠 때 바닥 높이), dy?(높이 여유 14)} */
  zone(o) {
    const z = { r: 25, seen: false, ...o };
    this.level.zones.push(z);
    return z;
  }
  /**
   * 할 일(퀘스트). o:{id,title(짧은 한 줄),icon?,need(기본 1),reward(코인, 기본 20)} → level.progress(id) 로 진행.
   * 전에 끝낸 할 일은 끝난 채로 시작하므로(보상을 두 번 주지 않게) 문이나 길을 할 일 완료에 걸지 않는다
   */
  quest(o) {
    const q = { need: 1, reward: 20, n: 0, done: false, ...o };
    const w = this.game.save.world(this.level.def.id);
    if (w.quests[q.id]) {
      q.n = q.need;
      q.done = true;
    } else {
      // 하다 만 만큼 이어서 한다. 마지막 하나는 이 자리에서 해내야 하므로 need보다 작게
      q.n = Math.min(q.need - 1, Math.max(0, Math.floor(+w.steps?.[q.id] || 0)));
    }
    this.level.quests.push(q);
    return q;
  }
  /** 전에 level.remember(key)로 적어 둔 것인가 */
  did(key) {
    return !!this.game.save.world(this.level.def.id).woke?.includes(key);
  }
  /**
   * 전에 해낸 물건들의 key 목록. 개수는 할 일의 숫자와 늘 같다. quest()로 할 일을 만든 뒤에 부른다.
   * 여럿을 모아 길이나 별을 여는 곳은 이것으로 이어 가야 한다. 안 그러면 할 일은 '완료'인데 길은 닫혀 있게 된다
   */
  resumed(id, keys) {
    const n = this.level.quests.find((q) => q.id === id)?.n ?? 0;
    const was = this.game.save.world(this.level.def.id).woke ?? [];
    // 무엇을 했는지 적지 않던 옛 저장은 앞에서부터 채운다
    const list = [...keys].sort((a, b) => was.includes(b) - was.includes(a)).slice(0, n);
    for (const k of list) this.level.remember(k);
    return list;
  }

  finish() {
    for (const [key, list] of this.buckets) {
      const [mat, cast, far] = key.split('|');
      const want = mat === 'foliage' ? ['position', 'normal', 'color', 'aSway'] : ['position', 'normal', 'color'];
      for (const g of list) for (const k of Object.keys(g.attributes)) if (!want.includes(k)) g.deleteAttribute(k);
      const g = LP.merge(list);
      if (!g) throw new Error('merge 실패: ' + key);
      const dist = far === '1' ? Infinity : (this.level.def.cull ?? Infinity);
      const m = new THREE.Mesh(g, getMat(mat, dist));
      m.castShadow = cast === '1';
      m.receiveShadow = mat === 'std' || mat === 'foliage';
      this.scene.add(m);
      const cu = this.level.cullable(m, dist);
      cu.detail = this.level.detailOf(g);
      cu.land = far === '1';
    }
    this.buckets.clear();
    this.level.physics.build();
    for (const o of this._liq) this._buildLiquid(o);
    this.level.coins = new E.CoinField(this.level, this.coinPts);
    this.level.floes = new E.Floes(this.level);
    this.level.entities.push(this.level.coins, this.level.floes);
  }
}
