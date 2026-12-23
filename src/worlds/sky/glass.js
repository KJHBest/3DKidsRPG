// 유리 별 정원: 깊은 청록 풀밭에 유리꽃이 빛난다. 거울로 별빛을 꺾어 유리 장미를 피운다.
import { kindMemory } from '../castle/play/encore.js';
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { LightGarden } from './mirrors.js';
import { lathe, tube, lampRow, starFlowers, flatStar } from './shapes.js';
import { offRoad } from './paint.js';

const { merge, place, cyl, ico } = LP;
const STEM = 0x2f8f9c;

/** 유리꽃: [줄기(std), 꽃잎(glass), 꽃술(glow)] 세 덩어리 */
function glassFlower(h, r, c, top, n = 6) {
  const stem = merge([
    tube(
      [
        [0, 0, 0],
        [h * 0.05, h * 0.4, 0],
        [-h * 0.03, h * 0.75, 0],
        [0, h, 0],
      ],
      h * 0.022,
      STEM,
      { n: 8 },
    ),
    ...[0, 1].map((i) =>
      place(ico(h * 0.12, 0, 0x3fb8a8), {
        x: i ? h * 0.12 : -h * 0.12,
        y: h * (0.25 + i * 0.18),
        sy: 0.2,
        sz: 0.55,
        rz: i ? 0.5 : -0.5,
      }),
    ),
  ]);
  const petal = lathe(
    [
      [0, 0],
      [r * 0.3, r * 0.35],
      [r * 0.34, r * 0.8],
      [r * 0.12, r * 1.25],
      [0, r * 1.4],
    ],
    4,
    c,
    { top },
  );
  const petals = merge(
    Array.from({ length: n }, (_, i) =>
      place(petal.clone(), { rx: 0.95 })
        .rotateY((i / n) * Math.PI * 2)
        .translate(0, h, 0),
    ),
  );
  // 안쪽 작은 꽃잎은 또렷하고 환하게
  const inner = lathe(
    [
      [0, 0],
      [r * 0.2, r * 0.25],
      [r * 0.2, r * 0.55],
      [0, r * 0.95],
    ],
    4,
    c,
    { top, topMix: 0.55 },
  );
  const core = merge([
    ico(r * 0.24, 1, 0xfff0b0).translate(0, h + r * 0.3, 0),
    ...Array.from({ length: n }, (_, i) =>
      place(inner.clone(), { rx: 0.62 })
        .rotateY(((i + 0.5) / n) * Math.PI * 2)
        .translate(0, h, 0),
    ),
  ]);
  return [stem, petals, core];
}
function putFlowers(b, kind, list, far = false) {
  const [stem, petals, core] = kind;
  const at = list.map(([x, z, s = 1], i) => ({ x, z, s, ry: i * 1.3 }));
  if (far) {
    at.forEach((p) => {
      b.prop(stem, p, { far: true, collide: false });
      b.prop(petals, p, { mat: 'glass', far: true });
      b.prop(core, p, { mat: 'softglow', far: true, cast: false });
    });
    return;
  }
  b.scatter(stem, at, { cast: true, far: 100 });
  b.scatter(petals, at, { mat: 'glass', far: 100 });
  b.scatter(core, at, { mat: 'softglow', far: 100 });
}
/** 빛나는 버섯과 수정 무리 */
function glowCaps(b) {
  const stalk = merge(
    [0, 1, 2].map((i) => place(cyl(0.12, 0.2, 1.0 - i * 0.25, 6, 0xd8f4ff), { x: [0, 0.7, -0.5][i], z: [0, 0.35, 0.5][i] })),
  );
  const caps = merge(
    [0, 1, 2].map((i) =>
      place(
        lathe(
          [
            [0.72, 0],
            [0.62, 0.24],
            [0.3, 0.5],
            [0, 0.56],
          ],
          9,
          [0x66f0e0, 0xff8fd0, 0xa98cff][i],
          { top: 0xffffff, topMix: 0.4 },
        ),
        { x: [0, 0.7, -0.5][i], y: 0.92 - i * 0.25, z: [0, 0.35, 0.5][i], s: 1 - i * 0.22 },
      ),
    ),
  );
  const at = [
    [-93, -52],
    [-81.5, -55],
    [-94.5, -64],
    [-106, -64],
    [-81, -66],
    [-93.5, -78],
    [-107, -76],
    [-128, -42],
    [-137, -28],
    [-119, -30],
    [-147, -36],
    [-109, -20],
    [-88, -28.5],
    [-127, -5],
    [-155, -47],
    [-146, -64],
    [-134, -74],
    [-102, -50],
  ].map(([x, z], i) => ({ x, z, ry: i * 1.7, s: 0.9 + (i % 4) * 0.28 }));
  b.scatter(stalk, at, { cast: true, far: 92 });
  b.scatter(caps, at, { mat: 'softglow', far: 100 });
  const gem = LP.crystal({ h: 2.6, color: 0x58c8e8, top: 0xf0ffff, seed: 9 });
  [
    [-97, -50, 0.8],
    [-80.5, -48, 1.1],
    [-96, -66.5, 1],
    [-108.5, -80, 0.9],
    [-82, -76, 1.2],
    [-161, -45, 1.2],
    [-148, -72, 1.1],
    [-131, -36, 0.7],
  ].forEach(([x, z, s], i) => b.prop(gem, { x, z, s, ry: i }, { mat: 'ice', collide: true }));
}
/** 유리 온실: 별빛이 비치는 둥근 지붕 */
function greenhouse(b) {
  const at = { x: -101, z: -4.5, ry: -0.4 };
  const ribs = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ribs.push(
      tube(
        Array.from({ length: 7 }, (_, k) => [
          Math.cos(a) * Math.cos((k / 6) * 1.5) * 4.4,
          1.4 + Math.sin((k / 6) * 1.5) * 4.4,
          Math.sin(a) * Math.cos((k / 6) * 1.5) * 4.4,
        ]),
        0.12,
        0xfff3dc,
        { n: 9, sides: 4 },
      ),
    );
  }
  b.prop(
    merge([
      ...ribs,
      ...[0, 1, 2, 3, 4, 5, 6].map((i) =>
        place(LP.box(3.5, 1.4, 0.3, 0xfff3dc), {
          x: Math.sin((i + 1) * 0.785) * 4.2,
          z: Math.cos((i + 1) * 0.785) * 4.2,
          ry: (i + 1) * 0.785,
        }),
      ),
      place(flatStar(0.8, 0xffcf5e), { y: 6.6 }),
      cyl(4.3, 4.3, 0.12, 16, 0x7fd8c8),
    ]),
    at,
  );
  b.prop(
    LP.paint(new THREE.SphereGeometry(4.35, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 1.4, 0), 0xbff4ff, {
      top: 0xffd8ee,
    }),
    at,
    { mat: 'glass' },
  );
}

