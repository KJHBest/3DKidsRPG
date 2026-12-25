// 불꽃놀이 무대: 조개껍데기 지붕과 빨간 막. 별 셋이 모이면 막이 열리고 불꽃이 터진다
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { bulbMat } from '../../world/rides/util.js';
import { avenue, benches, groves, lamps, planters } from './decor.js';
import { CREAM, GOLD, pennant, range, shade } from './shapes.js';
import { lightFloor } from '../meadow/play/lightfloor.js';
import { starTile } from './inlay.js';
import { ROADS, STAGE } from './layout.js';

const { place, merge, cyl, cone, ico, bevelBox, paint } = LP;
const Y = STAGE.y;
const FRONT = -147;
const DECK = 1.3;
const FIRE = [0xff6f8f, 0xffd85e, 0x7fe0a0, 0x6fc8ff, 0xc49bff, 0xffffff, 0xffa05c];

/** 뒤로 갈수록 작아지는 둥근 띠: 조개껍데기 지붕 */
function shell() {
  const cols = [0xffd9ec, 0xffa9cd, 0xf58ac0, 0xd57fd6, 0xa97be6, 0x7f78e6];
  return merge(
    cols.map((c, i) => {
      const r = 16.4 - i * 1.7;
      const pts = [
        [r, 0],
        [r + 1.5, 0],
        [r + 1.5, 2.4],
        [r - 0.3, 2.4],
      ].map(([x, y]) => new THREE.Vector2(x, y));
      const g = new THREE.LatheGeometry([...pts, pts[0]], 22, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2);
      return paint(g, c, { jitter: 0.03 }).translate(0, Y + DECK, FRONT - i * 2.4);
    }),
  );
}
const backdrop = () => {
  const g = new THREE.CircleGeometry(8.6, 24, 0, Math.PI);
  return shade(paint(g, 0x4a3fb4), (x, y) => (y > 5 ? 0x4338a8 : y > 2.4 ? 0x6a4cc4 : 0x9a5fd0)).translate(
    0,
    Y + DECK,
    FRONT - 14,
  );
};
/** 주름진 막 반쪽 (안쪽 끝이 x=0, 바깥으로 w) */
function curtain(w, h, dir) {
  const v = [];
  const n = 18;
  const at = (i) => [dir * (i / n) * w, Math.sin((i / n) * n * 1.6) * 0.32];
  for (let i = 0; i < n; i++) {
    const [x0, z0] = at(i);
    const [x1, z1] = at(i + 1);
    const top = (x) => Math.sqrt(Math.max(4, 15.6 ** 2 - x * x)) * (h / 15.6);
    v.push([x0, 0, z0, x1, 0, z1, x1, top(x1), z1, x0, 0, z0, x1, top(x1), z1, x0, top(x0), z0]);
  }
  const g = new THREE.BufferGeometry();
  const flat = v.flat();
  const back = [];
  for (let i = 0; i < flat.length; i += 9)
    back.push(...flat.slice(i, i + 3), ...flat.slice(i + 6, i + 9), ...flat.slice(i + 3, i + 6));
  g.setAttribute('position', new THREE.Float32BufferAttribute([...flat, ...back], 3));
  paint(g, 0xe8415f, { jitter: 0.1, seed: 3 });
  return shade(g, (x, y) => (y < 0.9 ? GOLD : null), 0.05);
}

class Show {
  constructor(level) {
    this.level = level;
    this.t = 0;
    this.left = 0;
    this.pos = new THREE.Vector3(0, 20, -150);
    this.R = LP.rng(77);
  }
  start(sec, game) {
    this.left = Math.max(this.left, sec);
    this.level.parkShow = true;
    this.level.night.want = 1;
    game.audio.sfx('firework');
  }
  update(dt, t, game) {
    if (this.left <= 0) return;
    this.left -= dt;
    if (this.left <= 0) this.level.parkShow = false;
    if ((this.t -= dt) > 0) return;
    const R = this.R;
    this.t = R.range(0.28, 0.62);
    const pos = new THREE.Vector3(R.range(-34, 34), R.range(24, 44), -158 + R.range(-14, 6));
    const c = R.pick ? R.pick(FIRE) : FIRE[Math.floor(R() * FIRE.length)];
    game.particles.burst({
      pos,
      colors: [c, 0xffffff, c],
      count: 46,
      speed: R.range(10, 17),
      gravity: -5,
      glow: 2.4,
      size: 0.42,
      life: 1.7,
    });
    if (R() < 0.6) game.audio.sfx('firework');
  }
}

