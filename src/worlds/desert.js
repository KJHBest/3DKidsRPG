// 둘째 세상: 황금 사막. 배치도는 desert/plan.md
import * as THREE from 'three';
import { buildLand } from './desert/land.js';
import { closeFloor } from './desert/ground.js';
import { ZONES } from './desert/layout.js';
import { buildHill } from './desert/hill.js';
import { buildMarket } from './desert/market.js';
import { buildCamp } from './desert/camp.js';
import { buildBones } from './desert/bones.js';
import { buildCanyon } from './desert/canyon.js';
import { buildHarbor } from './desert/harbor.js';
import { buildCactus } from './desert/cactus.js';
import { buildDunes } from './desert/dunes.js';
import { buildTemple } from './desert/temple.js';
import { buildPyramid } from './desert/pyramid.js';
import { buildNorth } from './desert/north.js';
import { buildRelics } from './desert/relics.js';
import { buildWilds } from './desert/wilds.js';
import { route } from './desert/route.js';

export default {
  id: 'desert',
  name: '황금 사막',
  subtitle: '노을빛 모래 너머, 잠든 피라미드를 깨워 보자!',
  spawn: { x: 0, z: 146, yaw: 0 },
  killY: -18,
  cull: 175,
  cullProps: 80,
  cullEntity: 82,
  map: { x0: -180, z0: -254, x1: 180, z1: 176, top: 46 },
  theme: {
    sky: { top: 0x3a66d8, mid: 0x86cdf0, bottom: 0xffcfae, sunSize: 0 },
    sun: { dir: [-0.62, 0.6, 0.38], color: 0xffdca6, intensity: 2.7, shadow: 0.88 },
    hemi: { sky: 0x9fa8ff, ground: 0xd9927f, intensity: 1.35 },
    fog: { color: 0xeec3cc, glow: 0xffe9b8, near: 85, far: 470, height: [-8, 20, 0.7] },
    rim: { color: 0xffdf9c, strength: 0.4 },
    wind: 0.5,
    clouds: { count: 14, color: 0xfff4e6, bottom: 0xffbfae, yMin: 64, yMax: 110, rMin: 130, rMax: 260, size: 1.15 },
    ambient: { count: 260, colors: [0xffe2a8, 0xfff4d8, 0xf6c27a], size: 0.12, vel: [3.2, 0.1, 0.8], sway: 1.2 },
    grade: {
      exposure: 1.02,
      saturation: 1.14,
      contrast: 1.07,
      lift: 0x140a26,
      gain: 0xfff6ec,
      vignette: 0.2,
      bloom: 0.32,
      bloomThreshold: 0.95,
    },
  },
  build(b) {
    const floor = buildLand(b);
    for (const [id, q] of Object.entries(ZONES)) {
      b.zone({ id, name: q.name, x: q.x, z: q.z, r: q.r, icon: q.icon, color: q.tint });
    }
    b.quest({ id: 'baby', title: '아기 슬라임 5마리 찾기', need: 5, reward: 40, icon: 'baby' });
    b.quest({ id: 'bone', title: '공룡 뼈 5조각 파내기', need: 5, reward: 30, icon: 'game' });
    b.quest({ id: 'water', title: '끊어진 물길 잇기', reward: 25, icon: 'flag' });
    b.quest({ id: 'light', title: '거울로 빛의 문 열기', reward: 25, icon: 'star' });
    b.quest({ id: 'band', title: '항아리 악단 앙코르 받기', reward: 20, icon: 'npc' });
    b.quest({ id: 'ride', title: '놀이기구 4가지 타기', need: 4, reward: 30, icon: 'ride' });
    b.quest({ id: 'play', title: '미니게임 3개 이기기', need: 3, reward: 30, icon: 'game' });
    buildHill(b);
    buildMarket(b);
    buildCamp(b);
    buildBones(b);
    buildCanyon(b);
    buildHarbor(b);
    buildCactus(b);
    buildDunes(b);
    buildTemple(b);
    buildPyramid(b);
    buildNorth(b);
    buildRelics(b);
    buildWilds(b);
    closeFloor(b, floor, this.theme.sun.dir);
  },
  /** 입장 연출: 노을 아래 사막 전경 → 슬라임 */
  onStart(game) {
    game.camera.cinematic?.({ pos: new THREE.Vector3(30, 42, 176), look: new THREE.Vector3(0, 6, -40), time: 3 });
  },
  route,
};
