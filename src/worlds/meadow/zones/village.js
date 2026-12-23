// 풍차 마을: 모든 길이 모이는 광장. 꽃 회전목마, 장터, 버섯집 지붕의 별
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import * as Houses from '../model/buildings.js';
import * as Decor from '../model/decor.js';
import * as Plants from '../model/plants.js';
import * as Town from '../model/town.js';
import { orbitCam } from '../play/ridecam.js';
import { PAL } from '../model/shape.js';
import { blooms, put, reserve, trees, tulipRows } from '../tools.js';

const PLAZA = { x: 0, z: 58 };

export function buildVillage(b) {
  const T = b.toy;
  b.zone({ id: 'village', name: '풍차 마을', x: PLAZA.x, z: PLAZA.z, r: 42, icon: 'home', color: 0xff9d95 });
  reserve(0, 58, 14);
  fountain(b);
  houses(b);
  starHouse(b);
  market(b);
  const carousel = b.ride.carousel({
    id: 'carousel',
    label: '꽃 회전목마',
    x: -27,
    z: 47,
    ry: Math.PI / 2 - 0.5,
    animals: ['bunny', 'swan', 'horse', 'unicorn'],
    colors: [0xff9db0, 0xfff1d6],
    trim: 0xffd45c,
    floor: 0xffe3cf,
    quest: 'ride',
    // 지붕 밑, 내 동물 바로 바깥에서 함께 돈다
    cam: { focus: null, dist: 5.8, pitch: 0.1, rate: 4 },
  });
  orbitCam(b, carousel, 1, 0.3);
  reserve(-27, 47, 9.5);
  T.xylophone({ x: 15, z: 75.5, ry: 0.25 });
  reserve(15, 75.5, 6);
  T.bell({ x: -9.5, z: 72.5, ry: 0.5 });
  T.nest({ x: -15.5, z: 75.5, ry: 0.7 });
  reserve(-13, 74, 5);
  T.many(
    'crate',
    [
      [9.8, 45.4],
      [11, 45],
      [10.2, 43.8],
    ],
    { look: 'barrel' },
  );
  T.many('pot', [
    [-9, 41.8],
    [-10.2, 42.4],
    [-9.8, 41],
  ]);
  T.many(
    'critter',
    [
      [-20, 69],
      [6, 66],
    ],
    { kind: 'chick' },
  );
  T.ball({ x: -4, z: 70, look: 'beach' });
  T.lever({ x: 31, z: 57.5, link: 'mill', repeat: true, hint: '손잡이를 콩! 풍차가 더 빨리 돌 거야.' });
  lamps(b);
  people(b);
  trees(b, [
    [-40, 60, 0, 1.6],
    [-14, 32, 2, 1.7],
    [14, 31, 0, 1.5],
    [40, 71, 2, 1.8],
    [26, 88, 1, 1.9],
    [-44, 44, 2, 1.7],
    [12, 94, 2, 1.5],
  ]);
  blooms(b, [
    [-7.5, 30, 3.6, 0, 0],
    [7.6, 29.5, 4.2, 1, -0.2],
    [-6.5, 88, 3.4, 3, 0.4],
    [36, 78, 4, 2, -0.6],
    [-42, 72, 4.4, 1, 0.8],
  ]);
  tulipRows(b, [-20, 86, -8, 94], { seed: 9, colors: [0xffc22e, 0xff5548, 0xf4ead8] });
  tulipRows(b, [22, 28, 38, 34], { seed: 10, colors: [0xff7fa0, 0xf4ead8, 0xa97cf0] });
  b.coinRing(0, null, 58, 6.6, 9);
  b.coinLine([0, 40], [2, 20], 7);
  b.coinLine([18, 60], [40, 69], 5);
  b.coinLine([-16, 64], [-44, 69], 6);
}

function fountain(b) {
  const { stone, water } = Town.fountain();
  const y = b.heightAt(0, 58);
  b.add(LP.place(stone, { x: 0, y, z: 58 }));
  const m = b.mesh(water, 'softglow', false);
  m.position.set(0, y, 58);
  b.object(
    m,
    (dt, t, game) => {
      m.position.y = y + Math.sin(t * 2.2) * 0.03;
      if (Math.hypot(game.player.pos.x, game.player.pos.z - 58) > 60) return;
      if (Math.random() < dt * 34)
        game.particles.burst({
          pos: new THREE.Vector3(0, y + 4.5, 58),
          colors: [0xffffff, 0xa8efff],
          count: 2,
          speed: 2.6,
          up: 1.1,
          size: 0.15,
          gravity: -9,
          life: 1,
        });
    },
    { cull: 90 },
  );
  b.coin(0, y + 5.7, 58);
}

