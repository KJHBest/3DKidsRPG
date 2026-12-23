// 월드 1. 초록 초원마을: 튜토리얼 겸 가장 포근한 놀이터. 배치도는 meadow/plan.md
import { buildLand } from './meadow/land.js';
import { dressCliffs } from './meadow/cliffs.js';
import { carpet, plantForest } from './meadow/cover.js';
import { buildLife, buildQuests, buildVistas, rideShadows } from './meadow/quests.js';
import { resetPlaces } from './meadow/tools.js';
import { intro } from './meadow/fx.js';
import { mood } from './meadow/mood.js';
import { buildStart } from './meadow/zones/start.js';
import { buildVillage } from './meadow/zones/village.js';
import { buildBeeHill, buildFlowers } from './meadow/zones/flowers.js';
import { buildFarm } from './meadow/zones/farm.js';
import { buildWind } from './meadow/zones/wind.js';
import { buildCloud } from './meadow/zones/cloud.js';
import { buildPond } from './meadow/zones/pond.js';
import { buildForest } from './meadow/zones/forest.js';
import { buildGlow } from './meadow/zones/glow.js';
import { buildRuins } from './meadow/zones/ruins.js';
import { buildSky } from './meadow/zones/sky.js';
import { route } from './meadow/route.js';

export default {
  id: 'meadow',
  name: '초록 초원마을',
  subtitle: '봄바람 살랑, 모험이 시작되는 언덕',
  spawn: { x: 0, z: 150, yaw: 0 },
  killY: -14,
  cull: 136,
  cullProps: 100,
  cullToy: 62,
  cullEntity: 115,
  map: { x0: -165, z0: -285, x1: 165, z1: 180, top: 90 },
  theme: {
    sky: { top: 0x3f9fe8, mid: 0x8fd8ee, bottom: 0xcdeef2, sunSize: 1.2 },
    sun: { dir: [0.66, 0.62, 0.34], color: 0xffeccb, intensity: 2.85, shadow: 0.82 },
    hemi: { sky: 0xd2e6ff, ground: 0xc6cfb4, intensity: 1.2 },
    fog: { color: 0xc6ecf1, glow: 0xfff0c8, near: 105, far: 330, height: [-6, 14, 0.7] },
    rim: { color: 0xfff4c8, strength: 0.38 },
    wind: 0.42,
    clouds: { count: 7, color: 0xffffff, bottom: 0xcfe4f6, yMin: 60, yMax: 120, rMin: 170, rMax: 300, size: 1.5 },
    ambient: {
      count: 170,
      colors: [0xffc2cc, 0xffe3e0, 0xffffff, 0xff9d9b],
      size: 0.15,
      vel: [0.9, -0.55, 0.35],
      sway: 0.8,
    },
    grade: {
      exposure: 1,
      saturation: 1.1,
      contrast: 1.12,
      lift: 0x04060d,
      gain: 0xfffdf6,
      vignette: 0.2,
      bloom: 0.26,
      bloomThreshold: 1,
    },
  },
  build(b) {
    resetPlaces();
    buildLand(b);
    buildQuests(b);
    buildStart(b);
    buildVillage(b);
    buildFlowers(b);
    buildBeeHill(b);
    buildFarm(b);
    buildWind(b);
    buildCloud(b);
    buildPond(b);
    buildForest(b);
    buildGlow(b);
    buildRuins(b);
    buildSky(b);
    dressCliffs(b);
    plantForest(b);
    carpet(b);
    buildLife(b);
    buildVistas(b);
    rideShadows(b);
    mood(b, this.theme);
  },
  onStart(game) {
    if (!game.debug) this.playIntro(game);
  },
  /** 하늘나무에서 출발해 숲과 연못, 마을을 지나 주인공 등 뒤로 */
  playIntro(game) {
    intro(game, [
      { pos: [40, 62, -150], look: [0, 60, -264] },
      { pos: [46, 40, -40], look: [-10, 14, -110] },
      { pos: [24, 36, 4], look: [-8, 6, 52] },
      { pos: [8, 34, 116], look: [-6, 8, 60] },
      { pos: [0, 24, 166], look: [0, 16, 140] },
    ]);
  },
  route,
};
