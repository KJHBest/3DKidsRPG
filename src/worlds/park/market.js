// 왁자지껄 장터: 큰 천막, 네 가지 놀이, 불붙은 팝콘 기계
import * as LP from '../../gfx/lowpoly.js';
import { avenue, benches, facing, groves, planters, post } from './decor.js';
import { CREAM, GOLD, bigTop, pane, range, stall } from './shapes.js';
import { MARKET, ROADS } from './layout.js';

const { merge, cyl, ico } = LP;
const [X, Z] = [MARKET.x, MARKET.z];
/** 가운데에서 바깥을 보고 노는 발판: 마당이 바깥쪽에 펼쳐진다 */
const outward = (dx, dz) => ({ x: X + dx, z: Z + dz, ry: Math.atan2(-dx, -dz) });

/** 튀긴 옥수수 한 알 */
export const kernel = (s = 0.4, warm = 0, d = 1) =>
  merge([
    ico(s, d, warm ? 0xffc84a : 0xffe08c),
    ico(s * 0.72, d, 0xfff0b8).translate(s * 0.7, s * 0.2, 0),
    ico(s * 0.66, d, 0xffe79a).translate(-s * 0.5, s * 0.5, s * 0.3),
    ico(s * 0.6, d, 0xffffff).translate(0.1 * s, 0.1 * s, -s * 0.75),
  ]);

