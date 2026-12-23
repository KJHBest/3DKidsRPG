// 옛 돌 유적: 불로 돌 등불 넷을 밝히면 석상 밑 보물 방이 열린다 (별 2)
import * as LP from '../../../gfx/lowpoly.js';
import * as Ruin from '../model/ruins.js';
import * as Plants from '../model/plants.js';
import { blooms, boulders, put, reserve, trees } from '../tools.js';

const C = { x: -90, z: -98 };
const VAULT = { x: -90, z: -124 };

export function buildRuins(b) {
  const T = b.toy;
  b.zone({ id: 'ruins', name: '옛 돌 유적', x: C.x, z: C.z - 6, r: 38, icon: 'door', color: 0xdccbb8 });
  const y = b.heightAt(C.x, C.z);
  b.add(LP.place(Ruin.mosaic(11, 3), { x: C.x, y: y - 0.02, z: C.z }), { collide: false, cast: false });
  reserve(C.x, C.z, 13);
  // 선돌 고리: 동쪽은 돌문으로 열려 있다
  put(b, Ruin.trilithon(6, 5.8, 3), { x: C.x + 17, z: C.z + 5, ry: Math.PI / 2 - 0.25 }, { keep: 3 });
  for (let i = 0; i < 9; i++) {
    const a = 0.75 + i * 0.6;
    const x = C.x + Math.cos(a) * 18;
    const z = C.z - Math.sin(a) * 15.5;
    if (Math.abs(x - VAULT.x) < 8 && z < C.z) continue;
    if (Math.abs(x - (C.x - 1)) < 4) continue;
    put(b, Ruin.menhir(4 + ((i * 7) % 4) * 0.8, i + 1), { x, z, ry: Math.atan2(C.x - x, C.z - z) }, { keep: 1.6 });
  }
  vault(b);
  T.many(
    'torch',
    [
      [-97.5, -92],
      [-82.5, -92],
      [-98.5, -106.5],
      [-81.5, -106.5],
    ],
    {
      look: 'stone',
      group: 'ruin',
      link: 'ruindoor',
      glow: 0xffb45e,
      hint: '돌 등불이 꺼져 있어. 불 슬라임이면 켤 수 있을 거야!',
      onDone: (g) => g.hint('ruin', '좋아! 돌 등불 넷을 모두 켜면 석상 밑의 문이 열려.'),
    },
  );
  b.elementCoin('fire', -74, null, -88);
  T.memory({ x: -110, z: -84, ry: 0.5, quest: 'play', title: '반짝 돌 외우기' });
  reserve(-112, -89, 6.5);
  T.many(
    'pot',
    [
      [-101, -116],
      [-102.4, -115.2],
      [-100.4, -114.4],
      [-79, -115],
      [-78, -116.4],
    ],
    { color: 0xe0b08a },
  );
  for (const [x, z, h, r] of [
    [-63, -108, 2, 0],
    [-60.6, -112, 3.2, 1],
    [-112, -104, 2.6, 2],
    [-66, -101, 1.2, 0.4],
  ])
    put(b, Ruin.column(h, x & 7), { x, z, ry: r }, { keep: 1.6 });
  b.prop(
    LP.place(Ruin.column(3.2, 5), { rz: Math.PI / 2 - 0.08, y: 0.7 }),
    { x: -114, z: -110, ry: 0.7 },
    { collide: false },
  );
  T.warp({ a: { x: -118, z: -98, ry: Math.PI / 2 }, b: { x: 112, z: -88, ry: -Math.PI / 2 }, look: 'mushroom' });
  reserve(-118, -98, 3);
  T.drum({ x: -71, z: -100.6, n: 1 });
  T.many(
    'critter',
    [
      [-104, -122],
      [-76, -84],
    ],
    { kind: 'mouse' },
  );
  T.butterflies({ x: -100, z: -80, colors: [0xffe07a, 0xffffff, 0xa9dcff] });
  T.many(
    'bush',
    [
      [-120, -112],
      [-118, -114],
      [-62, -84],
      [-60, -86],
    ],
    { color: 0x7fb868, top: 0xd0ea88 },
  );
  T.plate({ x: -106, z: -128.5, link: 'ruinfw', repeat: true });
  T.firework({ x: -112, z: -131, id: 'ruinfw' });
  b.checkpoint({ x: -80, z: -101.4, name: '돌 유적' });
  b.npc({
    x: -78.4,
    z: -92.4,
    ry: 0.9,
    name: '돌돌이',
    color: 'grape',
    outfit: { hat: 'straw' },
    lines: [
      '저 석상은 천 년 전부터 웃고 있었대.',
      '돌 등불 넷에 불을 붙이면 문이 스르르 열린단다.',
      '불의 코인은 돌문 바로 옆에 있어!',
    ],
  });
  b.sign({ x: -66.5, z: -89.5, ry: 1.2, text: '옛 돌 유적. 등불 넷을 밝히는 자, 별을 얻으리!' });
  b.enemy({ x: -92, z: -114, range: 3.4, color: 0x9a77d6 });
  b.heart(-122, null, -92);
  b.coinRing(C.x, null, C.z, 4.4, 10);
  b.coinLine([-62, -92], [-72, -94], 4);
  b.coinLine([-73, -112], [-60, -130], 6);
  const fern = Plants.fern(1, 0x7cc06a);
  for (const [x, z, s] of [
    [-108, -97, 1.4],
    [-80, -96, 1.2],
    [-84, -116.6, 1.2],
    [-97, -117, 1.5],
    [-116, -106, 1.6],
    [-70, -90, 1.1],
    [-99, -84, 1.3],
  ])
    b.prop(fern.clone(), { x, z, s, dy: 0 }, { mat: 'foliage', sway: 0.12, collide: false });
  blooms(b, [
    [-119, -86, 4.4, 1, 1],
    [-121, -83.6, 3.2, 0, 0.8],
    [-65, -118, 4.6, 3, -0.6],
    [-62.6, -120, 3, 4, -0.9],
  ]);
  boulders(
    b,
    [
      [-122, -122, 1.8],
      [-70, -124, 1.4],
      [-108, -76, 1.4],
    ],
    [0xdccbb8, 0xb8d88a],
  );
  trees(b, [
    [-126, -104, 1, 2],
    [-124, -78, 0, 1.8],
    [-116, -124, 1, 2.1],
    [-56, -106, 1, 1.7],
    [-96, -72, 2, 1.8],
  ]);
}

function vault(b) {
  const { solid, deco } = Ruin.vault();
  const y = b.heightAt(VAULT.x, VAULT.z + 4) - 0.1;
  const at = { x: VAULT.x, y, z: VAULT.z };
  b.add(LP.place(solid, at));
  b.add(LP.place(deco, at), { collide: false });
  b.add(LP.place(Ruin.slimeStatue(), { ...at, y: y + 5.6, z: VAULT.z - 0.4, s: 0.86 }));
  b.door({
    id: 'ruindoor',
    x: VAULT.x,
    z: VAULT.z + 3.2,
    y,
    w: 4.2,
    h: 4.4,
    blockW: 4.4,
    hint: '굳게 닫힌 돌문이야. 돌 등불 넷에 불을 붙여 보자!',
  });
  b.star(VAULT.x, y + 1.6, VAULT.z - 1);
  b.coin(VAULT.x - 2, y + 0.9, VAULT.z);
  b.coin(VAULT.x + 2, y + 0.9, VAULT.z);
  reserve(VAULT.x, VAULT.z, 7);
}
