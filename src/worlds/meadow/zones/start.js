// 새싹 언덕: 첫 걸음, 통나무 점프, 그네와 소풍 자리
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import * as Decor from '../model/decor.js';
import * as Things from '../model/creatures.js';
import * as Plants from '../model/plants.js';
import { PATHS } from '../layout.js';
import { blooms, boulders, offPath, put, reserve, trees, tulipRows } from '../tools.js';

export function buildStart(b) {
  const T = b.toy;
  b.zone({ id: 'start', name: '새싹 언덕', x: 20, z: 144, r: 46, icon: 'flag', color: 0x9be36a });
  b.sign({ x: 5.2, z: 141, ry: -0.35, text: '저 아래가 우리 마을이야. 통통 뛰어가 볼까?' });
  reserve(2, 151, 13);
  log(b);
  welcome(b);
  // 출발 화면을 감싸는 꽃 액자
  blooms(b, [
    [-9.6, 139, 5.4, 0, 0.5],
    [-12.4, 142.5, 4, 1, 0.9],
    [-8, 136, 2.8, 2, 0.2],
    [11, 143, 3.6, 2, -0.6],
    [13, 140, 5, 3, -0.5],
    [15.6, 144.5, 3, 4, -0.8],
  ]);
  trees(b, [
    [-19, 152, 2, 2],
    [-24, 147, 0, 1.6],
    [27, 160, 0, 1.9],
    [-10, 163, 3, 1.7],
    [23, 151, 2, 1.6],
  ]);
  boulders(b, [
    [-6.4, 131, 1],
    [9, 130, 1.3],
  ]);
  behindSpawn(b);
  picnicHill(b);
  tulipRows(b, [-24, 112, -9, 120], { seed: 3, ry: 0.2 });
  tulipRows(b, [9, 110, 24, 119], { seed: 4, ry: -0.2, colors: [0xff7fa0, 0xf4ead8, 0xff5548, 0xffc22e] });
  T.many(
    'critter',
    [
      [-10, 126],
      [12, 122],
    ],
    { kind: 'bunny' },
  );
  T.many('pinwheel', [
    [-6.8, 119],
    [4.2, 116.5],
    [-8.4, 108],
  ]);
  T.butterflies({ x: -14, z: 116 });
  T.many(
    'bush',
    [
      [20, 128],
      [22.4, 130],
      [-14, 131],
    ],
    { flowers: true },
  );
  b.coinLine([-1, 126], [-4.6, 111], 4);
  b.coinLine([-3, 104], [0, 92], 5);
}

/** 첫 3초의 놀이: 통통 버섯 셋을 지그재그로 밟고, 길가의 꽃은 스칠 때마다 도레미 */
function welcome(b) {
  const caps = [
    [-1.9, 143.4, 0xff7f9f],
    [1.9, 140.6, 0xffc83d],
    [-1.9, 137.8, 0x7fc8ff],
  ];
  caps.forEach(([x, z, color], i) => {
    b.bounce({ x, z, r: 0.95, power: 14 + i, color });
    const y = b.heightAt(x, z);
    const next = caps[i + 1] ?? [0, 134.6];
    b.coinArc([x, y + 2, z], [next[0], b.heightAt(...next) + 1.6, next[1]], 4, 1.7);
  });
  const colors = [0xff6a5e, 0xff9a3c, 0xffd034, 0x7fd45f, 0x5fc7f0, 0x8f9bff, 0xc58bff, 0xff8fc8];
  for (let i = 0; i < 8; i++) {
    for (const side of [-1, 1]) {
      const z = 146.4 - i * 1.55;
      b.toy.poke({
        x: side * 3.7,
        z,
        ry: i,
        s: 2.1 + (i % 2) * 0.35,
        geo: Plants.tulip(colors[i]),
        react: 'sway',
        sfx: 'note',
        n: side < 0 ? i : 7 - i,
        r: 0.55,
        h: 1,
        colors: [colors[i], 0xffffff],
      });
    }
  }
  // 마을까지 이어지는 꽃띠: 길 양옆 2m
  const R = LP.rng(71);
  const beds = [0xff6f86, 0xffffff, 0xffcf3f, 0xb58cf5, 0xff9a5c].map((c) => Plants.tulip(c));
  const daisies = [0xfffaf0, 0xffd95e, 0xffa9bd].map((c, i) => Plants.daisyPatch(c, i + 9));
  for (let i = 0; i < 170; i++) {
    const z = 157 - i * 0.355;
    if (Math.abs(z - 131.5) < 1.4 || Math.abs(z - 123) < 4) continue;
    const at = PATHS.main.reduce((a, p) => (Math.abs(p[1] - z) < Math.abs(a[1] - z) ? p : a));
    const side = i % 2 ? 1 : -1;
    const x = at[0] + side * R.range(4.4, 6.6);
    if (!offPath(x, z, 3.5)) continue;
    const kind = Math.floor(LP.noise2(z * 0.09, side * 5, 3) * 3 + 3);
    const geo = R() < 0.62 ? beds[(kind + (R() < 0.2 ? 1 : 0)) % 5] : daisies[kind % 3];
    b.add(LP.place(geo.clone(), { x, z, y: b.heightAt(x, z) - 0.04, ry: R() * 6, s: R.range(1.1, 1.7) }), {
      mat: 'foliage',
      sway: 0.2,
      collide: false,
      cast: false,
    });
  }
  b.grass({
    area: [-12, 96, 12, 160],
    count: 560,
    color: 0x7fcf62,
    tip: 0xe8f7a0,
    h: 0.62,
    seed: 17,
    ok: (x, z) => offPath(x, z, 3.1) && !offPath(x, z, 5.6),
  });
}

