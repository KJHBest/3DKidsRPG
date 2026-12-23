// 성곽 왕국: 보름달 밤의 아주 넓은 동화 성. 배치도는 castle/plan.md
import { height, ground, PAINT, WATER } from './castle/layout.js';
import { Placer } from './castle/place.js';
import { buildCastle } from './castle/architecture.js';
import { buildStory } from './castle/story.js';
import { ROUTE } from './castle/route.js';
import { intro, framing } from './castle/intro.js';
import { buildZones } from './castle/world.js';
import { buildBackdrop } from './castle/backdrop.js';

const THEME = {
  sky: { top: 0x10124c, mid: 0x33349a, bottom: 0x6c62c4, stars: 1, sunSize: 0 },
  sun: { dir: [0.58, 0.66, 0.34], color: 0xe9ecff, intensity: 2.7, shadow: 0.78 },
  hemi: { sky: 0xa3b0ff, ground: 0x7a5a86, intensity: 1.35 },
  fog: { color: 0x6c62c4, glow: 0xc995dc, near: 90, far: 460 },
  rim: { color: 0xcfd6ff, strength: 0.5 },
  wind: 0.6,
  clouds: { count: 8, color: 0x8a84dc, bottom: 0x4c48a8, yMin: 60, yMax: 110, rMin: 190, rMax: 280, size: 1.4 },
  ambient: {
    count: 150,
    colors: [0xffe08a, 0xffb0d4, 0xc4b0ff],
    size: 0.13,
    vel: [0.15, 0.12, 0.1],
    sway: 1.2,
    twinkle: 1,
    glow: 1.8,
  },
  grade: { exposure: 1.08, saturation: 1.05, contrast: 1.08, vignette: 0.36, bloom: 0.42, bloomThreshold: 0.95 },
};

function land(b) {
  b.terrain({ x: 0, z: -13.5, w: 378, d: 399, seg: 3, height, color: ground, paint: PAINT, seed: 6, cast: false });
  b.liquid({
    type: 'water',
    x: 0,
    z: 24,
    w: 372,
    d: 74,
    y: WATER,
    seg: 2.6,
    shallow: 0x7fb4f0,
    deep: 0x2f3f9c,
    foam: 0xe6e0ff,
  });
}

export default {
  id: 'castle',
  name: '달빛 성곽',
  subtitle: '보름달 아래, 장미와 먹구름의 성',
  spawn: { x: 0, z: 157, yaw: 0 },
  killY: -14,
  cull: 160,
  map: { x0: -304, z0: -204, x1: 172, z1: 178, top: 90 },
  theme: THEME,
  build(b) {
    const k = new Placer(b);
    land(b);
    buildCastle(b, k);
    buildStory(b, k);
    buildBackdrop(b, k);
    buildZones(b, k);
    framing(b);
    k.flush();
  },
  onStart(game) {
    game.ui?.setBoss?.(null);
    intro(game);
  },
  route: ROUTE,
};
