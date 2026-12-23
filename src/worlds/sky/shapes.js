// 여러 섬이 함께 쓰는 모양: 부드러운 구름, 별 가로등, 솜사탕 나무, 별집, 울타리, 화분
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { starGeo } from '../../world/entities.js';

const { place, paint, merge, cyl, ico, box, bevelBox, roughen } = LP;
export const TAU = Math.PI * 2;
export const RAINBOW = [0xff7a86, 0xffb45c, 0xffe574, 0x86e08c, 0x74c4ff, 0xb79bff];
export { starGeo };

/** 뭉툭한 덩어리. sy: 세로로 누르기 */
export const blob = (r, x, y, z, color, o = {}) =>
  paint(
    roughen(new THREE.IcosahedronGeometry(r, o.detail ?? 1), r * (o.rough ?? 0.06), o.seed ?? 1)
      .scale(1, o.sy ?? 1, 1)
      .translate(x, y, z),
    color,
    { jitter: 0.03, ...o },
  );
/** 회전체. pts: [[반지름, 높이], ...] 아래에서 위로 */
export const lathe = (pts, seg, color, o) =>
  paint(
    new THREE.LatheGeometry(
      pts.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)),
      seg,
    ),
    color,
    o,
  );
/** 점들을 잇는 굽은 관 */
export const tube = (pts, r, color, o = {}) =>
  paint(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(
        pts.map((p) => new THREE.Vector3(...p)),
        !!o.closed,
      ),
      o.n ?? pts.length * 4,
      r,
      o.sides ?? 6,
      !!o.closed,
    ),
    color,
    o,
  );

/**
 * 공 여러 개를 합친 구름. balls: [{x,y,z,r}], 다른 공 속에 묻힌 면은 버려서 삼각형을 아낀다.
 * 꼭짓점마다 아래는 푸르고 위는 밝게 칠한다. 재질 'cloud'와 함께 쓴다. floor: 이 높이에서 바닥을 자른다
 */
