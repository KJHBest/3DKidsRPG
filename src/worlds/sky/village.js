// 별 마을: 모든 길이 모이는 놀이공원 광장. 별 등대와 관람차가 별 문을 사이에 두고 서 있다.
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { house, lathe, lampRow, puffTree, plant, starFlowers, starSlab, flatStar, blob, starGeo } from './shapes.js';
import { offRoad } from './paint.js';

const { merge, place, cyl, cone, box, bevelBox, torus } = LP;
const TOWER = { x: -24, z: -8 };

/** 별 등대: 줄무늬 탑 꼭대기에서 빛줄기가 마을을 돈다 */
function lighthouse(b) {
  const y = b.heightAt(TOWER.x, TOWER.z);
  const parts = [cyl(5.6, 6.2, 0.8, 14, 0xfff0d2), cyl(4.9, 5.3, 0.7, 14, 0xffc56e).translate(0, 0.8, 0)];
  for (let i = 0; i < 6; i++)
    parts.push(cyl(3.5 - i * 0.28 - 0.26, 3.5 - i * 0.28, 3.4, 14, i % 2 ? 0xff8a80 : 0xfff6e8).translate(0, 1.4 + i * 3.4, 0));
  parts.push(
    cyl(3.0, 2.2, 0.9, 14, 0xffcf5e).translate(0, 21.8, 0),
    torus(2.9, 0.14, 5, 20, 0xfff6e8)
      .rotateX(Math.PI / 2)
      .translate(0, 23.5, 0),
    ...Array.from({ length: 10 }, (_, i) =>
      cyl(0.08, 0.08, 1, 4, 0xfff6e8).translate(Math.cos((i / 10) * 6.283) * 2.9, 22.6, Math.sin((i / 10) * 6.283) * 2.9),
    ),
    ...[0, 1, 2, 3, 4, 5].map((i) =>
      cyl(0.12, 0.12, 3.2, 5, 0x5a63b8).translate(Math.cos(i * 1.047) * 1.8, 22.6, Math.sin(i * 1.047) * 1.8),
    ),
    lathe(
      [
        [2.7, 25.7],
        [2.2, 26.6],
        [0.9, 28],
        [0.25, 29.6],
        [0, 30],
      ],
      12,
      0x5a63b8,
      { top: 0x8f9bf0 },
    ),
    place(bevelBox(1.8, 2.8, 0.5, 0.15, 0x5a63b8), { y: 1.4, z: 3.35 }),
    ...[6, 11, 16].map((h, i) => place(cyl(0.6, 0.6, 0.3, 10, 0xffe9a0).rotateX(Math.PI / 2), { y: h, z: 3.05 - i * 0.42 })),
  );
  b.prop(merge(parts), { x: TOWER.x, z: TOWER.z, y, ry: 0.7 }, { far: true });
  const star = b.mesh(starGeo(1.3, 0.7, 0xffeb9a), 'glow', false);
  star.position.set(TOWER.x, y + 24.2, TOWER.z);
  b.object(star, (dt, t) => (star.rotation.y = t));
  const ray = place(cone(3.4, 46, 12, 0xffefb0, { jitter: 0 }).translate(0, -46, 0), { rx: -Math.PI / 2 });
  const beams = b.mesh(merge([ray, ray.clone().rotateY(Math.PI)]), 'ghost', false);
  beams.position.copy(star.position);
  b.object(beams, (dt, t) => beams.rotation.set(0.06, t * 0.35, 0, 'YXZ'));
}
/** 광장 가운데 별 분수 */
function fountain(b) {
  const at = { x: 0, z: 30 };
  const y = b.heightAt(at.x, at.z);
  b.prop(
    merge([
      starSlab(5.2, 0.7, 0xfff6e8),
      starSlab(4.5, 0.12, 0x5fd0e8).translate(0, 0.64, 0),
      cyl(0.7, 1.1, 1.9, 8, 0xffc56e).translate(0, 0.6, 0),
      cyl(2.1, 0.9, 0.6, 12, 0xfff6e8).translate(0, 2.4, 0),
      cyl(1.9, 1.9, 0.08, 12, 0x5fd0e8).translate(0, 2.96, 0),
      cyl(0.35, 0.6, 1.3, 8, 0xffc56e).translate(0, 2.9, 0),
    ]),
    { ...at, y },
  );
  const top = b.mesh(starGeo(1.25, 0.55, 0xffe27a), 'glow', false);
  const water = b.mesh(
    merge(
      [0, 1, 2, 3, 4].map((i) =>
        place(LP.paint(new THREE.TorusGeometry(1.15, 0.13, 4, 9, Math.PI), 0xbfefff), {
          x: Math.cos(i * 1.257) * 2.35,
          y: 1.7,
          z: Math.sin(i * 1.257) * 2.35,
          ry: -i * 1.257,
          sy: 1.25,
        }),
      ),
    ),
    'glass',
    false,
  );
  top.position.set(at.x, y + 5.3, at.z);
  water.position.set(at.x, y, at.z);
  b.object(
    top,
    (dt, t) => {
      top.rotation.y = t * 0.8;
      top.position.y = y + 5.3 + Math.sin(t * 1.4) * 0.2;
    },
    { cull: 170 },
  );
  b.object(
    water,
    (dt, t) => {
      water.scale.y = 1 + Math.sin(t * 7) * 0.05;
    },
    { cull: 120 },
  );
}
/** 노점: 줄무늬 천막 가게 */
function stall(b, x, z, ry, c) {
  const roof = Array.from({ length: 6 }, (_, i) =>
    place(box(0.62, 0.14, 2.6, i % 2 ? 0xfffaf0 : c), { x: -1.55 + i * 0.62, y: 2.7, z: 0.5, rx: 0.28 }),
  );
  b.prop(
    merge([
      bevelBox(3.6, 1.05, 1.2, 0.1, 0xfff0d8),
      box(3.7, 0.16, 1.4, c).translate(0, 1.05, 0),
      ...[-1.65, 1.65].flatMap((s) => [
        cyl(0.09, 0.09, 2.9, 6, 0xffcf5e).translate(s, 0, -0.55),
        cyl(0.09, 0.09, 2.45, 6, 0xffcf5e).translate(s, 0, 1.5),
      ]),
      ...roof,
      ...[-1, 0, 1].map((i) => blob(0.32, i * 0.95, 1.5, 0.1, [0xff9fb8, 0xffe27a, 0x9fe0ff][i + 1], { seed: i + 4 })),
    ]),
    { x, z, ry },
  );
}

