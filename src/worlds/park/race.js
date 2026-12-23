// 붕붕 경주장: 토끼 선수들과 한 바퀴 겨루기, 범퍼카, 황금 우승컵
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { RingRace } from '../../world/toys/games.js';
import { VEHICLES } from '../../world/rides/vehicles.js';
import { doll } from '../../world/rides/util.js';
import { avenue, benches, groves, lamps, planters } from './decor.js';
import { CREAM, GOLD, lathe, pennant, range, star } from './shapes.js';
import { RACE, ROADS } from './layout.js';

const { place, merge, cyl, box, bevelBox, ico } = LP;
const TAU = Math.PI * 2;
const A = 42;
const B = 27;
/** 트랙 가운데 선 위의 점. a=180도가 출발선, 커질수록 앞으로 간다. off: 바깥쪽으로 */
export const lane = (deg, off = 0) => {
  const a = (deg * Math.PI) / 180;
  const nx = Math.cos(a) * B;
  const nz = Math.sin(a) * A;
  const l = Math.hypot(nx, nz);
  return {
    x: RACE.x + A * Math.cos(a) + (nx / l) * off,
    z: RACE.z + B * Math.sin(a) + (nz / l) * off,
    ry: Math.atan2(-A * Math.sin(a), B * Math.cos(a)),
  };
};
/** 둘레 길이로 고른 각도표: 토끼가 늘 같은 빠르기로 달리게 */
const table = (() => {
  const out = [0];
  for (let i = 1; i <= 360; i++) {
    const p = lane(180 + i - 1);
    const q = lane(180 + i);
    out.push(out[i - 1] + Math.hypot(q.x - p.x, q.z - p.z));
  }
  return out;
})();
export const LAP = table[360];
const degAt = (s) => {
  const d = ((s % LAP) + LAP) % LAP;
  let i = 1;
  while (table[i] < d) i++;
  return 180 + i - 1 + (d - table[i - 1]) / (table[i] - table[i - 1]);
};

/** 토끼 선수 셋과 겨루는 고리 경주. 1등 토끼가 결승선에 닿기 전에 한 바퀴 돌면 이긴다 */
class KartRace extends RingRace {
  constructor(kit, o) {
    const rings = range(14, (i) => {
      const p = lane(180 + ((i + 1) / 14) * 360 + 4);
      return [p.x, RACE.y + 2, p.z];
    });
    super(kit, { ...o, rings, r: 4.2 });
    const colors = [0xff7f9f, 0x7fcaf6, 0xffd257];
    this.rivals = colors.map((c, i) => {
      const v = VEHICLES.bug({ body: c });
      const wheels = v.wheels
        ? v.wheels.at.map((w) => place(v.wheels.geo.clone(), Array.isArray(w) ? { x: w[0], y: w[1], z: w[2] } : w))
        : [];
      const part = this.part(
        merge([
          v.body.clone(),
          ...wheels,
          place(doll([0xfff1f6, 0xffe0b8, 0xd9c8ff][i], 0.95), { y: (v.seatY ?? 0.8) + 0.12 }),
          ...[-1, 1].map((s) =>
            place(ico(0.16, 1, [0xfff1f6, 0xffe0b8, 0xd9c8ff][i]).scale(1, 3, 0.7), {
              x: s * 0.2,
              y: (v.seatY ?? 0.8) + 1.2,
              z: 0,
              rz: -s * 0.2,
            }),
          ),
        ]),
      );
      part.world = true;
      return { part, s: -6 - i * 5, v: 9, off: (i - 1) * 3.2, pace: [1, 0.94, 0.89][i] };
    });
  }
  begin(game) {
    super.begin(game);
    this.rivals.forEach((r, i) => (r.s = 4 - i * 3));
  }
  show(dt, t) {
    super.show(dt, t);
    const open = this.state !== 'idle';
    if (open !== this.open) for (const r of this.rings) r.part.show(open);
    this.open = open;
    if (!this.rivals) return;
    for (const r of this.rivals) {
      const racing = this.state === 'play';
      const want = this.state === 'count' ? 0 : racing ? (LAP / this.time0) * r.pace * 1.02 : 8 * r.pace;
      r.v += (want - r.v) * Math.min(1, dt * 2.5);
      r.s += r.v * dt;
      const p = lane(degAt(r.s), r.off + Math.sin(t * 0.6 + r.off) * 0.7);
      r.part.p.set(p.x, RACE.y + 0.02 + Math.abs(Math.sin(t * 9 + r.off)) * 0.06, p.z);
      r.part.r.y = p.ry;
      r.part.sync();
    }
  }
  cheer() {
    return `토끼 선수를 이겼어! ${Math.round(this.used * 10) / 10}초!`;
  }
}

