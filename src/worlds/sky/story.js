// 줄거리 관문을 놓는다: 별등 셋, 별 문, 별자리, 무지개 문 + 봇이 따라가는 길(안내 화살표도 이 길을 쓴다)
import { COURT, CRATER, ROCK, LAGOON } from './map.js';
import { StarLamp } from './lamps.js';
import { Constellation } from './stars.js';
import { GreatRainbow } from './scenery.js';

const gapPoint = (c, k) => [c.x + Math.cos(c.gap) * k, c.z + Math.sin(c.gap) * k];
const facing = (c) => Math.PI / 2 - c.gap;
export const GEYSER = [124, -49.6];
const DOOR = [0, -17.5];
const STARS = [
  [-6.5, -111.5, 'fire'],
  [0, -118, 'water'],
  [6.5, -111.5, 'ice'],
];
/** 별 계단: 천문대 북쪽 끝 → 소원의 나무 */
const STEPS = [
  [-1.1, 24.3, -134.8],
  [1.1, 25.55, -137.6],
  [-1.1, 26.8, -140.4],
  [1.1, 28.05, -143.2],
  [-1.1, 29.3, -146],
  [0, 30.5, -148.8],
];

/** 바위 울타리 위로 뛰어넘지 못하게 보이지 않는 벽을 두른다(문이 있는 쪽은 비운다) */
function fence(b, c, height) {
  const n = 18;
  const len = (Math.PI * 2 * c.r) / n + 0.6;
  for (let i = 0; i < n; i++) {
    const a = c.gap + ((i + 0.5) / n) * Math.PI * 2;
    if (Math.cos(a - c.gap) > 0.92) continue;
    const [x, z] = [c.x + Math.cos(a) * c.r, c.z + Math.sin(a) * c.r];
    b.wall(x, b.heightAt(c.x, c.z), z, 0.8, height, len, -a);
  }
}

/** 별등이 있는 곳(켜는 순서는 자유) */
const LAMPS = ['유리 별 정원', '달나라', '고래 바다'];

/** 돌려주는 함수는 월드를 다 지은 뒤에 부른다: 하다 말고 나갔으면 켠 별등과 별자리를 이어 간다 */
export function buildStory(b) {
  const rainbow = b.entity(new GreatRainbow(b.level));
  const lamps = [];
  const lamp = (o) => {
    lamps.push(b.entity(new StarLamp(b, { ...o, key: 'plot:lamp' + lamps.length })));
  };
  const left = () => {
    const where = LAMPS.filter((_, i) => lamps[i].active).join(', ');
    return `아직 안 켠 별등이 있어! ${where}에 가 보자!`;
  };
  const lit = (i, msg) => (game) => {
    rainbow.light(i);
    game.toast(msg);
  };
  // 유리 정원: 얼음벽 → 얼음 속 별등
  const [gx, gz] = gapPoint(COURT, COURT.r + 1.4);
  b.iceWall({ x: gx, z: gz, w: 8, h: 6, d: 1.6, ry: facing(COURT), blockW: 9.5 });
  lamp({
    x: COURT.x,
    z: COURT.z,
    el: 'fire',
    name: '유리 별등',
    onLit: lit(0, '유리 별등이 켜졌어! 무지개가 돌아온다!'),
  });
  b.elementCoin('fire', -119, undefined, -47);
  b.elementCoin('fire', -103, undefined, -52);
  // 달나라: 불길 → 불길 속 별등
  const [cx, cz] = gapPoint(CRATER, CRATER.r + 1.4);
  b.fireWall({ x: cx, z: cz, w: 8, h: 5, d: 1.6, ry: facing(CRATER), blockW: 9.5 });
  lamp({
    x: CRATER.x,
    z: CRATER.z,
    el: 'water',
    name: '달 별등',
    onLit: lit(1, '달 별등이 켜졌어! 무지개가 돌아온다!'),
  });
  b.elementCoin('water', 110, undefined, 60);
  b.elementCoin('water', 122, undefined, 62);
  // 고래 바다: 물을 얼려 건너기 → 분수를 얼려 오르기 → 물기둥 속 별등
  b.liquid({
    type: 'water',
    x: LAGOON.x,
    z: LAGOON.z,
    w: 60,
    d: 60,
    y: LAGOON.water,
    shallow: 0x7ff0dc,
    deep: 0x1f9cc4,
    foam: 0xffffff,
  });
  b.geyser({ x: GEYSER[0], z: GEYSER[1], y: LAGOON.water - 0.4, h: 3.4, r: 1.5, color: 0xff9f8a });
  lamp({
    x: ROCK.x,
    z: ROCK.z - 1.2,
    el: 'ice',
    name: '바다 별등',
    onLit: lit(2, '바다 별등이 켜졌어! 무지개가 돌아온다!'),
  });
  b.elementCoin('ice', 118, undefined, -15);
  b.elementCoin('ice', 88, undefined, -36);
  b.elementCoin('ice', ROCK.x + 4, undefined, ROCK.z + 3);
  // 별 문
  const door = b.door({
    id: 'stardoor',
    x: DOOR[0],
    z: DOOR[1],
    y: b.heightAt(...DOOR) - 0.2,
    w: 8,
    h: 7,
    needs: 3,
    blockW: 9.4,
    blockH: 13,
    color: 0x5a63b8,
    trim: 0xffcf5e,
    more: left,
  });
  // 문 옆 섬 끝에서 다리로 뛰어 들어가지 못하게 다리 양옆을 높이 막는다
  for (const side of [-1, 1]) b.wall(DOOR[0] + side * 4.5, b.heightAt(...DOOR) - 1, DOOR[1] - 14, 0.6, 16, 28);
  fence(b, COURT, 22);
  fence(b, CRATER, 34);
  // 별자리 + 별 계단 + 무지개 문
  const goal = b.goal({ x: 0, z: -186, y: b.heightAt(0, -186), locked: true, hint: () => (constellation.awake ? '별자리 광장의 별 셋을 불, 물, 얼음으로 깨우면 문이 열려!' : left()) });
  const constellation = b.entity(new Constellation(b, { spots: STARS, steps: STEPS, onDone: () => (goal.unlock(), b.party?.open()) }));
  b.elementCoin('fire', -8, undefined, -103);
  b.elementCoin('water', 0, undefined, -101);
  b.elementCoin('ice', 8, undefined, -103);
  return () => {
    lamps.forEach((l, i) => {
      if (!b.did(l.o.key)) return;
      l.resume();
      rainbow.light(i);
    });
    const n = lamps.filter((l) => !l.active).length;
    door.resume(n);
    constellation.resume(n, (key) => b.did(key));
  };
}

