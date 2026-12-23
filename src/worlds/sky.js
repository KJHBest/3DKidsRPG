// 7. 무지개 별나라: 구름 위 별섬들을 돌며 별등 셋을 깨우고, 별고래를 타고 무지개 왕관으로 간다.
// 구역 배치는 sky/zones.js, 모델은 sky/props.js, 전용 기믹은 sky/entities.js, 원경은 sky/backdrop.js
import { backdrop } from './sky/backdrop.js';
import { GrowingRainbow } from './sky/entities.js';
import { mood } from './sky/mood.js';
import * as Z from './sky/zones.js';

const { AT, refs } = Z;
/** 월드가 80m 넘게 솟으므로 추락 판정 높이를 마지막으로 밟은 바닥에 맞춘다 */
function followKillY(b) {
  b.animate((dt, t, g) => { const p = g.player; if (p.state === 'bubble') b.level.killY = Math.min(p.bubble.from.y, p.bubble.to.y) - 20; else if (p.onGround) b.level.killY = p.pos.y - 17; });
}

export default {
  id: 'sky', name: '무지개 별나라', subtitle: '잠든 별등 셋을 깨워 무지개를 되찾자!',
  spawn: { x: 0, z: 48, yaw: 0 }, killY: -18,
  theme: {
    sky: { top: 0x332c9c, mid: 0x8062e0, bottom: 0xe0a2ee, stars: 0.95, aurora: 0.55, aurora1: 0x8ff0d8, aurora2: 0xff9be0, sunSize: 0 },
    sun: { dir: [0.5, 0.72, 0.48], color: 0xffe9cf, intensity: 2.6, shadow: 0.75 }, hemi: { sky: 0xe2d2ff, ground: 0xffa0d2, intensity: 1.6 },
    fog: { color: 0xdca2ec, glow: 0xffbcd8, near: 100, far: 380, height: [-28, 26, 0.4] }, rim: { color: 0xffdff2, strength: 0.4 }, wind: 0.4,
    clouds: { count: 7, color: 0xf2dce4, bottom: 0xc79aea, yMin: 2, yMax: 60, rMin: 120, rMax: 215, size: 1.1 },
    ambient: { count: 170, colors: [0xfff2b8, 0xffd0ea, 0xcfe4ff], size: 0.12, vel: [0.15, 0.2, 0], sway: 0.5, twinkle: 1, glow: 1.5 },
    grade: { exposure: 1.0, saturation: 1.08, contrast: 1.06, lift: 0x0a0418, gain: 0xffffff, vignette: 0.26, bloom: 0.3, bloomThreshold: 1.0 },
  },
  build(b) {
    Z.startIsle(b); Z.rainbowBridge(b); Z.candyIsle(b); Z.skyHop(b); Z.hub(b); Z.iceIsle(b); Z.cakeIsle(b); Z.pondIsle(b); Z.dock(b); Z.constellation(b); Z.crownIsle(b);
    const bg = backdrop(b), missing = b.entity(new GrowingRainbow(b.level, bg.missing)); mood(b, this.theme, bg.sea); // 별등을 다 켜면 하늘의 대무지개가 이어진다
    b.entity({ id: 'skygate', n: 0, signal() { if (++this.n === 3) missing.start(); } });
    followKillY(b);
  },
  get route() { return route(); },
};

/** 봇 경로: 필수 관문을 모두 풀며 포털까지 (배치 상수와 함께 움직인다) */
function route() {
  const [px, , pz] = AT.pond, [cx, , cz] = AT.pondStep, boatNear = (x) => () => Math.abs(refs.boat.g.position.x - x) < 0.2, bounced = (g) => g.player.vel.y > 12.8, br = (t) => { const p = Z.bridgePoint(t); return [p.x, p.z]; };
  return [
    { to: [0, 33] }, { to: br(0.25) }, { to: br(0.5) }, { to: br(0.75) }, { to: [-9, -13] }, { to: [-11, -26] }, { to: [-9, -41.5] }, { to: [-8, -48.5], jump: true }, { to: [-7.4, -52], r: 1.2, air: true, jump: true, until: bounced },
    { to: [-3.4, -60.5], r: 2 }, { to: [-1.6, -64.6], r: 1.6, air: true, until: (g) => g.player.pos.y > 17 }, { to: [0, -76] },
    // 빙수 섬 (불)
    { to: [-7, -88] }, { to: [-17.8, -94], until: boatNear(-22.4), wait: 0.1, t: 20 }, { to: [-22.4, -94.4], r: 0.7 }, { to: [-34, -94], hold: 3.6, t: 20 }, { to: [-36.4, -94], element: 'fire' }, { to: [-39.8, -94], attack: true, wait: 0.8 }, { to: [-48.7, -94] },
    { to: [-34, -94] }, { to: [-32, -94], until: boatNear(-29.4), wait: 0.1, t: 20 }, { to: [-29.4, -94.4], r: 0.7 }, { to: [-17.6, -94], hold: 3.6, t: 20 },
    // 케이크 섬 (물)
    { to: [-5, -87] }, { to: [6, -87] }, { to: [17.6, -94] }, { to: [23.1, -94], jump: true }, { to: [29.3, -93.4], jump: true }, { to: [35, -94], jump: true }, { to: [37, -94], element: 'water' }, { to: [39.6, -94], attack: true, wait: 0.8 }, { to: [44.6, -94] }, { to: [51.6, -94], t: 8 },
    { to: [44, -94] }, { to: [35, -94] }, { to: [29.3, -93.4], jump: true }, { to: [23.1, -94], jump: true }, { to: [16.6, -92], jump: true },
    // 연못 섬 (얼음)
    { to: [9.4, -76.6] }, { to: [cx - 1.5, cz - 1.8], jump: true }, { to: refs.pondPad ?? [cx, cz], r: 1.2, jump: true, air: true, until: bounced }, { to: [refs.iceCoin?.[0] ?? px, refs.iceCoin?.[1] ?? pz], element: 'ice', r: 1.2, t: 10 }, { to: refs.geyser ?? [px, pz], attack: true, r: 0.6, t: 10 }, { to: [px, pz], r: 1.9, jump: true, double: true }, { to: [px - 10.5, pz - 4], t: 10 }, { to: [cx + 3.4, cz + 6.4] }, { to: [cx - 0.8, cz - 1.4], jump: true, r: 1.2, t: 10 }, { to: [8.6, -78], jump: true, t: 10 },
    // 별문 → 고래 → 북두칠성 → 왕관
    { to: [3.5, -98] }, { to: [0, -106] }, { to: [0, -116] }, { to: [0.5, -127.5], until: () => refs.whale.mode === 'dock', wait: 0.2, t: 20 }, { to: [0, -134.6], jump: true, r: 1.2 }, { to: [-4.5, -201], hold: 20, t: 40 }, { to: [-6, -207] },
    ...AT.stars.map(([x, , z]) => ({ to: [x, z], jump: true, r: 0.9 })), { to: [0, -238.5], jump: true }, { to: [0, -252.5], t: 12 },
  ];
}
