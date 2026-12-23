// 놀이기구를 타는 동안 벌어지는 볼거리: 고래 길의 아기 고래·등불·구름 뚫기, 별 기차의 다리·등대·문어 구름, 별똥별 열차의 고리 카메라
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { patch } from '../../gfx/materials.js';
import { mesh } from '../../world/entities.js';
import { frame } from '../../world/rides/track.js';
import { V, clamp } from '../../world/toys/kit.js';
import { RAINBOW, blob, softCloud, starGeo, tube } from './shapes.js';
import { whaleBody, whaleFin, whaleTail } from './whales.js';

const { merge, place, cyl, cone, ico, torus, bevelBox } = LP;
const F = frame();
const UP = V(0, 1, 0);

/** 길에서 (x,z)에 가장 가까운 거리 s */
function near(track, x, z) {
  let best = 0;
  let d = Infinity;
  for (let s = 0; s <= track.len; s += 1) {
    track.at(s, F);
    const q = Math.hypot(F.p.x - x, F.p.z - z);
    if (q < d) [d, best] = [q, s];
  }
  return best;
}
/** 길 위 s 자리의 배치값: 앞이 +Z */
function pose(track, s) {
  track.at(s, F);
  return { x: F.p.x, y: F.p.y, z: F.p.z, ry: Math.atan2(F.t.x, F.t.z) };
}

