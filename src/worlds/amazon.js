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
    sky: { top: 0x2a8fe0, mid: 0x8fdcf2, bottom: 0xfff0cc, sunSize: 0.9 },
    sun: { dir: [-0.5, 0.78, 0.36], color: 0xfff5e2, intensity: 2.6, shadow: 0.8 },
    hemi: { sky: 0xcfeaff, ground: 0x8a86c4, intensity: 1.45 },
    fog: { color: 0xb2e2f0, glow: 0xffeec0, near: 48, far: 195, height: [-1, 6, 0.2] },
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
  },
  route,
};
