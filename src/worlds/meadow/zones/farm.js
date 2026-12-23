// 당근 농장과 경주장: 당근 뽑기, 양몰이, 과일 받기, 당근 자동차 고리 경주
import * as LP from '../../../gfx/lowpoly.js';
import * as Decor from '../model/decor.js';
import * as Houses from '../model/buildings.js';
import * as Town from '../model/town.js';
import { sunKing, sunTunnel } from '../play/trails.js';
import { TRACK } from '../land.js';
import { carrotPatch } from '../play/carrots.js';
import { sheepHerd } from '../play/herd.js';
import { blooms, boulders, put, reserve, trees } from '../tools.js';

const PEN = { x: 122, z: 97, ry: -Math.PI / 2, w: 13, d: 12, field: { x: 112, z: 98, r: 27 } };

export function buildFarm(b) {
  const T = b.toy;
  b.zone({ id: 'farm', name: '당근 농장', x: 92, z: 92, r: 40, icon: 'leaf', color: 0xffa95c });
  put(b, Town.barn(), { x: 108, z: 117, ry: -2.75, s: 1.15 }, { keep: 7 });
  put(
    b,
    Houses.cottage({ seed: 6, wall: 0xfff0d0, door: 0x7fc99a }),
    { x: 66, z: 102, ry: 1.9, s: 1.25 },
    { keep: 5.5 },
  );
  carrots(b);
  sheepPen(b);
  orchard(b);
  // 건초 산: 층층이 뛰어오르면 아기 슬라임
  const hay = [
    [79, 113, 1.3, 0],
    [77.4, 111.8, 2.6, 0.2],
    [79.8, 110.8, 3.9, -0.1],
    [79.6, 113.4, 1.4, 0.3],
    [78.8, 115.4, 1.4, 0],
  ];
  hay.forEach(([x, z, h, ry], i) =>
    put(b, Decor.hayBox(2.6, h, 2.6), { x, z, ry, y: b.heightAt(x, z) - 0.1 - i * 0.01 }, { keep: 2.2 }),
  );
  T.baby({ x: 79.8, y: b.heightAt(79.8, 110.8) + 3.85, z: 110.8, hat: 1 });
  T.many(
    'critter',
    [
      [88, 104],
      [90, 106],
      [99, 104],
    ],
    { kind: 'chick' },
  );
  T.many(
    'crate',
    [
      [72.6, 95],
      [74, 95.4],
      [73, 96.6],
    ],
    { look: 'crate' },
  );
  T.crate({ x: 73.3, z: 95.7, y: b.heightAt(73, 95) + 1.08, look: 'pumpkin' });
  T.whack({ x: 70, z: 80.6, ry: 0.5, quest: 'play', title: '두더지 잡기' });
  reserve(68, 75, 7);
  T.many(
    'bush',
    [
      [60, 92],
      [58.6, 94],
      [140, 88],
      [138.6, 86],
    ],
    { berry: 0xff6b6b },
  );
  for (const [x, z, s, ry] of [
    [63, 88, 1.3, 1],
    [64.6, 90, 1, 2.2],
    [100, 84.6, 1.2, 0.3],
  ])
    put(b, Decor.hayBale(), { x, z, s, ry }, { keep: 1.6 });
  for (const line of [
    [
      [56, 98],
      [57, 106],
      [62, 112],
      [70, 114],
    ],
    [
      [136, 76],
      [141, 84],
      [142, 96],
      [138, 108],
    ],
    [
      [82, 124],
      [92, 127],
      [99, 126],
    ],
  ]) {
    b.add(
      Decor.fence(line, (x, z) => b.heightAt(x, z)),
      { collide: false },
    );
  }
  b.checkpoint({ x: 87.4, z: 97, name: '당근 농장', yaw: -0.6 });
  b.npc({
    x: 96.6,
    z: 97.2,
    ry: 0.4,
    name: '당근이',
    color: 'orange',
    outfit: { hat: 'straw' },
    lines: [
      '당근을 톡톡 건드리면 쑥쑥 올라와!',
      '밭 가운데 왕당근은 여섯 번은 쳐야 뽑힌대.',
      '양들이 집을 못 찾아. 우리로 몰아 줄래?',
      '높이 쌓은 건초 위에서 삐약 소리가 나!',
    ],
  });
  b.sign({ x: 82.4, z: 86, ry: -0.7, text: '양 뒤로 돌아가면 양이 앞으로 총총 걸어가.' });
  b.heart(92, null, 122);
  b.coinRing(92, null, 92, 4.4, 8);
  trees(b, [
    [52, 88, 0, 1.7],
    [140, 116, 2, 1.8],
    [68, 120, 0, 1.8],
    [126, 122, 3, 1.8],
  ]);
  blooms(b, [
    [56, 72, 4, 3, -0.4],
    [58.6, 70, 3, 0, -0.6],
    [128, 80, 4.4, 2, -1.4],
  ]);
  race(b);
}