function houses(b) {
  const solid = (geo, at, keep) => put(b, geo, at, { keep });
  solid(Houses.cottage({ seed: 1 }), { x: -17, z: 31, ry: 0.55, s: 1.25 }, 6);
  solid(
    Houses.cottage({ w: 5.6, d: 4.6, seed: 2, wall: 0xffe3cf, door: 0xe9836f }),
    { x: 25, z: 70, ry: -2.1, s: 1.2 },
    5.5,
  );
  solid(
    Houses.cottage({ w: 5.2, d: 4.4, seed: 4, wall: 0xe4f0e0, door: 0x7fb6d8 }),
    { x: -31, z: 77, ry: 2.4, s: 1.15 },
    5,
  );
  solid(
    Houses.mushroomHouse({ r: 3.4, h: 3, cap: 0xffbd5c, capTop: 0xffe19a, seed: 5 }),
    { x: 14, z: 88, ry: 3.5, s: 1.1 },
    5,
  );
  solid(
    Houses.mushroomHouse({ r: 2.4, h: 2.1, cap: 0xff9fb0, capTop: 0xffd0d2, seed: 8 }),
    { x: -41, z: 52, ry: 1.3, s: 1.2 },
    4,
  );
  windmill(b, 36, 47, -0.95, 1.7, 'mill');
  solid(Decor.well(), { x: 6.5, z: 33, ry: 0.4 }, 2.4);
  const wash = Decor.laundry(6.6);
  const at = { x: 33, z: 84, ry: 0.5, y: b.heightAt(33, 84) - 0.1 };
  b.add(LP.place(wash.posts, at), { collide: false });
  b.add(LP.place(wash.cloth, at), { mat: 'foliage', cast: false });
  reserve(33, 84, 4);
  for (const line of [
    [
      [-7, 27],
      [-12, 25],
      [-20, 24.5],
      [-26, 27],
    ],
    [
      [8, 26],
      [15, 26],
      [20, 28],
    ],
    [
      [34, 88],
      [40, 82],
      [42, 76],
    ],
  ]) {
    b.add(
      Decor.fence(line, (x, z) => b.heightAt(x, z)),
      { collide: false },
    );
  }
}
/** 도는 풍차. id 로 신호를 받으면 한동안 빨라진다 */
export function windmill(b, x, z, ry, s, id) {
  const y = b.heightAt(x, z) - 0.3;
  reserve(x, z, 4.4 * s);
  b.add(LP.place(Houses.windmill(), { x, y, z, ry, s }), { far: true });
  const hub = new THREE.Group();
  hub.position.set(x + Math.sin(ry) * 2.75 * s, y + 8.1 * s, z + Math.cos(ry) * 2.75 * s);
  hub.rotation.y = ry;
  hub.scale.setScalar(s);
  const blades = b.mesh(Houses.millBlades(5.6));
  hub.add(blades);
  let boost = 0;
  b.object(
    hub,
    (dt) => {
      boost = Math.max(0, boost - dt * 0.7);
      blades.rotation.z -= dt * (0.55 + boost);
    },
    { cull: 260 },
  );
  if (!id) return;
  b.entity({
    id,
    signal(game) {
      boost = 9;
      game.audio.sfx('whoosh');
      game.particles.burst({
        pos: hub.position,
        colors: [0xffffff, 0xffd0d8, 0xfff0a8],
        count: 40,
        radius: 4,
        speed: 9,
        gravity: -3,
        size: 0.2,
        life: 1.6,
      });
    },
  });
}

/** 별 1: 건초 → 건초 → 버섯 선반 → 큰 버섯집 지붕 */
function starHouse(b) {
  put(
    b,
    Houses.mushroomHouse({ r: 4.3, h: 3.7, seed: 3, chimney: false }),
    { x: 25, z: 34.5, ry: -0.7, dy: -0.15 },
    { keep: 6 },
  );
  put(b, Decor.hayBox(2.6, 1.3, 2.4), { x: 17.4, z: 39.3, ry: 0.2 }, { keep: 2 });
  put(b, Decor.hayBox(2.4, 2.7, 2.2), { x: 19.4, z: 37.5, ry: -0.3 }, { keep: 2 });
  put(b, Plants.shelfMushroom(1.9, 4.5, 0xffc067, 2), { x: 19.8, z: 33.9 }, { keep: 2.4 });
  const y = b.heightAt(25, 34.5);
  b.star(25, y + 8.6, 34.5);
  b.coinArc([17.4, y + 2.1, 39.3], [19.8, y + 5.4, 33.9], 5, 0.9);
}

