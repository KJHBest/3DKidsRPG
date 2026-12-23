// 자동 시험 봇이 따라가는 줄거리(아이의 길잡이도 이 길을 따른다). 별 3개도 함께 딴다
const active = (g, test) => g.level.entities.some((e) => e.active && test(e));
const gone = (key) => (g) => !active(g, (e) => e.hintKey === key);
const quiet = (type, x, z) => (g) =>
  !active(g, (e) => e.constructor.name === type && Math.hypot(e.pos.x - x, e.pos.z - z) < 1);
const burning = (x, z) => (g) =>
  g.level.entities.some((e) => e.lit === true && Math.hypot(e.pos.x - x, e.pos.z - z) < 1);

export const route = [
  // 새싹 언덕: 걷기, 통나무 뛰어넘기
  { to: [0, 135.4] },
  { to: [0, 128], jump: true },
  { to: [-5, 110] },
  { to: [0, 92] },
  { to: [3.6, 77.5], r: 1.2 },
  // 별 1: 버섯집 지붕
  { to: [6.4, 66] },
  { to: [8, 48] },
  { to: [15, 41.4] },
  { to: [17.4, 39.3], jump: true, r: 1 },
  { to: [19.4, 37.5], jump: true, r: 1 },
  { to: [19.8, 33.9], jump: true, r: 1 },
  { to: [25, 34.5], jump: true, double: true, r: 1.2 },
  // 개울 다리와 얼음벽
  { to: [10, 24], t: 18 },
  { to: [3.4, 9] },
  { to: [0, -2] },
  { to: [0, -26] },
  { to: [0, -33], element: 'fire' },
  { to: [0, -42.6], attack: true, until: gone('icewall') },
  { to: [0, -54] },
  { to: [7.4, -70], r: 1.2 },
  // 별 2: 옛 돌 유적의 등불 넷
  { to: [-6, -80] },
  { to: [-36, -80] },
  { to: [-62, -92] },
  { to: [-74, -88], element: 'fire' },
  { to: [-80, -101.4], r: 1.2 },
  { to: [-82, -94], attack: true, until: burning(-82.5, -92) },
  { to: [-83, -104.5], attack: true, until: burning(-81.5, -106.5) },
  { to: [-97, -104.8], attack: true, until: burning(-98.5, -106.5) },
  { to: [-96, -94], attack: true, until: burning(-97.5, -92) },
  { to: [-90, -112] },
  { to: [-90, -124.5], wait: 0.3 },
  { to: [-90, -114] },
  // 숲 윗길: 물 코인으로 불의 벽 끄기
  { to: [-76, -112] },
  { to: [-70, -124] },
  { to: [-56, -127] },
  { to: [-24, -128] },
  { to: [5, -124], r: 1.2 },
  { to: [15, -131], element: 'water' },
  { to: [23, -138] },
  { to: [24, -143.2], attack: true, until: gone('firewall') },
  { to: [28.6, -156.4], r: 1.2 },
  // 새싹 계단
  { to: [17, -159.4], attack: true, until: quiet('Sprout', 13.6, -160) },
  { to: [13.6, -160], jump: true, double: true, r: 1 },
  { to: [13.6, -160], attack: true, wait: 1.4, until: quiet('Sprout', 18.2, -162.4) },
  { to: [18.2, -162.4], jump: true, double: true, r: 1.1 },
  { to: [18.2, -162.4], attack: true, wait: 1.6, until: quiet('Sprout', 23.4, -164.6) },
  { to: [23.4, -164.6], jump: true, double: true, r: 1.2 },
  { to: [22, -170], jump: true, double: true },
  { to: [17, -170], r: 1.2 },
  // 별 3: 얼음 코인으로 호수를 건너 둥지 바위로
  { to: [6, -173.4], element: 'ice' },
  { to: [12, -186] },
  { to: [22, -193], attack: true, until: quiet('Geyser', 25.6, -194.4) },
  { to: [25.6, -194.4], jump: true, double: true, r: 1 },
  { to: [31, -196], jump: true, double: true, r: 1.2 },
  // 분수 계단으로 하늘나무 언덕에
  { to: [14, -199], t: 18 },
  { to: [-3.6, -202.4], attack: true, until: quiet('Geyser', -3.6, -206) },
  { to: [-3.6, -206], jump: true, double: true, r: 1 },
  { to: [-3.6, -206], attack: true, wait: 0.3, until: quiet('Geyser', 0.6, -209.8) },
  { to: [0.6, -209.8], jump: true, double: true, r: 1.1 },
  { to: [1, -218], jump: true, double: true },
  { to: [5.4, -221], r: 1.2 },
  { to: [6.4, -228] },
  { to: [0, -236] },
  { to: [0, -240.5] },
];
