// 큰 용 비행의 볼거리: 불꽃 고리, 물 뿜는 고래, 나란히 나는 아기 용 셋
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { babyDragon } from '../models/creatures.js';
import { group } from '../place.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** 불꽃 고리. ride.track 의 path 번호 자리에 진행 방향을 보고 선다 */
export function fireHoops(b, ride, at) {
  const { track } = ride;
  const n = track.P.length;
  const hoops = at.map((s) => {
    const i = Math.round(s / track.ds) % n;
    const [p, q] = [track.P[(i - 2 + n) % n], track.P[(i + 2) % n]];
    const ring = LP.merge([
      LP.torus(3.9, 0.3, 6, 20, 0xff8a2c, { top: 0xffe07a, topMix: 0.7 }),
      ...Array.from({ length: 10 }, (_, k) => {
        const a = (k / 10) * Math.PI * 2;
        return LP.place(LP.cone(0.42, 1.3, 5, 0xffb03c, { top: 0xfff2b0 }), { x: Math.cos(a) * 4.3, y: Math.sin(a) * 4.3, rz: a - Math.PI / 2 });
      }),
    ]);
    const m = b.mesh(ring, 'glow', false);
    m.position.copy(track.P[i]).y += 1.6;
    m.lookAt(q.x + m.position.x - p.x, q.y + m.position.y - p.y, q.z + m.position.z - p.z);
    b.object(m, (dt, t) => m.scale.setScalar(1 + Math.sin(t * 5 + s) * 0.04), { cull: 190 });
    return s;
  });
  return hoops;
}

/** 바다에서 떠올라 물을 뿜는 고래 */
export function whale(b, x, z, ry) {
  const body = LP.merge([
    LP.paint(LP.roughen(new THREE.IcosahedronGeometry(1, 2), 0.03).scale(3.6, 2.7, 6), 0x3f6fc0, { top: 0x8fb8f0, topMix: 0.6 }),
    LP.place(LP.paint(new THREE.IcosahedronGeometry(1, 1).scale(3, 1.6, 4.6), 0xe4f0ff), { y: -1.1, z: 1.2 }),
    ...[-1, 1].flatMap((s) => [
      LP.place(LP.ico(0.42, 1, 0x1f2a4c), { x: s * 2.8, y: 0.5, z: 3.7 }),
      LP.place(LP.ico(0.15, 0, 0xffffff), { x: s * 3.05, y: 0.72, z: 3.95 }),
      LP.place(LP.ico(0.5, 1, 0xff9fb8), { x: s * 2.9, y: -0.3, z: 3.9, sx: 0.4 }),
      LP.place(LP.bevelBox(3.4, 0.4, 1.5, 0.2, 0x3f6fc0), { x: s * 4, y: -0.8, z: 0.6, rz: -s * 0.4, ry: s * 0.4 }),
      LP.place(LP.bevelBox(2.8, 0.35, 1.7, 0.2, 0x5f8fd8), { x: s * 1.5, y: 1.9, z: -7.2, ry: s * 0.5, rx: 0.4 }),
    ]),
    LP.place(LP.cone(1.5, 4.4, 7, 0x3f6fc0).rotateX(-Math.PI / 2 + 0.35), { y: 0.5, z: -4 }),
  ]);
  const m = b.mesh(body);
  m.rotation.order = 'YXZ';
  m.position.set(x, 0, z);
  let wet = 0;
  b.object(
    m,
    (dt, t, game) => {
      const k = Math.sin(t * 0.8);
      m.position.y = -0.2 + k * 0.9;
      m.rotation.set(-0.12 + Math.cos(t * 0.8) * 0.1, ry, Math.sin(t * 0.5) * 0.05);
      // 물기둥: 3초마다 1.6초씩
      if (t % 3 > 1.6 || (wet -= dt) > 0) return;
      wet = 0.05;
      const pos = V(x + Math.sin(ry) * 1.5, m.position.y + 3, z + Math.cos(ry) * 1.5);
      game.particles.burst({ pos, colors: [0xffffff, 0xaeeaff, 0x8fe3ff], count: 7, speed: 13, up: 0.96, radius: 0.4, size: 0.5, gravity: -13, life: 1.7, glow: 1.2 });
    },
    { cull: 210 },
  );
  return m;
}

/** 비행하는 동안 양옆에서 나란히 날며 재롱을 부리는 아기 용 셋. from~to: 함께 나는 구간(m) */
export function escort(b, ride, from, to) {
  const looks = [
    [0xff8fb0, 0xffe6cc, 6, 1.4, 5],
    [0xffc850, 0xfff4d0, -6.4, 0.4, 3],
    [0xb77ad8, 0xffdfe6, 1, 5, 9],
  ];
  const pets = looks.map(([color, belly, side, up, ahead], i) => {
    const d = babyDragon(color, belly);
    const g = group(b, [d.body]);
    const wings = [1, -1].map((s) => {
      const hinge = new THREE.Group();
      const m = b.mesh(d.wing);
      hinge.position.set(s * 0.6, 0.5, -0.1);
      hinge.scale.x = s;
      hinge.add(m);
      g.add(hinge);
      return m;
    });
    g.scale.setScalar(1.05);
    g.rotation.order = 'YXZ';
    g.visible = false;
    b.scene.add(g);
    return { g, wings, side, up, ahead, i };
  });
  const len = ride.track.len;
  b.animate((dt, t) => {
    const s = ride.s % len;
    const on = !!ride.m && s > from && s < to;
    // 구간 끝에서는 뒤로 처지며 손을 흔들듯 물러난다
    const k = on ? LP.smooth(from, from + 26, s) * LP.smooth(to, to - 26, s) : 0;
    for (const { g, wings, side, up, ahead, i } of pets) {
      g.visible = on;
      if (!on) continue;
      const P = ride.track.P;
      const at = Math.round((s + ahead) / ride.track.ds) % P.length;
      const [p, q] = [P[at], P[(at + 3) % P.length]];
      const yaw = Math.atan2(q.x - p.x, q.z - p.z);
      const off = side + Math.sin(t * 1.3 + i * 2) * 1.3 + Math.sign(side) * (1 - k) * 26;
      g.position.set(p.x + Math.cos(yaw) * off, p.y + up + Math.sin(t * 2 + i) * 0.7 + (1 - k) * 9, p.z - Math.sin(yaw) * off);
      // 가끔 옆으로 한 바퀴 구른다
      const roll = (t * 0.35 + i / 3) % 1;
      g.rotation.set(-Math.atan2(q.y - p.y, 1.5) * 0.6, yaw, roll < 0.14 ? (roll / 0.14) * Math.PI * 2 : 0);
      wings.forEach((w) => (w.rotation.z = Math.sin(t * 9 + i) * 0.62 + 0.15));
    }
  });
}