export function buildGlass(b) {
  const pink = glassFlower(4.4, 1.5, 0xff7fb4, 0xffe0f0);
  const aqua = glassFlower(3.2, 1.2, 0x5fe0ff, 0xf0ffff, 5);
  const violet = glassFlower(5.6, 1.7, 0xa07cff, 0xf0e0ff, 7);
  const giant = glassFlower(15, 6, 0xff86bc, 0xfff0d8, 8);
  putFlowers(b, giant, [[-150, -27, 1]], true);
  b.level.physics.addWall(new THREE.CylinderGeometry(0.7, 0.9, 12, 8).translate(-150, b.heightAt(-150, -27) + 6, -27));
  putFlowers(b, violet, [
    [-160, -38, 1],
    [-157, -42, 0.8],
    [-141, -16, 1.1],
    [-136, -13.5, 0.85],
    [-139, -80, 1],
    [-117, -80, 0.95],
    [-93, -30, 0.8],
    [-80, -36, 0.9],
  ]);
  putFlowers(b, pink, [
    [-162, -34, 0.9],
    [-144, -12.5, 0.9],
    [-133, -17, 1],
    [-120, -76, 0.9],
    [-143, -77, 0.8],
    [-128, -27, 0.8],
    [-96, -33.5, 0.9],
    [-83, -32, 1.05],
    [-119, -14, 0.8],
    [-157, -16, 1],
    [-104, -84, 0.9],
    [-96, -84, 0.8],
  ]);
  putFlowers(b, aqua, [
    [-159.5, -30, 1.1],
    [-154, -40, 1],
    [-146, -18, 1],
    [-130, -20, 0.9],
    [-136, -81, 1],
    [-114.5, -77, 1],
    [-124.5, -29.5, 1],
    [-90, -33.6, 0.9],
    [-79.5, -31, 0.9],
    [-115, -12, 1],
    [-160, -20, 0.9],
    [-100, -86, 1.1],
    [-106, -46, 0.8],
    [-150, -44, 0.9],
  ]);
  const bed = starFlowers({ n: 10, r: 1.3, colors: [0x8ff0ff, 0xffa8d8, 0xd8c8ff], stem: STEM, seed: 5 });
  b.scatter(
    bed,
    [
      [-105, -38],
      [-124, -36],
      [-118, -25],
      [-108, -70],
      [-116, -66],
      [-126, -12],
      [-92, -21],
      [-106, -24],
      [-138, -37],
      [-145, -52],
    ]
      .filter(([x, z]) => offRoad(x, z, 0.8))
      .map(([x, z], i) => ({ x, z, ry: i, s: 0.9 + (i % 3) * 0.2 })),
    { far: 92 },
  );
  b.grass({
    area: [-166, -88, -78, -2],
    count: 1400,
    color: 0x1a6078,
    tip: 0x8ff4e4,
    h: 0.45,
    seed: 8,
    ok: (x, z) => offRoad(x, z) && Math.hypot(x + 132, z + 62) > 14 && Math.hypot(x + 113, z + 40) > 11 && Math.abs(x + 112) > 3,
  });
  greenhouse(b);
  glowCaps(b);
  lampRow(
    b,
    [
      [-106, -28.5, 1.8],
      [-119, -8, 0],
      [-109, -56, 0],
      [-109, -72, 0],
      [-122, -50.5, 3],
    ],
    { color: 0x3c4b9c, star: 0xaef4ff },
  );
  b.toy.kit.boot();
  b.toy.kit.add(
    new LightGarden(
      b.toy.kit,
      b.toy.kit.at({
        x: -87,
        z: -44,
        dir: [0, -1],
        mirrors: [
          [-87, -58, 1],
          [-100, -58, 2],
          [-100, -71, 3],
        ],
        rose: [-87, -71],
      }),
    ),
  );
  kindMemory(b.toy.memory({
    x: -121.5,
    z: -17,
    ry: 2.6,
    title: '유리꽃 따라 밟기',
    quest: 'play',
    colors: [0xff86bc, 0x5fe0ff, 0xffe27a, 0xa07cff],
  }));
  b.toy.butterflies({ x: -136, z: -30, colors: [0x8ff0ff, 0xffa8d8, 0xffffff], n: 7 });
  b.toy.butterflies({ x: -95, z: -80, colors: [0x8ff0ff, 0xffa8d8, 0xffffff] });
  b.toy.many(
    'lantern',
    [
      [-108.4, -50],
      [-124, -44],
      [-104.5, -33],
    ],
    { group: 'glow', glow: 0x9ff4ff, coins: 6 },
  );
  b.toy.iceBlock({ x: -141, z: -45, inside: 'chest' });
  b.toy.many(
    'crate',
    [
      [-98, -10.5],
      [-105.5, -10],
      [-96, -8],
    ],
    { look: 'crystal' },
  );
  b.toy.baby({ x: -153.5, z: -31, color: 0x8fe8ff, hat: 0 });
  b.npc({
    x: -108,
    z: -44.5,
    ry: -1.0,
    name: '정원사 반짝',
    color: 'lime',
    outfit: { hat: 'flower' },
    lines: ['서쪽 뜰의 별등이 꽁꽁 얼어 버렸어!', '빨간 불 코인을 먹고 얼음벽을 녹여 줘.', '아기 슬라임도 서쪽 끝에 숨어 있어!'],
  });
  b.sign({ x: -91.5, z: -45, ry: -0.7, text: '거울을 톡 쳐서 돌려 봐. 별빛이 장미에 닿으면 꽃이 펴!' });
  b.checkpoint({ x: -98, z: -36.5, name: '유리 별 정원' });
  b.heart(-138.5, undefined, -66);
  b.enemy({ x: -119, z: -70, range: 3, axis: 'x', color: 0x6f7fe0 });
  b.enemy({ x: -143, z: -36, range: 4, axis: 'x', color: 0x6f7fe0 });
  b.coinLine([-112, -52], [-112, -80], 6);
  b.coinRing(-150, null, -27, 7, 10);
  b.coinLine([-121, -8], [-120, -24], 4);
}