export function ballCloud(balls, { light = 0xfff2e6, dark = 0x8f9be0, floor = -Infinity, detail = 2, squash = 0.9 } = {}) {
  const pos = [];
  const col = [];
  const lo = new THREE.Color(dark);
  const hi = new THREE.Color(light);
  const c = new THREE.Color();
  const yTop = Math.max(...balls.map((q) => q.y + q.r * squash));
  const yLow = Math.max(floor, Math.min(...balls.map((q) => q.y - q.r * squash)));
  const buried = (x, y, z, own) =>
    balls.some((q) => q !== own && ((x - q.x) / q.r) ** 2 + ((y - q.y) / (q.r * squash)) ** 2 + ((z - q.z) / q.r) ** 2 < 0.93);
  for (const q of balls) {
    const g = new THREE.IcosahedronGeometry(1, detail);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i += 3) {
      const v = [0, 1, 2].map((k) => [p.getX(i + k), p.getY(i + k), p.getZ(i + k)]);
      const w = v.map(([x, y, z]) => [q.x + x * q.r, Math.max(floor, q.y + y * q.r * squash), q.z + z * q.r]);
      if (w.every((a) => buried(...a, q)) || w.every((a) => a[1] <= floor)) continue;
      for (let k = 0; k < 3; k++) {
        const tall = (w[k][1] - yLow) / (yTop - yLow || 1);
        c.copy(lo).lerp(hi, LP.smooth(-0.1, 1.0, v[k][1] * 0.42 + v[k][0] * 0.16 + v[k][2] * 0.14 + 0.18 + tall * 0.42));
        pos.push(...w[k]);
        col.push(c.r, c.g, c.b);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
/** 옆으로 길쭉한 뭉게구름. flat이면 바닥을 납작하게 자른다 */
export function softCloud({ r = 3, n = 5, seed = 1, light, dark, flat = false, spread = 1, detail } = {}) {
  const R = LP.rng(seed);
  const balls = [];
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? (i / (n - 1)) * 2 - 1 : 0;
    balls.push({
      x: t * r * 1.25 * spread,
      y: R.range(-0.05, 0.3) * r * (1 - Math.abs(t)),
      z: R.range(-0.35, 0.35) * r,
      r: r * (1 - Math.abs(t) * 0.42) * R.range(0.8, 1.1),
    });
  }
  return ballCloud(balls, { light, dark, detail, floor: flat ? -r * 0.25 : -r * 0.6 });
}
/** 하늘로 솟은 구름 탑 */
export function cumulus({ r = 30, h = 90, seed = 1, light = 0xffeadb, dark = 0x8a96e0 } = {}) {
  const R = LP.rng(seed);
  const balls = [];
  const levels = 5;
  for (let i = 0; i < levels; i++) {
    const t = i / (levels - 1);
    const wide = r * (1 - t ** 1.6 * 0.72);
    const n = Math.round(LP.lerp(6, 3, t));
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU + i * 0.9 + R() * 0.5;
      balls.push({
        x: Math.cos(a) * wide * 0.72,
        y: t * h + R.range(-0.05, 0.05) * h,
        z: Math.sin(a) * wide * 0.55,
        r: wide * R.range(0.46, 0.68),
      });
    }
  }
  balls.push({ x: r * 0.1, y: h * 1.08, z: 0, r: r * 0.3 });
  return ballCloud(balls, { light, dark, floor: 0 });
}

/** 별 가로등. 불 켜진 별은 glow 재질로 따로 */
export const lampPost = (h = 3.4, color = 0x3d4a9a) =>
  merge([
    cyl(0.32, 0.42, 0.24, 8, 0xffd36a),
    cyl(0.07, 0.11, h, 6, color),
    tube(
      [
        [0, h - 0.1, 0],
        [0, h + 0.35, 0],
        [0.35, h + 0.45, 0],
        [0.55, h + 0.1, 0],
      ],
      0.05,
      color,
      { n: 8, sides: 5 },
    ),
  ]);
export const lampStar = (h = 3.4, color = 0xffe27a) => place(starGeo(0.36, 0.16, color), { x: 0.55, y: h - 0.25 });
/** 별 가로등 무리를 세운다 (인스턴싱) */
export function lampRow(b, pts, { h = 3.4, color, star } = {}) {
  const at = pts.map(([x, z, ry = 0]) => ({ x, z, ry }));
  b.scatter(lampPost(h, color), at, { cast: true, far: 92 });
  b.scatter(lampStar(h, star), at, { mat: 'softglow', far: 112 });
}

/** 솜사탕 나무: 감아 올린 솜뭉치. 색을 바꿔 섬마다 다르게 */
export function puffTree({ h = 5, r = 1.6, color = 0x6fd8b4, top = 0xd8ffe8, trunk = 0x6a4a78, seed = 1, n = 6 } = {}) {
  const R = LP.rng(seed);
  const parts = [place(cyl(r * 0.12, r * 0.2, h * 0.72, 6, trunk, { seed }), { rz: R.range(-0.05, 0.05) })];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const a = i * 2.25 + seed;
    const d = r * 0.55 * (1 - t * 0.85);
    const q = r * (0.8 - t * 0.4) * R.range(0.92, 1.08);
    parts.push(
      blob(q, Math.cos(a) * d, h * 0.62 + t * h * 0.46, Math.sin(a) * d, color, { top, topMix: 0.8, sy: 0.82, seed: seed + i }),
    );
  }
  return merge(parts);
}
/** 나무를 심는다: 모양 몇 개를 돌려 쓰고, 부딪히는 것은 줄기만. list: [[x,z,크기(기본1),모양번호?]] */
export function plant(b, geos, list, { r = 0.45, far = 125 } = {}) {
  const groups = geos.map(() => []);
  list.forEach(([x, z, s = 1, k], i) => {
    const y = b.heightAt(x, z);
    if (y == null) return;
    groups[(k ?? i) % geos.length].push({ x, y: y - 0.15, z, s, ry: i * 1.7 });
    b.level.physics.addWall(new THREE.CylinderGeometry(r * s, r * s, 3.5, 7).translate(x, y + 1.7, z));
  });
  geos.forEach((g, i) => b.scatter(g, groups[i], { cast: true, far }));
}