/** 우승컵 (높이 13m) */
const trophy = () =>
  merge([
    bevelBox(7, 1.6, 7, 0.2, 0x7a68d0),
    bevelBox(5.4, 1.4, 5.4, 0.2, 0x9d8ae4).translate(0, 1.6, 0),
    lathe(
      [
        [2, 3],
        [1.7, 3.5],
        [0.7, 4.2],
        [0.6, 5.4],
        [1.5, 6],
        [3, 7.4],
        [3.7, 9.6],
        [3.9, 11.8],
        [3.5, 11.8],
        [3.2, 9.8],
      ],
      16,
      GOLD,
      { top: 0xfff0b0 },
    ),
    ...[-1, 1].map((s) => place(LP.torus(1.9, 0.34, 6, 14, 0xf2b23c), { x: s * 3.9, y: 9.4 })),
    place(star(1.3, 0.5, 0xfff6cf), { y: 9, z: 3.5, rx: -0.2 }),
    place(star(1.6, 0.6, 0xff7f9f), { y: 13.4 }),
  ]);
/** 출발 문: 바둑무늬 */
function startGate() {
  const parts = [];
  for (const s of [-1, 1])
    parts.push(
      cyl(0.45, 0.6, 8, 8, s < 0 ? 0xff7f9f : 0x7fcaf6).translate(s * 7.6, 0, 0),
      ico(0.7, 1, GOLD).translate(s * 7.6, 8.3, 0),
      place(pennant(2, 0xffd45c, 1), { x: s * 7.6, y: 8.6 }),
    );
  for (let i = 0; i < 14; i++)
    for (let j = 0; j < 2; j++)
      parts.push(box(1.09, 1, 0.5, (i + j) % 2 ? 0x4a3f8c : 0xfff6ea).translate((i - 6.5) * 1.09, 6 + j, 0));
  return merge(parts);
}
/** 관중석 (앞 +Z) */
function grandstand() {
  const parts = [];
  const cols = [0xff9fb8, 0xffd27a, 0x8fd2ee, 0xb79bff];
  for (let i = 0; i < 4; i++) parts.push(bevelBox(22, 0.9 + i * 0.9, 1.7, 0.08, cols[i]).translate(0, 0, -i * 1.7));
  for (const x of [-10.6, 0, 10.6])
    parts.push(cyl(0.16, 0.2, 7.4, 6, CREAM).translate(x, 0, -6.6), cyl(0.13, 0.16, 7, 6, CREAM).translate(x, 0, 0.6));
  for (let i = 0; i < 12; i++)
    parts.push(place(box(2.02, 0.16, 8.4, i % 2 ? CREAM : 0xff7f9f), { x: (i - 5.5) * 2, y: 7.2, z: -3, rx: -0.09 }));
  return merge(parts);
}

