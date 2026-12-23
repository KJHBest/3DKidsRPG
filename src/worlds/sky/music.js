// 음악 행성: 둥근 장밋빛 행성. 건반 고리를 달리면 노래가 되고, 꼭대기에서 행성 그네가 돈다.
import * as LP from '../../gfx/lowpoly.js';
import { NoteRing } from './songs.js';
import { ISLES } from './map.js';
import { lathe, puffTree, plant, starFlowers, tube, spinning } from './shapes.js';

const { merge, place, cyl, ico, box, bevelBox } = LP;
const C = ISLES.music;

/** 커다란 나팔꽃 (앞 +Z로 벌어진다) */
const trumpet = (h, c, c2) =>
  merge([
    tube(
      [
        [0, 0, 0],
        [-0.5, h * 0.35, -0.3],
        [0.2, h * 0.7, -0.4],
        [0, h * 0.92, 0.3],
      ],
      h * 0.045,
      0x5fc09c,
      { n: 14 },
    ),
    place(
      lathe(
        [
          [h * 0.03, 0],
          [h * 0.06, h * 0.14],
          [h * 0.1, h * 0.24],
          [h * 0.25, h * 0.34],
          [h * 0.27, h * 0.36],
          [h * 0.09, h * 0.25],
          [0, h * 0.2],
        ],
        10,
        c,
        { top: c2 },
      ),
      { y: h * 0.86, z: 0.1, rx: 0.95 },
    ),
    ...[0.3, 0.55].map((t, i) =>
      place(ico(h * 0.12, 0, 0x7fdcae), { y: h * t, x: i ? 0.9 : -1.1, sy: 0.28, rz: i ? 0.5 : -0.5 }),
    ),
  ]);
/** 음표 조각상 */
const note = (c, two) =>
  merge(
    two
      ? [
          ico(0.8, 1, c).scale(1.2, 0.85, 0.8).translate(-1.2, 0.8, 0),
          ico(0.8, 1, c).scale(1.2, 0.85, 0.8).translate(1.4, 1.1, 0),
          box(0.28, 3.6, 0.28, c).translate(-0.4, 0.9, 0),
          box(0.28, 3.6, 0.28, c).translate(2.2, 1.2, 0),
          place(box(2.9, 0.7, 0.32, c), { x: 0.9, y: 4.1, rz: 0.11 }),
        ]
      : [
          ico(0.95, 1, c).scale(1.2, 0.85, 0.8).translate(0, 0.9, 0),
          box(0.3, 4.2, 0.3, c).translate(1.0, 1.0, 0),
          place(box(1.5, 0.5, 0.3, c), { x: 1.5, y: 4.6, rz: -0.6 }),
        ],
  );
/** 큰 축음기: 음악 행성의 표지 */
function gramophone(b) {
  const at = { x: -149, z: 72, ry: 1.25 };
  const g = merge([
    bevelBox(6, 2.4, 6, 0.25, 0xc98d5c),
    bevelBox(6.4, 0.4, 6.4, 0.15, 0xffcf5e).translate(0, 2.3, 0),
    bevelBox(6.4, 0.4, 6.4, 0.15, 0xffcf5e),
    tube(
      [
        [-1.8, 2.6, -2.1],
        [-2.2, 5, -2.6],
        [-1.6, 7.2, -2.2],
        [-0.4, 8.2, -0.8],
      ],
      0.38,
      0xffcf5e,
      { n: 16, sides: 8 },
    ),
    place(
      lathe(
        [
          [0.42, 0],
          [0.7, 1.4],
          [1.5, 2.8],
          [3.4, 4.4],
          [3.7, 4.5],
          [1.6, 3.0],
          [0, 1.6],
        ],
        12,
        0xff8fa6,
        { top: 0xffe0d8 },
      ),
      { x: -0.4, y: 8.1, z: -0.8, rx: 1.0 },
    ),
  ]);
  b.prop(g, at, { far: true });
  const y = b.heightAt(at.x, at.z);
  const disc = merge([
    cyl(2.3, 2.3, 0.16, 20, 0x3f3a78),
    cyl(1.6, 1.6, 0.18, 20, 0x5a54a0),
    cyl(0.8, 0.8, 0.2, 12, 0xff9fb0),
    place(box(0.5, 0.06, 0.2, 0xfff3dc), { x: 0.4, y: 0.2 }),
  ]);
  spinning(b, disc, { x: at.x, y: y + 2.75, z: at.z }, 1.4, 'y');
}