/** 무대 앞의 별 타일: 밟으면 켜지고, 많이 켜면 불꽃이 솟는다 */
function starFloor(b) {
  const geo = merge([
    LP.paint(new THREE.ShapeGeometry(starTile(1.02, 0.56)).rotateX(-Math.PI / 2), 0xffffff, { jitter: 0 }).translate(0, 0.07, 0),
    cyl(0.4, 0.4, 0.03, 5, 0xffffff, { jitter: 0 }).translate(0, 0.07, 0),
  ]);
  lightFloor(b, {
    x: 0,
    z: -133.4,
    y: STAGE.y + 0.02,
    r: 7.4,
    size: 1.06,
    geo,
    need: 18,
    dark: 0xf6dcff,
    dim: 0xffffff,
    colors: [0xffe066, 0xff8fc8, 0x8fe4ff, 0x9ff0a8, 0xffb45c],
    hint: '별 바닥이야! 콩콩 밟아서 별을 켜 봐.',
    done: '별이 가득! 관객들이 환호해!',
    onParty: () => (b.stageCheer = 6),
  });
}

/** 벤치에 앉아 들썩이는 꼬마 관객들. 막이 오르거나 별을 켜면 펄쩍펄쩍 뛴다 */
function audience(b, seats) {
  const body = merge([
    ico(0.62, 1, 0xffffff).scale(1, 0.86, 1).translate(0, 0.5, 0),
    ico(0.13, 0, 0xffffff).translate(0, 1.08, 0),
    ...[-1, 1].map((s) => ico(0.09, 0, 0x2c2a4c).translate(s * 0.2, 0.62, 0.55)),
  ]);
  const colors = [0xff9fc8, 0x9fe6ff, 0xffe08a, 0xb8f0a8, 0xcbb0ff, 0xffb890];
  const at = seats.flatMap(([x, z, ry], i) => [-0.62, 0.62].filter((_, k) => (i + k) % 3).map((o) => ({ x: x + Math.cos(ry) * o, z: z - Math.sin(ry) * o, ry })));
  const im = new THREE.InstancedMesh(body, b.mesh(body, 'std').material, at.length);
  im.position.set(STAGE.x, STAGE.y, STAGE.z);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const s = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  at.forEach((_, i) => im.setColorAt(i, new THREE.Color(colors[i % 6])));
  b.object(
    im,
    (dt, t) => {
      b.stageCheer = Math.max(0, (b.stageCheer ?? 0) - dt);
      const wild = b.stageCheer > 0 || b.level.parkShow ? 1 : 0;
      at.forEach((p, i) => {
        const hop = Math.abs(Math.sin(t * (wild ? 6.5 : 2.2) + i * 1.7));
        const sq = 1 + (hop - 0.5) * 0.16;
        v.set(p.x - STAGE.x, 0.62 + hop * (wild ? 0.85 : 0.1), p.z - STAGE.z);
        im.setMatrixAt(i, m4.compose(v, q.setFromAxisAngle(up, p.ry + Math.sin(t * 0.8 + i) * 0.25), s.set(2 - sq, sq, 2 - sq)));
      });
      im.instanceMatrix.needsUpdate = true;
    },
    { cull: 80 },
  );
}

