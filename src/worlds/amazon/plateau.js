// 하늘 우물의 콩나무, 고원 광장의 세 석상, 구역 10 잃어버린 신전
import * as LP from '../../gfx/lowpoly.js';
import * as L from './layout.js';
import { P, lathe } from './shape.js';
import { pillar, ruinWall, runeStone, slimeStatue, totem } from './ruins.js';
import { Beanstalk } from './beanstalk.js';
import { Guard, Sleeper, TempleDoor, inGorge, inTemple, onPlateau } from './story.js';
import { sunBeams } from './life.js';
import { elephantEar, fern, flowerPatch } from './plants.js';
import { glowShrooms } from './blooms.js';
import { GLOW, LEAF, SOFT, keep, relic } from './kit.js';

export function buildPlateau(b, gorgeGate) {
  keep([0, -126, 14], [-30, -90, 8], [-62, -106, 7], [62, -106, 7], [26, -106, 9], [0, -156, 28]);
  const state = { up: false };
  b.checkpoint({ x: 6, z: -96, r: 9, yaw: 0, name: '하늘 우물' });
  b.checkpoint({ x: 5.4, z: -123, r: 9, yaw: 0, name: '고원 광장' });

  const stalk = new Beanstalk(b, {
    x: L.WELL.x,
    z: L.WELL.z - 1,
    top: 20,
    onGrown(game) {
      state.up = true;
      b.level.signal('lift', game);
    },
  });
  b.entity(stalk);
  b.coinRing(L.WELL.x, null, L.WELL.z - 1, 9, 10);
  wellGarden(b);

  // 석상 셋과 신전 문
  const door = new TempleDoor(b.level, {
    id: 'temple',
    x: 0,
    y: b.heightAt(0, L.GATE_Z),
    z: L.GATE_Z,
    needs: 3,
    w: 13,
    h: 7,
    blockW: 17,
    blockH: 40,
    color: 0xe8c98a,
    trim: P.gold,
  });
  b._e(door);
  const wake = (game) => b.level.signal('temple', game);
  const statues = [
    ['ice', -30, -90, [-24, -97]],
    ['fire', -62, -106, [-54, -101]],
    ['water', 62, -106, [54, -101]],
  ];
  for (const [el, x, z, coin] of statues) {
    b.entity(new Sleeper(b, { el, x, z, ry: Math.atan2(-x, -124 - z), onWake: wake }));
    b.elementCoin(el, coin[0], null, coin[1]);
  }
  b.npc({
    x: -6.6,
    z: -121,
    ry: 0.6,
    name: '신전지기 솔솔이',
    color: 'white',
    lines: [
      '신전 문은 석상 셋이 모두 깨어나야 열려.',
      '불 석상은 왼쪽, 물 석상은 오른쪽, 얼음 석상은 우물 옆 언덕!',
      '석상 옆의 코인을 먹고 톡 쏘아 주렴.',
    ],
  });
  b.sign({ x: 9.6, z: -128, ry: -0.5, text: '왼쪽: 앵무새 숲 / 오른쪽: 공룡 골짜기 / 앞: 신전' });
  b.toy.many(
    'crate',
    [
      [12, -120],
      [13.4, -119],
      [12.6, -121.6],
      [-13, -128],
    ],
    { look: 'pot' },
  );
  b.toy.many(
    'bush',
    [
      [-14, -118],
      [16, -127],
      [40, -92],
      [-44, -92],
    ],
    { flowers: true, color: 0x7fb84a, top: 0xf0f08a },
  );
  b.enemy({ x: -40, z: -108, range: 3, axis: 'z', color: 0x8a6fd8 });
  b.enemy({ x: 40, z: -108, range: 3, axis: 'z', color: 0x8a6fd8 });
  b.coinLine([-10, null, -117], [-52, null, -106], 9);
  b.coinLine([10, null, -117], [52, null, -106], 9);

  // 마을과 고원을 잇는 덩굴 승강기: 콩나무가 자란 뒤부터 움직인다
  b.ride.rail({
    id: 'lift',
    label: '덩굴 승강기',
    car: 'gondola',
    locked: true,
    lockedHint: '덩굴이 잠들어 있어. 하늘콩이 자라면 움직일 거야!',
    colors: { body: 0x7fd06a, trim: P.magenta },
    track: { post: P.bark, sign: 0xffc04d },
    path: [
      [24, null, 28, { stop: '나무집 마을' }],
      [25, 30, -20],
      [26, 34, -70],
      [26, null, -106, { stop: '고원 광장' }],
    ],
  });

  temple(b);
  b.entity(
    new Guard(b, [
      {
        in: (x, y, z) => z > 187.5,
        open: () => false,
        back: [0, 150],
        yaw: 0,
        msg: '강 건너는 깊은 숲이야. 나루로 돌아가자!',
      },
      { in: inTemple, open: () => door.n >= 3, back: [0, -124], yaw: 0, msg: '신전 문을 먼저 열어야 해!' },
      { in: onPlateau, open: () => state.up, back: [-6, -9], yaw: 0, msg: '고원은 하늘콩을 타고 올라가야 해!' },
      { in: inGorge, open: () => !gorgeGate.active, back: [88, 17], yaw: 0, msg: '덩굴문을 먼저 열어 보자!' },
    ]),
  );
  return { state, door, stalk };
}