function market(b) {
  const T = b.toy;
  const rows = [
    [13, 50, -0.95, 'fruit', PAL.coral],
    [16.6, 61, -1.75, 'flower', 0x9fd3c7],
    [-14.8, 52.5, 1.25, 'bread', 0xffc94d],
  ];
  for (const [x, z, ry, kind, c] of rows) put(b, Town.stall(kind, c), { x, z, ry, dy: -0.05 }, { keep: 3 });
  put(b, Decor.flowerCart(), { x: -12.6, z: 65.5, ry: 2 }, { keep: 2.6 });
  const y = b.heightAt(0, 58);
  const pole = (x, z) =>
    b.prop(
      LP.merge([LP.cyl(0.13, 0.18, 6.2, 6, PAL.cream), LP.place(LP.ico(0.34, 0, 0xffd45c), { y: 6.3 })]),
      { x, z, dy: -0.1 },
      { collide: false },
    );
  const posts = [
    [-10.5, 46.5],
    [10.5, 46.5],
    [12.5, 69],
    [-12.5, 69],
  ];
  posts.forEach(([x, z]) => pole(x, z));
  posts.forEach(([x, z], i) => {
    const [x2, z2] = posts[(i + 1) % 4];
    b.add(Town.bunting([x, y + 6, z], [x2, y + 6, z2], 14), { collide: false, cast: false });
  });
  T.poke({
    x: 9.6,
    z: 53.4,
    geo: Decor.pumpkin(2, 0xffb25a),
    react: 'squash',
    bounce: 11,
    colors: [0xffd45c, 0xffa24d],
    coins: 1,
  });
  T.poke({
    x: 8.2,
    z: 51,
    geo: Decor.pumpkin(1),
    react: 'squash',
    bounce: 11,
    s: 0.8,
    colors: [0xffd45c, 0xffa24d],
    coins: 1,
  });
}

function lamps(b) {
  for (const [x, z, ry] of [
    [-4.2, 39, 0],
    [5.4, 24, 3.1],
    [-4.4, 79, 0.4],
    [4.2, 92, 2.9],
    [24.5, 58.5, 1.5],
    [-24, 68.5, -1.5],
  ]) {
    const { post, bell } = Decor.bellLamp(3.8);
    const at = { x, y: b.heightAt(x, z) - 0.05, z, ry };
    b.add(LP.place(post, at), { collide: false });
    b.add(LP.place(bell, at), { mat: 'glow' });
    reserve(x, z, 0.8);
  }
}

function people(b) {
  b.checkpoint({ x: 3.6, z: 77.5, name: '풍차 마을' });
  b.npc({
    x: -4.4,
    z: 82,
    ry: 0.5,
    name: '몽글 촌장',
    color: 'lemon',
    outfit: { hat: 'straw' },
    lines: [
      '어서 와, 말랑이! 무지개가 와장창 깨졌단다.',
      '심술 먹구름 대왕 짓이야. 별조각을 찾아 주렴!',
      '점프하고 한 번 더 누르면 공중에서 또 뛰지!',
    ],
  });
  b.npc({
    x: 13.4,
    z: 41.4,
    ry: -0.9,
    name: '꽃님이',
    color: 'pink',
    outfit: { hat: 'flower' },
    lines: ['버섯집 지붕에 별이 콕 박혔지 뭐야!', '건초를 밟고 폴짝폴짝 올라가 봐.'],
  });
  b.npc({
    x: -11,
    z: 56.4,
    ry: 1.2,
    name: '바삭 아저씨',
    color: 'orange',
    outfit: { back: 'scarf' },
    lines: [
      '갓 구운 빵 냄새 맡고 왔구나?',
      '왼쪽 길은 꽃밭, 오른쪽 길은 농장이란다.',
      '아기 슬라임을 찾으면 저 둥지로 데려오렴!',
    ],
  });
  b.sign({ x: 5.2, z: 87, ry: 2.8, text: '왼쪽은 꽃밭과 애벌레 열차, 오른쪽은 농장과 경주장!' });
}
