// 유령 저택 숲: 숨은 유령과 까꿍, 촛대 셋, 빗자루 비행, 큰 유령 타기
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { avenue, facing, groves, lamps, local, railGap } from './decor.js';
import { ghostGeo, mansion, pumpkin } from './mansion.js';
import { boulders, spookyTree } from './trees.js';
import { haunt } from './haunt.js';
import { star } from './shapes.js';
import { FOREST, MANSION, ROADS } from './layout.js';

const { place, merge, cyl, box, bevelBox, ico } = LP;
const [X, Z] = [FOREST.x, FOREST.z];
const HOUSE = { x: MANSION.x, z: MANSION.z - 1, ry: 0.5 };

/** 나무 뒤에 숨은 유령. 다가가면 까꿍 하고 튀어나와 빙글 돈 뒤 코인을 주고 저택으로 놀러 간다 */
class PeekGhost {
  constructor(b, geo, o) {
    this.o = o;
    this.level = b.level;
    this.cull = true;
    this.home = new THREE.Vector3(o.x, b.heightAt(o.x, o.z), o.z);
    this.pos = this.home.clone();
    this.g = new THREE.Group();
    this.m = b.mesh(geo, 'std', true);
    this.g.add(this.m);
    this.g.position.copy(this.home);
    b.level.scene.add(this.g);
    this.t = 0;
    this.up = 0;
  }
  update(dt, t, game) {
    const p = game.player.pos;
    const d = Math.hypot(p.x - this.home.x, p.z - this.home.z);
    if (!this.met && d < 4.6 && Math.abs(p.y - this.home.y) < 4) this.boo(game);
    // 가까이 가면 지도에 나온다
    if (!this.met && d < 24) this.mark ??= { icon: 'npc', label: '숨은 유령' };
    if (this.met) this.t += dt;
    const want = this.met ? 1 : d < 13 ? 0.34 + Math.sin(t * 3) * 0.1 : 0.2;
    this.up += (want - this.up) * (1 - Math.exp(-dt * (this.met ? 9 : 4)));
    const hop = this.met ? Math.abs(Math.sin(this.t * 4)) * Math.max(0, 1.6 - this.t * 0.5) : 0;
    this.m.scale.setScalar(0.4 + 0.75 * this.up);
    this.m.position.y = -1.1 + this.up * 1.5 + hop + Math.sin(t * 2 + this.home.x) * 0.12;
    const face = Math.atan2(p.x - this.home.x, p.z - this.home.z);
    this.m.rotation.y = this.met && this.t < 1.2 ? face + this.t * 10.5 : face + Math.sin(t) * 0.2;
  }
  boo(game) {
    this.met = true;
    this.mark = null;
    game.audio.sfx('pop');
    game.audio.sfx('baby');
    game.toast('까꿍! 유령 친구를 찾았다!');
    game.particles.burst({
      pos: this.home.clone().setY(this.home.y + 1.6),
      colors: [0xffffff, 0xd9b8ff, 0xffe27a],
      count: 26,
      speed: 6,
      glow: 1.8,
    });
    game.giveCoins(3);
    this.level.progress('ghost');
  }
}

/** 저택 둘레를 도는 유령 고리. 촛대가 모두 켜지면 빨리 돌며 춤춘다 */
function ghostRing(b, geo) {
  const n = 7;
  const im = new THREE.InstancedMesh(geo, b.mesh(geo).material, n);
  im.frustumCulled = false;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const s = new THREE.Vector3();
  const v = new THREE.Vector3();
  const y = b.heightAt(HOUSE.x, HOUSE.z);
  const state = { party: 0, a: 0 };
  im.position.set(HOUSE.x, y, HOUSE.z);
  const dance = (dt, t) => {
    state.a += dt * (0.12 + state.party * 0.4);
    for (let i = 0; i < n; i++) {
      const a = state.a + (i / n) * Math.PI * 2;
      const h = 17 + Math.sin(t * 1.3 + i * 2) * 1.6 + state.party * Math.abs(Math.sin(t * 5 + i)) * 1.6;
      v.set(Math.sin(a) * 13, h, Math.cos(a) * 13);
      q.setFromEuler(e.set(0, a + Math.PI / 2, Math.sin(t * 3 + i) * 0.25));
      im.setMatrixAt(i, m.compose(v, q, s.setScalar(1.25 + state.party * 0.35)));
    }
    im.instanceMatrix.needsUpdate = true;
  };
  dance(0, 0);
  b.object(im, dance, { cull: 130 });
  return state;
}

