// 둘레길의 놀이: 서쪽은 바람개비 언덕길, 동쪽은 노래하는 해바라기 터널
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { PATHS, WIND_LIFTS } from '../layout.js';
import { petalLight } from '../model/plants.js';
import { reserve } from '../tools.js';

const TAU = Math.PI * 2;
const { place, merge, paint } = LP;

/** 둘레길의 바깥 구간(마을에서 120m 넘게 떨어진 곳)을 따라 고른 간격의 점과 방향 {x,z,nx,nz} (n은 길 옆쪽) */
function along(pts, from, to, step) {
  const out = [];
  let left = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i];
    const [bx, bz] = pts[i + 1];
    if (Math.min(az, bz) < to || Math.max(az, bz) > from || Math.min(Math.abs(ax), Math.abs(bx)) < 120) continue;
    const l = Math.hypot(bx - ax, bz - az);
    for (; left < l; left += step) {
      const k = left / l;
      out.push({ x: ax + (bx - ax) * k, z: az + (bz - az) * k, nx: -(bz - az) / l, nz: (bx - ax) / l });
    }
    left -= l;
  }
  return out;
}

/** 해바라기 머리: 앞(+Z)을 보는 웃는 얼굴 */
function sunHead(r, face = true) {
  const parts = [];
  for (let i = 0; i < 14; i++) {
    const g = new THREE.IcosahedronGeometry(r * 0.42, 0).scale(1.25, 0.46, 0.2).translate(r * 0.86, 0, 0);
    parts.push(place(paint(g, i % 2 ? 0xffc21f : 0xffd84a, { seed: i, jitter: 0.08 }), { rz: (i / 14) * TAU }));
  }
  const head = [petalLight(merge(parts), 0.6)];
  head.push(place(LP.ico(r * 0.62, 1, 0xa8683a, { top: 0xc98a4c }), { sz: 0.42, z: r * 0.06 }));
  if (face) {
    for (const s of [-1, 1]) {
      head.push(place(LP.ico(r * 0.1, face === true ? 0 : 1, 0x3a2430), { x: s * r * 0.23, y: r * 0.14, z: r * 0.31, sy: 1.35, sz: 0.5 }));
      head.push(place(LP.ico(r * 0.1, 0, 0xff9a8a), { x: s * r * 0.38, y: -r * 0.08, z: r * 0.27, sy: 0.6, sz: 0.4 }));
    }
    head.push(place(paint(new THREE.TorusGeometry(r * 0.2, r * 0.035, 4, 8, Math.PI), 0x3a2430), { y: -r * 0.05, z: r * 0.31, rz: Math.PI }));
  }
  return merge(head);
}

