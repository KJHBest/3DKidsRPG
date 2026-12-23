// 월드 4 "신비한 아마존": 나루 → 나무집 마을 → 덩굴 협곡 → 폭포 뒤 동굴 → 하늘 우물의 콩나무 → 고원 → 잃어버린 신전
import { buildLand } from './amazon/land.js';
import { buildForest } from './amazon/forest.js';
import { resetKeep } from './amazon/kit.js';
import { buildDock } from './amazon/dock.js';
import { buildVillage } from './amazon/village.js';
import { buildSwamp } from './amazon/swamp.js';
import { buildGarden } from './amazon/garden.js';
import { buildFrogs } from './amazon/frogs.js';
import { buildFalls } from './amazon/falls.js';
import { buildCanyon } from './amazon/canyon.js';
import { buildPlateau } from './amazon/plateau.js';
import { buildParrots } from './amazon/parrots.js';
import { buildDino } from './amazon/dino.js';
import { CameraGuide } from './amazon/stage.js';
import { DOME } from './amazon/garden.js';
import { KING } from './amazon/frogs.js';
import { route } from './amazon/route.js';

/** 할 일 일곱 가지 */
function quests(b) {
  b.quest({ id: 'ride', title: '놀이기구 네 가지 타기', need: 4, reward: 25, icon: 'ride' });
  b.quest({ id: 'baby', title: '아기 슬라임 5마리 찾기', need: 5, reward: 30, icon: 'baby' });
  b.quest({ id: 'photo', title: '숨은 동물 사진 6장 찍기', need: 6, reward: 30, icon: 'photo' });
  b.quest({ id: 'choir', title: '개구리 합창단 깨우기', need: 5, reward: 20, icon: 'music' });
  b.quest({ id: 'butterfly', title: '나비 고치 5개 깨우기', need: 5, reward: 20, icon: 'flower' });
  b.quest({ id: 'bone', title: '공룡 뼈 5개 찾기', need: 5, reward: 25, icon: 'paw' });
  b.quest({ id: 'play', title: '미니게임 세 가지 이기기', need: 3, reward: 25, icon: 'game' });
}

/** 좁거나 큰 것 앞에서는 카메라가 알아서 물러나고 고개를 든다 */
const VIEWS = [
  { x: DOME.x, z: DOME.z, r: 12.5, pitch: 0.5, dist: 13 },
  // 임금님 턱 밑: 정면으로 물러나야 다리에 파묻히지 않는다
  { x: KING.x + 3.8, z: KING.z + 1.2, r: 3.6, y: 3.6, dy: 4, yaw: KING.ry - 0.3, pitch: 0.1, dist: 15, rate: 4 },
  // 임금님 앞: 연못 쪽에서 얼굴을 올려다본다
  { x: KING.x + 7, z: KING.z + 3, r: 9, y: 3.6, dy: 4, yaw: KING.ry - 1.1, pitch: 0.14, dist: 16, rate: 3.2 },
  // 하늘나무 갑판 아래: 낮게 보아 갑판이 화면을 덮지 않게
  { x: 0, z: 39, r: 9, y: 5, dy: 4, pitch: 0.14, dist: 8, rate: 3 },
  // 콩나무에서 올라오자마자 신전 쪽을 먼저 본다
  { x: 0, z: -121, r: 7, y: 21, dy: 5, yaw: 0, pitch: 0.24, dist: 12.5, first: 3 },
];

export default {
  id: 'amazon',
  name: '신비한 아마존',
  subtitle: '속삭이는 숲 너머, 잠든 슬라임 신전을 찾아서',
  spawn: { x: 0, z: 150, yaw: 0 },
  killY: -14,
  cull: 195,
  cullProps: 105,
  cullEntity: 100,
  map: { x0: -168, z0: -184, x1: 168, z1: 184, top: 60 },
  theme: {
    sky: { top: 0x2a8fe0, mid: 0x8fdcf2, bottom: 0xe6f2d8, sunSize: 0.9 },
    sun: { dir: [-0.5, 0.78, 0.36], color: 0xfff5e2, intensity: 2.6, shadow: 0.8 },
    hemi: { sky: 0xc4e8f4, ground: 0x7c8cb4, intensity: 1.3 },
    fog: { color: 0x8fcfd6, glow: 0xe8e2b4, near: 78, far: 310, height: [-1, 5, 0.12] },
    rim: { color: 0xf0ffc0, strength: 0.4 },
    wind: 0.5,
    clouds: { count: 12, color: 0xffffff, bottom: 0xc4ecdc, yMin: 90, yMax: 140, rMin: 200, rMax: 330, size: 1.6 },
    ambient: {
      count: 140,
      colors: [0xe8ff9a, 0xfff4b0, 0xffc4e4],
      size: 0.14,
      vel: [0.1, 0.12, 0.05],
      sway: 1.2,
      twinkle: 1,
      glow: 1.6,
    },
    grade: {
      exposure: 1.02,
      saturation: 1.12,
      contrast: 1.05,
      lift: 0x04100f,
      gain: 0xffffff,
      vignette: 0.22,
      bloom: 0.32,
      bloomThreshold: 1,
    },
  },
  build(b) {
    resetKeep();
    b.album = { n: 0 };
    quests(b);
    buildLand(b);
    buildDock(b);
    buildVillage(b);
    buildSwamp(b);
    buildGarden(b);
    buildFrogs(b);
    buildFalls(b);
    const vines = buildCanyon(b);
    buildPlateau(b, vines);
    buildParrots(b);
    buildDino(b);
    buildForest(b);
    new CameraGuide(b, VIEWS);
  },
  route,
};