function carrots(b) {
  const rows = [];
  for (let r = 0; r < 3; r++)
    for (let i = 0; i < 4; i++) if (!(r === 1 && (i === 1 || i === 2))) rows.push([99.5 + i * 3.4, 66 + r * 3.6]);
  carrotPatch(b, { x: 95.6, z: 74.4, ry: 0.6 }, rows, [104.6, 69.6]);
  reserve(104.6, 69.6, 9);
  // 이랑: 흙색 줄무늬
  const furrows = [];
  for (let r = 0; r < 5; r++) {
    const z = 64.2 + r * 2.7;
    furrows.push(
      LP.place(LP.bevelBox(15, 0.34, 1.5, 0.12, r % 2 ? 0xb0805a : 0xa57550, { jitter: 0.08, seed: r }), {
        x: 104.6,
        y: b.heightAt(104.6, z) - 0.2,
        z,
      }),
    );
  }
  b.add(LP.merge(furrows), { collide: false, cast: false });
  put(b, Decor.scarecrow(), { x: 113.6, z: 73.6, ry: -0.7, s: 1.3 }, { collide: false });
  b.toy.ball({ x: 90, z: 82, look: 'pumpkin' });
}

function sheepPen(b) {
  const { x, z, w, d } = PEN;
  // 문은 -X 쪽(ry -90도). 울타리는 양만 막고 슬라임은 폴짝 넘는다
  const x0 = x - d / 2;
  const x1 = x + d / 2;
  const z0 = z - w / 2;
  const z1 = z + w / 2;
  for (const line of [
    [
      [x0, z - 2.4],
      [x0, z0],
      [x1, z0],
      [x1, z1],
      [x0, z1],
      [x0, z + 2.4],
    ],
  ])
    b.add(
      Decor.fence(line, (a, c) => b.heightAt(a, c)),
      { collide: false },
    );
  for (const s of [-1, 1])
    b.prop(
      LP.merge([LP.cyl(0.2, 0.26, 2.6, 6, 0xd3a06a), LP.place(LP.ico(0.34, 0, 0xff8a6b), { y: 2.7 })]),
      { x: x0, z: z + s * 2.4 },
      { collide: false },
    );
  b.add(Town.bunting([x0, b.heightAt(x0, z) + 2.6, z - 2.4], [x0, b.heightAt(x0, z) + 2.6, z + 2.4], 6), {
    collide: false,
    cast: false,
  });
  put(b, Decor.hayBale(), { x: x1 - 1.6, z: z0 + 1.8, ry: 0.5, s: 1.2 }, { keep: 1 });
  sheepHerd(b, PEN, [
    [101, 88],
    [104, 108],
    [97, 110, 0xffd9e0],
    [108, 84],
    [106, 98],
  ]);
  reserve(x, z, 8);
}

function orchard(b) {
  const spots = [
    [116, 134],
    [126, 135],
    [138, 126],
    [119, 143],
    [130, 143],
    [108, 140],
    [101, 136],
    [110, 149],
  ];
  spots.forEach(([x, z], i) => {
    const y = b.heightAt(x, z) - 0.2;
    const s = 1.35 + (i % 3) * 0.15;
    const fruit = Array.from({ length: 9 }, (_, k) =>
      LP.place(LP.ico(0.26, 0, i % 2 ? 0xff5c5c : 0xffa13d), {
        x: Math.cos(k * 2.4) * 1.75,
        z: Math.sin(k * 2.4) * 1.75,
        y: 3 + (k % 4) * 0.55,
      }),
    );
    b.toy.poke({
      x,
      z,
      y,
      s,
      geo: LP.merge([LP.tree({ seed: i + 2, h: 5, r: 1.9, leaf: 0x67bf55, leafTop: 0xcaf080 }), ...fruit]),
      react: 'sway',
      sfx: 'rustle',
      r: 1,
      h: 3,
      coins: 1,
      colors: [0xff5c5c, 0x9be36a],
      collide: false,
    });
    reserve(x, z, 2.4);
  });
  b.toy.catchFalling({
    x: 128,
    z: 110.6,
    ry: Math.PI,
    r: 6.5,
    items: ['apple', 'orange'],
    quest: 'play',
    title: '과일 받기',
  });
  reserve(128, 117, 9);
  b.toy.critter({ x: 112, z: 131, kind: 'squirrel' });
}

