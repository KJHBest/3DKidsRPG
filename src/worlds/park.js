// 반짝 놀이공원: 해 질 녘의 거대한 놀이공원. 설계도는 park/plan.md
import { buildGrass, buildGround } from './park/ground.js';
import { buildBackdrop } from './park/backdrop.js';
import { ROADS } from './park/layout.js';
import { Lights } from './park/lights.js';
import { shadowsNearby } from './park/tune.js';
import { Night } from './park/night.js';
import { buildEntrance } from './park/entrance.js';
import { buildHub } from './park/hub.js';
import { buildWheel } from './park/wheel.js';
import { Story } from './park/story.js';
import { buildStage } from './park/stage.js';
import { buildVillage } from './park/village.js';
import { buildMarket } from './park/market.js';
import { buildForest } from './park/forest.js';
import { buildRace } from './park/race.js';
import { buildCove } from './park/cove.js';
import { buildLake } from './park/lake.js';
import { buildMountain } from './park/mountain.js';
import { buildGully } from './park/gully.js';
import { PITCH, parkIntro } from './park/intro.js';
import { buildActors, buildPopcorn, buildTrain } from './park/actors.js';

/** [길 번호, 시작 비율, 끝 비율, 코인 수] */
const COINS = [
  [0, 0.12, 0.92, 24],
  [1, 0.1, 0.9, 10],
  [2, 0.05, 0.95, 22],
  [3, 0.05, 0.95, 22],
  [4, 0.1, 0.9, 9],
  [5, 0.1, 0.9, 5],
  [6, 0.1, 0.95, 12],
  [7, 0.1, 0.95, 12],
  [8, 0.1, 0.95, 10],
  [9, 0.1, 0.95, 12],
  [10, 0.1, 0.9, 6],
  [11, 0.05, 0.95, 12],
  [12, 0.05, 0.95, 13],
  [13, 0.1, 0.9, 7],
  [14, 0.1, 0.9, 7],
  [15, 0.05, 0.95, 16],
];
const ZONES = [
  ['street', '별빛 거리', 0, 116, 38, 'flag', 0xff8fb8],
  ['clock', '꽃시계 광장', 0, 36, 36, 'star', 0xffd257],
  ['wheel', '대관람차 언덕', 0, -56, 36, 'ride', 0x2fb4c8],
  ['stage', '불꽃놀이 무대', 0, -134, 30, 'goal', 0xb48cf0],
  ['village', '동화 마을', -98, 106, 48, 'ride', 0xffa3c8],
  ['market', '왁자지껄 장터', -98, 16, 40, 'game', 0xffb45c],
  ['ghosts', '유령 저택 숲', -112, -92, 48, 'npc', 0x9a86d8],
  ['race', '붕붕 경주장', 106, 112, 54, 'car', 0x7fcaf6],
  ['splash', '첨벙 해적섬', 104, 18, 56, 'ride', 0x5fd0e4],
  ['comet', '별똥별 산', 118, -106, 54, 'star', 0xd8a0ff],
];
const QUESTS = [
  ['lamp', '별 전등 3개 켜기', 3, 40, 'star'],
  ['ride', '놀이기구 8가지 타기', 8, 60, 'ride'],
  ['baby', '아기 슬라임 5마리 찾기', 5, 50, 'baby'],
  ['game', '미니게임 3개 이기기', 3, 40, 'game'],
  ['ghost', '유령 친구 5명과 까꿍', 5, 30, 'npc'],
  ['race', '토끼 선수와 경주 이기기', 1, 30, 'car'],
  ['parade', '퍼레이드 수레 타기', 1, 20, 'flag'],
];

/** 구역 이름, 할 일, 깃발, 길을 알려 주는 코인 */
function guide(b) {
  for (const [id, name, x, z, r, icon, color] of ZONES) b.zone({ id, name, x, z, r, icon, color });
  for (const [id, title, need, reward, icon] of QUESTS) b.quest({ id, title, need, reward, icon });
  // 깃발은 길 밖에 세우고, 길 한가운데로 달려도 켜지게 반경을 넉넉히 잡는다
  b.checkpoint({ x: -9.8, z: 138.5, r: 13, yaw: 0, name: '무지개 성문' });
  b.checkpoint({ x: 10.4, z: 63, r: 13, name: '꽃시계 광장' });
  b.checkpoint({ x: -6.9, z: -43.6, r: 9, name: '대관람차 언덕' });
  b.checkpoint({ x: -76, z: 94.4, r: 10, name: '동화 마을' });
  b.checkpoint({ x: -74, z: 11, r: 10, name: '왁자지껄 장터' });
  b.checkpoint({ x: -103, z: -67.6, r: 9, name: '유령 저택 숲' });
  b.checkpoint({ x: 65, z: 90.6, r: 9, name: '붕붕 경주장' });
  b.checkpoint({ x: 46, z: 46.6, r: 9, name: '해적만' });
  b.checkpoint({ x: 132.4, z: -46, r: 10, name: '첨벙섬 앞' });
  for (const [road, a, z, n] of COINS) {
    const pts = ROADS[road].pts;
    for (let i = 0; i < n; i++) {
      const k = (a + ((z - a) * i) / Math.max(1, n - 1)) * (pts.length - 1);
      const j = Math.min(pts.length - 2, Math.floor(k));
      const t = k - j;
      b.coin(pts[j][0] + (pts[j + 1][0] - pts[j][0]) * t, null, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * t);
    }
  }
}