export function buildMusic(b) {
  b.toy.kit.boot();
  const kit = b.toy.kit;
  kit.add(new NoteRing(kit, { r: 16.5, w: 4, n: 8, song: true, base: 0, quest: 'song', mark: { icon: 'music', label: '작은 별 건반' } }));
  kit.add(new NoteRing(kit, { r: 27, w: 3, n: 32, base: 0 }));
  gramophone(b);
  const at = (a, r) => ({ x: C.x + Math.cos(a) * r, z: C.z + Math.sin(a) * r });
  // 나팔꽃 무리 둘과 음표 조각상
  const [t1, t2, t3] = [trumpet(6.5, 0xffb45c, 0xfff0c0), trumpet(8.5, 0xff7f9c, 0xffd6de), trumpet(5, 0xa88cf0, 0xe8dcff)];
  [
    [t2, 0.95, 35.5, 1],
    [t1, 1.06, 34, 1.1],
    [t3, 0.85, 34.5, 1],
    [t1, 3.9, 35.5, 1],
    [t2, 4.02, 36.2, 0.85],
    [t3, 3.78, 35, 1.2],
    [t3, 5.5, 35.5, 1.2],
    [t1, 5.62, 36, 0.9],
  ].forEach(([g, a, r, s]) => b.prop(g, { ...at(a, r), s, ry: -a - Math.PI / 2 }));
  [
    [note(0xffcf5e, true), 1.75, 35, 1],
    [note(0x8f7fe8), 2.6, 35.5, 1],
    [note(0xff8a80), 5.05, 35, 1.15],
    [note(0x5fc8d8, true), 0.32, 35.5, 0.9],
  ].forEach(([g, a, r, s]) => b.prop(g, { ...at(a, r), s, ry: -a - Math.PI / 2 }));
  // 통통 북 모둠
  [
    [1.32, 32.5, 0],
    [1.42, 34, 2],
    [1.24, 34.6, 4],
    [1.36, 36.2, 6],
  ].forEach(([a, r, n], i) => b.toy.drum({ ...at(a, r), n, color: [0xff7a8a, 0xffb45c, 0x6fc4e8, 0xb48cff][i], power: 13 + i }));
  b.toy.spinner({ ...at(2.15, 34.4), r: 2.6, title: '빙글 레코드' });
  b.toy.many('bell', [at(4.55, 34.5)], { ry: -4.55 - Math.PI / 2, color: 0xffcf5e, n: 5 });
  const pink = puffTree({ h: 5, r: 1.7, color: 0xd8608c, top: 0xffc4d4, seed: 21, trunk: 0x7a4a8a });
  const gold = puffTree({ h: 4.2, r: 1.5, color: 0xffb060, top: 0xfff0b8, seed: 22, trunk: 0x7a4a8a });
  plant(
    b,
    [pink, gold],
    [
      [2.8, 36.4, 1, 0],
      [2.62, 35.4, 0.8, 1],
      [2.85, 34, 0.8, 0],
      [0.62, 36, 1, 0],
      [0.7, 34, 0.8, 1],
      [4.75, 36.5, 0.9, 0],
      [5.3, 33.5, 0.8, 1],
      [5.25, 36.4, 1, 0],
    ].map(([a, r, s, k]) => [at(a, r).x, at(a, r).z, s, k]),
  );
  const bed = starFlowers({ n: 9, r: 1.2, colors: [0xffffff, 0xffe27a, 0xb8a0ff], stem: 0x4fb08c, seed: 9 });
  b.scatter(
    bed,
    [0.2, 0.75, 1.7, 2.4, 3.3, 4.2, 5.0, 5.8].flatMap((a, i) =>
      [at(a, 22), at(a + 0.1, 31.5)].map((p, k) => ({ ...p, ry: i, s: 0.8 + k * 0.3 })),
    ),
    { far: 92 },
  );
  b.toy.butterflies({ ...at(2.8, 30), colors: [0xffffff, 0xffb0c8, 0xffe27a] });
  b.toy.baby({ x: -153.5, z: 77.5, color: 0xff9fc0, hat: 3 });
  b.npc({
    ...at(5.95, 21.5),
    ry: 1.6,
    name: '지휘자 도레',
    color: 'pink',
    outfit: { hat: 'headphones' },
    lines: ["음표가 떠 있는 건반을 차례로 밟으면 '작은 별'이 돼!", '바깥 고리는 한 바퀴 빙 돌아 봐. 음이 점점 높아져!', '서쪽 끝에서 아기 슬라임이 노래하고 있어. 들려?'],
  });
  b.checkpoint({ x: -93, z: 66, name: '음악 행성' });
  b.chest({ x: -122, z: 119.5, ry: Math.PI, coins: 10 });
  b.coinRing(C.x, null, C.z, 21.5, 16);
  b.coinLine([-90, 70.5], [-100, 74.5], 3);
}
