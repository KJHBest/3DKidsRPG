// 인라인 SVG 아이콘. 게임 속 로우폴리 모델처럼 "각진 면 + 두꺼운 남색 외곽선"으로 통일한다.
// gem()이 다각형을 부채꼴 삼각형으로 쪼개고 왼쪽 위에서 오는 빛으로 면마다 명암을 준다.
const INK = '#2a2c5e';
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, k) =>
  '#' +
  hex(a)
    .map((v, i) =>
      Math.round(v + (hex(b)[i] - v) * k)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
const P = (s) =>
  s
    .trim()
    .split(/\s+/)
    .map((p) => p.split(',').map(Number));
const d = (pts) => 'M' + pts.map((p) => p.join(' ')).join('L') + 'Z';

/** 면으로 나뉜 다각형. o.c: 부채꼴 중심, o.w: 외곽선 두께(0=없음), o.k: 명암 세기 */
function gem(src, color, o = {}) {
  const pts = typeof src === 'string' ? P(src) : src,
    n = pts.length,
    k = o.k ?? 1;
  const c = o.c ?? pts.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n], [0, 0]);
  const faces = pts
    .map((a, i) => {
      const b = pts[(i + 1) % n],
        mx = (a[0] + b[0]) / 2 - c[0],
        my = (a[1] + b[1]) / 2 - c[1],
        l = (mx * -0.55 + my * -0.83) / (Math.hypot(mx, my) || 1);
      const f = l > 0 ? mix(color, '#ffffff', 0.42 * l * k) : mix(color, '#5a3f9a', -0.3 * l * k);
      return `<path d="${d([a, b, c])}" fill="${f}" stroke="${f}" stroke-width=".6"/>`;
    })
    .join('');
  const w = o.w ?? 3.2;
  return (
    (w
      ? `<path d="${d(pts)}" fill="${color}" stroke="${INK}" stroke-width="${w * 2}" stroke-linejoin="round"/>`
      : '') + faces
  );
}
const ngon = (n, r, cx = 24, cy = 24, a0 = -Math.PI / 2) =>
  Array.from({ length: n }, (_, i) =>
    [cx + Math.cos(a0 + (i / n) * 6.2832) * r, cy + Math.sin(a0 + (i / n) * 6.2832) * r].map(
      (v) => +v.toFixed(1),
    ),
  );
const starPts = (R, r, cx = 24, cy = 25) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i / 10) * 6.2832,
      q = i % 2 ? r : R;
    return [+(cx + Math.cos(a) * q).toFixed(1), +(cy + Math.sin(a) * q).toFixed(1)];
  });
