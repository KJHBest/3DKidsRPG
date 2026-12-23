// 놀이기구 시연장 (게임 목록에는 없음). b.ride.* 의 모든 기구를 한 번씩 세워 두고 봇으로 검증한다. 복사해 쓸 예시를 겸한다.
const HILL = { x: -105, z: -88, r: 34, h: 15 };
const LAKE = { x: 78, z: -66, r: 40 };

export default {
  id: '_rides',
  name: '놀이기구 시험장',
  subtitle: '모든 기구를 한자리에!',
  spawn: { x: 0, z: 146, yaw: 0 },
  killY: -20,
  cull: 200,
  theme: {
    sky: { top: 0x4a8ef0, mid: 0xa8dcff, bottom: 0xffeedb },
    sun: { dir: [0.5, 0.75, 0.42], color: 0xfff0d4, intensity: 2.6 },
    hemi: { sky: 0xc4e2ff, ground: 0x9a93b8, intensity: 1.25 },
    fog: { color: 0xc6e4ff, glow: 0xfff0d8, near: 70, far: 260 },
    ambient: { count: 120, colors: [0xffffff, 0xffc4e0, 0xfff0a0], size: 0.13 },
    clouds: { count: 14 },
    grade: { exposure: 1.02, saturation: 1.05 },
  },
  build(b) {
    const { LP } = b;
    const height = (x, z) => {
      const hill = LP.smooth(HILL.r, 7, Math.hypot(x - HILL.x, z - HILL.z)) * HILL.h;
      const lake = LP.smooth(LAKE.r + 4, LAKE.r - 6, Math.hypot(x - LAKE.x, (z - LAKE.z) * 1.15)) * 5;
      const edge = LP.smooth(142, 160, Math.max(Math.abs(x), Math.abs(z))) * 12;
      return hill - lake + edge;
    };
    b.terrain({
      x: 0, z: 0, w: 330, d: 330, seg: 3, height,
      color: (x, y, z, s) => {
        if (s > 0.35) return 0xc9a06a;
        if (y < -0.7) return 0xf2dfa8;
        const road = Math.min(Math.abs(x) - 5, Math.abs(z + 18) - 5);
        return road < 0 ? 0xf6dfb4 : 0x93cf6c;
      },
    });
    b.liquid({ type: 'water', x: LAKE.x, z: LAKE.z, w: 88, d: 78, y: -1.1, seg: 3 });
    const clear = (x, z) => Math.abs(x) > 8 && Math.abs(z + 18) > 8;
    b.scatter(LP.tree({ seed: 4, h: 5 }), b.randomPoints([-150, -150, 150, 150], 60, { seed: 8, minDist: 12, ok: (x, z, y) => clear(x, z) && (Math.abs(x) > 136 || Math.abs(z) > 136) && y > -0.4 }), { cast: true });

    // ── 도는 기구 ──
    b.ride.carousel({ id: 'carousel', x: -20, z: 112, ry: Math.PI / 2, animals: ['horse', 'unicorn', 'swan', 'bunny'], n: 8, quest: 'spin' });
    b.ride.teacups({ id: 'teacups', x: 21, z: 112, ry: -Math.PI / 2, quest: 'spin' });
    b.ride.ferrisWheel({ id: 'ferris', x: -34, z: 76, ry: Math.PI / 2 });
    b.ride.swingRide({ id: 'chairs', x: -30, z: 40, ry: Math.PI / 2, quest: 'spin' });
    // ── 짜릿한 기구 ──
    b.ride.pirateShip({ id: 'viking', x: 26, z: 76, ry: Math.PI });
    b.ride.dropTower({ id: 'drop', x: 27, z: 44, ry: -Math.PI / 2 });
    b.ride.swing({ id: 'swing', x: -14, z: 10, ry: Math.PI });
    b.ride.seesaw({ id: 'seesaw', x: 13, z: 12, ry: 0, coins: 5 });
    b.ride.seesaw({ id: 'seesaw2', x: 24, z: 12, ry: 0, label: '건너가는 시소', color: 0x8fdc7c, to: [24, 0, -4] });
    b.ride.balloon({ id: 'balloon', x: -14, z: -34, h: 24, coins: 6 });
    b.ride.balloon({ id: 'balloon2', x: -66, z: -70, label: '언덕 열기구', to: [-98, 15, -80], colors: [0x7fdc9a, 0xffffff, 0x6fc8ff, 0xffffff] });
    b.ride.cannon({ id: 'cannon', x: 14, z: -36, to: [4, 0, -96], coins: 8 });
    // ── 롤러코스터 ──
    b.ride.coaster({
      id: 'coaster', label: '별똥별 열차', side: 'left', coins: 24,
      path: [[62, 1.2, 128], [62, 1.2, 100], [62, 3, 84], [64, 15, 56], [72, 20, 42], [88, 19, 38], [98, 8, 52], [98, 2.4, 72, { loop: 6.2, shift: 4 }], [102, 4, 96], [108, 11, 112], [122, 12, 116], [130, 8, 100], [126, 4, 78], [114, 8, 60], [118, 11, 42], [131, 8, 48], [134, 4, 74], [132, 6, 104], [124, 9, 128], [104, 7, 136], [82, 3.5, 137], [68, 1.6, 137]],
    });
    b.ride.coaster({
      id: 'mine', label: '광산 수레', car: 'mine', cars: 3, vMax: 19, side: 'right', coins: 16,
      path: [[-62, 1, 20], [-62, 1, 44], [-64, 2.5, 60], [-76, 9, 76], [-94, 12, 80], [-108, 9, 68], [-104, 4, 50], [-92, 6, 40], [-82, 8, 50], [-88, 5, 64], [-104, 2.6, 88], [-124, 5, 92], [-134, 9, 72], [-128, 5, 48], [-116, 2.2, 30], [-100, 4, 18], [-84, 2.5, 6], [-68, 1.2, 6]],
    });
    b.ride.coaster({
      id: 'flume', label: '통나무 물길', car: 'log', cars: 1, vMax: 20, vMin: 5.5, side: 'left', closed: false, coins: 12,
      path: [[30, 0.9, -128], [44, 0.9, -128], [56, 2, -128], [82, 13, -130], [98, 14.5, -126], [104, 13.5, -114], [96, 12, -106], [82, 11, -108], [64, 3, -116], [50, 1.4, -118], [34, 1.2, -118], [22, 1, -118]],
    });
    // ── 이동용 레일 ──
    b.ride.rail({ id: 'zip', label: '짚라인', car: 'zip', mode: 'oneway', path: [[-102, null, -74], [-62, null, -40]], coins: 8 });
    b.ride.rail({ id: 'gondola', label: '케이블카', car: 'gondola', mode: 'pingpong', speed: 8, path: [[-128, null, -40, { stop: '아랫마을' }], [-120, 14, -60], [-112, null, -84, { stop: '언덕 위', side: 'left' }]] });
    b.ride.rail({ id: 'train', label: '꼬마 기차', car: 'train', mode: 'loop', cars: 3, run: true, speed: 8, path: [[-8, null, 134, { stop: '입구역' }], [-40, null, 134], [-52, null, 120], [-52, null, 98, { stop: '관람차역' }], [-52, null, 30], [-44, null, 14], [-26, null, 14], [-10, null, 26, { stop: '그네역', side: 'left' }], [-10, null, 60], [-10, null, 100], [6, null, 122]] });
    b.ride.rail({ id: 'whale', label: '하늘 고래', car: 'whale', mode: 'pingpong', speed: 11, path: [[14, null, -8, { stop: '큰길' }], [40, 12, -22], [70, 16, -50], [112, 10, -80], [126, null, -98, { stop: '호수 건너' }]] });
    b.ride.rail({ id: 'carpet', label: '마법 양탄자', car: 'carpet', mode: 'loop', speed: 10, path: [[-30, null, -52, { stop: '양탄자' }], [-44, 7, -66], [-40, 12, -92], [-18, 12, -104], [-6, 8, -84], [-16, 3, -60]] });
    // ── 미끄럼틀 ──
    b.ride.slide({ id: 'slide', label: '물놀이 미끄럼틀', lift: [118, -20], coins: 15, path: [[130, 17, -30], [130, 16, -16], [122, 13.5, -2], [108, 11, 2], [98, 8.5, -8], [104, 6, -20], [116, 3.6, -14], [112, 1.6, 4], [98, 0.5, 14], [88, 0.4, 16]] });
    b.ride.slide({ id: 'slide2', label: '무지개 미끄럼틀', style: 'rainbow', color: 0xb79bff, path: [[-94, null, -96], [-82, 12, -101], [-68, 7, -98], [-54, 3, -104], [-40, 0.5, -112], [-32, 0.4, -114]] });
    // ── 탈것 ──
    ['carrot', 'bug', 'rover', 'snowmobile', 'camel', 'dino', 'broom', 'cloud'].forEach((kind, i) => b.ride.vehicle({ id: kind, kind, x: 12 + i * 6, z: -18, ry: Math.PI, quest: i ? undefined : 'drive' }));
    b.ride.vehicle({ id: 'boat', kind: 'boat', x: 41, y: -1.15, z: -58, ry: Math.PI / 2 });
    b.ride.vehicle({ id: 'duck', kind: 'duck', x: 40.5, y: -1.15, z: -72, ry: Math.PI / 2 });
    b.ride.bumperArena({ id: 'arena', x: -36, z: -8 });
    b.ride.boostPad({ x: -70, z: -18, ry: -Math.PI / 2 });
    b.ride.ramp({ x: -92, z: -18, ry: -Math.PI / 2 });

    b.coinLine([0, 136], [0, 60], 14);
    b.star(-105, null, -88);
    b.star(126, null, -106);
    b.star(-32, null, -120);
    for (const z of [120, 30, -60]) b.checkpoint({ x: 6, z });
    b.quest({ id: 'spin', title: '도는 기구 3개 타기', need: 3, reward: 20 });
    b.quest({ id: 'drive', title: '당근 자동차 몰기', reward: 10 });
    b.zone({ id: 'spin', name: '빙글빙글 광장', x: 0, z: 110, r: 40 });
    b.goal({ x: 0, z: -136 });
  },
  route: [
    { to: [0, 112] },
    { to: [-12.5, 112], r: 3, mount: true, until: (g) => g.level.rides.carousel.finished > 0 },
    { to: [0, 90] },
    { to: [0, 44] },
    { to: [22, 44], r: 3, mount: true, until: (g) => g.level.rides.drop.finished > 0 },
    { to: [0, 30] },
    { to: [6, -20] },
    { to: [10, -30] },
    { to: [15.2, -33.5], r: 3.6, mount: true, until: (g) => g.level.rides.cannon.finished > 0 },
    { to: [4, -100], r: 2 },
    { to: [0, -136], t: 20 },
  ],
};
