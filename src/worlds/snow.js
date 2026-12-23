// 반짝 설원 — 오로라가 흐르는 보랏빛 황혼의 아주 넓은 눈 놀이터. 배치도는 snow/plan.md
import { SPAWN, height } from './snow/layout.js';
import { PAINT, color } from './snow/ground.js';
import { closeFloor, openFloor } from './snow/groundfx.js';
import { backdrop } from './snow/backdrop.js';
import { nature } from './snow/nature.js';
import { story, sea, zones, ROUTE } from './snow/story.js';
import { plaza } from './snow/zones/plaza.js';
import { bay } from './snow/zones/bay.js';
import { ski } from './snow/zones/ski.js';
import { forest } from './snow/zones/forest.js';
import { lake } from './snow/zones/lake.js';
import { springs } from './snow/zones/springs.js';
import { harbor } from './snow/zones/harbor.js';
import { cave } from './snow/zones/cave.js';
import { aurora } from './snow/zones/aurora.js';
import { palace } from './snow/zones/palace.js';

export default {
  id: 'snow',
  name: '반짝 설원',
  subtitle: '오로라 아래, 꽁꽁 언 고래가 코~ 자고 있어',
  spawn: { x: SPAWN.x, z: SPAWN.z, yaw: 0 },
  killY: -18,
  cull: 170,
  cullToy: 78,
  cullEntity: 105,
  map: { x0: -172, z0: -206, x1: 172, z1: 170, top: 62 },
  theme: {
    sky: {
      top: 0x2b2a72,
      mid: 0x8176cf,
      bottom: 0xffb9a6,
      stars: 0.9,
      aurora: 0.85,
      aurora1: 0x5cf0c8,
      aurora2: 0xb07bff,
      sunSize: 0,
    },
    sun: { dir: [0.62, 0.66, 0.42], color: 0xffe4cc, intensity: 2.8, shadow: 0.78 },
    hemi: { sky: 0xa3b8ff, ground: 0x9488e0, intensity: 1.4 },
    fog: { color: 0xa79be6, glow: 0xffc4b4, near: 105, far: 430, height: [-1, 14, 0.5] },
    rim: { color: 0xd9d4ff, strength: 0.4 },
    wind: 0.3,
    clouds: { count: 9, color: 0xf0c4dc, bottom: 0xa08cd8, yMin: 72, yMax: 115, rMin: 170, rMax: 235, size: 1.2 },
    ambient: { count: 420, colors: [0xffffff, 0xf0f0ff, 0xdff5ff], size: 0.1, vel: [0.7, -1.3, 0.35], sway: 0.9 },
    grade: {
      exposure: 1.07,
      saturation: 1.06,
      contrast: 1.12,
      lift: 0x06041a,
      vignette: 0.26,
      bloom: 0.36,
      bloomThreshold: 1.05,
    },
  },
  build(b) {
    const R = b.LP.rng(77);
    const floor = openFloor(b);
    floor.terrain({ x: 0, z: -17, w: 366, d: 402, seg: 3, height, color, paint: PAINT, seed: 5, jitter: 0.03, far: true });
    const sky = backdrop(b, R);
    nature(b, R);
    zones(b);
    sea(b);
    story(b);
    plaza(b);
    ski(b, R);
    forest(b);
    lake(b);
    bay(b, R);
    springs(b);
    harbor(b);
    cave(b, R);
    aurora(b, sky);
    palace(b, R);
    closeFloor(b, floor, this.theme.sun.dir);
  },
  onStart(game, level) {
    if (game.save.world('snow').cleared) return;
    const V = level.b.THREE.Vector3;
    game.camera.cinematic({ pos: new V(44, 46, 6), look: new V(6, 30, -72), time: 3.6 });
    game.after(0.9, () => game.toast('저기 봐! 산만 한 고래 푸우가 꽁꽁 얼어 버렸어!'));
  },
  route: ROUTE,
};