const line = (p, w = 4, c = INK) =>
  `<path d="${p}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
/** 외곽선이 있는 선: 두꺼운 남색 선 위에 색 선 */
const tube = (p, c, w = 5) => line(p, w + 5.5) + line(p, w, c);
const dot = (x, y, r, c = INK) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const eyes = (x1, x2, y, r = 2.6) =>
  dot(x1, y, r) +
  dot(x2, y, r) +
  dot(x1 - 0.8, y - 1, r * 0.38, '#fff') +
  dot(x2 - 0.8, y - 1, r * 0.38, '#fff');

const BODY = '24,4 28,13 36,19 42,29 42,37 36,43 12,43 6,37 6,29 12,19 20,13';
const slimeShape = (color) =>
  gem(BODY, color, { c: [22, 29], k: 0.8 }) +
  eyes(18, 30, 31, 2.8) +
  line('M21 35.5Q24 38.5 27 35.5', 2) +
  `<circle cx="13.5" cy="35" r="2.4" fill="#ff8fae" opacity=".8"/><circle cx="34.5" cy="35" r="2.4" fill="#ff8fae" opacity=".8"/>`;

const ART = {
  slime: () => slimeShape('#3fd9b6'),
  coin: () =>
    gem(ngon(10, 20), '#ffbf2e') +
    gem(ngon(10, 13), '#ffd95e', { w: 0, k: 0.8 }) +
    gem(starPts(8.5, 4.2, 24, 24.5), '#f59a1b', { w: 0, k: 0.5 }),
  heart: () => gem('24,43 7,26 4,17 8,8 16,5 24,12 32,5 40,8 44,17 41,26', '#ff5d7a', { c: [23, 21] }),
  heartEmpty: () =>
    `<path d="${d(P('24,43 7,26 4,17 8,8 16,5 24,12 32,5 40,8 44,17 41,26'))}" fill="#c9c6e8" fill-opacity=".75" stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-dasharray="6 6.5"/>`,
  star: () => gem(starPts(21, 11.5), '#ffcf33', { c: [24, 25] }),
  starEmpty: () =>
    `<path d="${d(starPts(20, 11))}" fill="#c9c6e8" fill-opacity=".75" stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-dasharray="6 6"/>`,
  fire: () =>
    gem('25,2 33,13 34,20 38,16 43,29 39,39 30,45 18,45 9,39 5,28 11,15 17,21', '#ff6a2b', { c: [24, 31] }) +
    gem('24,21 32,33 29,42 19,42 16,33', '#ffd54a', { w: 0 }),
  water: () =>
    gem('24,2 34,17 41,30 38,39 30,45 18,45 10,39 7,30 14,17', '#3a9dff', { c: [24, 30] }) +
    line('M15 31Q16 38 22 39', 3, '#d9f4ff'),
  ice: () =>
    gem('24,3 42,13 42,35 24,45 6,35 6,13', '#7fdcff') +
    line(
      'M24 12V36M13.6 18L34.4 30M34.4 18L13.6 30M20 13.5L24 17L28 13.5M20 34.5L24 31L28 34.5',
      3,
      '#ffffff',
    ),
  bump: () =>
    gem('24,3 29,14 41,8 37,20 46,26 36,31 38,43 26,37 17,45 14,34 3,32 11,24 5,12 17,14', '#ffd95e') +
    gem('24,14 30,19 34,27 30,33 18,33 14,27 18,19', '#3fd9b6', { w: 1.4 }) +
    eyes(20.5, 27.5, 26, 1.8),
  lock: () =>
    line('M14 22V15A10 10 0 0 1 34 15V22', 10) +
    line('M14 22V15A10 10 0 0 1 34 15V22', 4.5, '#dcd9f5') +
    gem('7,21 41,21 41,40 36,45 12,45 7,40', '#ffb93a') +
    dot(24, 30, 3.6) +
    line('M24 31V37', 4),
  // 월드 아이콘
  leaf: () =>
    gem('43,5 44,22 36,35 22,40 10,34 8,22 17,11 30,6', '#74d44f', { c: [25, 23] }) +
    line('M5 44L18 30L33 15', 3.4) +
    line('M18 30L17 20M26 22L26 13M18 30L29 31', 2.4),
  sun: () =>
    gem(
      Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * 6.2832,
          r = i % 2 ? 15.5 : 22;
        return [24 + Math.cos(a) * r, 24 + Math.sin(a) * r];
      }),
      '#ff9f2e',
    ) + gem(ngon(9, 12), '#ffd95e', { w: 0 }),
  snow: () =>
    line(
      'M24 5V43M7.5 14.5L40.5 33.5M40.5 14.5L7.5 33.5M18 8L24 14L30 8M18 40L24 34L30 40M7 22L15 19L13 11M41 26L33 29L35 37M41 22L33 19L35 11M7 26L15 29L13 37',
      8.4,
    ) +
    line(
      'M24 5V43M7.5 14.5L40.5 33.5M40.5 14.5L7.5 33.5M18 8L24 14L30 8M18 40L24 34L30 40M7 22L15 19L13 11M41 26L33 29L35 37M41 22L33 19L35 11M7 26L15 29L13 37',
      3.2,
      '#c9f1ff',
    ),
  palm: () =>
    gem('20,19 28,18 31,44 19,44', '#b9774a') +
    gem('25,16 36,6 45,11 46,22 37,18 33,24', '#2fbb6c') +
    gem('24,16 13,5 4,9 2,21 11,17 15,24', '#4fd17e') +
    gem('24,17 20,4 28,3 33,9', '#8be57f') +
    dot(21, 21, 3, '#8f5a3a') +
    dot(28, 22, 3, '#8f5a3a'),
  volcano: () =>
    gem('17,16 31,16 45,43 3,43', '#8d5c74', { c: [22, 30] }) +
    `<path d="M17 16L31 16L33 24L29 22L27 31L23 24L19 28L16 20Z" fill="#ff7a2e"/>` +
    `<path d="M17 16L31 16L32 20L27 19L24 23L20 19L17 20Z" fill="#ffd54a"/>` +
    gem('24,2 29,5 28,11 20,11 18,6', '#ff7a2e', { w: 2.4 }) +
    dot(35, 8, 3) +
    dot(12, 9, 2.4),
  castle: () =>
    gem('6,20 14,20 14,25 20,25 20,14 28,14 28,25 34,25 34,20 42,20 42,44 6,44', '#c8bff0', { c: [22, 33] }) +
    gem('24,1 31,14 17,14', '#7a5fd8', { w: 2.6 }) +
    gem('10,9 16,20 4,20', '#7a5fd8', { w: 2.6 }) +
    gem('38,9 44,20 32,20', '#7a5fd8', { w: 2.6 }) +
    `<path d="M19 44V36A5 5 0 0 1 29 36V44Z" fill="${INK}"/>` +
    dot(24, 21, 2.4, '#ffd95e'),
  worldstar: () =>
    ['#ff6b7d', '#ffb93a', '#5fd67c', '#4fa8ff', '#a47bf5'].reduce(
      (s, c, i) =>
        s +
        line(
          `M${4 + i * 3.2} 44A${20 - i * 3.2} ${20 - i * 3.2} 0 0 1 ${44 - i * 3.2} 44`,
          i ? 3.8 : 9,
          i ? c : INK,
        ) +
        (i ? '' : line('M4 44A20 20 0 0 1 44 44', 3.8, c)),
      '',
    ) + gem(starPts(13, 6.6, 24, 16), '#ffcf33', { w: 2.8 }),
  // 놀이공원 · 지도 표시
  park: () =>
    gem('19,24 29,24 38,45 10,45', '#ff8fc0', { c: [24, 38] }) +
    gem(ngon(10, 18, 24, 20), '#fff3dc', { k: 0.6 }) +
    line('M24 20L24 5M24 20L38 15.5M24 20L33 32M24 20L15 32M24 20L10 15.5', 2.6) +
    [
      [24, 4, '#ff5d7a'],
      [39, 15, '#ffcf33'],
      [33, 33, '#5fd67c'],
      [15, 33, '#4fa8ff'],
      [9, 15, '#a47bf5'],
    ]
      .map(([x, y, c]) => gem(ngon(6, 4.6, x, y), c, { w: 2 }))
      .join('') +
    gem(ngon(6, 4.4), '#ffcf33', { w: 2 }),
  ride: () =>
    line('M3 40Q14 8 24 24T45 12', 9) +
    line('M3 40Q14 8 24 24T45 12', 3.6, '#ffcf33') +
    gem('12,12 34,8 39,18 34,26 17,29 11,21', '#ff5d7a', { c: [24, 18] }) +
    gem('20,3 27,2 30,9 18,11', '#3fd9b6', { w: 2.4 }) +
    gem(ngon(8, 4.4, 19, 31), '#ffffff', { w: 2.4 }) +
    gem(ngon(8, 4.4, 34, 28), '#ffffff', { w: 2.4 }),
  car: () =>
    gem('5,24 14,21 19,11 33,11 38,21 45,25 45,36 40,39 8,39 3,35', '#4fa8ff', { c: [24, 28] }) +
    gem('19,21 22,14.5 31,14.5 34,21', '#e8f6ff', { w: 2 }) +
    gem(ngon(9, 6.4, 14, 38), '#ffcf33', { w: 2.8 }) +
    gem(ngon(9, 6.4, 35, 38), '#ffcf33', { w: 2.8 }) +
    dot(9, 29, 2.4, '#fff3a0'),
  game: () =>
    gem(ngon(12, 20), '#ff5d7a') +
    gem(ngon(12, 14.5), '#ffffff', { w: 0, k: 0.4 }) +
    gem(ngon(12, 9), '#ff5d7a', { w: 0 }) +
    gem(ngon(10, 3.8), '#ffffff', { w: 0 }) +
    gem('26,24 40,6 45,4 44,9', '#ffcf33', { w: 2.2 }),
  flag: () =>
    line('M12 44V5', 9) +
    line('M12 44V5', 3.8, '#fff3dc') +
    gem('14,6 42,14 14,27', '#5fe08f', { c: [22, 15] }) +
    gem('5,42 19,42 21,46 3,46', '#c8bff0', { w: 2.4 }),
  flagOff: () =>
    line('M12 44V5', 9) +
    line('M12 44V5', 3.8, '#e6e2f4') +
    gem('14,6 34,12 14,22', '#b9b2c9', { c: [20, 13] }) +
    gem('5,42 19,42 21,46 3,46', '#c8bff0', { w: 2.4 }),
  goal: () =>
    line('M6 44V24A18 18 0 0 1 42 24V44', 12) +
    line('M6 44V24A18 18 0 0 1 42 24V44', 5.4, '#ff6b7d') +
    line('M11.5 44V24A12.5 12.5 0 0 1 36.5 24V44', 5.4, '#ffcf33') +
    line('M17 44V24A7 7 0 0 1 31 24V44', 5.4, '#5fd67c') +
    `<path d="M20 44V25A4 4 0 0 1 28 25V44Z" fill="#fff"/>`,
  npc: () =>
    gem('5,8 12,3 36,3 43,8 43,27 37,32 25,32 15,43 15,32 11,32 5,27', '#ffffff', { c: [24, 17], k: 0.5 }) +
    eyes(17, 31, 16, 3) +
    line('M20 21Q24 25 28 21', 2.6),
  baby: () =>
    gem('23,15 17,6 8,7 13,15', '#7be05a', { w: 2.4 }) +
    gem('24,15 30,5 39,6 34,15', '#8df06a', { w: 2.4 }) +
    gem('24,12 34,18 41,29 40,38 34,43 14,43 8,38 7,29 14,18', '#ffd95e', { c: [23, 28], k: 0.8 }) +
    eyes(17, 31, 30, 3.4) +
    line('M21 35Q24 38 27 35', 2.2) +
    dot(12, 35, 2.6, '#ff8fae') +
    dot(36, 35, 2.6, '#ff8fae'),
  chest: () =>
    gem('5,20 9,9 39,9 43,20', '#d98a4a') +
    gem('5,20 43,20 43,42 5,42', '#b9713a') +
    gem('20,17 28,17 28,29 24,32 20,29', '#ffcf33', { w: 2.6 }),
  gift: () =>
    gem('24,14 11,3 7,10 14,15', '#ff9fd0', { w: 2.6 }) +
    gem('24,14 37,3 41,10 34,15', '#ff9fd0', { w: 2.6 }) +
    gem('4,14 44,14 44,24 4,24', '#ff5d7a') +
    gem('7,24 41,24 41,45 7,45', '#ff7f94') +
    gem('20,14 28,14 28,45 20,45', '#ffcf33', { w: 1.6 }),
  ball: () =>
    gem(ngon(12, 20), '#ffffff', { k: 0.5 }) +
    gem(ngon(5, 7.5), INK, { w: 0, k: 0 }) +
    line('M24 16V6M31.5 21.5L42 18M28.5 30L35 39M19.5 30L13 39M16.5 21.5L6 18', 2.6),
  ring: () =>
    line('M24 6A18 18 0 1 0 24.1 6Z', 13) +
    line('M24 6A18 18 0 1 0 24.1 6Z', 6, '#ffcf33') +
    line('M9 15A18 18 0 0 1 21 6.5', 3, '#fff'),
  flower: () =>
    line('M24 28V45', 7) +
    line('M24 28V45', 3, '#5fd67c') +
    [0, 1, 2, 3, 4]
      .map((i) =>
        gem(
          ngon(6, 7.5, 24 + Math.cos(i * 1.2566 - 1.57) * 10, 19 + Math.sin(i * 1.2566 - 1.57) * 10),
          '#ff9fd0',
          { w: 2.6 },
        ),
      )
      .join('') +
    gem(ngon(8, 6, 24, 19), '#ffcf33', { w: 2.4 }),
  // 관문과 장치: 힌트를 글 없이도 알 수 있게 하는 그림 문장용
  iceWall: () =>
    gem('5,44 5,16 13,5 20,17 20,44', '#8fe2ff') +
    gem('28,44 28,19 36,8 44,18 44,44', '#8fe2ff') +
    gem('15,44 16,13 25,2 33,14 34,44', '#c4f3ff', { c: [24, 26] }) +
    line('M21 18L26 12M22 27L30 18', 2.4, '#fff'),
  fireWall: () =>
    gem('2,44 3,26 8,15 13,25 17,10 24,2 30,12 35,24 40,14 45,27 46,44', '#ff6a2b', { c: [24, 34] }) +
    gem('9,44 13,31 18,35 24,19 30,34 36,29 40,44', '#ffd54a', { w: 0, c: [24, 38] }),
  vines: () =>
    tube('M9 45V5M24 45V5M39 45V5', '#4fae4a', 4.5) +
    tube('M4 15Q24 5 44 18M4 34Q24 44 44 30', '#7ed957', 4) +
    gem(ngon(6, 5.4, 16, 11), '#ff8fc0', { w: 2.4 }) +
    gem(ngon(6, 5.4, 33, 36), '#ff8fc0', { w: 2.4 }) +
    line('M16 25L12 21M31 24L36 21', 3.4),
  brazier: () =>
    gem('24,1 32,12 31,21 17,21 16,12', '#ffb52e', { w: 2.6, c: [24, 14] }) +
    gem('6,20 42,20 36,32 12,32', '#8d7fc4') +
    gem('19,32 29,32 34,45 14,45', '#8d7fc4'),
  sprout: () =>
    gem('23,22 18,8 4,6 7,19 14,24', '#7be05a') +
    gem('25,22 30,6 45,4 42,18 34,24', '#a5e887') +
    line('M24 40V20', 8) +
    line('M24 40V20', 3.4, '#5fd67c') +
    gem('8,38 40,38 36,46 12,46', '#b9774a'),
  geyser: () =>
    gem('18,40 17,18 8,12 16,5 24,2 32,5 40,12 31,18 30,40', '#6fc4ff', { c: [24, 20] }) +
    line('M24 10V34M20 20V36', 2.6, '#e8f6ff') +
    gem('4,38 44,38 40,46 8,46', '#a3a0c8'),
  pool: () =>
    gem('3,20 14,12 34,12 45,20 45,36 34,43 14,43 3,36', '#3a9dff') +
    line('M9 23Q14 18 19 23T29 23T39 23M13 33Q18 28 23 33T33 33', 3.2, '#d9f4ff'),
  lavaPool: () =>
    gem('3,20 14,12 34,12 45,20 45,36 34,43 14,43 3,36', '#ff5a24') +
    line('M9 23Q14 18 19 23T29 23T39 23', 3.4, '#ffd54a') +
    dot(16, 34, 3.4, '#ffd54a') +
    dot(30, 35, 2.6, '#ffd54a'),
  arrow: () => gem('28,8 28,18 8,18 8,30 28,30 28,40 43,24', '#ffc93c', { c: [28, 24] }),
  // 메뉴
  play: () => gem('11,5 42,24 11,43', '#ffffff', { k: 0.35 }),
  pause: () =>
    gem('9,6 19,6 19,42 9,42', '#ffffff', { k: 0.35 }) + gem('29,6 39,6 39,42 29,42', '#ffffff', { k: 0.35 }),
  retry: () =>
    tube('M38 17A16.5 16.5 0 1 0 40.5 27', '#ffffff', 5) +
    gem('44,4 43,22 27,16', '#ffffff', { k: 0.35, w: 2.8 }),
  map: () =>
    gem('4,10 17,5 17,38 4,43', '#a5e887') +
    gem('17,5 31,10 31,43 17,38', '#ffe08a') +
    gem('31,10 44,5 44,38 31,43', '#8fd8ff') +
    line('M9 34L15 27L24 30L33 20', 3) +
    gem('35,8 41,13 37,24 31,14', '#ff5d7a', { w: 2 }),
  outfit: () =>
    gem('13,31 20,6 27,3 36,31', '#8f6cf0', { c: [23, 20] }) +
    gem(starPts(5.5, 2.8, 23, 18), '#ffd95e', { w: 0 }) +
    gem('4,34 13,29 35,29 44,34 38,42 10,42', '#7452d8') +
    gem('12,27 36,27 38,33 10,33', '#ffcf33', { w: 2 }),
  gear: () =>
    gem(
      Array.from({ length: 24 }, (_, i) => {
        const a = ((i - 0.5) / 24) * 6.2832,
          r = i % 3 === 2 ? 15 : i % 3 ? 21 : 21;
        const q = i % 3 === 0 || i % 3 === 1 ? 21 : 15;
        return [24 + Math.cos(a) * (i % 3 === 2 ? 15 : q), 24 + Math.sin(a) * r];
      }),
      '#b9b4ee',
    ) + `<circle cx="24" cy="24" r="6.5" fill="#fff" stroke="${INK}" stroke-width="3.4"/>`,
  help: () =>
    tube('M15 16A9.5 9.5 0 1 1 27 25Q24 27 24 31', '#ffffff', 5) +
    `<circle cx="24" cy="41" r="4" fill="#fff" stroke="${INK}" stroke-width="3"/>`,
  home: () =>
    gem('24,4 45,23 39,28 9,28 3,23', '#ff6b7d') +
    gem('10,26 38,26 38,44 10,44', '#fff3dc') +
    `<path d="M19 44V36A5 5 0 0 1 29 36V44Z" fill="#b9774a" stroke="${INK}" stroke-width="2.6"/>`,
  back: () => gem('22,5 22,16 43,16 43,32 22,32 22,43 4,24', '#ffffff', { k: 0.35, c: [20, 24] }),
  next: () => gem('26,5 26,16 5,16 5,32 26,32 26,43 44,24', '#ffffff', { k: 0.35, c: [28, 24] }),
  check: () => tube('M9 26L20 36L39 13', '#ffffff', 6),
  close: () => tube('M12 12L36 36M36 12L12 36', '#ffffff', 6),
  music: () =>
    tube('M17 36V11L38 7V31', '#ffffff', 4.5) +
    gem(ngon(8, 7, 12, 37), '#ff8fc0', { w: 2.6 }) +
    gem(ngon(8, 7, 33, 33), '#ff8fc0', { w: 2.6 }),
  sound: () =>
    gem('4,17 14,17 26,6 26,42 14,31 4,31', '#ffcf33', { c: [15, 24] }) +
    tube('M33 16Q38 24 33 32', '#fff', 3.4) +
    tube('M40 10Q48 24 40 38', '#fff', 3.4),
  camera: () =>
    gem('3,14 14,14 18,7 30,7 34,14 45,14 45,41 3,41', '#8fb8ff', { c: [24, 26] }) +
    `<circle cx="24" cy="27" r="9" fill="#e8f6ff" stroke="${INK}" stroke-width="3.4"/>` +
    dot(24, 27, 4.4) +
    dot(22, 25, 1.6, '#fff'),
  sparkle: () =>
    gem('21,4 27,18 41,24 27,30 21,44 15,30 2,24 15,18', '#ffe27a') +
    gem('38,2 41,9 47,12 41,15 38,22 35,15 29,12 35,9', '#ff9fd0', { w: 2.4 }),
  jump: () =>
    gem('24,3 42,21 32,21 32,33 16,33 16,21 6,21', '#ffffff', { k: 0.35, c: [24, 19] }) +
    tube('M12 42H36', '#ffffff', 4),
  clock: () =>
    gem(ngon(12, 20), '#8fd8ff') +
    `<circle cx="24" cy="24" r="13.5" fill="#fffaf0"/>` +
    line('M24 15V24L31 28', 3.6),
  crown: () =>
    gem('4,14 14,24 24,6 34,24 44,14 40,42 8,42', '#ffcf33', { c: [24, 31] }) +
    dot(24, 33, 3.4, '#ff5d7a') +
    dot(14, 35, 2.4, '#4fa8ff') +
    dot(34, 35, 2.4, '#4fa8ff'),
  sign: () =>
    gem('20,26 28,26 28,46 20,46', '#a8693f') +
    gem('4,6 44,6 46,17 44,28 4,28 2,17', '#e6a766') +
    line('M12 14H36M12 21H29', 3),
  hand: () =>
    gem('17,24 17,7 23,4 27,8 27,20 41,24 42,34 36,45 20,45 8,31 12,26', '#ffe3c4', { c: [26, 32] }),
  cloudKing: () =>
    gem('6,38 2,30 5,22 12,20 15,11 25,8 34,12 37,20 44,23 46,31 41,38 24,41', '#8d83bd', { c: [24, 27] }) +
    gem('17,9 19,2 24,6 29,1 32,9 24,11', '#ffcf33', { w: 2.4 }) +
    line('M14 21L20 24M34 21L28 24', 3) +
    eyes(18, 30, 27, 2.4) +
    line('M20 34Q24 31 28 34', 2.6),
  mute: () =>
    gem('4,17 14,17 26,6 26,42 14,31 4,31', '#cfc9ea', { c: [15, 24] }) +
    tube('M32 18L44 30M44 18L32 30', '#ff7a8c', 4),
  full: () => tube('M6 17V6H17M31 6H42V17M42 31V42H31M17 42H6V31', '#ffffff', 5),
  unfull: () => tube('M17 6V17H6M42 17H31V6M31 42V31H42M6 31H17V42', '#ffffff', 5),
  install: () =>
    gem('11,4 37,4 40,7 40,41 37,44 11,44 8,41 8,7', '#5fb4ff', { w: 2.6 }) + tube('M24 12V29M16 23L24 31L32 23M17 37H31', '#ffffff', 4),
  share: () => gem('9,19 39,19 39,44 9,44', '#fff3dc', { w: 2.6 }) + tube('M24 31V6M15 14L24 5L33 14', '#5fb4ff', 4.5),
  todo: () =>
    gem('8,7 40,7 40,45 8,45', '#fff3dc') +
    gem('17,3 31,3 33,11 15,11', '#ff8fc0', { w: 2.6 }) +
    line('M13 20L16 23L21 16M13 33L16 36L21 29', 3, '#1fae8c') +
    line('M26 20H35M26 33H35', 3),
  leave: () =>
    gem('24,42 6,24 16,24 16,6 32,6 32,24 42,24', '#ffffff', { k: 0.35, c: [24, 26] }) +
    tube('M10 45H38', '#ffffff', 2.4),
  zoomIn: () => tube('M24 9V39M9 24H39', '#ffffff', 6),
  zoomOut: () => tube('M9 24H39', '#ffffff', 6),
  text: () =>
    tube('M6 41L18 9L30 41M11 30H25', '#ffffff', 4) + tube('M31 41L37.5 24L44 41M34 36H41', '#ffcf33', 2.6),
  medal: () =>
    gem('13,3 23,3 28,20 18,22', '#4fa8ff') +
    gem('35,3 25,3 20,20 30,22', '#ff5d7a') +
    gem(ngon(12, 14, 24, 31), '#ffcf33') +
    gem(starPts(8, 4, 24, 31.5), '#fff3a0', { w: 0 }),
  // 꾸미기 탭
  tabColor: () =>
    gem(BODY, '#ff8fc0', { c: [22, 29], k: 0.6 }) +
    `<path d="M12 19L20 13L24 4L28 13L30 43L20 43Z" fill="#ffd95e"/><path d="M28 13L36 19L42 29L42 37L36 43L30 43Z" fill="#6fc4ff"/>` +
    eyes(18, 30, 31, 2.6),
  tabHat: () => ART.outfit(),
  tabWings: () =>
    gem('22,36 20,16 12,7 3,8 5,20 9,28 15,34', '#d6ecff') +
    gem('26,36 28,16 36,7 45,8 43,20 39,28 33,34', '#d6ecff') +
    line('M8 14L18 24M10 23L18 30M40 14L30 24M38 23L30 30', 2, '#8fb8ff') +
    gem('21,18 27,18 28,42 20,42', '#ffcf33', { w: 2.4 }),
  tabFace: () =>
    line('M3 17L10 15M45 17L38 15M20 22Q24 19 28 22', 4) +
    gem(ngon(10, 10.5, 13, 24), '#5a6bd8') +
    gem(ngon(10, 10.5, 35, 24), '#5a6bd8') +
    line('M9 22L13 18M31 22L35 18', 3, '#fff'),
  tabBack: () =>
    gem('15,8 33,8 40,38 32,44 24,40 16,44 8,38', '#ff5d7a', { c: [24, 22] }) +
    gem('13,4 35,4 34,12 14,12', '#ffcf33', { w: 2.6 }),
  tabTrail: () =>
    tube('M4 38Q14 36 20 28', '#6fc4ff', 3) +
    tube('M4 28Q12 26 17 20', '#ffd95e', 3) +
    tube('M13 43Q23 41 28 34', '#ff8fc0', 3) +
    gem(starPts(13, 6.6, 32, 17), '#ffcf33', { w: 2.8 }),
};
/** 다른 파일이 쓰는 이름 → 여기 이름 */
const ALIAS = {
  note: 'music',
  target: 'game',
  soccer: 'ball',
  kart: 'car',
  quest: 'todo',
  door: 'lock',
  worldmap: 'map',
};
const cache = {};
/** 아이콘 SVG 문자열. 장식용이므로 스크린리더에서는 숨긴다 */
export const icon = (name, cls = '') =>
  (cache[name + cls] ??=
    `<svg class="ico ${cls}" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><g transform="translate(24 24) scale(.9) translate(-24 -24)">${(ART[ALIAS[name] ?? name] ?? ART.sparkle)()}</g></svg>`);
/** 몸 색이 다른 슬라임 얼굴 (대화 초상화, 색 목록) */
export const slimeIcon = (color) =>
  `<svg class="ico" viewBox="0 0 48 48" aria-hidden="true">${slimeShape(color)}</svg>`;
/** 월드 목록의 icon 필드 → 아이콘 이름 */
export const worldIcon = (w, cls) => icon({ star: 'worldstar' }[w?.icon] ?? w?.icon ?? 'worldstar', cls);
export const shade = mix;
export { gem, starPts, INK };

/** 큰 지도에서 안 가 본 곳을 덮는 뭉게구름 */
export function cloudShape(seed = 0) {
  const lobes = Array.from({ length: 7 }, (_, i) => {
    const a = (i / 7) * 6.2832 + seed * 0.7;
    const r = 15 + ((i * 5 + seed * 3) % 6);
    return ngon(8, r, 50 + Math.cos(a) * (46 - r), 50 + Math.sin(a) * (46 - r), a);
  });
  const all = [ngon(10, 30, 50, 50), ...lobes];
  const back = all
    .map((p) => `<path d="${d(p)}" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`)
    .join('');
  const face = [...lobes, all[0]].map((p) => gem(p, '#e6e1fb', { w: 0, k: 0.9 })).join('');
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${back}${face}</svg>`;
}
const images = {};
/** 캔버스에 그릴 수 있는 아이콘 그림 (미니맵용). 아직 준비되지 않았으면 null */
export function iconImage(name, size = 96) {
  const key = name + size;
  if (!images[key]) {
    const img = (images[key] = new Image());
    const svg = icon(name).replace(
      '<svg',
      `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"`,
    );
    img.src = 'data:image/svg+xml,' + encodeURIComponent(svg);
  }
  return images[key].complete && images[key].naturalWidth ? images[key] : null;
}