export function buildRace(b) {
  const T = b.toy;
  const g = lane(184);
  b.prop(startGate(), { x: g.x, z: g.z, ry: g.ry }, { collide: false });
  const stripe = [];
  for (let i = 0; i < 11; i++)
    for (let j = 0; j < 2; j++) stripe.push(box(1, 0.05, 1, (i + j) % 2 ? 0x4a3f8c : 0xfff6ea).translate(i - 5, 0, j));
  b.prop(merge(stripe), { x: g.x, z: g.z, ry: g.ry, dy: 0.03 }, { collide: false, cast: false });
  T.kit.boot();
  const race = new KartRace(
    T.kit,
    T.kit.at({
      id: 'kart',
      x: 74,
      z: 112,
      ry: -Math.PI / 2,
      title: '토끼 선수와 경주',
      how: '차를 타고 토끼보다 먼저 한 바퀴!',
      time: 27,
      quest: 'race',
      coins: 20,
    }),
  );
  T.kit.add(race);

  b.ride.vehicle({ id: 'carrot', kind: 'carrot', x: 76, z: 105.5, ry: -Math.PI / 2, quest: 'car' });
  b.ride.vehicle({ id: 'bug', kind: 'bug', x: 76, z: 118.5, ry: -Math.PI / 2, quest: 'car' });
  b.ride.vehicle({ id: 'carrot2', kind: 'carrot', x: 82, z: 101.5, ry: -Math.PI / 2, colors: { body: 0xb79bff }, quest: 'car' });
  for (const d of [232, 318, 135]) b.ride.boostPad(lane(d, d === 318 ? -2.4 : 2));
  for (const d of [262, 82]) b.ride.ramp({ ...lane(d, 0), quest: d === 262 ? 'jump' : undefined });
  b.ride.bumperArena({
    id: 'bumper',
    landmark: false,
    label: '콩콩 범퍼카',
    x: 107,
    z: 112,
    quest: 'ride',
    need: 6,
    colors: { floor: 0xcdb8f0, floor2: 0xf6e6ff, rim: 0xff8fb8, trim: GOLD },
  });
  const cup = { x: 131, z: 112 };
  b.prop(
    trophy(),
    { ...cup, ry: -Math.PI / 2 },
    { far: true, collider: place(merge([box(7, 3, 7, 0), cyl(3.4, 1.6, 8, 10, 0).translate(0, 4, 0)]), { ...cup, y: RACE.y }) },
  );

  const st = { x: 106, z: 74.5 };
  b.prop(grandstand(), { ...st });
  const crowd = [];
  const R = LP.rng(6);
  for (let i = 0; i < 26; i++)
    crowd.push({
      x: st.x - 10 + R() * 20,
      y: RACE.y + 1 + (i % 4) * 0.9,
      z: st.z - (i % 4) * 1.7,
      color: [0xffa3c8, 0x8fd2ee, 0xffe06a, 0xb79bff, 0x9fe0a0, 0xffb98a][i % 6],
      hop: R() * 6,
    });
  const im = new THREE.InstancedMesh(doll(0xffffff, 1), b.mesh(doll()).material, crowd.length);
  const m = new THREE.Matrix4();
  crowd.forEach((c, i) => im.setColorAt(i, new THREE.Color(c.color)));
  im.frustumCulled = false;
  const cheer = (dt, t) => {
    const wild = race.state === 'play' ? 1 : 0.35;
    crowd.forEach((c, i) =>
      im.setMatrixAt(i, m.makeTranslation(c.x, c.y + Math.abs(Math.sin(t * (3 + wild * 3) + c.hop)) * 0.7 * wild, c.z)),
    );
    im.instanceMatrix.needsUpdate = true;
  };
  cheer(0, 0);
  b.object(im, cheer, { cull: 90 });

  // 안쪽 담장 타이어와 바깥 깃발
  const tires = [];
  for (let d = 0; d < 360; d += 12)
    if (Math.abs(d - 180) > 16) tires.push({ ...lane(d, -7.6), color: (d / 12) % 2 ? 0xff7f9f : 0xfff1de });
  b.scatter(
    merge([
      LP.torus(0.5, 0.26, 5, 9, 0xffffff)
        .rotateX(Math.PI / 2)
        .translate(0, 0.26, 0),
      LP.torus(0.5, 0.26, 5, 9, 0xffffff)
        .rotateX(Math.PI / 2)
        .translate(0, 0.76, 0),
    ]),
    tires,
    { tint: true, cast: true },
  );
  const poles = range(16, (i) => ({ ...lane(i * 22.5 + 11, 8.6), dy: 0 })).filter((p) => !(p.x < 72 && p.z < 104));
  poles.forEach((p, i) =>
    b.prop(pennant(5.4, [0xff7f9f, 0xffd257, 0x7fcaf6, 0x9fe0a0][i % 4], 1.5), { x: p.x, z: p.z, ry: p.ry }, { collide: false }),
  );
  poles.slice(1).forEach((p, i) => {
    const q = poles[i];
    if (Math.hypot(p.x - q.x, p.z - q.z) < 26)
      b.lights.string([q.x, b.heightAt(q.x, q.z) + 5, q.z], [p.x, b.heightAt(p.x, p.z) + 5, p.z], { sag: 1, gap: 1.8 });
  });

  T.many(
    'crate',
    [
      [69, 88],
      [70.2, 87.4],
      [146, 86],
      [147.2, 87],
      [92, 143.5],
      [93.3, 143.8],
    ],
    { look: 'barrel' },
  );
  T.ball({ x: 121, z: 122, look: 'soccer' });
  T.bell({ x: 90, z: 76, ry: 0.3, onRing: (game) => race.state === 'idle' && game.toast('경주 준비! 노란 발판을 밟아 봐!') });
  T.trampoline({ x: 150, z: 82, color: 0x7fcaf6 });
  T.many('pinwheel', [
    [60, 98],
    [57, 101],
    [128, 80],
    [84, 78],
  ]);
  T.many(
    'bush',
    [
      [150, 142],
      [152, 139],
      [66, 142],
      [63, 139],
      [146, 74],
    ],
    { flowers: true },
  );
  T.critter({ x: 148, z: 134, kind: 'ladybug' });
  T.critter({ x: 74, z: 144, kind: 'bunny' });
  T.warp({ a: { x: 151, z: 148, ry: -2.4 }, b: { x: -147, z: 40, ry: 1.6 }, look: 'pipe', color: 0xff7f9f });
  b.npc({
    x: 66.5,
    z: 98,
    ry: -0.8,
    name: '토끼 감독',
    color: 'milk',
    lines: ['당근 차를 타고 토끼들과 겨뤄 봐!', '번쩍이는 바닥을 밟으면 슝 빨라져!'],
  });
  b.sign({ x: 60, z: 104.5, ry: -1.2, text: '차에서 내릴 때는 내리기 버튼!', icon: 'car' });
  b.chest({ x: 126, z: 146.5, ry: Math.PI, coins: 10 });
  avenue(b, ROADS[8].pts, { every: 12, off: 5, color: 0x5fb4e8, from: 6 });
  avenue(b, ROADS[14].pts, { every: 11, off: 4.8, color: 0x5fb4e8 });
  benches(
    b,
    [
      [99, 73, 0],
      [126, 73, 0],
    ],
    0x8fd2ee,
  );
  planters(
    b,
    [
      [103.5, 74.6],
      [119, 74.6],
      [124.5, 106],
      [124.5, 118],
    ],
    0xffd257,
  );
  lamps(
    b,
    [
      [96, 95, 1.2],
      [118, 95, 2],
      [96, 129, -1.2],
      [118, 129, -2],
    ].map(([x, z, ry]) => ({ x, z, ry })),
    0x5fb4e8,
  );
  groves(
    b,
    'round',
    [
      [154, 100, 5, 3],
      [152, 124, 5, 3],
      [104, 150, 12, 5],
    ],
    { gap: 4 },
  );
  groves(b, 'peach', [
    [62, 146, 9, 5],
    [136, 148, 8, 4],
    [140, 72, 7, 4],
  ]);
  groves(
    b,
    'lolly2',
    [
      [72, 82, 5, 3],
      [54, 110, 3, 2],
    ],
    { gap: 2.6 },
  );
  groves(
    b,
    'flower',
    [
      [100, 100, 5, 5],
      [114, 126, 5, 5],
      [58, 130, 6, 7],
    ],
    { gap: 1.5, ok: null },
  );
}
