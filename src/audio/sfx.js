// 효과음 표. a: Audio, o: 옵션(공통 o.v 크기 배율은 Audio.sfx 가 처리)
const PENTA = [0, 2, 4, 7, 9];
export const SFX = {
  coin: (a, { combo = 1 }) => {
    const i = Math.min(combo - 1, 14),
      n = 76 + PENTA[i % 5] + 12 * Math.floor(i / 5);
    a._seq('musicbox', [n, n + 7], 0.06, 0.9);
  },
  jump: (a) => a._slide(260, 620, 0.17, { v: 0.26, type: 'triangle' }),
  jump2: (a) => {
    a._slide(420, 980, 0.2, { v: 0.24, type: 'triangle' });
    a._hiss(2500, 5200, 0.16, { v: 0.07 });
  },
  land: (a, { v = 0.5 }) => {
    a._slide(210, 90, 0.12, { v: 0.12 + v * 0.22 });
    a._hiss(700, 300, 0.1, { v: 0.08 * v });
  },
  bounce: (a) => {
    a._slide(190, 880, 0.32, { v: 0.32, type: 'triangle', bend: 0.7 });
    a._slide(380, 1500, 0.26, { v: 0.1, at: 0.04 });
  },
  bump: (a) => {
    a._slide(320, 140, 0.13, { v: 0.25, type: 'square' });
    a._hiss(1200, 500, 0.12, { v: 0.12 });
  },
  stomp: (a) => {
    a._slide(520, 110, 0.2, { v: 0.32, type: 'triangle' });
    a._seq('marimba', [79, 84], 0.06, 0.7);
  },
  hurt: (a) => {
    a._slide(620, 210, 0.3, { v: 0.24, type: 'square' });
  },
  bubble: (a) => {
    for (let i = 0; i < 5; i++) a._slide(300 + i * 90, 620 + i * 130, 0.12, { v: 0.16, at: i * 0.08 });
  },
  pop: (a) => {
    const r = a.vary(0.12);
    a._slide(900 * r, 1700 * r, 0.06, { v: 0.3 });
    a._hiss(3500, 1500, 0.05, { v: 0.15 });
  },
  fall: (a) => a._slide(760, 130, 0.6, { v: 0.2, type: 'triangle' }),
  splash: (a) => {
    a._hiss(1600, 400, 0.5, { v: 0.4, q: 0.6 });
    a._slide(500, 160, 0.25, { v: 0.16 });
  },
  sizzle: (a) => {
    a._hiss(5200, 2400, 0.7, { v: 0.26, q: 0.8 });
  },
  element_fire: (a) => {
    a._hiss(400, 2600, 0.55, { v: 0.4, q: 0.7 });
    a._seq('brass', [60, 64, 67, 72], 0.08, 0.9);
  },
  element_water: (a) => {
    for (let i = 0; i < 6; i++) a._slide(420 + i * 110, 820 + i * 160, 0.13, { v: 0.14, at: i * 0.05 });
    a._seq('bell', [67, 71, 74, 79], 0.08, 0.9);
  },
  element_ice: (a) => {
    a._hiss(6000, 9500, 0.5, { v: 0.12, q: 4 });
    a._seq('bell', [79, 83, 86, 91, 95], 0.06, 0.8);
  },
  shoot_fire: (a) => {
    a._hiss(900, 300, 0.25, { v: 0.3 });
    a._slide(520, 200, 0.18, { v: 0.14, type: 'sawtooth' });
  },
  shoot_water: (a) => a._slide(300, 900, 0.14, { v: 0.26 }),
  shoot_ice: (a) => {
    a._slide(1500, 2600, 0.14, { v: 0.12, type: 'triangle' });
    a._hiss(7000, 9000, 0.12, { v: 0.1, q: 3 });
  },
  gate_hit: (a) => {
    a._slide(300, 180, 0.14, { v: 0.25, type: 'triangle' });
    a._hiss(2600, 1300, 0.14, { v: 0.16 });
  },
  melt: (a) => {
    a._hiss(4200, 700, 1.1, { v: 0.26 });
    for (let i = 0; i < 6; i++) a._slide(1500 - i * 140, 900 - i * 90, 0.16, { v: 0.09, at: i * 0.09 });
  },
  extinguish: (a) => a._hiss(6500, 900, 1.2, { v: 0.36, q: 0.5 }),
  burn: (a) => {
    for (let i = 0; i < 8; i++) a._hiss(900 + Math.random() * 1500, 500, 0.12, { v: 0.2, at: i * 0.09 });
    a._hiss(500, 1600, 0.9, { v: 0.2, q: 0.6 });
  },
  ignite: (a) => {
    a._hiss(300, 2200, 0.45, { v: 0.34, q: 0.6 });
    a._seq('marimba', [67, 74], 0.09, 0.9);
  },
  grow: (a) => {
    [60, 62, 64, 67, 69, 72, 76, 79].forEach((n, i) => a._note('marimba', n, a.ctx.currentTime + i * 0.075, 0.1, 0.8, a.out));
    a._slide(180, 720, 0.7, { v: 0.12, type: 'triangle' });
  },
  freeze: (a) => {
    a._hiss(9000, 5200, 0.4, { v: 0.16, q: 3 });
    a._seq('bell', [95, 91, 86], 0.05, 0.7);
  },
  floe: (a) => a._seq('bell', [88 + PENTA[Math.floor(Math.random() * 5)]], 0.05, 0.28),
  door: (a) => {
    a._hiss(180, 110, 1.5, { v: 0.5, q: 0.8 });
    a._seq('brass', [55, 62, 67], 0.16, 0.8);
  },
  solve: (a) => a._seq('musicbox', [72, 76, 79, 84], 0.09, 1),
  chest: (a) => {
    a._slide(150, 320, 0.25, { v: 0.16, type: 'triangle' });
    a._seq('musicbox', [67, 71, 74, 79, 83], 0.07, 1);
  },
  checkpoint: (a) => a._seq('bell', [72, 79, 84], 0.11, 1),
  star: (a) => {
    a._seq('musicbox', [76, 79, 84, 88, 91, 96], 0.085, 1.2);
    a._hiss(7000, 10000, 0.8, { v: 0.06, q: 5 });
  },
  heart: (a) => a._seq('bell', [76, 83], 0.1, 0.9),
  talk: (a) => {
    for (let i = 0; i < 4; i++)
      a._slide(420 + Math.random() * 320, 380 + Math.random() * 380, 0.07, { v: 0.14, at: i * 0.075, type: 'triangle' });
  },
  clear: (a) => {
    a._seq('brass', [67, 67, 67, 72, null, 67, 72, 76, 79], 0.13, 1.1);
    a._seq('musicbox', [null, null, null, 84, 88, 91, 96, 100, 103], 0.13, 1);
  },
  ui_click: (a) => a._slide(520, 760, 0.07, { v: 0.2, type: 'triangle' }),
  ui_open: (a) => a._seq('marimba', [67, 72], 0.05, 0.7),
  buy: (a) => a._seq('musicbox', [79, 84, 88, 91], 0.07, 1.1),
  deny: (a) => a._slide(230, 170, 0.18, { v: 0.2, type: 'square' }),
  boss_hit: (a) => {
    a._slide(300, 60, 0.5, { v: 0.4, type: 'sawtooth' });
    a._seq('brass', [60, 63, 66], 0.07, 1);
  },
  boss_slam: (a) => {
    a._slide(120, 32, 0.45, { v: 0.6 });
    a._hiss(500, 120, 0.4, { v: 0.35 });
  },

  // ── 놀이기구와 장난감 ─────────────────────────────────
  zone: (a) => {
    a._seq('bell', [67, 74, 79], 0.12, 0.75);
    a._seq('soft', [55, null, 62], 0.12, 0.5);
  },
  quest: (a) => {
    a._seq('marimba', [72, 76, 79, null, 84], 0.085, 1);
    a._seq('bell', [null, null, null, null, 91], 0.085, 0.6);
  },
  tick: (a) => a._slide(1250, 900, 0.045, { v: 0.2, type: 'triangle' }),
  warp: (a) => {
    a._slide(240, 1500, 0.55, { v: 0.17, type: 'triangle' });
    a._slide(360, 2250, 0.5, { v: 0.07, at: 0.06 });
    a._hiss(500, 6500, 0.6, { v: 0.12, a: 0.2, q: 1.4 });
    a._seq('bell', [null, null, null, null, null, 84, 91], 0.085, 0.6);
  },
  ride_start: (a) => {
    a._seq('bell', [79, 79], 0.13, 0.75);
    a._seq('organ', [null, null, 67, 71, 74, 79], 0.1, 0.8);
  },
  ride_end: (a) => {
    a._seq('organ', [79, 74, 71, 67], 0.1, 0.7);
    a._seq('bell', [null, null, null, null, 72], 0.1, 0.6);
  },
  whoosh: (a) => {
    const r = a.vary(0.18);
    a._hiss(380 * r, 1500 * r, 0.42, { v: 0.34, a: 0.17, q: 1.1, back: 0.5 });
  },
  // 레일 이음매: 귀에 거슬리지 않게 낮고 짧은 나무 소리
  clack: (a) => {
    const r = a.vary(0.1);
    a._slide(260 * r, 150 * r, 0.055, { v: 0.2 });
    a._slide(230 * r, 135 * r, 0.055, { v: 0.15, at: 0.06 });
    a._hiss(1500 * r, 900, 0.028, { v: 0.05 });
  },
  cannon: (a) => {
    a._slide(170, 36, 0.5, { v: 0.6 });
    a._hiss(1400, 160, 0.45, { v: 0.42, q: 0.5 });
    a._slide(420, 1500, 0.55, { v: 0.12, at: 0.08, type: 'triangle' });
  },
  honk: (a, o) => {
    const f = [233, 262, 294, 349][(o.n ?? 0) % 4];
    for (const at of [0, 0.15]) {
      a._slide(f, f * 0.97, 0.12, { v: 0.13, type: 'square', at, a: 0.012, lp: 1500 });
      a._slide(f * 1.26, f * 1.22, 0.12, { v: 0.1, type: 'square', at, a: 0.012, lp: 1500 });
    }
  },
  // 통통배 같은 부드러운 엔진. o.speed 0..1 이면 음이 높아진다
  engine: (a, o) => {
    const f = (64 + 46 * (o.speed ?? 0.3)) * a.vary(0.05);
    a._slide(f * 1.5, f, 0.11, { v: 0.23, type: 'triangle' });
    a._slide(f * 1.4, f * 0.95, 0.1, { v: 0.15, type: 'triangle', at: 0.075 });
  },
  firework: (a) => {
    const r = a.vary(0.2);
    a._slide(420 * r, 1900 * r, 0.42, { v: 0.08, a: 0.1 });
    a._slide(190, 48, 0.32, { v: 0.36, at: 0.44 });
    a._hiss(2600 * r, 500, 0.5, { v: 0.26, at: 0.44, q: 0.5 });
    for (let i = 0; i < 9; i++)
      a._hiss(5200 + a.vary(0.4) * 1500, 4200, 0.05, { v: 0.08, at: 0.6 + i * 0.065 * a.vary(0.3), q: 3 });
  },
  bell: (a, o) => a._note('bell', scaleNote(o.n ?? 4) + 12, a.ctx.currentTime, 0.4, 1.1, a.out),
  drum: (a, o) => {
    const f = [92, 128, 172, 226][Math.abs(o.n ?? 0) % 4];
    a._slide(f * 1.7, f, 0.26, { v: 0.42, bend: 0.3 });
    a._hiss(1100 + f * 4, 500, 0.06, { v: 0.14, q: 0.7 });
  },
  // 음계: n 0..14 = 도에서 두 옥타브 위 도까지
  note: (a, o) => {
    const m = scaleNote(o.n ?? 0),
      t = a.ctx.currentTime;
    a._note('musicbox', m, t, 0.3, 0.85, a.out);
    a._note('marimba', m, t, 0.3, 0.5, a.out);
  },
  whistle: (a) => {
    for (const [at, d] of [
      [0, 0.14],
      [0.2, 0.42],
    ]) {
      a._slide(880, 932, d, { v: 0.1, at, a: 0.02, type: 'triangle' });
      a._slide(1108, 1174, d, { v: 0.085, at, a: 0.02, type: 'triangle' });
      a._hiss(2400, 2100, d, { v: 0.06, at, a: 0.02, q: 2 });
    }
  },
  squeak: (a) => {
    const r = a.vary(0.16);
    a._slide(850 * r, 1500 * r, 0.08, { v: 0.15, type: 'triangle' });
    a._slide(1500 * r, 950 * r, 0.1, { v: 0.12, at: 0.09, type: 'triangle' });
  },
  rustle: (a) => {
    for (let i = 0; i < 4; i++) a._hiss((2600 + i * 500) * a.vary(0.25), 1900, 0.09, { v: 0.26, at: i * 0.055, a: 0.02, q: 1.2 });
  },
  crate: (a) => {
    a._slide(240, 95, 0.12, { v: 0.32, type: 'triangle' });
    for (let i = 0; i < 4; i++) {
      const f = 430 * a.vary(0.5);
      a._slide(f, f * 0.6, 0.06, { v: 0.15, at: 0.03 + i * 0.042, type: 'triangle' });
    }
    a._hiss(2100, 700, 0.18, { v: 0.24, q: 0.7 });
  },
  goal: (a) => {
    a._seq('brass', [67, 72, 76, 79], 0.085, 1);
    a._seq('bell', [null, null, null, 91, 96], 0.085, 0.7);
    a._hiss(1500, 3000, 0.8, { v: 0.1, a: 0.25, q: 0.5 });
  },
  // 아기 동물이 반갑게 우는 소리
  baby: (a) => {
    const r = a.vary(0.12);
    a._slide(620 * r, 1050 * r, 0.12, { v: 0.17, type: 'triangle', a: 0.02 });
    a._slide(820 * r, 1320 * r, 0.16, { v: 0.17, at: 0.15, type: 'triangle', a: 0.02 });
    a._slide(1320 * r, 980 * r, 0.12, { v: 0.12, at: 0.3, type: 'triangle' });
  },
  spin: (a) => {
    const r = a.vary(0.1);
    a._slide(360 * r, 1000 * r, 0.24, { v: 0.13, type: 'triangle' });
    a._hiss(700 * r, 2400 * r, 0.3, { v: 0.12, a: 0.1, back: 0.5 });
  },
  splash_big: (a) => {
    a._slide(170, 50, 0.32, { v: 0.36 });
    a._hiss(900, 260, 0.9, { v: 0.42, q: 0.4 });
    a._hiss(3600, 1400, 0.75, { v: 0.16, at: 0.06, a: 0.08, q: 0.7 });
    for (let i = 0; i < 5; i++) a._slide(520 * a.vary(0.4), 980, 0.08, { v: 0.09, at: 0.35 + i * 0.09 });
  },
  win: (a) => {
    a._seq('brass', [67, 71, 74, null, 79], 0.105, 1);
    a._seq('musicbox', [null, null, null, null, 86, 91, 95, 98], 0.105, 0.9);
    a._drumAt([0, 0.42]);
  },
  // 져도 풀 죽지 않게: 살짝 갸웃하고 다시 올라오는 두 마디
  lose: (a) => a._seq('marimba', [72, 69, 65, null, 67, 72], 0.13, 0.85),
};
/** 0..14 → 도레미파솔라시… (가운데 도부터 두 옥타브) */
function scaleNote(n) {
  const k = Math.max(0, Math.min(14, Math.round(n)));
  return 72 + 12 * Math.floor(k / 7) + [0, 2, 4, 5, 7, 9, 11][k % 7];
}
/** 자주 불리는 소리의 최소 간격(초). 기본 0.03 */
export const GAPS = {
  clack: 0.13,
  engine: 0.15,
  whoosh: 0.3,
  tick: 0.05,
  rustle: 0.22,
  squeak: 0.12,
  bump: 0.08,
  land: 0.06,
  bounce: 0.06,
  crate: 0.05,
  firework: 0.12,
  splash: 0.1,
  splash_big: 0.2,
  spin: 0.2,
  talk: 0.25,
  floe: 0.1,
};
