// ⑦ 왕실 마구간: 타원 경주로에서 조랑말을 타고 울타리를 뛰어넘으며 꽃 고리를 통과한다
import * as LP from '../../../gfx/lowpoly.js';
import * as P from '../parts.js';
import { chaseCam } from '../play/ridecam.js';
import { COACH, OVAL } from '../layout.js';

const { C } = P;
const on = (deg, k = 1) => {
  const a = (deg * Math.PI) / 180;
  return [OVAL.x + Math.cos(a) * OVAL.a * k, OVAL.z + Math.sin(a) * OVAL.b * k];
};

/** 지붕 아래 칸칸이 나뉜 마구간. 앞(+Z)이 트여 있다 */
function barn(k, x, z) {
  const w = 15;
  const d = 7;
  const h = 4.6;
  const parts = [LP.box(w, h, 0.6, 0xf4dccc).translate(0, 0, -d / 2)];
  for (let i = 0; i <= 3; i++)
    parts.push(LP.box(0.5, h, d, 0xb0607a, { jitter: 0.04 }).translate((i / 3 - 0.5) * w, 0, 0));
  const slope = 4.6;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const plate = LP.box(w + 1.6 - (i % 2) * 0.2, 0.26, slope / 4 + 0.3, i % 2 ? C.roofRose : C.roofRoseLt, {
        jitter: 0.06,
        seed: i,
      });
      const t = (i + 0.5) / 4;
      parts.push(LP.place(plate, { y: h + 2.5 * (1 - t), z: s * (d / 2 + 0.7) * t, rx: s * 0.56 }));
    }
  }
  // 양 끝 박공벽: 하얀 틀과 하트 창
  for (const s of [-1, 1]) {
    const gable = LP.extrude(
      [
        [-d / 2, 0],
        [d / 2, 0],
        [0, 2.5],
      ],
      0.4,
      0xf4dccc,
    ).rotateY(Math.PI / 2);
    parts.push(gable.translate(s * (w / 2) - 0.2, h, 0));
    for (const zz of [-d / 2 + 0.2, 0, d / 2 - 0.2])
      parts.push(LP.box(0.2, h, 0.4, 0xfff4ec).translate(s * (w / 2 + 0.3), 0, zz));
    parts.push(LP.box(0.2, 0.4, d, 0xfff4ec).translate(s * (w / 2 + 0.3), h - 0.3, 0));
    parts.push(
      LP.ico(0.7, 1, C.gold)
        .scale(0.3, 1, 1)
        .translate(s * (w / 2 + 0.3), h + 1, 0),
    );
  }
  parts.push(LP.box(w + 1.8, 0.4, 0.4, C.gold).translate(0, h + 2.7, 0));
  for (const i of [-1, 1]) parts.push(P.stillPony(i + 1).translate(i * 5, 0, 0.2));
  for (const [hx, hz, s] of [
    [0, -0.8, 1],
    [1.3, -1.6, 0.8],
    [-1.2, -1.8, 0.9],
  ])
    parts.push(LP.cyl(0.9 * s, 0.9 * s, 1.3 * s, 10, 0xf2cc74, { top: 0xffe8a8 }).translate(hx, 0, hz));
  parts.push(LP.torus(0.8, 0.2, 5, 10, C.gold).translate(0, h + 1.2, d / 2 + 0.9));
  const walls = [LP.box(w, h, 0.6, 0).translate(0, 0, -d / 2), LP.box(w + 1, 0.4, d + 1, 0).translate(0, h + 1, 0)];
  for (let i = 0; i <= 3; i++) walls.push(LP.box(0.5, h, d, 0).translate((i / 3 - 0.5) * w, 0, 0));
  for (const i of [-1, 1]) walls.push(LP.box(1.1, 2, 2.4, 0).translate(i * 5, 0, 0.2));
  k.put(LP.merge(parts), { x, z }, { col: LP.merge(walls), far: true });
  k.pool(x, k.y(x, z) + 0.12, z + 4.4, 6, 0xffb060, 0.4);
}