// ───────────────── 하늘 고래 ─────────────────
const BABY = [
  [0xff8fb8, 0xffd0e2],
  [0x3fd8c0, 0xb8fff0],
  [0xffb03c, 0xffe8a0],
];
class WhaleShow {
  constructor(b, ride) {
    const tr = ride.track;
    this.cull = false;
    this.pos = V(0, 40, -190);
    this.ride = ride;
    this.lamps = b.treeLamps;
    this.dive = near(tr, -98, -180);
    this.tree = near(tr, 0, -214);
    // 아기 고래가 함께 뛰는 두 구간
    this.play = [
      [near(tr, 70, -92) + 4, near(tr, 40, -196)],
      [this.dive + 16, near(tr, -160, -96)],
    ];
    this.babies = BABY.map(([back, back2]) => {
      const m = mesh(
        merge([
          whaleBody({ back, back2 }),
          whaleTail(back).translate(0, 3.5, -8.8),
          whaleFin(back).translate(2.9, 2, 2.4),
          whaleFin(back).rotateY(Math.PI).translate(-2.9, 2, 2.4),
        ]),
        'softglow', // 그늘진 뒷모습도 색이 또렷하게
        false,
      );
      m.scale.setScalar(0.3);
      m.visible = false;
      b.scene.add(m);
      return { m, k: 0 };
    });
    // 뚫고 지나갈 큰 구름과, 나오자마자 보이는 무지개
    const c = pose(tr, this.dive);
    b.add(place(merge([softCloud({ r: 8.5, n: 7, seed: 31 }), softCloud({ r: 5.5, n: 5, seed: 8, detail: 1 }).translate(6, 3, 5)]), { ...c, y: c.y - 1 }), { mat: 'cloud', far: true, collide: false });
    const at = pose(tr, this.dive + 20);
    const at2 = pose(tr, this.dive + 27);
    const arch = (r) => merge(RAINBOW.map((col, i) => LP.paint(new THREE.TorusGeometry(r - i * 0.95, 0.5, 6, 36, Math.PI), col, { jitter: 0 })));
    b.add(merge([place(arch(23), { ...at, y: at.y - 6 }), place(arch(19), { ...at2, y: at2.y - 6 })]), { mat: 'softglow', far: true, collide: false, cast: false });
    this._coins(b, tr);
  }
  /** 코인 줄이 양옆으로 살랑살랑 휘어져서 고래가 헤엄치는 느낌이 난다 */
  _coins(b, tr) {
    const y = this.ride.carDef.seat[1] + 0.8;
    const n = 30;
    for (let i = 0; i < n; i++) {
      tr.at(tr.len * LP.lerp(0.08, 0.93, i / (n - 1)), F);
      const side = Math.sin(i * 0.9) * 1.3;
      b.coin(F.p.x + F.x.x * side, F.p.y + y + Math.cos(i * 0.9) * 0.3, F.p.z + F.x.z * side);
    }
  }
  update(dt, t, game) {
    const r = this.ride;
    const on = !!r.m && r.phase === 'ride';
    const dir = r.dir ?? 1;
    const tr = r.track;
    this.babies.forEach((q, i) => {
      const show = on && this.play.some(([a, c]) => r.s > a && r.s < c);
      q.k = clamp(q.k + (show ? dt * 1.2 : -dt * 1.6));
      q.m.visible = q.k > 0.01;
      if (!q.m.visible) return;
      const s = clamp(r.s + dir * (4 + i * 5), 0, tr.len);
      tr.at(s, F);
      const ph = t * 1.9 + i * 2.1;
      const side = (i % 2 ? -1 : 1) * (6.4 + i * 0.5) * dir;
      const y = Math.sin(ph) * 2.9 + 0.4;
      q.m.position.copy(F.p).addScaledVector(F.x, side).add(_v.set(0, y, 0));
      q.m.rotation.set(-Math.cos(ph) * 0.65, Math.atan2(F.t.x * dir, F.t.z * dir), Math.sin(ph * 0.5) * 0.3, 'YXZ');
      q.m.scale.setScalar(0.4 * LP.smooth(0, 1, q.k));
      const low = Math.sin(ph) < -0.85;
      if (low && !q.low) {
        game.particles.burst({ pos: q.m.position, colors: [0xffffff, 0xcfe4ff, BABY[i][1]], count: 26, speed: 6, up: 1.2, size: 0.5, gravity: -7, life: 1 });
        game.audio.sfx(i ? 'splash' : 'squeak');
      }
      q.low = low;
    });
    if (!on) {
      this.last = null;
      return;
    }
    if (Math.abs(r.s - this.tree) < 24) this.lamps?.pass(game);
    const was = this.last ?? r.s;
    this.last = r.s;
    const cross = (s) => (was - s) * (r.s - s) < 0;
    if (cross(this.dive - dir * 6)) {
      game.audio.sfx('splash_big');
      game.renderer.flash?.(0xffffff, 0.55);
      this._spray(game, 70);
    }
    if (cross(this.dive + dir * 9)) {
      game.audio.sfx('splash_big');
      this._spray(game, 90);
      game.toast('푸하! 구름을 뚫고 나왔다!');
      game.player.model.emote?.('wheee');
      for (let i = 0; i < 6; i++) game.after(0.15 + i * 0.12, () => game.audio.sfx('note', { n: i * 2 }));
    }
  }
  _spray(game, count) {
    game.particles.burst({ pos: this.ride.lead.position, colors: [0xffffff, 0xe6ecff, 0xffe0ea], count, radius: 4, speed: 10, up: 0.9, size: 0.7, gravity: -6, life: 1.3 });
  }
}
const _v = V();
export const whaleShow = (b, ride) => b.entity(new WhaleShow(b, ride));