/** 길 위로 고개 숙인 해바라기들. 지나가면 하나씩 고개를 끄덕이며 노래한다 */
export function sunTunnel(b) {
  const spots = along(PATHS.east, 57, 13, 6.4);
  const heads = [];
  const H = 5.7;
  spots.forEach((s, i) => {
    for (const side of [-1, 1]) {
      const x = s.x + s.nx * side * 4.1;
      const z = s.z + s.nz * side * 4.1;
      const y = b.heightAt(x, z);
      const h = H + ((i * 3 + (side > 0 ? 1 : 0)) % 3) * 0.45;
      const lean = 2;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.2, 0),
        new THREE.Vector3(0, h * 0.55, 0),
        new THREE.Vector3(-s.nx * side * lean * 0.45, h * 0.96, -s.nz * side * lean * 0.45),
        new THREE.Vector3(-s.nx * side * lean, h, -s.nz * side * lean),
      ]);
      const stem = paint(new THREE.TubeGeometry(curve, 6, 0.13, 5), 0x58a848, { top: 0x93d163 });
      const leaves = [0.24, 0.44].map((k, j) =>
        place(
          petalLight(paint(new THREE.IcosahedronGeometry(1, 0).scale(1.1, 0.1, 0.45).translate(1, 0, 0), 0x67bf55, { top: 0xb8ea74 }), 0.4),
          { y: h * k, ry: Math.atan2(-s.nz, s.nx) + j * Math.PI, rz: 0.5 },
        ),
      );
      b.add(place(merge([stem, ...leaves]), { x, y, z }), { collide: false });
      reserve(x, z, 0.9);
      // 얼굴은 다가오는 쪽(길 남쪽)과 길 가운데를 함께 내려다본다
      heads.push({
        p: new THREE.Vector3(x - s.nx * side * (lean + 0.1), y + h, z - s.nz * side * (lean + 0.1)),
        ry: Math.atan2(-s.nx * side * 0.8 - s.nz * 0, -s.nz * side * 0.8 + 0.9),
        n: i,
        side,
        nod: 0,
        v: 0,
        sung: false,
        near: false,
      });
    }
  });
  const im = new THREE.InstancedMesh(sunHead(1.5), b.mesh(LP.ico(0.1, 0, 0), 'std').material, heads.length);
  im.castShadow = true;
  // 거리로 숨기려면 물체의 자리가 터널 한가운데여야 한다
  const mid = heads.reduce((a, h) => a.addScaledVector(h.p, 1 / heads.length), new THREE.Vector3());
  im.position.copy(mid);
  heads.forEach((h) => (h.q = h.p.clone().sub(mid)));
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler(0, 0, 0, 'YXZ');
  const s1 = new THREE.Vector3(1, 1, 1);
  heads.forEach((h, i) => im.setMatrixAt(i, m4.compose(h.q, q.setFromEuler(e.set(0.6, h.ry, 0)), s1)));
  const kit = b.toy.kit;
  let sung = 0;
  b.object(
    im,
    (dt, t, game) => {
      const p = game.player.pos;
      heads.forEach((h, i) => {
        const d = Math.hypot(p.x - h.p.x, p.z - h.p.z);
        const near = d < 3.6 && Math.abs(p.y - h.p.y) < 8;
        if (near && !h.near) {
          h.v = 5;
          game.audio.sfx('note', { n: [0, 2, 4, 7, 9, 12, 14, 16][h.n % 8], v: 0.6 });
          game.particles.burst({ pos: h.p, colors: [0xffd84a, 0xfff3b0], count: 10, speed: 3, size: 0.15, life: 1, gravity: -4 });
          if (!h.sung) {
            h.sung = true;
            sung++;
            if (h.side > 0) kit.coins(h.p, 1);
            if (sung === heads.length) {
              game.toast('해바라기 합창 완성!');
              game.audio.sfx('solve');
              kit.coins(p, 8);
              kit.party(h.p, 2);
            }
          }
        }
        h.near = near;
        h.v += (-h.nod * 60 - h.v * 4) * dt;
        h.nod += h.v * dt;
        const look = Math.min(1, Math.max(0, 1 - d / 22));
        const face = Math.atan2(p.x - h.p.x, p.z - h.p.z);
        const turn = Math.atan2(Math.sin(face - h.ry), Math.cos(face - h.ry));
        e.set(0.55 + h.nod * 0.6 + Math.sin(t * 1.3 + i) * 0.05, h.ry + turn * look * 0.7, Math.sin(t * 0.9 + i * 2) * 0.06);
        im.setMatrixAt(i, m4.compose(h.q, q.setFromEuler(e), s1));
      });
      im.instanceMatrix.needsUpdate = true;
    },
    { cull: 105 },
  );
  for (let i = 0; i < spots.length - 1; i += 1) b.coin(spots[i].x, null, spots[i].z);
}

/** 언덕 위에서 온 동네를 굽어보는 대왕 해바라기. 천천히 나를 따라 고개를 돌린다 */
export function sunKing(b, { x, z, h = 13, r = 4.2, ry = 0 }) {
  const y = b.heightAt(x, z) - 0.4;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.6, h * 0.4, 0.2),
    new THREE.Vector3(0, h, 0),
  ]);
  const parts = [paint(new THREE.TubeGeometry(curve, 8, 0.55, 7), 0x4f9f45, { top: 0x93d163 })];
  [0.16, 0.3, 0.46].forEach((k, i) =>
    parts.push(
      place(
        petalLight(paint(new THREE.IcosahedronGeometry(1, 1).scale(3.2, 0.24, 1.3).translate(2.9, 0, 0), 0x5fb84f, { top: 0xb8ea74 }), 0.4),
        { y: h * k, ry: i * 2.3 + 0.6, rz: 0.45 },
      ),
    ),
  );
  b.add(place(merge(parts), { x, y, z }), { collider: LP.cyl(0.6, 0.8, h, 6, 0).translate(x, y, z), far: true });
  reserve(x, z, 4);
  const head = b.mesh(sunHead(r, 'fine'), 'std', true);
  head.position.set(x + Math.sin(ry) * 0.8, y + h, z + Math.cos(ry) * 0.8);
  head.rotation.order = 'YXZ';
  head.rotation.set(0.18, ry, 0);
  b.object(head, (dt, t, game) => {
    const p = game.player.pos;
    const a = Math.atan2(p.x - x, p.z - z);
    const d = Math.atan2(Math.sin(a - ry), Math.cos(a - ry));
    const want = ry + Math.max(-0.8, Math.min(0.8, d));
    head.rotation.y += (want - head.rotation.y) * Math.min(1, dt * 0.8);
    head.rotation.z = Math.sin(t * 0.6) * 0.06;
  });
}

