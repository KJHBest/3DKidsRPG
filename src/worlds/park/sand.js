// 해적만 모래밭: 조개껍데기, 모래성, 폴짝 뛰어 쿵 하고 파내는 보물 다섯
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { getMat } from '../../gfx/materials.js';
import { COVE } from './layout.js';

const { place, merge, ico, cyl, cone, bevelBox, paint } = LP;
const TAU = Math.PI * 2;
const SPOTS = [
  [-4, -4.5],
  [9.5, -10],
  [-12.5, 0.5],
  [2, 13.5],
  [15, 5.5],
];
const GEMS = [0xff5f7f, 0x5fc8ff, 0xffd34d, 0x7fe08f, 0xc08bff];

/** 가운데에 붉은 X 표가 있는 모래 무더기 */
const mound = () =>
  merge([
    place(ico(1.25, 1, 0xe9bd7c, { top: 0xffe6b4 }), { sy: 0.34 }),
    ...[-1, 1].map((s) => place(bevelBox(1.5, 0.12, 0.32, 0.04, 0xf2566f), { y: 0.4, ry: (s * Math.PI) / 4 })),
  ]);
const gem = () => merge([place(cone(0.52, 0.62, 6, 0xffffff), { rx: Math.PI }), cyl(0.36, 0.52, 0.24, 6, 0xffffff, { top: 0xffffff })]);

function digs(b) {
  const at = SPOTS.map(([dx, dz], i) => {
    const x = COVE.x + dx;
    const z = COVE.z + dz;
    return { x, z, y: b.heightAt(x, z), n: 0, k: 1, up: 0, ry: i * 1.4 };
  });
  const heaps = new THREE.InstancedMesh(mound(), getMat('std'), at.length);
  const gems = new THREE.InstancedMesh(gem(), getMat('softglow'), at.length);
  heaps.receiveShadow = true;
  const g = new THREE.Group();
  g.position.set(COVE.x, COVE.y, COVE.z);
  g.add(heaps, gems);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const v = new THREE.Vector3();
  const s = new THREE.Vector3();
  at.forEach((_, i) => gems.setColorAt(i, new THREE.Color(GEMS[i])));
  let air = 0;
  let found = 0;
  b.object(
    g,
    (dt, t, game) => {
      const p = game.player;
      const fell = air;
      air = p.onGround ? 0 : Math.max(air, p.vel.y < -3 ? 1 : 0);
      at.forEach((d, i) => {
        const r = Math.hypot(p.pos.x - d.x, p.pos.z - d.z);
        if (r < 3.4 && d.n < 2 && p.state === 'play') game.hint('dig', 'X 표시다! 폴짝 뛰어서 쿵, 쿵! 모래를 파 보자.');
        if (r < 1.7 && fell && p.onGround && d.n < 2 && p.state === 'play') {
          d.n++;
          game.audio.sfx('land');
          game.camera.shake = 0.18;
          game.particles.burst({ pos: v.set(d.x, d.y + 0.3, d.z), colors: [0xf3cd8c, 0xffe6b4, 0xd9a866], count: 30, speed: 7, up: 0.8, size: 0.24, gravity: -14, life: 0.9, radius: 0.6 });
          if (d.n === 2) {
            found++;
            b.toy.kit.boot();
            b.toy.kit.coins(v, found === at.length ? 10 : 2);
            game.audio.sfx(found === at.length ? 'win' : 'chest');
            game.toast(found === at.length ? '보물 다섯 개를 모두 찾았어! 꼬마 해적왕!' : `반짝 보석이다! ${found}/${at.length}`);
            game.particles.burst({ pos: v.set(d.x, d.y + 1.4, d.z), colors: [GEMS[i], 0xffffff, 0xffe066], count: 30, speed: 6, size: 0.2, glow: 1.8, life: 1.1, gravity: -5 });
          }
        }
        const want = d.n === 0 ? 1 : d.n === 1 ? 0.55 : 0.12;
        d.k += (want - d.k) * Math.min(1, dt * 12);
        d.up += ((d.n > 1 ? 1 : 0) - d.up) * Math.min(1, dt * 4);
        heaps.setMatrixAt(i, m4.compose(v.set(d.x - COVE.x, d.y - COVE.y - 0.04, d.z - COVE.z), q.setFromAxisAngle(up, d.ry), s.set(1, d.k, 1)));
        gems.setMatrixAt(i, m4.compose(v.set(d.x - COVE.x, d.y - COVE.y - 0.6 + d.up * 2.1 + Math.sin(t * 2 + i) * 0.14 * d.up, d.z - COVE.z), q.setFromAxisAngle(up, t * 1.4 + i), s.setScalar(0.01 + d.up * 1.1)));
      });
      heaps.instanceMatrix.needsUpdate = gems.instanceMatrix.needsUpdate = true;
    },
    { cull: 80 },
  );
}

/** 조개, 불가사리, 자갈 무리: 물결 자국을 따라 드문드문 모여 있다 */
function shells(b) {
  const R = LP.rng(27);
  const fan = (c) => {
    const parts = [];
    for (let i = 0; i < 5; i++) parts.push(place(cone(0.13, 0.62, 4, i % 2 ? 0xffffff : c), { rx: Math.PI / 2 - 0.25, ry: (i - 2) * 0.34, y: 0.12 }));
    return merge(parts);
  };
  const star = (c) => merge(Array.from({ length: 5 }, (_, i) => place(cone(0.16, 0.6, 4, c, { top: 0xffe0b0 }), { rx: Math.PI / 2, ry: (i / 5) * TAU, y: 0.08 })));
  const kinds = [fan(0xff9fb8), fan(0xffc07a), star(0xff7f5f), fan(0xb8a0f0), star(0xf0659a), ico(0.22, 0, 0xd9c7ea)];
  const parts = [];
  for (const [dx, dz] of [
    [-8, -9],
    [6, -4],
    [11, 10],
    [-7, 7],
    [17, -5],
    [-16, -6],
    [0, 5],
  ])
    for (let i = 0; i < 6; i++) {
      const a = R() * TAU;
      const r = 0.6 + R() * 2.4;
      const x = COVE.x + dx + Math.cos(a) * r;
      const z = COVE.z + dz + Math.sin(a) * r;
      parts.push(place(kinds[Math.floor(R() * 6)].clone(), { x, z, y: b.heightAt(x, z), ry: R() * 6, s: R.range(0.7, 1.5) }));
    }
  b.add(merge(parts), { collide: false, cast: false });
}

export function sandPlay(b) {
  digs(b);
  shells(b);
  b.toy.many(
    'crate',
    [
      [COVE.x - 9, COVE.z - 2.6],
      [COVE.x - 10.4, COVE.z - 3.8],
      [COVE.x + 12, COVE.z - 5],
      [COVE.x + 5, COVE.z + 10],
    ],
    { look: 'sandcastle' },
  );
}