export function buildVillage(b) {
  lighthouse(b);
  fountain(b);
  // 남서쪽 살림집, 남동쪽 가게 골목
  house(b, -22, 59, 2.4, { r: 3, h: 3.4, roof: 0xff8a80, seed: 2 });
  house(b, -32, 52, 2.0, { r: 2.4, h: 2.8, roof: 0x5a78d8, wall: 0xffe6d8, seed: 3, curl: -1 });
  house(b, -14, 67, 2.8, { r: 2.4, h: 3, roof: 0xffb45c, wall: 0xf4ecff, seed: 4 });
  house(b, 14.5, 71, -2.7, { r: 2.6, h: 3.2, roof: 0x4fb8b0, wall: 0xfff0e0, seed: 5, curl: -1 });
  house(b, 41, 57, -2.0, { r: 2.5, h: 3, roof: 0xb084e8, wall: 0xfff6e0, seed: 6 });
  stall(b, -10.5, 51.5, 2.8, 0xff8a80);
  stall(b, 13, 48.5, -2.6, 0x5fb8e8);
  stall(b, -17.5, 14.5, 0.9, 0xffb45c);
  const teal = puffTree({ h: 6, r: 2, color: 0x1f9c98, top: 0x9ff0d0, seed: 11 });
  const lemon = puffTree({ h: 5, r: 1.7, color: 0xffc35c, top: 0xfff4b8, seed: 12 });
  const coral = puffTree({ h: 4.4, r: 1.5, color: 0xff8f86, top: 0xffd6c4, seed: 14 });
  plant(
    b,
    [teal, lemon, coral],
    [
      [-40, 63, 1, 0],
      [-44, 58, 0.9, 1],
      [-29, 66, 1, 2],
      [-8, 77, 0.8, 1],
      [9, 78, 0.9, 0],
      [33, 70, 0.9, 0],
      [48, 55, 1, 1],
      [50, 28, 1, 0],
      [51, 23, 0.8, 2],
      [47, 14, 1.05, 1],
      [-36, -4, 1, 1],
      [-41, -9, 1.1, 0],
      [-34, -14, 0.9, 2],
      [-14, -19, 1, 0],
      [13, -20, 0.8, 2],
      [38, -12, 1, 0],
      [-33, 30, 0.8, 1],
      [-30, 25, 0.7, 2],
    ],
  );
  const bed = starFlowers({ n: 12, r: 1.5, colors: [0xffe27a, 0xff9f94, 0xffffff], stem: 0x2f9c88, seed: 6 });
  b.scatter(
    bed,
    [
      [6, 56],
      [-6, 58],
      [5.8, 66],
      [-5.8, 70],
      [22, 31],
      [-22, 31],
      [16, 10.5],
      [-11, 9.6],
      [7, -6],
      [-7, -5],
      [-38, 36],
      [38, 32],
      [-37, 17],
      [30, 20],
    ]
      .filter(([x, z]) => offRoad(x, z, 0.8))
      .map(([x, z], i) => ({ x, z, ry: i, s: 0.9 + (i % 3) * 0.18 })),
    { far: 92 },
  );
  b.grass({
    area: [-52, -24, 52, 80],
    count: 1300,
    color: 0x1f9688,
    tip: 0xa8f0c8,
    h: 0.42,
    seed: 7,
    ok: (x, z) => {
      const d = Math.hypot(x, z - 30);
      return offRoad(x, z) && Math.abs(d - 34) > 3 && Math.hypot(x + 45, z - 25) > 9;
    },
  });
  lampRow(
    b,
    [
      [5, 74, 0],
      [-5, 62, 3.14],
      [5, 50, 0],
      [17.5, 41, 0],
      [-17.5, 41, 3.14],
      [17, 18.5, 0],
      [-17.6, 19, 3.14],
      [5, 4, 0],
      [-5, 4, 3.14],
      [5, -8, 0],
      [-5, -8, 3.14],
      [34, 5, 1],
      [-34, 11.5, 1],
      [35, 45.5, 1],
      [-35, 48.5, 1],
    ],
    { color: 0x4a4aa0, h: 3.8 },
  );
  banners(b);
  b.toy.danceFloor({ x: 41, z: 23, ry: -Math.PI / 2, friends: [0xff9fb8, 0x9fdcff, 0xffe27a] });
  b.toy.photoSpot({ x: 11.5, z: 7, ry: 0, friends: [0xffb0a0, 0x9fe0c4, 0xc8b0ff] });
  b.toy.bell({ x: -14, z: -7, ry: 0.6, color: 0xffd35c });
  b.toy.many(
    'firework',
    [
      [-13, 20.5],
      [13.5, 19.5],
    ],
    { colors: [0xffe27a, 0xff9fb8, 0x9fe0ff] },
  );
  b.toy.nest({ x: 22, z: 60, ry: -2.4 });
  b.toy.many(
    'crate',
    [
      [-26.8, 60.4],
      [-26, 62],
      [-27.6, 62.6],
    ],
    { look: 'gift' },
  );
  b.toy.many(
    'bush',
    [
      [-20, 52],
      [36, 60],
      [-9, 72],
      [44, 38],
    ],
    { color: 0x2fae9c, top: 0xb8f4d0, berry: 0xffe27a },
  );
  b.npc({
    x: -7.5,
    z: 43,
    ry: 0.4,
    name: '촌장 별빛',
    color: 'grape',
    outfit: { hat: 'crown' },
    lines: [
      '유리 정원, 달나라, 고래 바다에 별등이 하나씩 있어!',
      '셋을 모두 켜면 북쪽 별 문이 열린단다.',
      '아기 슬라임은 목장, 음악, 달, 고래, 유리 섬에 하나씩 숨었어!',
      '찾으면 마을 둥지로 데려와 줘. 놀이기구도 실컷 타고 가렴!',
    ],
  });
  b.sign({ x: 6.5, z: 47.5, ry: -0.5, text: '서쪽: 유리 정원·음악 행성 / 동쪽: 고래 바다·달나라 / 북쪽: 천문대' });
  b.checkpoint({ x: 5.6, z: 40, ry: 0, name: '별 마을' });
  b.heart(-11, undefined, 61);
  b.chest({ x: 31, z: 52, ry: -2.2, coins: 10 });
  b.coinLine([0, 72], [0, 50], 5);
  b.coinRing(0, null, 30, 9.5, 14);
  b.coinLine([-16, 22], [-38, 6], 6);
  b.coinLine([17, 20], [38, 4], 5);
  b.coinLine([17, 38], [42, 42.5], 5);
}
/** 가로등 사이를 잇는 별 깃발 줄 */
function banners(b) {
  const parts = [];
  const line = (x0, z0, x1, z1, y) => {
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      parts.push(
        place(
          i % 2 ? flatStar(0.36, 0xffe08a) : LP.cone(0.3, 0.6, 3, [0xff8a80, 0x6fc4ff, 0xb79bff][(i / 2) % 3]).rotateX(Math.PI),
          { x: LP.lerp(x0, x1, t), y: y - Math.sin(t * Math.PI) * 1.5, z: LP.lerp(z0, z1, t), ry: Math.atan2(z1 - z0, x0 - x1) },
        ),
      );
    }
  };
  const y = b.heightAt(0, 50);
  line(-17.5, 41, -5, 62, y + 5.3);
  line(17.5, 41, 5, 50, y + 5.3);
  line(-17.6, 19, -5, 4, y + 5.2);
  line(17, 18.5, 5, 4, y + 5.2);
  b.add(merge(parts), { collide: false });
}