/** 고원 광장에서 계단을 올라 무지개 문까지 */
function temple(b) {
  b.zone({ id: 'temple', name: '잃어버린 신전', x: 0, z: -150, r: 34, y: 27, dy: 9, icon: 'star', color: 0xffe08a });
  b.checkpoint({ x: 5, z: -153, r: 8, yaw: 0, name: '잃어버린 신전' });
  b.goal({ x: 0, z: -168 });
  // 문 양옆 담과 석상
  for (const s of [-1, 1]) {
    b.prop(ruinWall(9, 8, { seed: s + 3 }), { x: s * 13, z: -133.6 }, {});
    b.prop(pillar(10, false, 2 + s), { x: s * 7.8, z: -132.4, s: 1.1 }, {});
    relic(b, slimeStatue({ r: 2.2, h: 3.4, seed: 7 + s }), { x: s * 12, z: -129 });
    relic(b, totem({ seed: s + 2 }), { x: s * 9.4, z: -152, s: 1.3 });
    relic(b, runeStone(s + 2), { x: s * 13, z: -160, s: 1.3 });
  }
  const cols = [
    [-19, -156, 7],
    [-19, -164, 4],
    [-19, -172, 8],
    [19, -156, 4],
    [19, -164, 8],
    [19, -172, 6],
  ];
  cols.forEach(([x, z, h], i) => b.prop(pillar(h, h < 7, i), { x, z, s: 1.2 }, {}));
  pyramid(b);
  b.coinLine([0, null, -138], [0, null, -149], 6);
  b.coinRing(0, null, -160, 5, 12);
  b.toy.many(
    'lantern',
    [
      [-6, -158],
      [6, -158],
      [-6, -165],
      [6, -165],
    ],
    { look: 'stone', any: true, group: 'templeLights', link: 'templeworks' },
  );
  b.toy.firework({ x: -14, z: -168, id: 'templeworks', h: 18 });
  b.toy.firework({ x: 14, z: -168, id: 'templeworks', h: 18 });
  sunBeams(
    b,
    [
      { x: 0, y: 30, z: -166, h: 40, r: 6, tilt: 0.2 },
      { x: -14, y: 30, z: -158, h: 36, r: 3, tilt: 0.2, a: 0.7 },
      { x: 15, y: 30, z: -160, h: 36, r: 3, tilt: 0.2, a: 0.7 },
    ],
    0xffe6a0,
  );
}
/** 뒤편에 우뚝 선 계단 피라미드와 커다란 슬라임 왕관 */
function pyramid(b) {
  const parts = [];
  for (let i = 0; i < 6; i++) {
    const w = 46 - i * 6.6;
    parts.push(
      LP.bevelBox(w, 5, 24 - i * 2.6, 0.5, i % 2 ? 0xe8cc94 : 0xf3dfb2, { top: 0xfff3d2 }).translate(
        0,
        i * 4.8,
        -i * 0.6,
      ),
    );
    for (const s of [-1, 1])
      parts.push(LP.box(1.6, 1.4, 1.6, P.gold).translate(s * (w / 2 - 1.2), i * 4.8 + 4.8, 9 - i * 1.5));
  }
  const at = { x: 0, y: 28, z: -194 };
  b.prop(LP.merge(parts), at, { collide: false, far: true });
  const head = slimeStatue({ r: 7, h: 10, seed: 5 });
  b.prop(head.stone, { ...at, y: 56, z: -195 }, { collide: false, far: true });
  b.prop(head.eyes, { ...at, y: 56, z: -195 }, { ...GLOW, collide: false, far: true });
  const arch = lathe(
    [
      [5.4, 0],
      [5.8, 0.6],
      [5.6, 1.2],
      [5.2, 1.3],
    ],
    18,
    P.gold,
    { top: 0xfff0a0 },
  );
  b.prop(arch, { x: 0, z: -168, y: b.heightAt(0, -168) - 0.9 }, SOFT);
}

/** 우물 바닥 둘레의 비밀 정원. 콩나무와 잎 계단 아래는 비워 둔다 */
function wellGarden(b) {
  const plants = [
    fern({ seed: 3, n: 8, len: 2.4, color: 0x249a8c, top: 0x9ff0cc }),
    elephantEar({ seed: 4, s: 1.6, color: 0x2c9a66, top: 0xb8f08a, heart: 0xff8ac0 }),
    flowerPatch({ seed: 5, n: 12, rad: 1.5, color: 0xe0568f, top: 0xffc0dc }),
    flowerPatch({ seed: 6, n: 12, rad: 1.5, color: 0xff9a3c, top: 0xffe08a }),
  ];
  const caps = [glowShrooms({ seed: 8 }), glowShrooms({ seed: 9 })];
  for (let i = 0; i < 26; i++) {
    const a = 0.45 + (i / 25) * (Math.PI * 2 - 0.9); // 동굴 쪽(+z) 입구는 비운다
    const r = 11.4 - (i % 3) * 0.7;
    const [x, z] = [L.WELL.x + Math.sin(a) * r, L.WELL.z + Math.cos(a) * r];
    if (Math.hypot(x - 6, z + 96) < 3) continue;
    if (i % 5 === 4) relic(b, caps[i % 2], { x, z, ry: i, s: 1.7 }, false);
    else b.prop(plants[(i * 3) % 4], { x, z, ry: i * 1.9, s: 0.9 + (i % 4) * 0.12 }, LEAF);
  }
}