function house(b, story) {
  const M = mansion();
  const at = { ...HOUSE, y: b.heightAt(HOUSE.x, HOUSE.z) - 0.35 };
  b.add(place(M.std, at), { collider: place(M.boxes, at), far: true });
  const dark = b.mesh(place(M.dark, at), 'std', false);
  const glow = b.mesh(place(M.glow, at), 'softglow', false);
  glow.visible = false;
  b.object(dark, null, { cull: 160 });
  b.level.scene.add(glow);
  // 지붕으로 오르는 뒤쪽 상자 계단: 지붕 위에 별조각
  const steps = [
    [-13, 3, 1.6],
    [-13.4, -0.6, 3.6],
    [-14.8, -3.7, 5.3],
    [-15.2, -7.3, 6.9],
  ];
  for (const [x, z, h] of steps) {
    const [wx, wz] = local(HOUSE, x, z);
    b.prop(
      merge([bevelBox(3.2, h, 3.2, 0.12, 0x7a68b8, { top: 0xd9c4f2 }), box(3.4, 0.3, 3.4, 0xe8d4f6).translate(0, h - 0.3, 0)]),
      { x: wx, z: wz, y: at.y, ry: HOUSE.ry },
    );
  }
  const deck = merge([
    bevelBox(7.6, 0.4, 5, 0.1, 0xe8d4f6),
    ...[-3.4, 3.4].flatMap((x) => [-2.1, 2.1].map((z) => cyl(0.16, 0.2, 8.6, 5, 0x6f64a8).translate(x, -8.4, z))),
  ]);
  const [dx, dz] = local(HOUSE, -9.2, -6.6);
  b.prop(deck, { x: dx, y: at.y + 8, z: dz, ry: HOUSE.ry });
  b.star(dx, at.y + 9.7, dz);

  // 촛대 셋: 불로 켠다
  let lit = 0;
  const party = ghostRing(b, ghostGeo(0xf3ecff));
  const one = {
    id: 'candle',
    pos: new THREE.Vector3(at.x, at.y, at.z),
    signal(game) {
      lit++;
      story.candles = lit;
      if (lit < 3) return game.toast(`촛대 ${lit}개! ${3 - lit}개만 더 켜자!`);
      glow.visible = true;
      dark.visible = false;
      party.party = 1;
      b.level.scene.remove(dark);
      story.light('fire', game);
    },
  };
  b.entity(one);
  for (const [x, z] of [
    [-6.4, 13],
    [0, 16.5],
    [6.4, 13],
  ]) {
    const [wx, wz] = local(HOUSE, x, z);
    b.brazier({ x: wx, z: wz, link: 'candle', color: 0x8d78c8 });
  }
  const [lx, lz] = local(HOUSE, 12, 11);
  story.lamp('fire', { x: lx, z: lz });
}

/** 쇠창살 울타리와 대문 */
function gate(b) {
  const y = b.heightAt(-100, -62);
  const pillar = merge([bevelBox(1.8, 5.4, 1.8, 0.12, 0x7a68b8), box(2.3, 0.5, 2.3, 0xe8d4f6).translate(0, 5.4, 0)]);
  const P = pumpkin(1.15);
  for (const s of [-1, 1]) {
    b.prop(pillar, { x: -100 + s * 6, z: -61 });
    b.add(place(P.std.clone(), { x: -100 + s * 6, y: y + 5.8, z: -61 }), { collide: false });
    b.add(place(P.glow.clone(), { x: -100 + s * 6, y: y + 5.8, z: -61 }), { mat: 'glow', collide: false, cast: false });
    for (let i = 0; i < 6; i++) {
      const x = -100 + s * (8.2 + i * 2.1);
      const z = -61 - i * i * 0.12;
      b.prop(
        merge([
          box(2.1, 0.16, 0.16, 0x4a3f94).translate(0, 2.2, 0),
          box(2.1, 0.16, 0.16, 0x4a3f94).translate(0, 0.7, 0),
          ...[-0.7, 0, 0.7].map((k) =>
            merge([cyl(0.09, 0.09, 2.9, 4, 0x4a3f94).translate(k, 0, 0), LP.cone(0.2, 0.5, 4, 0xb48cf0).translate(k, 2.8, 0)]),
          ),
        ]),
        { x, z, ry: s * i * 0.12 },
      );
    }
  }
  b.add(place(merge([LP.paint(new THREE.TorusGeometry(6, 0.24, 5, 18, Math.PI), 0x5b4aa8)]), { x: -100, y: y + 5.6, z: -61 }), {
    collide: false,
  });
}

