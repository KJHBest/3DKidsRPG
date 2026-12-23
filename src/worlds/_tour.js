// 통합 시험 월드 (게임 목록에는 없음). docs/RIDES.md 와 docs/TOYS.md 만 보고 만든 작은 월드의 본보기.
// 넓은 땅 + 구역 3개 + 기구 6개 + 탈것 2대 + 소품·미니게임 + 할 일 4개 + 잠긴 길목 하나 + 무지개 문
const HILL = { x: -92, z: -6, r: 34, h: 12 };
const LAKE = { x: 98, z: -12, r: 34 };
const RIDGE = -72; // 이 산줄기의 문을 열어야 무지개 문으로 갈 수 있다

export default {
  id: '_tour',
  name: '한 바퀴 언덕',
  subtitle: '타고, 치고, 굴리고, 놀아 보자!',
  spawn: { x: 0, z: 138, yaw: 0 },
  killY: -20,
  cull: 215,
  map: { x0: -160, z0: -160, x1: 160, z1: 160, top: 60 },
  theme: {
    sky: { top: 0x4a8ef0, mid: 0xa8dcff, bottom: 0xffeedb },
    sun: { dir: [0.5, 0.75, 0.42], color: 0xfff0d4, intensity: 2.6 },
    hemi: { sky: 0xc4e2ff, ground: 0x9a93b8, intensity: 1.25 },
    fog: { color: 0xc6e4ff, glow: 0xfff0d8, near: 70, far: 205 },
    ambient: { count: 120, colors: [0xffffff, 0xffc4e0, 0xfff0a0], size: 0.13 },
    clouds: { count: 14 },
    grade: { exposure: 1.02, saturation: 1.05 },
  },
  build(b) {
    const { LP } = b;
    const T = b.toy;
    const height = (x, z) => {
      const hill = LP.smooth(HILL.r, 9, Math.hypot(x - HILL.x, z - HILL.z)) * HILL.h;
      const lake = LP.smooth(LAKE.r + 4, LAKE.r - 6, Math.hypot(x - LAKE.x, z - LAKE.z)) * 5;
      const edge = LP.smooth(143, 158, Math.max(Math.abs(x), Math.abs(z))) * 13;
      const gap = LP.smooth(5, 9, Math.abs(x));
      const ridge = LP.smooth(11, 4, Math.abs(z - RIDGE)) * 11 * gap;
      return Math.max(hill, edge, ridge) - lake;
    };
    // 길 경계를 격자(seg 3)의 배수에 맞춰야 가장자리가 톱니처럼 되지 않는다
    const road = (x, z) => Math.abs(x) < 6 || (z > 36 && z < 45 && Math.abs(x) < 96);
    b.terrain({
      x: 0,
      z: 0,
      w: 330,
      d: 330,
      seg: 3,
      height,
      color: (x, y, z, s) => {
        if (s > 0.35) return 0xc39a68;
        if (y < -0.6) return 0xf2dfa8;
        return road(x, z) ? 0xf6dfb4 : z < RIDGE ? 0xb9a7e6 : x < -45 ? 0xa9d765 : 0x8fcf72;
      },
    });
    b.liquid({ type: 'water', x: LAKE.x, z: LAKE.z, w: 80, d: 80, y: -1.1 });
    const nearSlide = (x, z) => x < -112 && z > 20 && z < 74; // 기구가 지나가는 자리에는 나무를 심지 않는다
    const wild = (x, z, y) =>
      Math.max(Math.abs(x), Math.abs(z)) > 128 && !road(x, z) && !nearSlide(x, z) && y > -0.4;
    const spots = b.randomPoints([-154, -154, 154, 154], 90, { seed: 8, minDist: 9, ok: wild });
    b.scatter(LP.tree({ seed: 4, h: 6 }), spots, { cast: true });
    b.grass({ area: [-60, -60, 60, 130], count: 1500, ok: (x, z) => !road(x, z) });

    b.zone({ id: 'plaza', name: '해님 광장', x: 0, z: 96, r: 48, icon: 'ride' });
    b.zone({ id: 'hill', name: '과일 언덕', x: -92, z: 10, r: 52, icon: 'flag' });
    b.zone({ id: 'lake', name: '방울 호수', x: 88, z: 0, r: 52, icon: 'game' });
    b.quest({ id: 'ride', title: '놀이기구 3가지 타기', need: 3, reward: 30, icon: 'ride' });
    b.quest({ id: 'baby', title: '아기 슬라임 3마리 찾기', need: 3, reward: 30, icon: 'baby' });
    b.quest({ id: 'play', title: '미니게임 2개 이기기', need: 2, reward: 30, icon: 'game' });
    b.quest({ id: 'drive', title: '당근 자동차 몰아 보기', reward: 10, icon: 'car' });

    this.plaza(b, T);
    this.hillside(b, T);
    this.lakeside(b, T);
    this.finale(b, T);

    b.checkpoint({ x: 4, z: 118 });
    b.checkpoint({ x: 4, z: 40, name: '네거리' });
    b.checkpoint({ x: -56, z: 40 });
    b.checkpoint({ x: 58, z: 40 });
    b.checkpoint({ x: 4, z: -52, name: '별 문 앞' });
    b.star(HILL.x, null, HILL.z);
    b.star(LAKE.x, null, -58);
    b.star(-40, null, -110);
    b.coinLine([0, 132], [0, -60], 34);
    b.coinLine([-90, 40], [-8, 40], 14);
    b.coinLine([8, 40], [90, 40], 14);
    b.goal({ x: 0, z: -132 });
  },

  /** 해님 광장: 도는 기구, 연주, 춤 */
  plaza(b, T) {
    b.ride.carousel({
      id: 'carousel',
      x: -20,
      z: 100,
      ry: Math.PI / 2,
      animals: ['horse', 'swan', 'bunny'],
      quest: 'ride',
    });
    b.ride.ferrisWheel({ id: 'ferris', x: 34, z: 92, ry: -Math.PI / 2, quest: 'ride' });
    b.ride.pirateShip({ id: 'viking', x: -36, z: 68, ry: 0, quest: 'ride' });
    b.ride.vehicle({ id: 'carrot', kind: 'carrot', x: 12, z: 56, ry: Math.PI, quest: 'drive' });
    b.npc({ x: 6, z: 128, name: '몽실이', color: 'pink', lines: ['어서 와! 회전목마부터 타 볼래?', '등불 셋을 켜면 큰 문이 열려!'] });
    b.sign({ x: -6, z: 124, text: '노란 고리로 가면 놀이기구를 탈 수 있어!' });
    T.xylophone({ x: 16, z: 122 });
    T.danceFloor({ x: 20, z: 72, ry: -Math.PI / 2 });
    T.whack({ x: -12, z: 60, ry: Math.PI / 2, quest: 'play' });
    T.many('crate', [[-8, 112], [-9.4, 112.3], [-8.6, 113.6]], { look: 'gift' });
    T.crate({ x: -8.7, z: 112.1, y: 1.08, look: 'gift' });
    T.many('bush', [[10, 100], [13, 102], [9, 84], [-9, 84]]);
    T.many('pinwheel', [[7, 134], [-7, 134], [8, 108], [-8, 106]]);
    T.photoSpot({ x: 12, z: 112, ry: Math.PI / 2 });
    T.trampoline({ x: 12, z: 92 });
  },

  /** 과일 언덕: 꼭대기에서 미끄럼틀과 짚라인 */
  hillside(b, T) {
    b.ride.rail({
      id: 'zip',
      label: '언덕 짚라인',
      car: 'zip',
      mode: 'oneway',
      path: [[-78, null, -10], [-30, null, 6]],
      coins: 8,
      quest: 'ride',
    });
    b.ride.slide({
      id: 'slide',
      label: '무지개 미끄럼틀',
      style: 'rainbow',
      path: [[-96, null, 6], [-98, 9, 20], [-108, 5.5, 32], [-122, 2.5, 34], [-128, 0.6, 48], [-128, 0.5, 58]],
      quest: 'ride',
    });
    T.catchFalling({ x: -70, z: 48, ry: Math.PI, quest: 'play', items: ['apple', 'orange'] });
    T.many('critter', [[-112, 60], [-66, 20], [-74, 30]], { kind: 'squirrel' });
    T.many('bush', [[-60, 30], [-64, 27], [-120, 14], [-122, 18]], { berry: 0xff6b6b });
    T.baby({ x: -124, z: 10 });
    T.many('pot', [[-86, 50], [-87.4, 50.6], [-85, 51]]);
    T.nest({ x: -84, z: 62 });
    T.butterflies({ x: -100, z: 52 });
  },

  /** 방울 호수: 배, 볼링 대신 고리 경주, 방울 기계 */
  lakeside(b, T) {
    b.ride.vehicle({ id: 'boat', kind: 'boat', x: 64, y: -1.15, z: -12, ry: Math.PI / 2 });
    b.ride.cannon({ id: 'cannon', x: 74, z: 58, to: [30, 0, 20], coins: 6, quest: 'ride' });
    T.ringRace({
      x: 30,
      z: 34,
      quest: 'play',
      rings: [[30, 22], [28, 10], [20, -2], [16, -16], [26, -26], [40, -22]],
    });
    T.bubbleMaker({ x: 46, z: 26 });
    T.ball({ x: 50, z: 58, look: 'beach' });
    T.goalNet({ x: 50, z: 72, ry: Math.PI });
    T.many('crate', [[62, 30], [63.4, 30.4], [66, 32]], { look: 'sandcastle' });
    T.many('critter', [[54, 30], [58, -34]], { kind: 'crab' });
    T.baby({ x: 84, z: -52 });
    T.flowerBed({ x: 44, z: 6 });
    b.elementCoin('water', 40, null, 10);
    T.warp({ a: { x: 24, z: 50 }, b: { x: 112, z: -58, ry: Math.PI }, look: 'mushroom' });
  },

  /** 등불 셋 → 문 → 무지개 문 */
  finale(b, T) {
    b.door({ id: 'gate', x: 0, z: RIDGE, w: 8, h: 7, blockW: 22, hint: '큰 문이야. 옆에 있는 등불 셋을 콩콩 켜 보자!' });
    T.many('lantern', [[-8, -50], [8, -46], [0, -42]], { any: true, group: 'gate', link: 'gate' });
    T.firework({ x: -10, z: -98, id: 'fw' });
    T.firework({ x: 10, z: -98, id: 'fw' });
    T.button({ x: 0, z: -92, link: 'fw' });
    T.baby({ x: -34, z: -120 });
    T.many('bush', [[-30, -118], [-37, -122], [30, -110]], { color: 0xc79bf0, top: 0xf0c8ff });
    T.many('crate', [[20, -100], [21.4, -100.6]], { look: 'crystal' });
    b.chest({ x: 40, z: -120 });
  },

  route: [
    { to: [0, 112] },
    { to: [-12.5, 100], mount: true, until: (g) => g.level.rides.carousel.finished > 0 },
    { to: [0, 84] },
    { to: [0, 40] },
    { to: [0, -34] },
    { to: [0, -40.8], attack: true, until: (g) => g.level.b.toy.kit.toys.some((t) => t.o.group === 'gate' && t.lit) },
    { to: [6.6, -45], attack: true, wait: 1.5 },
    { to: [-6.6, -49], attack: true, wait: 1.5 },
    { to: [0, -58] },
    { to: [0, -92] },
    { to: [0, -132], t: 20 },
  ],
};
