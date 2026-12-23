// 소품·미니게임 시연 월드 (게임 목록에는 없음). docs/TOYS.md 의 예시를 모두 놓아 두었다.
// 보기: node tools/shot.mjs _toys /tmp/t '[{"at":[0,20]}]'  /  소품은 level.demo.<이름> 으로 꺼내 볼 수 있다
export default {
  id: '_toys',
  name: '장난감 시험장',
  subtitle: '모든 소품을 만져 보자!',
  spawn: { x: 0, z: 30, yaw: 0 },
  killY: -15,
  theme: {
    sky: { top: 0x3f8ff0, mid: 0x9fdcff, bottom: 0xfff1d6 },
    sun: { dir: [0.55, 0.75, 0.35], color: 0xfff0d0, intensity: 2.6 },
    hemi: { sky: 0xbfd8ff, ground: 0x8a9a7a, intensity: 1.25 },
    fog: { color: 0xbfe4ff, glow: 0xfff0cc, near: 60, far: 230 },
    clouds: { count: 14 },
    ambient: { count: 120, colors: [0xffffff, 0xffc4e0], size: 0.12 },
    grade: {},
  },
  build(b) {
    const { LP } = b;
    const T = b.toy;
    const D = (b.level.demo = {});
    b.terrain({
      x: 0,
      z: -40,
      w: 200,
      d: 190,
      seg: 2.5,
      height: (x, z) =>
        LP.smooth(70, 95, Math.max(Math.abs(x), Math.abs(z + 40))) * 9 +
        (z < -92 && z > -112 && Math.abs(x) < 20 ? LP.smooth(-92, -102, z) * 3 : 0),
      color: (x, y, z, s) => {
        const tile = (Math.floor((x + 200) / 20) + Math.floor((z + 200) / 20)) % 2;
        return s > 0.3 ? 0xb98a5e : tile ? 0x9ad36a : 0x8cc961;
      },
    });

    // ── 1줄: 부수고 건드리기 (z 14 ~ 20) ──
    D.crate = T.crate({ x: -14, z: 16, coins: 3 });
    T.crate({ x: -15.4, z: 16.4, ry: 0.3 });
    T.crate({ x: -14.7, z: 16.2, y: 1.08, ry: 0.2 });
    D.pot = T.pot({ x: -11, z: 16 });
    ['barrel', 'gift', 'pumpkin', 'sandcastle', 'snowpile', 'crystal', 'egg', 'coral', 'candy'].forEach((look, i) =>
      T.crate({ x: -9 + i * 2, z: 16, look, ry: i }),
    );
    D.bush = T.bush({ x: -14, z: 21, coins: 2 });
    T.bush({ x: -11.5, z: 21, color: 0x7ad04e, berry: 0xffffff, flowers: true });
    T.bush({ x: -9, z: 21, color: 0xff9ac0, berry: 0xfff2a8 });
    D.poke = T.poke({
      x: -6,
      z: 21,
      geo: LP.mushroom({ h: 1.3, r: 0.9 }),
      react: 'squash',
      sfx: 'squeak',
      coins: 1,
      collide: true,
      bounce: 14,
    });
    T.poke({ x: -3, z: 21, geo: LP.flower({ h: 1.5, r: 0.5 }), react: 'sway', sfx: 'rustle' });
    T.butterflies({ x: 2, z: 21 });

    // ── 2줄: 뛰고 두드리기 (z 4) ──
    D.trampoline = T.trampoline({ x: -20, z: 4 });
    D.xylophone = T.xylophone({ x: -10, z: 4 });
    D.pianoTiles = T.pianoTiles({ x: 3, z: 4, song: 'star' });
    D.drum = T.drum({ x: 11.5, z: 4, n: 0 });
    T.drum({ x: 14, z: 3.4, s: 0.8, n: 4, color: 0x5fb8ff });
    D.bell = T.bell({ x: 18, z: 4 });

    // ── 3줄: 누르고 돌리기 (z -6) ──
    D.button = T.button({ x: -22, z: -6, link: 'fw' });
    D.plate = T.plate({ x: -18.5, z: -6 });
    D.lever = T.lever({ x: -15, z: -6, link: 'fan', repeat: true });
    D.spinDisc = T.spinner({ x: -9, z: -6 });
    D.spinBar = T.spinner({ x: -1.5, z: -6, kind: 'bar' });
    D.fan = T.windmillFan({ x: 6, z: -6, id: 'fan', ry: Math.PI / 2 });
    D.fanUp = T.windmillFan({ x: 19, z: -6, up: true });
    D.pinwheel = T.pinwheel({ x: 23, z: -6 });
    T.many('pinwheel', [
      [24.5, -5],
      [24.2, -7.4],
      [26, -6],
    ]);

    // ── 4줄: 불·물·얼음 (z -16) ──
    D.torch = T.torch({ x: -24, z: -16 });
    D.lanterns = T.many(
      'lantern',
      [
        [-21, -16],
        [-19.5, -17],
        [-18, -16],
      ],
      { group: 'lamp', any: true, link: 'fw2' },
    );
    T.lantern({ x: -16, z: -16, look: 'stone' });
    T.torch({ x: -14.2, z: -16, look: 'candle' });
    D.campfire = T.campfire({ x: -11, z: -16 });
    D.firework = T.firework({ x: -6.5, z: -16, id: 'fw' });
    T.firework({ x: -6.5, z: -19, id: 'fw2', colors: [0xc58bff, 0x7dff9f, 0xff9a4a] });
    D.flowerBed = T.flowerBed({ x: 0, z: -16 });
    T.flowerBed({ x: 5.8, z: -16, flower: 'tulip', colors: [0xff5f7e, 0xffc93c, 0xc58bff] });
    D.iceBlock = T.iceBlock({ x: 10.5, z: -16 });
    D.iceChest = T.iceBlock({ x: 13, z: -16, inside: 'chest' });
    D.iceBaby = T.iceBlock({ x: 15.5, z: -16, inside: 'baby' });
    D.freezePond = T.freezePond({ x: 23, z: -17 });

    // ── 5줄: 신기한 것 (z -30) ──
    D.bubbleMaker = T.bubbleMaker({ x: -22, z: -30 });
    D.warp = T.warp({ a: { x: -14, z: -30 }, b: { x: 30, z: 14, ry: Math.PI } });
    T.warp({ a: { x: -10, z: -30 }, b: { x: 34, z: 14 }, look: 'pipe', color: 0x4fc46a });
    D.warp3 = T.warp({ a: { x: -6, z: -30 }, b: { x: 38, z: 14 }, look: 'mushroom', id: 'w3', locked: true });
    T.warp({ a: { x: -2, z: -30 }, b: { x: 42, z: 14 }, look: 'pot', glow: 0xffd34d });
    D.danceFloor = T.danceFloor({ x: 6, z: -31 });
    D.photoSpot = T.photoSpot({ x: 17, z: -33 });

    // ── 6줄: 살아 있는 것 (x 30 ~ 50) ──
    ['bunny', 'chick', 'crab', 'squirrel', 'frog', 'ladybug', 'penguin', 'mouse'].forEach((kind, i) => {
      const c = T.critter({ x: 32 + (i % 4) * 5, z: -2 - Math.floor(i / 4) * 6, kind, range: 5 });
      if (!i) D.critter = c;
    });
    D.fish = T.fish({ x: 36, z: -20 });
    D.babies = [T.baby({ x: 26, z: 20 }), T.baby({ x: 29, z: 22 }), T.baby({ x: 32, z: 20 }), T.baby({ x: 35, z: 22 })];
    D.nest = T.nest({ x: 44, z: 24, need: 5 });

    // ── 7줄: 공놀이 ──
    D.ball = T.ball({ x: -36, z: 12 });
    T.ball({ x: -39, z: 14, look: 'beach', r: 0.8 });
    T.ball({ x: -33, z: 14, look: 'stripe', r: 0.5 });
    T.ball({ x: -42, z: 14, look: 'coconut', r: 0.5 });
    T.ball({ x: -30, z: 15, look: 'gem', r: 0.6 });
    D.goalNet = T.goalNet({ x: -36, z: 0, keeper: false });
    T.goalNet({ x: -48, z: 0, keeper: true });
    D.snowball = T.snowball({ x: -44, z: -14, goal: { x: -44, z: -26, ry: 0 } });

    // ── 8줄: 미니게임 (z -50 ~) ──
    D.ringRace = T.ringRace({
      x: -40,
      z: -44,
      rings: [
        [-44, -54],
        [-52, -64],
        [-46, -76],
        [-34, -80],
        [-24, -72],
        [-30, -60],
      ],
    });
    D.targets = T.targets({ x: -10, z: -46 });
    D.whack = T.whack({ x: 12, z: -46 });
    D.catchFalling = T.catchFalling({ x: 34, z: -44 });
    D.memory = T.memory({ x: -10, z: -68 });
    D.hideSeek = T.hideSeek({ x: 12, z: -68 });
    D.bowling = T.bowling({ x: 32, z: -68 });
    D.coinRush = T.coinRush({ x: 52, z: -44 });

    b.quest({ id: 'baby', title: '아기 슬라임 5마리 찾기', need: 5 });
    b.checkpoint({ x: 0, z: 26 });
    b.elementCoin('fire', -26, null, -12);
    b.elementCoin('water', -2, null, -11);
    b.elementCoin('ice', 17, null, -11);
    b.goal({ x: 0, z: -86 });
  },
};