/** 하늘을 가르는 대왕 바람개비. 가까이 갈수록 빨리 돈다 */
export function vaneKing(b, { x, z, h = 12, r = 5, ry = 0 }) {
  const y = b.heightAt(x, z) - 0.3;
  const pole = merge([
    LP.cyl(0.3, 0.62, h, 8, 0xfff1d6, { top: 0xffffff }),
    ...[0.12, 0.34, 0.56, 0.78].map((k) => place(LP.cyl(0.62 - k * 0.32, 0.66 - k * 0.32, h * 0.1, 8, 0xff7f8f), { y: h * k })),
  ]);
  b.add(place(pole, { x, y, z }), { collider: LP.cyl(0.5, 0.7, h, 6, 0).translate(x, y, z), far: true });
  reserve(x, z, 3);
  const colors = [0xff6f7f, 0xffc83d, 0x5fc7f0, 0x86d95a, 0xb08cf5, 0xff9ac4];
  const blades = colors.flatMap((c, i) => {
    const shape = [
      [0, 0],
      [r * 0.98, r * 0.06],
      [r * 0.72, r * 0.42],
      [r * 0.3, r * 0.34],
    ];
    const g = LP.extrude(shape, 0.14, c, { top: 0xffffff, topMix: 0.12 });
    const fold = LP.place(LP.extrude([[0, 0], [r * 0.72, r * 0.42], [r * 0.3, r * 0.34]], 0.1, new THREE.Color(c).multiplyScalar(0.78).getHex()), { z: 0.16 });
    return [place(merge([g, fold]), { rz: (i / colors.length) * TAU, rx: 0 })];
  });
  blades.push(place(LP.ico(r * 0.13, 1, 0xffe066, { top: 0xffffff }), { z: 0.25 }));
  const vane = b.mesh(petalLight(merge(blades), 0.4), 'std', true);
  vane.position.set(x + Math.sin(ry) * 0.7, y + h, z + Math.cos(ry) * 0.7);
  vane.rotation.order = 'YXZ';
  vane.rotation.y = ry;
  let w = 0.5;
  b.object(vane, (dt, t, game) => {
    const p = game.player.pos;
    const near = Math.max(0, 1 - Math.hypot(p.x - x, p.z - z) / 40);
    w += (0.45 + near * 3 - w) * Math.min(1, dt * 1.2);
    vane.rotation.z += w * dt;
  });
}

/** 길가에 늘어선 바람개비와, 바람 기둥을 타고 다음 바람 기둥으로 */
export function windTrail(b) {
  const T = b.toy;
  const list = along(PATHS.west, 46, -18, 5.4).flatMap((s, i) => {
    const side = i % 2 ? 1 : -1;
    return [[s.x + s.nx * side * 3.5, s.z + s.nz * side * 3.5]];
  });
  T.many('pinwheel', list, { h: 2.5, s: 1.25 });
  list.forEach(([x, z]) => reserve(x, z, 0.8));
  const lifts = WIND_LIFTS;
  lifts.forEach(([x, z], i) => {
    b.updraft({ x, z, r: 2.1, h: 9, speed: 10, color: 0xe6fbff });
    reserve(x, z, 2.4);
    const y = b.heightAt(x, z);
    for (let k = 0; k < 2; k++) b.coin(x, y + 3.6 + k * 3.4, z);
    const next = lifts[i + 1];
    if (next) b.coinArc([x, y + 9.5, z - 3], [next[0], b.heightAt(...next) + 6, next[1] + 3], 3, 0.8);
  });
  b.sign({ x: -137.2, z: 41.5, ry: 0.9, text: '바람개비 언덕길. 바람 기둥에서 둥실 떠올라, 다음 기둥까지 날아 봐!' });
}
