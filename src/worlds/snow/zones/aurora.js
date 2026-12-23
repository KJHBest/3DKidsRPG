// 오로라 언덕: 빛 북을 울리면 하늘의 오로라가 그 색으로 물든다. 회전 그네와 무지개 미끄럼틀
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import * as L from '../layout.js';
import { frostTree } from '../models/trees.js';
import { iceArch, iceLamp, shardCluster } from '../models/ice.js';
import { floorFlake } from '../models/deco.js';
import { deco, put } from '../place.js';
import { snowSprites } from '../life.js';
import { closer, yawTo } from '../../desert/play.js';
import { curtain } from '../backdrop.js';

const { x: X, z: Z, y: Y } = L.AURORA;
const PALETTES = [
  { name: '민트빛', lo: 0x4df5c4, hi: 0x3fa8ff, drum: 0x4fd8b0 },
  { name: '딸기빛', lo: 0xff7ac0, hi: 0xb45cff, drum: 0xff7ab8 },
  { name: '노을빛', lo: 0xffc04a, hi: 0xff5f7e, drum: 0xffb03a },
];

/** 하늘의 장막들을 고른 색으로 천천히 물들이고, 언덕에서 빛기둥을 쏘아 올린다 */
class AuroraPainter {
  constructor(b, curtains) {
    this.list = curtains.map((u) => ({ u, k: u.uK.value }));
    this.lo = new THREE.Color(0x5cf5cc);
    this.hi = new THREE.Color(0xb06bff);
    this.glow = 0;
    const beam = LP.paint(new THREE.CylinderGeometry(5, 1.2, 90, 14, 1, true).translate(0, 45, 0), 0xffffff, {
      jitter: 0,
    });
    this.mat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    this.beam = new THREE.Mesh(beam, this.mat);
    this.beam.position.set(X, Y, Z);
    this.beam.renderOrder = 4;
    b.object(this.beam);
    b.entity(this);
  }
  paint(p, game, at) {
    this.lo.set(p.lo);
    this.hi.set(p.hi);
    this.mat.color.set(p.lo);
    this.beam.position.set(at.x, at.y, at.z);
    this.glow = 1;
    this.busy = 6;
    if (this.last !== p) game.toast(`하늘이 ${p.name}으로 물들어!`);
    this.last = p;
    game.particles.burst({
      pos: at,
      colors: [p.lo, p.hi, 0xffffff],
      count: 40,
      speed: 12,
      up: 0.95,
      size: 0.3,
      life: 1.6,
      gravity: -5,
      glow: 1.6,
    });
  }
  update(dt) {
    this.glow = Math.max(0, this.glow - dt * 0.45);
    this.mat.opacity = this.glow * 0.5;
    this.beam.visible = this.glow > 0.01;
    if (!(this.busy > 0)) return;
    this.busy -= dt;
    const k = Math.min(1, dt * 1.6);
    for (const { u, k: base } of this.list) {
      u.uLo.value.lerp(this.lo, k);
      u.uHi.value.lerp(this.hi, k);
      u.uK.value += (base * (1.15 + this.glow) - u.uK.value) * k;
    }
  }
}
export function aurora(b, sky) {
  const T = b.toy;
  const mine = curtain(b, { x: X + 4, y: Y + 9, z: Z - 34, w: 150, h: 46, seed: 2, k: 0.9 });
  const painter = new AuroraPainter(b, [...sky, mine]);
  PALETTES.forEach((p, i) => {
    const a = 0.9 + i * 0.62;
    T.drum({
      x: X + Math.cos(a) * 15,
      z: Z + Math.sin(a) * 15,
      s: 1.35,
      color: p.drum,
      trim: 0xffffff,
      n: i * 3,
      need: 1,
      coins: 5,
      quest: 'aurora',
      hint: '빛 북이야! 위에서 콩 뛰면 하늘 색이 바뀐대.',
      mark: { icon: 'game', label: '빛 북' },
      onBeat: (game, toy) => {
        toy.found = true; // 지도: 이미 울린 북
        painter.paint(p, game, toy.aim);
      },
    });
  });
  const swings = b.ride.swingRide({
    id: 'swings',
    label: '오로라 회전 그네',
    x: X - 1,
    z: Z - 6,
    ry: 0,
    colors: [0x6fe0c4, 0xb79bff],
    trim: 0xffffff,
    quest: 'ride',
  });
  // 남서쪽: 바다 건너 고래 푸우와 얼음 궁전이 한눈에 보이게
  closer(swings, { wide: 3.5, dist: 15, pitch: 0.12, yaw: yawTo([X, Z], [0, -108]), k: 0.55, lift: 1.2 });
  b.ride.slide({
    id: 'rainbow',
    label: '무지개 미끄럼틀',
    style: 'rainbow',
    color: 0x9f8fe8,
    trim: 0xffffff,
    path: L.downhill([[X - 17, Z + 3], [X - 26, Z + 1], [X - 38, Z - 4], [X - 50, Z - 2], [X - 56, Z + 9], [X - 58, Z + 18]], Y + 0.6, 1, 0.8), // prettier-ignore
    coins: 10,
  });
  deco(b, floorFlake(5, 0x8fe0d4), { x: X - 1, z: Z - 6, dy: 0.05 }, { cast: false });
  put(b, iceArch(13, 9, 9), { x: 131.5, z: -152.5, y: Y - 0.8, ry: 0.785 }, { far: true });
  for (const [x, z, h, s] of [[X + 19, Z - 6, 9, 1], [X + 14, Z - 15, 13, 2], [X - 15, Z - 16, 11, 3], [X - 20, Z - 8, 6, 4]]) put(b, shardCluster(h, 7, s, 0x4fb8c4, 0xd8fff2), { x, z, dy: -1 }, { far: true }); // prettier-ignore
  const tree = [5, 6.5].map((h, i) => frostTree(h, i + 7));
  [[92, -146], [100, -121], [118, -119], [140, -128], [146, -152], [84, -168], [96, -186], [128, -186]].forEach(([x, z], i) => put(b, tree[i % 2], { x, z, ry: i, s: 1.2, dy: -0.3 })); // prettier-ignore
  for (let i = 0; i < 6; i++) {
    const a = L.along(L.AURORA_TRAIL, 0.3 + i * 0.8, i % 2 ? 4 : -4);
    put(b, iceLamp(2.4), { x: a.x, z: a.z });
  }
  for (let i = 0; i < 16; i++) {
    const a = L.along(L.AURORA_TRAIL, 0.2 + i * 0.29);
    b.coin(a.x, null, a.z);
  }
  T.photoSpot({ x: X - 13, z: Z - 10, ry: 0.9 });
  T.many(
    'bush',
    [
      [78, -142],
      [72, -138],
      [136, -140],
      [88, -176],
      [140, -166],
    ],
    { color: 0x5fb8b0, top: 0xf0fffa, berry: 0xffd34d },
  );
  T.many(
    'crate',
    [
      [X + 8, Z + 17],
      [72, -152],
      [73.4, -152.6],
    ],
    { look: 'crystal', color: 0x6fe0c4 },
  );
  T.many(
    'critter',
    [
      [90, -172],
      [118, -166],
    ],
    { kind: 'bunny', color: 0xffffff },
  );
  T.spinner({ x: 82, z: -140, kind: 'bar' });
  b.npc({
    x: X - 3,
    z: Z + 14,
    name: '달무리',
    color: 'grape',
    ry: 0.2,
    outfit: { hat: 'wizard' },
    lines: ['여긴 하늘에 색칠하는 언덕이야.', '빛 북 셋을 콩콩 울려 봐. 오로라가 대답할걸?'],
  });
  b.checkpoint({ x: 78, z: -147, r: 8, name: '오로라 언덕' });
  b.heart(X + 9, null, Z + 5);
  b.chest({ x: X + 15, z: Z - 9, ry: -1, coins: 12 });
  b.enemy({ x: 110, z: -128, range: 3, color: 0x4fb8a8 });
  snowSprites(
    b,
    [
      [X + 6, Z - 14, 3],
      [X - 14, Z + 2, 3],
    ],
    0xc8fff0,
  );
}
