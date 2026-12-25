// 7. 무지개 별나라: 떠 있는 섬 열 곳을 마음대로 돌아다니며 별등 셋을 깨우고, 별자리를 켜서 소원의 나무로 간다.
// 배치도와 이야기는 sky/plan.md, 좌표는 sky/map.js. 섬마다 파일이 하나씩 있다.
import { buildGround } from './sky/ground.js';
import { rainbowBridge } from './sky/bridges.js';
import { cloudSea, cloudTowers, planets, skyLife } from './sky/scenery.js';
import { BRIDGES } from './sky/map.js';
import { buildStory, ROUTE } from './sky/story.js';
import { buildRides, buildVehicles } from './sky/rides.js';
import { skyWhales } from './sky/whales.js';
import { buildRanch } from './sky/ranch.js';
import { buildVillage } from './sky/village.js';
import { buildMusic } from './sky/music.js';
import { buildMoon } from './sky/moon.js';
import { buildWhaleSea } from './sky/whalesea.js';
import { buildGlass } from './sky/glass.js';
import { buildObservatory } from './sky/observatory.js';
import { buildCandy } from './sky/candy.js';
import { buildWish, buildMemories } from './sky/wish.js';
import { catchFalls, MoonAir, SafeLanding } from './sky/air.js';
import { zonePlaques } from './sky/plaques.js';
import { cloudRims } from './sky/rims.js';
import { buildFlowers } from './sky/flowers.js';
import { playIntro } from './sky/intro.js';

export default {
  id: 'sky',
  name: '무지개 별나라',
  subtitle: '별등 셋을 깨우고 소원의 나무로 가자!',
  spawn: { x: 0, z: 166, yaw: 0 },
  killY: -30,
  cull: 150,
  cullProps: 100,
  cullEntity: 84,
  cullToy: 85,
  map: { x0: -180, z0: -230, x1: 185, z1: 190, top: 90 },
  theme: {
    sky: {
      top: 0x20286e,
      mid: 0x6c7fe0,
      bottom: 0xffd3c9,
      stars: 1,
      aurora: 0.5,
      aurora1: 0x8ff0d8,
      aurora2: 0xff9be0,
      sunSize: 0,
    },
    sun: { dir: [0.5, 0.74, 0.42], color: 0xffedd2, intensity: 2.7, shadow: 0.8 },
    hemi: { sky: 0xc8d6ff, ground: 0x8a78d8, intensity: 1.25 },
    fog: { color: 0x9fb4f0, glow: 0xffcfc6, near: 130, far: 640, height: [-14, 40, 0.5] },
    rim: { color: 0xfff0e0, strength: 0.32 },
    wind: 0.4,
    clouds: { count: 7, color: 0xfff3ea, bottom: 0xa9b2ee, yMin: 48, yMax: 105, rMin: 170, rMax: 260, size: 1.2 },
    ambient: {
      count: 150,
      colors: [0xfff2b8, 0xffd9d0, 0xcfe4ff],
      size: 0.1,
      vel: [0.15, 0.2, 0],
      sway: 0.5,
      twinkle: 1,
      glow: 1.4,
    },
    grade: {
      exposure: 1.0,
      saturation: 1.1,
      contrast: 1.08,
      lift: 0x04040e,
      gain: 0xffffff,
      vignette: 0.22,
      bloom: 0.28,
      bloomThreshold: 1.0,
    },
  },
  build(b) {
    buildGround(b);
    const bridges = {};
    for (const [id, from, to, o] of BRIDGES) bridges[id] = rainbowBridge(b, from, to, o);
    cloudSea(b);
    cloudTowers(b);
    planets(b);
    skyLife(b);
    skyWhales(b);
    buildQuests(b);
    const resume = buildStory(b);
    for (const zone of [
      buildRanch,
      buildVillage,
      buildMusic,
      buildMoon,
      buildWhaleSea,
      buildGlass,
      buildObservatory,
      buildMemories,
      buildCandy,
      buildWish,
    ])
      zone(b);
    zonePlaques(b);
    cloudRims(b);
    buildRides(b);
    buildVehicles(b);
    buildFlowers(b);
    catchFalls(b);
    b.entity(new MoonAir(b));
    b.entity(new SafeLanding());
    resume();
  },
  onStart(game) {
    if (!game.debug) playIntro(game);
  },
  route: ROUTE,
};

function buildQuests(b) {
  b.quest({ id: 'ride', title: '놀이기구 4가지 타기', icon: 'ride', need: 4, reward: 30 });
  b.quest({ id: 'baby', title: '아기 슬라임 5마리 찾기', icon: 'baby', need: 5, reward: 30 });
  b.quest({ id: 'sheep', title: '구름양 5마리 몰아넣기', icon: 'leaf', need: 5, reward: 25 });
  b.quest({ id: 'memory', title: '일곱 세상 추억 깨우기', icon: 'sparkle', need: 7, reward: 30 });
  b.quest({ id: 'play', title: '놀이 3가지 이기기', icon: 'game', need: 3, reward: 30 });
  b.quest({ id: 'song', title: "건반을 밟아 '작은 별' 연주", icon: 'music', reward: 20 });
  b.quest({ id: 'mochi', title: '달토끼와 떡 찧기', icon: 'sparkle', reward: 20 });
  const Z = (id, name, x, z, r, color, y) => b.zone({ id, name, x, z, r, color, y, dy: 22 });
  Z('ranch', '구름 목장', 0, 136, 56, 0x8fe0c4, 0);
  Z('village', '별 마을', 0, 28, 53, 0xffd66e, 6);
  Z('music', '음악 행성', -122, 84, 41, 0xff9fb8, 12);
  Z('moon', '달나라', 124, 68, 45, 0xfff0c4, 16);
  Z('whale', '고래 바다', 122, -52, 52, 0x5fd0e0, 2);
  Z('glass', '유리 별 정원', -122, -44, 45, 0x3fb8c0, 4);
  Z('observatory', '별바라기 천문대', 0, -92, 41, 0x6f80e0, 20);
  Z('memory', '추억 고리', -98, -142, 35, 0xcdbcff, 10);
  Z('candy', '사탕 비행장', 96, -142, 30, 0xffb079, 8);
  Z('wish', '소원의 나무', 0, -184, 35, 0xffc0c8, 32);
}