// ───────────────── 별 기차 ─────────────────
/** 별 기차가 지나가는 볼거리 셋: 별 등불 다리, 등대 섬, 커다란 문어 구름의 입 */
export function trainSights(b, tr) {
  // 다리: 구름 기둥 둘 위에 걸린 무지개 돌다리
  const B = pose(tr, near(tr, 168, 94));
  const span = [];
  for (let i = -5; i <= 5; i++) {
    const y = 7.6 - (i * i) * 0.09;
    span.push(place(bevelBox(1.75, 0.8, 3.2, 0.12, i % 2 ? 0xfff0d8 : 0xffd9c8), { x: i * 1.66, y, rz: -i * 0.035 }));
    if (i % 2) for (const s of [-1, 1]) span.push(place(cyl(0.1, 0.13, 1.1, 5, 0xffcf5e), { x: i * 1.66, y: y + 0.8, z: s * 1.4 }));
  }
  for (const s of [-1, 1]) span.push(cyl(1.5, 2.1, 11, 9, 0xfff0d8, { jitter: 0.06 }).translate(s * 8.4, -5.8, 0), cyl(1.8, 1.8, 0.5, 9, 0xff9f8a).translate(s * 8.4, 4.9, 0));
  b.add(place(merge(span), B), { far: true, collide: false });
  b.add(place(merge([-1, 1].map((s) => softCloud({ r: 4.4, n: 5, seed: 5 + s, detail: 1 }).translate(s * 8.4, -8, 0))), B), { mat: 'cloud', far: true, collide: false });
  // 등대: 작은 바위섬 위
  const L = pose(tr, near(tr, 183, 34));
  const [lx, lz] = [L.x + Math.cos(L.ry) * 11, L.z - Math.sin(L.ry) * 11];
  const at = { x: Math.max(lx, L.x + 10.5), y: L.y - 3.5, z: lz };
  const tower = [
    place(LP.rock(5.4, 0x9a8ad8, { seed: 6 }), { y: -4.4, sy: 1.15 }),
    cyl(4.2, 4.8, 0.9, 11, 0x7fdca8, { jitter: 0.06 }),
    ...[0, 1, 2, 3].map((i) => cyl(1.75 - i * 0.2, 1.95 - i * 0.2, 2.3, 12, i % 2 ? 0xffffff : 0xff7f7a).translate(0, 0.9 + i * 2.3, 0)),
    cyl(1.7, 1.5, 0.35, 12, 0xffcf5e).translate(0, 10.1, 0),
    cone(1.45, 1.7, 12, 0xff7f7a).translate(0, 12.2, 0),
    place(starGeo(0.6, 0.25, 0xffe27a), { y: 14.5 }),
  ];
  b.add(place(merge(tower), at), { far: true, collide: false });
  const lamp = b.mesh(merge([cyl(1, 1, 1.75, 10, 0xfff0a0).translate(0, 10.45, 0), ...[-1, 1].map((s) => cone(1.6, 8, 10, 0xffe9a0).rotateZ((s * Math.PI) / 2).translate(s * 4.6, 11.3, 0))].slice(0, 1)), 'glow', false);
  lamp.position.set(at.x, at.y, at.z);
  b.object(lamp, (dt, t) => lamp.scale.set(1 + Math.sin(t * 3) * 0.06, 1, 1 + Math.sin(t * 3) * 0.06));
  // 문어 구름: 동그란 입속으로 기차가 쏙 들어간다
  const O = pose(tr, near(tr, 181, 8));
  const skin = 0xe88ad0;
  const top = { top: 0xffd0ea, topMix: 0.9 };
  const arms = Array.from({ length: 7 }, (_, i) => {
    const a = (i / 6) * Math.PI + Math.PI;
    const [x, y] = [Math.cos(a) * 5.4, Math.sin(a) * 3.4];
    const c = Math.sign(Math.cos(a)) || 1;
    return tube(
      [
        [x, y + 1, 0],
        [x * 1.35, y - 3, 2.5],
        [x * 1.5 + c, y - 7 - (i % 2) * 2, 1],
        [x * 1.5 + c * 3, y - 7.6 - (i % 2) * 2, 3.4],
      ],
      1.0,
      skin,
      { n: 8, sides: 6, ...top },
    );
  });
  const octo = [
    torus(5.3, 1.7, 8, 18, skin, top).translate(0, 1.4, 0),
    torus(4.2, 0.55, 5, 18, 0xffb0c8).translate(0, 1.4, 1.5),
    torus(4.2, 0.55, 5, 18, 0xffb0c8).translate(0, 1.4, -1.5),
    blob(7.6, 0, 11.6, 0, skin, { detail: 2, sy: 0.92, rough: 0.03, ...top }),
    ...[-1, 1].flatMap((z) =>
      [-1, 1].flatMap((s) => [
        ico(1.5, 1, 0xffffff).translate(s * 2.7, 10.4, z * 6.2),
        ico(0.95, 1, 0x3a2a78).translate(s * 2.6, 10.3, z * 7.1),
        ico(0.32, 0, 0xffffff).translate(s * 2.3, 10.8, z * 7.8),
        place(ico(0.9, 1, 0xff8fb0), { x: s * 4.9, y: 8.6, z: z * 5.1, sz: 0.4 }),
      ]),
    ),
    ...arms,
  ];
  b.add(place(merge(octo), O), { far: true, collide: false });
  b.add(place(merge([-1, 1].map((s) => softCloud({ r: 6, n: 6, seed: 14 + s, detail: 1 }).translate(s * 7.5, -10, 0))), O), { mat: 'cloud', far: true, collide: false });
}