const lit = (id) => (g) => g.level.b.story.lit.has(id);

export default {
  id: 'park',
  name: '반짝 놀이공원',
  subtitle: '별 전등 셋을 켜면 불꽃놀이가 시작돼!',
  free: true,
  spawn: { x: 0, z: 157, yaw: 0 },
  killY: -22,
  cull: 130,
  cullProps: 74,
  cullEntity: 86,
  map: { x0: -172, z0: -172, x1: 172, z1: 172, top: 58 },
  theme: {
    sky: { top: 0x5a4fd6, mid: 0xff94b4, bottom: 0xffd98c, stars: 0.15, sunSize: 2.4 },
    sun: { dir: [-0.78, 0.6, 0.44], color: 0xfff0d2, intensity: 2.9, shadow: 0.8 },
    hemi: { sky: 0xd6d8ff, ground: 0xd49ac8, intensity: 1.3 },
    fog: { color: 0xf7b4cc, glow: 0xffdca6, near: 185, far: 640 },
    rim: { color: 0xffe6c8, strength: 0.45 },
    clouds: { count: 16, color: 0xffe2e8, bottom: 0xd6a0e0, yMin: 55, yMax: 110, rMin: 130, rMax: 300, size: 1.5 },
    ambient: {
      count: 150,
      colors: [0xffe9a0, 0xffb3d0, 0xa8e4ff, 0xffffff],
      size: 0.13,
      vel: [0.3, -0.35, 0.1],
      sway: 0.7,
      twinkle: 0.5,
    },
    grade: { exposure: 1.02, saturation: 1.12, contrast: 1.12, vignette: 0.16, bloom: 0.3, bloomThreshold: 1.18 },
  },
  build(b) {
    const lights = (b.lights = new Lights(b));
    buildGround(b);
    buildTrain(b);
    const night = new Night(b.level, this.theme);
    b.level.night = night;
    b.animate((dt) => night.update(dt));
    buildEntrance(b);
    buildHub(b, night);
    buildWheel(b);
    const story = (b.story = new Story(b));
    buildVillage(b);
    buildMarket(b);
    buildPopcorn(b, story);
    buildGully(b);
    buildForest(b, story);
    buildRace(b);
    buildCove(b);
    buildLake(b, story);
    buildMountain(b);
    buildStage(b, story);
    buildActors(b);
    buildBackdrop(b);
    buildGrass(b);
    guide(b);
    story.resume();
    lights.finish();
    shadowsNearby(b);
  },
  /** 처음에는 고개를 들어 무지개 성문과 관람차가 한눈에 보이게 */
  onStart(game) {
    game.camera.pitch = PITCH;
    if (!game.debug) parkIntro(game);
  },
  route: [
    { to: [0, 112] },
    { to: [0, 66] },
    { to: [12, 50] },
    { to: [27, 38.5] },
    { to: [48, 41] },
    { to: [60, 28] },
    { to: [74, 10] },
    { to: [76.6, -1] },
    { to: [86, -3] },
    { to: [111, -1] },
    { to: [118, -7.5], r: 1.4 },
    { to: [130, 9], r: 2 },
    { to: [133, 5.4], r: 2 },
    { to: [133.6, 0], r: 2, until: lit('ice') },
    { to: [129, -12] },
    { to: [126, -30] },
    { to: [125, -47] },
    { to: [88, -48] },
    { to: [66, -37] },
    { to: [53, -50] },
    { to: [50, -86] },
    { to: [42, -106] },
    { to: [10, -121] },
    { to: [-16, -128] },
    { to: [-54, -124] },
    { to: [-80, -108] },
    { to: [-100, -100] },
    { to: [-115.9, -98.6], r: 1.4 },
    { to: [-118.1, -102.2], r: 0.6, until: (g) => g.level.b.story.candles > 0, t: 5 },
    { to: [-125.3, -102.2], r: 0.6, until: (g) => g.level.b.story.candles > 1, t: 5 },
    { to: [-117, -100] },
    { to: [-114.1, -108.3], r: 0.6, until: lit('fire') },
    { to: [-104, -98] },
    { to: [-100, -62] },
    { to: [-100, -48] },
    { to: [-100, -26] },
    { to: [-98, -14] },
    { to: [-88.5, -7] },
    { to: [-87, 6] },
    { to: [-85.5, 18.6], r: 1.4 },
    { to: [-92.6, 16.5], r: 1.4, until: lit('water') },
    { to: [-84, 6] },
    { to: [-72, -4] },
    { to: [-46, -12] },
    { to: [-54, -56] },
    { to: [-45, -102] },
    { to: [-14, -122] },
    { to: [0, -136] },
    { to: [0, -144.5], until: (g) => g.level.b.story.opened },
    { to: [0, -154.5], r: 1.2 },
  ],
};