export function buildStage(b, story) {
  const T = b.toy;
  // 무대 바닥과 앞 계단(비탈)
  b.add(
    merge([
      bevelBox(34, DECK, 15, 0.12, 0xb98be0, { top: 0xf6e2f8 }).translate(0, Y, FRONT - 6),
      bevelBox(35, 0.3, 0.8, 0.1, GOLD).translate(0, Y + DECK - 0.22, FRONT + 1.6),
    ]),
  );
  const ramp = LP.extrude(
    [
      [0, 0],
      [5, 0],
      [0, DECK],
    ],
    13,
    0xf6d3ee,
  ).rotateY(-Math.PI / 2);
  b.add(ramp.translate(0, Y, FRONT + 1.5));
  b.add(shell(), { far: true, collide: false });
  b.add(backdrop(), { collide: false, cast: false, far: true });
  // 소리로만 막으면 새므로 둘레는 보이지 않는 벽
  for (const s of [-1, 1]) b.wall(s * 14.6, Y, FRONT - 7, 3.4, 30, 15);
  b.wall(0, Y, FRONT - 14.2, 34, 30, 2);
  for (const s of [-1, 1]) {
    const x = s * 19.6;
    b.add(
      merge([
        cyl(2.4, 2.7, 13, 12, 0xffc3d8),
        cyl(2.9, 2.7, 0.9, 12, CREAM).translate(0, 12.6, 0),
        cyl(3, 3.2, 1.2, 12, 0xc79be6),
        cone(3.5, 6.4, 12, 0x7f6fe0).translate(0, 13.4, 0),
        place(pennant(3, 0xffd45c, 1.2), { y: 19.4 }),
      ]).translate(x, Y, FRONT - 1),
      { far: true, collider: cyl(2.7, 2.9, 14, 8, 0).translate(x, Y, FRONT - 1) },
    );
  }
  const rim = range(46, (i) => {
    const a = (i / 45) * Math.PI;
    return ico(0.3, 0, FIRE[i % 7]).translate(Math.cos(a) * 17.2, Y + DECK + Math.sin(a) * 17.2, FRONT + 0.25);
  });
  b.object(new THREE.Mesh(merge(rim), bulbMat()), null, { cull: 200 });

  const L = b.mesh(curtain(15.4, 15.4, -1));
  const Rr = b.mesh(curtain(15.4, 15.4, 1));
  const holder = new THREE.Object3D();
  holder.position.set(0, Y, FRONT - 0.6);
  const wall = b.level.physics.addDynamic(new THREE.BoxGeometry(31, 30, 1.2).translate(0, 15, 0), holder, { ghost: true });
  let k = 0;
  let want = 0;
  for (const m of [L, Rr]) {
    m.position.set(0, Y + DECK, FRONT - 0.5);
    b.level.scene.add(m);
  }
  b.animate((dt, t) => {
    k += (want - k) * (1 - Math.exp(-dt * 1.5));
    for (const m of [L, Rr]) m.scale.x = 1 - k * 0.82;
    L.position.x = -15.2 * k * 0.82;
    Rr.position.x = 15.2 * k * 0.82;
    L.scale.z = Rr.scale.z = 1 + k * 2 + Math.sin(t * 1.4) * 0.12;
  });
  const goal = b.goal({ x: 0, y: Y + DECK, z: -154.5, locked: true });
  const show = new Show(b.level);
  b.entity(show);
  story.onOpen.push((game) => {
    want = 1;
    wall.enabled = false;
    goal.unlock();
    if (game) show.start(26, game); // 전에 열어 둔 막이면 잔치는 빼고
  });

  b.checkpoint({ x: -8.4, z: -121.6, r: 13, name: '불꽃놀이 무대' });
  T.button({
    x: 11,
    z: -136,
    repeat: true,
    color: 0xff6f8f,
    hint: '불꽃 단추야! 꾹 밟아 봐!',
    onChange: (on, game) => on && show.start(story.opened ? 18 : 5, game),
  });
  T.many(
    'firework',
    [
      [-20, -131],
      [20, -131],
      [-24, -141],
      [24, -141],
    ],
    { h: 16 },
  );
  T.drum({ x: -11, z: -137, n: 0, color: 0xa884dc });
  T.drum({ x: -13.4, z: -134.6, n: 4, color: 0xff8fb8 });
  T.coinRush({ x: -16, z: -123, ry: Math.PI / 2 + 0.3, quest: 'game' });
  T.many('pinwheel', [
    [-7.6, -118],
    [7.6, -118],
  ]);
  T.many(
    'bush',
    [
      [-28, -128],
      [-30, -131],
      [28, -127],
      [31, -130],
    ],
    { flowers: true },
  );
  b.npc({
    x: 6.5,
    z: -127,
    ry: 0.4,
    name: '무대 감독',
    color: 'grape',
    lines: ['별 전등 셋이 켜져야 막이 올라가!', '유령 숲, 장터, 물놀이 섬에 하나씩 있어!'],
  });
  b.sign({ x: -7, z: -125, text: '무지개 문은 막 뒤에 있어!', icon: 'star' });
  const seat = [];
  for (const [r, n] of [
    [13, 5],
    [17, 7],
  ])
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n - 0.5) * 2.3;
      if (Math.abs(Math.sin(a) * r) < 4) continue;
      seat.push([Math.sin(a) * r, -141 + Math.cos(a) * r, Math.PI + a * 0.5]);
    }
  benches(b, seat, 0xa884dc);
  audience(b, seat);
  starFloor(b);
  lamps(
    b,
    [
      [-24, -124],
      [24, -124],
      [-12, -115],
      [12, -115],
    ].map(([x, z]) => ({ x, z, ry: x < 0 ? 0 : Math.PI })),
    0xa884dc,
  );
  avenue(b, ROADS[2].pts, { every: 14, off: 5, color: 0xa884dc, from: 60 });
  avenue(b, ROADS[3].pts, { every: 14, off: 5, color: 0xa884dc, from: 60 });
  planters(
    b,
    [
      [-16, -144, 1.3],
      [16, -144, 1.3],
    ],
    0xffd257,
  );
  groves(
    b,
    'spire',
    [
      [-30, -150, 7, 6],
      [30, -150, 7, 6],
    ],
    { scale: [0.9, 1.7] },
  );
  groves(b, 'lilac', [
    [-34, -128, 6, 3],
    [36, -130, 6, 3],
  ]);
  groves(b, 'cotton', [
    [-28, -108, 7, 3],
    [27, -106, 7, 3],
  ]);
  groves(
    b,
    'flower',
    [
      [-22, -114, 6, 7],
      [22, -113, 6, 7],
    ],
    { gap: 1.5 },
  );
}