export function stables({ b, k, T, X, ride }) {
  b.zone({ id: 'stable', name: '왕실 마구간', x: OVAL.x, z: OVAL.z, r: 38, icon: 'flag', color: 0xffc890 });
  barn(k, -122, 43);
  // 경주 발판 바로 곁에서 기다리는 조랑말 둘. 발판을 밟으면 태워 준다
  const zone = { x: -70, z: 84, r: 104 };
  const mounts = [51, 41].map((z, i) => ride.vehicle({ kind: P.pony(i), x: -90, z, ry: Math.PI / 2, zone }));
  // 동쪽 직선에서 시작해 한 바퀴
  const rings = [28, 62, 95, 128, 162, 198, 232, 265, 298, 332].map((d) => on(d));
  X.mountRace({
    mounts,
    x: -86,
    z: 46,
    rings,
    r: 2.8,
    time: 60,
    title: '왕실 경마',
    how: '조랑말이 태워 줄게! 꽃 고리를 차례로 지나자!',
    quest: 'knight',
  });
  const jump = P.hurdle(4.6);
  for (const deg of [78, 145, 215, 282]) {
    const [x, z] = on(deg, 1.03);
    const t = Math.atan2(OVAL.b * Math.cos((deg * Math.PI) / 180), -OVAL.a * Math.sin((deg * Math.PI) / 180));
    k.put(jump, { x, z, ry: -t + Math.PI / 2 }, { col: P.boxCol(4.6, 0.9, 0.24) });
  }
  // 바깥 울타리는 모서리에만 무리 지어, 나머지는 열린 풀밭
  const f = P.fence(7, 1.2, 0xfff4fa);
  for (const deg of [112, 124, 136, 224, 236, 248, 170, 190]) {
    const [x, z] = on(deg, 1.34);
    const t = Math.atan2(Math.cos((deg * Math.PI) / 180) * 0.6, -Math.sin((deg * Math.PI) / 180));
    k.put(f, { x, z, ry: -t }, { col: P.boxCol(7, 1.3, 0.3) });
  }
  [on(0, 1.32), on(180, 1.2), on(90, 1.5)].forEach(([x, z], i) =>
    k.flag(x, z, { h: 7, color: [C.rose, 0x6f8af0, 0xffc04a][i], len: 3.6 }),
  );
  T.many(
    'crate',
    [
      [-111, 39.5],
      [-112.3, 40],
      [-131.4, 47],
      [-131, 48.4],
    ],
    { look: 'barrel' },
  );
  T.many(
    'critter',
    [
      [-98, 40],
      [-116, 52],
    ],
    { kind: 'chick' },
  );
  T.baby({ x: -118, z: 38, color: 0xfff0a0 });
  b.npc({
    x: -94,
    z: 52,
    ry: 1.2,
    name: '마부 히힝',
    color: 'orange',
    lines: [
      '조랑말은 달리기를 제일 좋아해!',
      '등에 폴짝 올라타 봐. 울타리는 점프로 넘으면 돼!',
      '꽃 고리를 다 지나면 왕실 기수가 될 수 있어.',
      '큰 마구간 뒤에서 아기 슬라임 목소리가 들려!',
    ],
  });
  b.coinArc([-62, k.y(-62, 40) + 1, 40], [-62, k.y(-62, 28) + 1, 28], 5, 1);
  // 장터에서 마구간, 장미 미로 문, 분수 광장, 해자 다리 앞을 두루 도는 호박 마차
  const stops = { 0: { stop: '장터역', side: 'left' }, 2: { stop: '마구간역' }, 5: { stop: '장미역' } };
  const coach = ride.rail({
    id: 'coach',
    label: '호박 마차',
    car: P.pumpkinCoach(),
    mode: 'loop',
    run: true,
    ground: true,
    line: 'rail',
    speed: 7.5,
    dwell: 3,
    coins: 18,
    quest: 'ride',
    path: COACH.map(([x, z], i) => (stops[i] ? [x, null, z, stops[i]] : [x, null, z])),
  });
  chaseCam(coach, { dist: 7.6, pitch: 0.44, edge: 2 });
  X.greeters({
    x: -26,
    z: 80,
    ride: coach,
    peeps: [[-52, 77], [-60, 74.6], [-56, 86], [-53.4, 102.4], [-38, 98.6], [-36, 107], [-24, 96.4], [-4, 86.4], [9.4, 88], [9.2, 74], [0.4, 62], [6.4, 50.4], [-14, 60.4], [-27, 58.6]],
    lamps: [[-50.6, 68.6], [-67.4, 73], [-65.4, 86], [-52, 107.6], [-40, 108.4], [-27, 104.4], [-10, 91], [8.6, 80], [0, 72], [5.4, 60], [-5, 57.6], [-25, 66]],
  });
}
