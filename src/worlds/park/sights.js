// 꼬마 기차의 구경거리: 10초마다 하나씩 무지개 문을 지나고, 숲에서는 유령들이 뒤따라온다. 공격 버튼은 뿌우 경적
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { getMat } from '../../gfx/materials.js';
import { ghostGeo } from './mansion.js';

const RAINBOW = [0xff6f8a, 0xffa05c, 0xffd85e, 0x7fd88a, 0x66c0f5, 0xa88bf0];
/** [가까운 자리 x, z, 할 말, 터지는 빛깔] */
const SIGHTS = [
  [-45, 153, '반짝이 문 통과!', [0xffe066, 0xffffff, 0xff9fc8]],
  [-156, 124, '동화 마을이야. 안녕!', [0xff9fc8, 0xffd3e6, 0xffffff]],
  [-151, 38, '고소한 팝콘 냄새!', [0xffe08c, 0xfff6d0, 0xffc84a]],
  [-155, -50, '으스스… 유령이 따라온다!', [0xd9b8ff, 0x8fffe0, 0xffffff]],
  [-90, -151, '유령들아, 잘 가!', [0xffffff, 0xb48cf0, 0xffe27a]],
  [14, -111, '무대에 불꽃이 펑!', [0xff6f8f, 0xffd85e, 0x6fc8ff]],
  [60, -48, '별똥별 산이 보여!', [0xffe27a, 0xd8a0ff, 0xffffff]],
  [44, 72, '첨벙! 바닷바람이다!', [0x9fe6ff, 0xffffff, 0x5fd0e4]],
];

export function trainSights(b, train) {
  const { P } = train.track;
  const gates = SIGHTS.map(([x, z, say, colors]) => {
    let i = 0;
    P.forEach((p, k) => {
      if (Math.hypot(p.x - x, p.z - z) < Math.hypot(P[i].x - x, P[i].z - z)) i = k;
    });
    const n = P[(i + 1) % P.length];
    return { p: P[i].clone(), ry: Math.atan2(n.x - P[i].x, n.z - P[i].z), say, colors, on: false };
  });
  const arch = LP.merge([
    ...RAINBOW.map((c, i) => LP.paint(new THREE.TorusGeometry(4.6 - i * 0.24, 0.15, 4, 11, Math.PI), c, { jitter: 0.02 })),
    ...[-1, 1].map((s) => LP.ico(0.85, 0, 0xffffff).translate(s * 4, 0.3, 0)),
  ]);
  const im = new THREE.InstancedMesh(arch, getMat('softglow'), gates.length);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const one = new THREE.Vector3(1, 1, 1);
  gates.forEach((g, i) => im.setMatrixAt(i, m4.compose(g.p, q.setFromAxisAngle(up, g.ry), one)));
  im.computeBoundingSphere();
  b.object(im, null, {});
  const n = 5;
  const pack = new THREE.InstancedMesh(ghostGeo(0xf3ecff), getMat('std'), n);
  pack.frustumCulled = false;
  pack.visible = false;
  b.scene.add(pack);
  const at = new THREE.Vector3();
  const back = new THREE.Vector3();
  const s = new THREE.Vector3();
  let k = 0;
  let honk = 0;
  b.animate((dt, t, game) => {
    const p = game.player.pos;
    const riding = train.riding;
    honk -= dt;
    if (riding) {
      game.hint('trainhorn', '박치기 버튼을 누르면 뿌우! 경적이 울려.');
      if (game.lastInput?.attack && honk <= 0) {
        honk = 0.7;
        game.audio.sfx('honk');
        game.audio.sfx('whistle');
        game.particles.burst({ pos: at.copy(p).setY(p.y + 2.4), colors: [0xffffff, 0xffe3ee], count: 18, speed: 3, up: 1, size: 0.4, gravity: 3, life: 1.2 });
      }
      for (const g of gates) {
        const near = Math.hypot(p.x - g.p.x, p.z - g.p.z) < 4;
        if (near && !g.on) {
          game.toast(g.say);
          game.audio.sfx('melt');
          for (let i = 0; i < 5; i++) {
            const a = (i / 4) * Math.PI;
            const side = Math.cos(a) * 4.4;
            at.set(g.p.x + Math.cos(g.ry) * side, g.p.y + Math.sin(a) * 4.4, g.p.z - Math.sin(g.ry) * side);
            game.particles.burst({ pos: at, colors: g.colors, count: 16, speed: 6, size: 0.24, glow: 1.7, life: 1.3, gravity: -4 });
          }
        }
        g.on = near;
      }
    }
    const spooky = riding && p.x < -76 && p.z < -52;
    k += ((spooky ? 1 : 0) - k) * Math.min(1, dt * 1.4);
    pack.visible = k > 0.02;
    if (!pack.visible) return;
    const v = game.player.vel;
    const l = Math.hypot(v.x, v.z);
    if (l > 2) back.set(-v.x / l, 0, -v.z / l);
    for (let i = 0; i < n; i++) {
      const row = 3.5 + i * 1.5;
      const wave = Math.sin(t * 2.6 + i * 1.4) * 2.8;
      at.set(p.x + back.x * row - back.z * wave, p.y + 0.4 + Math.sin(t * 3.4 + i) * 0.7 - (1 - k) * 6, p.z + back.z * row + back.x * wave);
      m4.compose(at, q.setFromAxisAngle(up, Math.atan2(-back.x, -back.z) + Math.sin(t * 2 + i) * 0.3), s.setScalar(1.05 * k));
      pack.setMatrixAt(i, m4);
    }
    pack.instanceMatrix.needsUpdate = true;
  });
}