/** 별 마을 집 (문은 +Z). 지붕은 끝이 말린 고깔 */
export function starHouse({
  r = 2.6,
  h = 3,
  wall = 0xfff0d8,
  roof = 0xff7f7a,
  trim = 0xffd36a,
  door = 0x5a4a9a,
  seed = 1,
  curl = 1,
} = {}) {
  const parts = [
    lathe(
      [
        [r * 1.08, 0],
        [r * 1.02, 0.35],
        [r * 0.94, h * 0.6],
        [r * 0.98, h],
      ],
      12,
      wall,
      { jitter: 0.04, seed },
    ),
    cyl(r * 1.14, r * 1.2, 0.35, 12, trim),
  ];
  const n = 6;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const q = (r * 1.42 * (1 - t)) ** 1.0;
    parts.push(
      place(cyl(Math.max(0.05, q * (1 - (1 / (n - i)) * 0.92)), q, h * 0.36, 10, roof, { jitter: 0.06, seed: i }), {
        x: curl * t * t * r * 0.55,
        y: h * 0.94 + i * h * 0.33,
        rz: -curl * t * 0.32,
      }),
    );
  }
  parts.push(place(starGeo(0.5, 0.22, 0xffe27a), { x: curl * r * 0.78, y: h * 3.0 }));
  parts.push(
    place(
      merge([bevelBox(1.3, 1.9, 0.3, 0.12, door), ico(0.1, 0, 0xffe27a).translate(0.4, 0.95, 0.2), box(1.6, 0.2, 0.8, trim)]),
      { z: r * 0.98 },
    ),
  );
  for (const s of [-1, 1]) {
    parts.push(
      place(
        merge([cyl(0.46, 0.46, 0.2, 10, trim).rotateX(Math.PI / 2), cyl(0.34, 0.34, 0.26, 10, 0x8fe0ff).rotateX(Math.PI / 2)]),
        { x: Math.sin(s * 0.75) * r * 0.97, y: h * 0.56, z: Math.cos(s * 0.75) * r * 0.97, ry: s * 0.75 },
      ),
    );
  }
  return merge(parts);
}
/** 집을 세우고 둥근 벽만 부딪히게 한다 */
export function house(b, x, z, ry, o = {}) {
  const r = o.r ?? 2.6;
  b.prop(starHouse(o), { x, z, ry, dy: -0.1 }, { collide: false });
  const y = b.heightAt(x, z) ?? 0;
  b.level.physics.addStatic(
    new THREE.CylinderGeometry(r * 1.05, r * 1.12, (o.h ?? 3) + 1, 10).translate(x, y + (o.h ?? 3) / 2, z),
  );
  b.level.physics.addStatic(new THREE.ConeGeometry(r * 1.4, (o.h ?? 3) * 1.6, 10).translate(x, y + (o.h ?? 3) * 1.75, z));
}

/** 별꽃 방석: 낮은 풀 둔덕에 별꽃이 소복이 핀 화단 한 덩이 */
export function starFlowers({ n = 9, r = 1.3, colors = [0xffe27a, 0xff9fb8, 0xffffff], stem = 0x3fa890, seed = 1 } = {}) {
  const R = LP.rng(seed);
  const parts = [0, 1, 2].map((i) =>
    blob(r * (0.72 - i * 0.1), Math.cos(i * 2.2 + seed) * r * 0.48, -0.05, Math.sin(i * 2.2 + seed) * r * 0.48, stem, {
      sy: 0.4,
      seed: seed + i,
      rough: 0.03,
    }),
  );
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU * 2.4;
    const d = Math.sqrt((i + 0.6) / n) * r * 1.05;
    const h = 0.5 * r * (1.05 - (d / r) ** 2 * 0.62) * 0.55 + 0.1;
    const f = place(flatStar(R.range(0.24, 0.36) * (0.7 + r * 0.25), R.pick(colors), 0.13), {
      rx: -Math.PI / 2 + 0.5 * (d / r) + 0.12,
    });
    parts.push(place(f, { x: Math.cos(a) * d, y: h, z: Math.sin(a) * d, ry: Math.PI / 2 - a }));
  }
  return merge(parts);
}
/** 납작한 별 (면 20개) */
export function flatStar(r = 0.3, color = 0xffdf6e, d = r * 0.35) {
  const v = [];
  const at = (i) => {
    const a = (i / 10) * TAU + Math.PI / 2;
    const k = i % 2 ? r * 0.5 : r;
    return [Math.cos(a) * k, Math.sin(a) * k, 0];
  };
  for (let i = 0; i < 10; i++) v.push(0, 0, d, ...at(i), ...at(i + 1), 0, 0, -d, ...at(i + 1), ...at(i));
  return paint(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3)), color, {
    jitter: 0.08,
  });
}
/** 바닥에 까는 큰 별 판 (윗면 y=0.0, 두께 d) */
export const starSlab = (r, d, color, o) => LP.extrude(starPoints(r, 0.56), d, color, o).rotateX(-Math.PI / 2);
export const starPoints = (r, inner = 0.52, n = 5) =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = (i / (n * 2)) * TAU + Math.PI / 2;
    const k = i % 2 ? r * inner : r;
    return [Math.cos(a) * k, Math.sin(a) * k];
  });