/** 낮은 통나무: 첫 점프. 넘고 나면 코인 아치 */
function log(b) {
  const y = b.heightAt(0, 131.5) - 0.42;
  b.add(LP.place(Decor.hollowLog(6.6, 0.5), { x: 0, y, z: 131.5, ry: 0.08 }), { collide: false });
  b.level.physics.addDynamic(
    new THREE.BoxGeometry(6.6, 1, 0.95).rotateY(0.08).translate(0, y + 0.4, 131.5),
    new THREE.Object3D(),
    { ghost: true },
  );
  b.coinArc([0, y + 1.3, 134.2], [0, y + 1, 128.6], 5, 1.5);
  reserve(0, 131.5, 4);
}

/** 뒤돌아본 아이에게 주는 선물 */
function behindSpawn(b) {
  b.chest({ x: 0, z: 163.5, coins: 10 });
  b.coinRing(0, null, 158.6, 2.4, 6);
  blooms(b, [
    [-4.4, 164.5, 4.6, 1, 0.4],
    [4.4, 164.5, 5, 0, -0.4],
    [7, 161.5, 3, 3, -0.7],
  ]);
}

function picnicHill(b) {
  const T = b.toy;
  put(b, Things.picnic(), { x: 50, z: 131, dy: 0.05, ry: 0.4 }, { collide: false, keep: 3 });
  put(b, Things.wateringCan(), { x: 40.5, z: 147, ry: 2.3 }, { keep: 3.4 });
  put(
    b,
    Plants.elderTree({ r: 1.5, h: 13, seed: 6, leaf: 0x6cc653, top: 0xd6f489 }),
    { x: 66, z: 149, dy: -0.4 },
    { collide: false, keep: 3 },
  );
  b.level.physics.addStatic(LP.cyl(1.2, 1.7, 12, 8, 0).translate(66, b.heightAt(66, 149) - 0.4, 149));
  for (const [i, x] of [
    [1, 51],
    [2, 58.5],
  ]) {
    b.ride.swing({
      id: `swing${i}`,
      label: i > 1 ? '하늘 그네' : '언덕 그네',
      x,
      z: 148.5,
      ry: Math.PI,
      color: i > 1 ? 0x8fd3f0 : 0xff8fb4,
      quest: 'ride',
      mark: i < 2,
    });
    reserve(x, 148.5, 6);
  }
  T.photoSpot({ x: 66, z: 140.6, ry: 2.5 });
  T.ball({ x: 46, z: 139.5, look: 'stripe' });
  T.many(
    'critter',
    [
      [70, 141],
      [58, 126],
    ],
    { kind: 'squirrel' },
  );
  T.many(
    'crate',
    [
      [43.4, 133],
      [44.6, 132.2],
    ],
    { look: 'gift' },
  );
  T.flowerBed({ x: 60, z: 127.4, any: true });
  reserve(60, 127.4, 4);
  T.spinner({ x: 38, z: 130.5, kind: 'bar' });
  reserve(38, 130.5, 3.5);
  b.npc({
    x: 54.6,
    z: 133.4,
    ry: 2.4,
    name: '도시락이',
    color: 'mint',
    outfit: { hat: 'straw' },
    lines: ['그네가 앞으로 쑥 올라갈 때 점프해 봐!', '여기서는 농장이랑 애벌레 열차가 다 보여.'],
  });
  b.heart(66, null, 145.6);
  trees(b, [
    [76, 136, 2, 1.8],
    [78, 141, 0, 1.6],
    [44, 154, 3, 1.7],
    [34, 143, 2, 1.4],
    [73, 156, 0, 2],
  ]);
  blooms(b, [
    [46.4, 127, 3.4, 3, 0.4],
    [44, 128.6, 2.4, 1, 0.8],
    [61, 153, 4, 0, 3],
    [36, 151, 3, 4, 2],
  ]);
  b.coinLine([10, 136], [40, 138], 4);
  b.coinRing(50, null, 131, 3.4, 8);
  b.coinLine([70, 130], [90, 114], 4);
}