// ───────────────── 별똥별 열차 ─────────────────
let track = null;
/** 카메라와 슬라임 사이에서도 점무늬로 흐려지지 않는 재질: 고리 안에서 레일이 화면을 지저분하게 덮지 않는다 */
const solidMat = () => (track ??= patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { fade: false }));

/** 고리 0.5초 앞에서 열차 바로 뒤로 바짝 붙어 함께 구른다. 꼭대기에서 별이 터진다 */
export function loopCam(ride) {
  ride.g.traverse((m) => {
    if (m.isMesh && !m.isInstancedMesh && m.parent === ride.g && m.geometry.attributes.position.count > 3000) m.material = solidMat();
  });
  const look = ride.look;
  const pos = V();
  const aim = V();
  const up = V(0, 1, 0);
  let cine = null;
  let top = false;
  const drop = (c) => {
    if (c.cine === cine && cine) cine.time = cine.t; // 부드럽게 원래 카메라로
    cine = null;
    c.cam.up.copy(UP);
  };
  ride.look = function (dt, t, game) {
    look.call(this, dt, t, game);
    const c = game.camera;
    if (!this.m || this.phase !== 'ride') {
      if (cine) drop(c);
      return;
    }
    const tr = this.track;
    const s = this.s;
    const ahead = this.sp * 0.5;
    let inside = false;
    for (let k = -7; k <= ahead; k += 1.5) {
      tr.at(s + k, F);
      if (F.loop > 0.05) inside = true;
    }
    tr.at(s, F);
    if (F.loop > 0.9 && F.u.y < -0.93 && !top) {
      top = true;
      game.audio.sfx('win');
      game.player.model.emote?.('wheee');
      game.toast('빙그르르! 거꾸로다!');
      for (const col of [0xffe27a, 0xff9fd0, 0x9fe8ff]) game.particles.burst({ pos: this.lead.position, colors: [col, 0xffffff], count: 40, speed: 11, size: 0.34, gravity: -2, life: 1.3, glow: 2 });
    } else if (F.u.y > 0.5) top = false;
    if (!inside) {
      if (cine) drop(c);
      return;
    }
    // 열차 뒤, 고리 안쪽. 구르는 정도는 60%만 따라가 어지럽지 않게
    const see = F.p.clone().addScaledVector(F.u, 1.5).addScaledVector(F.t, 1.6);
    const roll = UP.clone().multiplyScalar(0.4).addScaledVector(F.u, 0.6);
    // 고리는 둥그니까 뒤로 곧게 물러나면 레일 밖으로 나간다. 길을 따라 뒤로 물러난다
    tr.at(s - 6.2, F);
    const want = _v.copy(F.p).addScaledVector(F.u, 3.7);
    if (roll.lengthSq() < 0.04) roll.copy(F.u);
    roll.normalize();
    if (!cine || c.cine !== cine) {
      if (c.cine) return;
      pos.copy(want);
      aim.copy(see);
      up.copy(UP);
      c.cinematic({ pos, look: aim, time: 99 });
      cine = c.cine;
      cine.time = 99;
    }
    // 처음 0.5초에 다 붙도록 연출 시계를 앞당긴다
    cine.t += dt * 1.2;
    const k = Math.min(1, dt * 9);
    pos.lerp(want, k);
    aim.lerp(see, Math.min(1, dt * 14));
    up.lerp(roll, Math.min(1, dt * 10)).normalize();
    c.cam.up.copy(up);
  };
}