/** 소용돌이 막대사탕 (앞면 +Z) */
export function lollipop({ h = 4, r = 1.1, c1 = 0xff86a0, c2 = 0xfff3e2, arms = 4, twist = 2.6 } = {}) {
  const disc = () => {
    const n = arms * 6;
    const g = new THREE.RingGeometry(0.001, r, n, 6);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const d = Math.hypot(p.getX(i), p.getY(i));
      const a = Math.atan2(p.getY(i), p.getX(i)) + (d / r) * twist;
      p.setXYZ(i, Math.cos(a) * d, Math.sin(a) * d, 0);
    }
    const out = paint(g, c1, { jitter: 0.015 });
    const col = out.attributes.color;
    const c = new THREE.Color(c2);
    for (let i = 0; i < col.count; i++) if (Math.floor((Math.floor(i / 6) % n) / 3) % 2) col.setXYZ(i, c.r, c.g, c.b);
    return out;
  };
  const head = [
    disc().translate(0, 0, r * 0.16),
    disc()
      .rotateY(Math.PI)
      .translate(0, 0, -r * 0.16),
    paint(new THREE.TorusGeometry(r, r * 0.17, 6, 22), c1),
  ];
  return merge([cyl(r * 0.08, r * 0.1, h, 6, 0xfff7ee), ...head.map((g) => g.translate(0, h + r * 0.75, 0))]);
}
/** 도넛 (구멍 축 = +Z). 앞쪽 절반이 아이싱 */
export function donut({ R = 3, t = 1, icing = 0xff8fa8, dough = 0xe0a566, seed = 1 } = {}) {
  const rnd = LP.rng(seed);
  const g = new THREE.TorusGeometry(R, t, 8, 22).toNonIndexed();
  const base = paint(g, dough, { jitter: 0.05 });
  const p = base.attributes.position;
  const col = base.attributes.color;
  const c = new THREE.Color(icing);
  for (let i = 0; i < p.count; i += 3) {
    const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3;
    const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
    const z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
    if (z > Math.sin(Math.atan2(y, x) * 7) * t * 0.2 - t * 0.1) for (let q = 0; q < 3; q++) col.setXYZ(i + q, c.r, c.g, c.b);
  }
  const parts = [base];
  for (let i = 0; i < 20; i++) {
    const a = rnd() * TAU;
    const e = rnd.range(0.5, 2.6);
    const k = R + Math.cos(e) * t * 1.02;
    parts.push(
      place(box(0.1 * t, 0.36 * t, 0.12 * t, rnd.pick([0xfff3b0, 0x8fe8ff, 0xffffff, 0x9df0b4])), {
        x: Math.cos(a) * k,
        y: Math.sin(a) * k,
        z: Math.sin(e) * t,
        rz: rnd() * 6,
      }),
    );
  }
  return merge(parts);
}
/** 풍차·깃발처럼 도는 작은 장식을 놓는다 */
export function spinning(b, geo, at, speed = 1, axis = 'z', mat = 'std') {
  const m = b.mesh(geo, mat);
  m.position.set(at.x, at.y, at.z);
  m.rotation.set(at.rx ?? 0, at.ry ?? 0, at.rz ?? 0, 'YXZ');
  const a0 = m.rotation[axis];
  return b.object(m, (dt, t, g, o) => (o.rotation[axis] = a0 + t * speed), { cull: at.cull ?? 150 });
}
