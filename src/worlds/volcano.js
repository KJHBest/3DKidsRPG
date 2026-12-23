// 두근두근 화산섬 — 용암과 온천과 수정이 있는 아주 넓은 놀이터.
// 배치도 volcano/layout.js · 땅 높이 height.js · 색과 물 ground.js · 구역 zones/*.js · 이 섬만의 놀거리 play/*.js
import { buildGround } from './volcano/ground.js';
import { horizon, groundCover, veins } from './volcano/scenery.js';
import { pave } from './volcano/pave.js';
import { craterSmoke } from './volcano/life.js';
import { makePlay } from './volcano/play/index.js';
import { mineCoaster } from './volcano/rides.js';
import { beach } from './volcano/zones/beach.js';
import { village } from './volcano/zones/village.js';
import { spring } from './volcano/zones/spring.js';
import { mine } from './volcano/zones/mine.js';
import { lake } from './volcano/zones/lake.js';
import { nest } from './volcano/zones/nest.js';
import { geyser } from './volcano/zones/geyser.js';
import { forest } from './volcano/zones/forest.js';
import { race } from './volcano/zones/race.js';
import { slope } from './volcano/zones/slope.js';
import { roads } from './volcano/zones/roads.js';
import { crater } from './volcano/zones/crater.js';
import { CameraGuide } from './amazon/stage.js';
import { TREE } from './volcano/layout.js';
import { route } from './volcano/route.js';

/** 좁거나 큰 것 앞에서는 카메라가 알아서 물러나고 고개를 든다 */
const VIEWS = [
  // 화산 문을 지나면 엄마 얼굴을 올려다본다
  { x: 0, z: -43, r: 11, y: 11, dy: 5, yaw: 0, pitch: -0.1, dist: 15, rate: 2.4 },
  // 나무집 위: 집 벽에 막히지 않는 쪽으로 물러나 남쪽 바다를 본다
  { x: TREE.x + 7, z: TREE.z - 1.6, r: 5, y: 18, dy: 5, yaw: 2.78, pitch: 0.3, dist: 10, rate: 2.6 },
];

export default {
  id: 'volcano',
  name: '두근두근 화산',
  subtitle: '웃는 엄마 화산에게 올라가 보자!',
  spawn: { x: 0, z: 172, yaw: 0 },
  killY: -14,
  cull: 175,
  cullProps: 90,
  cullEntity: 82,
  map: { x0: -198, z0: -198, x1: 198, z1: 198, top: 60 },
  theme: {
    sky: { top: 0x2b3a94, mid: 0x8e86dc, bottom: 0xffb99a, stars: 0.35, sunSize: 1.4 },
    sun: { dir: [-0.62, 0.52, 0.5], color: 0xffe0bc, intensity: 2.7 },
    hemi: { sky: 0xb0b4ff, ground: 0xa06a90, intensity: 1.35 },
    fog: { color: 0x9b93dc, glow: 0xffb7a0, near: 170, far: 380 },
    ambient: {
      count: 130,
      colors: [0xffc070, 0xff8a5a, 0xffe6b0, 0x9ff0dc],
      size: 0.13,
      vel: [0.2, 0.5, 0.1],
      sway: 0.6,
    },
    clouds: { count: 13, color: 0xffd8d4, bottom: 0x9a8fd8, yMin: 60, yMax: 105 },
    grade: { exposure: 1.02, saturation: 1.06 },
  },
  build(b) {
    const T = b.toy;
    const play = makePlay(b);
    buildGround(b);
    horizon(b);

    b.quest({ id: 'baby', title: '아기 슬라임 5마리 찾기', need: 5, reward: 40, icon: 'baby' });
    b.quest({ id: 'egg', title: '용 알 5개 따뜻하게 데우기', need: 5, reward: 40, icon: 'baby' });
    b.quest({ id: 'ride', title: '놀이기구 4가지 타기', need: 4, reward: 30, icon: 'ride' });
    b.quest({ id: 'game', title: '미니게임 3개 이기기', need: 3, reward: 30, icon: 'game' });
    b.quest({ id: 'forge', title: '거대 모루에서 별 만들기', reward: 15, icon: 'star' });
    b.quest({ id: 'tickle', title: '엄마 화산 간지럽히기', reward: 15, icon: 'star' });
    b.quest({ id: 'lamp', title: '재의 숲 등불 6개 모두 켜기', reward: 20, icon: 'flag' });

    beach(b, T, play);
    village(b, T, play);
    spring(b, T, play);
    mine(b, T, play);
    lake(b, T, play);
    nest(b, T, play);
    geyser(b, T, play);
    forest(b, T, play);
    race(b, T, play);
    slope(b, T, play);
    crater(b, T, play);
    roads(b, T);
    mineCoaster(b);
    craterSmoke(b);
    veins(b, pave(b));
    groundCover(b);
    new CameraGuide(b, VIEWS);
  },
  route,
};