export function buildMarket(b) {
  const T = b.toy;
  const tent = { x: X - 27, z: Z - 2, ry: Math.PI / 2 };
  const top = bigTop({ r: 10, h: 6.4, colors: [0xff6276, CREAM] });
  const p = { ...tent, y: b.heightAt(tent.x, tent.z) - 0.15 };
  b.add(LP.place(top, p), { far: true, collider: LP.place(cyl(10.2, 10.4, 7, 20, 0), p) });
  b.add(LP.place(pane(4.4, 5, 0xffb15c, {}), { x: tent.x + 10.75, z: tent.z, y: p.y + 0.1, ry: Math.PI / 2 }), {
    mat: 'softglow',
    collide: false,
    cast: false,
  });
  range(10, (i) => {
    const a = (i / 10) * Math.PI * 2;
    b.lights.string([tent.x, p.y + 17, tent.z], [tent.x + Math.sin(a) * 11, p.y + 6.4, tent.z + Math.cos(a) * 11], {
      sag: 0.6,
      gap: 1.8,
      r: 0.2,
    });
  });

  T.whack({ ...outward(20.5, 12), quest: 'game', title: '두더지 콩콩', dirt: 0xe8b98a });
  T.targets({ ...outward(16, -13), quest: 'game', title: '오리 과녁', move: 1.2 });
  T.bowling({ ...outward(-13, -19), quest: 'game', title: '데굴데굴 볼링' });
  const pop = kernel(0.4);
  T.catchFalling({
    ...outward(-9, 21),
    quest: 'game',
    title: '팝콘 받기',
    how: '떨어지는 팝콘을 받아!',
    geos: [pop, kernel(0.36, 1)],
    r: 6.5,
  });

  const s = [
    [X + 14, Z + 14.6, [0xffc14f, CREAM], 'cone'],
    [X + 5.8, Z + 21.4, [0x7ab8f0, CREAM], 'plush'],
    [X - 19, Z + 15, [0xb48cf0, CREAM], 'plush'],
    [X + 6, Z - 20.6, [0x66c08a, CREAM], 'cone'],
  ];
  for (const [x, z, colors, goods] of s) b.prop(stall({ colors, goods }), { x, z, ry: facing([x, z], [X, Z]) });
  T.many(
    'crate',
    [
      [X + 18.4, Z - 6.6],
      [X + 19.6, Z - 6.2],
      [X + 3.4, Z + 18.4],
      [X + 15.6, Z - 20],
    ],
    { look: 'barrel' },
  );
  T.many(
    'crate',
    [
      [X - 14.6, Z - 15],
      [X + 12.6, Z + 20.6],
    ],
    { look: 'gift' },
  );
  T.drum({ x: X - 13, z: Z - 11, n: 2, color: 0xff7f8f });
  T.drum({ x: X - 15.6, z: Z - 9, n: 6, color: 0x7ab8f0 });
  T.ball({ x: X + 24, z: Z + 16, look: 'soccer' });
  T.goalNet({ x: X + 33, z: Z + 26, ry: facing([X + 33, Z + 26], [X + 24, Z + 16]), keeper: true });
  T.critter({ x: X + 26, z: Z - 28, kind: 'mouse' });
  T.many('pinwheel', [
    [X + 24, Z + 1.6],
    [X - 3.6, Z - 17],
    [X + 5.4, Z - 17.4],
  ]);
  T.many(
    'bush',
    [
      [X - 32, Z + 18],
      [X - 34, Z + 16],
      [X + 34, Z - 8],
      [X + 36, Z - 10],
    ],
    { berry: 0xff6b6b },
  );
  T.bell({ x: X + 10.6, z: Z + 22.6, ry: Math.PI + 0.4 });
  b.npc({
    x: X + 14.6,
    z: Z - 4.4,
    ry: 1.2,
    name: '팝콘 아저씨',
    color: 'peach',
    lines: ['큰일이야! 팝콘 기계에 불이 붙었어!', '파란 물 코인을 먹고 불을 꺼 줘!'],
  });
  b.sign({ x: X + 24.5, z: Z - 3.4, ry: 1.5, text: '놀이 셋을 이기면 상품이 있어!', icon: 'game' });
  b.chest({ x: X - 36, z: Z + 7, ry: 1.2, coins: 12 });

  // 장터를 덮는 전구 줄: 가운데 팝콘 기계 지붕에서 바깥 기둥으로
  const spots = [22, 64, 113, 152, 206, 236, 262, 296, 327].map((d) => (d / 180) * Math.PI);
  const n = spots.length;
  for (let i = 0; i < n; i++) {
    const a = spots[i];
    const [x, z] = [X + Math.sin(a) * 17.6, Z + Math.cos(a) * 17.6];
    const a2 = spots[(i + 1) % n];
    b.prop(
      merge([cyl(0.13, 0.2, 7.2, 6, 0xe8715c), cyl(0.36, 0.5, 0.36, 8, CREAM), ico(0.24, 0, GOLD).translate(0, 7.3, 0)]),
      { x, z },
      { collide: false },
    );
    post(b, x, z, 0.3, 5);
    b.lights.string([X, MARKET.y + 9.6, Z], [x, MARKET.y + 7.2, z], { sag: 1.4, gap: 1.8 });
    b.lights.string([x, MARKET.y + 7.1, z], [X + Math.sin(a2) * 17.6, MARKET.y + 7.1, Z + Math.cos(a2) * 17.6], {
      sag: 1,
      gap: 1.7,
    });
  }
  avenue(b, ROADS[4].pts, { every: 11, off: 5.2, color: 0xe8715c, from: 5, to: 38 });
  avenue(b, ROADS[10].pts, { every: 10, off: 4.6, color: 0xe8715c, skip: (x, z) => z > 78 || z < 36 });
  planters(
    b,
    [
      [X + 14.5, Z - 9.5],
      [X - 6, Z + 17.6],
      [X - 15.6, Z + 5.4],
      [X - 15.6, Z - 5.2],
    ],
    0xffc14f,
  );
  benches(
    b,
    [
      [X + 15.8, Z + 9, -2.1],
      [X - 8.6, Z - 15.4, 0.5],
    ],
    0xff9a7a,
  );
  groves(b, 'peach', [
    [X - 34, Z + 26, 8, 5],
    [X + 24, Z - 34, 4, 2],
    [X + 14, Z + 34, 7, 3],
  ]);
  groves(b, 'round', [
    [X - 40, Z - 14, 7, 4],
    [X + 28, Z + 34, 7, 3],
    [X - 26, Z + 38, 7, 3],
  ]);
  groves(
    b,
    'flower',
    [
      [X + 30, Z + 2, 7, 8],
      [X - 24, Z + 24, 7, 8],
    ],
    { gap: 1.5, scale: [0.8, 1.4] },
  );
}
