// 바다의 움직임: 뛰어오르는 고래와 물고기, 밀려오는 모래 물결
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import * as P from './props.js';
import { SEA } from './layout.js';

const { C, tris } = P;

/** 먼 사구에서 포물선으로 뛰어오르는 슬라임 고래 */
export function whale(b, { x, y, z, span = 46, s = 1.6 }) {
  const m = b.mesh(P.sandWhale(), 'std', false);
  m.scale.setScalar(s);
  b.object(m, (dt, t, g) => {
    const k = (t * 0.085 + 0.42) % 1,
      a = k * 2 - 0.5,
      up = Math.sin(a * Math.PI);
    m.visible = a > -0.06 && a < 1.06;
    if (!m.visible) return;
    m.position.set(x + (a - 0.5) * span, y - 9 + up * 26, z - (a - 0.5) * span * 0.5);
    m.rotation.set(-Math.cos(a * Math.PI) * 0.95, Math.PI / 2 + 0.46, 0, 'YXZ');
    if ((a < 0.12 || a > 0.88) && Math.random() < dt * 40)
      g.particles.burst({
        pos: m.position,
        colors: [C.sandHi, C.sand],
        count: 3,
        radius: 5,
        speed: 9,
        size: 0.7,
        life: 1.4,
        up: 0.7,
      });
  });
}
/** 물 위로 뛰어오르는 물고기 */
export function leapingFish(b, spots, y) {
  spots.forEach(([x, z, dir, color], i) => {
    const m = b.mesh(P.fish(color));
    m.scale.setScalar(1.5);
    m.userData.cull = 80;
    let wet = true;
    b.object(m, (dt, t, g) => {
      const k = ((t * 0.42 + i * 0.37) % 1) * 2.4,
        a = k - 0.4;
      m.visible = a > 0 && a < 1;
      if (m.visible === wet) {
        wet = !wet;
        if (m.position.distanceTo(g.player.pos) < 40)
          g.particles.burst({
            pos: new THREE.Vector3(
              x + Math.sin(dir) * (a > 0.5 ? 4 : 0),
              y + 0.1,
              z + Math.cos(dir) * (a > 0.5 ? 4 : 0),
            ),
            colors: [0xffffff, 0x9ff0ea],
            count: 8,
            speed: 3.5,
            up: 0.8,
            size: 0.12,
          });
      }
      m.position.set(x + Math.sin(dir) * a * 4, y - 0.3 + Math.sin(a * Math.PI) * 2.3, z + Math.cos(dir) * a * 4);
      m.rotation.set(-Math.cos(a * Math.PI) * 1.1, dir, Math.sin(t * 20) * 0.1, 'YXZ');
    });
  });
}

/** 모래 바다: 초승달 물마루가 천천히 밀려오며 솟았다 가라앉는다(부딪히지 않는 장식) */
/** 물가에서 4m 넘게 들어온 모래 바다인가 */
const inSea = (x, z) => x < 163 && z < 160 && SEA.some(([cx, cz, rx, rz]) => Math.hypot((x - cx) / (rx - 4), (z - cz) / (rz - 4)) < 1); // prettier-ignore
export function sandSea(b, { x, z, r, y }) {
  // 앞은 가파르고 뒤는 길게 눕는 초승달 물마루
  const back = [];
  const foam = [];
  const n = 9;
  const ring = (k) => {
    const u = (k / n) * 2 - 1;
    const a = u * 1.15;
    const h = 1.15 * (1 - u * u) ** 0.8;
    const at = (q, y) => [Math.sin(a) * q * 1.25, y, Math.cos(a) * q - 3.4];
    const w = 1 - u * u;
    return {
      foot: at(4.6 + 0.25 * w, 0),
      lip: at(4.6 + 0.35 * w, h),
      top: at(4.6 - 0.35 * w, h * 0.98),
      tail: at(4.6 - 2.9 * w, 0),
    };
  };
  for (let k = 0; k < n; k++) {
    const p = ring(k);
    const q = ring(k + 1);
    foam.push(p.foot, q.foot, q.lip, p.foot, q.lip, p.lip, p.lip, q.lip, q.top, p.lip, q.top, p.top);
    back.push(p.top, q.top, q.tail, p.top, q.tail, p.tail);
  }
  const geo = LP.merge([tris(back, 0x5fa6dc), tris(foam, 0xfff6ea)]);
  const spots = b
    .randomPoints([x - r, z - r, x + r, z + r], 20, {
      seed: 41,
      minDist: 8,
      ok: (px, pz) => inSea(px, pz) && Math.hypot(px - 146, pz - 132) > 11,
    })
    .map((p, i) => ({ ...p, ph: i * 1.7, s: 0.6 + (i % 5) * 0.14 }));
  const im = new THREE.InstancedMesh(geo, b.mesh(geo, 'std', false).material, spots.length);
  im.receiveShadow = true;
  im.frustumCulled = false;
  const d = new THREE.Object3D();
  const flow = (t) => {
    spots.forEach((p, i) => {
      const k = (t * 0.09 + p.ph) % 1;
      const up = Math.sin(k * Math.PI);
      d.position.set(p.x - 1.5 + k * 3, y - 0.75 + up * 0.72, p.z + 5 - k * 10);
      d.rotation.y = 0.28 + Math.sin(p.ph) * 0.18;
      d.scale.set(p.s, 0.7 + up * 0.5, p.s);
      d.updateMatrix();
      im.setMatrixAt(i, d.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
  };
  flow(0);
  im.computeBoundingSphere();
  b.object(im, (dt, t) => flow(t), { cull: 110 });
}