export function buildForest(b, story) {
  const T = b.toy;
  house(b, story);
  gate(b);
  b.elementCoin('fire', ...at3(b, -100, -79));
  b.elementCoin('fire', ...at3(b, ...local(HOUSE, 0, 21)));

  // 큰 유령 등을 타고 숲 한 바퀴
  b.ride.rail({
    id: 'ghostride',
    label: '둥실 유령 타기',
    car: () => ({ lead: ghostGeo(0xffffff, 2.3).translate(0, -1.4, 0), seat: [0, 2.7, 0], gap: 3, upright: true, sway: 0.3 }),
    line: 'none',
    mode: 'loop',
    cars: 1,
    speed: 7,
    coins: 14,
    quest: 'ride',
    path: [
      [-87, null, -99, { stop: '유령역', side: 'left' }],
      [-80, 8, -88],
      [-86, 12, -72],
      [-108, 13, -70],
      [-134, 13, -80],
      [-147, 17, -100],
      [-146, 23, -126],
      [-126, 27, -138],
      [-106, 22, -128],
      [-94, 12, -114],
    ],
  });

  const spook = [
    spookyTree({ h: 9, seed: 3 }),
    spookyTree({ h: 12, seed: 9, leaf: 0x5f6fc4, top: 0xa8c4ff }),
    spookyTree({ h: 7, seed: 14, leaf: 0xb06ac8, top: 0xf0b8f4 }),
  ];
  const R = LP.rng(31);
  const spots = spook.map(() => []);
  for (const [cx, cz, r, n] of [
    [-150, -78, 9, 5],
    [-138, -64, 9, 5],
    [-76, -72, 9, 5],
    [-72, -94, 9, 5],
    [-86, -132, 11, 6],
    [-108, -142, 10, 5],
    [-148, -138, 9, 5],
    [-120, -66, 6, 3],
    [-84, -118, 5, 2],
  ]) {
    for (let i = 0; i < n; i++) {
      const a = R() * 6.28;
      const q = Math.sqrt(R()) * r;
      const p = { x: cx + Math.cos(a) * q, z: cz + Math.sin(a) * q, ry: R() * 6.28, s: R.range(0.7, 1.25) };
      if (Math.hypot(p.x - HOUSE.x, p.z - HOUSE.z) < 19 || railGap(b, p.x, p.z) < 4) continue;
      spots[i % 3].push(p);
      b.level.physics.addWall(new THREE.CylinderGeometry(0.5, 0.6, 5, 6).translate(p.x, b.heightAt(p.x, p.z) + 2.5, p.z));
    }
  }
  spook.forEach((g, i) => b.scatter(g, spots[i], { cast: true }));
  b.scatter(
    boulders({ s: 1.5, seed: 4 }),
    [
      [-140, -84],
      [-92, -116],
      [-78, -82],
      [-118, -140],
      [-96, -72],
    ].map(([x, z], i) => ({ x, z, ry: i, s: 0.8 + (i % 3) * 0.4 })),
    { cast: true },
  );

  // 큰 비석과 호박밭
  const P = pumpkin(1);
  const patch = [
    [-88, -84, 1.7],
    [-85.4, -81.6, 1],
    [-86, -87, 0.8],
    [-140, -98, 2.2],
    [-143, -95, 1.1],
    [-112, -72, 1.2],
    [-93, -124, 1.5],
    [-104, -129, 2],
    // 돌길을 밝히는 호박 등
    [-92.2, -68.6, 0.75],
    [-101.4, -73, 0.7],
    [-95, -80.6, 0.75],
    [-103.6, -87.6, 0.7],
    [-111.4, -82.6, 0.75],
  ];
  b.scatter(
    P.std,
    patch.map(([x, z, s], i) => ({ x, z, s, ry: facing([x, z], [X, Z]) + (i % 2) * 0.3 })),
    { cast: true },
  );
  b.scatter(
    P.glow,
    patch.map(([x, z, s], i) => ({ x, z, s, ry: facing([x, z], [X, Z]) + (i % 2) * 0.3 })),
    { mat: 'glow' },
  );
  for (const [x, z, s] of patch)
    b.level.physics.addWall(new THREE.CylinderGeometry(s, s, s * 1.4, 8).translate(x, b.heightAt(x, z) + s * 0.6, z));

  const geo = ghostGeo();
  haunt(b, geo);
  for (const [x, z] of [
    [-141.5, -100.5],
    [-88, -88],
    [-117, -68.5],
    [-78, -99],
    [-106, -132],
    [-150, -121],
  ])
    b.entity(new PeekGhost(b, geo, { x, z }));

  const br = b.ride.vehicle({
    id: 'broom',
    kind: 'broom',
    x: -116,
    z: -84,
    ry: 0.8,
    zone: { x: -119, z: -105, r: 45 },
    ceil: 15,
    quest: 'car',
  });
  T.ringRace({
    x: -122,
    z: -79,
    ry: 1,
    title: '빗자루 고리 비행',
    quest: 'game',
    r: 3.4,
    time: 42,
    rings: [
      [-128, 6.5, -86],
      [-140, 9, -92],
      [-148, 11, -106],
      [-146, 10, -124],
      [-130, 9, -136],
      [-110, 9, -134],
      [-96, 8, -120],
      [-90, 7, -104],
      [-98, 6, -88],
    ],
  });
  T.memory({ x: -122.5, z: -96.5, ry: 0.3, title: '비석 따라 밟기', need: 3, quest: 'game' });
  b.ride.swing({ id: 'treeswing', quest: 'ride', label: '삐걱 그네', x: -91.5, z: -68, ry: 1.2, color: 0x7a68b8, trim: 0xe8d4f6 });
  T.many(
    'crate',
    [
      [-96.4, -84],
      [-95, -83],
      [-106, -80.5],
      [-107.4, -81],
    ],
    { look: 'pumpkin' },
  );
  T.crate({ x: -95.7, z: -83.6, y: b.heightAt(-95.7, -83.6) + 1.05, look: 'pumpkin' });
  T.many(
    'lantern',
    [
      [-124.6, -90],
      [-97.4, -93],
      [-101, -108.6],
    ],
    { group: 'spook', any: true, coins: 6, glow: 0x8fffe0 },
  );
  T.warp({ a: { x: -139, z: -128, ry: 0.6 }, b: { x: 34, z: -78, ry: -1.4 }, look: 'pot', glow: 0xb48cf0 });
  T.baby({ x: local(HOUSE, 2, -11)[0], z: local(HOUSE, 2, -11)[1], color: 0xb79bff, hat: 2 });
  T.critter({ x: -100, z: -112, kind: 'mouse', color: 0xb79bff });
  T.poke({
    x: -80,
    z: -106,
    geo: merge([
      bevelBox(1.7, 2.3, 0.6, 0.2, 0xa99ad0),
      ico(0.85, 1, 0xa99ad0).scale(1, 0.8, 0.36).translate(0, 2.2, 0),
      star(0.4, 0.16, 0x7dffe0).translate(0, 1.7, 0.34),
    ]),
    react: 'sway',
    sfx: 'drum',
    coins: 2,
  });
  b.npc({
    x: -90.6,
    z: -74,
    ry: -0.6,
    name: '꼬마 마녀',
    color: 'grape',
    lines: ['저택 촛대가 셋 다 꺼졌어. 불로 켜 줘!', '빗자루를 타면 하늘 고리를 지날 수 있어.', '저택 뒤뜰에서 삐약 소리가 났어!'],
  });
  b.sign({ x: -92.4, z: -64.4, text: '숨은 유령에게 까꿍 해 봐!', icon: 'npc' });
  b.chest({ x: -149, z: -111, ry: 1.4, coins: 12 });
  b.heart(-80, null, -124);
  avenue(b, ROADS[11].pts, { every: 11, off: 5, color: 0x5b4aa8, skip: (x, z) => (z < -14 && z > -56) || z > -5 });
  avenue(b, ROADS[12].pts, { every: 13, off: 4.8, color: 0x5b4aa8, skip: (x) => x < -84 });
  lamps(
    b,
    [
      [-91.4, -86, 1],
      [-94, -109.6, 2],
      [-109.6, -76, 0],
    ].map(([x, z, ry]) => ({ x, z, ry })),
    0x5b4aa8,
  );
  groves(
    b,
    'flower2',
    [
      [-108, -76, 8, 7],
      [-92, -108, 8, 7],
      [-134, -90, 8, 7],
    ],
    { gap: 1.6, scale: [0.7, 1.3] },
  );
  return br;
}
const at3 = (b, x, z) => [x, null, z];