function race(b) {
  const T = b.toy;
  b.zone({ id: 'race', name: '당근 경주장', x: 108, z: 26, r: 36, icon: 'car', color: 0xff8a6b });
  const start = [96.5, 47.4];
  put(b, Town.raceArch(13), { x: start[0], z: start[1], ry: 1.23 }, { collide: false });
  // 색만 다른 쌍둥이 차: 어느 쪽을 타도 할 일이 한 번 오른다
  const twins = [];
  for (const [i, x, z] of [
    [1, 101, 58.6],
    [2, 107, 59.4],
  ]) {
    const car = b.ride.vehicle({
      id: `carrot${i}`,
      kind: 'carrot',
      x,
      z,
      ry: Math.PI + 0.3,
      colors: i > 1 ? { body: 0xffc94d } : undefined,
      quest: 'ride',
      mark: i < 2,
      onDrive: () => twins.forEach((c) => c !== car && (c.o.quest = null)),
    });
    twins.push(car);
    reserve(x, z, 3);
  }
  // 고리는 경주로를 따라 한 바퀴
  const rings = [0.08, 0.2, 0.32, 0.44, 0.56, 0.68, 0.8, 0.92].map((k) => {
    const u = (0.3 + k) % 1;
    const [x, z] = TRACK[Math.floor(u * (TRACK.length - 1))];
    return [x, z];
  });
  T.ringRace({ x: 90.5, z: 56.6, ry: 0, rings, r: 2.9, quest: 'play', title: '당근 고리 경주', time: 40 });
  reserve(90.5, 56.6, 3);
  const at = (u) => {
    const i = Math.floor(u * (TRACK.length - 1));
    const [x, z] = TRACK[i];
    const [x2, z2] = TRACK[(i + 1) % TRACK.length];
    return { x, z, ry: Math.atan2(x2 - x, z2 - z) };
  };
  b.ride.boostPad(at(0.5));
  b.ride.boostPad(at(0.93));
  b.ride.ramp({ ...at(0.68), h: 1.6 });
  // 길가의 타이어 대신 호박과 짚단
  for (let i = 0; i < 26; i++) {
    const { x, z, ry } = at((i + 0.5) / 26);
    const side = i % 2 ? 7.2 : -7.2;
    const px = x + Math.cos(ry) * side;
    const pz = z - Math.sin(ry) * side;
    if (i % 3 === 0)
      put(
        b,
        Decor.pumpkin(i, i % 2 ? 0xff9a52 : 0xffc25e),
        { x: px, z: pz, ry: i, s: 1.1 + (i % 4) * 0.2 },
        { collide: false, keep: 1.4 },
      );
    else if (i % 3 === 1) put(b, Decor.hayBale(), { x: px, z: pz, ry, s: 1 }, { collide: false, keep: 1.4 });
  }
  // 한가운데 동산
  b.chest({ x: 108, z: 26, coins: 10 });
  T.windmillFan({ x: 122.6, z: 30, up: true, h: 8 });
  b.coinRing(122.6, b.heightAt(122.6, 30) + 7.5, 30, 1.4, 6);
  T.many(
    'crate',
    [
      [93.6, 26],
      [95, 26.4],
      [94, 27.8],
    ],
    { look: 'pumpkin' },
  );
  T.critter({ x: 112, z: 18, kind: 'bunny' });
  trees(b, [
    [101, 30, 0, 1.5],
    [115, 21, 2, 1.6],
    [70, 44, 0, 1.8],
    [66, 40, 2, 1.5],
  ]);
  blooms(b, [
    [76, 40, 4.4, 1, 0.8],
    [73.6, 38, 3, 3, 1],
    [106, -8.6, 4, 2, 0.4],
    [109, -9, 2.8, 4, 0],
  ]);
  boulders(b, [
    [72, 28, 1.3],
    [126, 62, 1.2],
  ]);
  T.many('pinwheel', [
    [88, 54],
    [104, 53.6],
    [92, -7],
  ]);
  T.goalNet({ x: 62, z: 46, ry: Math.PI - 0.6, keeper: true });
  T.ball({ x: 57, z: 38, look: 'soccer' });
  reserve(60, 42, 7);
  b.npc({
    x: 94.6,
    z: 60,
    ry: 0.2,
    name: '부릉이',
    color: 'sky',
    outfit: { back: 'scarf' },
    lines: ['당근 자동차를 타고 고리를 모두 통과해 봐!', '내릴 때는 R키나 내리기 버튼을 눌러.'],
  });
  b.sign({ x: 76, z: 47, ry: 0.6, text: '당근 경주장! 노란 화살표를 밟으면 슝 빨라져.' });
  b.enemy({ x: 138, z: 58, range: 3, color: 0x7c9be0 });
  sunTunnel(b);
  sunKing(b, { x: 157, z: 34, h: 12, r: 4.4, ry: -1.45 });
  b.sign({ x: 138.2, z: 57.4, ry: -0.5, text: '노래하는 해바라기 터널! 달려가면 하나씩 노래해.' });
}