const lampLit = (i) => (g) => g.level.entities.filter((e) => e.constructor === StarLamp)[i].lit > 0;
const starLit = (i) => (g) => !g.level.entities.find((e) => e.constructor === Constellation).stars[i].active;
const gateOpen = (key) => (g) => !g.level.entities.some((e) => e.hintKey === key && e.active);

export const ROUTE = [
  { to: [0, 152] },
  { to: [0, 128] },
  { to: [0, 100] },
  { to: [0, 76] },
  { to: [0, 52] },
  { to: [-15, 38], r: 2 },
  // ① 유리 별 정원
  { to: [-26, 11] },
  { to: [-43, 2.6] },
  { to: [-64, -10] },
  { to: [-86, -23] },
  { to: [-103, -33] },
  { to: [-116, -43], r: 1.5 },
  { to: [-119, -47], element: 'fire' },
  { to: gapPoint(COURT, COURT.r + 6), attack: true, until: gateOpen('icewall') },
  { to: gapPoint(COURT, 4.6), attack: true, until: lampLit(0) },
  { to: gapPoint(COURT, COURT.r + 7) },
  { to: [-116, -42], r: 2 },
  { to: [-103, -33] },
  { to: [-86, -23] },
  { to: [-64, -10] },
  { to: [-43, 2.6] },
  { to: [-26, 12], r: 2 },
  { to: [-14, 28], r: 2 },
  // ② 달나라
  { to: [0, 42], r: 2 },
  { to: [28, 40] },
  { to: [47, 43.4] },
  { to: [66, 49.5] },
  { to: [86, 56] },
  { to: [104, 60] },
  { to: [110, 60], element: 'water' },
  { to: gapPoint(CRATER, CRATER.r + 6.5), attack: true, until: gateOpen('firewall') },
  { to: gapPoint(CRATER, 4.8), attack: true, until: lampLit(1) },
  { to: gapPoint(CRATER, CRATER.r + 5) },
  // ③ 고래 바다
  { to: [117, 41], r: 2 },
  { to: [124, 28] },
  { to: [123.5, 12] },
  { to: [123, -5] },
  { to: [120, -12] },
  { to: [118, -15], element: 'ice' },
  { to: [122, -28], t: 16 },
  {
    to: [123.6, -43],
    attack: true,
    t: 16,
    until: (g) => !g.level.entities.find((e) => e.pos?.x === GEYSER[0] && e.pos?.z === GEYSER[1]).active,
  },
  { to: GEYSER, jump: true, double: true, r: 0.7 },
  { to: [124, -54.4], jump: true, double: true, r: 1 },
  { to: [124, -55], attack: true, until: lampLit(2) },
  { to: [119, -57], r: 1 },
  { to: [106, -42], t: 14 },
  { to: [90, -34], t: 14 },
  { to: [90, -26] },
  { to: [81, -25] },
  { to: [62, -12] },
  { to: [42, 1] },
  { to: [26, 14] },
  { to: [8, 12], r: 2 },
  // ④ 천문대 별자리
  { to: [0, -10], until: (g) => g.level.entities.find((e) => e.id === 'stardoor' && e.gems).t >= 1 },
  { to: [0, -30] },
  { to: [0, -56] },
  { to: [0, -78] },
  { to: [-5, -99] },
  { to: [-8, -103], element: 'fire' },
  { to: [-6.8, -107.6], attack: true, until: starLit(0) },
  { to: [0, -101], element: 'water' },
  { to: [0, -113.6], attack: true, until: starLit(1) },
  { to: [8, -103], element: 'ice' },
  { to: [6.8, -107.6], attack: true, until: starLit(2) },
  { to: [2, -106] },
  { to: [3.4, -118], r: 1.2 },
  { to: [0, -129], wait: 1.5 },
  // ⑤ 별 계단 → 소원의 나무
  ...STEPS.map(([x, y, z]) => ({ to: [x, y, z], jump: true, r: 0.9 })),
  { to: [0, -153], jump: true },
  { to: [0, -172] },
  { to: [0, -186], t: 12 },
];
